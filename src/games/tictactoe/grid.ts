// Raster-Generator für Tic Tac Toe (3×3) und Vier gewinnt (7×6).
// Besitzer: Spiele-Agent „Raster“. Wird von src/games/viergewinnt per relativem Import genutzt.
//
// Idee: Für einen Kandidaten-Pool (Top-Vereine, Nationen, Ligen, Positionen, Jahrgänge)
// wird einmal pro Datenbank eine Paar-Matrix gezählt: wie viele Spieler erfüllen
// Kategorie A UND B (gesamt / bekannt / sehr bekannt). Das Raster wird dann
// zufällig (aber per Seed reproduzierbar) so gewählt, dass jedes Feld genug Lösungen hat.
import { hash, seeded } from '@/core/random';
import type { Criterion, FootballDb, PlayerRec, Position } from '@/data';

export type Difficulty = 'leicht' | 'mittel' | 'schwer';
type Group = 'club' | 'nation' | 'special';
type Quota = Partial<Record<Group, [number, number]>>;

export interface GridDef {
  seed: number;
  rows: Criterion[];
  cols: Criterion[];
  /** Zusatzregel für alle Felder */
  extra?: Criterion;
  /** Lösungen je Feld [zeile][spalte] laut Datenbank */
  counts: number[][];
  /** Hinweis, falls die Datenbank klein ist oder Anforderungen gelockert wurden */
  note?: string;
}

export function critKey(c: Criterion): string {
  switch (c.type) {
    case 'club':
      return 'c:' + c.club;
    case 'nation':
      return 'n:' + c.nation;
    case 'league':
      return 'l:' + c.league;
    case 'position':
      return 'p:' + c.position;
    case 'born':
      return `b:${c.from}-${c.to}`;
    case 'teammate':
      return 't:' + c.player;
    case 'clubCount':
      return 'cc:' + c.min;
    case 'caps':
      return 'caps:' + c.min;
  }
}

/* ---------- Kontext pro Datenbank ---------- */

interface Cand {
  key: string;
  crit: Criterion;
  group: Group;
  /** Rang im eigenen Pool (0 = bekanntester) */
  rank: number;
  /** Liga des Vereins (nur club) */
  league?: string;
}

interface Mat {
  total: Uint16Array;
  mid: Uint16Array;
  top: Uint16Array;
}

interface Ctx {
  db: FootballDb;
  big: boolean;
  qMid: number;
  qTop: number;
  all: Cand[];
  n: number;
  clubs: number[];
  nations: number[];
  leagues: number[];
  positions: number[];
  decades: number[];
  compat: Uint8Array;
  clubIdx: Map<string, number>;
  nationIdx: Map<string, number>;
  leagueIdx: Map<string, number>;
  posIdx: Map<string, number>;
  decIdx: Map<number, number>;
  mats: Map<string, Mat>;
}

const ctxCache = new WeakMap<FootballDb, Ctx>();
const DECADES = [1960, 1970, 1980, 1990, 2000];
const POSITIONS: Position[] = ['TW', 'AB', 'MF', 'ST'];
const CLUB_MAX = 140;
const NATION_MAX = 45;

function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
}

