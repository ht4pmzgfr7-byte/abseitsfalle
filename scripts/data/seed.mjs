#!/usr/bin/env node
// Handkuratierte Start-Datenbank (~70 Spieler) im finalen Format – nur als Notfall-/Testdatensatz.
// IDs ab Q9100… sind KÜNSTLICH (keine echten Wikidata-QIDs). Der echte Datensatz kommt aus build.mjs.
// Aufruf: node scripts/data/seed.mjs [ausgabe.json]
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLUBS, LEAGUES } from './curated.mjs';
import { encodeDb, stringifyDb } from './lib/format.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.argv[2] ?? resolve(here, '../../public/data/football.json'));

// Vereine: Kurzname aus curated.mjs → [deutscher Name, Land, Liga-Schlüssel]
const SEED_CLUBS = {
  Bayern: ['FC Bayern München', 'de', 'bl1'],
  BVB: ['Borussia Dortmund', 'de', 'bl1'],
  Gladbach: ['Borussia Mönchengladbach', 'de', 'bl1'],
  Schalke: ['FC Schalke 04', 'de', 'bl2'],
  Leverkusen: ['Bayer 04 Leverkusen', 'de', 'bl1'],
  Leipzig: ['RB Leipzig', 'de', 'bl1'],
  Frankfurt: ['Eintracht Frankfurt', 'de', 'bl1'],
  Wolfsburg: ['VfL Wolfsburg', 'de', 'bl1'],
  Stuttgart: ['VfB Stuttgart', 'de', 'bl1'],
  Werder: ['SV Werder Bremen', 'de', 'bl1'],
  Köln: ['1. FC Köln', 'de', 'bl1'],
  Hoffenheim: ['TSG 1899 Hoffenheim', 'de', 'bl1'],
  FCK: ['1. FC Kaiserslautern', 'de', 'bl2'],
  Nürnberg: ['1. FC Nürnberg', 'de', 'bl2'],
  Bochum: ['VfL Bochum', 'de', 'bl2'],
  KSC: ['Karlsruher SC', 'de', 'bl2'],
  ManUtd: ['Manchester United', 'gb-eng', 'pl'],
  ManCity: ['Manchester City', 'gb-eng', 'pl'],
  Liverpool: ['FC Liverpool', 'gb-eng', 'pl'],
  Chelsea: ['FC Chelsea', 'gb-eng', 'pl'],
  Arsenal: ['FC Arsenal', 'gb-eng', 'pl'],
  Spurs: ['Tottenham Hotspur', 'gb-eng', 'pl'],
  Everton: ['FC Everton', 'gb-eng', 'pl'],
  'West Ham': ['West Ham United', 'gb-eng', 'pl'],
  Southampton: ['FC Southampton', 'gb-eng', 'elc'],
  Leicester: ['Leicester City', 'gb-eng', 'elc'],
  Birmingham: ['Birmingham City', 'gb-eng', 'elc'],
  Real: ['Real Madrid', 'es', 'laliga'],
  'Barça': ['FC Barcelona', 'es', 'laliga'],
  'Atlético': ['Atlético Madrid', 'es', 'laliga'],
  Sevilla: ['FC Sevilla', 'es', 'laliga'],
  Sociedad: ['Real Sociedad', 'es', 'laliga'],
  Juve: ['Juventus Turin', 'it', 'seriea'],
  Milan: ['AC Mailand', 'it', 'seriea'],
  Inter: ['Inter Mailand', 'it', 'seriea'],
  Napoli: ['SSC Neapel', 'it', 'seriea'],
  Roma: ['AS Rom', 'it', 'seriea'],
  Lazio: ['Lazio Rom', 'it', 'seriea'],
  Fiorentina: ['AC Florenz', 'it', 'seriea'],
  Parma: ['Parma Calcio', 'it', 'seriea'],
  PSG: ['Paris Saint-Germain', 'fr', 'ligue1'],
  OM: ['Olympique Marseille', 'fr', 'ligue1'],
  Lyon: ['Olympique Lyon', 'fr', 'ligue1'],
  Monaco: ['AS Monaco', 'fr', 'ligue1'],
  Rennes: ['Stade Rennes', 'fr', 'ligue1'],
  'St-Étienne': ['AS Saint-Étienne', 'fr', null],
  Ajax: ['Ajax Amsterdam', 'nl', 'ere'],
  PSV: ['PSV Eindhoven', 'nl', 'ere'],
  Groningen: ['FC Groningen', 'nl', 'ere'],
  Benfica: ['Benfica Lissabon', 'pt', 'por'],
  Sporting: ['Sporting Lissabon', 'pt', 'por'],
  Galatasaray: ['Galatasaray Istanbul', 'tr', 'tur'],
  'Fenerbahçe': ['Fenerbahçe Istanbul', 'tr', 'tur'],
  Celtic: ['Celtic Glasgow', 'gb-sct', 'sco'],
  Genk: ['KRC Genk', 'be', 'bel'],
  Salzburg: ['Red Bull Salzburg', 'at', 'aut'],
  Basel: ['FC Basel', 'ch', 'sui'],
  Lech: ['Lech Posen', 'pl', 'pol'],
  'Górnik': ['Górnik Zabrze', 'pl', 'pol'],
  Miami: ['Inter Miami', 'us', 'mls'],
  Galaxy: ['LA Galaxy', 'us', 'mls'],
  Vancouver: ['Vancouver Whitecaps', 'ca', 'mls'],
  NYCFC: ['New York City FC', 'us', 'mls'],
  'Al-Nassr': ['al-Nassr', 'sa', 'sau'],
  'Al-Ittihad': ['al-Ittihad', 'sa', 'sau'],
  Santos: ['FC Santos', 'br', null],
  'Dinamo Zagreb': ['Dinamo Zagreb', 'hr', null],
  // ohne kuratierte Farben
  Znicz: ['Znicz Pruszków', 'pl', null, 'Znicz', '1e5aa8', 'ffffff'],
  Ahlen: ['Rot Weiss Ahlen', 'de', null, 'Ahlen', 'e2001a', 'ffffff'],
  Molde: ['Molde FK', 'no', null, 'Molde', '0055a4', 'ffffff'],
  Bryne: ['Bryne FK', 'no', null, 'Bryne', 'e2001a', 'ffffff'],
  Malmö: ['Malmö FF', 'se', null, 'Malmö', '6cace4', 'ffffff'],
  Cruzeiro: ['Cruzeiro EC', 'br', null, 'Cruzeiro', '0047ab', 'ffffff'],
  Corinthians: ['Corinthians São Paulo', 'br', null],
  Nacional: ['Club Nacional', 'uy', null, 'Nacional', 'ffffff', '0047ab'],
  Lens: ['RC Lens', 'fr', 'ligue1'],
  Metz: ['FC Metz', 'fr', null],
  Basel2: null
};

