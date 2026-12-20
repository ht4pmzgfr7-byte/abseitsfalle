// Fußball-Golf – Metadaten. Besitzer: Spiele-Agent für "golf".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M18 40V8l14 6-14 6"/><path d="M6 40c6-3 30-3 36 0"/><circle cx="34" cy="36" r="2.6"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'golf',
  title: "Fußball-Golf",
  short: "Vom Start zum Ziel über Mitspieler – mit möglichst wenigen Schlägen.",
  category: 'wissen',
  sides: { min: 1, max: 6 },
  teams: 'optional',
  duration: '10–20 Min.',
  rules: ["Jedes Loch hat einen Startspieler und ein Ziel.", "Jeder Schlag ist ein Spieler, der mit dem vorigen zusammengespielt hat.", "Wenigste Schläge über alle Löcher gewinnen."],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
