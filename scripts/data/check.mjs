#!/usr/bin/env node
// Plausibilitätsprüfung für public/data/football.json. Exit-Code ≠ 0 bei Fehlern,
// damit kein kaputter Datensatz veröffentlicht wird.
//
//   node scripts/data/check.mjs [DATEI] [--min-players N] [--min-clubs N] [--max-mb N]
import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEAGUES } from './curated.mjs';
import { norm } from './lib/clubs.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
};
const file = resolve(args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))) ?? resolve(here, '../../public/data/football.json'));
const MIN_PLAYERS = Number(opt('min-players', 12000));
const MIN_CLUBS = Number(opt('min-clubs', 1500));
const MAX_MB = Number(opt('max-mb', 8));

let stats = null;
const errors = [];
const warnings = [];
const fail = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

let raw;
try {
  raw = JSON.parse(readFileSync(file, 'utf8'));
} catch (e) {
  console.error(`✗ Datei nicht lesbar: ${file}: ${e.message}`);
  process.exit(1);
}
const sizeMb = statSync(file).size / 1024 / 1024;

// ---------- Struktur ----------
if (raw.format !== 1) fail(`Unbekanntes Format ${raw.format}`);
if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.version ?? '')) fail(`Ungültige Version ${raw.version}`);
for (const k of ['leagues', 'clubs', 'players']) if (!Array.isArray(raw[k])) fail(`Feld ${k} fehlt`);
if (errors.length) finish();

const clubs = raw.clubs.map(([id, name, short, country, league, c1, c2, fame, aliases]) => ({
  id: 'Q' + id, name, short, country, league, colors: [c1, c2], fame, aliases: aliases ?? []
}));
const leagues = raw.leagues.map(([id, name, short, country, tier, key]) => ({ id: 'Q' + id, name, short, country, tier, key }));
const players = raw.players.map(([id, name, aliases, born, nations, pos, fame, stints, caps, intlGoals]) => ({
  id: 'Q' + id, name, aliases: aliases || [], born, nations, pos, fame, stints, caps, intlGoals
}));

if (leagues.length !== LEAGUES.length) fail(`Ligen: ${leagues.length} statt ${LEAGUES.length}`);
if (players.length < MIN_PLAYERS) fail(`Zu wenige Spieler: ${players.length} < ${MIN_PLAYERS}`);
if (clubs.length < MIN_CLUBS) fail(`Zu wenige Vereine: ${clubs.length} < ${MIN_CLUBS}`);
if (sizeMb > MAX_MB) fail(`Datei zu groß: ${sizeMb.toFixed(2)} MB > ${MAX_MB} MB`);

const ids = new Set();
const COUNTRY = /^([a-z]{2}|gb-(eng|sct|wls|nir)|xx)$/;
const HEX = /^[0-9a-f]{6}$/;
let badClub = 0;
for (const c of clubs) {
  if (ids.has(c.id)) fail(`Doppelte ID ${c.id}`);
  ids.add(c.id);
  if (!c.name || !c.short || !COUNTRY.test(c.country) || !HEX.test(c.colors[0]) || !HEX.test(c.colors[1])) badClub++;
  if (c.league < -1 || c.league >= leagues.length) fail(`Verein ${c.id}: Ligaindex ${c.league}`);
}
if (badClub) fail(`${badClub} Vereine mit fehlerhaften Feldern`);
let badPlayer = 0;
let noNation = 0;
let withApps = 0;
let stintCount = 0;
let noPos = 0;
for (const p of players) {
  if (ids.has(p.id)) fail(`Doppelte ID ${p.id}`);
  ids.add(p.id);
  if (!p.name || !Array.isArray(p.stints) || p.stints.length === 0 || !(p.fame >= 0 && p.fame <= 100)) badPlayer++;
  if (!p.nations.length) noNation++;
  if (!p.pos) noPos++;
  for (const n of p.nations) if (!COUNTRY.test(n)) badPlayer++;
  for (const s of p.stints) {
    stintCount++;
    if (!(s[0] >= 0 && s[0] < clubs.length)) badPlayer++;
    if (s.length > 3 && s[3] >= 0) withApps++;
  }
}
if (badPlayer) fail(`${badPlayer} fehlerhafte Spielerfelder`);
if (noNation > players.length * 0.05) fail(`${noNation} Spieler ohne Nation (> 5 %)`);
else if (noNation) warn(`${noNation} Spieler ohne Nation`);
if (noPos > players.length * 0.2) warn(`${noPos} Spieler ohne Position`);

