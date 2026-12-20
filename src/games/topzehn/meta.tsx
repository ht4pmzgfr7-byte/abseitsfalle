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
  short: "Zehn Antworten gesucht – drei Fehler, und du bist raus.",
  category: 'quiz',
  sides: { min: 1, max: 6 },
  teams: 'optional',
  duration: '15–30 Min.',
  rules: [
    "Der Quizmaster hält das Handy, sieht die Lösungen und liest die Kategorie vor.",
    "Der Rater nennt laut Antworten – jeder Treffer ist ein Punkt, höchstens zehn.",
    "Drei falsche Antworten oder Zeit um: Der Zug ist vorbei, dann wird aufgedeckt.",
    "Reihum rät jeder; das Handy geht an den nächsten Quizmaster. Die meisten Punkte gewinnen."
  ],
  settings: [
    { kind: 'number', key: 'runden', label: 'Kategorien pro Seite', min: 1, max: 4, default: 3 },
    { kind: 'choice', key: 'zeit', label: 'Zeit pro Kategorie', default: '180', options: [
      { value: '90', label: '1:30' },
      { value: '120', label: '2 Min.' },
      { value: '180', label: '3 Min.' },
      { value: '0', label: 'Ohne' }
    ] },
    { kind: 'choice', key: 'modus', label: 'Wer hält das Handy?', default: 'quizmaster', options: [
      { value: 'quizmaster', label: 'Quizmaster', hint: 'Ein Mitspieler sieht die Liste und tippt Treffer an' },
      { value: 'solo', label: 'Rater tippt', hint: 'Der Rater tippt seine Antworten selbst ein' }
    ] },
    { kind: 'toggle', key: 'bonus', label: 'Bonuskategorie am Ende', hint: 'Extra schwer, außer Konkurrenz – alle raten mit', default: false }
  ],
  usesDatabase: false,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
