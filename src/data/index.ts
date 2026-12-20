// Öffentliche API der Fußball-Datenbank. Besitzer: Daten-Agent.
// (Platzhalter vom Lead – wird vom Daten-Agenten implementiert. Exporte bleiben stabil.)
import { signal } from '@preact/signals';
import type { DbStatus, FootballDb } from './types';

export * from './types';

export const dbStatus = signal<DbStatus>('idle');
export const dbError = signal<string | null>(null);
let current: FootballDb | null = null;

/** Lädt die Datenbank einmalig (lazy, gecacht). */
export async function loadDb(): Promise<FootballDb> {
  if (current) return current;
  throw new Error('Datenbank noch nicht implementiert');
}

/** Hook: startet das Laden und liefert die DB, sobald bereit (sonst null). */
export function useDb(): FootballDb | null {
  if (!current && dbStatus.value === 'idle') {
    dbStatus.value = 'loading';
    loadDb()
      .then((db) => {
        current = db;
        dbStatus.value = 'ready';
      })
      .catch((e) => {
        dbError.value = String(e?.message ?? e);
        dbStatus.value = 'error';
      });
  }
  return dbStatus.value === 'ready' ? current : null;
}

/** Akzent-/Groß-Klein-unabhängige Normalisierung für Vergleiche. */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Link zur Transfermarkt-Schnellsuche (öffnet im Browser, kein Abruf durch die App). */
export function transfermarktUrl(name: string): string {
  return `https://www.transfermarkt.de/schnellsuche/ergebnis/schnellsuche?query=${encodeURIComponent(name)}`;
}
