// Fußball-Millionär – Metadaten. Besitzer: Spiele-Agent für "millionaer".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M24 5l15 13-15 25L9 18z"/><path d="M9 18h30M18 18l6 25 6-25M18 18l6-13 6 13"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'millionaer',
  title: "Fußball-Millionär",
  short: "15 Fragen, vier Antworten, drei Joker – bis zur Million.",
  category: 'quiz',
  sides: { min: 1, max: 8 },
  teams: 'optional',
  duration: '10–30 Min.',
  rules: ["Jede Frage hat vier Antworten, genau eine stimmt.", "Mit jeder richtigen Antwort steigst du eine Stufe.", "Drei Joker helfen, einmal pro Spiel."],
  usesDatabase: false,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