// [Name, Geburtsjahr, Nationen, Positionen, Länderspiele|null, Stationen 'Kurzname von-bis' (L = Leihe), Aliase?, fame]
const P = [
  ['Thomas Müller', 1989, 'de', 'MF ST', 131, 'Bayern 2008-2025; Vancouver 2025-', ['Müller'], 92],
  ['Manuel Neuer', 1986, 'de', 'TW', 124, 'Schalke 2005-2011; Bayern 2011-', [], 93],
  ['Joshua Kimmich', 1995, 'de', 'MF AB', null, 'Leipzig 2013-2015; Bayern 2015-', [], 85],
  ['Robert Lewandowski', 1988, 'pl', 'ST', null, 'Znicz 2006-2008; Lech 2008-2010; BVB 2010-2014; Bayern 2014-2022; Barça 2022-', ['Lewy'], 97],
  ['Lionel Messi', 1987, 'ar es', 'ST', null, 'Barça 2004-2021; PSG 2021-2023; Miami 2023-', ['Leo Messi'], 100],
  ['Cristiano Ronaldo', 1985, 'pt', 'ST', null, 'Sporting 2002-2003; ManUtd 2003-2009; Real 2009-2018; Juve 2018-2021; ManUtd 2021-2022; Al-Nassr 2023-', ['CR7'], 100],
  ['Marco Reus', 1989, 'de', 'MF ST', null, 'Ahlen 2007-2009; Gladbach 2009-2012; BVB 2012-2024; Galaxy 2024-', [], 82],
  ['Mats Hummels', 1988, 'de', 'AB', null, 'Bayern 2006-2009; BVB 2008-2016; Bayern 2016-2019; BVB 2019-2024; Roma 2024-2025', [], 82],
  ['Toni Kroos', 1990, 'de', 'MF', 114, 'Bayern 2007-2014; Leverkusen 2009-2010 L; Real 2014-2024', [], 90],
  ['Bastian Schweinsteiger', 1984, 'de', 'MF', 121, 'Bayern 2002-2015; ManUtd 2015-2017', ['Schweini'], 86],
  ['Philipp Lahm', 1983, 'de', 'AB', 113, 'Bayern 2002-2017; Stuttgart 2003-2005 L', [], 86],
  ['Miroslav Klose', 1978, 'de pl', 'ST', 137, 'FCK 1999-2004; Werder 2004-2007; Bayern 2007-2011; Lazio 2011-2016', [], 88],
  ['Lukas Podolski', 1985, 'de pl', 'ST', 130, 'Köln 2003-2006; Bayern 2006-2009; Köln 2009-2012; Arsenal 2012-2015; Inter 2015-2015 L; Galatasaray 2015-2017; Górnik 2021-', ['Poldi'], 85],
  ['Mesut Özil', 1988, 'de tr', 'MF', 92, 'Schalke 2006-2008; Werder 2008-2010; Real 2010-2013; Arsenal 2013-2021; Fenerbahçe 2021-2022', [], 90],
  ['İlkay Gündoğan', 1990, 'de tr', 'MF', null, 'Nürnberg 2009-2011; BVB 2011-2016; ManCity 2016-2023; Barça 2023-2024; ManCity 2024-2025; Galatasaray 2025-', [], 83],
  ['Leroy Sané', 1996, 'de', 'ST', null, 'Schalke 2014-2016; ManCity 2016-2020; Bayern 2020-2025; Galatasaray 2025-', [], 80],
  ['Kai Havertz', 1999, 'de', 'ST MF', null, 'Leverkusen 2016-2020; Chelsea 2020-2023; Arsenal 2023-', [], 80],
  ['Jamal Musiala', 2003, 'de gb-eng', 'MF', null, 'Bayern 2020-', [], 80],
  ['Florian Wirtz', 2003, 'de', 'MF', null, 'Leverkusen 2020-2025; Liverpool 2025-', [], 78],
  ['Antonio Rüdiger', 1993, 'de', 'AB', null, 'Stuttgart 2011-2015; Roma 2015-2017; Chelsea 2017-2022; Real 2022-', [], 78],
  ['Marc-André ter Stegen', 1992, 'de', 'TW', null, 'Gladbach 2010-2014; Barça 2014-', [], 80],
  ['Serge Gnabry', 1995, 'de', 'ST', null, 'Arsenal 2012-2016; Werder 2016-2017; Bayern 2017-; Hoffenheim 2017-2018 L', [], 76],
  ['Leon Goretzka', 1995, 'de', 'MF', null, 'Bochum 2012-2013; Schalke 2013-2018; Bayern 2018-', [], 75],
  ['Timo Werner', 1996, 'de', 'ST', null, 'Stuttgart 2013-2016; Leipzig 2016-2020; Chelsea 2020-2022; Leipzig 2022-; Spurs 2024-2025 L', [], 75],
  ['Mario Götze', 1992, 'de', 'MF', null, 'BVB 2009-2013; Bayern 2013-2016; BVB 2016-2020; PSV 2020-2022; Frankfurt 2022-', [], 82],
  ['Michael Ballack', 1976, 'de', 'MF', 98, 'FCK 1997-1999; Leverkusen 1999-2002; Bayern 2002-2006; Chelsea 2006-2010; Leverkusen 2010-2012', [], 84],
  ['Oliver Kahn', 1969, 'de', 'TW', 86, 'KSC 1987-1994; Bayern 1994-2008', ['Titan'], 86],
  ['Lothar Matthäus', 1961, 'de', 'MF', 150, 'Gladbach 1979-1984; Bayern 1984-1988; Inter 1988-1992; Bayern 1992-2000', [], 88],
  ['Jürgen Klinsmann', 1964, 'de', 'ST', 108, 'Stuttgart 1984-1989; Inter 1989-1992; Monaco 1992-1994; Spurs 1994-1995; Bayern 1995-1997; Spurs 1998-1998', [], 84],
  ['Gerd Müller', 1945, 'de', 'ST', 62, 'Bayern 1964-1979', ['Bomber der Nation'], 88],
  ['Erling Haaland', 2000, 'no', 'ST', null, 'Bryne 2016-2017; Molde 2017-2019; Salzburg 2019-2020; BVB 2020-2022; ManCity 2022-', [], 92],
  ['Harry Kane', 1993, 'gb-eng', 'ST', null, 'Spurs 2011-2023; Leicester 2013-2013 L; Bayern 2023-', [], 90],
  ['Kylian Mbappé', 1998, 'fr', 'ST', null, 'Monaco 2015-2018; PSG 2017-2024; Real 2024-', [], 95],
  ['Neymar', 1992, 'br', 'ST', null, 'Santos 2009-2013; Barça 2013-2017; PSG 2017-2023; Santos 2025-', ['Neymar Jr.'], 96],
  ['Zlatan Ibrahimović', 1981, 'se', 'ST', null, 'Malmö 1999-2001; Ajax 2001-2004; Juve 2004-2006; Inter 2006-2009; Barça 2009-2011; Milan 2010-2012; PSG 2012-2016; ManUtd 2016-2018; Galaxy 2018-2019; Milan 2020-2023', ['Zlatan'], 94],
  ['Kevin De Bruyne', 1991, 'be', 'MF', null, 'Genk 2008-2012; Chelsea 2012-2014; Werder 2012-2013 L; Wolfsburg 2014-2015; ManCity 2015-2025; Napoli 2025-', ['KDB'], 90],
  ['Mohamed Salah', 1992, 'eg', 'ST', null, 'Basel 2012-2014; Chelsea 2014-2016; Fiorentina 2015-2015 L; Roma 2015-2017; Liverpool 2017-', ['Mo Salah'], 93],
  ['Virgil van Dijk', 1991, 'nl', 'AB', null, 'Groningen 2011-2013; Celtic 2013-2015; Southampton 2015-2018; Liverpool 2018-', [], 86],
  ['Luka Modrić', 1985, 'hr', 'MF', null, 'Dinamo Zagreb 2003-2008; Spurs 2008-2012; Real 2012-2025; Milan 2025-', [], 92],
  ['Karim Benzema', 1987, 'fr', 'ST', null, 'Lyon 2004-2009; Real 2009-2023; Al-Ittihad 2023-', [], 92],
  ['Sergio Ramos', 1986, 'es', 'AB', 180, 'Sevilla 2004-2005; Real 2005-2021; PSG 2021-2023; Sevilla 2023-2024', [], 92],
  ['Andrés Iniesta', 1984, 'es', 'MF', 131, 'Barça 2002-2018', [], 92],
  ['Xavi', 1980, 'es', 'MF', 133, 'Barça 1998-2015', ['Xavi Hernández'], 90],
  ['Gianluigi Buffon', 1978, 'it', 'TW', 176, 'Parma 1995-2001; Juve 2001-2018; PSG 2018-2019; Juve 2019-2021; Parma 2021-2023', ['Gigi Buffon'], 93],
  ['Andrea Pirlo', 1979, 'it', 'MF', 116, 'Inter 1998-2001; Milan 2001-2011; Juve 2011-2015; NYCFC 2015-2017', [], 90],
  ['Francesco Totti', 1976, 'it', 'ST', 58, 'Roma 1992-2017', [], 90],
  ['Wayne Rooney', 1985, 'gb-eng', 'ST', 120, 'Everton 2002-2004; ManUtd 2004-2017; Everton 2017-2018', [], 92],
  ['Steven Gerrard', 1980, 'gb-eng', 'MF', 114, 'Liverpool 1998-2015; Galaxy 2015-2016', [], 90],
  ['Frank Lampard', 1978, 'gb-eng', 'MF', 106, 'West Ham 1995-2001; Chelsea 2001-2014; ManCity 2014-2015; NYCFC 2015-2016', [], 88],
  ['Thierry Henry', 1977, 'fr', 'ST', 123, 'Monaco 1994-1999; Juve 1999-1999; Arsenal 1999-2007; Barça 2007-2010', [], 93],
  ['Zinedine Zidane', 1972, 'fr', 'MF', 108, 'Juve 1996-2001; Real 2001-2006', ['Zizou'], 96],
  ['Arjen Robben', 1984, 'nl', 'ST', 96, 'Groningen 2000-2002; PSV 2002-2004; Chelsea 2004-2007; Real 2007-2009; Bayern 2009-2019; Groningen 2020-2021', [], 88],
  ['Franck Ribéry', 1983, 'fr', 'ST', 81, 'Metz 2004-2005; Galatasaray 2005-2005; OM 2005-2007; Bayern 2007-2019; Fiorentina 2019-2021', [], 86],
  ['Jude Bellingham', 2003, 'gb-eng', 'MF', null, 'Birmingham 2019-2020; BVB 2020-2023; Real 2023-', [], 85],
  ['Pierre-Emerick Aubameyang', 1989, 'ga', 'ST', null, 'St-Étienne 2011-2013; BVB 2013-2018; Arsenal 2018-2022; Barça 2022-2022; Chelsea 2022-2023; OM 2023-2024', ['Auba'], 84],
  ['Ousmane Dembélé', 1997, 'fr', 'ST', null, 'Rennes 2015-2016; BVB 2016-2017; Barça 2017-2023; PSG 2023-', [], 84],
  ['Christian Pulisic', 1998, 'us', 'ST', null, 'BVB 2016-2019; Chelsea 2019-2023; Milan 2023-', [], 78],
  ['Sadio Mané', 1992, 'sn', 'ST', null, 'Metz 2011-2012; Salzburg 2012-2014; Southampton 2014-2016; Liverpool 2016-2022; Bayern 2022-2023; Al-Nassr 2023-', [], 88],
  ['Arturo Vidal', 1987, 'cl', 'MF', null, 'Leverkusen 2007-2011; Juve 2011-2015; Bayern 2015-2018; Barça 2018-2020; Inter 2020-2022', [], 82],
  ['Granit Xhaka', 1992, 'ch', 'MF', null, 'Basel 2010-2012; Gladbach 2012-2016; Arsenal 2016-2023; Leverkusen 2023-2025', [], 78],
  ['Gareth Bale', 1989, 'gb-wls', 'ST', 111, 'Southampton 2006-2007; Spurs 2007-2013; Real 2013-2022; Spurs 2020-2021 L', [], 90],
  ['Luis Suárez', 1987, 'uy', 'ST', null, 'Nacional 2005-2006; Groningen 2006-2007; Ajax 2007-2011; Liverpool 2011-2014; Barça 2014-2020; Atlético 2020-2022; Miami 2024-', [], 92],
  ['Antoine Griezmann', 1991, 'fr', 'ST', null, 'Sociedad 2009-2014; Atlético 2014-2019; Barça 2019-2021; Atlético 2021-', [], 90],
  ['Ángel Di María', 1988, 'ar', 'ST', null, 'Benfica 2007-2010; Real 2010-2014; ManUtd 2014-2015; PSG 2015-2022; Juve 2022-2023; Benfica 2023-2025', [], 88],
  ['Paul Pogba', 1993, 'fr', 'MF', null, 'ManUtd 2011-2012; Juve 2012-2016; ManUtd 2016-2022; Juve 2022-2024; Monaco 2025-', [], 88],
  ["N'Golo Kanté", 1991, 'fr', 'MF', null, 'Leicester 2015-2016; Chelsea 2016-2023; Al-Ittihad 2023-', [], 86],
  ['Ronaldo', 1976, 'br', 'ST', 98, 'Cruzeiro 1993-1994; PSV 1994-1996; Barça 1996-1997; Inter 1997-2002; Real 2002-2007; Milan 2007-2008; Corinthians 2009-2011', ['Ronaldo Nazário', 'R9'], 96],
  ['Ronaldinho', 1980, 'br', 'MF ST', 97, 'PSG 2001-2003; Barça 2003-2008; Milan 2008-2011', [], 95],
  ['Kaká', 1982, 'br', 'MF', 92, 'Milan 2003-2009; Real 2009-2013; Milan 2013-2014', [], 92],
  ['Raphaël Varane', 1993, 'fr', 'AB', 93, 'Lens 2010-2011; Real 2011-2021; ManUtd 2021-2024', [], 84]
];

