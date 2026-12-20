// Stadt Land Fußball – Kategorien-Pot. Besitzer: Spiele-Agent "stadtlandfussball".
import type { ClubRec, Criterion, CountryCode, FootballDb, Position } from '@/data';

/** player = Spieler (Nachname zählt), person = Trainer/Experten (Nachname), club = Verein, term = Begriff, own = eigene Kategorie */
export type SlfKind = 'player' | 'person' | 'club' | 'term' | 'own';

export interface SlfCat {
  id: string;
  title: string;
  note?: string;
  kind: SlfKind;
  /** Datenbank-Prüfung für Spieler (null = Kategorie gerade nicht prüfbar → nicht im Pot) */
  crit?: (db: FootballDb) => Criterion[] | null;
  /** Datenbank-Prüfung für Vereine */
  clubOk?: (db: FootballDb) => ((c: ClubRec) => boolean) | null;
  /** Liste akzeptierter Antworten (sonst Schiri) */
  list?: string[];
}

const nat = (nation: CountryCode) => (): Criterion[] => [{ type: 'nation', nation }];
const pos = (position: Position) => (): Criterion[] => [{ type: 'position', position }];
const club = (name: string) => (db: FootballDb): Criterion[] | null => {
  const c = db.searchClubs(name, { limit: 1 })[0];
  return c ? [{ type: 'club', club: c.id }] : null;
};
const league = (key: string) => (db: FootballDb): Criterion[] | null => {
  const l = db.leagueByKey(key);
  return l ? [{ type: 'league', league: l.id }] : null;
};
const clubCountry = (code: CountryCode) => () => (c: ClubRec) => c.country === code;
const clubLeague = (key: string) => (db: FootballDb) => {
  const l = db.leagueByKey(key);
  return l ? (c: ClubRec) => c.league === l.id : null;
};

