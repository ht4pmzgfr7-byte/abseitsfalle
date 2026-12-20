// App-Wurzel: Bildschirmwechsel + globale Overlays. Besitzer: Lead.
import { screen } from '@/core/nav';
import { AnswerHost, OverlayHost } from '@/ui';
import { Home } from './Home';
import { Kader } from './Kader';
import { Lobby } from './Lobby';
import { Play, Result } from './Play';

export function App() {
  const s = screen.value;
  return (
    <>
      <div class="pitch-bg" aria-hidden="true" />
      {s.name === 'home' && <Home />}
      {s.name === 'kader' && <Kader />}
      {s.name === 'lobby' && <Lobby key={s.gameId} gameId={s.gameId} />}
      {s.name === 'play' && <Play key={`${s.match.gameId}-${s.match.round}`} match={s.match} />}
      {s.name === 'result' && <Result match={s.match} result={s.result} />}
      <AnswerHost />
      <OverlayHost />
    </>
  );
}
