#!/usr/bin/env node
// Baut public/data/football.json aus Wikidata (CC0).
//
//   node scripts/data/build.mjs [--out DATEI] [--cache VERZ|--no-cache] [--max N] [--min-sitelinks N]
//
// Ablauf: Ligen (curated.mjs) → Vereine im Umfeld der Ligen (P118 + Saison-Teilnehmer P1923)
// → Spieler mit Station bei diesen Vereinen (P54), nach Bekanntheit (Sitelinks) ausgewählt
// → Details (Labels, Aliase, Geburtsjahr, Nationalität, Positionen, Stationen mit Qualifiern)
// → alle Teams aus den Karrieren (Klassifizierung Verein/Reserve/Nationalteam, Land, Farben, Kurzname)
// → kompakte JSON-Datei (Format: src/data/format.ts, docs/data.md).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COUNTRY_HISTORIC_FALLBACK, COUNTRY_SPECIAL, EXCLUDE_PLAYERS, LEAGUES } from './curated.mjs';
import { autoShort, classifyTeam, colorFromName, colorsFromId, curatedIndex, norm, pickColors } from './lib/clubs.mjs';
import { encodeDb, stringifyDb } from './lib/format.mjs';
import { Sparql, chunk, qid, values } from './lib/sparql.mjs';
import { WikidataApi } from './lib/api.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');

// ---------- Argumente ----------
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
};
const OUT = resolve(opt('out', resolve(root, 'public/data/football.json')));
const CACHE = args.includes('--no-cache') ? null : resolve(opt('cache', resolve(root, '.tmp/wikidata-cache')));
const MAX_PLAYERS = Number(opt('max', 26000));
const MIN_SITELINKS = Number(opt('min-sitelinks', 3));
/** Spieler aktueller Erst-/Zweitligisten bekommen eine niedrigere Schwelle (aktuelle Kader vollständig) */
const MIN_SITELINKS_CURRENT = Number(opt('min-sitelinks-current', 2));
const MAX_SQUAD_EXTRA = Number(opt('max-squad-extra', 8000));
const TODAY = new Date().toISOString().slice(0, 10);
const NOW_YEAR = Number(TODAY.slice(0, 4));

const sp = new Sparql({ cacheDir: CACHE, minIntervalMs: Number(opt('interval', 350)) });
const api = new WikidataApi({ cacheDir: CACHE });
const t0 = Date.now();
const log = (...a) => console.error(`[${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s]`, ...a);

const year = (s) => {
  if (!s) return undefined;
  const m = String(s).match(/^(-?\d{1,4})-/);
  const y = m ? Number(m[1]) : NaN;
  return Number.isFinite(y) && y > 1850 && y <= NOW_YEAR + 1 ? y : undefined;
};
const LEAGUE_IDS = LEAGUES.map((l) => l.id);
const LEAGUE_BY_ID = new Map(LEAGUES.map((l) => [l.id, l]));

/** Typen, die als Verein gelten (für die Liga-Zuordnung über P118) */
const CLUB_TYPES = new Set([
  'Q476028', // association football club
  'Q103229495', // men's association football team
  'Q847017', // sports club
  'Q15944511', // association football team
  'Q20639856', // professional sports team
  'Q94579592', // defunct association football club
  'Q13580678', // multi-sports club
  'Q103231176', // men's association football club
  'Q14752149', // amateur football club
  'Q12973014' // sports team
]);

const skipped = [];
/** Abfrage über eine ID-Liste; bei Fehlschlag (Timeout, abgeschnittene Antwort) wird die Liste halbiert. */
async function selectSplit(ids, build, label) {
  try {
    return await sp.select(build(ids), label, { retries: ids.length > 1 ? 1 : 6 });
  } catch (e) {
    if (ids.length <= 1) {
      // Einzelner Datensatz scheitert dauerhaft: überspringen statt den ganzen Lauf abzubrechen
      log(`  ⚠ ${label}: ${ids[0]} übersprungen (${String(e.message).slice(0, 80)})`);
      skipped.push(ids[0]);
      return [];
    }
    log(`  ✂ ${label}: teile ${ids.length} → 2 × ${Math.ceil(ids.length / 2)}`);
    const mid = Math.ceil(ids.length / 2);
    return [...(await selectSplit(ids.slice(0, mid), build, label)), ...(await selectSplit(ids.slice(mid), build, label))];
  }
}

