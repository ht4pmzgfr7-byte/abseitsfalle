// Spiel-Register. Besitzer: Lead. Spiele-Agenten ändern NUR ihren eigenen Ordner.
import type { GameId, GameModule } from '@/core/types';
import { meta as m_tictactoe } from './tictactoe/meta';
import { meta as m_viergewinnt } from './viergewinnt/meta';
import { meta as m_abc } from './abc/meta';
import { meta as m_fuenfnulleins } from './fuenfnulleins/meta';
import { meta as m_golf } from './golf/meta';
import { meta as m_werweissmehr } from './werweissmehr/meta';
import { meta as m_stadtlandfussball } from './stadtlandfussball/meta';
import { meta as m_millionaer } from './millionaer/meta';
import { meta as m_topzehn } from './topzehn/meta';
import { meta as m_communitysagt } from './communitysagt/meta';
import { meta as m_zeitstrahl } from './zeitstrahl/meta';
import { meta as m_skala } from './skala/meta';
import { meta as m_tower } from './tower/meta';
import { meta as m_ranking } from './ranking/meta';

export const GAMES: GameModule[] = [
  m_tictactoe,
  m_viergewinnt,
  m_abc,
  m_fuenfnulleins,
  m_golf,
  m_werweissmehr,
  m_stadtlandfussball,
  m_millionaer,
  m_topzehn,
  m_communitysagt,
  m_zeitstrahl,
  m_skala,
  m_tower,
  m_ranking,
];

export function gameById(id: GameId): GameModule {
  const g = GAMES.find((x) => x.id === id);
  if (!g) throw new Error('Unbekanntes Spiel: ' + id);
  return g;
}
