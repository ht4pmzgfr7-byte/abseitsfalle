// Gemeinsame Teile der Raster-Spiele (Tic Tac Toe, Vier gewinnt).
// Besitzer: Spiele-Agent „Raster“. Vier gewinnt importiert diese Datei relativ.
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef } from 'preact/hooks';
import { inkOn } from '@/core/roster';
import type { Side } from '@/core/types';
import type { Criterion, FootballDb, PlayerRec } from '@/data';
import { Crest, Flag, Jersey, PlayerSearch, Sheet, TimerBar, TimerRing, type HintContext, type PlayerPick } from '@/ui';
import { cellSolutions } from './grid';
import './tictactoe.css';

/* ---------- Farben ---------- */

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function dist(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  return Math.sqrt((r1 - r2) ** 2 * 0.3 + (g1 - g2) ** 2 * 0.59 + (b1 - b2) ** 2 * 0.11);
}

/** Zwei gut unterscheidbare Besitzfarben für die beiden Seiten (Seite B weicht notfalls aus). */
export function boardColors(sides: Side[]): { color: string; ink: string }[] {
  const a = sides[0].color;
  let b = sides[1]?.color ?? '#f3f5f2';
  const bg = '#0b2620';
  if (dist(a, b) < 70) {
    const alts = [sides[1]?.color2, '#f3f5f2', '#2f63ff', '#ff8a1f', '#8f5cf7', '#e8372c'].filter(Boolean) as string[];
    b = alts.find((c) => dist(a, c) >= 90 && dist(bg, c) >= 60) ?? b;
  }
  return [
    { color: a, ink: inkOn(a) },
    { color: b, ink: inkOn(b) }
  ];
}

/* ---------- Kategorie-Darstellung ---------- */