function getCtx(db: FootballDb): Ctx {
  const hit = ctxCache.get(db);
  if (hit) return hit;
  const big = db.players.length >= 1500;
  const fames = db.players.map((p) => p.fame).sort((a, b) => a - b);
  const qMid = big ? quantile(fames, 0.75) : 0;
  const qTop = big ? quantile(fames, 0.92) : 0;

  // Nationen und Ligen zählen
  const natCount = new Map<string, number>();
  const natKnown = new Map<string, number>();
  const leagueCount = new Map<string, number>();
  for (const p of db.players) {
    for (const n of new Set(p.nations)) {
      natCount.set(n, (natCount.get(n) ?? 0) + 1);
      if (p.fame >= qMid) natKnown.set(n, (natKnown.get(n) ?? 0) + 1);
    }
    const ls = new Set<string>();
    for (const s of p.stints) {
      const l = db.club(s.club)?.league;
      if (l) ls.add(l);
    }
    for (const l of ls) leagueCount.set(l, (leagueCount.get(l) ?? 0) + 1);
  }

  const all: Cand[] = [];
  const push = (c: Cand) => all.push(c) - 1;

  const minClub = big ? 20 : 2;
  const clubList = db.clubs
    .map((c) => ({ c, n: db.playersOfClub(c.id).length }))
    .filter((x) => x.n >= minClub)
    .sort((a, b) => b.c.fame - a.c.fame || b.n - a.n)
    .slice(0, CLUB_MAX);
  const clubs = clubList.map((x, rank) =>
    push({ key: 'c:' + x.c.id, crit: { type: 'club', club: x.c.id }, group: 'club', rank, league: x.c.league })
  );

  const minNat = big ? 25 : 2;
  const natList = [...natCount.entries()]
    .filter(([, n]) => n >= minNat)
    .sort((a, b) => (natKnown.get(b[0]) ?? 0) - (natKnown.get(a[0]) ?? 0) || b[1] - a[1])
    .slice(0, NATION_MAX);
  const nations = natList.map(([code], rank) => push({ key: 'n:' + code, crit: { type: 'nation', nation: code }, group: 'nation', rank }));

  const minLeague = big ? 40 : 3;
  const leagueList = db.leagues
    .filter((l) => (leagueCount.get(l.id) ?? 0) >= minLeague)
    .sort((a, b) => a.tier - b.tier || (leagueCount.get(b.id) ?? 0) - (leagueCount.get(a.id) ?? 0));
  const leagues = leagueList.map((l, rank) => push({ key: 'l:' + l.id, crit: { type: 'league', league: l.id }, group: 'special', rank }));

  const positions = POSITIONS.map((pos, rank) => push({ key: 'p:' + pos, crit: { type: 'position', position: pos }, group: 'special', rank: rank + 2 }));
  const decades = DECADES.map((d, rank) =>
    push({ key: `b:${d}-${d + 9}`, crit: { type: 'born', from: d, to: d + 9 }, group: 'special', rank: Math.abs(rank - 3) + 2 })
  );

  const n = all.length;
  const compat = new Uint8Array(n * n);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) compat[a * n + b] = compatible(all[a], all[b]) ? 1 : 0;

  const ctx: Ctx = {
    db,
    big,
    qMid,
    qTop,
    all,
    n,
    clubs,
    nations,
    leagues,
    positions,
    decades,
    compat,
    clubIdx: new Map(clubs.map((i) => [(all[i].crit as { club: string }).club, i])),
    nationIdx: new Map(nations.map((i) => [(all[i].crit as { nation: string }).nation, i])),
    leagueIdx: new Map(leagues.map((i) => [(all[i].crit as { league: string }).league, i])),
    posIdx: new Map(positions.map((i) => [(all[i].crit as { position: string }).position, i])),
    decIdx: new Map(DECADES.map((d, k) => [d, decades[k]])),
    mats: new Map()
  };
  ctxCache.set(db, ctx);
  return ctx;
}

function typeOf(c: Cand): Criterion['type'] {
  return c.crit.type;
}

/** Strukturelle Verträglichkeit zweier Kategorien (ohne Zählung) */
function compatible(a: Cand, b: Cand): boolean {
  if (a.key === b.key) return false;
  const ta = typeOf(a);
  const tb = typeOf(b);
  if (ta === tb && ta !== 'club') return false;
  if (ta === 'club' && tb === 'league') return a.league !== (b.crit as { league: string }).league;
  if (tb === 'club' && ta === 'league') return b.league !== (a.crit as { league: string }).league;
  return true;
}

function matrix(ctx: Ctx, extra?: Criterion): Mat {
  const mkey = extra ? critKey(extra) : '-';
  const hit = ctx.mats.get(mkey);
  if (hit) return hit;
  const { db, n } = ctx;
  const total = new Uint16Array(n * n);
  const mid = new Uint16Array(n * n);
  const top = new Uint16Array(n * n);
  const base: PlayerRec[] = extra ? db.playersWhere(extra) : db.players;
  const list: number[] = [];
  const add = (i: number | undefined) => {
    if (i !== undefined && !list.includes(i)) list.push(i);
  };
  for (const p of base) {
    list.length = 0;
    for (const s of p.stints) {
      add(ctx.clubIdx.get(s.club));
      const l = db.club(s.club)?.league;
      if (l) add(ctx.leagueIdx.get(l));
    }
    for (const nat of p.nations) add(ctx.nationIdx.get(nat));
    for (const pos of p.positions) add(ctx.posIdx.get(pos));
    if (p.born) add(ctx.decIdx.get(Math.floor(p.born / 10) * 10));
    const isMid = p.fame >= ctx.qMid;
    const isTop = p.fame >= ctx.qTop;
    for (let x = 0; x < list.length; x++) {
      const a = list[x];
      for (let y = 0; y < list.length; y++) {
        const k = a * n + list[y];
        total[k]++;
        if (isMid) mid[k]++;
        if (isTop) top[k]++;
      }
    }
  }
  const m = { total, mid, top };
  if (ctx.mats.size > 24) ctx.mats.clear();
  ctx.mats.set(mkey, m);
  return m;
}

