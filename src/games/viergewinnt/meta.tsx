// Vier gewinnt – Metadaten. Besitzer: Spiele-Agent für "viergewinnt".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="6" y="8" width="36" height="32" rx="3"/><circle cx="14" cy="32" r="3.4"/><circle cx="21" cy="25" r="3.4"/><circle cx="28" cy="18" r="3.4"/><circle cx="35" cy="11.5" r="3.4"/><path d="M10 44h28"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'viergewinnt',
  title: "Vier gewinnt",
  short: "Wirf deinen Stein in eine Vereinsspalte – er gilt nur, wenn dein Spieler zur Nation der Zeile passt.",
  category: 'raster',
  sides: { min: 2, max: 2 },
  teams: 'optional',
  duration: '15–25 Min.',
  rules: ["Spalten sind Vereine, Zeilen sind Nationen.", "Dein Stein fällt in die unterste freie Zeile der gewählten Spalte.", "Vier in einer Reihe gewinnen."],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
