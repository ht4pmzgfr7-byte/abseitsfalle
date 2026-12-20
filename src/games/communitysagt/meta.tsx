// Die Runde sagt – Metadaten. Besitzer: Spiele-Agent für "communitysagt".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 40V26M18 40V16M28 40V22M38 40V9"/><path d="M5 40h38"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'communitysagt',
  title: "Die Runde sagt",
  short: "Erst stimmt die Runde geheim ab, dann erratet ihr die Top-Antworten.",
  category: 'quiz',
  sides: { min: 2, max: 8 },
  teams: 'optional',
  duration: '15–25 Min.',
  rules: ["Zu jeder Frage gibt jeder geheim seine Antwort ab.", "Dann versucht ihr, die häufigsten Antworten zu erraten.", "Je beliebter die Antwort, desto mehr Punkte."],
  usesDatabase: false,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
