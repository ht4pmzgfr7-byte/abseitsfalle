// Fußball-Golf – Metadaten. Besitzer: Spiele-Agent für "golf".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M20 40V6l15 6-15 6" />
      <path d="M6 41c5-3.5 31-3.5 36 0" />
      <ellipse cx="20" cy="40" rx="5" ry="1.6" />
      <circle cx="35" cy="33" r="2.6" />
    </svg>
  );
}

export const meta: GameModule = {
  id: 'golf',
  title: 'Fußball-Golf',
  short: 'Jedes Loch ist eine Rangliste mit Zufalls-Zielplatz – nenn den Spieler, der dort steht.',
  category: 'wissen',
  sides: { min: 1, max: 6 },
  teams: 'optional',
  duration: '15–30 Min.',
  rules: [
    'Jedes Loch ist eine Rangliste, z. B. Bundesliga-Rekordspieler, und ein zufälliger Ziel-Platz.',
    'Reihum nennt jeder einen Spieler, den er auf diesem Platz vermutet. Wer vorlegt, wechselt jedes Loch.',
    'Schläge = Abstand zwischen echtem Platz und Ziel-Platz. Steht dein Name nicht auf der Liste, zählt der erste Platz danach.',
    'Ein Treffer ist ein Hole-in-One. Wenigste Schläge nach allen Löchern gewinnen.'
  ],
  settings: [
    {
      kind: 'choice',
      key: 'loecher',
      label: 'Löcher',
      options: [
        { value: '9', label: '9' },
        { value: '18', label: '18' }
      ],
      default: '18'
    },
    {
      kind: 'choice',
      key: 'modus',
      label: 'Tipps',
      options: [
        { value: 'offen', label: 'Offen', hint: 'Wer nach dir tippt, sieht deinen Namen – doppelt geht nicht' },
        { value: 'verdeckt', label: 'Verdeckt', hint: 'Jeder tippt geheim, doppelte Namen erlaubt' }
      ],
      default: 'offen'
    },
    {
      kind: 'choice',
      key: 'wertung',
      label: 'Wertung',
      options: [
        { value: 'schlaege', label: 'Schläge', hint: 'Summe aller Abstände' },
        { value: 'matchplay', label: 'Lochspiel', hint: 'Wer pro Loch am nächsten dran ist, holt einen Punkt' }
      ],
      default: 'schlaege'
    },
    {
      kind: 'choice',
      key: 'ass',
      label: 'Hole-in-One',
      options: [
        { value: 'minus25', label: '−25 für dich' },
        { value: 'plus100', label: '+100 für die anderen' },
        { value: 'keins', label: 'Kein Bonus' }
      ],
      default: 'minus25'
    }
  ],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
