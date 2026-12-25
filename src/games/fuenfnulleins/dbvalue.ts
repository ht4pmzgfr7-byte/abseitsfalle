// 501 – Zahl aus der Datenbank vorschlagen. Reine Logik ohne UI (auch per Node-Skript prüfbar).
// Genauigkeit: Die Stationsdaten stammen aus Wikidata/Wikipedia-Infobox und zählen meist nur Ligaspiele,
// bei älteren Spielern teils alle Wettbewerbe. Jeder Wert ist deshalb ein Vorschlag, den die Gruppe bestätigt.
import type { ClubRec, FootballDb, PlayerRec, Stint } from '@/data';
import type { DbSource } from './content';

export interface DbSuggestion {
  value: number;
  /** Einschränkung, die an der Eingabe unter dem Datenbank-Hinweis steht */
  note?: string;
}

/** UEFA-Mitglieder und ehemalige Staaten – alles andere gilt für „außerhalb Europas“. */
const EUROPE = new Set(
  ('al ad am at az by be ba bg hr cy cz dk ee fo fi fr ge de gi gr hu is ie il it xk kz lv li lt lu mt md mc me nl mk no pl pt ro ru sm rs sk si es se ch tr ua va ' +
    'gb gb-eng gb-sct gb-wls gb-nir gg im je su yu cs dd').split(' ')
);

const sum = (st: Stint[], key: 'apps' | 'goals') => st.reduce((n, s) => n + (s[key] ?? 0), 0);
const hasAll = (st: Stint[], key: 'apps' | 'goals') => st.every((s) => s[key] !== undefined);

/** Ältere Karrieren: Wikipedia-Infoboxen nennen dort oft alle Wettbewerbe (Gerd Müller: 453/398 statt 427/365 in der Bundesliga). */
const OLD_NOTE = 'Bei älteren Karrieren zählt die Datenbank teils alle Wettbewerbe – bitte prüfen.';
const isOld = (st: Stint[]) => st.some((s) => (s.to ?? s.from ?? 9999) < 1995);
const joinNotes = (...n: (string | undefined | false)[]) => n.filter(Boolean).join(' ') || undefined;

/** Kurze Zusatzregel der Datenquelle für die Eingabe-Hilfe. */
export function dbRuleNote(src: DbSource | undefined): string {
  if (!src) return '';
  if (src.kind === 'clubApps' || src.kind === 'clubGoals') return 'Die Datenbank zählt nur Ligaspiele (ohne Pokal und Europapokal).';
  if (src.kind === 'leagueApps' || src.kind === 'leagueGoals') return 'Näherung: Summe bei allen Vereinen, die heute in dieser Liga spielen.';
  if (src.kind === 'outsideEurope') return 'Die Datenbank zählt nur Ligaspiele bei Vereinen außerhalb Europas.';
  return '';
}

export function dbValue(db: FootballDb, src: DbSource | undefined, p: PlayerRec | undefined): DbSuggestion | null {
  if (!src || !p) return null;
  switch (src.kind) {
    case 'caps':
      return p.caps !== undefined ? { value: p.caps } : null;
    case 'intlGoals':
      return p.intlGoals !== undefined ? { value: p.intlGoals } : null;
    case 'born2':
      return p.born ? { value: p.born % 100 } : null;
    case 'clubCount':
      return p.stints.length ? { value: db.clubCount(p) * 10 } : null;
    case 'clubApps':
    case 'clubGoals': {
      const club = db.searchClubs(src.club, { limit: 1 })[0];
      if (!club) return null;
      const key = src.kind === 'clubApps' ? 'apps' : 'goals';
      const st = p.stints.filter((s) => s.club === club.id);
      if (!st.length || !hasAll(st, key)) return null;
      return { value: sum(st, key), note: isOld(st) ? OLD_NOTE : undefined };
    }
    case 'leagueApps':
    case 'leagueGoals': {
      // Näherung: „Liga“ = Verein spielt heute in dieser Liga. War der Verein damals in der 2. Liga (HSV 2018–2025)
      // oder ist er inzwischen abgestiegen (Schalke, Kaiserslautern …), stimmt die Summe nicht – das sagt der Hinweis.
      const lg = db.leagueByKey(src.league);
      if (!lg) return null;
      if (src.kind === 'leagueApps' && src.gkOnly && !p.positions.includes('TW')) return null;
      const key = src.kind === 'leagueApps' ? 'apps' : 'goals';
      const inLeague = new Set(db.clubsInLeague(lg.id).map((c) => c.id));
      const sameCountry = (c: ClubRec | undefined) =>
        !!c && (c.country === lg.country || (lg.country.startsWith('gb') && c.country === 'gb'));
      const others = [...new Set(p.stints.filter((s) => !inLeague.has(s.club)).map((s) => s.club))]
        .map((id) => db.club(id))
        .filter((c): c is ClubRec => sameCountry(c));
      const st = p.stints.filter((s) => inLeague.has(s.club));
      if (!st.length) {
        // Nie bei einem Verein des Landes gespielt → sicher 0. Sonst unklar (früher evtl. in der Liga).
        return p.stints.length && !others.length ? { value: 0, note: 'Nie in dieser Liga gespielt (laut Datenbank).' } : null;
      }
      if (!hasAll(st, key)) return null;
      const missing = others.length
        ? `Nicht mitgezählt (spielen heute nicht in der Liga): ${others.slice(0, 3).map((c) => c.short || c.name).join(', ')}${others.length > 3 ? ' …' : ''}.`
        : undefined;
      return { value: sum(st, key), note: joinNotes(missing, isOld(st) && OLD_NOTE) };
    }
    case 'outsideEurope': {
      const clubs = p.stints.map((s) => db.club(s.club));
      if (!p.stints.length || clubs.some((c) => !c || c.country === 'xx')) return null;
      const st = p.stints.filter((_, i) => !EUROPE.has(clubs[i]!.country));
      if (!hasAll(st, 'apps')) return null;
      return { value: sum(st, 'apps'), note: isOld(st) ? OLD_NOTE : undefined };
    }
  }
}
