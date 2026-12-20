// Abseitsfalle – Vertrag der Fußball-Datenbank.
// Besitzer: Daten-Agent. Spiele importieren nur aus '@/data'.
// Signaturen in diesem Vertrag dürfen erweitert, aber nicht gebrochen werden.

/** ISO-3166-1 alpha-2 in Kleinbuchstaben, plus 'gb-eng','gb-sct','gb-wls','gb-nir' (passt zu flag-icons) */
export type CountryCode = string;

/** Torwart, Abwehr, Mittelfeld, Sturm */
export type Position = 'TW' | 'AB' | 'MF' | 'ST';

export interface Stint {
  /** Club-ID (Wikidata-QID) */
  club: string;
  from?: number;
  to?: number;
  apps?: number;
  goals?: number;
  loan?: boolean;
}

export interface PlayerRec {
  /** Wikidata-QID, z. B. 'Q11571' */
  id: string;
  /** Anzeigename (deutsches Label) */
  name: string;
  /** Weitere Schreibweisen, Spitznamen, voller Name */
  aliases: string[];
  /** Geburtsjahr */
  born?: number;
  /** Sport-Nationalität zuerst, dann weitere Staatsbürgerschaften */
  nations: CountryCode[];
  positions: Position[];
  /** Vereinskarriere (Profi), chronologisch */
  stints: Stint[];
  /** Länderspiele / -tore, falls bekannt */
  caps?: number;
  intlGoals?: number;
  /** Bekanntheit 0–100 (aus Wikipedia-Sprachversionen), für Sortierung und Schwierigkeit */
  fame: number;
}

export interface ClubRec {
  id: string;
  name: string;
  /** Kurzname für enge Layouts, z. B. 'Bayern', 'BVB' */
  short: string;
  aliases: string[];
  country: CountryCode;
  /** League-ID der aktuellen Liga */
  league?: string;
  /** Vereinsfarben [primär, sekundär] als Hex */
  colors: [string, string];
  fame: number;
}

export interface LeagueRec {
  id: string;
  name: string;
  country: CountryCode;
  tier: number;
  /** Kurzname für enge Layouts, z. B. 'BL', 'PL' */
  short?: string;
  /** Stabiler Schlüssel unabhängig von der QID, z. B. 'bl1', 'pl', 'laliga' (siehe docs/data.md) */
  key?: string;
}

/** Bedingungen für Raster-Spiele (Tic Tac Toe, 4 gewinnt) und Filter */
export type Criterion =
  | { type: 'club'; club: string }
  | { type: 'nation'; nation: CountryCode }
  /** hat für einen Verein gespielt, der aktuell in dieser Liga ist */
  | { type: 'league'; league: string }
  | { type: 'position'; position: Position }
  /** war Mitspieler (gleicher Verein, überlappende Jahre) */
  | { type: 'teammate'; player: string }
  /** Geburtsjahr in [from, to] */
  | { type: 'born'; from: number; to: number }
  /** mindestens n Vereinsstationen */
  | { type: 'clubCount'; min: number }
  /** mindestens n Länderspiele */
  | { type: 'caps'; min: number };

export interface SearchOptions {
  limit?: number;
  /** nur Spieler mit fame >= minFame */
  minFame?: number;
  where?: (p: PlayerRec) => boolean;
}

export interface FootballDb {
  /** Datenstand, z. B. '2026-12-20' */
  version: string;
  players: PlayerRec[];
  clubs: ClubRec[];
  leagues: LeagueRec[];
  player(id: string): PlayerRec | undefined;
  club(id: string): ClubRec | undefined;
  league(id: string): LeagueRec | undefined;
  /** Akzent- und tippfehlertolerante Suche, beste Treffer zuerst */
  searchPlayers(query: string, opts?: SearchOptions): PlayerRec[];
  searchClubs(query: string, opts?: { limit?: number; where?: (c: ClubRec) => boolean }): ClubRec[];
  matches(p: PlayerRec, c: Criterion): boolean;
  /** Alle Spieler, die ALLE Bedingungen erfüllen */
  playersWhere(...criteria: Criterion[]): PlayerRec[];
  /** Deutsche Beschriftung einer Bedingung, z. B. 'FC Bayern München', 'Frankreich', 'Torwart' */
  label(c: Criterion): string;
  /** Kurze Beschriftung für enge Rasterzellen */
  shortLabel(c: Criterion): string;
  /** Deutscher Ländername */
  nationName(code: CountryCode): string;
  /** Vereine eines Spielers als Records, chronologisch */
  clubsOf(p: PlayerRec): ClubRec[];

  // --- Ergänzungen (optional nutzbar) ---
  /** Liga über stabilen Schlüssel ('bl1', 'pl', …) */
  leagueByKey(key: string): LeagueRec | undefined;
  /** Alle Spieler, die je für den Verein gespielt haben (nach fame absteigend) */
  playersOfClub(clubId: string): PlayerRec[];
  /** Alle Spieler mit dieser Nation (nach fame absteigend) */
  playersOfNation(code: CountryCode): PlayerRec[];
  /** Vereine, die aktuell in der Liga spielen (nach fame absteigend) */
  clubsInLeague(leagueId: string): ClubRec[];
  /** Mitspieler (gleicher Verein, überlappende Jahre), nach fame absteigend */
  teammatesOf(p: PlayerRec): PlayerRec[];
  /** Waren a und b Mitspieler? */
  wereTeammates(a: PlayerRec, b: PlayerRec): boolean;
  /** Anzahl unterschiedlicher Vereine (ohne Leihen doppelt zu zählen) */
  clubCount(p: PlayerRec): number;
  /** Deutsche Positionsbezeichnung, kurz ('Sturm') oder lang ('Stürmer') */
  positionName(pos: Position, long?: boolean): string;
}

export type DbStatus = 'idle' | 'loading' | 'ready' | 'error';
