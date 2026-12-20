// Spielrahmen, Anzeigetafel, Uhr. Besitzer: Lead.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx, soundOn, toggleSound } from '@/core/audio';
import type { Side } from '@/core/types';
import { IconClose, IconMute, IconSound } from './icons';
import { IconButton, Jersey } from './basics';

/**
 * Vollbild-Rahmen für ein Spiel.
 * - Kopfzeile: Schließen (ruft onExit, Shell fragt nach), Titel, Ton, optional rechts
 * - top: z. B. <Scoreboard/>
 * - children: Spielfläche (scrollt bei Bedarf)
 * - footer: Daumenzone unten (Knöpfe), safe-area-bewusst
 */
export function GameFrame({
  title,
  onExit,
  right,
  top,
  footer,
  children,
  class: cls = ''
}: {
  title: string;
  onExit: () => void;
  right?: ComponentChildren;
  top?: ComponentChildren;
  footer?: ComponentChildren;
  children: ComponentChildren;
  class?: string;
}) {
  return (
    <div class={`ui-frame ${cls}`}>
      <header class="ui-frame__bar">
        <IconButton label="Spiel verlassen" onClick={onExit}>
          <IconClose />
        </IconButton>
        <h1 class="ui-frame__title">{title}</h1>
        <div class="ui-frame__right">
          {right}
          <IconButton label={soundOn.value ? 'Ton aus' : 'Ton an'} onClick={toggleSound}>
            {soundOn.value ? <IconSound /> : <IconMute />}
          </IconButton>
        </div>
      </header>
      {top && <div class="ui-frame__top">{top}</div>}
      <main class="ui-frame__body">{children}</main>
      {footer && <footer class="ui-frame__foot">{footer}</footer>}
    </div>
  );
}

/**
 * Anzeigetafel mit allen Seiten. scores: sideId → Zahl/Text.
 * active: Seite am Zug (gelb markiert).
 */
export function Scoreboard({
  sides,
  scores,
  active,
  compact
}: {
  sides: Side[];
  scores?: Record<string, number | string>;
  active?: string | null;
  compact?: boolean;
}) {
  const duel = sides.length === 2 && !compact;
  if (duel) {
    const [a, b] = sides;
    return (
      <div class="ui-score ui-score--duel">
        <ScoreSide side={a} score={scores?.[a.id]} active={active === a.id} />
        <span class="ui-score__sep" aria-hidden="true">:</span>
        <ScoreSide side={b} score={scores?.[b.id]} active={active === b.id} right />
      </div>
    );
  }
  return (
    <div class="ui-score ui-score--list">
      {sides.map((s) => (
        <div class={`ui-score__cell${active === s.id ? ' is-active' : ''}`} key={s.id}>
          <Jersey color={s.color} color2={s.color2} kit={s.kit} size={24} />
          <span class="ui-score__name">{s.name}</span>
          {scores && <span class="ui-score__num">{scores[s.id] ?? 0}</span>}
        </div>
      ))}
    </div>
  );
}

function ScoreSide({ side, score, active, right }: { side: Side; score?: number | string; active: boolean; right?: boolean }) {
  return (
    <div class={`ui-score__side${right ? ' is-right' : ''}${active ? ' is-active' : ''}`}>
      <Jersey color={side.color} color2={side.color2} kit={side.kit} size={30} />
      <span class="ui-score__name">{side.name}</span>
      {score !== undefined && <span class="ui-score__num">{score}</span>}
    </div>
  );
}

/**
 * Countdown-Hook. Läuft, solange running=true. Liefert Restsekunden (gebrochen).
 * resetKey ändern → startet neu mit seconds.
 * Tickt in den letzten 5 s hörbar, ruft onEnd genau einmal.
 */
export function useCountdown(
  seconds: number,
  running: boolean,
  onEnd?: () => void,
  resetKey: unknown = 0
): number {
  const [left, setLeft] = useState(seconds);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const leftRef = useRef(seconds);
  const lastTick = useRef<number>(Math.ceil(seconds));

  useEffect(() => {
    leftRef.current = seconds;
    lastTick.current = Math.ceil(seconds);
    setLeft(seconds);
  }, [resetKey, seconds]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let prev = performance.now();
    let done = false;
    const loop = (now: number) => {
      const dt = (now - prev) / 1000;
      prev = now;
      leftRef.current = Math.max(0, leftRef.current - dt);
      const whole = Math.ceil(leftRef.current);
      if (whole !== lastTick.current) {
        lastTick.current = whole;
        if (whole <= 5 && whole > 0) sfx.tick(whole <= 3);
      }
      setLeft(leftRef.current);
      if (leftRef.current <= 0 && !done) {
        done = true;
        endRef.current?.();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, resetKey]);

  return left;
}

/** Ring-Uhr. left/total in Sekunden. */
export function TimerRing({ left, total, size = 64 }: { left: number; total: number; size?: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const p = total > 0 ? left / total : 0;
  const urgent = left <= 5;
  return (
    <div class={`ui-timer${urgent ? ' is-urgent' : ''}`} style={{ width: size, height: size }} role="timer" aria-label={`${Math.ceil(left)} Sekunden`}>
      <svg viewBox="0 0 64 64" width={size} height={size}>
        <circle cx="32" cy="32" r={r} class="ui-timer__track" />
        <circle
          cx="32"
          cy="32"
          r={r}
          class="ui-timer__arc"
          stroke-dasharray={c}
          stroke-dashoffset={c * (1 - p)}
          transform="rotate(-90 32 32)"
        />
      </svg>
      <span class="ui-timer__num">{Math.ceil(left)}</span>
    </div>
  );
}

/** Balken-Uhr über volle Breite */
export function TimerBar({ left, total }: { left: number; total: number }) {
  const p = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  return (
    <div class={`ui-timerbar${left <= 5 ? ' is-urgent' : ''}`} role="timer" aria-label={`${Math.ceil(left)} Sekunden`}>
      <span style={{ transform: `scaleX(${p})` }} />
      <b>{Math.ceil(left)}</b>
    </div>
  );
}
