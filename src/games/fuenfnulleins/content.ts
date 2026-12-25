// 501 – Kategorien-Pot und Ausbull-Fragen. Besitzer: Spiele-Agent "fuenfnulleins".
// Kategorien sind nur Definitionen (keine Werte): Die Zahl wird pro Wurf nachgeschlagen
// (Transfermarkt/Wikipedia) bzw. aus der Datenbank vorgeschlagen und von der Gruppe bestätigt.

export type ObjKind = 'player' | 'club' | 'free';

export type DbSource =
  | { kind: 'caps' }
  | { kind: 'intlGoals' }
  | { kind: 'born2' }
  | { kind: 'clubCount' }
  | { kind: 'clubApps'; club: string }
  | { kind: 'clubGoals'; club: string }
  /** Summe der Ligaspiele/-tore bei allen Vereinen, die heute in der Liga (Schlüssel wie 'bl1') spielen – Näherung */
  | { kind: 'leagueApps'; league: string; gkOnly?: boolean }
  | { kind: 'leagueGoals'; league: string }
  | { kind: 'outsideEurope' };

export interface Cat501 {
  id: string;
  /** Große Überschrift, z. B. "Länderspiele" */
  title: string;
  /** Abgrenzung in einem Satz */
  detail: string;
  obj: ObjKind;
  /** Wie das Objekt heißt, z. B. "Spieler", "Verein", "Torwart", "Trainer" */
  objLabel: string;
  start: number;
  /** Einheit für die Zahl, z. B. "Spiele" */
  unit: string;
  /** Zusatzregel beim Nachschlagen, z. B. Teiler */
  hint?: string;
  db?: DbSource;
  /** Vom Tisch selbst angelegt */
  custom?: boolean;
}