async function batched(ids, size, label, fn) {
  const out = [];
  const parts = chunk(ids, size);
  for (let i = 0; i < parts.length; i++) {
    if (parts.length > 4 && (i % 10 === 0 || i === parts.length - 1)) log(`  ${label} ${i + 1}/${parts.length}`);
    out.push(...(await fn(parts[i], i)));
  }
  return out;
}

// =====================================================================
// 1. Vereine im Umfeld der Ligen + aktuelle Liga
// =====================================================================
log('1/6 Ligen und Vereine …');
const L = values(LEAGUE_IDS);
const p118 = await sp.select(
  `SELECT ?club ?league ?rank ?start ?end WHERE {
    VALUES ?league { ${L} }
    ?club p:P118 ?st . ?st ps:P118 ?league ; wikibase:rank ?rank .
    FILTER NOT EXISTS { ?club wdt:P31 wd:Q5 }
    OPTIONAL { ?st pq:P580 ?start } OPTIONAL { ?st pq:P582 ?end }
  }`,
  'p118'
);
const p118Types = await sp.select(
  `SELECT DISTINCT ?club ?type WHERE {
    VALUES ?league { ${L} }
    ?club p:P118/ps:P118 ?league . FILTER NOT EXISTS { ?club wdt:P31 wd:Q5 }
    ?club wdt:P31 ?type .
  }`,
  'p118types'
);
const isClubType = new Set(p118Types.filter((r) => CLUB_TYPES.has(qid(r.type))).map((r) => qid(r.club)));
const seasonRows = await sp.select(
  `SELECT ?league ?season ?start ?label ?club WHERE {
    VALUES ?league { ${L} }
    ?season wdt:P3450 ?league .
    OPTIONAL { ?season wdt:P580 ?start }
    OPTIONAL { ?season rdfs:label ?label FILTER(lang(?label)='en') }
    OPTIONAL { ?season wdt:P1923 ?club }
  }`,
  'seasons'
);

const scope = new Set();
for (const r of p118) if (isClubType.has(qid(r.club))) scope.add(qid(r.club));
const seasons = new Map(); // league -> season -> {y, clubs}
for (const r of seasonRows) {
  const l = qid(r.league);
  const s = qid(r.season);
  if (!seasons.has(l)) seasons.set(l, new Map());
  const m = seasons.get(l);
  if (!m.has(s)) {
    const yLabel = (r.label ?? '').match(/(19|20)\d{2}/);
    m.set(s, { y: year(r.start) ?? (yLabel ? Number(yLabel[0]) : 0), clubs: new Set() });
  }
  if (r.club) {
    m.get(s).clubs.add(qid(r.club));
    scope.add(qid(r.club));
  }
}

// aktuelle Liga: 1) Teilnehmer der aktuellen Saison (Start ≥ Vorjahr), 2) P118 (bevorzugt, ohne Enddatum, jüngster Start)
const currentLeague = new Map();
const leaguesBySeason = new Set();
for (const l of LEAGUES) {
  const list = [...(seasons.get(l.id)?.values() ?? [])].filter((s) => s.clubs.size >= 8 && s.y >= NOW_YEAR - 1);
  list.sort((a, b) => b.y - a.y);
  // europäische Saisons starten im Sommer – vor Juli gilt die Saison des Vorjahres als aktuell
  const cur = list[0];
  if (cur) {
    leaguesBySeason.add(l.id);
    for (const c of cur.clubs) currentLeague.set(c, l.id);
  }
}
{
  const byClub = new Map();
  for (const r of p118) {
    const c = qid(r.club);
    if (!isClubType.has(c)) continue;
    if (!byClub.has(c)) byClub.set(c, []);
    byClub.get(c).push({ l: qid(r.league), rank: r.rank.split('#')[1], start: year(r.start) ?? 0, end: year(r.end) });
  }
  for (const [c, st] of byClub) {
    if (currentLeague.has(c)) continue;
    const live = st.filter((s) => s.rank !== 'DeprecatedRank' && s.end === undefined && !leaguesBySeason.has(s.l));
    const pref = live.filter((s) => s.rank === 'PreferredRank');
    const pick = (pref.length ? pref : live).sort((a, b) => b.start - a.start)[0];
    if (pick) currentLeague.set(c, pick.l);
  }
}
const currentCount = {};
for (const l of currentLeague.values()) currentCount[l] = (currentCount[l] ?? 0) + 1;
log(
  `  ${scope.size} Vereine im Umfeld; aktuelle Ligen: ` +
    LEAGUES.map((l) => `${l.key}=${currentCount[l.id] ?? 0}${leaguesBySeason.has(l.id) ? '*' : ''}`).join(' ')
);

