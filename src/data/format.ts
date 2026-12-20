// Abseitsfalle – kompaktes Dateiformat von public/data/football.json.
// Besitzer: Daten-Agent. Die Laufzeit (db.ts) expandiert dieses Format in PlayerRec/ClubRec/LeagueRec.
// Beschreibung der Felder: docs/data.md. Erzeugt von scripts/data/lib/format.mjs.

export const FORMAT_VERSION = 1;

/** [qid, name, kurzname, land, stufe, schlüssel] */
export type RawLeague = [id: number, name: string, short: string, country: string, tier: number, key: string];

/**
 * [qid, name, kurzname, land, ligaIndex (-1 = keine), farbe1, farbe2, fame, aliase?]
 * Farben als 6-stelliges Hex ohne '#'.
 */
export type RawClub = [
  id: number,
  name: string,
  short: string,
  country: string,
  league: number,
  color1: string,
  color2: string,
  fame: number,
  aliases?: string[]
];

/**
 * [vereinsIndex, von (0 = unbekannt), bis (0 = unbekannt/offen), einsätze? (-1 = unbekannt), tore? (-1), leihe? (1)]
 */
export type RawStint = [club: number, from: number, to: number, apps?: number, goals?: number, loan?: number];

/**
 * [qid, name, aliase (0 = keine), geburtsjahr (0 = unbekannt), nationen, positionen ('T','A','M','S'),
 *  fame, stationen, länderspiele? , länderspieltore?]
 */
export type RawPlayer = [
  id: number,
  name: string,
  aliases: string[] | 0,
  born: number,
  nations: string[],
  positions: string,
  fame: number,
  stints: RawStint[],
  caps?: number,
  intlGoals?: number
];

export interface RawDb {
  format: number;
  /** Datenstand YYYY-MM-DD */
  version: string;
  generated?: string;
  source?: string;
  counts?: { players: number; clubs: number; leagues: number };
  leagues: RawLeague[];
  clubs: RawClub[];
  players: RawPlayer[];
}