function PosIcon({ pos, size }: { pos: string; size: number }) {
  const common = { width: size, height: size, viewBox: '0 0 48 48', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;
  if (pos === 'TW')
    return (
      <svg {...common} aria-hidden="true">
        <path d="M5 38V12h38v26" />
        <path d="M5 18h38M5 25h38M5 32h38M13 12v26M21 12v26M29 12v26M37 12v26" stroke-width="1.1" opacity=".55" />
      </svg>
    );
  if (pos === 'AB')
    return (
      <svg {...common} aria-hidden="true">
        <path d="M24 5l15 6v11c0 10-6.5 17-15 21C15.5 39 9 32 9 22V11z" />
        <path d="M24 14v20M16 22h16" />
      </svg>
    );
  if (pos === 'MF')
    return (
      <svg {...common} aria-hidden="true">
        <circle cx="24" cy="24" r="12" />
        <path d="M24 4v40" />
        <circle cx="24" cy="24" r="1.6" fill="currentColor" />
      </svg>
    );
  return (
    <svg {...common} aria-hidden="true">
      <circle cx="30" cy="26" r="11" />
      <path d="M30 19l6 4-2 7h-8l-2-7z" stroke-width="2" />
      <path d="M4 18h10M2 26h9M5 34h10" />
    </svg>
  );
}

/** Nur das Bild einer Kategorie (Wappen, Flagge, Liga, Position, Jahrgang) */
export function CritIcon({ db, c, size }: { db: FootballDb; c: Criterion; size: number }) {
  switch (c.type) {
    case 'club': {
      const club = db.club(c.club);
      if (!club) return null;
      return <Crest name={club.name} short={club.short} colors={club.colors} id={club.id} size={size} />;
    }
    case 'nation':
      return (
        <span class="tictactoe-flag">
          <Flag code={c.nation} size={Math.round(size * 0.66)} />
        </span>
      );
    case 'league': {
      const l = db.league(c.league);
      return (
        <span class="tictactoe-league" style={{ width: size, height: size }}>
          <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
            <path d="M14 6h20v9c0 7-4.5 12-10 12S14 22 14 15z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" />
            <path d="M14 10H8c0 6 3 9 7 9M34 10h6c0 6-3 9-7 9M24 27v8M16 42h16M19 35h10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
          </svg>
          {l && (
            <span class="tictactoe-league__flag">
              <Flag code={l.country} size={Math.max(9, Math.round(size * 0.3))} />
            </span>
          )}
        </span>
      );
    }
    case 'position':
      return <PosIcon pos={c.position} size={size} />;
    case 'born':
      return (
        <span class="tictactoe-born" style={{ fontSize: Math.round(size * 0.52) + 'px' }}>
          {String(c.from % 100).padStart(2, '0')}er
        </span>
      );
    default:
      return null;
  }
}

/** Kurzer Text für enge Köpfe */
export function critShort(db: FootballDb, c: Criterion): string {
  if (c.type === 'born') return `${c.from}–${String(c.to % 100).padStart(2, '0')}`;
  return db.shortLabel(c);
}

/** Langer Text (Chips, Dialoge) */
export function critLong(db: FootballDb, c: Criterion): string {
  if (c.type === 'league') return 'Verein aus: ' + db.label(c);
  if (c.type === 'position') return 'Position: ' + db.positionName(c.position, true);
  if (c.type === 'born') return `Jahrgang ${c.from}–${c.to}`;
  return db.label(c);
}

function caption(c: Criterion): string | null {
  if (c.type === 'league') return 'Liga';
  if (c.type === 'position') return 'Position';
  if (c.type === 'born') return 'Jahrgang';
  return null;
}

function clubColor(db: FootballDb, c: Criterion): string | undefined {
  return c.type === 'club' ? db.club(c.club)?.colors[0] : undefined;
}

/** Kategorie-Kopf. variant: tile (TTT), col/row (Vier gewinnt) */
export function CritHead({
  db,
  c,
  variant,
  delay = 0,
  onClick
}: {
  db: FootballDb;
  c: Criterion;
  variant: 'tile' | 'col' | 'row';
  delay?: number;
  onClick?: () => void;
}) {
  const label = critShort(db, c);
  const cc = clubColor(db, c);
  const size = variant === 'tile' ? 40 : variant === 'col' ? 28 : 26;
  const cap = caption(c);
  const len = label.length;
  const fit = variant === 'tile' ? (len > 13 ? 'xs' : len > 9 ? 's' : 'm') : len > 9 ? 'xs' : len > 6 ? 's' : 'm';
  return (
    <div
      class={`tictactoe-head tictactoe-head--${variant} tictactoe-head--${c.type}`}
      style={{ ['--cc' as string]: cc ?? 'transparent', animationDelay: `${delay}ms` }}
      title={db.label(c)}
      onClick={onClick}
    >
      <span class="tictactoe-head__icon">
        <CritIcon db={db} c={c} size={size} />
      </span>
      {!(variant !== 'tile' && c.type === 'born') && <span class={`tictactoe-head__label is-${fit}`}>{c.type === 'born' && variant === 'tile' ? 'Jahrgang' : label}</span>}
      {variant === 'tile' && cap && c.type !== 'born' && <span class="tictactoe-head__cap">{cap}</span>}
    </div>
  );
}

/** Kategorie als Chip (Antwort-Dialog, Schiri, Lösungen) */
export function CritChip({ db, c, state }: { db: FootballDb; c: Criterion; state?: boolean }) {
  return (
    <span class={`tictactoe-chip${state === true ? ' is-ok' : state === false ? ' is-no' : ''}`}>
      {state !== undefined && <b class="tictactoe-chip__mark">{state ? '✓' : '✗'}</b>}
      <span class="tictactoe-chip__icon">
        <CritIcon db={db} c={c} size={22} />
      </span>
      <span class="tictactoe-chip__label">{critLong(db, c)}</span>
    </span>
  );
}

/* ---------- Am Zug ---------- */

export function TurnStrip({
  side,
  color,
  lead = 'Am Zug',
  hint,
  badge,
  timer,
  tone
}: {
  side: Side;
  color: string;
  lead?: string;
  hint?: ComponentChildren;
  badge?: ComponentChildren;
  timer?: { left: number; total: number } | null;
  tone?: 'rot' | 'gelb';
}) {
  const team = side.players.length > 1;
  return (
    <div class={`tictactoe-turn${tone ? ' is-' + tone : ''}`} style={{ ['--sc' as string]: color }} key={side.id + lead}>
      <span class="tictactoe-turn__jersey">
        <Jersey color={side.color} color2={side.color2} kit={side.kit} size={38} />
      </span>
      <div class="tictactoe-turn__main">
        <span class="tictactoe-turn__lead">
          {lead}
          {badge}
        </span>
        <span class="tictactoe-turn__name">{side.name}</span>
        {(hint || team) && <span class="tictactoe-turn__hint">{hint ?? `${side.players.map((p) => p.name).join(', ')} beraten sich`}</span>}
      </div>
      {timer && (
        <span class="tictactoe-turn__timer">
          <TimerRing left={timer.left} total={timer.total} size={46} />
        </span>
      )}
    </div>
  );
}

/* ---------- Antwort-Eingabe ---------- */

export function AnswerOverlay({
  db,
  side,
  color,
  crits,
  where,
  exclude,
  timer,
  hints,
  onPick,
  onCancel
}: {
  db: FootballDb;
  side: Side;
  color: string;
  crits: Criterion[];
  /** Kategorie-Arten des ganzen Rasters: passende Hinweise in der Suche werden verborgen (kein Spoiler) */
  hints: HintContext;
  /** z. B. "Feld B2" */
  where?: string;
  exclude?: string[];
  timer?: { left: number; total: number } | null;
  onPick: (p: PlayerPick) => void;
  onCancel: () => void;
}) {
  const [a, b, ...rest] = crits;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector('input')?.focus();
  }, []);
  return (
    <div class="tictactoe-ask" role="dialog" aria-modal="true" style={{ ['--sc' as string]: color }} ref={box}>
      <div class="tictactoe-ask__head">
        <Jersey color={side.color} color2={side.color2} kit={side.kit} size={34} />
        <div class="tictactoe-ask__who">
          <span class="tictactoe-ask__lead">{side.name} nennt einen Spieler</span>
          {where && <span class="tictactoe-ask__where">{where}</span>}
        </div>
        <button type="button" class="ui-iconbtn" aria-label="Abbrechen" onClick={onCancel}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <div class="tictactoe-ask__task">
        <div class="tictactoe-ask__pair">
          <CritChip db={db} c={a} />
          <span class="tictactoe-ask__x" aria-hidden="true">
            ×
          </span>
          <CritChip db={db} c={b} />
        </div>
        {rest.map((c) => (
          <div class="tictactoe-ask__extra">
            <span>und</span> <CritChip db={db} c={c} />
          </div>
        ))}
      </div>
      {timer && <TimerBar left={timer.left} total={timer.total} />}
      <PlayerSearch onPick={onPick} exclude={exclude} allowFree placeholder="Spielername eintippen …" context={hints} />
    </div>
  );
}

