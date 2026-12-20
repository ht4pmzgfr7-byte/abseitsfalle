// Fußball-Millionär – Metadaten. Besitzer: Spiele-Agent für "millionaer".
import type { GameModule } from '@/core/types';

function Pictogram({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M24 5l15 13-15 25L9 18z"/><path d="M9 18h30M18 18l6 25 6-25M18 18l6-13 6 13"/>
    </svg>
  );
}

export const meta: GameModule = {
  id: 'millionaer',
  title: "Fußball-Millionär",
  short: "15 Fragen, vier Antworten, drei Joker – wer klettert am höchsten?",
  category: 'quiz',
  sides: { min: 1, max: 8 },
  teams: 'optional',
  duration: '10–30 Min.',
  rules: [
    "Jede Frage hat vier Antworten, genau eine stimmt. Tippe sie an und logge sie ein.",
    "Mit jeder richtigen Antwort steigst du eine Stufe auf der Gewinnleiter.",
    "Joker: 50:50 und Moderatortipp ziehst du selbst, die zweite Chance rettet dich automatisch beim ersten Fehler.",
    "Bei mehreren Kandidaten spielt jeder seinen eigenen Lauf – wer am weitesten kommt, gewinnt."
  ],
  settings: [
    { kind: 'choice', key: 'leiter', label: 'Gewinnleiter', default: 'million', options: [
      { value: 'million', label: 'Million', hint: '50 € bis 1 Mio. – Sicherheitsstufen bei Frage 5 und 10, Aussteigen erlaubt' },
      { value: 'klein', label: '1–150 €', hint: 'Keine Sicherheitsstufen – du behältst die letzte erreichte Stufe' }
    ] },
    { kind: 'choice', key: 'modus', label: 'Wer hält das Handy?', default: 'kandidat', options: [
      { value: 'kandidat', label: 'Kandidat', hint: 'Der Kandidat liest selbst' },
      { value: 'moderator', label: 'Moderator', hint: 'Ein Freund liest vor und sieht die Lösung' }
    ] },
    { kind: 'choice', key: 'zeit', label: 'Zeit pro Frage', default: '0', options: [
      { value: '0', label: 'Ohne' },
      { value: '30', label: '30 s' },
      { value: '60', label: '60 s' }
    ] }
  ],
  usesDatabase: false,
  Pictogram,
  load: () => import('./Game'),
  status: 'ready'
};
