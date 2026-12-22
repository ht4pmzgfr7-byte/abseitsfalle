// Tic Tac Toe – Raster-Duell. Besitzer: Spiele-Agent „Raster“.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { sfx } from '@/core/audio';
import type { GameProps } from '@/core/types';
import { normalize, useDb, type Criterion, type FootballDb } from '@/data';
import {
  Button,
  GameFrame,
  IconButton,
  IconShuffle,
  IconWhistle,
  Scoreboard,
  Spinner,
  burstConfetti,
  confirm,
  flash,
  refereeCheck,
  useCountdown,
  hintContextOf,
  type PlayerPick
} from '@/ui';
import { critKey, fitsAll, makeTttGrid, newSeed, type Difficulty, type GridDef, type TttCategories } from './grid';
import { AnswerOverlay, ChalkLine, CritChip, CritHead, CritIcon, IconUndo, SolutionsSheet, TurnStrip, boardColors, critShort, exampleNames, shortName } from './parts';
import './tictactoe.css';

type Phase = 'intro' | 'play' | 'over';

interface Cell {
  owner: number | null;
  name?: string;
  pid?: string;
}

interface Snap {
  cells: Cell[];
  turn: number;
  used: string[];
  miss: number;
}

interface Run {
  no: number;
  def: GridDef;
  starter: number;
  cells: Cell[];
  turn: number;
  used: string[];
  miss: number;
  hist: Snap[];
  turnNo: number;
  line?: number[];
  /** undefined = läuft, null = Unentschieden */
  winner?: number | null;
  drawReason?: string;
  claimed?: number;
  missed?: number;
}

interface Verdict {
  cell: number;
  pick: PlayerPick;
}

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

const COLS = ['A', 'B', 'C'];

function winLine(cells: Cell[], side: number): number[] | undefined {
  return LINES.find((l) => l.every((i) => cells[i].owner === side));
}

/** Kann noch irgendwer drei in einer Reihe schaffen? */
function lineStillPossible(cells: Cell[]): boolean {
  return LINES.some((l) => {
    const owners = new Set(l.map((i) => cells[i].owner).filter((o) => o !== null));
    return owners.size < 2;
  });
}

export default function Game(props: GameProps) {
  const db = useDb();
  if (!db) {
    return (
      <GameFrame title="Tic Tac Toe" onExit={props.onExit}>
        <div class="tictactoe-loading">
          <Spinner label="Datenbank lädt …" />
        </div>
      </GameFrame>
    );
  }
  return <TicTacToe {...props} db={db} />;
}