// =====================================================================
// 2. Kandidaten: Spieler mit Station bei Vereinen im Umfeld
// =====================================================================
log('2/6 Kandidaten …');
const scopeIds = [...scope].sort();
const candRows = await batched(scopeIds, 12, 'Kandidaten', (batch) =>
  selectSplit(batch, (ids) =>
    `SELECT DISTINCT ?p ?sl ?club WHERE {
      VALUES ?club { ${values(ids)} }
      ?p p:P54/ps:P54 ?club .
      ?p wikibase:sitelinks ?sl .
      FILTER(?sl >= ${Math.min(MIN_SITELINKS, 2)})
      FILTER NOT EXISTS { ?p wdt:P21 wd:Q6581072 }
    }`,
    'kandidaten'
  )
);
const candidates = new Map(); // p -> sitelinks
for (const r of candRows) candidates.set(qid(r.p), Number(r.sl));
let selected = [...candidates.entries()].filter(([, sl]) => sl >= MIN_SITELINKS).sort((a, b) => b[1] - a[1]);
if (selected.length > MAX_PLAYERS) selected = selected.slice(0, MAX_PLAYERS);
log(`  ${candidates.size} Kandidaten, nach Bekanntheit ausgewählt: ${selected.length} (Sitelinks ≥ ${selected.at(-1)?.[1]})`);

// 2b. Aktuelle Kader: offene Stationen (ohne Enddatum, Beginn in den letzten Jahren) bei aktuellen Ligavereinen,
// damit auch weniger bekannte aktuelle Profis gefunden werden. Werden hinten angehängt (Cache-stabil).
const selectedSet = new Set(selected.map(([p]) => p));
const currentClubIds = [...currentLeague.keys()].sort();
const squadRows = await batched(currentClubIds, 20, 'Aktuelle Kader', (batch) =>
  selectSplit(batch, (ids) =>
    `SELECT DISTINCT ?p ?sl WHERE {
      VALUES ?club { ${values(ids)} }
      ?p p:P54 ?st . ?st ps:P54 ?club ; pq:P580 ?start .
      FILTER(YEAR(?start) >= ${NOW_YEAR - 6})
      FILTER NOT EXISTS { ?st pq:P582 ?end }
      ?p wikibase:sitelinks ?sl . FILTER(?sl >= ${MIN_SITELINKS_CURRENT})
      FILTER NOT EXISTS { ?p wdt:P21 wd:Q6581072 }
      FILTER NOT EXISTS { ?p wdt:P570 ?death }
    }`,
    'kader'
  )
);
const extra = [...new Map(squadRows.map((r) => [qid(r.p), Number(r.sl)])).entries()]
  .filter(([p]) => !selectedSet.has(p))
  .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
  .slice(0, MAX_SQUAD_EXTRA);
selected.push(...extra);
const playerIds = selected.map(([p]) => p);
log(`  + ${extra.length} aus aktuellen Kadern → ${playerIds.length} Spieler`);

// =====================================================================
// 3. Spieler-Details
// =====================================================================
log('3/6 Spieler-Details …');
const P = new Map(playerIds.map((id) => [id, { id, labels: {}, alt: [], born: [], sport: [], cit: [], birthUk: [], pos: [], st: new Map(), sl: 0, dewiki: false }]));

