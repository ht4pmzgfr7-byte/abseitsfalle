// Fußball-ABC – Metadaten. Besitzer: Spiele-Agent für "abc".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="24" cy="5.5" r="2.6" />
      <circle cx="37" cy="11" r="2.6" />
      <circle cx="42.5" cy="24" r="2.6" />
      <circle cx="37" cy="37" r="2.6" />
      <circle cx="24" cy="42.5" r="2.6" />
      <circle cx="11" cy="37" r="2.6" />
      <circle cx="5.5" cy="24" r="2.6" />
      <circle cx="11" cy="11" r="2.6" />
      <path d="M18.5 31l5.5-14 5.5 14M20.5 26h7" />
    </svg>
  );
}

export const meta: GameModule = {
  id: 'abc',
  title: 'Fußball-ABC',
  short: '26 Fragen von A bis Z gegen die Uhr – jede Antwort beginnt mit dem Buchstaben.',
  category: 'wissen',
  sides: { min: 2, max: 8 },
  teams: 'optional',
  duration: '10–25 Min.',
  rules: [
    'Du beantwortest 26 Fragen von A bis Z – die Antwort beginnt mit dem Buchstaben (bei Q, X, Y: enthält ihn).',
    'Der nächste Spieler ist Quizmaster: Er liest vor, sieht die Lösung und wertet.',
    'Richtig gibt einen Punkt, falsch schließt den Buchstaben. „Passe“ – er kommt im nächsten Umlauf wieder.',
    'Jede Runde hat 4:20 Minuten, jeder spielt zwei Runden. Die meisten Punkte gewinnen.'
  ],
  settings: [
    {
      kind: 'choice',
      key: 'time',
      label: 'Zeit pro Runde',
      options: [
        { value: '180', label: '3:00' },
        { value: '260', label: '4:20', hint: 'wie im Original' },
        { value: '360', label: '6:00' }
      ],
      default: '260'
    },
    { kind: 'number', key: 'rounds', label: 'Runden pro Spieler', min: 1, max: 3, default: 2 },
    {
      kind: 'choice',
      key: 'level',
      label: 'Fragen',
      options: [
        { value: 'leicht', label: 'Leichter' },
        { value: 'mix', label: 'Gemischt' },
        { value: 'schwer', label: 'Schwerer' }
      ],
      default: 'mix'
    },
    { kind: 'toggle', key: 'kulanz', label: 'Letzte Frage nach Ablauf', hint: 'Läuft die Uhr ab, darf die gestellte Frage noch beantwortet werden.', default: true }
  ],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
