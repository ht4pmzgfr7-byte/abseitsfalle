// Synthetische Soundeffekte (WebAudio, keine Dateien). Besitzer: Lead.
// Nutzung: import { sfx } from '@/core/audio'; sfx.correct();
import { signal } from '@preact/signals';
import { load, save } from './storage';

export const soundOn = signal<boolean>(load('sound', true));
export function toggleSound(): void {
  soundOn.value = !soundOn.value;
  save('sound', soundOn.value);
  if (soundOn.value) sfx.tap();
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

function ac(): AudioContext | null {
  if (!soundOn.value) return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = 0.7;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Muss einmal nach erster Berührung laufen (iOS) */
export function unlockAudio(): void {
  const c = ac();
  if (!c) return;
  const b = c.createBuffer(1, 1, 22050);
  const s = c.createBufferSource();
  s.buffer = b;
  s.connect(c.destination);
  s.start(0);
}

function noise(c: AudioContext): AudioBuffer {
  if (noiseBuf) return noiseBuf;
  const len = c.sampleRate * 2;
  noiseBuf = c.createBuffer(1, len, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

interface ToneOpts {
  type?: OscillatorType;
  freq: number;
  to?: number;
  start?: number;
  dur: number;
  vol?: number;
  attack?: number;
  filter?: number;
}

function tone(o: ToneOpts): void {
  const c = ac();
  if (!c || !master) return;
  const t0 = c.currentTime + (o.start ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.freq, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + o.dur);
  const v = o.vol ?? 0.3;
  const a = o.attack ?? 0.005;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  let node: AudioNode = osc;
  if (o.filter) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.filter;
    osc.connect(f);
    node = f;
  }
  node.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + o.dur + 0.05);
}

interface NoiseOpts {
  start?: number;
  dur: number;
  vol?: number;
  type?: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
  attack?: number;
}

function burst(o: NoiseOpts): void {
  const c = ac();
  if (!c || !master) return;
  const t0 = c.currentTime + (o.start ?? 0);
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const f = c.createBiquadFilter();
  f.type = o.type ?? 'bandpass';
  f.frequency.setValueAtTime(o.freq, t0);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + o.dur);
  f.Q.value = o.q ?? 1;
  const g = c.createGain();
  const v = o.vol ?? 0.3;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack ?? 0.004));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0, Math.random());
  src.stop(t0 + o.dur + 0.05);
}

/** Schiedsrichterpfiff mit Triller (Erbse in der Pfeife) */
function whistleAt(start: number, dur: number, vol = 0.22): void {
  const c = ac();
  if (!c || !master) return;
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 2950;
  const lfo = c.createOscillator();
  lfo.frequency.value = 34;
  const lfoGain = c.createGain();
  lfoGain.gain.value = 140;
  lfo.connect(lfoGain).connect(osc.frequency);
  const am = c.createGain();
  const amLfo = c.createOscillator();
  amLfo.frequency.value = 34;
  const amDepth = c.createGain();
  amDepth.gain.value = 0.35;
  amLfo.connect(amDepth).connect(am.gain);
  am.gain.value = 0.65;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.setValueAtTime(vol, t0 + dur - 0.06);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(am).connect(g).connect(master);
  [osc, lfo, amLfo].forEach((o) => {
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  });
  burst({ start, dur, vol: vol * 0.25, freq: 3200, q: 2 });
}