export const CATEGORIES: Cat501[] = [
  { id: 'caps', title: 'Länderspiele', detail: 'A-Länderspiele eines Spielers für sein Land.', obj: 'player', objLabel: 'Spieler', start: 501, unit: 'Länderspiele', db: { kind: 'caps' } },
  { id: 'intlgoals', title: 'Länderspieltore', detail: 'Tore eines Spielers für seine A-Nationalmannschaft.', obj: 'player', objLabel: 'Spieler', start: 201, unit: 'Tore', db: { kind: 'intlGoals' } },
  { id: 'jahrgang', title: 'Jahrgang', detail: 'Die letzten zwei Ziffern des Geburtsjahres (1987 → 87, 2003 → 3).', obj: 'player', objLabel: 'Spieler', start: 301, unit: 'Punkte', db: { kind: 'born2' } },
  { id: 'vereine', title: 'Profivereine × 10', detail: 'Anzahl verschiedener Profivereine eines Spielers mal zehn (Leihen zählen mit).', obj: 'player', objLabel: 'Spieler', start: 201, unit: 'Punkte', hint: 'Vereine zählen, dann × 10.', db: { kind: 'clubCount' } },
  { id: 'bl-spiele-tw', title: 'Bundesligaspiele von Torhütern', detail: 'Nur Torhüter, nur Spiele in der Bundesliga.', obj: 'player', objLabel: 'Torwart', start: 501, unit: 'Spiele', db: { kind: 'leagueApps', league: 'bl1', gkOnly: true } },
  { id: 'bl-tore', title: 'Bundesliga-Tore', detail: 'Tore eines Spielers, nur in der 1. Bundesliga.', obj: 'player', objLabel: 'Spieler', start: 501, unit: 'Tore', db: { kind: 'leagueGoals', league: 'bl1' } },
  { id: 'bl-zunull', title: 'Zu-null-Spiele in der Bundesliga', detail: 'Torhüter: Bundesligaspiele ohne Gegentor.', obj: 'player', objLabel: 'Torwart', start: 301, unit: 'Spiele' },
  { id: 'bl-vorlagen', title: 'Bundesliga-Vorlagen', detail: 'Torvorlagen eines Spielers in der Bundesliga (laut Transfermarkt).', obj: 'player', objLabel: 'Spieler', start: 301, unit: 'Vorlagen' },
  { id: 'bl-gelb', title: 'Gelbe Karten in der Bundesliga', detail: 'Gelbe Karten eines Spielers in der Bundesliga (Gelb-Rot zählt nicht).', obj: 'player', objLabel: 'Spieler', start: 201, unit: 'Karten' },
  { id: 'werder', title: 'Spiele für Werder Bremen', detail: 'Ligaspiele eines Spielers für den SV Werder Bremen.', obj: 'player', objLabel: 'Spieler', start: 501, unit: 'Spiele', db: { kind: 'clubApps', club: 'Werder Bremen' } },
  { id: 'hsv', title: 'Spiele für den HSV', detail: 'Ligaspiele eines Spielers für den Hamburger SV.', obj: 'player', objLabel: 'Spieler', start: 501, unit: 'Spiele', db: { kind: 'clubApps', club: 'Hamburger SV' } },
  { id: 'heidenheim', title: 'Spiele für Heidenheim', detail: 'Ligaspiele eines Spielers für den 1. FC Heidenheim.', obj: 'player', objLabel: 'Spieler', start: 301, unit: 'Spiele', db: { kind: 'clubApps', club: 'Heidenheim' } },
  { id: 'bayern', title: 'Spiele für den FC Bayern', detail: 'Ligaspiele eines Spielers für den FC Bayern München.', obj: 'player', objLabel: 'Spieler', start: 501, unit: 'Spiele', db: { kind: 'clubApps', club: 'Bayern München' } },
  { id: 'bvb', title: 'Spiele für den BVB', detail: 'Ligaspiele eines Spielers für Borussia Dortmund.', obj: 'player', objLabel: 'Spieler', start: 501, unit: 'Spiele', db: { kind: 'clubApps', club: 'Borussia Dortmund' } },
  { id: 'gladbach', title: 'Spiele für Gladbach', detail: 'Ligaspiele eines Spielers für Borussia Mönchengladbach.', obj: 'player', objLabel: 'Spieler', start: 501, unit: 'Spiele', db: { kind: 'clubApps', club: 'Mönchengladbach' } },
  { id: 'schalke-tore', title: 'Tore für Schalke 04', detail: 'Ligatore eines Spielers für den FC Schalke 04.', obj: 'player', objLabel: 'Spieler', start: 201, unit: 'Tore', db: { kind: 'clubGoals', club: 'Schalke 04' } },
  { id: 'koeln-tore', title: 'Tore für den 1. FC Köln', detail: 'Ligatore eines Spielers für den 1. FC Köln.', obj: 'player', objLabel: 'Spieler', start: 201, unit: 'Tore', db: { kind: 'clubGoals', club: '1. FC Köln' } },
  { id: 'cl-spiele', title: 'Champions-League-Spiele', detail: 'Einsätze eines Spielers in der Champions League (ohne Qualifikation).', obj: 'player', objLabel: 'Spieler', start: 501, unit: 'Spiele' },
  { id: 'cl-tore', title: 'Champions-League-Tore', detail: 'Tore eines Spielers in der Champions League (ohne Qualifikation).', obj: 'player', objLabel: 'Spieler', start: 201, unit: 'Tore' },
  { id: 'pl-tore', title: 'Premier-League-Tore', detail: 'Tore eines Spielers in der Premier League (seit 1992).', obj: 'player', objLabel: 'Spieler', start: 501, unit: 'Tore', db: { kind: 'leagueGoals', league: 'pl' } },
  { id: 'wm-spiele', title: 'Spiele bei Weltmeisterschaften', detail: 'Einsätze eines Spielers bei WM-Endrunden.', obj: 'player', objLabel: 'Spieler', start: 101, unit: 'Spiele' },
  { id: 'em-spiele', title: 'Spiele bei Europameisterschaften', detail: 'Einsätze eines Spielers bei EM-Endrunden.', obj: 'player', objLabel: 'Spieler', start: 101, unit: 'Spiele' },
  { id: 'ausserhalb', title: 'Spiele außerhalb Europas', detail: 'Ligaspiele eines Spielers für Vereine außerhalb Europas.', obj: 'player', objLabel: 'Spieler', start: 301, unit: 'Spiele', db: { kind: 'outsideEurope' } },
  { id: 'bl-siege', title: 'Bundesliga-Siege', detail: 'Siege eines Vereins in der ewigen Tabelle der Bundesliga.', obj: 'club', objLabel: 'Verein', start: 501, unit: 'Siege' },
  { id: 'mitglieder', title: 'Vereinsmitglieder ÷ 1000', detail: 'Mitglieder eines Vereins in Tausend, abgerundet.', obj: 'club', objLabel: 'Verein', start: 501, unit: 'Tsd. Mitglieder', hint: 'Mitglieder ÷ 1000, abrunden.' },
  { id: 'cl-siege', title: 'Siege in der Champions League', detail: 'Gewonnene Spiele eines Vereins in der Champions League seit 1992.', obj: 'club', objLabel: 'Verein', start: 501, unit: 'Siege' },
  { id: 'el-spiele', title: 'Europa-League-Spiele', detail: 'Spiele eines Vereins in der Europa League (seit 2009/10, ohne Quali).', obj: 'club', objLabel: 'Verein', start: 301, unit: 'Spiele' },
  { id: 'bl-saisons', title: 'Bundesliga-Spielzeiten', detail: 'Wie viele Saisons ein Verein in der Bundesliga gespielt hat (laufende zählt).', obj: 'club', objLabel: 'Verein', start: 201, unit: 'Saisons' },
  { id: 'stadion', title: 'Stadion ÷ 1000', detail: 'Zuschauerkapazität des Heimstadions eines Vereins in Tausend, abgerundet.', obj: 'club', objLabel: 'Verein', start: 301, unit: 'Tsd. Plätze', hint: 'Kapazität ÷ 1000, abrunden.' },
  { id: 'gruendung', title: 'Gründungsjahr', detail: 'Die letzten zwei Ziffern des Gründungsjahres eines Vereins (1909 → 9).', obj: 'club', objLabel: 'Verein', start: 301, unit: 'Punkte' },
  { id: 'meister', title: 'Meistertitel × 10', detail: 'Nationale Meisterschaften eines Vereins (erste Liga) mal zehn.', obj: 'club', objLabel: 'Verein', start: 301, unit: 'Punkte', hint: 'Titel zählen, dann × 10.' },
  { id: 'trainer-bl', title: 'Bundesligaspiele als Trainer', detail: 'Spiele eines Cheftrainers in der Bundesliga.', obj: 'free', objLabel: 'Trainer', start: 501, unit: 'Spiele' }
];

