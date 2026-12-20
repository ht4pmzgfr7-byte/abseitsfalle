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
  title: 'Tic Tac Toe',
  short: 'Nenne Spieler, die zu Zeile und Spalte passen – drei Felder in einer Reihe gewinnen das Grid.',
  category: 'raster',
  sides: { min: 2, max: 2 },
  teams: 'optional',
  duration: '20–40 Min.',
  rules: [
    'Zeilen und Spalten sind Vereine, Nationen oder andere Kategorien.',
    'Wer dran ist, wählt ein freies Feld und nennt einen Spieler, der zu beiden passt.',
    'Richtig: Das Feld gehört dir. Falsch: Der Gegner ist dran. Jeder Spieler zählt nur einmal pro Grid.',
    'Drei Felder in einer Reihe gewinnen das Grid. Wer die meisten Grids holt, gewinnt.',
    'Grenzfall? Einspruch – der Schiri (also ihr) entscheidet.'
  ],
  settings: [
    { kind: 'choice', key: 'grids', label: 'Grids', options: [{ value: '1', label: '1' }, { value: '3', label: '3' }, { value: '5', label: '5' }, { value: '7', label: '7' }], default: '7' },
    {
      kind: 'choice',
      key: 'schwierigkeit',
      label: 'Schwierigkeit',
      options: [
        { value: 'leicht', label: 'Leicht', hint: 'Viele bekannte Lösungen pro Feld' },
        { value: 'mittel', label: 'Mittel' },
        { value: 'schwer', label: 'Schwer', hint: 'Wenige Lösungen, auch kleinere Vereine' }
      ],
      default: 'mittel'
    },
    {
      kind: 'choice',
      key: 'kategorien',
      label: 'Kategorien',
      options: [
        { value: 'klassisch', label: 'Vereine & Nationen' },
        { value: 'gemischt', label: 'Gemischt', hint: 'Auch Ligen, Positionen und Jahrgänge' }
      ],
      default: 'klassisch'
    },
    {
      kind: 'choice',
      key: 'zusatzregel',
      label: 'Zusatzregel',
      options: [
        { value: 'aus', label: 'Aus' },
        { value: 'mal', label: 'Ab und zu', hint: 'Jedes zweite Grid, z. B. „nur Niederländer“' },
        { value: 'immer', label: 'Immer' }
      ],
      default: 'aus'
    },
    {
      kind: 'choice',
      key: 'timer',
      label: 'Zeit pro Zug',
      options: [{ value: '0', label: 'Ohne' }, { value: '30', label: '30 s' }, { value: '60', label: '60 s' }, { value: '90', label: '90 s' }],
      default: '0'
    }
  ],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
