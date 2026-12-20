// Fußball-ABC – Metadaten. Besitzer: Spiele-Agent für "abc".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="24" cy="24" r="17"/><path d="M24 4v4M24 40v4M4 24h4M40 24h4M10 10l3 3M35 35l3 3M38 10l-3 3M13 35l-3 3"/><path d="M18.5 30l5.5-14 5.5 14M20.5 25h7"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'abc',
  title: "Fußball-ABC",
  short: "Reihum Spieler zu Buchstaben nennen, während die Uhr runterläuft.",
  category: 'wissen',
  sides: { min: 2, max: 8 },
  teams: 'optional',
  duration: '5–15 Min.',
  rules: ["Wer dran ist, nennt einen Spieler zu einem freien Buchstaben.", "Jeder Buchstabe darf nur einmal genutzt werden.", "Wem die Zeit ausgeht, verliert die Runde."],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
