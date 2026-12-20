// Aufbau der Fußball-Datenbank aus dem kompakten Dateiformat. Besitzer: Daten-Agent.
import type { RawDb } from './format';
import { FORMAT_VERSION } from './format';
import { nationName, nationShortName, positionName, POSITION_CODES } from './labels';
import { SearchIndex } from './search';
import type {
  ClubRec,
  Criterion,
  FootballDb,
  LeagueRec,
  PlayerRec,
  Position,
  SearchOptions,
  Stint
} from './types';

const byFame = (a: { fame: number }, b: { fame: number }) => b.fame - a.fame;

function stintOverlap(a: Stint, b: Stint, nowYear: number): boolean {
  if (!a.from || !b.from) return false;
  const aTo = a.to ?? nowYear;
  const bTo = b.to ?? nowYear;
  const start = Math.max(a.from, b.from);
  const end = Math.min(aTo, bTo);
  if (end > start) return true;
  if (end < start) return false;
  // Berührung in genau einem Jahr: nur zählen, wenn es kein reiner Wechsel (A geht, B kommt) ist
  if (a.from === b.from) return true;
  if (a.to !== undefined && b.to !== undefined && a.to === b.to) return true;
  if (a.from === aTo || b.from === bTo) return true;
  return false;
}

function shortenYear(y: number): string {
  return "'" + String(y % 100).padStart(2, '0');
}

