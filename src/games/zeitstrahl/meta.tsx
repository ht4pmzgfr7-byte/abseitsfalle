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
  short: "Legt Fußballmomente in die richtige zeitliche Reihenfolge.",
  category: 'quiz',
  sides: { min: 1, max: 8 },
  teams: 'optional',
  duration: '10–20 Min.',
  rules: ["Jede Karte zeigt einen Fußballmoment ohne Jahr.", "Leg sie an die richtige Stelle deines Zeitstrahls.", "Wer zuerst zehn Karten richtig liegen hat, gewinnt."],
  usesDatabase: false,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
