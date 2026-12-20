// Stadt Land Fußball – Metadaten. Besitzer: Spiele-Agent für "stadtlandfussball".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M9 7h26l4 4v30H9z" />
      <path d="M14 15h6M14 23h10M14 31h7" />
      <path d="M27 31l3 3 6-7" />
      <path d="M30 13l3 9 3-9M31 19h4" />
    </svg>
  );
}

export const meta: GameModule = {
  id: 'stadtlandfussball',
  title: 'Stadt Land Fußball',
  short: 'Ein Buchstabe, sieben Fußball-Kategorien, 60 Sekunden – einzigartige Antworten bringen 20 Punkte.',
  category: 'wissen',
  sides: { min: 2, max: 8 },
  teams: 'optional',
  duration: '15–30 Min.',
  rules: [
    'Zu Beginn zieht ihr abwechselnd 7 Kategorien – sie gelten das ganze Spiel.',
    'Pro Buchstabe hat jeder 60 Sekunden. Das Handy geht reihum, die Antworten bleiben geheim.',
    'Bei Personen zählt der Nachname (Hummels → H). Dieselbe Antwort darf in mehreren Kategorien stehen.',
    'Nur du gültig: 20 Punkte. Gültig, aber andere auch: 10. Gleiche Antwort wie jemand anderes: 5.',
    'Nach 5 Buchstaben gewinnt die höchste Summe – bei knappem Stand gibt es einen Zusatzbuchstaben.'
  ],
  settings: [
    {
      kind: 'choice',
      key: 'cats',
      label: 'Kategorien',
      options: [
        { value: '5', label: '5', hint: 'schneller' },
        { value: '7', label: '7', hint: 'wie im Original' }
      ],
      default: '7'
    },
    { kind: 'number', key: 'letters', label: 'Buchstaben', min: 3, max: 10, default: 5 },
    {
      kind: 'choice',
      key: 'seconds',
      label: 'Zeit pro Spieler',
      options: [
        { value: '30', label: '30 s' },
        { value: '45', label: '45 s' },
        { value: '60', label: '60 s' },
        { value: '90', label: '90 s' }
      ],
      default: '60'
    },
    {
      kind: 'choice',
      key: 'mode',
      label: 'Buchstabe',
      options: [
        { value: 'stopp', label: 'Stopp rufen' },
        { value: 'zufall', label: 'Walze' }
      ],
      default: 'stopp'
    },
    { kind: 'toggle', key: 'hard', label: 'Q, X und Y erlauben', default: false }
  ],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
