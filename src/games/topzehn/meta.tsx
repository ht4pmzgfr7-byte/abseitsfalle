// Top 10 – Metadaten. Besitzer: Spiele-Agent für "topzehn".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 8h6M8 16h6M8 24h6M8 32h6M8 40h6"/><path d="M19 8h21M19 16h17M19 24h13M19 32h9M19 40h5"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'topzehn',
  title: "Top 10",
  short: "Findet die zehn Einträge einer Bestenliste, bevor die Leben weg sind.",
  category: 'quiz',
  sides: { min: 1, max: 6 },
  teams: 'optional',
  duration: '10–20 Min.',
  rules: ["Eine Top-10-Liste wird vorgegeben, z. B. Rekordtorschützen.", "Jeder Treffer deckt einen Platz auf.", "Falsche Antworten kosten Leben."],
  usesDatabase: false,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
