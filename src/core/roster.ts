// Kader: alle bekannten Mitspieler (gespeichert) + Hilfen für Seiten. Besitzer: Lead.
import { signal } from '@preact/signals';
import { load, save } from './storage';
import { uid } from './random';
import type { KitPattern, Player, Side } from './types';

export const JERSEY_COLORS: { name: string; hex: string; ink: string }[] = [
  { name: 'Rot', hex: '#e8372c', ink: '#fff' },
  { name: 'Königsblau', hex: '#2f63ff', ink: '#fff' },
  { name: 'Gelb', hex: '#ffd23f', ink: '#2a2100' },
  { name: 'Weiß', hex: '#f3f5f2', ink: '#14231d' },
  { name: 'Schwarz', hex: '#1d2220', ink: '#fff' },
  { name: 'Grün', hex: '#1fb46e', ink: '#fff' },
  { name: 'Orange', hex: '#ff8a1f', ink: '#2a1400' },
  { name: 'Lila', hex: '#8f5cf7', ink: '#fff' },
  { name: 'Himmelblau', hex: '#62c6f2', ink: '#06222f' },
  { name: 'Pink', hex: '#ff5fa2', ink: '#2c0716' },
  { name: 'Bordeaux', hex: '#8e1b3a', ink: '#fff' },
  { name: 'Türkis', hex: '#16c2ae', ink: '#032b26' }
];

export const KITS: { id: KitPattern; name: string }[] = [
  { id: 'uni', name: 'Uni' },
  { id: 'streifen', name: 'Streifen' },
  { id: 'ringel', name: 'Ringel' },
  { id: 'schärpe', name: 'Schärpe' },
  { id: 'halb', name: 'Halb-halb' }
];

/** Gut lesbare Textfarbe auf einer Trikotfarbe */
export function inkOn(hex: string): string {
  const c = JERSEY_COLORS.find((j) => j.hex.toLowerCase() === hex.toLowerCase());
  if (c) return c.ink;
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#14231d' : '#fff';
}

export const roster = signal<Player[]>(load('roster', [] as Player[]));
export const lastSelection = signal<string[]>(load('lastSelection', [] as string[]));

function persist() {
  save('roster', roster.value);
}

export function addPlayer(name: string, color: string, color2: string, kit: KitPattern): Player {
  const p: Player = { id: uid('p'), name: name.trim(), color, color2, kit };
  roster.value = [...roster.value, p];
  persist();
  return p;
}

export function updatePlayer(id: string, patch: Partial<Omit<Player, 'id'>>): void {
  roster.value = roster.value.map((p) => (p.id === id ? { ...p, ...patch } : p));
  persist();
}

export function removePlayer(id: string): void {
  roster.value = roster.value.filter((p) => p.id !== id);
  lastSelection.value = lastSelection.value.filter((x) => x !== id);
  persist();
  save('lastSelection', lastSelection.value);
}

export function rememberSelection(ids: string[]): void {
  lastSelection.value = ids;
  save('lastSelection', ids);
}

/** Nächste freie Trikotfarbe vorschlagen */
export function suggestColor(): string {
  const used = new Set(roster.value.map((p) => p.color));
  return (JERSEY_COLORS.find((c) => !used.has(c.hex)) ?? JERSEY_COLORS[roster.value.length % JERSEY_COLORS.length]).hex;
}

export function sideFromPlayer(p: Player): Side {
  return { id: p.id, name: p.name, color: p.color, color2: p.color2, kit: p.kit, players: [p] };
}

export const TEAM_LOOKS: { name: string; color: string; color2: string; kit: KitPattern }[] = [
  { name: 'Team Gelb', color: '#ffd23f', color2: '#1d2220', kit: 'streifen' },
  { name: 'Team Rot', color: '#e8372c', color2: '#f3f5f2', kit: 'uni' },
  { name: 'Team Blau', color: '#2f63ff', color2: '#f3f5f2', kit: 'ringel' },
  { name: 'Team Weiß', color: '#f3f5f2', color2: '#1d2220', kit: 'schärpe' }
];

export function makeTeam(index: number, players: Player[]): Side {
  const look = TEAM_LOOKS[index % TEAM_LOOKS.length];
  return { id: 'team' + index, name: look.name, color: look.color, color2: look.color2, kit: look.kit, players };
}
