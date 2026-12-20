// Grundbausteine: Knöpfe, Trikot, Flagge, Wappen, Formular-Elemente. Besitzer: Lead.
import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { sfx } from '@/core/audio';
import { inkOn } from '@/core/roster';
import { hash } from '@/core/random';
import type { KitPattern, Side } from '@/core/types';
import 'flag-icons/css/flag-icons.min.css';

/* ---------- Button ---------- */

export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'ok';
  size?: 'sm' | 'md' | 'lg';
  block?: boolean;
  disabled?: boolean;
  icon?: ComponentChildren;
  onClick?: (e: MouseEvent) => void;
  type?: 'button' | 'submit';
  class?: string;
  /** Ton beim Tippen (Standard: tap) – false = still */
  sound?: boolean;
  children?: ComponentChildren;
  'aria-label'?: string;
}

export function Button({
  variant = 'primary',
  size = 'md',
  block,
  disabled,
  icon,
  onClick,
  type = 'button',
  class: cls = '',
  sound = true,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      class={`ui-btn ui-btn--${variant} ui-btn--${size}${block ? ' ui-btn--block' : ''} ${cls}`}
      disabled={disabled}
      onClick={(e) => {
        if (sound) sfx.tap();
        onClick?.(e as unknown as MouseEvent);
      }}
      {...rest}
    >
      {icon && <span class="ui-btn__icon">{icon}</span>}
      {children != null && <span class="ui-btn__label">{children}</span>}
    </button>
  );
}

export function IconButton({
  label,
  onClick,
  children,
  class: cls = ''
}: {
  label: string;
  onClick?: () => void;
  children: ComponentChildren;
  class?: string;
}) {
  return (
    <button
      type="button"
      class={`ui-iconbtn ${cls}`}
      aria-label={label}
      title={label}
      onClick={() => {
        sfx.tap();
        onClick?.();
      }}
    >
      {children}
    </button>
  );
}

/* ---------- Trikot ---------- */

const SHIRT =
  'M16.5 6 L10 8.2 L3 15 L8 21.5 L12 18.8 L12 43 L36 43 L36 18.8 L40 21.5 L45 15 L38 8.2 L31.5 6 C29.8 8.8 27.2 10.4 24 10.4 C20.8 10.4 18.2 8.8 16.5 6 Z';

let jerseySeq = 0;

