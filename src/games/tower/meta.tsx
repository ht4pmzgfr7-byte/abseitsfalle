// Tower – Metadaten. Besitzer: Spiele-Agent für "tower".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M13 43V15h22v28" />
      <path d="M11 15V9h4v3h4V9h4v3h4V9h4v3h4V9h4v6" />
      <path d="M13 22h22M13 29h22M13 36h22" />
      <path d="M24 9V3l7 2-7 2" />
    </svg>
  );
}

export const meta: GameModule = {
  id: 'tower',
  title: 'Fußball-Tower',
  short: 'Errate die geheime Kategorie deines Gegners – jeder passende Spieler ist eine Etage deines Turms.',
  category: 'party',
  sides: { min: 2, max: 2 },
  teams: 'optional',
  duration: '20–40 Min.',
  rules: [
    'Jeder wählt geheim eine Kategorie, z. B. „Hat in Portugal gespielt“, und schenkt dem Gegner einen passenden Startspieler.',
    'Abwechselnd fragst du: „Darf ich X haben?“ Passt X, wächst dein Turm um eine Etage – 1 Punkt.',
    'Bei 4 Etagen darfst du die Kategorie raten. Nach einem Fehlversuch gibt es pro Zug erst eine Ja/Nein-Frage, dann einen Tipp.',
    'Wer die Kategorie knackt, holt einen Extrapunkt und beendet die Runde.',
    'Wer nach einer Runde das Punkteziel erreicht und vorne liegt, gewinnt.'
  ],
  settings: [
    {
      kind: 'choice',
      key: 'ziel',
      label: 'Punkteziel',
      options: [
        { value: '10', label: '10' },
        { value: '15', label: '15' },
        { value: '20', label: '20' }
      ],
      default: '15'
    },
    {
      kind: 'choice',
      key: 'katpunkte',
      label: 'Kategorie erraten',
      options: [
        { value: '1', label: '1 Punkt' },
        { value: '3', label: '3 Punkte' }
      ],
      default: '1'
    }
  ],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