export const sfx = {
  /** leiser Klick für Knöpfe */
  tap() {
    tone({ freq: 1150, to: 700, dur: 0.05, vol: 0.12, type: 'triangle' });
  },
  /** Auswahl / Feld markieren */
  select() {
    tone({ freq: 660, dur: 0.07, vol: 0.16, type: 'triangle' });
    tone({ freq: 990, dur: 0.09, vol: 0.14, type: 'triangle', start: 0.05 });
  },
  /** richtige Antwort */
  correct() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone({ freq: f, dur: 0.22, vol: 0.18, type: 'triangle', start: i * 0.065 })
    );
    burst({ start: 0.2, dur: 0.35, vol: 0.05, type: 'highpass', freq: 6000 });
  },
  /** falsche Antwort */
  wrong() {
    tone({ freq: 150, to: 108, dur: 0.38, vol: 0.22, type: 'square', filter: 900 });
    tone({ freq: 156, to: 112, dur: 0.38, vol: 0.14, type: 'sawtooth', filter: 700 });
  },
  /** Anpfiff: ein langer Pfiff */
  whistle() {
    whistleAt(0, 0.55);
  },
  /** Abpfiff: drei Pfiffe */
  finalWhistle() {
    whistleAt(0, 0.32);
    whistleAt(0.42, 0.32);
    whistleAt(0.84, 0.75);
  },
  /** kurzer Pfiff (Foul, Abseits) */
  shortWhistle() {
    whistleAt(0, 0.18);
  },
  /** Uhr-Tick */
  tick(urgent = false) {
    burst({ dur: 0.035, vol: urgent ? 0.35 : 0.2, freq: urgent ? 2600 : 1800, q: 6 });
  },
  /** Zeit abgelaufen */
  buzzer() {
    tone({ freq: 92, dur: 0.75, vol: 0.28, type: 'sawtooth', filter: 1200 });
    tone({ freq: 138, dur: 0.75, vol: 0.18, type: 'square', filter: 900 });
  },
  /** Aufdecken (Whoosh) */
  reveal() {
    burst({ dur: 0.45, vol: 0.22, freq: 400, to: 4200, q: 1.4, attack: 0.15 });
  },
  /** Karte/Papier */
  card() {
    burst({ dur: 0.12, vol: 0.18, type: 'highpass', freq: 2500, attack: 0.01 });
  },
  /** Punkte */
  points() {
    tone({ freq: 1320, dur: 0.07, vol: 0.12, type: 'square', filter: 4000 });
    tone({ freq: 1760, dur: 0.12, vol: 0.12, type: 'square', filter: 4000, start: 0.07 });
  },
  /** Trommelwirbel (Dauer in s) */
  drumroll(dur = 1.4) {
    const n = Math.floor(dur / 0.045);
    for (let i = 0; i < n; i++) {
      const p = i / n;
      burst({ start: i * 0.045, dur: 0.06, vol: 0.1 + p * 0.18, freq: 1400, q: 0.7 });
    }
  },
  /** Jubel der Kurve */
  cheer() {
    burst({ dur: 2.4, vol: 0.32, freq: 900, q: 0.6, attack: 0.35 });
    burst({ dur: 2.0, vol: 0.18, freq: 2200, q: 0.9, attack: 0.25, start: 0.1 });
    for (let i = 0; i < 6; i++) {
      const f = 420 + Math.random() * 380;
      tone({ freq: f, to: f * 1.25, dur: 0.5, vol: 0.025, type: 'sawtooth', filter: 1600, start: 0.2 + Math.random() * 1.2, attack: 0.12 });
    }
  },
  /** Siegerfanfare */
  fanfare() {
    const seq: [number, number, number][] = [
      [523.25, 0, 0.16],
      [659.25, 0.16, 0.16],
      [783.99, 0.32, 0.16],
      [1046.5, 0.48, 0.6]
    ];
    seq.forEach(([f, s, d]) => {
      tone({ freq: f, dur: d, vol: 0.16, type: 'sawtooth', filter: 2400, start: s, attack: 0.02 });
      tone({ freq: f / 2, dur: d, vol: 0.1, type: 'square', filter: 1200, start: s, attack: 0.02 });
    });
  },
  /** Tor! Horn + Jubel */
  goal() {
    tone({ freq: 233, dur: 0.9, vol: 0.2, type: 'sawtooth', filter: 1500, attack: 0.04 });
    tone({ freq: 349, dur: 0.9, vol: 0.14, type: 'sawtooth', filter: 1500, attack: 0.04 });
    sfx.cheer();
  }
};

// iOS: Audio beim ersten Antippen freischalten
if (typeof window !== 'undefined') {
  const once = () => {
    unlockAudio();
    window.removeEventListener('pointerdown', once);
  };
  window.addEventListener('pointerdown', once);
}
