// Die Runde sagt – Metadaten. Besitzer: Spiele-Agent "communitysagt".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="5" y="8" width="17" height="8" rx="2" />
      <rect x="5" y="20" width="17" height="8" rx="2" />
      <rect x="5" y="32" width="17" height="8" rx="2" />
      <rect x="26" y="8" width="17" height="8" rx="2" />
      <rect x="26" y="20" width="17" height="8" rx="2" />
      <path d="M9 12h9M9 24h6M30 12h6" />
      <path d="M29 36l3 3 7-7" />
    </svg>
  );
}

export const meta: GameModule = {
  id: 'communitysagt',
  title: 'Die Runde sagt',
  short: 'Erst stimmt die Runde geheim ab, dann erratet ihr die häufigsten Antworten.',
  category: 'quiz',
  sides: { min: 2, max: 8 },
  teams: 'optional',
  duration: '20–35 Min.',
  rules: [
    'Das Handy geht reihum: Jeder beantwortet die Fragen geheim, bis zu drei Antworten pro Frage.',
    'Pro Board moderiert jemand, fasst gleiche Antworten zusammen und hält das Board geheim.',
    'Wer rät, nennt Antworten: Ein Treffer bringt so viele Punkte, wie Prozent der Runde das gesagt haben.',
    'Drei Fehlversuche, dann ist das Board zu. Zu selten genannte Antworten zählen auch als Fehler.',
    'Am Ende gewinnt, wer die meisten Punkte gesammelt hat.'
  ],
  settings: [
    { kind: 'number', key: 'fragen', label: 'Boards pro Seite', min: 1, max: 5, default: 2 },
    {
      kind: 'choice',
      key: 'antworten',
      label: 'Antworten pro Person',
      options: [
        { value: '3', label: 'bis zu 3', hint: 'empfohlen' },
        { value: '2', label: 'bis zu 2' },
        { value: '1', label: 'genau 1' }
      ],
      default: '3'
    }
  ],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