// Labels, Aliase, deutscher Wikipedia-Artikel über die Wikidata-API (schnell, 50 je Anfrage)
await batched(playerIds, 50, 'Labels (API)', async (ids) => {
  const res = await api.entities(ids, { sitefilter: 'dewiki' });
  for (const [id, e] of res) {
    const o = P.get(id);
    if (!o) continue;
    o.labels = e.labels;
    o.alt = e.aliases;
    o.dewiki = e.sitelinks.includes('dewiki');
  }
  return [];
});
await batched(playerIds, 300, 'Basisdaten', async (batch) => {
  const rows = await selectSplit(batch, (ids) =>
    `SELECT ?p ?born ?sl WHERE { VALUES ?p { ${values(ids)} } ?p wikibase:sitelinks ?sl . OPTIONAL { ?p wdt:P569 ?born } }`,
    'basis'
  );
  for (const r of rows) {
    const o = P.get(qid(r.p));
    o.sl = Number(r.sl);
    const y = year(r.born);
    if (y && !o.born.includes(y)) o.born.push(y);
  }
  return [];
});
await batched(playerIds, 300, 'Nationen/Positionen', async (batch) => {
  const rows = await selectSplit(batch, (ids) =>
    `SELECT ?p ?k ?v WHERE {
      VALUES ?p { ${values(ids)} }
      { ?p wdt:P1532 ?v BIND('s' AS ?k) } UNION { ?p wdt:P27 ?v BIND('c' AS ?k) } UNION { ?p wdt:P413 ?v BIND('p' AS ?k) }
    }`,
    'nationen'
  );
  for (const r of rows) {
    const o = P.get(qid(r.p));
    const v = qid(r.v);
    const list = r.k === 's' ? o.sport : r.k === 'c' ? o.cit : o.pos;
    if (!list.includes(v)) list.push(v);
  }
  return [];
});
await batched(playerIds, 200, 'Stationen', async (batch) => {
  const rows = await selectSplit(batch, (ids) =>
    `SELECT ?p ?st ?team ?rank ?start ?end WHERE {
      VALUES ?p { ${values(ids)} }
      ?p p:P54 ?st . ?st ps:P54 ?team ; wikibase:rank ?rank .
      OPTIONAL { ?st pq:P580 ?start } OPTIONAL { ?st pq:P582 ?end }
    }`,
    'stationen'
  );
  for (const r of rows) {
    if (r.rank.endsWith('DeprecatedRank')) continue;
    const o = P.get(qid(r.p));
    const key = r.st.slice(r.st.lastIndexOf('/') + 1);
    let s = o.st.get(key);
    if (!s) o.st.set(key, (s = { team: qid(r.team), from: [], to: [], apps: [], goals: [], acq: [] }));
    const f = year(r.start);
    const t = year(r.end);
    if (f) s.from.push(f);
    if (t) s.to.push(t);
  }
  return [];
});
await batched(playerIds, 200, 'Einsätze/Tore', async (batch) => {
  const rows = await selectSplit(batch, (ids) =>
    `SELECT ?p ?st ?k ?v WHERE {
      VALUES ?p { ${values(ids)} }
      ?p p:P54 ?st .
      { ?st pq:P1350 ?v BIND('a' AS ?k) } UNION { ?st pq:P1351 ?v BIND('g' AS ?k) } UNION { ?st pq:P1642 ?v BIND('q' AS ?k) }
    }`,
    'qualifier'
  );
  for (const r of rows) {
    const o = P.get(qid(r.p));
    const s = o.st.get(r.st.slice(r.st.lastIndexOf('/') + 1));
    if (!s) continue;
    if (r.k === 'q') s.acq.push(qid(r.v));
    else if (/^\d+$/.test(r.v)) (r.k === 'a' ? s.apps : s.goals).push(Number(r.v));
  }
  return [];
});

// Geburtsort-Landesteil nur für Spieler mit Staatsbürgerschaft Vereinigtes Königreich ohne Sportnation
const ukOnly = playerIds.filter((id) => {
  const o = P.get(id);
  return o.sport.length === 0 && o.cit.some((c) => c === 'Q145' || c === 'Q174193');
});
await batched(ukOnly, 150, 'UK-Landesteile', async (ids) => {
  const rows = await sp.select(
    `SELECT DISTINCT ?p ?v WHERE {
      VALUES ?p { ${values(ids)} } VALUES ?v { wd:Q21 wd:Q22 wd:Q25 wd:Q26 }
      ?p wdt:P19/wdt:P131* ?v .
    }`,
    'uk'
  );
  for (const r of rows) P.get(qid(r.p)).birthUk.push(qid(r.v));
  return [];
});

