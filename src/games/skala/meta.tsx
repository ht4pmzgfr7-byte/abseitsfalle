// Skala – Metadaten. Besitzer: Spiele-Agent für "skala".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 34a18 18 0 0136 0"/><path d="M24 34L33 18"/><circle cx="24" cy="34" r="2.6"/><path d="M6 38h36"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'skala',
  title: "Skala",
  short: "Eine Person kennt den Zielpunkt und gibt einen Fußball-Hinweis – die anderen stellen den Zeiger.",
  category: 'party',
  sides: { min: 2, max: 6 },
  teams: 'optional',
  duration: '15–25 Min.',
  rules: ["Die Skala hat zwei Enden, z. B. schlechtes bis gutes Trikot.", "Nur der Hinweisgeber sieht, wo das Ziel liegt.", "Je näher der Zeiger am Ziel, desto mehr Punkte."],
  usesDatabase: false,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
