// Tic Tac Toe – Metadaten. Besitzer: Spiele-Agent für "tictactoe".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M17 6v36M31 6v36M6 17h36M6 31h36"/><path d="M9 9l5 5M14 9l-5 5"/><circle cx="24" cy="24" r="3.2"/><path d="M34 34l5 5M39 34l-5 5"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'tictactoe',
  title: "Tic Tac Toe",
  short: "Nenne Spieler, die zu Zeile und Spalte passen – drei in einer Reihe gewinnt.",
  category: 'raster',
  sides: { min: 2, max: 2 },
  teams: 'optional',
  duration: '10–20 Min.',
  rules: ["Das Raster hat Vereine und Nationen als Zeilen und Spalten.", "Wer dran ist, wählt ein Feld und nennt einen Spieler, der zu beiden passt.", "Drei Felder in einer Reihe gewinnen."],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
