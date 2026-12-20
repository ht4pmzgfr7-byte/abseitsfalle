// Zeitstrahl – Metadaten. Besitzer: Spiele-Agent für "zeitstrahl".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 24h40"/><circle cx="10" cy="24" r="3"/><circle cx="24" cy="24" r="3"/><circle cx="38" cy="24" r="3"/><path d="M10 18v-6M24 30v6M38 18v-6"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'zeitstrahl',
  title: "Zeitstrahl",
  short: "Ordne Fußballmomente in deinen Zeitstrahl ein – und klau, wenn der andere danebenliegt.",
  category: 'quiz',
  sides: { min: 1, max: 8 },
  teams: 'optional',
  duration: '15–30 Min.',
  rules: [
    "Jede Karte zeigt einen Fußballmoment – das Jahr ist verdeckt.",
    "Leg sie in die richtige Lücke deines Zeitstrahls und tippe ein Jahr. Exakt getroffen: +1 Token.",
    "Die anderen dürfen für 1 Token klauen, wenn sie eine andere Lücke für richtig halten.",
    "Für 2 Tokens überspringst du eine Karte. Wer zuerst das Ziel an Karten hat, gewinnt die Runde."
  ],
  settings: [
    { kind: 'choice', key: 'ziel', label: 'Karten bis zum Sieg', default: '10', options: [
      { value: '7', label: '7 (schnell)' },
      { value: '10', label: '10' }
    ] },
    { kind: 'number', key: 'runden', label: 'Runden', min: 1, max: 3, default: 2 },
    { kind: 'toggle', key: 'klauen', label: 'Klauen erlaubt', hint: 'Mitspieler können mit Tokens Karten klauen', default: true }
  ],
  usesDatabase: false,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