/* ---------- Lösungen ---------- */

export function SolutionsSheet({
  db,
  crits,
  named,
  used,
  onClose
}: {
  db: FootballDb;
  crits: Criterion[] | null;
  named?: { name: string; side: Side; color: string } | null;
  used?: string[];
  onClose: () => void;
}) {
  const sols = useMemo(() => (crits ? cellSolutions(db, crits) : []), [db, crits]);
  if (!crits) return null;
  const usedSet = new Set(used ?? []);
  const show = sols.slice(0, 8);
  return (
    <Sheet open title="Mögliche Lösungen" onClose={onClose}>
      <div class="tictactoe-sol">
        <div class="tictactoe-sol__crits">
          {crits.map((c) => (
            <CritChip db={db} c={c} />
          ))}
        </div>
        {named && (
          <p class="tictactoe-sol__named" style={{ ['--sc' as string]: named.color }}>
            <Jersey color={named.side.color} color2={named.side.color2} kit={named.side.kit} size={22} />
            <span>
              <b>{named.name}</b> – genannt von {named.side.name}
            </span>
          </p>
        )}
        {show.length === 0 && <p class="tictactoe-sol__none">Die Datenbank kennt hier keinen Spieler. Vielleicht kennt ihr einen?</p>}
        <ol class="tictactoe-sol__list">
          {show.map((p) => (
            <SolRow db={db} p={p} used={usedSet.has(p.id)} />
          ))}
        </ol>
        {sols.length > show.length && <p class="tictactoe-sol__more">… und {sols.length - show.length} weitere in der Datenbank</p>}
      </div>
    </Sheet>
  );
}