// =====================================================================
// 4. Teams aus den Karrieren
// =====================================================================
log('4/6 Teams …');
const teamIds = new Set();
for (const o of P.values()) for (const s of o.st.values()) teamIds.add(s.team);
const T = new Map([...teamIds].map((id) => [id, { id, labels: {}, types: [], parents: [], country: [], sl: 0, colors: [], short: [], alt: [] }]));
const teamList = [...teamIds].sort();
await batched(teamList, 50, 'Team-Labels (API)', async (ids) => {
  const res = await api.entities(ids);
  for (const [id, e] of res) {
    const o = T.get(id);
    if (!o) continue;
    o.labels = e.labels;
    o.alt = e.aliases;
  }
  return [];
});
await batched(teamList, 300, 'Team-Basis', async (batch) => {
  const rows = await selectSplit(batch, (ids) =>
    `SELECT ?t ?sl ?country ?parent WHERE {
      VALUES ?t { ${values(ids)} }
      ?t wikibase:sitelinks ?sl .
      OPTIONAL { ?t wdt:P17 ?country }
      OPTIONAL { ?t wdt:P831 ?parent }
    }`,
    'team-basis'
  );
  for (const r of rows) {
    const o = T.get(qid(r.t));
    o.sl = Number(r.sl);
    if (r.parent && !o.parents.includes(qid(r.parent))) o.parents.push(qid(r.parent));
    if (r.country && !o.country.includes(qid(r.country))) o.country.push(qid(r.country));
  }
  return [];
});
await batched(teamList, 300, 'Team-Typen', async (ids) => {
  const rows = await sp.select(`SELECT ?t ?type WHERE { VALUES ?t { ${values(ids)} } ?t wdt:P31 ?type }`, 'team-typen');
  for (const r of rows) T.get(qid(r.t)).types.push(qid(r.type));
  return [];
});
const typeIds = [...new Set([...T.values()].flatMap((t) => t.types))];
const typeLabel = new Map();
await batched(typeIds, 400, 'Typ-Labels', async (ids) => {
  const rows = await sp.select(
    `SELECT ?x ?l WHERE { VALUES ?x { ${values(ids)} } ?x rdfs:label ?l FILTER(lang(?l)='en') }`,
    'typ-labels'
  );
  for (const r of rows) typeLabel.set(qid(r.x), r.l);
  return [];
});
for (const t of T.values()) {
  t.kind = classifyTeam({
    ...t.labels,
    typeIds: t.types,
    typeLabels: t.types.map((x) => typeLabel.get(x) ?? ''),
    // P831 zählt nur, wenn der Mutterverein selbst Fußballer-Station ist (sonst z. B. Multisportverein → FC Barcelona fälschlich „Reserve“)
    hasParent: t.parents.some((x) => x !== t.id && T.has(x))
  });
}
const clubTeamIds = [...T.values()].filter((t) => t.kind === 'club').map((t) => t.id);
const kinds = {};
for (const t of T.values()) kinds[t.kind] = (kinds[t.kind] ?? 0) + 1;
log(`  ${T.size} Teams: ${JSON.stringify(kinds)}`);

await batched(clubTeamIds, 300, 'Farben', async (ids) => {
  const rows = await sp.select(
    `SELECT ?t ?color ?hex ?ord ?cl WHERE {
      VALUES ?t { ${values(ids)} }
      ?t p:P6364 ?cs . ?cs ps:P6364 ?color .
      OPTIONAL { ?cs pq:P1545 ?ord }
      OPTIONAL { ?color wdt:P465 ?hex }
      OPTIONAL { ?color rdfs:label ?cl FILTER(lang(?cl)='en') }
    }`,
    'farben'
  );
  for (const r of rows) {
    const o = T.get(qid(r.t));
    const hex = r.hex && /^[0-9a-fA-F]{6}$/.test(r.hex) ? r.hex.toLowerCase() : colorFromName(r.cl);
    if (hex) o.colors.push({ hex, ord: r.ord !== undefined ? Number(r.ord) : undefined });
  }
  return [];
});
await batched(clubTeamIds, 300, 'Kurznamen/Aliase', async (ids) => {
  const rows = await sp.select(
    `SELECT ?t ?k ?v WHERE {
      VALUES ?t { ${values(ids)} }
      ?t wdt:P1813 ?v FILTER(lang(?v) IN ('de','en','mul')) BIND('s' AS ?k)
    }`,
    'kurznamen'
  );
  for (const r of rows) {
    const o = T.get(qid(r.t));
    (r.k === 's' ? o.short : o.alt).push(r.v);
  }
  return [];
});
// Landesteil für britische Vereine
const ukClubs = clubTeamIds.filter((id) => T.get(id).country.some((c) => c === 'Q145' || c === 'Q174193'));
await batched(ukClubs, 150, 'UK-Vereine', async (ids) => {
  const rows = await sp.select(
    `SELECT DISTINCT ?t ?v WHERE {
      VALUES ?t { ${values(ids)} } VALUES ?v { wd:Q21 wd:Q22 wd:Q25 wd:Q26 }
      ?t (wdt:P131|wdt:P159|wdt:P115/wdt:P131)/wdt:P131* ?v .
    }`,
    'uk-vereine'
  );
  for (const r of rows) T.get(qid(r.t)).ukPart = qid(r.v);
  return [];
});