export interface BullQuestion {
  q: string;
  a: number;
  unit: string;
}

/** Schätzfragen zum Ausbullen – zeitlose Werte (abgeschlossene Karrieren/Saisons). */
export const BULL_QUESTIONS: BullQuestion[] = [
  { q: 'Wie viele Bundesliga-Tore hat Gerd Müller erzielt?', a: 365, unit: 'Tore' },
  { q: 'Wie viele Länderspiele hat Lothar Matthäus bestritten?', a: 150, unit: 'Länderspiele' },
  { q: 'Wie viele Tore hat Miroslav Klose für Deutschland erzielt?', a: 71, unit: 'Tore' },
  { q: 'Wie viele Bundesligaspiele hat Charly Körbel bestritten?', a: 602, unit: 'Spiele' },
  { q: 'Wie viele Bundesliga-Tore hat Robert Lewandowski erzielt?', a: 312, unit: 'Tore' },
  { q: 'Wie viele Tore schoss Gerd Müller in der Bundesliga-Saison 1971/72?', a: 40, unit: 'Tore' },
  { q: 'Wie viele Bundesliga-Tore schoss Robert Lewandowski in der Saison 2020/21?', a: 41, unit: 'Tore' },
  { q: 'Wie viele Länderspiele hat Philipp Lahm bestritten?', a: 113, unit: 'Länderspiele' },
  { q: 'Wie viele Bundesliga-Tore hat Klaus Fischer erzielt?', a: 268, unit: 'Tore' },
  { q: 'Wie viele Bundesligaspiele hat Oliver Kahn bestritten?', a: 557, unit: 'Spiele' },
  { q: 'Wie viele Pflichtspieltore erzielte Lionel Messi für den FC Barcelona?', a: 672, unit: 'Tore' },
  { q: 'Wie viele Pflichtspieltore erzielte Cristiano Ronaldo für Real Madrid?', a: 450, unit: 'Tore' },
  { q: 'Wie viele WM-Tore hat Miroslav Klose erzielt?', a: 16, unit: 'Tore' },
  { q: 'Wie viele Länderspiele hat Zinedine Zidane für Frankreich bestritten?', a: 108, unit: 'Länderspiele' }
];
