// Abseitsfalle – zentrale Spiel-Schnittstelle.
// Diese Datei gehört dem Lead. Spiele-Module importieren nur, ändern nichts.
import type { ComponentType } from 'preact';

/** Alle Spiel-IDs. Jedes Spiel lebt ausschließlich in src/games/<id>/ */
export type GameId =
  | 'tictactoe'
  | 'viergewinnt'
  | 'abc'
  | 'fuenfnulleins'
  | 'golf'
  | 'werweissmehr'
  | 'stadtlandfussball'
  | 'millionaer'
  | 'topzehn'
  | 'communitysagt'
  | 'zeitstrahl'
  | 'skala'
  | 'tower'
  | 'ranking';

export type GameCategory = 'raster' | 'wissen' | 'quiz' | 'party';

/** Trikotmuster eines Mitspielers (wird als kleines Trikot-Icon gezeigt). */
export type KitPattern = 'uni' | 'streifen' | 'ringel' | 'schärpe' | 'halb';

export interface Player {
  id: string;
  name: string;
  /** Hauptfarbe (Hex) – aus JERSEY_COLORS */
  color: string;
  /** Zweitfarbe (Hex) für Muster */
  color2: string;
  kit: KitPattern;
}

/**
 * Eine "Seite" ist die Einheit, die Punkte sammelt oder gewinnt:
 * im Einzelmodus ein Spieler, im Teammodus ein Team.
 * Spiele arbeiten immer mit Seiten.
 */
export interface Side {
  id: string;
  name: string;
  color: string;
  color2: string;
  kit: KitPattern;
  /** Spieler dieser Seite in Reihenfolge (bei Einzelmodus genau 1) */
  players: Player[];
}

export type SettingDef =
  | {
      kind: 'choice';
      key: string;
      label: string;
      options: { value: string; label: string; hint?: string }[];
      default: string;
    }
  | {
      kind: 'number';
      key: string;
      label: string;
      min: number;
      max: number;
      step?: number;
      unit?: string;
      default: number;
    }
  | { kind: 'toggle'; key: string; label: string; hint?: string; default: boolean };

export type SettingsValues = Record<string, string | number | boolean>;

export interface GameResult {
  /** IDs der Sieger-Seiten (leer = Unentschieden) */
  winners: string[];
  /** Optionale Tabelle, beste zuerst */
  ranking?: { sideId: string; score?: number | string }[];
  /** Große Schlagzeile auf dem Siegerscreen, z. B. "3 in einer Reihe!" */
  headline?: string;
  /** Kleiner Zusatztext */
  detail?: string;
}

export interface GameProps {
  sides: Side[];
  /** Alle Spieler flach, Sitzreihenfolge */
  players: Player[];
  settings: SettingsValues;
  /** Spiel abbrechen (Shell fragt vorher nach) */
  onExit: () => void;
  /** Spiel beendet → Shell zeigt Siegerscreen mit Revanche */
  onFinish: (result: GameResult) => void;
}

export interface GameModule {
  id: GameId;
  title: string;
  /** Ein Satz, was man tut */
  short: string;
  category: GameCategory;
  /** Anzahl Seiten */
  sides: { min: number; max: number };
  /** Teams: nie, optional (Einzel oder Teams), immer */
  teams: 'never' | 'optional' | 'always';
  /** z. B. "10–15 Min." */
  duration: string;
  /** Regeln als kurze Sätze für die Lobby */
  rules: string[];
  settings?: SettingDef[];
  /** true → Shell lädt die Spieler-Datenbank vor */
  usesDatabase?: boolean;
  /** Kreide-Piktogramm, 1 Farbe (currentColor), viewBox 0 0 48 48 */
  Pictogram: ComponentType<{ size?: number }>;
  /** Lazy-Import der Spielkomponente */
  load: () => Promise<{ default: ComponentType<GameProps> }>;
  status: 'ready' | 'soon';
}

export const CATEGORY_LABEL: Record<GameCategory, string> = {
  raster: 'Raster-Duelle',
  wissen: 'Wissens-Duelle',
  quiz: 'Quizshows',
  party: 'Schätzen & Streiten'
};
