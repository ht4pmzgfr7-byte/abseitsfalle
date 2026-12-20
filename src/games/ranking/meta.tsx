// Ranking – Metadaten. Besitzer: Spiele-Agent für "ranking".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 40V28h12v12M18 40V18h12v22M30 40V32h12v8"/><path d="M24 8v5M22 9.5l2-1.5"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'ranking',
  title: "Ranking",
  short: "Rankt gemeinsam Trikots, Spieler und Momente – und tippt, wie die Runde rankt.",
  category: 'party',
  sides: { min: 2, max: 8 },
  teams: 'never',
  duration: '10–20 Min.',
  rules: ["Jede Runde gibt ein Thema mit mehreren Einträgen vor.", "Jeder rankt geheim.", "Punkte gibt es für Übereinstimmung mit dem Gruppenranking."],
  usesDatabase: false,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