export function Jersey({
  color,
  color2,
  kit = 'uni',
  size = 40,
  label
}: {
  color: string;
  color2: string;
  kit?: KitPattern;
  size?: number;
  /** z. B. Initiale oder Nummer auf der Brust */
  label?: string;
}) {
  const id = `jc${++jerseySeq}`;
  let pattern: JSX.Element | null = null;
  switch (kit) {
    case 'streifen':
      pattern = (
        <g fill={color2}>
          {[8, 18, 28, 38].map((x) => (
            <rect x={x} y="0" width="5" height="48" />
          ))}
        </g>
      );
      break;
    case 'ringel':
      pattern = (
        <g fill={color2}>
          {[14, 24, 34].map((y) => (
            <rect x="0" y={y} width="48" height="5" />
          ))}
        </g>
      );
      break;
    case 'schärpe':
      pattern = <path d="M6 4 L14 4 L44 40 L44 48 L36 48 Z" fill={color2} />;
      break;
    case 'halb':
      pattern = <rect x="24" y="0" width="24" height="48" fill={color2} />;
      break;
  }
  return (
    <svg class="ui-jersey" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d={SHIRT} />
        </clipPath>
      </defs>
      <g clip-path={`url(#${id})`}>
        <rect width="48" height="48" fill={color} />
        {pattern}
      </g>
      <path d={SHIRT} fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.2" />
      <path
        d="M16.5 6 C18.2 8.8 20.8 10.4 24 10.4 C27.2 10.4 29.8 8.8 31.5 6"
        fill="none"
        stroke={kit === 'uni' ? color2 : color}
        stroke-width="2.4"
      />
      {label && (
        <text
          x="24"
          y="33"
          text-anchor="middle"
          font-family="var(--font-display)"
          font-weight="800"
          font-size={label.length > 2 ? 11 : 15}
          fill={kit === 'uni' ? inkOn(color) : '#fff'}
          stroke={kit === 'uni' ? 'none' : 'rgba(0,0,0,.55)'}
          stroke-width={kit === 'uni' ? 0 : 2.2}
          paint-order="stroke"
        >
          {label}
        </text>
      )}
    </svg>
  );
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Seite (Spieler oder Team) als Trikot + Name */
export function SideBadge({
  side,
  size = 'md',
  active
}: {
  side: Side;
  size?: 'sm' | 'md' | 'lg';
  active?: boolean;
}) {
  const px = size === 'sm' ? 26 : size === 'lg' ? 56 : 36;
  return (
    <span class={`ui-sidebadge ui-sidebadge--${size}${active ? ' is-active' : ''}`}>
      <Jersey color={side.color} color2={side.color2} kit={side.kit} size={px} />
      <span class="ui-sidebadge__name">{side.name}</span>
    </span>
  );
}

/* ---------- Flagge ---------- */

export function Flag({ code, size = 22, square }: { code: string; size?: number; square?: boolean }) {
  return (
    <span
      class={`ui-flag fi fi-${code.toLowerCase()}${square ? ' fis' : ''}`}
      style={{ width: square ? size : Math.round(size * 1.333), height: size }}
      aria-hidden="true"
    />
  );
}

/* ---------- Wappen (eigenes, aus Vereinsfarben generiert) ---------- */

export function monogram(name: string, short?: string): string {
  if (short && short.length <= 4 && !/\s/.test(short)) return short.toUpperCase();
  const stop = new Set(['fc', 'sc', 'sv', 'vfb', 'vfl', 'tsv', 'tsg', 'bv', 'ac', 'as', 'cf', 'cd', 'rc', 'sl', 'de', 'la', 'il', '1.', 'ssc', 'us', 'ss', 'afc', 'club', 'real', 'fk', 'sk', 'ud', 'ca', 'og']);
  const words = name.split(/[\s-]+/).filter(Boolean);
  const core = words.filter((w) => !stop.has(w.toLowerCase()));
  const use = core.length ? core : words;
  if (use.length === 1) return use[0].slice(0, 3).toUpperCase();
  return use
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

const SHIELD = 'M6 4 H42 V21 C42 33.5 33.5 40.8 24 45 C14.5 40.8 6 33.5 6 21 Z';
let crestSeq = 0;

export function Crest({
  name,
  short,
  colors,
  id,
  size = 44
}: {
  name: string;
  short?: string;
  colors: [string, string];
  id?: string;
  size?: number;
}) {
  const [c1, c2] = colors;
  const style = hash(id ?? name) % 5;
  const cid = `cr${++crestSeq}`;
  const mono = monogram(name, short);
  let deco: JSX.Element;
  switch (style) {
    case 0:
      deco = <path d="M6 30 L42 10 L42 20 L6 40 Z" fill={c2} />;
      break;
    case 1:
      deco = (
        <g fill={c2}>
          <rect x="15" y="0" width="6" height="48" />
          <rect x="27" y="0" width="6" height="48" />
        </g>
      );
      break;
    case 2:
      deco = <path d="M6 26 L24 36 L42 26 L42 34 L24 44 L6 34 Z" fill={c2} />;
      break;
    case 3:
      deco = <rect x="24" y="0" width="24" height="48" fill={c2} />;
      break;
    default:
      deco = <rect x="0" y="4" width="48" height="9" fill={c2} />;
  }
  const textFill = inkOn(style === 3 ? c1 : c1);
  return (
    <svg class="ui-crest" width={size} height={size} viewBox="0 0 48 48" aria-label={name} role="img">
      <defs>
        <clipPath id={cid}>
          <path d={SHIELD} />
        </clipPath>
      </defs>
      <g clip-path={`url(#${cid})`}>
        <rect width="48" height="48" fill={c1} />
        {deco}
      </g>
      <path d={SHIELD} fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.6" />
      <path d={SHIELD} fill="none" stroke="rgba(0,0,0,.35)" stroke-width="0.8" transform="translate(0 .6)" />
      <text
        x="24"
        y={mono.length > 3 ? 26.5 : 27.5}
        text-anchor="middle"
        dominant-baseline="middle"
        font-family="var(--font-display)"
        font-weight="900"
        font-size={mono.length > 3 ? 11 : mono.length === 3 ? 13.5 : 16}
        fill={textFill}
        stroke={textFill === '#fff' ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.5)'}
        stroke-width="2"
        paint-order="stroke"
      >
        {mono}
      </text>
    </svg>
  );
}

/* ---------- Formular ---------- */

export function Segmented<T extends string>({
  value,
  options,
  onChange
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div class="ui-seg" role="radiogroup">
      {options.map((o) => (
        <button
          type="button"
          role="radio"
          aria-checked={o.value === value}
          class={`ui-seg__opt${o.value === value ? ' is-on' : ''}`}
          onClick={() => {
            sfx.tap();
            onChange(o.value);
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stepper({
  value,
  min,
  max,
  step = 1,
  unit,
  onChange
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  const set = (v: number) => {
    const n = Math.max(min, Math.min(max, Math.round(v / step) * step));
    if (n !== value) {
      sfx.tap();
      onChange(n);
    }
  };
  return (
    <div class="ui-stepper">
      <button type="button" aria-label="weniger" disabled={value <= min} onClick={() => set(value - step)}>
        −
      </button>
      <output>
        {value}
        {unit && <small> {unit}</small>}
      </output>
      <button type="button" aria-label="mehr" disabled={value >= max} onClick={() => set(value + step)}>
        +
      </button>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      class={`ui-toggle${checked ? ' is-on' : ''}`}
      onClick={() => {
        sfx.tap();
        onChange(!checked);
      }}
    >
      <span class="ui-toggle__knob" />
    </button>
  );
}

export function TextField({
  value,
  onInput,
  placeholder,
  autoFocus,
  maxLength,
  onEnter,
  inputRef
}: {
  value: string;
  onInput: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  maxLength?: number;
  onEnter?: () => void;
  inputRef?: (el: HTMLInputElement | null) => void;
}) {
  const own = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    // autoFocus wirkt in nachträglich eingeblendeten Overlays nicht zuverlässig
    if (autoFocus) setTimeout(() => own.current?.focus(), 60);
  }, []);
  return (
    <input
      ref={(el) => {
        own.current = el;
        inputRef?.(el);
      }}
      class="ui-field"
      value={value}
      placeholder={placeholder}
      autoFocus={autoFocus}
      maxLength={maxLength}
      autocomplete="off"
      autocorrect="off"
      autocapitalize="words"
      spellcheck={false}
      enterKeyHint="done"
      onInput={(e) => onInput((e.target as HTMLInputElement).value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onEnter?.();
      }}
    />
  );
}

/** Ein abgesetzter Kasten im Tafel-Look */
export function Panel({ children, class: cls = '', tone }: { children: ComponentChildren; class?: string; tone?: 'gelb' | 'rot' }) {
  return <div class={`ui-panel${tone ? ` ui-panel--${tone}` : ''} ${cls}`}>{children}</div>;
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div class="ui-spinner" role="status">
      <span class="ui-spinner__ball" />
      {label && <span>{label}</span>}
    </div>
  );
}
