// Vier gewinnt – Metadaten. Besitzer: Spiele-Agent für "viergewinnt".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="6" y="8" width="36" height="32" rx="3"/><circle cx="14" cy="32" r="3.4"/><circle cx="21" cy="25" r="3.4"/><circle cx="28" cy="18" r="3.4"/><circle cx="35" cy="11.5" r="3.4"/><path d="M10 44h28"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'viergewinnt',
  title: 'Vier gewinnt',
  short: 'Wirf deinen Stein in eine Vereinsspalte – er zählt nur, wenn dein Spieler auch zur Zeile passt.',
  category: 'raster',
  sides: { min: 2, max: 2 },
  teams: 'optional',
  duration: '20–40 Min.',
  rules: [
    'Spalten sind Vereine, Zeilen sind Nationen, Ligen oder Vereine. Unten ist es am leichtesten.',
    'Wähle eine Spalte: Dein Stein landet im untersten freien Feld – nenne einen Spieler, der zu Spalte und Zeile passt.',
    'Falsch, gepasst oder schon genannt: Der Gegner ist zweimal hintereinander dran.',
    'Vier in einer Reihe gewinnen das Grid. Der Verlierer beginnt das nächste.'
  ],
  settings: [
    { kind: 'choice', key: 'grids', label: 'Grids', options: [{ value: '1', label: '1' }, { value: '3', label: '3' }, { value: '5', label: '5' }], default: '3' },
    {
      kind: 'choice',
      key: 'schwierigkeit',
      label: 'Schwierigkeit',
      options: [
        { value: 'leicht', label: 'Leicht', hint: 'Bekannte Vereine, viele Lösungen' },
        { value: 'mittel', label: 'Mittel' },
        { value: 'schwer', label: 'Schwer', hint: 'Auch kleinere Vereine und Nationen' }
      ],
      default: 'mittel'
    },
    {
      kind: 'choice',
      key: 'gridart',
      label: 'Zeilen',
      options: [
        { value: 'wechsel', label: 'Abwechselnd' },
        { value: 'nation', label: 'Nationen' },
        { value: 'liga', label: 'Ligen', hint: 'Verein, der heute in dieser Liga spielt' },
        { value: 'verein', label: 'Vereine' }
      ],
      default: 'wechsel'
    },
    { kind: 'toggle', key: 'schwerkraft', label: 'Schwerkraft', hint: 'Aus: Steine frei ins Brett setzen', default: true },
    {
      kind: 'choice',
      key: 'timer',
      label: 'Zeit pro Zug',
      options: [{ value: '0', label: 'Ohne' }, { value: '30', label: '30 s' }, { value: '60', label: '60 s' }, { value: '90', label: '90 s' }],
      default: '0'
    }
  ],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
