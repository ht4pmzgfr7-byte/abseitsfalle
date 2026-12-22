// Fußball-ABC – Namens-Helfer (rein, ohne UI): Nachname bestimmen und Buchstaben prüfen.
import { normalize } from '@/data';

const PARTICLES = new Set(['van', 'von', 'de', 'der', 'den', 'da', 'di', 'del', 'della', 'dos', 'das', 'do', 'le', 'la', 'ter', 'ten', 'mac', 'el', 'al', 'ben']);

/** Nachname eines vollen Namens inkl. Partikeln („Rafael van der Vaart" → „van der Vaart"). */
export function surname(name: string): string {
  const parts = name.trim().split(/\s+/);
  let i = parts.length - 1;
  while (i > 1 && PARTICLES.has(parts[i - 1].toLowerCase())) i--;
  return parts.slice(i).join(' ');
}

/**
 * Passt ein Text zum Buchstaben? contains: Buchstabe irgendwo enthalten (Q, X, Y);
 * sonst: beginnt damit. Akzente/Umlaute werden normalisiert (ß = ss).
 */
export function fitsLetter(text: string, letter: string, contains: boolean): boolean {
  const s = normalize(text);
  const L = letter.toLowerCase();
  return contains ? s.includes(L) : s.startsWith(L);
}

/** Buchstabe im Text normalisiert wiedererkennen (für die Hervorhebung): ä = a, é = e, ß → „ss" bleibt unmarkiert. */
export function isLetter(ch: string, letter: string): boolean {
  return normalize(ch) === letter.toLowerCase();
}