function TicTacToe({ sides, settings, onExit, onFinish, db }: GameProps & { db: FootballDb }) {
  const total = Number(settings.grids ?? 7) || 7;
  const difficulty = (settings.schwierigkeit as Difficulty) ?? 'mittel';
  const categories = (settings.kategorien as TttCategories) ?? 'klassisch';
  const extraMode = String(settings.zusatzregel ?? 'aus');
  const timerSec = Number(settings.timer ?? 0) || 0;
  const colors = useMemo(() => boardColors(sides), [sides]);

  const used = useRef<string[]>([]);
  const makeRun = (no: number, starter: number, seed = newSeed()): Run => {
    const extra = extraMode === 'immer' || (extraMode === 'mal' && no % 2 === 0);
    const def = makeTttGrid(db, { seed, difficulty, categories, extra, avoid: used.current });
    return { no, def, starter, cells: Array.from({ length: 9 }, () => ({ owner: null })), turn: starter, used: [], miss: 0, hist: [], turnNo: 0 };
  };

  const [results, setResults] = useState<(number | null)[]>([]);
  const [run, setRun] = useState<Run>(() => makeRun(1, Math.random() < 0.5 ? 0 : 1));
  const [phase, setPhase] = useState<Phase>('intro');
  const [ask, setAsk] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [busy, setBusy] = useState(false);
  const [solFor, setSolFor] = useState<number | null>(null);

  const runRef = useRef(run);
  runRef.current = run;
  const update = (r: Run) => {
    runRef.current = r;
    setRun(r);
  };
  const def = run.def;
  // Welche Kategorie-Arten kommen im Raster vor? → passende Hinweise in der Spielersuche verbergen
  const hintCtx = hintContextOf([...def.rows, ...def.cols, ...(def.extra ? [def.extra] : [])]);
  const critsOf = (i: number): Criterion[] => [def.rows[Math.floor(i / 3)], def.cols[i % 3], ...(def.extra ? [def.extra] : [])];
  const taskOf = (i: number) => critsOf(i).map((c) => critShort(db, c)).join(' × ');
  const cellName = (i: number) => `Feld ${COLS[i % 3]}${Math.floor(i / 3) + 1}`;

  // Intro-Sound
  useEffect(() => {
    if (phase === 'intro') {
      sfx.drumroll(0.7);
      const t = setTimeout(() => sfx.reveal(), 720);
      return () => clearTimeout(t);
    }
  }, [phase, run.def.seed]);

  /* ----- Stand ----- */
  const wins = sides.map((_, i) => results.filter((r) => r === i).length + (run.winner === i ? 1 : 0));
  const played = results.length + (run.winner !== undefined ? 1 : 0);
  const remaining = Math.max(0, total - played);
  const decided = played < total && Math.abs(wins[0] - wins[1]) > remaining;
  const isDecider = run.no > total;

  /* ----- Zeit ----- */
  const timerRunning = timerSec > 0 && phase === 'play' && !verdict && !busy;
  const left = useCountdown(timerSec || 1, timerRunning, () => onTimeUp(), `${run.def.seed}-${run.turnNo}`);
  const timer = timerSec > 0 && phase === 'play' ? { left, total: timerSec } : null;

  /* ----- Züge ----- */
  const snap = (r: Run): Snap => ({ cells: r.cells.map((c) => ({ ...c })), turn: r.turn, used: r.used.slice(), miss: r.miss });

  const endGrid = (r: Run, winner: number | null, line?: number[], reason?: string) => {
    setPhase('over');
    setAsk(null);
    setVerdict(null);
    if (winner !== null) {
      setTimeout(() => {
        sfx.fanfare();
        burstConfetti([colors[winner].color, '#eef5ef', '#ffd23f']);
      }, 520);
    } else {
      sfx.finalWhistle();
      if (reason === 'Kein Dreier mehr möglich') setTimeout(() => flash('info', reason), 700);
    }
    return { ...r, winner, line, drawReason: reason };
  };

  const claim = (i: number, name: string, pid?: string) => {
    flash('richtig', shortName(name));
    const r0 = runRef.current;
    const r: Run = { ...r0, hist: [...r0.hist, snap(r0)], miss: 0, claimed: i, missed: undefined };
    r.cells = r0.cells.map((c, k) => (k === i ? { owner: r0.turn, name, pid } : c));
    r.used = [...r0.used, pid ?? 'n:' + normalize(name)];
    const line = winLine(r.cells, r0.turn);
    if (line) return update(endGrid(r, r0.turn, line));
    if (r.cells.every((c) => c.owner !== null)) return update(endGrid(r, null, undefined, 'Brett voll'));
    if (!lineStillPossible(r.cells)) return update(endGrid(r, null, undefined, 'Kein Dreier mehr möglich'));
    update({ ...r, turn: 1 - r0.turn, turnNo: r0.turnNo + 1 });
  };

  const miss = (i: number | null, text?: string, kind: 'falsch' | 'info' | 'zeit' | 'none' = 'falsch') => {
    if (kind !== 'none') flash(kind === 'info' ? 'info' : kind, text, { sound: kind !== 'info' });
    if (kind === 'info') sfx.shortWhistle();
    const r0 = runRef.current;
    const r: Run = { ...r0, hist: [...r0.hist, snap(r0)], miss: r0.miss + 1, turn: 1 - r0.turn, turnNo: r0.turnNo + 1, missed: i ?? undefined, claimed: undefined };
    update(r);
    if (r.miss < 4) return;
    setTimeout(async () => {
      const ok = await confirm({
        title: 'Keiner kommt weiter',
        message: 'Beide Seiten haben zweimal nacheinander nichts gefunden. Grid als Unentschieden werten?',
        ok: 'Unentschieden',
        cancel: 'Weiterspielen'
      });
      const cur = runRef.current;
      if (cur.winner !== undefined) return;
      update(ok ? endGrid(cur, null, undefined, 'Keiner kam weiter') : { ...cur, miss: 0 });
    }, kind === 'none' ? 200 : 1150);
  };

  function onTimeUp() {
    if (phase !== 'play') return;
    setAsk(null);
    setVerdict(null);
    miss(null, 'Zeit abgelaufen', 'zeit');
  }

  const onAnswer = async (i: number, pick: PlayerPick) => {
    setAsk(null);
    const crits = critsOf(i);
    if (pick.player) {
      const p = pick.player;
      if (run.used.includes(p.id)) return miss(i, 'Schon genannt');
      if (fitsAll(db, p, crits)) return claim(i, p.name, p.id);
      flash('falsch', 'Passt nicht');
      setVerdict({ cell: i, pick });
      return;
    }
    const norm = 'n:' + normalize(pick.text);
    if (run.used.includes(norm)) return miss(i, 'Schon genannt');
    setBusy(true);
    const ok = await refereeCheck({ answer: pick.text, task: taskOf(i), criteria: crits });
    setBusy(false);
    if (ok) claim(i, pick.text);
    else miss(i);
  };

  const objection = async () => {
    if (!verdict) return;
    const { cell, pick } = verdict;
    setBusy(true);
    const ok = await refereeCheck({ answer: pick.text, task: taskOf(cell), player: pick.player, criteria: critsOf(cell) });
    setBusy(false);
    setVerdict(null);
    if (ok) claim(cell, pick.player?.name ?? pick.text, pick.player?.id);
    else miss(cell, 'Bleibt falsch');
  };

  const acceptWrong = () => {
    if (!verdict) return;
    const c = verdict.cell;
    setVerdict(null);
    miss(c, undefined, 'none');
  };

  const pass = () => miss(null, 'Gepasst', 'info');

  const proposeDraw = async () => {
    const ok = await confirm({ title: 'Unentschieden?', message: 'Beide Seiten müssen einverstanden sein. Das Grid zählt dann für niemanden.', ok: 'Beide einverstanden', cancel: 'Weiterspielen' });
    if (ok) update(endGrid(runRef.current, null, undefined, 'Einvernehmlich'));
  };

  const undo = () => {
    if (!run.hist.length) return;
    setAsk(null);
    setVerdict(null);
    const r0 = runRef.current;
    const sn = r0.hist[r0.hist.length - 1];
    update({ ...r0, ...sn, hist: r0.hist.slice(0, -1), winner: undefined, line: undefined, drawReason: undefined, turnNo: r0.turnNo + 1, claimed: undefined, missed: undefined });
    setPhase('play');
    flash('info', 'Rückgängig', { sound: false });
  };

  const tapCell = (i: number) => {
    if (phase === 'over') {
      sfx.select();
      setSolFor(i);
      return;
    }
    if (phase !== 'play' || verdict || busy) return;
    if (run.cells[i].owner !== null) {
      sfx.select();
      setSolFor(i);
      return;
    }
    sfx.select();
    setAsk(i);
  };

  /* ----- Serie ----- */
  const nextStarter = (all: (number | null)[], cur: Run): number => {
    for (let k = all.length - 1; k >= 0; k--) {
      const w = all[k];
      if (w !== null) return 1 - w;
    }
    return 1 - cur.starter;
  };

  const finishSeries = (all: (number | null)[]) => {
    const w = sides.map((_, i) => all.filter((r) => r === i).length);
    const draws = all.filter((r) => r === null).length;
    const winner = w[0] === w[1] ? null : w[0] > w[1] ? 0 : 1;
    const order = winner === 1 ? [1, 0] : [0, 1];
    sfx.finalWhistle();
    onFinish({
      winners: winner === null ? [] : [sides[winner].id],
      ranking: order.map((i) => ({ sideId: sides[i].id, score: w[i] })),
      headline: winner === null ? `${w[0]}:${w[1]} – Remis!` : `${w[winner]}:${w[1 - winner]} in Grids`,
      detail: `${all.length} Grid${all.length === 1 ? '' : 's'} gespielt${draws ? `, ${draws} ohne Sieger` : ''}.`
    });
  };

  const goNext = (forceEnd = false) => {
    const all = [...results, run.winner ?? null];
    setResults(all);
    const w = sides.map((_, i) => all.filter((r) => r === i).length);
    const done = all.length >= total;
    if (forceEnd || (done && w[0] !== w[1])) return finishSeries(all);
    used.current = [...used.current, ...def.rows.map(critKey), ...def.cols.map(critKey), ...(def.extra ? ['x' + critKey(def.extra)] : [])];
    update(makeRun(run.no + 1, nextStarter(all, run)));
    setPhase('intro');
    setSolFor(null);
  };

  const reroll = () => {
    update(makeRun(run.no, run.starter));
  };

  const kickoff = () => {
    sfx.whistle();
    setPhase('play');
  };

  /* ----- Ansicht ----- */
  const active = phase === 'play' ? run.turn : null;
  const activeSide = sides[run.turn];
  const usedSet = useMemo(() => new Set(run.used), [run.used]);
  const examples = useMemo(() => {
    if (phase !== 'over') return null;
    return run.cells.map((c, i) => (c.owner === null ? exampleNames(db, critsOf(i), usedSet) : []));
  }, [phase, run]);

  const lineFrom = run.line ? ([run.line[0] % 3, Math.floor(run.line[0] / 3)] as [number, number]) : null;
  const lineTo = run.line ? ([run.line[2] % 3, Math.floor(run.line[2] / 3)] as [number, number]) : null;

  let strip;
  if (phase === 'intro') {
    const starter = sides[run.starter];
    strip = (
      <div class="tictactoe-intro" key={'intro' + run.def.seed}>
        <div class="tictactoe-intro__no">
          <span>{isDecider ? 'Entscheidung' : 'Grid'}</span>
          <b>{isDecider ? '!' : `${run.no}/${total}`}</b>
        </div>
        <div class="tictactoe-intro__text">
          <p class="tictactoe-intro__start" style={{ ['--sc' as string]: colors[run.starter].color }}>
            <i /> {starter.name} beginnt
          </p>
          <p class="tictactoe-intro__hint">{run.no === 1 ? 'Drei Felder in einer Reihe gewinnen das Grid.' : 'Wer das letzte Grid verloren hat, legt los.'}</p>
          {def.note && <p class="tictactoe-intro__note">{def.note}</p>}
        </div>
      </div>
    );
  } else if (phase === 'over') {
    const w = run.winner;
    strip = (
      <div class={`tictactoe-result${w === null ? ' is-draw' : ''}`} style={{ ['--sc' as string]: w != null ? colors[w].color : 'var(--kreide-3)' }} key="over">
        <div class="tictactoe-result__main">
          <span class="tictactoe-result__lead">{w == null ? run.drawReason ?? 'Kein Sieger' : 'Drei in einer Reihe'}</span>
          <span class="tictactoe-result__head">{w == null ? 'Unentschieden' : `Grid an ${sides[w].name}`}</span>
          <span class="tictactoe-result__hint">Tippe ein Feld: alle Lösungen</span>
        </div>
        <div class="tictactoe-result__score">
          <b>{wins[0]}</b>
          <span>:</span>
          <b>{wins[1]}</b>
        </div>
      </div>
    );
  } else if (verdict) {
    const p = verdict.pick.player!;
    strip = (
      <div class="tictactoe-verdict" key="verdict">
        <p class="tictactoe-verdict__head">
          <b>{p.name}</b> passt laut Datenbank nicht
        </p>
        <div class="tictactoe-verdict__checks">
          {critsOf(verdict.cell).map((c) => (
            <CritChip db={db} c={c} state={db.matches(p, c)} />
          ))}
        </div>
      </div>
    );
  } else {
    strip = (
      <TurnStrip
        side={activeSide}
        color={colors[run.turn].color}
        hint={activeSide.players.length > 1 ? undefined : 'Tippe ein freies Feld'}
        timer={timer}
      />
    );
  }

  let footer;
  if (phase === 'intro') {
    footer = (
      <>
        <Button variant="secondary" icon={<IconShuffle />} onClick={reroll}>
          Anderes Grid
        </Button>
        <Button onClick={kickoff} sound={false}>
          Anpfiff
        </Button>
      </>
    );
  } else if (phase === 'over') {
    const all = [...results, run.winner ?? null];
    const w = sides.map((_, i) => all.filter((r) => r === i).length);
    const last = all.length >= total;
    if (decided) {
      footer = (
        <>
          <Button variant="secondary" onClick={() => goNext()}>
            Weiterspielen
          </Button>
          <Button onClick={() => goNext(true)}>Siegerehrung</Button>
        </>
      );
    } else if (last && w[0] === w[1]) {
      footer = (
        <>
          <Button variant="secondary" onClick={() => goNext(true)}>
            Remis lassen
          </Button>
          <Button onClick={() => goNext()}>Entscheidungs-Grid</Button>
        </>
      );
    } else if (last) {
      footer = <Button onClick={() => goNext()}>Siegerehrung</Button>;
    } else {
      footer = (
        <>
          <Button variant="ghost" onClick={() => goNext(true)}>
            Serie beenden
          </Button>
          <Button onClick={() => goNext()}>Nächstes Grid</Button>
        </>
      );
    }
  } else if (verdict) {
    footer = (
      <>
        <Button variant="secondary" icon={<IconWhistle />} onClick={objection}>
          Einspruch
        </Button>
        <Button variant="danger" onClick={acceptWrong}>
          Gegner dran
        </Button>
      </>
    );
  } else {
    footer = (
      <>
        <Button variant="secondary" onClick={pass} sound={false}>
          Passen
        </Button>
        <Button variant="ghost" onClick={proposeDraw}>
          Remis?
        </Button>
      </>
    );
  }

  return (
    <GameFrame
      title="Tic Tac Toe"
      onExit={onExit}
      class="tictactoe-frame"
      right={
        run.hist.length > 0 && phase !== 'intro' ? (
          <IconButton label="Letzten Zug zurücknehmen" onClick={undo}>
            <IconUndo />
          </IconButton>
        ) : undefined
      }
      top={<Scoreboard sides={sides} scores={{ [sides[0].id]: wins[0], [sides[1].id]: wins[1] }} active={active === null ? null : sides[active].id} />}
      footer={footer}
    >
      <div class="tictactoe-stage">
        <div class="tictactoe-strip">{strip}</div>

        {def.extra && (
          <div class="tictactoe-extra" key={'x' + def.seed}>
            <span class="tictactoe-extra__lead">Zusatzregel</span>
            <span class="tictactoe-extra__icon">
              <CritIcon db={db} c={def.extra} size={22} />
            </span>
            <span class="tictactoe-extra__label">nur {db.label(def.extra)}</span>
          </div>
        )}

        <div class={`tictactoe-board is-${phase}`} key={'b' + def.seed}>
          <div class="tictactoe-corner">
            <span class="tictactoe-corner__lead">{isDecider ? 'Final' : 'Grid'}</span>
            <span class="tictactoe-corner__no">{isDecider ? '!' : run.no}</span>
            {!isDecider && <span class="tictactoe-corner__of">von {total}</span>}
          </div>
          {def.cols.map((c, k) => (
            <CritHead db={db} c={c} variant="tile" delay={phase === 'intro' ? 120 + k * 110 : 0} />
          ))}
          {def.rows.map((rc, r) => (
            <>
              <CritHead db={db} c={rc} variant="tile" delay={phase === 'intro' ? 450 + r * 110 : 0} />
              {[0, 1, 2].map((c) => {
                const i = r * 3 + c;
                const cell = run.cells[i];
                const own = cell.owner;
                const isLine = run.line?.includes(i);
                const cls = [
                  'tictactoe-cell',
                  own !== null ? 'is-owned' : '',
                  own !== null && run.claimed === i ? 'is-fresh' : '',
                  run.missed === i ? 'is-missed' : '',
                  ask === i || verdict?.cell === i ? 'is-picked' : '',
                  isLine ? 'is-line' : '',
                  phase === 'play' && own === null && !verdict ? 'is-open' : ''
                ].join(' ');
                const style =
                  own !== null
                    ? { ['--oc' as string]: colors[own].color, ['--oi' as string]: colors[own].ink }
                    : { ['--oc' as string]: colors[run.turn].color };
                return (
                  <button
                    type="button"
                    class={cls}
                    style={style}
                    key={`${i}-${own ?? 'x'}-${run.missed === i ? run.turnNo : ''}`}
                    onClick={() => tapCell(i)}
                    aria-label={`${cellName(i)}: ${taskOf(i)}${cell.name ? ', ' + cell.name : ''}`}
                  >
                    {own !== null && (
                      <>
                        <span class="tictactoe-cell__mark" aria-hidden="true">
                          {own === 0 ? (
                            <svg viewBox="0 0 40 40">
                              <path d="M9 9l22 22M31 9L9 31" />
                            </svg>
                          ) : (
                            <svg viewBox="0 0 40 40">
                              <circle cx="20" cy="20" r="12.5" />
                            </svg>
                          )}
                        </span>
                        <NameTag name={cell.name ?? ''} />
                      </>
                    )}
                    {own === null && examples && (
                      <span class="tictactoe-cell__sol">
                        {examples[i].length ? examples[i].map((n) => <span>{n}</span>) : <em>keiner bekannt</em>}
                      </span>
                    )}
                  </button>
                );
              })}
            </>
          ))}
          {run.line && lineFrom && lineTo && (
            <div class="tictactoe-board__lines">
              <ChalkLine w={3} h={3} from={lineFrom} to={lineTo} />
            </div>
          )}
        </div>
      </div>

      {ask !== null && phase === 'play' && (
        <AnswerOverlay
          db={db}
          side={activeSide}
          color={colors[run.turn].color}
          crits={critsOf(ask)}
          hints={hintCtx}
          where={cellName(ask)}
          exclude={run.used}
          timer={timer}
          onPick={(p) => onAnswer(ask, p)}
          onCancel={() => setAsk(null)}
        />
      )}
      {solFor !== null && (
        <SolutionsSheet
          db={db}
          crits={critsOf(solFor)}
          used={run.used}
          named={run.cells[solFor].owner !== null ? { name: run.cells[solFor].name ?? '', side: sides[run.cells[solFor].owner!], color: colors[run.cells[solFor].owner!].color } : null}
          onClose={() => setSolFor(null)}
        />
      )}
    </GameFrame>
  );
}

function NameTag({ name }: { name: string }) {
  const last = shortName(name);
  const first = name.length > last.length ? name.slice(0, name.length - last.length).trim() : '';
  const fit = last.length > 11 ? 'xs' : last.length > 8 ? 's' : 'm';
  return (
    <span class="tictactoe-cell__name">
      {first && <span class="tictactoe-cell__first">{first}</span>}
      <span class={`tictactoe-cell__last is-${fit}`}>{last}</span>
    </span>
  );
}
