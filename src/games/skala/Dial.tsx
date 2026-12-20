// Skala – die Halbkreis-Scheibe mit Zeiger, Punktezone und Klappe. Besitzer: Spiele-Agent "skala".
import { useRef } from 'preact/hooks';
import { sfx } from '@/core/audio';

export const CX = 200;
export const CY = 204;
export const R = 172;
/** Breite eines Zonen-Segments in Grad (5 Segmente = 35° von 180°) */
export const SEG = 7;
const R0 = 30;

/** Punkte für den Zeiger v bei Zielmitte t: 4 | 3 | 2 | 0 */
export function zonePoints(t: number, v: number): number {
  const d = Math.abs(v - t);
  if (d <= SEG / 2) return 4;
  if (d <= SEG * 1.5) return 3;
  if (d <= SEG * 2.5) return 2;
  return 0;
}

/** Zufällige Zielmitte, sodass alle 5 Segmente auf der Skala liegen */
export function randomTarget(): number {
  const lo = SEG * 2.5;
  return Math.round((lo + Math.random() * (180 - 2 * lo)) * 2) / 2;
}

const f = (n: number) => n.toFixed(2);

function pt(v: number, r: number): [number, number] {
  const a = ((180 - v) * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
}

function sector(a: number, b: number, r0: number, r1: number): string {
  const [x0, y0] = pt(a, r1);
  const [x1, y1] = pt(b, r1);
  const [x2, y2] = pt(b, r0);
  const [x3, y3] = pt(a, r0);
  return `M${f(x3)} ${f(y3)}L${f(x0)} ${f(y0)}A${r1} ${r1} 0 0 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${r0} ${r0} 0 0 0 ${f(x3)} ${f(y3)}Z`;
}

const HALF = `M${CX - R} ${CY}A${R} ${R} 0 0 1 ${CX + R} ${CY}Z`;

function buzz(ms: number) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* iOS kennt kein vibrate */
  }
}

const TICKS = Array.from({ length: 61 }, (_, i) => i * 3);
const STRIPES = Array.from({ length: 10 }, (_, i) => i * 18);
const ZONE = [
  { from: -2.5, to: -1.5, pts: 2 },
  { from: -1.5, to: -0.5, pts: 3 },
  { from: -0.5, to: 0.5, pts: 4 },
  { from: 0.5, to: 1.5, pts: 3 },
  { from: 1.5, to: 2.5, pts: 2 }
];

let seq = 0;

