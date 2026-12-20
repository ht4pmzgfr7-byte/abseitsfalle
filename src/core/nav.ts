// Navigation zwischen App-Bildschirmen. Besitzer: Lead.
import { signal } from '@preact/signals';
import type { GameId, GameResult, SettingsValues, Side, Player } from './types';

export interface MatchConfig {
  gameId: GameId;
  sides: Side[];
  players: Player[];
  settings: SettingsValues;
  /** erhöht sich bei Revanche → Spiel wird neu gemountet */
  round: number;
}

export type Screen =
  | { name: 'home' }
  | { name: 'kader' }
  | { name: 'lobby'; gameId: GameId }
  | { name: 'play'; match: MatchConfig }
  | { name: 'result'; match: MatchConfig; result: GameResult };

export const screen = signal<Screen>({ name: 'home' });

export function go(s: Screen): void {
  screen.value = s;
  window.scrollTo(0, 0);
}
