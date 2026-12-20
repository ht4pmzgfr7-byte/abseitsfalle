// Wer weiß mehr? – Kategorien-Glas. Besitzer: Spiele-Agent "werweissmehr".
// Stand der veränderlichen Listen: Dezember 2026 (WM 2026: Spanien, CL 2026: Paris SG, Ballon d'Or 2026: Kane, Meister 2026: Bayern).
import type { CountryCode, Criterion, FootballDb } from '@/data';

export type WwmKind = 'player' | 'club' | 'text';

export interface WwmCat {
  id: string;
  title: string;
  note?: string;
  kind: WwmKind;
  /** Spieler-Kategorie mit Datenbank-Prüfung */
  crit?: (db: FootballDb) => Criterion[] | null;
  /** Vereine eines Landes (Datenbank) */
  country?: CountryCode;
  /** Geschlossene Liste: 'Anzeige|Alternative|…' */
  list?: string[];
  /** Offene Kategorie (Schiri) – Beispiele für die Auflösung */
  examples?: string[];
}

const clubId = (db: FootballDb, name: string) => db.searchClubs(name, { limit: 1 })[0]?.id;
const inLeague = (nation: CountryCode, key: string) => (db: FootballDb): Criterion[] | null => {
  const l = db.leagueByKey(key);
  return l ? [{ type: 'nation', nation }, { type: 'league', league: l.id }] : null;
};
const clubs = (...names: string[]) => (db: FootballDb): Criterion[] | null => {
  const ids = names.map((n) => clubId(db, n));
  return ids.every(Boolean) ? ids.map((club) => ({ type: 'club' as const, club: club! })) : null;
};
const mate = (name: string) => (db: FootballDb): Criterion[] | null => {
  const p = db.searchPlayers(name, { limit: 1 })[0];
  return p ? [{ type: 'teammate', player: p.id }] : null;
};

const BL = (nation: CountryCode, title: string): WwmCat => ({
  id: 'bl-' + nation,
  title,
  kind: 'player',
  note: 'Zählt, wer für einen heutigen Bundesligisten gespielt hat.',
  crit: inLeague(nation, 'bl1')
});