// =====================================================================
// 5. Länder, Positionen, Leihen
// =====================================================================
log('5/6 Länder und Positionen …');
const countryIds = new Set();
for (const o of P.values()) for (const c of [...o.sport, ...o.cit]) countryIds.add(c);
for (const t of T.values()) for (const c of t.country) countryIds.add(c);
const iso = new Map();
await batched([...countryIds].sort(), 400, 'ISO-Codes', async (ids) => {
  const rows = await sp.select(`SELECT ?c ?iso WHERE { VALUES ?c { ${values(ids)} } ?c wdt:P297 ?iso }`, 'iso');
  for (const r of rows) iso.set(qid(r.c), r.iso.toLowerCase());
  return [];
});
const countryCode = (c, allowHistoric = false) =>
  COUNTRY_SPECIAL[c] ?? iso.get(c) ?? (allowHistoric ? COUNTRY_HISTORIC_FALLBACK[c] : undefined);

const posIds = [...new Set([...P.values()].flatMap((o) => o.pos))];
const posLabel = new Map();
await batched(posIds, 400, 'Positionen', async (ids) => {
  const rows = await sp.select(
    `SELECT ?x ?l WHERE { VALUES ?x { ${values(ids)} } ?x rdfs:label ?l FILTER(lang(?l)='en') }`,
    'pos-labels'
  );
  for (const r of rows) posLabel.set(qid(r.x), r.l.toLowerCase());
  return [];
});
const mapPos = (label) => {
  if (!label) return null;
  if (/goalkeeper|goaltender|keeper/.test(label)) return 'TW';
  if (/back\b|defender|sweeper|libero|stopper|centre-half|center-half|full-back|wing-back|fullback/.test(label)) {
    return /wing half/.test(label) ? 'MF' : 'AB';
  }
  if (/midfield|wing half|half-back|halfback|playmaker|regista|mezzala|trequartista/.test(label)) return 'MF';
  if (/forward|striker|winger|wing\b|attacker|centre-forward|outside (left|right)|inside (left|right)/.test(label)) return 'ST';
  return null;
};
const acqIds = [...new Set([...P.values()].flatMap((o) => [...o.st.values()].flatMap((s) => s.acq)))];
const loanAcq = new Set();
await batched(acqIds, 400, 'Transferarten', async (ids) => {
  const rows = await sp.select(
    `SELECT ?x ?l WHERE { VALUES ?x { ${values(ids)} } ?x rdfs:label ?l FILTER(lang(?l)='en') }`,
    'acq-labels'
  );
  for (const r of rows) if (/loan/i.test(r.l)) loanAcq.add(qid(r.x));
  return [];
});

// =====================================================================
// 6. Zusammenbauen
// =====================================================================
log('6/6 Zusammenbauen …');
const pickName = (labels) => labels.de || labels.mul || labels.en || '';