/* ---------- Suche ---------- */

interface Found {
  rows: number[];
  cols: number[];
}

/** Gewichtete Zufallsreihenfolge (Efraimidis–Spirakis), bekannte zuerst wahrscheinlicher */
function weightedOrder(ctx: Ctx, pool: number[], rnd: () => number, tau: number): number[] {
  return pool
    .map((i) => {
      const w = 1 / (1 + ctx.all[i].rank / tau);
      return { i, k: Math.pow(rnd(), 1 / w) };
    })
    .sort((a, b) => b.k - a.k)
    .map((x) => x.i);
}

function groupCounts(ctx: Ctx, list: number[]): Record<Group, number> {
  const r: Record<Group, number> = { club: 0, nation: 0, special: 0 };
  for (const i of list) r[ctx.all[i].group]++;
  return r;
}

function feasible(ctx: Ctx, list: number[], quota: Quota, need: number): boolean {
  if (list.length < need) return false;
  const cnt = groupCounts(ctx, list);
  let minSum = 0;
  let maxSum = 0;
  for (const g of ['club', 'nation', 'special'] as Group[]) {
    const q = quota[g];
    if (!q) continue;
    if (cnt[g] < q[0]) return false;
    minSum += q[0];
    maxSum += Math.min(q[1], cnt[g]);
  }
  return minSum <= need && need <= maxSum;
}

function compose(ctx: Ctx, list: number[], quota: Quota, need: number, rnd: () => number, tau: number): number[] | null {
  if (!feasible(ctx, list, quota, need)) return null;
  const ordered = weightedOrder(ctx, list, rnd, tau);
  const byGroup: Record<Group, number[]> = { club: [], nation: [], special: [] };
  for (const i of ordered) byGroup[ctx.all[i].group].push(i);
  const take: Record<Group, number> = { club: 0, nation: 0, special: 0 };
  let sum = 0;
  for (const g of ['club', 'nation', 'special'] as Group[]) {
    const q = quota[g];
    if (q) {
      take[g] = q[0];
      sum += q[0];
    }
  }
  while (sum < need) {
    const open = (['club', 'nation', 'special'] as Group[]).filter((g) => quota[g] && take[g] < Math.min(quota[g]![1], byGroup[g].length));
    if (!open.length) return null;
    take[open[Math.floor(rnd() * open.length)]]++;
    sum++;
  }
  const out: number[] = [];
  for (const g of ['club', 'nation', 'special'] as Group[]) {
    // Spezialkategorien: möglichst verschiedene Arten (Liga, Position, Jahrgang)
    const src = byGroup[g];
    const picked: number[] = [];
    const types = new Set<string>();
    for (const i of src) {
      if (picked.length >= take[g]) break;
      const t = typeOf(ctx.all[i]);
      if (g === 'special' && types.has(t)) continue;
      types.add(t);
      picked.push(i);
    }
    for (const i of src) {
      if (picked.length >= take[g]) break;
      if (!picked.includes(i)) picked.push(i);
    }
    if (picked.length < take[g]) return null;
    out.push(...picked);
  }
  return out;
}

interface SearchSpec {
  ctx: Ctx;
  colPool: number[];
  rowPool: number[];
  nCols: number;
  nRows: number;
  quota: Quota;
  ok: (row: number, col: number) => boolean;
  rnd: () => number;
  tau: number;
  attempts: number;
  want: number;
}

function search(s: SearchSpec): Found[] {
  const out: Found[] = [];
  const seen = new Set<string>();
  for (let a = 0; a < s.attempts && out.length < s.want; a++) {
    const order = weightedOrder(s.ctx, s.colPool, s.rnd, s.tau);
    const cols: number[] = [];
    let rowsOk = s.rowPool;
    for (const c of order) {
      if (cols.length === s.nCols) break;
      const next = rowsOk.filter((r) => r !== c && s.ok(r, c));
      if (!feasible(s.ctx, next, s.quota, s.nRows)) continue;
      cols.push(c);
      rowsOk = next;
    }
    if (cols.length < s.nCols) continue;
    const rows = compose(s.ctx, rowsOk, s.quota, s.nRows, s.rnd, s.tau);
    if (!rows) continue;
    const key = [...cols].sort().join(',') + '|' + [...rows].sort().join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ rows, cols });
  }
  return out;
}

