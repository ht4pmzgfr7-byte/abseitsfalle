// Öffentliche API der Fußball-Datenbank. Besitzer: Daten-Agent.
// Spiele importieren nur aus '@/data'. Format und Felder: docs/data.md
import { signal } from '@preact/signals';
import { buildDb } from './db';
import type { RawDb } from './format';
import type { DbStatus, FootballDb } from './types';

export * from './types';
export { normalize } from './text';
export { nationName, positionName } from './labels';
export { buildDb } from './db';

export const dbStatus = signal<DbStatus>('idle');
export const dbError = signal<string | null>(null);
let current: FootballDb | null = null;
let pending: Promise<FootballDb> | null = null;

/** Lädt die Datenbank einmalig (lazy, gecacht). Parallele Aufrufe teilen sich einen Ladevorgang. */
export function loadDb(): Promise<FootballDb> {
  if (current) return Promise.resolve(current);
  if (pending) return pending;
  if (dbStatus.peek() !== 'ready') dbStatus.value = 'loading';
  dbError.value = null;
  pending = (async () => {
    const res = await fetch(import.meta.env.BASE_URL + 'data/football.json');
    if (!res.ok) throw new Error(`Datenbank konnte nicht geladen werden (HTTP ${res.status})`);
    const raw = (await res.json()) as RawDb;
    return buildDb(raw);
  })().then(
    (db) => {
      current = db;
      dbStatus.value = 'ready';
      return db;
    },
    (e: unknown) => {
      pending = null; // erneuter Versuch möglich
      dbError.value = String((e as Error)?.message ?? e);
      dbStatus.value = 'error';
      throw e;
    }
  );
  return pending;
}

/** Bereits geladene DB oder null (ohne Laden anzustoßen). */
export function getDb(): FootballDb | null {
  return current;
}

/** Hook: startet das Laden und liefert die DB, sobald bereit (sonst null). */
export function useDb(): FootballDb | null {
  if (!current && dbStatus.value === 'idle') {
    loadDb().catch(() => {
      /* Status steht in dbStatus/dbError */
    });
  }
  return dbStatus.value === 'ready' ? current : null;
}

/** Link zur Transfermarkt-Schnellsuche (öffnet im Browser, kein Abruf durch die App). */
export function transfermarktUrl(name: string): string {
  return `https://www.transfermarkt.de/schnellsuche/ergebnis/schnellsuche?query=${encodeURIComponent(name)}`;
}