// --- Spieler ---
const usedClubs = new Set();
const playersOut = [];
let dropped = 0;
for (const o of P.values()) {
  const name = pickName(o.labels);
  if (!name || /^Q\d+$/.test(name) || EXCLUDE_PLAYERS.has(Number(String(o.id).replace(/^Q/, '')))) {
    dropped++;
    continue;
  }
  const stints = [];
  const natTeams = new Map(); // country -> caps
  let caps;
  let intlGoals;
  for (const s of o.st.values()) {
    const t = T.get(s.team);
    if (!t) continue;
    const from = s.from.length ? Math.min(...s.from) : undefined;
    const to = s.to.length ? Math.max(...s.to) : undefined;
    const apps = s.apps.length ? Math.max(...s.apps) : undefined;
    const goals = s.goals.length ? Math.max(...s.goals) : undefined;
    if (t.kind === 'national') {
      let cc = t.country.map((c) => countryCode(c, true)).find(Boolean);
      const en = (t.labels.en ?? '').toLowerCase();
      if (/^england/.test(en)) cc = 'gb-eng';
      else if (/^scotland/.test(en)) cc = 'gb-sct';
      else if (/^wales/.test(en)) cc = 'gb-wls';
      else if (/^northern ireland/.test(en)) cc = 'gb-nir';
      if (cc) natTeams.set(cc, (natTeams.get(cc) ?? 0) + (apps ?? 0) + 0.001);
      if (apps !== undefined) caps = (caps ?? 0) + apps;
      if (goals !== undefined) intlGoals = (intlGoals ?? 0) + goals;
      continue;
    }
    if (t.kind !== 'club') continue;
    const st = { club: t.id };
    if (from) st.from = from;
    if (to && (!from || to >= from)) st.to = to;
    if (apps !== undefined) st.apps = apps;
    if (goals !== undefined) st.goals = goals;
    if (s.acq.some((a) => loanAcq.has(a))) st.loan = true;
    stints.push(st);
  }
  if (stints.length === 0) {
    dropped++;
    continue;
  }
  stints.sort((a, b) => (a.from ?? 9999) - (b.from ?? 9999) || (a.to ?? 9999) - (b.to ?? 9999));
  for (const st of stints) usedClubs.add(st.club);

  // Nationen: Nationalteam (meiste Einsätze zuerst) → Sportnation → Staatsbürgerschaften
  const nations = [];
  const add = (c) => {
    if (c && !nations.includes(c)) nations.push(c);
  };
  [...natTeams.entries()].sort((a, b) => b[1] - a[1]).forEach(([c]) => add(c));
  o.sport.forEach((c) => add(countryCode(c)));
  if (o.cit.some((c) => c === 'Q145' || c === 'Q174193') && !nations.some((n) => n.startsWith('gb-'))) {
    o.birthUk.forEach((c) => add(COUNTRY_SPECIAL[c]));
  }
  o.cit.forEach((c) => add(countryCode(c)));
  if (nations.length === 0) [...o.sport, ...o.cit].forEach((c) => add(countryCode(c, true)));
  let nat = nations.some((n) => n.startsWith('gb-')) ? nations.filter((n) => n !== 'gb') : nations;
  nat = nat.slice(0, 3);

  const positions = [...new Set(o.pos.map((p) => mapPos(posLabel.get(p))).filter(Boolean))];

  // Aliase: nur solche, die für die Suche etwas bringen
  const nameWords = norm(name).split(' ');
  const aliasCands = [o.labels.en, o.labels.mul, o.labels.de, ...o.alt].filter(Boolean);
  const aliases = [];
  const seenNorm = new Set([norm(name)]);
  for (const a of aliasCands.sort((x, y) => x.length - y.length)) {
    if (a.length > 32 || /[(),]/.test(a)) continue;
    const n = norm(a);
    if (!n || seenNorm.has(n)) continue;
    const words = n.split(' ');
    if (words.every((w) => nameWords.some((x) => x.startsWith(w)))) continue; // redundant
    seenNorm.add(n);
    aliases.push(a);
    if (aliases.length >= 3) break;
  }

  playersOut.push({
    id: o.id,
    name,
    aliases,
    born: o.born.length ? Math.min(...o.born) : undefined,
    nations: nat,
    positions,
    stints,
    caps: caps,
    intlGoals: caps !== undefined ? intlGoals : undefined,
    sl: o.sl,
    dewiki: o.dewiki
  });
}