function avoidFilter(pool: number[], ctx: Ctx, avoid: Set<string>, keepMin: number): number[] {
  if (!avoid.size) return pool;
  const f = pool.filter((i) => !avoid.has(ctx.all[i].key));
  return f.length >= keepMin ? f : pool;
}

function logScore(m: Uint16Array, n: number, f: Found): number {
  let s = 0;
  for (const r of f.rows) for (const c of f.cols) s += Math.log2(1 + m[r * n + c]);
  return s / (f.rows.length * f.cols.length);
}

function solvableCells(m: Mat, n: number, f: Found): number {
  let k = 0;
  for (const r of f.rows) for (const c of f.cols) if (m.total[r * n + c] > 0) k++;
  return k;
}

function pickByDifficulty(found: Found[], score: (f: Found) => number, diff: Difficulty, rnd: () => number): Found {
  const sorted = found.map((f) => ({ f, s: score(f) })).sort((a, b) => b.s - a.s);
  if (diff === 'leicht') return sorted[Math.floor(rnd() * Math.min(2, sorted.length))].f;
  if (diff === 'schwer') return sorted[sorted.length - 1 - Math.floor(rnd() * Math.min(2, sorted.length))].f;
  const lo = Math.floor(sorted.length * 0.25);
  const hi = Math.max(lo + 1, Math.ceil(sorted.length * 0.75));
  return sorted[lo + Math.floor(rnd() * (hi - lo))].f;
}

function poolSlice(ctx: Ctx, pool: number[], size: number): number[] {
  return ctx.big ? pool.slice(0, size) : pool;
}

/* ---------- Tic Tac Toe ---------- */

export type TttCategories = 'klassisch' | 'gemischt';

interface Pattern {
  id: string;
  w: number;
  quota: Quota;
}

const TTT_PATTERNS: Record<TttCategories, Pattern[]> = {
  klassisch: [
    { id: 'vn', w: 3, quota: { nation: [3, 3] } },
    { id: 'vv', w: 2, quota: { club: [3, 3] } },
    { id: 'mix', w: 4, quota: { nation: [1, 2], club: [1, 2] } }
  ],
  gemischt: [
    { id: 'vn', w: 1, quota: { nation: [3, 3] } },
    { id: 'mix', w: 2, quota: { nation: [1, 2], club: [1, 2] } },
    { id: 'spezial', w: 3, quota: { special: [1, 1], nation: [1, 2], club: [0, 1] } },
    { id: 'spezial2', w: 2, quota: { special: [2, 2], nation: [0, 1], club: [0, 1] } }
  ]
};

function weightedPick<T extends { w: number }>(list: T[], rnd: () => number): T {
  const sum = list.reduce((a, b) => a + b.w, 0);
  let x = rnd() * sum;
  for (const it of list) {
    x -= it.w;
    if (x <= 0) return it;
  }
  return list[list.length - 1];
}

interface TttOpts {
  seed: number;
  difficulty: Difficulty;
  categories: TttCategories;
  /** Zusatzregel für das ganze Grid */
  extra: boolean;
  /** Kategorie-Schlüssel aus früheren Grids (werden gemieden) */
  avoid?: string[];
}

