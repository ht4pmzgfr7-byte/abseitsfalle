// 501 – Metadaten. Besitzer: Spiele-Agent für "fuenfnulleins".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="22" cy="26" r="16"/><circle cx="22" cy="26" r="10"/><circle cx="22" cy="26" r="3.5"/><path d="M22 26L40 8M36 6l4 2 2 4"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'fuenfnulleins',
  title: "501",
  short: "Wie beim Darts: Zahlen aus Spielerkarrieren von 501 runterspielen – genau auf null.",
  category: 'wissen',
  sides: { min: 2, max: 6 },
  teams: 'optional',
  duration: '10–20 Min.',
  rules: ["Jede Runde gibt eine Kategorie vor, z. B. Bundesliga-Tore.", "Die Zahl deines Spielers wird abgezogen.", "Wer genau auf null kommt, gewinnt – drüber heißt überworfen."],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