// Bekanntheit: log-skaliert zwischen Schwelle und 99,9-Perzentil, +/- für deutschen Wikipedia-Artikel
function fameScale(values, lowQ = 0, highQ = 0.999) {
  const sorted = [...values].sort((a, b) => a - b);
  const lo = Math.max(1, sorted[Math.floor(lowQ * (sorted.length - 1))] ?? 1);
  const hi = Math.max(lo + 1, sorted[Math.floor(highQ * (sorted.length - 1))] ?? lo + 1);
  return (v) => Math.max(1, Math.min(100, Math.round((100 * (Math.log(v) - Math.log(lo))) / (Math.log(hi) - Math.log(lo)))));
}
const pf = fameScale(playersOut.map((p) => p.sl));
for (const p of playersOut) {
  p.fame = Math.max(1, Math.min(100, pf(p.sl) + (p.dewiki ? 3 : -5)));
}
playersOut.sort((a, b) => b.fame - a.fame || b.sl - a.sl);

// --- Vereine ---
const curated = curatedIndex();
const clubsOut = [];
const cf = fameScale([...usedClubs].map((id) => T.get(id).sl || 1), 0, 0.995);
for (const id of usedClubs) {
  const t = T.get(id);
  const name = pickName(t.labels);
  const allNames = [t.labels.en, t.labels.de, t.labels.mul, ...t.alt].filter(Boolean);
  let cur = null;
  for (const n of allNames) {
    cur = curated.get(norm(n));
    if (cur) break;
  }
  if (cur) cur.used = true;
  let country = t.ukPart ? COUNTRY_SPECIAL[t.ukPart] : t.country.map((c) => countryCode(c, true)).find(Boolean);
  const league = currentLeague.get(id);
  if (!country && league) country = LEAGUE_BY_ID.get(league).country;
  if (country === 'gb' && league) {
    const lc = LEAGUE_BY_ID.get(league).country;
    if (lc.startsWith('gb-')) country = lc;
  }
  let colors = null;
  if (cur) colors = cur.colors;
  else if (t.colors.length) {
    const ordered = t.colors.every((c) => c.ord !== undefined);
    const list = ordered ? [...t.colors].sort((a, b) => a.ord - b.ord) : t.colors;
    colors = pickColors(
      list.map((c) => c.hex),
      ordered
    );
  }
  if (!colors) colors = colorsFromId(id);
  const short = cur?.short ?? autoShort(name, t.short);
  const aliases = [];
  const seen = new Set([norm(name), norm(short)]);
  for (const a of [t.labels.en, ...(cur?.names ?? []), t.labels.mul, ...t.short].filter(Boolean)) {
    const n = norm(a);
    if (!n || seen.has(n) || a.length > 40) continue;
    seen.add(n);
    aliases.push(a);
    if (aliases.length >= 3) break;
  }
  clubsOut.push({
    id,
    name,
    short,
    aliases,
    country: country ?? 'xx',
    league,
    colors,
    fame: cf(t.sl || 1)
  });
}
clubsOut.sort((a, b) => b.fame - a.fame || a.name.localeCompare(b.name));

const unusedCurated = [...new Set([...curated.values()])].filter((c) => !c.used).map((c) => c.short);
if (unusedCurated.length) log(`  Hinweis: kuratierte Vereine ohne Treffer: ${unusedCurated.join(', ')}`);

const encoded = encodeDb({
  version: TODAY,
  generated: new Date().toISOString(),
  source: 'Wikidata (CC0) – https://www.wikidata.org',
  leagues: LEAGUES,
  clubs: clubsOut,
  players: playersOut
});
const json = stringifyDb(encoded);
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, json);
log(
  `Fertig: ${playersOut.length} Spieler (${dropped} verworfen), ${clubsOut.length} Vereine, ` +
    `${(json.length / 1024 / 1024).toFixed(2)} MB → ${OUT}`
);
if (skipped.length) log(`  ⚠ ${skipped.length} Datensätze übersprungen: ${skipped.slice(0, 20).join(' ')}`);
if (skipped.length > 200) {
  console.error('Zu viele übersprungene Datensätze – Abbruch');
  process.exit(1);
}
log(`SPARQL: ${sp.stats.requests} Anfragen, ${sp.stats.cached} aus Cache, ${sp.stats.retries} Wiederholungen; API: ${api.stats.requests} Anfragen, ${api.stats.cached} aus Cache`);
