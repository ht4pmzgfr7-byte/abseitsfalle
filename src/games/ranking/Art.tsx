// Ranking – Bild eines Eintrags: Trikot-Illustration, Wappen, Flagge oder Jahreszahl. Besitzer: Spiele-Agent "ranking".
import type { JSX } from 'preact';
import { Crest, Flag } from '@/ui';
import type { Item, Kit } from './content';

const SHIRT =
  'M41 15 L25 20.5 L7.5 37.5 L20 53.75 L30 47 L30 107.5 L90 107.5 L90 47 L100 53.75 L112.5 37.5 L95 20.5 L79 15 C74.5 22 68 26 60 26 C52 26 45.5 22 41 15 Z';
const VEST = 'M41 15 L31 18.5 C33 30 31 40 30 47 L30 107.5 L90 107.5 L90 47 C89 40 87 30 89 18.5 L79 15 C74.5 22 68 26 60 26 C52 26 45.5 22 41 15 Z';
const COLLAR = 'M41 15 C45.5 22 52 26 60 26 C68 26 74.5 22 79 15';
const SLEEVE_L = 'M30 19 L25 20.5 L7.5 37.5 L20 53.75 L30 47 Z';
const SLEEVE_R = 'M90 19 L95 20.5 L112.5 37.5 L100 53.75 L90 47 Z';

let seq = 0;

function zig(y: number, amp: number, color: string, w: number) {
  let d = `M0 ${y}`;
  for (let x = 0; x <= 120; x += 8) d += ` L${x + 4} ${y - amp} L${x + 8} ${y}`;
  return <path d={d} fill="none" stroke={color} stroke-width={w} stroke-linejoin="miter" />;
}

function pattern(kit: Kit): JSX.Element | null {
  const { c2, c3, c4, p } = kit;
  switch (p) {
    case 'streifen':
      return <g fill={c2}>{[22, 38, 54, 70, 86, 102].map((x) => <rect x={x} y="0" width="8" height="120" />)}</g>;
    case 'ringel':
      return <g fill={c2}>{[30, 50, 70, 90].map((y) => <rect x="0" y={y} width="120" height="10" />)}</g>;
    case 'schaerpe':
      return <path d="M20 0 L40 0 L120 100 L120 125 L100 125 Z" fill={c2} />;
    case 'halb':
      return <rect x="60" y="0" width="60" height="120" fill={c2} />;
    case 'mittelstreifen':
      return <rect x="44" y="0" width="32" height="120" fill={c2} />;
    case 'querband':
      return <rect x="0" y="48" width="120" height="20" fill={c2} />;
    case 'brustring':
      return <rect x="0" y="44" width="120" height="11" fill={c2} />;
    case 'schach': {
      const cells: JSX.Element[] = [];
      for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) if ((r + c) % 2) cells.push(<rect x={c * 10} y={r * 10} width="10" height="10" />);
      return <g fill={c2}>{cells}</g>;
    }
    case 'zacken':
      return (
        <g>
          {zig(50, 7, c2, 4)}
          {zig(57, 7, c3 ?? c2, 4)}
          {zig(64, 7, c4 ?? c2, 4)}
        </g>
      );
    case 'sterne':
      return (
        <g fill={c2} opacity=".85">
          {[
            [40, 40], [62, 34], [82, 48], [48, 64], [72, 70], [38, 88], [60, 92], [84, 86], [16, 40], [104, 40]
          ].map(([x, y]) => (
            <path d={`M${x} ${y - 5}l1.5 3.4 3.7.4-2.8 2.5.8 3.7-3.2-1.9-3.2 1.9.8-3.7-2.8-2.5 3.7-.4z`} />
          ))}
        </g>
      );
    case 'raute': {
      const d: string[] = [];
      for (let y = 10; y < 120; y += 20) for (let x = 0; x < 130; x += 20) d.push(`M${x} ${y}l10 -10 10 10 -10 10z`);
      return <path d={d.join('')} fill={c2} opacity=".75" />;
    }
    case 'aermel':
      return (
        <g>
          <path d={SLEEVE_L} fill={c2} />
          <path d={SLEEVE_R} fill={c2} />
          <path d="M11 37 l6 6 6-6 6 6 M14 46 l6 6 6-6 M91 37 l6 6 6-6 6 6 M94 46 l6 6 6-6" fill="none" stroke={c3 ?? '#111'} stroke-width="3" />
        </g>
      );
    default:
      return null;
  }
}

export function JerseyArt({ kit, size = 120 }: { kit: Kit; size?: number }) {
  const id = `rkj${++seq}`;
  const body = kit.p === 'aermellos' ? VEST : SHIRT;
  const light = kit.c1.toLowerCase() === '#ffffff';
  return (
    <svg class="ranking-jersey" width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d={body} />
        </clipPath>
        <linearGradient id={id + 's'} x1="0" x2="1">
          <stop offset="0" stop-color="#000" stop-opacity=".18" />
          <stop offset=".3" stop-color="#000" stop-opacity="0" />
          <stop offset=".7" stop-color="#000" stop-opacity="0" />
          <stop offset="1" stop-color="#000" stop-opacity=".22" />
        </linearGradient>
      </defs>
      <path d={body} fill="#000" opacity=".3" transform="translate(3 5)" />
      <g clip-path={`url(#${id})`}>
        <rect width="120" height="120" fill={kit.c1} />
        {pattern(kit)}
        <rect width="120" height="120" fill={`url(#${id}s)`} />
        <path d="M30 47 L30 107.5 M90 47 L90 107.5" stroke="#000" stroke-opacity=".12" stroke-width="2" />
      </g>
      <path d={body} fill="none" stroke={light ? 'rgba(0,0,0,.35)' : 'rgba(0,0,0,.4)'} stroke-width="2" />
      <path d={COLLAR} fill="none" stroke={kit.p === 'uni' || kit.p === 'brustring' ? kit.c2 : kit.c1 === '#ffffff' ? kit.c2 : '#fff'} stroke-width="5" stroke-linecap="round" />
    </svg>
  );
}

export function initialsOf(n: string): string {
  const w = n.replace(/[„“"()]/g, '').split(/\s+/).filter((x) => x.length > 1 && x[0] === x[0].toUpperCase());
  return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : (w[0] ?? n).slice(0, 2)).toUpperCase();
}

/** Bild eines Eintrags in quadratischer Fläche */
export function ItemArt({ item, size = 120 }: { item: Item; size?: number }) {
  if (item.k) return <JerseyArt kit={item.k} size={size} />;
  if (item.c) return <Crest name={item.n} colors={item.c} size={size} />;
  if (item.y)
    return (
      <span class="ranking-art ranking-art--year" style={{ width: size, height: size, fontSize: size * (item.y.length > 4 ? 0.3 : 0.36) }}>
        {item.y}
      </span>
    );
  if (item.f)
    return (
      <span class="ranking-art ranking-art--flag" style={{ width: size, height: size }}>
        <Flag code={item.f} size={Math.round(size * 0.5)} />
        <b style={{ fontSize: size * 0.2 }}>{initialsOf(item.n)}</b>
      </span>
    );
  return (
    <span class="ranking-art ranking-art--mono" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initialsOf(item.n)}
    </span>
  );
}