export const CATEGORIES: WwmCat[] = [
  // --- Nationen in der Bundesliga (Datenbank) ---
  BL('pt', 'Portugiesen in der Bundesliga'),
  BL('br', 'Brasilianer in der Bundesliga'),
  BL('fr', 'Franzosen in der Bundesliga'),
  BL('nl', 'Niederländer in der Bundesliga'),
  BL('jp', 'Japaner in der Bundesliga'),
  BL('at', 'Österreicher in der Bundesliga'),
  BL('ch', 'Schweizer in der Bundesliga'),
  BL('pl', 'Polen in der Bundesliga'),
  BL('dk', 'Dänen in der Bundesliga'),
  BL('us', 'US-Amerikaner in der Bundesliga'),
  BL('hr', 'Kroaten in der Bundesliga'),
  BL('ar', 'Argentinier in der Bundesliga'),
  BL('gb-eng', 'Engländer in der Bundesliga'),
  BL('be', 'Belgier in der Bundesliga'),
  { id: 'de-pl', title: 'Deutsche in der Premier League', kind: 'player', note: 'Für einen heutigen Premier-League-Klub.', crit: inLeague('de', 'pl') },
  { id: 'de-es', title: 'Deutsche in La Liga', kind: 'player', note: 'Für einen heutigen La-Liga-Klub.', crit: inLeague('de', 'laliga') },
  { id: 'de-it', title: 'Deutsche in der Serie A', kind: 'player', note: 'Für einen heutigen Serie-A-Klub.', crit: inLeague('de', 'seriea') },
  // --- Vereine (Datenbank) ---
  { id: 'c-fcb', title: 'Spieler des FC Bayern', kind: 'player', note: 'Profis, egal wann.', crit: clubs('FC Bayern München') },
  { id: 'c-bvb', title: 'Spieler von Borussia Dortmund', kind: 'player', crit: clubs('Borussia Dortmund') },
  { id: 'c-s04', title: 'Spieler von Schalke 04', kind: 'player', crit: clubs('FC Schalke 04') },
  { id: 'c-svw', title: 'Spieler von Werder Bremen', kind: 'player', crit: clubs('Werder Bremen') },
  { id: 'c-hsv', title: 'Spieler des Hamburger SV', kind: 'player', crit: clubs('Hamburger SV') },
  { id: 'c-rma', title: 'Spieler von Real Madrid', kind: 'player', crit: clubs('Real Madrid') },
  { id: 'c-fcb2', title: 'Spieler des FC Barcelona', kind: 'player', crit: clubs('FC Barcelona') },
  { id: 'c-juv', title: 'Spieler von Juventus', kind: 'player', crit: clubs('Juventus') },
  { id: 'c-lfc', title: 'Spieler des FC Liverpool', kind: 'player', crit: clubs('FC Liverpool') },
  { id: 'c-mu', title: 'Spieler von Manchester United', kind: 'player', crit: clubs('Manchester United') },
  { id: 'c-fcb-bvb', title: 'Bei Bayern UND Dortmund', kind: 'player', note: 'Muss für beide Klubs gespielt haben.', crit: clubs('FC Bayern München', 'Borussia Dortmund') },
  { id: 'c-rma-fcb', title: 'Bei Real UND Barça', kind: 'player', note: 'Muss für beide Klubs gespielt haben.', crit: clubs('Real Madrid', 'FC Barcelona') },
  { id: 'c-int-mil', title: 'Bei Inter UND Milan', kind: 'player', note: 'Muss für beide Mailänder Klubs gespielt haben.', crit: clubs('Inter Mailand', 'AC Mailand') },
  { id: 'bl-pl', title: 'Bundesliga UND Premier League', kind: 'player', note: 'Für heutige Klubs beider Ligen gespielt.', crit: (db) => {
      const a = db.leagueByKey('bl1');
      const b = db.leagueByKey('pl');
      return a && b ? [{ type: 'league', league: a.id }, { type: 'league', league: b.id }] : null;
    } },
  { id: 'tw-bl', title: 'Torhüter in der Bundesliga', kind: 'player', crit: (db) => {
      const l = db.leagueByKey('bl1');
      return l ? [{ type: 'position', position: 'TW' }, { type: 'league', league: l.id }] : null;
    } },
  { id: 'de-100', title: 'Deutsche mit 100+ Länderspielen', kind: 'player', crit: () => [{ type: 'nation', nation: 'de' }, { type: 'caps', min: 100 }] },
  { id: 'de-tw', title: 'Deutsche Nationaltorhüter', kind: 'player', note: 'Mindestens ein A-Länderspiel.', crit: () => [{ type: 'nation', nation: 'de' }, { type: 'position', position: 'TW' }, { type: 'caps', min: 1 }] },
  { id: 'm-cr7', title: 'Mitspieler von Cristiano Ronaldo', kind: 'player', note: 'Im Verein, gleichzeitig im Kader.', crit: mate('Cristiano Ronaldo') },
  { id: 'm-tm', title: 'Mitspieler von Thomas Müller', kind: 'player', note: 'Im Verein, gleichzeitig im Kader.', crit: mate('Thomas Müller') },
  // --- Vereine eines Landes (Datenbank) ---
  { id: 'v-tr', title: 'Türkische Vereine', kind: 'club', country: 'tr' },
  { id: 'v-nl', title: 'Niederländische Vereine', kind: 'club', country: 'nl' },
  { id: 'v-pt', title: 'Portugiesische Vereine', kind: 'club', country: 'pt' },
  { id: 'v-sco', title: 'Schottische Vereine', kind: 'club', country: 'gb-sct' },
  { id: 'v-it', title: 'Italienische Vereine', kind: 'club', country: 'it' },
  { id: 'v-es', title: 'Spanische Vereine', kind: 'club', country: 'es' },
  { id: 'v-en', title: 'Englische Vereine', kind: 'club', country: 'gb-eng' },
  { id: 'v-fr', title: 'Französische Vereine', kind: 'club', country: 'fr' },
  // --- Geschlossene Listen ---
  {
    id: 'ballon',
    title: "Ballon-d'Or-Sieger",
    kind: 'player',
    note: 'Männer, 1956 bis 2026.',
    list: [
      'Stanley Matthews|Matthews', 'Alfredo Di Stéfano|Di Stefano', 'Raymond Kopa|Kopa', 'Luis Suárez Miramontes|Luis Suarez', 'Omar Sívori|Sivori', 'Josef Masopust|Masopust',
      'Lew Jaschin|Jaschin|Yashin|Lev Yashin', 'Denis Law|Law', 'Eusébio|Eusebio', 'Bobby Charlton|Charlton', 'Flórián Albert|Florian Albert', 'George Best|Best', 'Gianni Rivera|Rivera',
      'Gerd Müller', 'Johan Cruyff|Cruyff|Cruijff', 'Franz Beckenbauer|Beckenbauer', 'Oleg Blochin|Blochin|Blokhin', 'Allan Simonsen|Simonsen', 'Kevin Keegan|Keegan',
      'Karl-Heinz Rummenigge|Rummenigge', 'Paolo Rossi', 'Michel Platini|Platini', 'Igor Belanow|Belanow|Belanov', 'Ruud Gullit|Gullit', 'Marco van Basten|van Basten',
      'Lothar Matthäus|Matthäus|Matthaeus', 'Jean-Pierre Papin|Papin', 'Roberto Baggio|Baggio', 'Christo Stoitschkow|Stoitschkow|Stoichkov', 'George Weah|Weah', 'Matthias Sammer|Sammer',
      'Ronaldo|Ronaldo Nazario|R9', 'Zinédine Zidane|Zidane', 'Rivaldo', 'Luís Figo|Figo', 'Michael Owen|Owen', 'Pavel Nedvěd|Nedved', 'Andrij Schewtschenko|Schewtschenko|Shevchenko',
      'Ronaldinho', 'Fabio Cannavaro|Cannavaro', 'Kaká|Kaka', 'Cristiano Ronaldo|CR7', 'Lionel Messi|Messi', 'Luka Modrić|Modric', 'Karim Benzema|Benzema', 'Rodri',
      'Ousmane Dembélé|Dembele', 'Harry Kane|Kane'
    ]
  },
  { id: 'wm-land', title: 'Weltmeister-Länder', kind: 'text', note: 'Stand nach der WM 2026.', list: ['Uruguay', 'Italien', 'Deutschland|BRD|Westdeutschland', 'Brasilien', 'England', 'Argentinien', 'Frankreich', 'Spanien'] },
  {
    id: 'em-land',
    title: 'Europameister-Länder',
    kind: 'text',
    note: 'Bis einschließlich 2024.',
    list: ['Sowjetunion|UdSSR', 'Spanien', 'Italien', 'Deutschland|BRD', 'Tschechoslowakei|CSSR', 'Frankreich', 'Niederlande|Holland', 'Dänemark|Daenemark', 'Griechenland', 'Portugal']
  },
  {
    id: 'cl-sieger',
    title: 'Sieger der Champions League / des Landesmeisterpokals',
    kind: 'club',
    note: 'Vereine, 1956 bis 2026.',
    list: [
      'Real Madrid', 'Benfica Lissabon|Benfica', 'Inter Mailand|Inter', 'AC Mailand|Milan|AC Milan', 'Celtic Glasgow|Celtic', 'Manchester United', 'Feyenoord Rotterdam|Feyenoord',
      'Ajax Amsterdam|Ajax', 'FC Bayern München|Bayern|FC Bayern', 'FC Liverpool|Liverpool', 'Nottingham Forest', 'Aston Villa', 'Hamburger SV|HSV', 'Juventus Turin|Juventus|Juve',
      'Steaua Bukarest|Steaua|FCSB', 'FC Porto|Porto', 'PSV Eindhoven|PSV', 'Roter Stern Belgrad|Roter Stern|Crvena Zvezda', 'Olympique Marseille|Marseille', 'FC Barcelona|Barcelona|Barca',
      'Borussia Dortmund|Dortmund|BVB', 'FC Chelsea|Chelsea', 'Manchester City|Man City', 'Paris Saint-Germain|PSG|Paris SG'
    ]
  },
  {
    id: 'meister',
    title: 'Deutsche Meister seit 1963',
    kind: 'club',
    note: 'Vereine, die die Bundesliga gewonnen haben.',
    list: [
      'FC Bayern München|Bayern|FC Bayern', 'Borussia Dortmund|Dortmund|BVB', 'Borussia Mönchengladbach|Gladbach|Mönchengladbach', 'Werder Bremen|Werder|Bremen', 'Hamburger SV|HSV',
      'VfB Stuttgart|Stuttgart|VfB', '1. FC Köln|Köln|FC Köln', '1. FC Kaiserslautern|Kaiserslautern|FCK', 'TSV 1860 München|1860 München|1860|Sechzig', 'Eintracht Braunschweig|Braunschweig',
      '1. FC Nürnberg|Nürnberg|FC Nürnberg|Club', 'VfL Wolfsburg|Wolfsburg', 'Bayer 04 Leverkusen|Leverkusen|Bayer Leverkusen'
    ]
  },
  {
    id: 'gruender',
    title: 'Gründungsmitglieder der Bundesliga',
    kind: 'club',
    note: 'Die 16 Klubs der ersten Saison 1963/64.',
    list: [
      '1. FC Köln|Köln', 'Meidericher SV|MSV Duisburg|Duisburg|MSV', 'Eintracht Frankfurt|Frankfurt', 'Borussia Dortmund|Dortmund|BVB', '1. FC Nürnberg|Nürnberg', 'Hamburger SV|HSV',
      'Werder Bremen|Werder|Bremen', 'VfB Stuttgart|Stuttgart', '1. FC Kaiserslautern|Kaiserslautern', 'Eintracht Braunschweig|Braunschweig', 'FC Schalke 04|Schalke',
      '1. FC Saarbrücken|Saarbrücken', 'Hertha BSC|Hertha', 'Karlsruher SC|KSC|Karlsruhe', 'Preußen Münster|Münster|Preussen Münster', 'TSV 1860 München|1860 München|1860'
    ]
  },
  {
    id: 'wm2014',
    title: 'Deutsche Weltmeister 2014',
    kind: 'player',
    note: 'Der 23er-Kader von Rio.',
    list: [
      'Manuel Neuer|Neuer', 'Roman Weidenfeller|Weidenfeller', 'Ron-Robert Zieler|Zieler', 'Philipp Lahm|Lahm', 'Jérôme Boateng|Boateng', 'Mats Hummels|Hummels', 'Per Mertesacker|Mertesacker',
      'Benedikt Höwedes|Höwedes|Hoewedes', 'Erik Durm|Durm', 'Kevin Großkreutz|Großkreutz|Grosskreutz', 'Matthias Ginter|Ginter', 'Shkodran Mustafi|Mustafi', 'Bastian Schweinsteiger|Schweinsteiger',
      'Toni Kroos|Kroos', 'Sami Khedira|Khedira', 'Christoph Kramer|Kramer', 'Mesut Özil|Özil|Oezil', 'Mario Götze|Götze|Goetze', 'Julian Draxler|Draxler', 'Thomas Müller', 'André Schürrle|Schürrle|Schuerrle',
      'Lukas Podolski|Podolski', 'Miroslav Klose|Klose'
    ]
  },
  {
    id: 'wm1990',
    title: 'Deutsche Weltmeister 1990',
    kind: 'player',
    note: 'Der 22er-Kader von Italien.',
    list: [
      'Bodo Illgner|Illgner', 'Raimond Aumann|Aumann', 'Andreas Köpke|Köpke|Koepke', 'Klaus Augenthaler|Augenthaler', 'Thomas Berthold|Berthold', 'Andreas Brehme|Brehme', 'Guido Buchwald|Buchwald',
      'Jürgen Kohler|Kohler', 'Hans Pflügler|Pflügler', 'Stefan Reuter|Reuter', 'Paul Steiner|Steiner', 'Lothar Matthäus|Matthäus|Matthaeus', 'Thomas Häßler|Häßler|Hässler', 'Pierre Littbarski|Littbarski',
      'Andreas Möller|Möller|Moeller', 'Olaf Thon|Thon', 'Uwe Bein|Bein', 'Günter Hermann|Hermann', 'Rudi Völler|Völler|Voeller', 'Jürgen Klinsmann|Klinsmann', 'Karl-Heinz Riedle|Riedle', 'Frank Mill|Mill'
    ]
  },
  {
    id: 'wm-gast',
    title: 'WM-Gastgeber',
    kind: 'text',
    note: 'Länder, 1930 bis 2026, auch Mit-Gastgeber.',
    list: ['Uruguay', 'Italien', 'Frankreich', 'Brasilien', 'Schweiz', 'Schweden', 'Chile', 'England', 'Mexiko', 'Deutschland|BRD', 'Argentinien', 'Spanien', 'USA|Vereinigte Staaten', 'Japan', 'Südkorea|Korea|Suedkorea', 'Südafrika|Suedafrika', 'Russland', 'Katar|Qatar', 'Kanada']
  },
  {
    id: 'bundestrainer',
    title: 'Bundestrainer',
    kind: 'text',
    note: 'Seit 1950, Teamchefs zählen, Interimstrainer nicht.',
    list: ['Sepp Herberger|Herberger', 'Helmut Schön|Schön|Schoen', 'Jupp Derwall|Derwall', 'Franz Beckenbauer|Beckenbauer', 'Berti Vogts|Vogts', 'Erich Ribbeck|Ribbeck', 'Rudi Völler|Völler|Voeller', 'Jürgen Klinsmann|Klinsmann', 'Joachim Löw|Löw|Jogi Löw|Loew', 'Hansi Flick|Flick', 'Julian Nagelsmann|Nagelsmann']
  },
  // --- Offene Kategorien (Schiri) ---
  { id: 'tiere', title: 'Spieler mit Tieren im Namen', kind: 'player', note: 'Auch fremdsprachig, z. B. Leão (Löwe).', examples: ['René Adler', 'Christian Fuchs', 'Hannes Wolf', 'Rafael Leão', 'David Affengruber', 'Marvin Ducksch'] },
  { id: 'aufzug', title: 'Aufzugsvereine', kind: 'club', note: 'Klubs, die oft zwischen 1. und 2. Liga pendeln.', examples: ['1. FC Nürnberg', 'Arminia Bielefeld', 'VfL Bochum', '1. FC Köln', 'Hannover 96', 'Hamburger SV', 'Fortuna Düsseldorf', 'Karlsruher SC', 'SC Freiburg', 'FC St. Pauli'] },
  { id: 'gruen', title: 'Vereine mit grünen Vereinsfarben', kind: 'club', examples: ['Werder Bremen', 'VfL Wolfsburg', 'Borussia Mönchengladbach', 'SpVgg Greuther Fürth', 'Celtic Glasgow', 'Sporting Lissabon', 'Rapid Wien', 'AS Saint-Étienne', 'Real Betis', 'Panathinaikos'] },
  { id: 'stadien', title: 'Bundesliga-Stadien', kind: 'text', note: 'Heutige oder frühere Namen, aktuelle oder frühere Bundesligisten.', examples: ['Allianz Arena', 'Signal Iduna Park', 'Weserstadion', 'Volksparkstadion', 'Olympiastadion', 'Veltins-Arena', 'BayArena', 'MHPArena', 'Deutsche Bank Park', 'Borussia-Park'] },
  { id: 'marken', title: 'Trikot-Ausrüster', kind: 'text', note: 'Marken, die Profiklubs ausrüsten oder ausgerüstet haben.', examples: ['Adidas', 'Nike', 'Puma', 'Umbro', 'Kappa', 'Hummel', 'Macron', 'Joma', 'Erima', 'Uhlsport'] },
  { id: 'borussia', title: 'Vereine mit „Borussia“ im Namen', kind: 'club', examples: ['Borussia Dortmund', 'Borussia Mönchengladbach', 'Borussia Neunkirchen', 'Tennis Borussia Berlin', 'Borussia Fulda'] },
  { id: 'united', title: 'Klubs mit „United“ im Namen', kind: 'club', examples: ['Manchester United', 'Newcastle United', 'West Ham United', 'Leeds United', 'Sheffield United', 'Dundee United', 'DC United', 'Southend United'] },
  { id: 'spitznamen', title: 'Spitznamen von Bundesligisten', kind: 'text', note: 'Wie „Die Fohlen“ oder „Die Knappen“.', examples: ['Die Fohlen', 'Die Knappen', 'Die Geißböcke', 'Die Werkself', 'Die Rothosen', 'Die Wölfe', 'Die Adler', 'Die Eisernen', 'Die Lilien', 'Kiezkicker'] }
];
