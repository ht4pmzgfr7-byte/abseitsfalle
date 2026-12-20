// 501 – Metadaten. Besitzer: Spiele-Agent für "fuenfnulleins".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="21" cy="27" r="16" />
      <circle cx="21" cy="27" r="9.5" />
      <circle cx="21" cy="27" r="2.6" />
      <path d="M21 11v6M21 37v6M5 27h6M31 27h6" />
      <path d="M22.5 25.5L40 8" />
      <path d="M36 6.5l4 1.5 1.5 4M38.5 4.5l1.5 3.5 3.5 1.5" />
    </svg>
  );
}

export const meta: GameModule = {
  id: 'fuenfnulleins',
  title: '501',
  short: 'Fußball-Darts: Zieh eine Kategorie und spiel dich mit Zahlen aus Karrieren von 501 runter auf null.',
  category: 'wissen',
  sides: { min: 2, max: 4 },
  teams: 'optional',
  duration: '20–30 Min.',
  rules: [
    'Pro Kategorie startet jeder bei 501 (bei kleinen Zahlen 301, 201 oder 101).',
    'Wer dran ist, nennt einen Spieler oder Verein – dessen Zahl wird nachgeschlagen und abgezogen.',
    'Über 180 zählt null. Jeder Name nur einmal pro Kategorie.',
    'Wer auf 0 bis −9 landet, macht den Checkout und gewinnt die Kategorie – weiter drunter heißt überworfen.',
    'Standardwertung: Der Checkout bringt so viele Punkte, wie die Gegner noch Rest haben.'
  ],
  settings: [
    {
      kind: 'choice',
      key: 'legs',
      label: 'Kategorien',
      options: [
        { value: '3', label: '3' },
        { value: '5', label: '5' },
        { value: '7', label: '7' }
      ],
      default: '5'
    },
    {
      kind: 'choice',
      key: 'wertung',
      label: 'Wertung',
      options: [
        { value: 'rest', label: 'Rest der Gegner', hint: 'Checkout bringt den Rest der anderen als Punkte' },
        { value: 'ueberschuss', label: '10 − Überschuss', hint: 'Genau 0 = 10 Punkte, −9 = 1 Punkt' },
        { value: 'legs', label: 'Legs', hint: '1 Punkt pro Kategorie, wer zuerst die Mehrheit hat' }
      ],
      default: 'rest'
    },
    {
      kind: 'choice',
      key: 'bull',
      label: 'Wer beginnt?',
      options: [
        { value: 'frage', label: 'Ausbullen', hint: 'Schätzfrage – wer näher dran ist' },
        { value: 'zufall', label: 'Los' }
      ],
      default: 'frage'
    },
    {
      kind: 'choice',
      key: 'zeit',
      label: 'Zeit pro Wurf',
      options: [
        { value: '0', label: 'Aus' },
        { value: '45', label: '45 s' },
        { value: '90', label: '90 s' }
      ],
      default: '0'
    }
  ],
  usesDatabase: true,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