function tttOnce(db: FootballDb, o: TttOpts): GridDef {
  const ctx = getCtx(db);
  const rnd = seeded(o.seed);
  const n = ctx.n;
  const avoid = new Set(o.avoid ?? []);
  const diff = o.difficulty;
  const sizes = diff === 'leicht' ? { club: 30, nat: 14, tau: 8 } : diff === 'mittel' ? { club: 60, nat: 24, tau: 18 } : { club: 120, nat: 40, tau: 45 };
  const pattern = weightedPick(TTT_PATTERNS[o.categories], rnd);
  const specials = o.categories === 'gemischt' ? [...ctx.leagues.slice(0, ctx.big ? (diff === 'leicht' ? 6 : 14) : 99), ...ctx.positions, ...ctx.decades] : [];

  const req = (m: Mat, level: number) => {
    if (level === 0) {
      if (!ctx.big) return (k: number) => m.total[k] >= (diff === 'leicht' ? 2 : 1);
      if (diff === 'leicht') return (k: number) => m.top[k] >= 3;
      if (diff === 'mittel') return (k: number) => m.mid[k] >= 2 && m.total[k] >= 3;
      return (k: number) => m.total[k] >= 1 && m.mid[k] >= 1;
    }
    return (k: number) => m.total[k] >= 1;
  };

  // Zusatzregel-Kandidaten: bekannte Nationen und Vereine
  const extraCands: Cand[] = [];
  if (o.extra) {
    const natPool = ctx.nations.slice(0, ctx.big ? 12 : 6).map((i) => ctx.all[i]);
    const clubPool = ctx.clubs.slice(0, ctx.big ? 18 : 6).map((i) => ctx.all[i]);
    const mixed = [...natPool.map((c) => ({ c, w: 1.4 / (1 + c.rank / 4) })), ...clubPool.map((c) => ({ c, w: 1 / (1 + c.rank / 6) }))].filter(
      (x) => !avoid.has('x' + x.c.key)
    );
    for (let k = 0; k < 4 && mixed.length; k++) {
      const p = weightedPick(mixed, rnd);
      mixed.splice(mixed.indexOf(p), 1);
      extraCands.push(p.c);
    }
  }

  const attemptGrid = (extra: Cand | undefined, level: number, quota: Quota): Found[] => {
    const m = matrix(ctx, extra?.crit);
    const ok = req(m, level);
    const exOk = (i: number) => !extra || (compatible(extra, ctx.all[i]) && !(extra.group === 'nation' && ctx.all[i].group === 'nation'));
    let colPool = poolSlice(ctx, ctx.clubs, sizes.club).filter(exOk);
    colPool = avoidFilter(colPool, ctx, avoid, 12);
    let rowPool = [...poolSlice(ctx, ctx.clubs, sizes.club), ...poolSlice(ctx, ctx.nations, sizes.nat), ...specials].filter(exOk);
    rowPool = avoidFilter(rowPool, ctx, avoid, 12);
    return search({
      ctx,
      colPool,
      rowPool,
      nCols: 3,
      nRows: 3,
      quota,
      ok: (r, c) => ctx.compat[r * n + c] === 1 && ok(r * n + c),
      rnd,
      tau: sizes.tau,
      attempts: 70,
      want: 10
    });
  };

  const finish = (f: Found, extra: Cand | undefined, note?: string): GridDef => {
    const m = matrix(ctx, extra?.crit);
    const rows = f.rows.slice();
    // Reihenfolge der Zeilen mischen (seeded)
    for (let i = rows.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [rows[i], rows[j]] = [rows[j], rows[i]];
    }
    return {
      seed: o.seed,
      rows: rows.map((i) => ctx.all[i].crit),
      cols: f.cols.map((i) => ctx.all[i].crit),
      extra: extra?.crit,
      counts: rows.map((r) => f.cols.map((c) => m.total[r * n + c])),
      note: note ?? (ctx.big ? undefined : 'Kleine Startdatenbank – Auswahl begrenzt.')
    };
  };

  const scoreFor = (extra: Cand | undefined) => {
    const m = matrix(ctx, extra?.crit);
    return (f: Found) => logScore(diff === 'leicht' ? m.top : m.mid, n, f) + (ctx.big ? 0 : logScore(m.total, n, f));
  };

  const extraQuota = (extra: Cand): Quota => {
    if (extra.group === 'nation') return o.categories === 'gemischt' ? { club: [2, 3], special: [0, 1] } : { club: [3, 3] };
    return o.categories === 'gemischt' ? { nation: [1, 2], club: [0, 2], special: [0, 1] } : { nation: [1, 3], club: [0, 2] };
  };

  for (const extra of extraCands) {
    for (const level of [0, 1]) {
      const found = attemptGrid(extra, level, extraQuota(extra));
      if (found.length) return finish(pickByDifficulty(found, scoreFor(extra), diff, rnd), extra);
    }
  }
  const quotas: Quota[] = [pattern.quota, { nation: [0, 3], club: [0, 3], special: [0, o.categories === 'gemischt' ? 1 : 0] }];
  for (const level of [0, 1]) {
    for (const q of quotas) {
      const found = attemptGrid(undefined, level, q);
      if (found.length) {
        const note = o.extra && extraCands.length ? 'Keine passende Zusatzregel gefunden – dieses Grid ohne.' : undefined;
        return finish(pickByDifficulty(found, scoreFor(undefined), diff, rnd), undefined, note);
      }
    }
  }
  // Notlösung (sehr kleine Datenbank): möglichst viele lösbare Felder
  const m = matrix(ctx);
  const found = search({
    ctx,
    colPool: ctx.clubs,
    rowPool: [...ctx.clubs, ...ctx.nations],
    nCols: 3,
    nRows: 3,
    quota: { nation: [0, 3], club: [0, 3] },
    ok: (r, c) => ctx.compat[r * n + c] === 1,
    rnd,
    tau: 6,
    attempts: 80,
    want: 40
  });
  if (!found.length) throw new Error('Zu wenige Daten für ein Raster');
  found.sort((a, b) => solvableCells(m, n, b) - solvableCells(m, n, a));
  return finish(found[0], undefined, 'Kleine Datenbank – manche Felder evtl. ohne Lösung. Im Zweifel entscheidet der Schiri.');
}

