// Tower – geheime Kategorien aus der Datenbank. Besitzer: Spiele-Agent "tower".
import type { Criterion, FootballDb, PlayerRec, Position } from '@/data';
import { sample, shuffle } from '@/core/random';

export type Block =
  | { k: 'nation'; v: string }
  | { k: 'country'; v: string }
  | { k: 'club'; v: string }
  | { k: 'pos'; v: Position }
  | { k: 'decade'; v: number }
  | { k: 'clubsMin'; v: number }
  | { k: 'capsMin'; v: number }
  | { k: 'oneClub' }
  | { k: 'blOnly' }
  | { k: 'homeOnly' }
  | { k: 'mate'; v: string };

export type BlockKind = Block['k'];
export interface Cat {
  blocks: Block[];
  diff: 1 | 2 | 3;
  count: number;
}

export type Topic = 'nation' | 'land' | 'verein' | 'position' | 'alter' | 'zahl' | 'mitspieler' | 'kombi';

export const QUESTIONS: { t: Topic; q: string }[] = [
  { t: 'nation', q: 'Hat es mit einer Nation zu tun?' },
  { t: 'land', q: 'Geht es darum, in welchem Land jemand gespielt hat?' },
  { t: 'verein', q: 'Hat es mit einem bestimmten Verein zu tun?' },
  { t: 'position', q: 'Hat es mit der Position zu tun?' },
  { t: 'alter', q: 'Hat es mit dem Jahrgang zu tun?' },
  { t: 'zahl', q: 'Geht es um eine Anzahl (Vereine, Länderspiele)?' },
  { t: 'mitspieler', q: 'Hat es mit einem Mitspieler zu tun?' },
  { t: 'kombi', q: 'Sind es zwei Bedingungen zusammen?' }
];

export const KINDS: { k: BlockKind; label: string; needs?: 'nation' | 'country' | 'club' | 'pos' | 'decade' | 'clubs' | 'caps' | 'player' }[] = [
  { k: 'nation', label: 'Spieler aus …', needs: 'nation' },
  { k: 'country', label: 'Hat in … gespielt', needs: 'country' },
  { k: 'club', label: 'Hat für … gespielt', needs: 'club' },
  { k: 'pos', label: 'Position …', needs: 'pos' },
  { k: 'decade', label: 'Geboren in den …', needs: 'decade' },
  { k: 'mate', label: 'Mitspieler von …', needs: 'player' },
  { k: 'clubsMin', label: 'Mindestens … Vereine', needs: 'clubs' },
  { k: 'capsMin', label: 'Mindestens … Länderspiele', needs: 'caps' },
  { k: 'oneClub', label: 'Nur ein Verein' },
  { k: 'blOnly', label: 'Deutschland, aber kein anderes Top-5-Land' },
  { k: 'homeOnly', label: 'Nie im Ausland gespielt' }
];

const TOP5_OTHER = ['gb-eng', 'es', 'it', 'fr'];

export function blockKey(b: Block): string {
  return 'v' in b ? `${b.k}:${b.v}` : b.k;
}
export function catKey(c: { blocks: Block[] }): string {
  return c.blocks.map(blockKey).sort().join('&');
}

export function topicsOf(c: Cat): Set<Topic> {
  const s = new Set<Topic>();
  if (c.blocks.length > 1) s.add('kombi');
  c.blocks.forEach((b) => {
    if (b.k === 'nation') s.add('nation');
    if (b.k === 'country' || b.k === 'blOnly' || b.k === 'homeOnly') s.add('land');
    if (b.k === 'club') s.add('verein');
    if (b.k === 'pos') s.add('position');
    if (b.k === 'decade') s.add('alter');
    if (b.k === 'clubsMin' || b.k === 'capsMin' || b.k === 'oneClub') s.add('zahl');
    if (b.k === 'mate') s.add('mitspieler');
  });
  return s;
}

const ctryCache = new WeakMap<PlayerRec, Set<string>>();
function countries(db: FootballDb, p: PlayerRec): Set<string> {
  let s = ctryCache.get(p);
  if (!s) {
    s = new Set(db.clubsOf(p).map((c) => c.country));
    ctryCache.set(p, s);
  }
  return s;
}

export function testBlock(db: FootballDb, b: Block, p: PlayerRec): boolean {
  switch (b.k) {
    case 'nation':
      return db.matches(p, { type: 'nation', nation: b.v });
    case 'country':
      return countries(db, p).has(b.v);
    case 'club':
      return db.matches(p, { type: 'club', club: b.v });
    case 'pos':
      return db.matches(p, { type: 'position', position: b.v });
    case 'decade':
      return db.matches(p, { type: 'born', from: b.v, to: b.v + 9 });
    case 'clubsMin':
      return db.clubCount(p) >= b.v;
    case 'capsMin':
      return db.matches(p, { type: 'caps', min: b.v });
    case 'oneClub':
      return p.stints.length > 0 && db.clubCount(p) === 1;
    case 'blOnly': {
      const c = countries(db, p);
      return c.has('de') && !TOP5_OTHER.some((x) => c.has(x));
    }
    case 'homeOnly': {
      const c = countries(db, p);
      return c.size === 1 && c.has(p.nations[0]);
    }
    case 'mate': {
      const m = db.player(b.v);
      return !!m && m.id !== p.id && db.wereTeammates(p, m);
    }
  }
}

export function testCat(db: FootballDb, c: { blocks: Block[] }, p: PlayerRec): boolean {
  return c.blocks.every((b) => testBlock(db, b, p));
}

