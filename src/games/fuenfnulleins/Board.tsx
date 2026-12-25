// 501 – Dartscheibe, Wurf-Animation, Zahlen-Tween, Ziffernblock. Besitzer: Spiele-Agent "fuenfnulleins".
import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx } from '@/core/audio';

const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const R = { bull: 3.2, obull: 7.6, t1: 46.6, t2: 50.6, d1: 75.6, d2: 80, num: 90.5 };

function pt(r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [r * Math.cos(a), r * Math.sin(a)];
}
function wedge(r1: number, r2: number, a1: number, a2: number): string {
  const [x1, y1] = pt(r2, a1);
  const [x2, y2] = pt(r2, a2);
  const [x3, y3] = pt(r1, a2);
  const [x4, y4] = pt(r1, a1);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r2} ${r2} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}L${x3.toFixed(2)} ${y3.toFixed(2)}A${r1} ${r1} 0 0 0 ${x4.toFixed(2)} ${y4.toFixed(2)}Z`;
}

/** Dartscheibe im Kreidestil (Kreide/Nacht, Ringe in Rot/Rasengrün). */
export function Dartboard({ size = 120, hit }: { size?: number; hit?: { x: number; y: number; key: number } | null }) {
  return (
    <svg class="fuenfnulleins-board" width={size} height={size} viewBox="-100 -100 200 200" aria-hidden="true">
      <circle r="98" class="fuenfnulleins-board__rim" />
      {ORDER.map((n, i) => {
        const c = -90 + i * 18;
        const a1 = c - 9;
        const a2 = c + 9;
        const dark = i % 2 === 0;
        const [nx, ny] = pt(R.num, c);
        return (
          <g key={n}>
            <path d={wedge(R.obull, R.t1, a1, a2)} class={dark ? 'fuenfnulleins-board__d' : 'fuenfnulleins-board__l'} />
            <path d={wedge(R.t2, R.d1, a1, a2)} class={dark ? 'fuenfnulleins-board__d' : 'fuenfnulleins-board__l'} />
            <path d={wedge(R.t1, R.t2, a1, a2)} class={dark ? 'fuenfnulleins-board__r' : 'fuenfnulleins-board__g'} />
            <path d={wedge(R.d1, R.d2, a1, a2)} class={dark ? 'fuenfnulleins-board__r' : 'fuenfnulleins-board__g'} />
            <text x={nx} y={ny} class="fuenfnulleins-board__num" text-anchor="middle" dominant-baseline="central">
              {n}
            </text>
          </g>
        );
      })}
      <circle r={R.obull} class="fuenfnulleins-board__g" />
      <circle r={R.bull} class="fuenfnulleins-board__r" />
      <circle r={R.d2} class="fuenfnulleins-board__wire" />
      <circle r={R.t2} class="fuenfnulleins-board__wire" />
      {hit && (
        <g key={hit.key} class="fuenfnulleins-dart" style={{ ['--x' as string]: hit.x + 'px', ['--y' as string]: hit.y + 'px' }}>
          <g transform={`translate(${hit.x} ${hit.y})`}>
            <g class="fuenfnulleins-dart__body">
              <circle r="2.4" class="fuenfnulleins-dart__tip" />
              <path d="M0 0 L22 -22" class="fuenfnulleins-dart__shaft" />
              <path d="M18 -18 L34 -26 L30 -30 L26 -34 L18 -18 Z" class="fuenfnulleins-dart__flight" />
            </g>
          </g>
        </g>
      )}
    </svg>
  );
}

export type FxKind = 'ok' | 'drueber' | 'ueberworfen' | 'passt' | 'aus' | 'zeit' | 'finish';

export interface ThrowFxReq {
  key: number;
  kind: FxKind;
  value: number;
  name: string;
  color: string;
}

/** Vollbild-Wurf: Pfeil fliegt, Zahl knallt auf die Tafel. */
export function ThrowFx({ fx, onDone }: { fx: ThrowFxReq; onDone: () => void }) {
  const [hit] = useState(() => {
    const miss = fx.kind === 'drueber' || fx.kind === 'ueberworfen';
    const r = miss ? 88 : 10 + Math.random() * 60;
    const a = Math.random() * Math.PI * 2;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, key: fx.key };
  });
  useEffect(() => {
    sfx.card();
    const t1 = window.setTimeout(() => {
      if (fx.kind === 'ok' || fx.kind === 'finish') sfx.points();
      else if (fx.kind !== 'aus' && fx.kind !== 'passt') sfx.wrong();
      else sfx.tap();
    }, 380);
    const t2 = window.setTimeout(onDone, fx.kind === 'finish' ? 1250 : 1350);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [fx.key]);
  const bad = fx.kind !== 'ok' && fx.kind !== 'finish';
  const big =
    fx.kind === 'ok' || fx.kind === 'finish'
      ? `−${fx.value}`
      : fx.kind === 'drueber'
        ? 'Drüber!'
        : fx.kind === 'ueberworfen'
          ? 'Überworfen!'
          : fx.kind === 'zeit'
            ? 'Zeit!'
            : fx.kind === 'aus'
              ? 'Ausgesetzt'
              : 'Passt nicht';
  const small =
    fx.kind === 'drueber'
      ? `${fx.value} ist über 180 – zählt null`
      : fx.kind === 'ueberworfen'
        ? `${fx.value} ist zu viel – Rest bleibt`
        : fx.kind === 'passt'
          ? 'zählt null'
          : fx.kind === 'zeit'
            ? 'Wurf verfällt'
            : fx.kind === 'aus'
              ? 'zählt null'
              : fx.name;
  return (
    <div class={`fuenfnulleins-fx${bad ? ' is-bad' : ''}`} key={fx.key} style={{ ['--sc' as string]: fx.color }} aria-live="assertive">
      <div class="fuenfnulleins-fx__board">
        <Dartboard size={230} hit={fx.kind === 'aus' || fx.kind === 'passt' || fx.kind === 'zeit' ? null : hit} />
      </div>
      <p class="fuenfnulleins-fx__big">{big}</p>
      <p class="fuenfnulleins-fx__small">{small}</p>
    </div>
  );
}

/** Zahl, die vom alten zum neuen Wert zählt. */
export function TweenNumber({ value, ms = 650 }: { value: number; ms?: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      from.current = value;
      setShown(value);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(start + (value - start) * e));
      if (p < 1) raf = requestAnimationFrame(step);
      else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      from.current = value;
    };
  }, [value]);
  return <>{shown}</>;
}

/** Ziffernblock wie am Darts-Zähler. */
/** replace: Der Wert ist nur vorbelegt (z. B. aus der Datenbank) – die nächste Ziffer ersetzt ihn, statt anzuhängen. */
export function Keypad({ value, onChange, max = 4, replace = false }: { value: string; onChange: (v: string) => void; max?: number; replace?: boolean }) {
  const press = (k: string) => {
    sfx.tap();
    if (k === 'del') onChange(value.slice(0, -1));
    else if (k === 'clr') onChange('');
    else if (replace) onChange(k);
    else if (value.length < max) onChange(value === '0' ? k : value + k);
  };
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clr', '0', 'del'];
  return (
    <div class="fuenfnulleins-pad">
      {keys.map((k) => (
        <button
          type="button"
          class={`fuenfnulleins-pad__key${k === 'clr' || k === 'del' ? ' is-fn' : ''}`}
          aria-label={k === 'del' ? 'Löschen' : k === 'clr' ? 'Alles löschen' : k}
          onClick={() => press(k)}
        >
          {k === 'del' ? '⌫' : k === 'clr' ? 'C' : k}
        </button>
      ))}
    </div>
  );
}