/* ---------- Vier gewinnt ---------- */

export type VgKind = 'nation' | 'liga' | 'verein';

interface VgOpts {
  seed: number;
  difficulty: Difficulty;
  kind: VgKind;
  avoid?: string[];
}

/** Liefert ein 7×6-Raster. rows[0] = oberste (schwerste) Zeile, rows[5] = unterste (leichteste). */
function vgOnce(db: FootballDb, o: VgOpts): GridDef & { kind: VgKind } {
  const ctx = getCtx(db);
  const rnd = seeded(o.seed);
  const n = ctx.n;
  const m = matrix(ctx);
  const diff = o.difficulty;
  const avoid = new Set(o.avoid ?? []);
  const sizes = diff === 'leicht' ? { club: 28, nat: 14, tau: 10 } : diff === 'mittel' ? { club: 50, nat: 24, tau: 20 } : { club: 90, nat: 38, tau: 40 };

  const cellReq = (level: number) => {
    if (level === 0 && ctx.big) {
      if (diff === 'leicht') return (k: number) => m.mid[k] >= 2;
      if (diff === 'mittel') return (k: number) => m.total[k] >= 2 && m.mid[k] >= 1;
      return (k: number) => m.total[k] >= 1;
    }
    return (k: number) => m.total[k] >= 1;
  };
  const bottomReq = (k: number) => (ctx.big && diff === 'leicht' ? m.top[k] >= 2 : ctx.big && diff === 'mittel' ? m.mid[k] >= 2 : m.total[k] >= 1);

  const ease = (r: number, cols: number[]) => cols.reduce((s, c) => s + Math.log2(1 + m.mid[r * n + c]) + 0.35 * Math.log2(1 + m.total[r * n + c]), 0);

  const sortRows = (f: Found): Found => {
    const rows = f.rows.slice().sort((a, b) => ease(a, f.cols) - ease(b, f.cols));
    // Spalten mischen, damit nicht immer die bekanntesten links stehen
    const cols = f.cols.slice();
    for (let i = cols.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [cols[i], cols[j]] = [cols[j], cols[i]];
    }
    return { rows, cols };
  };

  const build = (kind: VgKind, level: number): Found[] => {
    const rowBase = kind === 'nation' ? poolSlice(ctx, ctx.nations, sizes.nat) : kind === 'liga' ? ctx.leagues : poolSlice(ctx, ctx.clubs, sizes.club);
    const quota: Quota = kind === 'nation' ? { nation: [6, 6] } : kind === 'liga' ? { special: [6, 6] } : { club: [6, 6] };
    const ok = cellReq(level);
    const found = search({
      ctx,
      colPool: avoidFilter(poolSlice(ctx, ctx.clubs, sizes.club), ctx, avoid, 20),
      rowPool: kind === 'liga' ? rowBase : avoidFilter(rowBase, ctx, avoid, 12),
      nCols: 7,
      nRows: 6,
      quota,
      ok: (r, c) => ctx.compat[r * n + c] === 1 && ok(r * n + c),
      rnd,
      tau: sizes.tau,
      attempts: 60,
      want: 8
    }).map(sortRows);
    return found.filter((f) => f.cols.every((c) => bottomReq(f.rows[5] * n + c)) || level > 0);
  };

  const finish = (f: Found, kind: VgKind, note?: string) => ({
    seed: o.seed,
    kind,
    rows: f.rows.map((i) => ctx.all[i].crit),
    cols: f.cols.map((i) => ctx.all[i].crit),
    counts: f.rows.map((r) => f.cols.map((c) => m.total[r * n + c])),
    note: note ?? (ctx.big ? undefined : 'Kleine Startdatenbank – Auswahl begrenzt.')
  });

  const kinds: VgKind[] = [o.kind, ...(['nation', 'verein', 'liga'] as VgKind[]).filter((k) => k !== o.kind)];
  for (const kind of kinds) {
    for (const level of [0, 1]) {
      const found = build(kind, level);
      if (found.length) {
        const score = (f: Found) => logScore(m.mid, n, f) + (ctx.big ? 0 : logScore(m.total, n, f));
        const note = kind !== o.kind ? 'Für diese Grid-Art reichen die Daten nicht – Ersatz-Grid.' : undefined;
        return finish(pickByDifficulty(found, score, diff, rnd), kind, note);
      }
    }
  }
  // Notlösung: möglichst viele lösbare Felder, unterste Zeile bevorzugt
  let best: { f: Found; s: number; kind: VgKind } | null = null;
  for (const kind of kinds) {
    const rowBase = kind === 'nation' ? ctx.nations : kind === 'liga' ? ctx.leagues : ctx.clubs;
    const quota: Quota = kind === 'nation' ? { nation: [6, 6] } : kind === 'liga' ? { special: [6, 6] } : { club: [6, 6] };
    const found = search({
      ctx,
      colPool: ctx.clubs,
      rowPool: rowBase,
      nCols: 7,
      nRows: 6,
      quota,
      ok: (r, c) => ctx.compat[r * n + c] === 1,
      rnd,
      tau: 6,
      attempts: 50,
      want: 25
    }).map(sortRows);
    for (const f of found) {
      const bottom = f.cols.filter((c) => m.total[f.rows[5] * n + c] > 0).length;
      const s = solvableCells(m, n, f) + bottom * 3 + (kind === o.kind ? 15 : 0);
      if (!best || s > best.s) best = { f, s, kind };
    }
  }
  if (!best) throw new Error('Zu wenige Daten für ein Raster');
  return finish(best.f, best.kind, 'Kleine Datenbank – nicht jedes Feld ist lösbar. Im Zweifel entscheidet der Schiri.');
}

