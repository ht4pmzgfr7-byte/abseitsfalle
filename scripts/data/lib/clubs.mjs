// Hilfen für Vereine: Kurznamen, Farben, Klassifizierung von Teams (Verein / Reserve / Nationalteam …).
import { CLUBS } from '../curated.mjs';

export function norm(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[ßøæœłđðþı]/g, (c) => ({ ß: 'ss', ø: 'o', æ: 'ae', œ: 'oe', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i' })[c])
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’ʼ`´‘]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Kuratierte Einträge nach normalisiertem Namen */
export function curatedIndex() {
  const map = new Map();
  for (const entry of CLUBS) {
    const [short, c1, c2, ...names] = entry;
    const rec = { short, colors: [c1, c2], names, used: false };
    for (const n of names) {
      const k = norm(n);
      if (!map.has(k)) map.set(k, rec);
    }
  }
  return map;
}

// ---------- Team-Klassifizierung ----------

const RE_WOMEN = /\b(women|womens|ladies|femenino|feminino|feminine|feminin|frauen|female|damen|kobiet|w\.?f\.?c\.?)\b|\(w\)|\bwomen s\b|\bwfc\b/;
const RE_YOUTH_LABEL =
  /\b(ii|iii|iv|b)$|\b(u|under) ?\d{2}s?\b|\bu\d{2}\b|\breserves?\b|\byouth\b|\bacademy\b|\bjuniors?\b|\bprimavera\b|\bnext gen\b|\bcastilla\b|^jong\b|\bamateure\b|\bamateurs\b|\bunder\b|\bjuvenil\b|\bsub \d{2}\b|\bmladost\b|\bdevelopment squad\b|\breserve team\b/;
const RE_YOUTH_TYPE = /reserve|youth|\bb team|second team|farm team|academy|under-\d|under \d|junior|development team|feeder/;
const RE_PLACE_TYPE = /\b(city|town|municipality|human settlement|commune|village|metropolis|sovereign state|country|region|province|district)\b/;
const RE_NATIONAL_TYPE = /national (association )?(football|soccer) team|national team|national under|olympic (football|soccer) team/;
const RE_NATIONAL_LABEL = /\bnational\b.*\b(team|side|eleven|xi)\b|\bnational (football|soccer)\b|nationalmannschaft|\bolympic (football|soccer) team\b/;
const RE_NATIONAL_YOUTH = /\b(u|under) ?-?\d{2}s?\b|\bu-?\d{2}\b|youth|olympic|amateur|\bb\b|\bb team|futsal|beach|women|military|universit|students?|juniors?|junioren|\bxi\b|\bpartial\b|league xi|reserve/;

/**
 * @returns {'club'|'reserve'|'women'|'national'|'national-youth'|'other'}
 */
export function classifyTeam({ en = '', de = '', mul = '', typeLabels = [], typeIds = [], hasParent = false }) {
  const names = [en, mul, de].filter(Boolean).map((n) => norm(String(n).replace(/\./g, '')));
  const label = names[0] ?? '';
  const all = names.join(' | ');
  const types = typeLabels.map((t) => String(t).toLowerCase()).join(' | ');
  const national = RE_NATIONAL_TYPE.test(types) || typeIds.includes('Q6979593') || names.some((n) => RE_NATIONAL_LABEL.test(n));
  if (national) {
    if (RE_NATIONAL_YOUTH.test(all) || RE_NATIONAL_YOUTH.test(types.replace(/national association football team/g, ''))) {
      return 'national-youth';
    }
    return 'national';
  }
  if (RE_WOMEN.test(all) || /women/.test(types)) return 'women';
  if (hasParent || RE_YOUTH_TYPE.test(types) || names.some((n) => RE_YOUTH_LABEL.test(n))) return 'reserve';
  if (!label) return 'other';
  // Orte (z. B. Stadt Barcelona statt FC Barcelona) sind keine Vereine
  if (RE_PLACE_TYPE.test(types) && !/club|team|association/.test(types)) return 'other';
  return 'club';
}

// ---------- Kurznamen ----------

const STOP = new Set(
  (
    'fc f c afc a f c cf c f sc s c sv vfb vfl tsg tsv fsv ssv spvgg bsc sk s k fk f k jk j k if bk ac a c as a s ss ssc us u s ' +
    'rc r c cd c d ud sd rcd ca c a club de del la calcio football futbol futebol kv krc k r rsc aa og ogc cs sl s l fbc hsc ' +
    'csd e v ev sfc fbk ik ifk nk hnk gnk pfc pfk fsk ks mks gks ts sa s a cp c p cfc acf bc fk nk sad spa ' +
    'and of the et fussball'
  ).split(' ')
);
const SUFFIX = new Set('city town united rovers athletic wanderers albion county hotspur'.split(' '));
const GENERIC_FIRST = new Set(
  'nea real sporting racing atletico athletic dynamo dinamo olympique union borussia eintracht fortuna alemannia rot red inter deportivo club new san santa al el sport sportiva sociedad young royal royale'.split(
    ' '
  )
);

/** Lesbarer Kurzname aus dem vollen Namen (≤ 14 Zeichen, wenn möglich). */
export function autoShort(name, shortNames = []) {
  const clean = String(name).replace(/\s*\(.*?\)\s*/g, ' ').trim();
  const tokens = clean.split(/\s+/);
  let kept = tokens.filter((t) => {
    const n = norm(t.replace(/\./g, ''));
    if (!n) return false;
    if (/^\d+$/.test(n)) return false;
    return !STOP.has(n);
  });
  if (kept.length === 0) kept = tokens;
  let s = kept.join(' ');
  if (s.length > 12 && kept.length > 1) {
    const noSuffix = kept.filter((t, i) => i === 0 || !SUFFIX.has(norm(t.replace(/\./g, ''))));
    if (noSuffix.length) kept = noSuffix;
    s = kept.join(' ');
  }
  if (s.length > 12 && kept.length > 1) {
    const alt = shortNames.find((x) => x.length >= 3 && x.length <= 12 && !/^[A-Z0-9.\s]+$/.test(x));
    if (alt) return alt;
    let rest = kept;
    while (rest.length > 1 && GENERIC_FIRST.has(norm(rest[0]))) rest = rest.slice(1);
    s = rest.join(' ');
    if (s.length > 12) s = rest[0];
  }
  if (s.length > 14) s = s.slice(0, 13) + '.';
  return s;
}

// ---------- Farben ----------

const NAMED = {
  red: 'e2001a', white: 'ffffff', black: '111111', blue: '0047ab', 'navy blue': '0a2463', navy: '0a2463', 'dark blue': '0a2463',
  'royal blue': '1d4ed8', 'sky blue': '6cace4', 'light blue': '6cace4', azure: '2f7fd8', green: '00843d', 'dark green': '0b5d1e',
  yellow: 'ffd700', gold: 'd4af37', golden: 'd4af37', orange: 'f37021', purple: '5b2a86', violet: '7b3fa0', maroon: '7a1e3c',
  claret: '7a263a', burgundy: '800020', 'garnet': '9b1c31', crimson: 'c8102e', 'scarlet': 'e0201b', pink: 'f7a1c0', brown: '5c3a21',
  grey: '8a8d8f', gray: '8a8d8f', silver: 'c0c0c0', 'amber': 'ffb000', 'cyan': '00a3e0', 'turquoise': '30c5c5', 'teal': '00807f',
  'cherry': 'b0102f', 'wine': '722f37', 'tangerine': 'f28500', 'lime': '7ac943', 'cream': 'f3e5ab'
};

export function colorFromName(label) {
  const n = String(label ?? '').toLowerCase().trim();
  if (NAMED[n]) return NAMED[n];
  for (const [k, v] of Object.entries(NAMED)) if (n.endsWith(' ' + k) || n === k) return v;
  return null;
}

function lum(hex) {
  const n = parseInt(hex, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}
const isNeutral = (hex) => {
  const n = parseInt(hex, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return Math.max(r, g, b) - Math.min(r, g, b) < 24; // weiß/schwarz/grau
};

/**
 * Wählt [primär, sekundär] aus einer Farbliste (bereits nach Ordinal sortiert, falls vorhanden).
 * Ohne Ordinal: bunte Farbe vor Weiß/Schwarz.
 */
export function pickColors(list, ordered) {
  const uniq = [...new Set(list.map((c) => c.toLowerCase()))];
  if (uniq.length === 0) return null;
  let arr = uniq;
  if (!ordered) {
    const colorful = uniq.filter((c) => !isNeutral(c));
    const neutral = uniq.filter((c) => isNeutral(c));
    arr = [...colorful, ...neutral];
  }
  const c1 = arr[0];
  let c2 = arr.find((c) => c !== c1);
  if (!c2) c2 = lum(c1) > 0.6 ? '111111' : 'ffffff';
  return [c1, c2];
}

/** Deterministische Farbe aus der ID (für Vereine ohne Farbangabe) */
export function colorsFromId(id) {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = h % 360;
  const sat = 55 + (h >> 9) % 25;
  const light = 38 + (h >> 17) % 14;
  const c1 = hslToHex(hue, sat, light);
  return [c1, (h >> 4) % 3 === 0 ? '111111' : 'ffffff'];
}

function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}