export function buildDb(raw: RawDb): FootballDb {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.players)) {
    throw new Error('Ungültige Datenbankdatei');
  }
  if (raw.format > FORMAT_VERSION) {
    throw new Error(`Datenformat ${raw.format} wird nicht unterstützt (erwartet ${FORMAT_VERSION})`);
  }
  const nowYear = Number(String(raw.version).slice(0, 4)) || new Date().getFullYear();

  const leagues: LeagueRec[] = raw.leagues.map(([id, name, short, country, tier, key]) => ({
    id: 'Q' + id,
    name,
    short,
    country,
    tier,
    key
  }));

  const clubs: ClubRec[] = raw.clubs.map(([id, name, short, country, league, c1, c2, fame, aliases]) => {
    const rec: ClubRec = {
      id: 'Q' + id,
      name,
      short,
      aliases: aliases ?? [],
      country,
      colors: ['#' + c1, '#' + c2],
      fame
    };
    if (league >= 0 && leagues[league]) rec.league = leagues[league].id;
    return rec;
  });

  const players: PlayerRec[] = raw.players.map(([id, name, aliases, born, nations, pos, fame, stints, caps, intlGoals]) => {
    const rec: PlayerRec = {
      id: 'Q' + id,
      name,
      aliases: aliases || [],
      nations,
      positions: [...pos].map((c) => POSITION_CODES[c]).filter(Boolean) as Position[],
      stints: stints.map(([ci, from, to, apps, goals, loan]) => {
        const s: Stint = { club: clubs[ci]?.id ?? '' };
        if (from) s.from = from;
        if (to) s.to = to;
        if (apps !== undefined && apps >= 0) s.apps = apps;
        if (goals !== undefined && goals >= 0) s.goals = goals;
        if (loan) s.loan = true;
        return s;
      }),
      fame
    };
    if (born) rec.born = born;
    if (caps !== undefined && caps >= 0) rec.caps = caps;
    if (intlGoals !== undefined && intlGoals >= 0) rec.intlGoals = intlGoals;
    return rec;
  });
  players.sort(byFame);

  // --- Indizes ---
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const clubMap = new Map(clubs.map((c) => [c.id, c]));
  const leagueMap = new Map(leagues.map((l) => [l.id, l]));
  const leagueByKeyMap = new Map(leagues.map((l) => [l.key ?? l.id, l]));

  const byClub = new Map<string, PlayerRec[]>();
  const byNation = new Map<string, PlayerRec[]>();
  const clubCountMap = new Map<PlayerRec, number>();
  for (const p of players) {
    const seen = new Set<string>();
    for (const s of p.stints) {
      if (!s.club || seen.has(s.club)) continue;
      seen.add(s.club);
      let list = byClub.get(s.club);
      if (!list) byClub.set(s.club, (list = []));
      list.push(p);
    }
    clubCountMap.set(p, seen.size);
    for (const n of new Set(p.nations)) {
      let list = byNation.get(n);
      if (!list) byNation.set(n, (list = []));
      list.push(p);
    }
  }
  const clubsByLeague = new Map<string, ClubRec[]>();
  for (const c of clubs) {
    if (!c.league) continue;
    let list = clubsByLeague.get(c.league);
    if (!list) clubsByLeague.set(c.league, (list = []));
    list.push(c);
  }
  for (const list of clubsByLeague.values()) list.sort(byFame);
  const byLeague = new Map<string, PlayerRec[]>();
  const playersOfLeague = (leagueId: string): PlayerRec[] => {
    let list = byLeague.get(leagueId);
    if (!list) {
      const set = new Set<PlayerRec>();
      for (const c of clubsByLeague.get(leagueId) ?? []) for (const p of byClub.get(c.id) ?? []) set.add(p);
      list = [...set].sort(byFame);
      byLeague.set(leagueId, list);
    }
    return list;
  };

  // Suchindizes werden erst beim ersten Suchen gebaut (schnellerer Start)
  let playerIndex: SearchIndex<PlayerRec> | null = null;
  let clubIndex: SearchIndex<ClubRec> | null = null;

  const wereTeammates = (a: PlayerRec, b: PlayerRec): boolean => {
    if (a === b) return false;
    for (const sa of a.stints) {
      for (const sb of b.stints) {
        if (sa.club === sb.club && stintOverlap(sa, sb, nowYear)) return true;
      }
    }
    return false;
  };

  const matches = (p: PlayerRec, c: Criterion): boolean => {
    switch (c.type) {
      case 'club':
        return p.stints.some((s) => s.club === c.club);
      case 'nation':
        return p.nations.includes(c.nation);
      case 'league':
        return p.stints.some((s) => clubMap.get(s.club)?.league === c.league);
      case 'position':
        return p.positions.includes(c.position);
      case 'teammate': {
        const other = playerMap.get(c.player);
        return !!other && wereTeammates(p, other);
      }
      case 'born':
        return p.born !== undefined && p.born >= c.from && p.born <= c.to;
      case 'clubCount':
        return (clubCountMap.get(p) ?? 0) >= c.min;
      case 'caps':
        return (p.caps ?? 0) >= c.min;
      default:
        return false;
    }
  };

  const teammatesOf = (p: PlayerRec): PlayerRec[] => {
    const set = new Set<PlayerRec>();
    for (const s of p.stints) {
      for (const o of byClub.get(s.club) ?? []) {
        if (!set.has(o) && wereTeammates(p, o)) set.add(o);
      }
    }
    return [...set].sort(byFame);
  };

  const candidates = (c: Criterion): PlayerRec[] | null => {
    switch (c.type) {
      case 'club':
        return byClub.get(c.club) ?? [];
      case 'nation':
        return byNation.get(c.nation) ?? [];
      case 'league':
        return playersOfLeague(c.league);
      case 'teammate': {
        const other = playerMap.get(c.player);
        return other ? teammatesOf(other) : [];
      }
      default:
        return null;
    }
  };

  const label = (c: Criterion): string => {
    switch (c.type) {
      case 'club':
        return clubMap.get(c.club)?.name ?? c.club;
      case 'nation':
        return nationName(c.nation);
      case 'league':
        return leagueMap.get(c.league)?.name ?? c.league;
      case 'position':
        return positionName(c.position, true);
      case 'teammate':
        return 'Mitspieler von ' + (playerMap.get(c.player)?.name ?? c.player);
      case 'born':
        if (c.from === c.to) return `Jahrgang ${c.from}`;
        if (c.to >= 9999) return `Geboren ab ${c.from}`;
        if (c.from <= 0) return `Geboren bis ${c.to}`;
        return `Geboren ${c.from}–${c.to}`;
      case 'clubCount':
        return `Mindestens ${c.min} Vereine`;
      case 'caps':
        return `Mindestens ${c.min} Länderspiele`;
      default:
        return '';
    }
  };

  const shortLabel = (c: Criterion): string => {
    switch (c.type) {
      case 'club':
        return clubMap.get(c.club)?.short ?? c.club;
      case 'nation':
        return nationShortName(c.nation);
      case 'league': {
        const l = leagueMap.get(c.league);
        return l?.short ?? l?.name ?? c.league;
      }
      case 'position':
        return positionName(c.position);
      case 'teammate': {
        const name = playerMap.get(c.player)?.name ?? c.player;
        const last = name.split(' ').pop() ?? name;
        return 'Mitsp. ' + last;
      }
      case 'born':
        if (c.from === c.to) return `Jg. ${c.from}`;
        if (c.to >= 9999) return `ab Jg. ${c.from}`;
        if (c.from <= 0) return `bis Jg. ${c.to}`;
        return `Jg. ${shortenYear(c.from)}–${shortenYear(c.to)}`;
      case 'clubCount':
        return `${c.min}+ Vereine`;
      case 'caps':
        return `${c.min}+ Länderspiele`;
      default:
        return '';
    }
  };

  const db: FootballDb = {
    version: raw.version,
    players,
    clubs,
    leagues,
    player: (id) => playerMap.get(id),
    club: (id) => clubMap.get(id),
    league: (id) => leagueMap.get(id),
    searchPlayers(query: string, opts: SearchOptions = {}) {
      if (!playerIndex) {
        playerIndex = new SearchIndex(players, (p) => [p.name, ...p.aliases], (p) => p.fame);
      }
      const { limit = 8, minFame, where } = opts;
      const filter =
        minFame !== undefined || where
          ? (p: PlayerRec) => (minFame === undefined || p.fame >= minFame) && (!where || where(p))
          : undefined;
      return playerIndex.search(query, { limit, filter });
    },
    searchClubs(query: string, opts: { limit?: number; where?: (c: ClubRec) => boolean } = {}) {
      if (!clubIndex) {
        clubIndex = new SearchIndex(clubs, (c) => [c.name, c.short, ...c.aliases], (c) => c.fame);
      }
      return clubIndex.search(query, { limit: opts.limit ?? 8, filter: opts.where });
    },
    matches,
    playersWhere(...criteria: Criterion[]) {
      let base: PlayerRec[] = players;
      for (const c of criteria) {
        const list = candidates(c);
        if (list && list.length < base.length) base = list;
      }
      if (criteria.length === 0) return base.slice();
      return base.filter((p) => criteria.every((c) => matches(p, c)));
    },
    label,
    shortLabel,
    nationName,
    clubsOf(p: PlayerRec) {
      const out: ClubRec[] = [];
      const seen = new Set<string>();
      for (const s of p.stints) {
        if (seen.has(s.club)) continue;
        seen.add(s.club);
        const c = clubMap.get(s.club);
        if (c) out.push(c);
      }
      return out;
    },
    leagueByKey: (key) => leagueByKeyMap.get(key),
    playersOfClub: (id) => (byClub.get(id) ?? []).slice(),
    playersOfNation: (code) => (byNation.get(code) ?? []).slice(),
    clubsInLeague: (id) => (clubsByLeague.get(id) ?? []).slice(),
    teammatesOf,
    wereTeammates,
    clubCount: (p) => clubCountMap.get(p) ?? new Set(p.stints.map((s) => s.club)).size,
    positionName
  };
  return db;
}