// Ligen: jede Liga braucht aktuelle Vereine
const perLeague = new Map();
for (const c of clubs) if (c.league >= 0) perLeague.set(c.league, (perLeague.get(c.league) ?? 0) + 1);
leagues.forEach((l, i) => {
  const n = perLeague.get(i) ?? 0;
  if (n < 8) fail(`Liga ${l.name}: nur ${n} aktuelle Vereine`);
  else if (n > 30) warn(`Liga ${l.name}: ${n} aktuelle Vereine (ungewöhnlich viele)`);
});

// ---------- Stichproben ----------
const findPlayer = (name) =>
  players.filter((p) => norm(p.name) === norm(name) || p.aliases.some((a) => norm(a) === norm(name))).sort((a, b) => b.fame - a.fame)[0];
const clubNamesOf = (p) => p.stints.map((s) => clubs[s[0]]).flatMap((c) => [c.name, c.short, ...c.aliases].map(norm));
function sample(name, clubParts, nation) {
  const p = findPlayer(name);
  if (!p) return fail(`Stichprobe: ${name} fehlt`);
  const names = clubNamesOf(p);
  for (const part of clubParts) {
    if (!names.some((n) => n.includes(norm(part)))) fail(`Stichprobe: ${name} ohne Station „${part}“ (hat: ${p.stints.map((s) => clubs[s[0]].short).join(', ')})`);
  }
  if (nation && !p.nations.includes(nation)) fail(`Stichprobe: ${name} ohne Nation ${nation} (hat: ${p.nations.join(', ')})`);
  if (p.fame < 60) warn(`Stichprobe: ${name} hat nur fame ${p.fame}`);
}
sample('Thomas Müller', ['Bayern'], 'de');
sample('Lionel Messi', ['Barcelona', 'Paris Saint-Germain', 'Inter Miami'], 'ar');
sample('Robert Lewandowski', ['Lech', 'Dortmund', 'Bayern', 'Barcelona'], 'pl');
sample('Manuel Neuer', ['Schalke', 'Bayern'], 'de');
sample('Cristiano Ronaldo', ['Sporting', 'Manchester United', 'Real Madrid', 'Juventus', 'Nassr'], 'pt');
sample('Harry Kane', ['Tottenham', 'Bayern'], 'gb-eng');
sample('Erling Haaland', ['Salzburg', 'Dortmund', 'Manchester City'], 'no');
sample('Zinedine Zidane', ['Juventus', 'Real Madrid'], 'fr');
sample('Gareth Bale', ['Tottenham', 'Real Madrid'], 'gb-wls');

// Bayern soll aktuell in der Bundesliga sein, Kurzname 'Bayern'
const bl1 = leagues.findIndex((l) => l.key === 'bl1');
const bayern = clubs.find((c) => norm(c.name).includes('bayern') && c.short === 'Bayern');
if (!bayern) fail('FC Bayern (Kurzname „Bayern“) fehlt');
else if (bayern.league !== bl1) fail('FC Bayern ist nicht der Bundesliga zugeordnet');
const famous = players.slice().sort((a, b) => b.fame - a.fame).slice(0, 5).map((p) => p.name);

stats = {
  datei: `${sizeMb.toFixed(2)} MB`,
  version: raw.version,
  spieler: players.length,
  vereine: clubs.length,
  stationen: stintCount,
  'stationen mit einsätzen': `${((withApps / stintCount) * 100).toFixed(0)} %`,
  'mit länderspielen': players.filter((p) => p.caps !== undefined && p.caps >= 0).length,
  'bekannteste': famous.join(', ')
};
finish();

function finish() {
  if (stats) for (const [k, v] of Object.entries(stats)) console.log(`  ${k}: ${v}`);
  for (const w of warnings) console.log(`  ⚠ ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`  ✗ ${e}`);
    console.error(`✗ Prüfung fehlgeschlagen (${errors.length} Fehler): ${file}`);
    process.exit(1);
  }
  console.log(`✓ Prüfung bestanden: ${file}`);
  process.exit(0);
}
