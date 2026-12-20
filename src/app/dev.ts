// Test-Abkürzung: ?dev=<spielId>&n=<anzahl>&teams=1 startet ein Spiel direkt mit Demo-Spielern.
// Besitzer: Lead. Harmlos in Produktion (nur per URL-Parameter).
import { go } from '@/core/nav';
import { JERSEY_COLORS, makeTeam, roster, sideFromPlayer } from '@/core/roster';
import { save } from '@/core/storage';
import type { GameId, Player, SettingsValues } from '@/core/types';
import { GAMES } from '@/games';

const NAMES = ['Lena', 'Max', 'Ali', 'Sophie', 'Jonas', 'Mia', 'Paul', 'Emma'];

export function devStart(): void {
  const q = new URLSearchParams(location.search);
  const id = q.get('dev') as GameId | null;
  if (!id) return;
  const g = GAMES.find((x) => x.id === id);
  if (!g) return;
  if (roster.value.length < 8) {
    const demo: Player[] = NAMES.map((name, i) => ({
      id: 'demo' + i,
      name,
      color: JERSEY_COLORS[i].hex,
      color2: JERSEY_COLORS[(i + 3) % JERSEY_COLORS.length].hex,
      kit: (['uni', 'streifen', 'ringel', 'schärpe', 'halb'] as const)[i % 5]
    }));
    roster.value = demo;
    save('roster', demo);
  }
  const n = Math.max(1, Number(q.get('n') ?? Math.max(2, g.sides.min)));
  const players = roster.value.slice(0, n);
  const teams = q.get('teams') === '1';
  const sides = teams ? [makeTeam(0, players.filter((_, i) => i % 2 === 0)), makeTeam(1, players.filter((_, i) => i % 2 === 1))] : players.map(sideFromPlayer);
  const settings: SettingsValues = {};
  for (const d of g.settings ?? []) settings[d.key] = d.default;
  for (const [k, v] of q.entries()) if (k.startsWith('s.')) settings[k.slice(2)] = v === 'true' ? true : v === 'false' ? false : isNaN(Number(v)) ? v : Number(v);
  if (q.get('lobby') === '1') go({ name: 'lobby', gameId: id });
  else go({ name: 'play', match: { gameId: id, sides, players, settings, round: 1 } });
}
