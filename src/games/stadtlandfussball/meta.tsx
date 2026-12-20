// Stadt Land Fußball – Metadaten. Besitzer: Spiele-Agent für "stadtlandfussball".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 10h36M6 10v28h36V10M18 10v28M30 10v28"/><path d="M9 18h6M21 24h6M33 30h6"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'stadtlandfussball',
  title: "Stadt Land Fußball",
  short: "Ein Buchstabe, viele Kategorien – Spieler, Verein, Stadion, Trainer …",
  category: 'wissen',
  sides: { min: 2, max: 8 },
  teams: 'optional',
  duration: '10–20 Min.',
  rules: ["Ein Buchstabe wird ausgelost.", "Alle füllen die Kategorien, bis jemand Stopp ruft oder die Zeit abläuft.", "Einmalige Antworten zählen doppelt."],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'soon'
};
