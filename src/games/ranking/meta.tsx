// Ranking – Metadaten. Besitzer: Spiele-Agent "ranking".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="5" y="7" width="38" height="9" rx="2" />
      <rect x="5" y="20" width="38" height="9" rx="2" />
      <rect x="5" y="33" width="38" height="9" rx="2" />
      <path d="M14 7v9M14 20v9M14 33v9" />
      <path d="M19 11.5h6M19 24.5h10M19 37.5h4" opacity=".7" />
    </svg>
  );
}

export const meta: GameModule = {
  id: 'ranking',
  title: 'Ranking',
  short: 'Stuft Trikots, Spieler und Momente geheim in eine Tier-Liste ein – und trefft den Geschmack der Runde.',
  category: 'party',
  sides: { min: 2, max: 8 },
  teams: 'never',
  duration: '10–20 Min.',
  rules: [
    'Ihr wählt ein Thema und eine Tier-Leiter mit fünf Stufen.',
    'Jeder Eintrag wird gezeigt, dann stuft jeder geheim ein – ohne späteres Umsortieren.',
    'Ab drei: Mehrheitsstufe getroffen 2 Punkte, eine Stufe daneben 1.',
    'Zu zweit: Einer stuft ein, der andere tippt, wohin. Rollen wechseln jedes Mal.',
    'Zum Schluss wählt jeder seinen Liebling – bei Gleichstand entscheidet, wer den des anderen errät.'
  ],
  settings: [
    { kind: 'number', key: 'eintraege', label: 'Einträge', min: 6, max: 10, default: 8 },
    {
      kind: 'choice',
      key: 'timer',
      label: 'Diskussionszeit',
      options: [
        { value: '0', label: 'Ohne Uhr' },
        { value: '20', label: '20 Sek.' },
        { value: '30', label: '30 Sek.' }
      ],
      default: '0'
    },
    { kind: 'toggle', key: 'einzel', label: 'Einzelgänger-Bonus', hint: 'Allein auf einer Stufe + gute Begründung = +1', default: false }
  ],
  usesDatabase: false,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
