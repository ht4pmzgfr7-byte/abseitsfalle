// Studio-Sounds für den Fußball-Millionär (WebAudio, synthetisch). Besitzer: Spiele-Agent "millionaer".
// Ergänzt sfx aus '@/core/audio' um Quizshow-Klänge: Fragen-Sting, Spannungs-Puls, Einloggen, Leiter-Aufstieg.
import { soundOn } from '@/core/audio';

let ctx: AudioContext | null = null;
let out: GainNode | null = null;

function ac(): AudioContext | null {
  if (!soundOn.value) return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    out = ctx.createGain();
    out.gain.value = 0.5;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    out.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(type: OscillatorType, freq: number, start: number, dur: number, vol: number, to?: number, attack = 0.01, cutoff = 0) {
  const c = ac();
  if (!c || !out) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node: AudioNode = o;
  if (cutoff) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    o.connect(f);
    node = f;
  }
  node.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

let pulseTimer = 0;

export const tv = {
  /** Frage erscheint: tiefer Schlag + gespannter Akkord */
  sting(level = 1) {
    const base = 110 * Math.pow(2, Math.min(level, 15) / 24);
    tone('sine', 70, 0, 0.9, 0.5, 38, 0.005);
    tone('sawtooth', base, 0.02, 1.4, 0.06, undefined, 0.08, 900);
    tone('sawtooth', base * 1.5, 0.02, 1.4, 0.05, undefined, 0.08, 900);
    tone('sawtooth', base * 2.38, 0.02, 1.4, 0.035, undefined, 0.08, 1400);
    tone('triangle', base * 4, 0.05, 0.6, 0.05, undefined, 0.01);
  },
  /** Spannungs-Puls (Herzschlag) solange die Frage offen ist */
  startPulse(level = 1) {
    tv.stopPulse();
    const every = Math.max(620, 1150 - level * 32);
    const beat = () => {
      tone('sine', 62, 0, 0.22, 0.32, 44, 0.004);
      tone('sine', 58, 0.2, 0.2, 0.22, 42, 0.004);
    };
    beat();
    pulseTimer = window.setInterval(beat, every);
  },
  stopPulse() {
    if (pulseTimer) window.clearInterval(pulseTimer);
    pulseTimer = 0;
  },
  /** Antwort eingeloggt: metallischer Klick + tiefer Ton */
  lock() {
    tv.stopPulse();
    tone('square', 1480, 0, 0.09, 0.08, 1100, 0.002, 5000);
    tone('triangle', 196, 0, 1.1, 0.16, undefined, 0.01);
    tone('triangle', 293.7, 0.03, 1.1, 0.1, undefined, 0.01);
  },
  /** Leiter: aufsteigende Stufen-Blips */
  climb(to: number) {
    const n = Math.min(4, Math.max(1, to));
    for (let i = 0; i < n; i++) {
      const f = 520 * Math.pow(2, (to - n + i) / 12);
      tone('triangle', f, i * 0.09, 0.16, 0.12);
    }
    tone('sine', 1046 * Math.pow(2, to / 24), n * 0.09, 0.45, 0.1);
  },
  /** Joker: Wusch */
  joker() {
    tone('sawtooth', 300, 0, 0.35, 0.06, 1200, 0.02, 2400);
    tone('triangle', 880, 0.12, 0.3, 0.09);
    tone('triangle', 1318, 0.2, 0.35, 0.08);
  },
  /** Gewinn-Akkord für richtige Antworten, steigt mit der Stufe */
  win(level = 1) {
    const r = 392 * Math.pow(2, Math.min(level, 15) / 24);
    [1, 1.26, 1.5, 2].forEach((m, i) => tone('triangle', r * m, i * 0.07, 0.5, 0.11));
    tone('sawtooth', r / 2, 0, 0.8, 0.05, undefined, 0.03, 1200);
  },
  /** Verloren: fallender Ton */
  lose() {
    tone('sawtooth', 220, 0, 1.1, 0.09, 82, 0.02, 1100);
    tone('sine', 110, 0.05, 1.2, 0.18, 55, 0.02);
  }
};