const curatedByShort = new Map(CLUBS.map((c) => [c[0], c]));
const leagueByKey = new Map(LEAGUES.map((l) => [l.key, l]));
const clubs = [];
const clubIdByKey = new Map();
let nextClub = 910000001;
for (const [key, def] of Object.entries(SEED_CLUBS)) {
  if (!def) continue;
  const [name, country, leagueKey, short, c1, c2] = def;
  const cur = curatedByShort.get(key);
  const id = 'Q' + nextClub++;
  clubIdByKey.set(key, id);
  clubs.push({
    id,
    name,
    short: short ?? cur?.[0] ?? key,
    aliases: cur ? cur.slice(3).filter((a) => a !== name) : [],
    country,
    league: leagueKey ? leagueByKey.get(leagueKey).id : undefined,
    colors: [cur?.[1] ?? c1 ?? '444444', cur?.[2] ?? c2 ?? 'ffffff'],
    fame: cur ? 80 : 40
  });
}

let nextPlayer = 920000001;
const players = P.map(([name, born, nations, pos, caps, stintStr, aliases, fame]) => {
  const stints = stintStr.split(';').map((s) => {
    const m = s.trim().match(/^(.+?) (\d{4})-(\d{4})?( L)?$/);
    if (!m) throw new Error(`Station unlesbar: ${s} (${name})`);
    const club = clubIdByKey.get(m[1]);
    if (!club) throw new Error(`Unbekannter Verein ${m[1]} (${name})`);
    const st = { club, from: Number(m[2]) };
    if (m[3]) st.to = Number(m[3]);
    if (m[4]) st.loan = true;
    return st;
  });
  stints.sort((a, b) => a.from - b.from);
  return {
    id: 'Q' + nextPlayer++,
    name,
    aliases,
    born,
    nations: nations.split(' '),
    positions: pos.split(' '),
    stints,
    caps: caps ?? undefined,
    fame
  };
});

const today = new Date().toISOString().slice(0, 10);
const encoded = encodeDb({
  version: today,
  source: 'Handkuratierte Startdaten (künstliche IDs) – wird durch scripts/data/build.mjs ersetzt',
  leagues: LEAGUES,
  clubs,
  players
});
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, stringifyDb(encoded));
console.log(`Startdaten geschrieben: ${out} – ${players.length} Spieler, ${clubs.length} Vereine`);