export function Dial({
  value,
  onChange,
  target,
  open,
  peek,
  hit,
  needle = true,
  holdHint,
  onHold
}: {
  value: number;
  /** gesetzt → Zeiger per Finger drehbar */
  onChange?: (v: number) => void;
  /** Zielmitte; ohne target wird keine Zone gerendert */
  target?: number;
  /** Klappe offen */
  open: boolean;
  /** schnelles Öffnen (Spicken) statt großer Enthüllung */
  peek?: boolean;
  /** getroffene Punkte → Segment leuchtet */
  hit?: number | null;
  needle?: boolean;
  holdHint?: string;
  /** gedrückt halten zum Spicken */
  onHold?: (down: boolean) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const bucket = useRef(Math.floor(value / SEG));
  const ids = useRef(`skala${++seq}`).current;

  const toValue = (e: PointerEvent): number => {
    const svg = svgRef.current!;
    const rect = svg.getBoundingClientRect();
    const s = rect.width / 400;
    const x = (e.clientX - rect.left) / s - CX;
    const y = CY - (e.clientY - rect.top) / s;
    const ang = (Math.atan2(Math.max(y, 0), x) * 180) / Math.PI;
    const v = 180 - ang;
    return Math.round(Math.max(0, Math.min(180, v)) * 2) / 2;
  };

  const move = (v: number) => {
    const b = Math.floor(v / SEG);
    if (b !== bucket.current) {
      bucket.current = b;
      sfx.tick(false);
      buzz(4);
    }
    onChange?.(v);
  };

  const down = (e: PointerEvent) => {
    if (onHold) {
      e.preventDefault();
      onHold(true);
      return;
    }
    if (!onChange) return;
    e.preventDefault();
    dragging.current = true;
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    move(toValue(e));
  };
  const moveH = (e: PointerEvent) => {
    if (dragging.current) move(toValue(e));
  };
  const up = () => {
    if (onHold) onHold(false);
    dragging.current = false;
  };

  const interactive = !!onChange || !!onHold;
  const rot = value - 90;
  return (
    <svg
      ref={svgRef}
      class={`skala-dial${interactive ? ' is-interactive' : ''}${open ? ' is-open' : ''}${peek ? ' is-peek' : ''}`}
      viewBox="0 0 400 232"
      role={onChange ? 'slider' : 'img'}
      aria-label="Skala"
      aria-valuemin={0}
      aria-valuemax={180}
      aria-valuenow={Math.round(value)}
      tabIndex={onChange ? 0 : undefined}
      onKeyDown={(e) => {
        if (!onChange) return;
        if (e.key === 'ArrowLeft') move(Math.max(0, value - 1));
        if (e.key === 'ArrowRight') move(Math.min(180, value + 1));
      }}
      onPointerDown={down as never}
      onPointerMove={moveH as never}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={onHold ? up : undefined}
      onContextMenu={(e) => e.preventDefault()}
    >
      <defs>
        <clipPath id={`${ids}c`}>
          <rect x="0" y="0" width="400" height={CY} />
        </clipPath>
        <pattern id={`${ids}p`} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.1" fill="rgba(238,245,239,.13)" />
          <circle cx="12" cy="12" r="0.8" fill="rgba(238,245,239,.08)" />
        </pattern>
        <filter id={`${ids}k`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="1.8" />
        </filter>
        <radialGradient id={`${ids}g`} cx="50%" cy="100%" r="100%">
          <stop offset="0" stop-color="#1f5b4a" />
          <stop offset="1" stop-color="#0b2620" />
        </radialGradient>
      </defs>

      {/* Scheibe: Rasen mit Mähstreifen */}
      <path d={HALF} fill={`url(#${ids}g)`} />
      <g class="skala-dial__mow">
        {STRIPES.map((a, i) => (i % 2 ? <path d={sector(a, a + 18, 0.01, R)} /> : null))}
      </g>

      {/* Punktezone */}
      {target !== undefined && (
        <g class="skala-dial__zone">
          {ZONE.map((z) => {
            const a = target + z.from * SEG;
            const b = target + z.to * SEG;
            const [tx, ty] = pt((a + b) / 2, R - 19);
            return (
              <g class={`skala-dial__seg skala-dial__seg--${z.pts}${hit === z.pts && hit > 0 ? ' is-hit' : ''}`}>
                <path d={sector(a, b, R0, R - 2)} />
                <text x={f(tx)} y={f(ty)} dy="0.36em">
                  {z.pts}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* Klappe */}
      <g clip-path={`url(#${ids}c)`}>
        <g class="skala-dial__flap" style={{ transformOrigin: `${CX}px ${CY}px` }}>
          <path d={HALF} fill="#0a231d" />
          <path d={HALF} fill={`url(#${ids}p)`} />
          <path d={`M${CX - R + 14} ${CY}A${R - 14} ${R - 14} 0 0 1 ${CX + R - 14} ${CY}`} class="skala-dial__flapline" />
          <path d={`M${CX - 64} ${CY}A64 64 0 0 1 ${CX + 64} ${CY}`} class="skala-dial__flapline" />
          {holdHint && (
            <text x={CX} y={CY - 96} class="skala-dial__hold">
              {holdHint}
            </text>
          )}
        </g>
      </g>

      {/* Kreide-Rand mit Strichen */}
      <g filter={`url(#${ids}k)`} class="skala-dial__chalk">
        <path d={`M${CX - R} ${CY}A${R} ${R} 0 0 1 ${CX + R} ${CY}`} fill="none" stroke-width="3" />
        {TICKS.map((t) => {
          const major = t % 30 === 0;
          const mid = t % 15 === 0;
          const [x0, y0] = pt(t, R + 4);
          const [x1, y1] = pt(t, R + (major ? 18 : mid ? 13 : 9));
          return <line x1={f(x0)} y1={f(y0)} x2={f(x1)} y2={f(y1)} stroke-width={major ? 3 : mid ? 2.2 : 1.4} />;
        })}
        <line x1={CX - R - 20} y1={CY} x2={CX + R + 20} y2={CY} stroke-width="3" />
      </g>

      {/* Zeiger */}
      {needle && (
        <g class="skala-dial__needle" style={{ transform: `rotate(${rot}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
          <path
            d={`M${CX - 7} ${CY}L${CX - 2.6} ${CY - R + 24}L${CX} ${CY - R + 6}L${CX + 2.6} ${CY - R + 24}L${CX + 7} ${CY}Z`}
            class="skala-dial__shadow"
            transform="translate(3 3)"
          />
          <path
            d={`M${CX - 7} ${CY}L${CX - 2.6} ${CY - R + 24}L${CX} ${CY - R + 6}L${CX + 2.6} ${CY - R + 24}L${CX + 7} ${CY}Z`}
            class="skala-dial__arm"
          />
        </g>
      )}
      <g class="skala-dial__knob">
        <circle cx={CX} cy={CY} r="25" class="skala-dial__knob-ring" />
        <circle cx={CX} cy={CY} r="18" class="skala-dial__knob-face" />
        <path d={`M${CX - 11} ${CY - 6}A13 13 0 0 1 ${CX + 6} ${CY - 12}`} class="skala-dial__knob-shine" />
        <circle cx={CX} cy={CY} r="4.5" class="skala-dial__knob-cap" />
      </g>
    </svg>
  );
}