/* ---------- Robuste Einstiegspunkte ---------- */

/** Mehrere Versuche mit anderem Seed, dann ohne Vermeidungsliste, ohne Zusatzregel und zuletzt mit der leichtesten Stufe – das Spiel soll nie am Raster scheitern. */
function retry<T, O extends { seed: number; avoid?: string[]; difficulty: Difficulty }>(once: (o: O) => T, o: O, relax: (o: O, k: number) => O): T {
  let last: unknown;
  for (let k = 0; k < 8; k++) {
    try {
      return once(k === 0 ? o : relax({ ...o, seed: o.seed + k * 7919 }, k));
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

export function makeTttGrid(db: FootballDb, o: TttOpts): GridDef {
  return retry((x) => tttOnce(db, x), o, (x, k) => ({
    ...x,
    avoid: k >= 3 ? [] : x.avoid,
    extra: k >= 5 ? false : x.extra,
    difficulty: k >= 6 ? 'leicht' : x.difficulty
  }));
}

export function makeVgGrid(db: FootballDb, o: VgOpts): GridDef & { kind: VgKind } {
  return retry((x) => vgOnce(db, x), o, (x, k) => ({
    ...x,
    avoid: k >= 3 ? [] : x.avoid,
    difficulty: k >= 6 ? 'leicht' : x.difficulty
  }));
}

/* ---------- Helfer ---------- */

/** Alle Lösungen eines Feldes, bekannteste zuerst */
export function cellSolutions(db: FootballDb, crits: Criterion[]): PlayerRec[] {
  return db.playersWhere(...crits).sort((a, b) => b.fame - a.fame);
}

/** Erfüllt der Spieler alle Bedingungen? */
export function fitsAll(db: FootballDb, p: PlayerRec, crits: Criterion[]): boolean {
  return crits.every((c) => db.matches(p, c));
}

/** Neuer Zufalls-Seed */
export function newSeed(): number {
  return hash(String(Math.random()) + Date.now()) % 1_000_000;
}
