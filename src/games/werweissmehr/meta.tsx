// Wer weiß mehr? – Metadaten. Besitzer: Spiele-Agent für "werweissmehr".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 9h20v13H13l-6 5v-5H5z" />
      <path d="M43 19H23v13h12l6 5v-5h2z" />
      <path d="M11 15.5h8M29 25.5h8" />
      <circle cx="12" cy="40" r="1.6" />
      <circle cx="18" cy="40" r="1.6" />
      <circle cx="24" cy="40" r="1.6" />
    </svg>
  );
}

export const meta: GameModule = {
  id: 'werweissmehr',
  title: 'Wer weiß mehr?',
  short: 'Abwechselnd Antworten zu einer Kategorie nennen – wer passt, sich wiederholt oder danebenliegt, verliert.',
  category: 'wissen',
  sides: { min: 2, max: 6 },
  teams: 'optional',
  duration: '10–25 Min.',
  rules: [
    'Eine Kategorie wird aus dem Glas gezogen, etwa „Portugiesen in der Bundesliga“.',
    'Abwechselnd nennt ihr genau eine passende Antwort.',
    'Wer passt, etwas schon Genanntes wiederholt oder falschliegt, verliert die Kategorie.',
    'Wer zuerst 4 Kategorien gewinnt, gewinnt das Spiel.',
    'Mehr als zwei Seiten: Wer patzt, fliegt raus – der Letzte holt den Punkt.'
  ],
  settings: [
    { kind: 'number', key: 'target', label: 'Punkte zum Sieg', min: 2, max: 6, default: 4 },
    {
      kind: 'choice',
      key: 'timer',
      label: 'Zeit pro Antwort',
      options: [
        { value: '0', label: 'Ohne', hint: 'wie im Original' },
        { value: '20', label: '20 s' },
        { value: '30', label: '30 s' },
        { value: '45', label: '45 s' }
      ],
      default: '30'
    }
  ],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
