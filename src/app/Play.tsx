// Spiel starten (Anpfiff), Spielkomponente laden, Ergebnis anzeigen. Besitzer: Lead.
import { Component, type ComponentChildren, type ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { go, type MatchConfig } from '@/core/nav';
import { sfx } from '@/core/audio';
import type { GameProps, GameResult } from '@/core/types';
import { gameById } from '@/games';
import { useDb } from '@/data';
import { Button, Countdown, GameFrame, Jersey, Spinner, burstConfetti, confirm } from '@/ui';

class Boundary extends Component<{ children: ComponentChildren; onExit: () => void }, { error: string | null }> {
  state = { error: null as string | null };
  componentDidCatch(e: unknown) {
    this.setState({ error: String((e as Error)?.message ?? e) });
  }
  render() {
    if (this.state.error)
      return (
        <GameFrame title="Foul im Code" onExit={this.props.onExit} footer={<Button onClick={this.props.onExit}>Zurück zur Lobby</Button>}>
          <p>Das Spiel ist abgestürzt: {this.state.error}</p>
        </GameFrame>
      );
    return this.props.children;
  }
}

function DbPreload() {
  useDb();
  return null;
}

export function Play({ match }: { match: MatchConfig }) {
  const g = gameById(match.gameId);
  const [Comp, setComp] = useState<ComponentType<GameProps> | null>(null);
  const [kicked, setKicked] = useState(false);

  useEffect(() => {
    let alive = true;
    g.load().then((m) => alive && setComp(() => m.default));
    return () => {
      alive = false;
    };
  }, [match.gameId]);

  const exit = async () => {
    const ok = await confirm({ title: 'Spiel abbrechen?', message: 'Der aktuelle Spielstand geht verloren.', ok: 'Abbrechen', cancel: 'Weiterspielen', danger: true });
    if (ok) go({ name: 'lobby', gameId: match.gameId });
  };

  const finish = (result: GameResult) => go({ name: 'result', match, result });

  return (
    <>
      {g.usesDatabase && <DbPreload />}
      {!kicked && <Countdown label={g.title} onDone={() => setKicked(true)} />}
      {kicked && !Comp && <Spinner label="Spiel lädt …" />}
      {kicked && Comp && (
        <Boundary onExit={() => go({ name: 'lobby', gameId: match.gameId })}>
          <Comp key={match.round} sides={match.sides} players={match.players} settings={match.settings} onExit={exit} onFinish={finish} />
        </Boundary>
      )}
    </>
  );
}

export function Result({ match, result }: { match: MatchConfig; result: GameResult }) {
  const winners = match.sides.filter((s) => result.winners.includes(s.id));
  useEffect(() => {
    sfx.finalWhistle();
    const t = setTimeout(() => {
      if (winners.length) {
        sfx.fanfare();
        sfx.cheer();
        burstConfetti(winners.map((w) => w.color));
      }
    }, 1200);
    return () => clearTimeout(t);
  }, []);
  const ranking = result.ranking ?? [];
  return (
    <div class="app-page app-result">
      <div class="app-result__stage">
        {winners.length === 0 ? (
          <>
            <p class="app-result__lead">Abpfiff</p>
            <h1 class="app-result__name">Unentschieden</h1>
          </>
        ) : (
          <>
            <p class="app-result__lead">{winners.length > 1 ? 'Gewinner' : 'Sieg für'}</p>
            <div class="app-result__jerseys">
              {winners.map((w) => (
                <Jersey color={w.color} color2={w.color2} kit={w.kit} size={winners.length > 1 ? 96 : 150} />
              ))}
            </div>
            <h1 class="app-result__name">{winners.map((w) => w.name).join(' & ')}</h1>
          </>
        )}
        {result.headline && <p class="app-result__headline">{result.headline}</p>}
        {result.detail && <p class="app-result__detail">{result.detail}</p>}
      </div>

      {ranking.length > 0 && (
        <ol class="app-table">
          {ranking.map((r, i) => {
            const s = match.sides.find((x) => x.id === r.sideId);
            if (!s) return null;
            return (
              <li class={result.winners.includes(s.id) ? 'is-win' : ''}>
                <span class="app-table__pos">{i + 1}.</span>
                <Jersey color={s.color} color2={s.color2} kit={s.kit} size={30} />
                <span class="app-table__name">{s.name}</span>
                {r.score !== undefined && <span class="app-table__score">{r.score}</span>}
              </li>
            );
          })}
        </ol>
      )}

      <div class="app-sticky app-sticky--row">
        <Button variant="secondary" onClick={() => go({ name: 'home' })}>
          Alle Spiele
        </Button>
        <Button onClick={() => go({ name: 'play', match: { ...match, round: match.round + 1 } })}>Revanche</Button>
      </div>
    </div>
  );
}