function SolRow({ db, p, used }: { db: FootballDb; p: PlayerRec; used: boolean }) {
  const clubs = db
    .clubsOf(p)
    .slice(-4)
    .map((c) => c.short || c.name)
    .join(' · ');
  return (
    <li class={`tictactoe-sol__row${used ? ' is-used' : ''}`}>
      <span class="tictactoe-sol__flag">
        <Flag code={p.nations[0] ?? 'un'} size={14} />
      </span>
      <span class="tictactoe-sol__name">{p.name}</span>
      <span class="tictactoe-sol__clubs">{used ? 'schon genannt' : clubs}</span>
    </li>
  );
}

/** Beispiel-Lösungen (Nachnamen) für die Auflösung direkt im Feld */
export function exampleNames(db: FootballDb, crits: Criterion[], used: Set<string>, n = 3): string[] {
  return cellSolutions(db, crits)
    .filter((p) => !used.has(p.id))
    .slice(0, n)
    .map((p) => shortName(p.name));
}

export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return name;
  // Partikel mitnehmen (van, de, da, dos …)
  const particles = new Set(['van', 'von', 'de', 'da', 'dos', 'der', 'den', 'di', 'del', 'la', 'le', 'ter', 'ten']);
  let i = parts.length - 1;
  while (i > 1 && particles.has(parts[i - 1].toLowerCase())) i--;
  return parts.slice(i).join(' ');
}

/* ---------- Kreidestrich ---------- */

let chalkSeq = 0;
/** Kreidestrich über ein Raster aus w×h Zellen (Koordinaten in Zellen). */
export function ChalkLine({ w, h, from, to, color = 'var(--kreide)' }: { w: number; h: number; from: [number, number]; to: [number, number]; color?: string }) {
  const id = useMemo(() => 'tictactoe-chalk' + ++chalkSeq, []);
  const [x1, y1] = [from[0] + 0.5, from[1] + 0.5];
  const [x2, y2] = [to[0] + 0.5, to[1] + 0.5];
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ext = 0.32;
  const ux = ((x2 - x1) / len) * ext;
  const uy = ((y2 - y1) / len) * ext;
  const total = len + 2 * ext;
  return (
    <svg class="tictactoe-chalkline" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <filter id={id} filterUnits="userSpaceOnUse" x={-1} y={-1} width={w + 2} height={h + 2}>
          <feTurbulence type="fractalNoise" baseFrequency="9" numOctaves="2" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="0.07" />
        </filter>
      </defs>
      <g filter={`url(#${id})`} style={{ ['--len' as string]: total }}>
        <line class="tictactoe-chalkline__glow" x1={x1 - ux} y1={y1 - uy} x2={x2 + ux} y2={y2 + uy} />
        <line class="tictactoe-chalkline__stroke" x1={x1 - ux} y1={y1 - uy} x2={x2 + ux} y2={y2 + uy} stroke={color} />
      </g>
    </svg>
  );
}

/* ---------- Icons ---------- */

export const IconUndo = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M9 14L4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 010 11H11" />
  </svg>
);
