// Tower – Metadaten. Besitzer: Spiele-Agent für "tower".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="14" y="34" width="20" height="8"/><rect x="16" y="25" width="16" height="8"/><rect x="18" y="16" width="12" height="8"/><rect x="20" y="7" width="8" height="8"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'tower',
  title: "Tower",
  short: "Stapelt Spieler nach einer Statistik – wer den Turm falsch baut, fällt.",
  category: 'party',
  sides: { min: 2, max: 6 },
  teams: 'optional',
  duration: '10–20 Min.',
  rules: ["Eine Statistik wird vorgegeben.", "Reihum wird ein Spieler an die passende Stelle im Turm gesetzt.", "Wer falsch einsortiert, verliert die Runde."],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
