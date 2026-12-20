// Überlagerungen: Bestätigen, Feedback-Flash, Handy-weitergeben, Konfetti, Anpfiff, Sheet.
// Besitzer: Lead. Die Host-Komponente <OverlayHost/> ist in der App gemountet.
import type { ComponentChildren } from 'preact';
import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx } from '@/core/audio';
import { inkOn } from '@/core/roster';
import type { Player, Side } from '@/core/types';
import { Button, Jersey } from './basics';
import { IconClose } from './icons';

/* ---------- Bestätigen ---------- */

interface ConfirmReq {
  title: string;
  message?: string;
  ok?: string;
  cancel?: string;
  danger?: boolean;
  resolve: (v: boolean) => void;
}
const confirmReq = signal<ConfirmReq | null>(null);

/** Ja/Nein-Dialog. */
export function confirm(o: Omit<ConfirmReq, 'resolve'>): Promise<boolean> {
  return new Promise((resolve) => {
    confirmReq.value = { ...o, resolve };
  });
}

function ConfirmView() {
  const r = confirmReq.value;
  if (!r) return null;
  const close = (v: boolean) => {
    confirmReq.value = null;
    r.resolve(v);
  };
  return (
    <div class="ui-scrim ui-scrim--dialog" onClick={() => close(false)}>
      <div class="ui-dialog" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2 class="ui-dialog__title">{r.title}</h2>
        {r.message && <p class="ui-dialog__msg">{r.message}</p>}
        <div class="ui-dialog__actions">
          <Button variant="secondary" onClick={() => close(false)}>
            {r.cancel ?? 'Abbrechen'}
          </Button>
          <Button variant={r.danger ? 'danger' : 'primary'} onClick={() => close(true)}>
            {r.ok ?? 'OK'}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Flash-Feedback ---------- */

export type FlashKind = 'richtig' | 'falsch' | 'tor' | 'zeit' | 'info';
interface FlashReq {
  kind: FlashKind;
  text?: string;
  key: number;
}
const flashReq = signal<FlashReq | null>(null);
let flashSeq = 0;
let flashTimer = 0;

/**
 * Großes Feedback mitten auf dem Bildschirm (~1 s), spielt passenden Ton.
 * richtig → gelber Haken, falsch → rote Karte, tor → "Tor!" mit Jubel, zeit → Abpfiff-Buzzer.
 */
export function flash(kind: FlashKind, text?: string, opts: { sound?: boolean } = {}): void {
  if (opts.sound !== false) {
    if (kind === 'richtig') sfx.correct();
    else if (kind === 'falsch') sfx.wrong();
    else if (kind === 'tor') sfx.goal();
    else if (kind === 'zeit') sfx.buzzer();
    else sfx.reveal();
  }
  flashReq.value = { kind, text, key: ++flashSeq };
  clearTimeout(flashTimer);
  flashTimer = window.setTimeout(() => (flashReq.value = null), kind === 'tor' ? 1500 : 1050);
}

function FlashView() {
  const f = flashReq.value;
  if (!f) return null;
  const label =
    f.text ??
    (f.kind === 'richtig' ? 'Richtig' : f.kind === 'falsch' ? 'Falsch' : f.kind === 'tor' ? 'Tor!' : f.kind === 'zeit' ? 'Zeit!' : '');
  return (
    <div class={`ui-flash ui-flash--${f.kind}`} key={f.key} aria-live="assertive">
      {f.kind === 'falsch' && <span class="ui-flash__card" aria-hidden="true" />}
      {f.kind === 'richtig' && (
        <svg class="ui-flash__tick" viewBox="0 0 64 64" aria-hidden="true">
          <path d="M14 34 L27 47 L51 19" />
        </svg>
      )}
      <span class="ui-flash__text">{label}</span>
    </div>
  );
}

/* ---------- Handy weitergeben ---------- */

/**
 * Vollbild "Gib das Handy an …". Rendern, wenn ein anderer Spieler dran ist
 * oder etwas geheim bleiben muss. onReady, wenn die richtige Person tippt.
 */
export function PassDevice({
  to,
  hint,
  buttonLabel,
  onReady
}: {
  to: Side | Player;
  /** z. B. "Nur du darfst hinschauen." */
  hint?: string;
  buttonLabel?: string;
  onReady: () => void;
}) {
  useEffect(() => {
    sfx.card();
  }, []);
  return (
    <div class="ui-pass" style={{ ['--pc' as string]: to.color, ['--pc-ink' as string]: inkOn(to.color) }}>
      <div class="ui-pass__stage">
        <p class="ui-pass__lead">Handy an</p>
        <div class="ui-pass__jersey">
          <Jersey color={to.color} color2={to.color2} kit={to.kit} size={150} />
        </div>
        <h2 class="ui-pass__name">{to.name}</h2>
        {hint && <p class="ui-pass__hint">{hint}</p>}
      </div>
      <div class="ui-pass__foot">
        <Button size="lg" block onClick={onReady}>
          {buttonLabel ?? `Ich bin ${to.name}`}
        </Button>
      </div>
    </div>
  );
}

/* ---------- Bottom-Sheet ---------- */

export function Sheet({
  open,
  title,
  onClose,
  children,
  tall
}: {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: ComponentChildren;
  tall?: boolean;
}) {
  if (!open) return null;
  return (
    <div class="ui-scrim" onClick={onClose}>
      <div class={`ui-sheet${tall ? ' ui-sheet--tall' : ''}`} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div class="ui-sheet__head">
          {title && <h2 class="ui-sheet__title">{title}</h2>}
          <button type="button" class="ui-iconbtn" aria-label="Schließen" onClick={onClose}>
            <IconClose />
          </button>
        </div>
        <div class="ui-sheet__body">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Konfetti ---------- */

const confettiReq = signal<{ key: number; colors: string[] } | null>(null);
let confettiSeq = 0;

/** Konfetti-Regen über den ganzen Bildschirm (~3 s). */
export function burstConfetti(colors: string[] = []): void {
  confettiReq.value = { key: ++confettiSeq, colors };
}

function ConfettiView() {
  const req = confettiReq.value;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!req || !ref.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = ref.current;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = (cv.width = window.innerWidth * dpr);
    const H = (cv.height = window.innerHeight * dpr);
    const g = cv.getContext('2d')!;
    const palette = [...req.colors, '#ffd23f', '#ff4d3d', '#eef5ef', '#ffd23f'];
    const parts = Array.from({ length: 170 }, (_, i) => {
      const fromLeft = i % 2 === 0;
      return {
        x: fromLeft ? -10 * dpr : W + 10 * dpr,
        y: H * (0.55 + Math.random() * 0.3),
        vx: (fromLeft ? 1 : -1) * (6 + Math.random() * 11) * dpr,
        vy: -(14 + Math.random() * 14) * dpr,
        w: (6 + Math.random() * 7) * dpr,
        h: (9 + Math.random() * 9) * dpr,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.35,
        c: palette[Math.floor(Math.random() * palette.length)],
        flip: Math.random() * Math.PI
      };
    });
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const t = (now - t0) / 1000;
      g.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.vy += 0.55 * dpr;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        p.flip += 0.18;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.scale(1, Math.cos(p.flip));
        g.fillStyle = p.c;
        g.globalAlpha = Math.max(0, Math.min(1, 3.6 - t));
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        g.restore();
      }
      if (t < 3.8) raf = requestAnimationFrame(loop);
      else g.clearRect(0, 0, W, H);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [req?.key]);
  if (!req) return null;
  return <canvas ref={ref} class="ui-confetti" aria-hidden="true" />;
}

/* ---------- Anpfiff-Countdown ---------- */

/** 3 – 2 – 1 – Pfiff. Danach onDone. */
export function Countdown({ onDone, from = 3, label }: { onDone: () => void; from?: number; label?: string }) {
  const [n, setN] = useState(from);
  useEffect(() => {
    if (n === 0) {
      sfx.whistle();
      const t = setTimeout(onDone, 650);
      return () => clearTimeout(t);
    }
    sfx.tick(true);
    const t = setTimeout(() => setN(n - 1), 720);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <div class="ui-countdown" aria-live="assertive">
      {label && <p class="ui-countdown__label">{label}</p>}
      <span class="ui-countdown__num" key={n}>
        {n === 0 ? 'Los!' : n}
      </span>
    </div>
  );
}

/* ---------- Walzen-Auswahl (Buchstabe, Kategorie …) ---------- */

/**
 * Dreht durch items und bleibt bei finalIndex stehen.
 * runKey ändern → neue Drehung. onDone nach dem Stopp.
 */
export function SlotReel({
  items,
  finalIndex,
  runKey,
  onDone,
  big
}: {
  items: string[];
  finalIndex: number;
  runKey: number | string;
  onDone?: () => void;
  big?: boolean;
}) {
  const [shown, setShown] = useState(items[finalIndex] ?? '');
  const [spinning, setSpinning] = useState(false);
  useEffect(() => {
    if (!items.length) return;
    let i = Math.floor(Math.random() * items.length);
    let delay = 45;
    let alive = true;
    setSpinning(true);
    const steps = 18 + Math.floor(Math.random() * 6);
    let count = 0;
    const step = () => {
      if (!alive) return;
      count++;
      if (count >= steps) {
        setShown(items[finalIndex]);
        setSpinning(false);
        sfx.select();
        onDone?.();
        return;
      }
      i = (i + 1) % items.length;
      setShown(items[i]);
      sfx.tick(false);
      delay *= 1.13;
      setTimeout(step, delay);
    };
    setTimeout(step, delay);
    return () => {
      alive = false;
    };
  }, [runKey]);
  return (
    <div class={`ui-reel${big ? ' ui-reel--big' : ''}${spinning ? ' is-spinning' : ''}`} aria-live="polite">
      <span key={shown}>{shown}</span>
    </div>
  );
}

/* ---------- Host ---------- */

export function OverlayHost() {
  return (
    <>
      <FlashView />
      <ConfettiView />
      <ConfirmView />
    </>
  );
}