export const CATEGORIES: SlfCat[] = [
  // --- aus den Folgen ---
  { id: 'tattoo', title: 'Tätowierter Spieler', kind: 'player', note: 'Sichtbare Tattoos – im Zweifel entscheidet die Gruppe.' },
  { id: 'fanshop', title: 'Fanshop-Artikel', kind: 'term', note: 'Muss es bei irgendeinem Verein im Fanshop geben.' },
  { id: 'stadion', title: 'Stadion', kind: 'term', note: 'Auch alte Namen zählen.' },
  { id: 'natde', title: 'Deutscher A-Nationalspieler', kind: 'player', note: 'Mindestens ein A-Länderspiel – nur im Kader zählt nicht.', crit: () => [{ type: 'nation', nation: 'de' }, { type: 'caps', min: 1 }] },
  { id: 'experte', title: 'TV-Experte oder Creator', kind: 'person' },
  { id: 'cl10', title: 'Spieler mit 10+ Champions-League-Toren', kind: 'player' },
  { id: 'verletzung', title: 'Verletzung', kind: 'term', note: 'Nur Verletzungen, die im Fußball vorkommen.' },
  { id: 'tradition', title: 'Traditionsverein', kind: 'club' },
  { id: 'beruf', title: 'Beruf im Fußballverein', kind: 'term', note: 'Zeugwart, Physio, Scout …' },
  { id: 'trainer', title: 'Trainer', kind: 'person', note: 'Aktuell oder früher, Profibereich.' },
  { id: 'legende', title: 'Fußball-Legende', kind: 'player' },
  // --- Positionen & Nationen (Datenbank) ---
  { id: 'tw', title: 'Torwart', kind: 'player', crit: pos('TW') },
  { id: 'ab', title: 'Verteidiger', kind: 'player', crit: pos('AB') },
  { id: 'mf', title: 'Mittelfeldspieler', kind: 'player', crit: pos('MF') },
  { id: 'st', title: 'Stürmer', kind: 'player', crit: pos('ST') },
  { id: 'br', title: 'Brasilianer', kind: 'player', crit: nat('br') },
  { id: 'fr', title: 'Franzose', kind: 'player', crit: nat('fr') },
  { id: 'nl', title: 'Niederländer', kind: 'player', crit: nat('nl') },
  { id: 'es', title: 'Spanier', kind: 'player', crit: nat('es') },
  { id: 'ar', title: 'Argentinier', kind: 'player', crit: nat('ar') },
  { id: 'it', title: 'Italiener', kind: 'player', crit: nat('it') },
  { id: 'en', title: 'Engländer', kind: 'player', crit: nat('gb-eng') },
  { id: 'at', title: 'Österreicher', kind: 'player', crit: nat('at') },
  { id: 'pt', title: 'Portugiese', kind: 'player', crit: nat('pt') },
  // --- Vereine & Ligen (Datenbank) ---
  { id: 'fcb', title: 'Hat für den FC Bayern gespielt', kind: 'player', crit: club('FC Bayern München') },
  { id: 'bvb', title: 'Hat für Dortmund gespielt', kind: 'player', crit: club('Borussia Dortmund') },
  { id: 's04', title: 'Hat für Schalke gespielt', kind: 'player', crit: club('FC Schalke 04') },
  { id: 'rma', title: 'Hat für Real Madrid gespielt', kind: 'player', crit: club('Real Madrid') },
  { id: 'barca', title: 'Hat für Barça gespielt', kind: 'player', crit: club('FC Barcelona') },
  { id: 'pl', title: 'Premier-League-Spieler', kind: 'player', note: 'Hat für einen heutigen Premier-League-Klub gespielt.', crit: league('pl') },
  { id: 'bl', title: 'Bundesliga-Spieler', kind: 'player', note: 'Hat für einen heutigen Bundesligisten gespielt.', crit: league('bl1') },
  { id: 'sa', title: 'Hat in Italien gespielt', kind: 'player', note: 'Für einen heutigen Serie-A-Klub.', crit: league('seriea') },
  { id: 'caps100', title: 'Spieler mit 100+ Länderspielen', kind: 'player', crit: () => [{ type: 'caps', min: 100 }] },
  { id: 'old', title: 'Spieler, geboren vor 1980', kind: 'player', crit: () => [{ type: 'born', from: 1850, to: 1979 }] },
  { id: 'young', title: 'Spieler, geboren ab 2000', kind: 'player', crit: () => [{ type: 'born', from: 2000, to: 2020 }] },
  { id: 'globe', title: 'Wandervogel (5+ Vereine)', kind: 'player', crit: () => [{ type: 'clubCount', min: 5 }] },
  // --- Spieler, Gruppe entscheidet ---
  { id: 'wm', title: 'Weltmeister', kind: 'player', note: 'Egal welches Land und Jahr.' },
  { id: 'links', title: 'Linksfuß', kind: 'player' },
  { id: 'flop', title: 'Transferflop', kind: 'player' },
  // --- Personen ---
  { id: 'schiri', title: 'Schiedsrichter', kind: 'person' },
  { id: 'boss', title: 'Präsident, Manager oder Sportdirektor', kind: 'person' },
  // --- Vereine ---
  { id: 'club-de', title: 'Deutscher Verein', kind: 'club', clubOk: clubCountry('de') },
  { id: 'club-en', title: 'Englischer Verein', kind: 'club', clubOk: clubCountry('gb-eng') },
  { id: 'club-es', title: 'Spanischer Verein', kind: 'club', clubOk: clubCountry('es') },
  { id: 'club-it', title: 'Italienischer Verein', kind: 'club', clubOk: clubCountry('it') },
  { id: 'club-fr', title: 'Französischer Verein', kind: 'club', clubOk: clubCountry('fr') },
  { id: 'club-tr', title: 'Türkischer Verein', kind: 'club', clubOk: clubCountry('tr') },
  { id: 'club-bl', title: 'Aktueller Bundesligist', kind: 'club', note: 'Saison 2026/27.', clubOk: clubLeague('bl1') },
  { id: 'club-bl2', title: 'Aktueller Zweitligist', kind: 'club', note: 'Saison 2026/27.', clubOk: clubLeague('bl2') },
  { id: 'club-any', title: 'Verein aus aller Welt', kind: 'club', clubOk: () => () => true },
  { id: 'club-ex', title: 'Ehemaliger Bundesligist', kind: 'club', note: 'War mal erstklassig, ist es heute nicht.' },
  // --- Begriffe ---
  {
    id: 'marke',
    title: 'Sportartikelmarke',
    kind: 'term',
    list: ['Adidas', 'Nike', 'Puma', 'Umbro', 'Kappa', 'Lotto', 'Joma', 'Hummel', 'Erima', 'Uhlsport', 'Diadora', 'Macron', 'Mizuno', 'Asics', 'Errea', 'Le Coq Sportif', 'New Balance', 'Reebok', 'Jako', 'Castore', 'Under Armour', 'Kelme', 'Derbystar', 'Select', 'Reusch', 'Saller', 'Legea', 'Hummel']
  },
  { id: 'sponsor', title: 'Trikotsponsor', kind: 'term', note: 'Heute oder früher, irgendein Profiklub.' },
  { id: 'stadt', title: 'Stadt mit Profiverein', kind: 'term', note: 'Erste oder zweite Liga, irgendein Land.' },
  {
    id: 'gastgeber',
    title: 'WM- oder EM-Gastgeber',
    kind: 'term',
    note: 'Bis einschließlich 2026, auch Mit-Gastgeber.',
    list: ['Uruguay', 'Italien', 'Frankreich', 'Brasilien', 'Schweiz', 'Schweden', 'Chile', 'England', 'Mexiko', 'Deutschland', 'Argentinien', 'Spanien', 'USA', 'Vereinigte Staaten', 'Japan', 'Südkorea', 'Korea', 'Südafrika', 'Russland', 'Katar', 'Kanada', 'Belgien', 'Jugoslawien', 'Niederlande', 'Holland', 'Portugal', 'Österreich', 'Polen', 'Ukraine', 'Dänemark', 'Ungarn', 'Rumänien', 'Aserbaidschan', 'Schottland']
  },
  { id: 'spitzname', title: 'Spitzname eines Spielers', kind: 'term', note: 'Hier zählt der Spitzname selbst (Poldi → P).' },
  { id: 'maskottchen', title: 'Vereinsmaskottchen', kind: 'term' },
  { id: 'begriff', title: 'Fußballbegriff', kind: 'term', note: 'Regeln, Taktik, Fan-Sprache …' },
  { id: 'wettbewerb', title: 'Pokal oder Wettbewerb', kind: 'term' },
  { id: 'nation', title: 'Nationalmannschaft', kind: 'term', note: 'Ein Land mit eigener Auswahl.' }
];
