// Wer weiß mehr? – Metadaten. Besitzer: Spiele-Agent für "werweissmehr".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 10h20v13H14l-6 5v-5H6z"/><path d="M42 20H22v13h12l6 5v-5h2z"/><path d="M12 16.5h8M28 26.5h8"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'werweissmehr',
  title: "Wer weiß mehr?",
  short: "Bietet, wie viele ihr zu einer Kategorie nennen könnt – und liefert dann.",
  category: 'wissen',
  sides: { min: 2, max: 6 },
  teams: 'optional',
  duration: '10–20 Min.',
  rules: ["Eine Kategorie wird aufgedeckt.", "Abwechselnd nennt ihr Antworten, bis jemandem nichts mehr einfällt.", "Wer zuletzt eine gültige Antwort hat, holt den Punkt."],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
