// Skala – Metadaten. Besitzer: Spiele-Agent "skala".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 36a19 19 0 0138 0" />
      <path d="M21.5 17.6l4 -0.4M26.2 17.5l3.8 1.3" opacity=".55" />
      <path d="M24 36L31 20" />
      <circle cx="24" cy="36" r="3" />
      <path d="M5 36h5M38 36h5" />
      <path d="M9.5 24.5l2.6 1.6M14.6 18.6l1.8 2.4M35.9 26.1l2.6-1.6" />
    </svg>
  );
}

export const meta: GameModule = {
  id: 'skala',
  title: 'Skala',
  short: 'Eine Person kennt den Zielbereich und nennt einen Fußball-Begriff – die anderen stellen den Zeiger.',
  category: 'party',
  sides: { min: 2, max: 8 },
  teams: 'optional',
  duration: '15–25 Min.',
  rules: [
    'Jede Runde zieht ihr eine Skala, z. B. schlechtes bis gutes Trikot.',
    'Nur der Hinweisgeber sieht, wo die Punktezone liegt, und nennt genau einen Fußball-Begriff.',
    'Der Rater stellt den Zeiger: Mitte der Zone 4, daneben 3, außen 2 Punkte.',
    'Jeder gibt pro Skala einmal den Hinweis und rät einmal.',
    'Wer nach einem Durchgang das Ziel erreicht und allein vorne liegt, gewinnt.'
  ],
  settings: [
    {
      kind: 'choice',
      key: 'ziel',
      label: 'Ziel',
      options: [
        { value: 'auto', label: 'Automatisch', hint: '15 Punkte, ab 5 Seiten 20' },
        { value: '10', label: '10 Punkte' },
        { value: '15', label: '15 Punkte' },
        { value: '20', label: '20 Punkte' },
        { value: '25', label: '25 Punkte' }
      ],
      default: 'auto'
    }
  ],
  usesDatabase: false,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