/** Alle Spieler, die eine Kategorie erfüllen – nutzt die DB-Indizes (Verein/Nation/Mitspieler) statt aller Spieler zu prüfen. */
export function playersOfCat(db: FootballDb, c: { blocks: Block[] }): PlayerRec[] {
  const crits: Criterion[] = [];
  for (const b of c.blocks) {
    if (b.k === 'club') crits.push({ type: 'club', club: b.v });
    else if (b.k === 'nation') crits.push({ type: 'nation', nation: b.v });
    else if (b.k === 'mate') crits.push({ type: 'teammate', player: b.v });
  }
  const base = crits.length ? db.playersWhere(...crits) : db.players;
  return base.filter((p) => testCat(db, c, p));
}

export function blockLabel(db: FootballDb, b: Block): string {
  switch (b.k) {
    case 'nation':
      return `Spieler aus ${db.nationName(b.v)}`;
    case 'country':
      return `Hat in ${db.nationName(b.v)} gespielt`;
    case 'club':
      return `Hat für ${db.club(b.v)?.name ?? '?'} gespielt`;
    case 'pos':
      return `Position: ${db.positionName(b.v, true)}`;
    case 'decade':
      return `Geboren ${b.v}–${b.v + 9}`;
    case 'clubsMin':
      return `Mindestens ${b.v} Profivereine`;
    case 'capsMin':
      return `Mindestens ${b.v} Länderspiele`;
    case 'oneClub':
      return 'Nur ein Profiverein';
    case 'blOnly':
      return 'In Deutschland, aber in keinem anderen Top-5-Land';
    case 'homeOnly':
      return 'Nie im Ausland gespielt';
    case 'mate':
      return `Mitspieler von ${db.player(b.v)?.name ?? '?'}`;
  }
}

export function catLabel(db: FootballDb, c: { blocks: Block[] }): string {
  return c.blocks.map((b) => blockLabel(db, b)).join(' + ');
}

/* ---------- Kandidaten ---------- */

export interface Pools {
  nations: string[];
  countries: string[];
  cats: Cat[];
  minM: number;
}

function topKeys(m: Map<string, number>, min: number, max: number): string[] {
  return [...m.entries()]
    .filter(([, n]) => n >= min)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([k]) => k);
}

/** Baut einmal alle spielbaren Kategorien (genug passende Spieler in der DB). */
export function buildPools(db: FootballDb): Pools {
  const P = db.players;
  const minM = P.length > 3000 ? 14 : P.length > 600 ? 8 : 4;
  const nat = new Map<string, number>();
  const ctry = new Map<string, number>();
  for (const p of P) {
    for (const n of p.nations.slice(0, 1)) nat.set(n, (nat.get(n) ?? 0) + 1);
    countries(db, p).forEach((c) => ctry.set(c, (ctry.get(c) ?? 0) + 1));
  }
  const nations = topKeys(nat, minM, 30);
  const ctries = topKeys(ctry, minM, 24);
  const cats: Cat[] = [];
  const push = (blocks: Block[], diff: 1 | 2 | 3) => {
    const count = playersOfCat(db, { blocks }).length;
    if (count >= minM) cats.push({ blocks, diff, count });
  };
  nations.forEach((v) => push([{ k: 'nation', v }], 1));
  db.clubs
    .slice()
    .sort((a, b) => b.fame - a.fame)
    .slice(0, 45)
    .forEach((c) => push([{ k: 'club', v: c.id }], 1));
  (['TW', 'AB', 'MF', 'ST'] as Position[]).forEach((v) => push([{ k: 'pos', v }], 1));
  ctries.forEach((v) => push([{ k: 'country', v }], 2));
  [1960, 1970, 1980, 1990, 2000].forEach((v) => push([{ k: 'decade', v }], 2));
  push([{ k: 'capsMin', v: 100 }], 2);
  push([{ k: 'oneClub' }], 2);
  P.slice()
    .sort((a, b) => b.fame - a.fame)
    .slice(0, 30)
    .forEach((p) => push([{ k: 'mate', v: p.id }], 2));
  push([{ k: 'blOnly' }], 3);
  push([{ k: 'homeOnly' }], 3);
  push([{ k: 'clubsMin', v: 5 }], 3);
  push([{ k: 'clubsMin', v: 7 }], 3);
  push([{ k: 'capsMin', v: 50 }], 3);
  nations.slice(0, 12).forEach((n) =>
    ctries.slice(0, 10).forEach((c) => {
      if (c !== n && !(n === 'de' && c === 'de')) push([{ k: 'nation', v: n }, { k: 'country', v: c }], 3);
    })
  );
  return { nations, countries: ctries, cats, minM };
}

export function suggest(pools: Pools, diff: 1 | 2 | 3, n = 3, avoid: string[] = []): Cat[] {
  let list = pools.cats.filter((c) => c.diff === diff && !avoid.includes(catKey(c)));
  if (list.length < n) list = pools.cats.filter((c) => !avoid.includes(catKey(c)));
  return sample(list, n);
}

/** 5 Startspieler-Vorschläge + Tarnung (wie viele andere Kategorien er auch erfüllt). */
export function startOptions(db: FootballDb, pools: Pools, c: Cat): { p: PlayerRec; cover: number }[] {
  const fits = playersOfCat(db, c).sort((a, b) => b.fame - a.fame);
  const pick = sample(fits.slice(0, 14), Math.min(5, fits.length));
  const others = sample(
    pools.cats.filter((x) => catKey(x) !== catKey(c)),
    40
  );
  return shuffle(pick).map((p) => ({ p, cover: others.filter((o) => testCat(db, o, p)).length }));
}
