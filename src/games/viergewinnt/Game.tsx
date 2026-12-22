// Vier gewinnt – Raster-Duell mit Schwerkraft. Besitzer: Spiele-Agent „Raster“.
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
  Segmented,
  Spinner,
  burstConfetti,
  confirm,
  flash,
  initials,
  refereeCheck,
  useCountdown,
  hintContextOf,
  type PlayerPick
} from '@/ui';
import { critKey, fitsAll, makeVgGrid, newSeed, type Difficulty, type GridDef, type VgKind } from '../tictactoe/grid';
import { AnswerOverlay, ChalkLine, CritChip, CritHead, IconUndo, SolutionsSheet, TurnStrip, boardColors, critShort, shortName } from '../tictactoe/parts';
import './viergewinnt.css';

const W = 7;
const H = 6;
type Phase = 'intro' | 'play' | 'over';

interface Cell {
  owner: number | null;
  name?: string;
  pid?: string;
}
interface Dbl {
  side: number;
  left: number;
}
interface Snap {
  cells: Cell[];
  turn: number;
  used: string[];
  miss: number;
  dbl: Dbl | null;
}
interface Run {
  no: number;
  def: GridDef & { kind: VgKind };
  starter: number;
  cells: Cell[];
  turn: number;
  used: string[];
  miss: number;
  dbl: Dbl | null;
  hist: Snap[];
  turnNo: number;
  line?: number[];
  winner?: number | null;
  drawReason?: string;
  dropped?: number;
  missed?: number;
}

const KINDS: { value: VgKind; label: string }[] = [
  { value: 'nation', label: '× Nation' },
  { value: 'liga', label: '× Liga' },
  { value: 'verein', label: '× Verein' }
];
const DIRS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1]
];

function findLine(cells: Cell[], side: number): number[] | undefined {
  for (let r = 0; r < H; r++)
    for (let c = 0; c < W; c++) {
      if (cells[r * W + c].owner !== side) continue;
      for (const [dr, dc] of DIRS) {
        const line = [r * W + c];
        let rr = r + dr;
        let cc = c + dc;
        while (rr >= 0 && rr < H && cc >= 0 && cc < W && cells[rr * W + cc].owner === side) {
          line.push(rr * W + cc);
          rr += dr;
          cc += dc;
        }
        if (line.length >= 4) return line;
      }
    }
  return undefined;
}

function fourStillPossible(cells: Cell[]): boolean {
  for (let r = 0; r < H; r++)
    for (let c = 0; c < W; c++)
      for (const [dr, dc] of DIRS) {
        const er = r + dr * 3;
        const ec = c + dc * 3;
        if (er < 0 || er >= H || ec < 0 || ec >= W) continue;
        const owners = new Set<number>();
        for (let k = 0; k < 4; k++) {
          const o = cells[(r + dr * k) * W + c + dc * k].owner;
          if (o !== null) owners.add(o);
        }
        if (owners.size < 2) return true;
      }
  return false;
}

function targetRow(cells: Cell[], col: number): number {
  for (let r = H - 1; r >= 0; r--) if (cells[r * W + col].owner === null) return r;
  return -1;
}

export default function Game(props: GameProps) {
  const db = useDb();
  if (!db) {
    return (
      <GameFrame title="Vier gewinnt" onExit={props.onExit}>
        <div class="viergewinnt-loading">
          <Spinner label="Datenbank lädt …" />
        </div>
      </GameFrame>
    );
  }
  return <VierGewinnt {...props} db={db} />;
}

function VierGewinnt({ sides, settings, onExit, onFinish, db }: GameProps & { db: FootballDb }) {
  const total = Number(settings.grids ?? 3) || 3;
  const difficulty = (settings.schwierigkeit as Difficulty) ?? 'mittel';
  const kindSetting = String(settings.gridart ?? 'wechsel');
  const gravity = settings.schwerkraft !== false;
  const timerSec = Number(settings.timer ?? 0) || 0;
  const colors = useMemo(() => boardColors(sides), [sides]);
  const usedKeys = useRef<string[]>([]);

  const kindFor = (no: number): VgKind => (kindSetting === 'wechsel' ? (['nation', 'liga', 'verein'] as VgKind[])[(no - 1) % 3] : (kindSetting as VgKind));
  const makeRun = (no: number, starter: number, kind = kindFor(no)): Run => {
    const def = makeVgGrid(db, { seed: newSeed(), difficulty, kind, avoid: usedKeys.current });
    return { no, def, starter, cells: Array.from({ length: W * H }, () => ({ owner: null })), turn: starter, used: [], miss: 0, dbl: null, hist: [], turnNo: 0 };
  };

  const [results, setResults] = useState<(number | null)[]>([]);
  const [run, setRun] = useState<Run>(() => makeRun(1, Math.random() < 0.5 ? 0 : 1));
  const [kind, setKind] = useState<VgKind>(run.def.kind);
  const [phase, setPhase] = useState<Phase>('intro');
  const [ask, setAsk] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<{ cell: number; pick: PlayerPick } | null>(null);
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
  const critsOf = (i: number): Criterion[] => [def.cols[i % W], def.rows[Math.floor(i / W)]];
  const taskOf = (i: number) => critsOf(i).map((c) => critShort(db, c)).join(' × ');
  const cellName = (i: number) => `Spalte ${(i % W) + 1} · Reihe ${H - Math.floor(i / W)}`;

  useEffect(() => {
    if (phase === 'intro') {
      sfx.drumroll(0.7);
      const t = setTimeout(() => sfx.reveal(), 720);
      return () => clearTimeout(t);
    }
  }, [phase, run.def.seed]);

  const wins = sides.map((_, i) => results.filter((r) => r === i).length + (run.winner === i ? 1 : 0));

  /* ----- Zeit ----- */
  const timerRunning = timerSec > 0 && phase === 'play' && !verdict && !busy;
  const left = useCountdown(timerSec || 1, timerRunning, () => onTimeUp(), `${run.def.seed}-${run.turnNo}`);
  const timer = timerSec > 0 && phase === 'play' ? { left, total: timerSec } : null;

  /* ----- Züge ----- */
  const snap = (r: Run): Snap => ({ cells: r.cells.map((c) => ({ ...c })), turn: r.turn, used: r.used.slice(), miss: r.miss, dbl: r.dbl ? { ...r.dbl } : null });

  const endGrid = (r: Run, winner: number | null, line?: number[], reason?: string): Run => {
    setPhase('over');
    setAsk(null);
    setVerdict(null);
    if (winner !== null) {
      setTimeout(() => {
        sfx.fanfare();
        burstConfetti([colors[winner].color, '#eef5ef', '#ffd23f']);
      }, 700);
    } else sfx.finalWhistle();
    return { ...r, winner, line, drawReason: reason };
  };

  const claim = (i: number, name: string, pid?: string) => {
    flash('richtig', shortName(name));
    setTimeout(() => sfx.card(), 380);
    const r0 = runRef.current;
    const r: Run = { ...r0, hist: [...r0.hist, snap(r0)], miss: 0, dropped: i, missed: undefined };
    r.cells = r0.cells.map((c, k) => (k === i ? { owner: r0.turn, name, pid } : c));
    r.used = [...r0.used, pid ?? 'n:' + normalize(name)];
    const line = findLine(r.cells, r0.turn);
    if (line) return update(endGrid(r, r0.turn, line));
    if (r.cells.every((c) => c.owner !== null)) return update(endGrid(r, null, undefined, 'Brett voll'));
    if (!fourStillPossible(r.cells)) return update(endGrid(r, null, undefined, 'Keine Viererreihe mehr möglich'));
    // Doppelzug läuft weiter?
    if (r0.dbl && r0.dbl.side === r0.turn && r0.dbl.left > 1) return update({ ...r, dbl: { side: r0.turn, left: r0.dbl.left - 1 }, turnNo: r0.turnNo + 1 });
    update({ ...r, dbl: null, turn: 1 - r0.turn, turnNo: r0.turnNo + 1 });
  };

  const miss = (i: number | null, text?: string, kind: 'falsch' | 'info' | 'zeit' | 'none' = 'falsch') => {
    if (kind !== 'none') flash(kind, text, { sound: kind !== 'info' });
    if (kind === 'info') sfx.shortWhistle();
    const r0 = runRef.current;
    const inDouble = !!r0.dbl && r0.dbl.side === r0.turn;
    const other = 1 - r0.turn;
    const r: Run = {
      ...r0,
      hist: [...r0.hist, snap(r0)],
      miss: r0.miss + 1,
      turn: other,
      dbl: inDouble ? null : { side: other, left: 2 },
      turnNo: r0.turnNo + 1,
      missed: i ?? undefined,
      dropped: undefined
    };
    update(r);
    setTimeout(async () => {
      if (r.miss >= 4) {
        const ok = await confirm({
          title: 'Keiner kommt weiter',
          message: 'Beide Seiten haben zweimal nacheinander nichts gefunden. Grid als Unentschieden werten?',
          ok: 'Unentschieden',
          cancel: 'Weiterspielen'
        });
        const cur = runRef.current;
        if (cur.winner !== undefined) return;
        update(ok ? endGrid(cur, null, undefined, 'Keiner kam weiter') : { ...cur, miss: 0 });
      } else if (!inDouble) {
        sfx.card();
        flash('info', `Doppelzug: ${sides[other].name}`, { sound: false });
      }
    }, kind === 'none' ? 150 : 1150);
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
    if (run.used.includes('n:' + normalize(pick.text))) return miss(i, 'Schon genannt');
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
    update({ ...r0, ...sn, hist: r0.hist.slice(0, -1), winner: undefined, line: undefined, drawReason: undefined, turnNo: r0.turnNo + 1, dropped: undefined, missed: undefined });
    setPhase('play');
    flash('info', 'Rückgängig', { sound: false });
  };

  const tapCol = (col: number) => {
    if (phase !== 'play' || verdict || busy) return;
    const r = targetRow(run.cells, col);
    if (r < 0) {
      sfx.wrong();
      flash('info', 'Spalte ist voll', { sound: false });
      return;
    }
    sfx.select();
    setAsk(r * W + col);
  };

  const tapCell = (i: number) => {
    if (phase === 'over' || run.cells[i].owner !== null) {
      sfx.select();
      setSolFor(i);
      return;
    }
    if (phase !== 'play' || verdict || busy) return;
    sfx.select();
    setAsk(i);
  };

  /* ----- Serie ----- */
  const finishSeries = (all: (number | null)[]) => {
    const w = sides.map((_, i) => all.filter((r) => r === i).length);
    const winner = w[0] === w[1] ? null : w[0] > w[1] ? 0 : 1;
    const order = winner === 1 ? [1, 0] : [0, 1];
    sfx.finalWhistle();
    const zuNull = winner !== null && w[1 - winner] === 0 && all.length > 1;
    onFinish({
      winners: winner === null ? [] : [sides[winner].id],
      ranking: order.map((i) => ({ sideId: sides[i].id, score: w[i] })),
      headline: winner === null ? `${w[0]}:${w[1]} – Remis!` : `${w[winner]}:${w[1 - winner]} in Grids`,
      detail: zuNull ? `${sides[1 - winner!].name} verliert zu null – ab unter den Tisch! (nur Spaß)` : `${all.length} Grid${all.length === 1 ? '' : 's'} gespielt.`
    });
  };

  const goNext = (forceEnd = false) => {
    const all = [...results, run.winner ?? null];
    setResults(all);
    if (forceEnd || all.length >= total) return finishSeries(all);
    usedKeys.current = [...usedKeys.current, ...def.rows.map(critKey), ...def.cols.map(critKey)];
    let starter = 1 - run.starter;
    for (let k = all.length - 1; k >= 0; k--) {
      const w = all[k];
      if (w !== null) {
        starter = 1 - w;
        break;
      }
    }
    const next = makeRun(run.no + 1, starter);
    update(next);
    setKind(next.def.kind);
    setPhase('intro');
    setSolFor(null);
  };

  const reroll = (k = kind) => {
    const next = makeRun(run.no, run.starter, k);
    update(next);
    setKind(k);
  };

  /* ----- Ansicht ----- */
  const activeSide = sides[run.turn];
  const target = ask;
  const dblBadge = run.dbl && run.dbl.side === run.turn && phase === 'play' ? <span class="viergewinnt-dbl">Doppelzug {3 - run.dbl.left}/2</span> : null;

  let strip;
  if (phase === 'intro') {
    const starter = sides[run.starter];
    strip = (
      <div class="viergewinnt-intro" key={'i' + def.seed}>
        <div class="viergewinnt-intro__no">
          <span>Grid</span>
          <b>
            {run.no}/{total}
          </b>
        </div>
        <div class="viergewinnt-intro__text">
          <p class="viergewinnt-intro__start" style={{ ['--sc' as string]: colors[run.starter].color }}>
            <i /> {starter.name} beginnt
          </p>
          <p class="viergewinnt-intro__hint">{run.no === 1 ? 'Unten ist es am leichtesten, nach oben wird es schwerer.' : `${starter.name} darf sich das Grid aussuchen.`}</p>
          {def.note && <p class="viergewinnt-intro__note">{def.note}</p>}
        </div>
      </div>
    );
  } else if (phase === 'over') {
    const w = run.winner;
    strip = (
      <div class={`viergewinnt-result${w == null ? ' is-draw' : ''}`} style={{ ['--sc' as string]: w != null ? colors[w].color : 'var(--kreide-3)' }} key="o">
        <div class="viergewinnt-result__main">
          <span class="viergewinnt-result__lead">{w == null ? run.drawReason ?? 'Kein Sieger' : 'Vier in einer Reihe'}</span>
          <span class="viergewinnt-result__head">{w == null ? 'Unentschieden' : `Grid an ${sides[w].name}`}</span>
          <span class="viergewinnt-result__hint">Tippe ein Feld: alle Lösungen</span>
        </div>
        <div class="viergewinnt-result__score">
          <b>{wins[0]}</b>
          <span>:</span>
          <b>{wins[1]}</b>
        </div>
      </div>
    );
  } else if (verdict) {
    const p = verdict.pick.player!;
    strip = (
      <div class="viergewinnt-verdict" key="v">
        <p class="viergewinnt-verdict__head">
          <b>{p.name}</b> passt laut Datenbank nicht
        </p>
        <div class="viergewinnt-verdict__checks">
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
        badge={dblBadge}
        hint={activeSide.players.length > 1 ? undefined : gravity ? 'Tippe eine Spalte – der Stein fällt nach unten' : 'Tippe ein freies Feld'}
        timer={timer}
      />
    );
  }

  let footer;
  if (phase === 'intro') {
    footer = (
      <>
        <Button variant="secondary" icon={<IconShuffle />} onClick={() => reroll()}>
          Anderes Grid
        </Button>
        <Button
          sound={false}
          onClick={() => {
            sfx.whistle();
            setPhase('play');
          }}
        >
          Anpfiff
        </Button>
      </>
    );
  } else if (phase === 'over') {
    const played = results.length + 1;
    const last = played >= total;
    const w0 = wins[0];
    const w1 = wins[1];
    const decided = !last && Math.abs(w0 - w1) > total - played;
    footer = last ? (
      <Button onClick={() => goNext()}>Siegerehrung</Button>
    ) : (
      <>
        <Button variant="ghost" onClick={() => goNext(true)}>
          {decided ? 'Jetzt beenden' : 'Serie beenden'}
        </Button>
        <Button onClick={() => goNext()}>Nächstes Grid</Button>
      </>
    );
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
        <Button variant="secondary" sound={false} onClick={() => miss(null, 'Gepasst', 'info')}>
          Passen
        </Button>
        <Button variant="ghost" onClick={proposeDraw}>
          Remis?
        </Button>
      </>
    );
  }

  const lineEnds = run.line ? ([run.line[0], run.line[run.line.length - 1]].map((i) => [i % W, Math.floor(i / W)]) as [number, number][]) : null;
  const ghost = target !== null && phase === 'play' ? target : verdict?.cell ?? null;

  return (
    <GameFrame
      title="Vier gewinnt"
      onExit={onExit}
      right={
        run.hist.length > 0 && phase !== 'intro' ? (
          <IconButton label="Letzten Zug zurücknehmen" onClick={undo}>
            <IconUndo />
          </IconButton>
        ) : undefined
      }
      top={<Scoreboard sides={sides} scores={{ [sides[0].id]: wins[0], [sides[1].id]: wins[1] }} active={phase === 'play' ? activeSide.id : null} />}
      footer={footer}
    >
      <div class="viergewinnt-stage">
        <div class="viergewinnt-strip">{strip}</div>
        {phase === 'intro' && (
          <div class="viergewinnt-kind">
            <Segmented value={kind} options={KINDS} onChange={(k) => reroll(k)} />
          </div>
        )}

        <div class={`viergewinnt-wrap is-${phase}`} key={'w' + def.seed}>
          <div class="viergewinnt-corner" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M12 4v13M6 12l6 6 6-6" />
            </svg>
          </div>
          <div class="viergewinnt-cols">
            {def.cols.map((c, k) => (
              <CritHead db={db} c={c} variant="col" delay={phase === 'intro' ? 100 + k * 80 : 0} onClick={gravity ? () => tapCol(k) : undefined} />
            ))}
          </div>
          <div class="viergewinnt-rows">
            {def.rows.map((c, k) => (
              <CritHead db={db} c={c} variant="row" delay={phase === 'intro' ? 700 + (H - 1 - k) * 80 : 0} />
            ))}
          </div>

          <div class="viergewinnt-board">
            <div class="viergewinnt-stones">
              {run.cells.map((cell, i) => {
                const r = Math.floor(i / W);
                if (cell.owner === null) {
                  if (ghost === i)
                    return (
                      <div class="viergewinnt-slot" key={'g' + i}>
                        <span class="viergewinnt-stone is-ghost" style={{ ['--oc' as string]: colors[run.turn].color }} />
                      </div>
                    );
                  return <div class="viergewinnt-slot" key={'e' + i} />;
                }
                const o = cell.owner;
                const fresh = run.dropped === i;
                return (
                  <div class="viergewinnt-slot" key={'s' + i}>
                    <span
                      class={`viergewinnt-stone${fresh ? (gravity ? ' is-drop' : ' is-pop') : ''}`}
                      style={{ ['--oc' as string]: colors[o].color, ['--oi' as string]: colors[o].ink, ['--fall' as string]: r + 1, ['--dur' as string]: `${0.34 + r * 0.06}s` }}
                    >
                      {initials(cell.name ?? '')}
                    </span>
                  </div>
                );
              })}
            </div>
            <svg class="viergewinnt-face" viewBox={`0 0 ${W * 10} ${H * 10}`} preserveAspectRatio="none" aria-hidden="true">
              <path fill-rule="evenodd" d={FACE} />
              <path d={RINGS} class="viergewinnt-face__rings" />
            </svg>
            <div class="viergewinnt-marks">
              {run.cells.map((_, i) => (
                <span
                  class={`viergewinnt-mark${ghost === i ? ' is-target' : ''}${run.line?.includes(i) ? ' is-line' : ''}${run.missed === i ? ' is-missed' : ''}`}
                  key={i + '-' + run.turnNo}
                />
              ))}
            </div>
            {lineEnds && (
              <div class="viergewinnt-lines">
                <ChalkLine w={W} h={H} from={lineEnds[0]} to={lineEnds[1]} />
              </div>
            )}
            <div class={`viergewinnt-hits${gravity && phase !== 'over' ? ' is-cols' : ''}`}>
              {gravity && phase !== 'over'
                ? Array.from({ length: W }, (_, c) => (
                    <button type="button" class="viergewinnt-hit" aria-label={`Spalte ${c + 1}: ${critShort(db, def.cols[c])}`} onClick={() => tapCol(c)} disabled={phase !== 'play'} />
                  ))
                : run.cells.map((cell, i) => (
                    <button
                      type="button"
                      class="viergewinnt-hit"
                      aria-label={`${cellName(i)}: ${taskOf(i)}${cell.name ? ', ' + cell.name : ''}`}
                      onClick={() => tapCell(i)}
                      disabled={phase === 'intro'}
                    />
                  ))}
            </div>
          </div>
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

/* Brett-Front: Rechteck mit 42 Löchern (Einheiten: 10 pro Feld) */
const HOLE = 3.75;
function circle(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
}
const HOLES: string[] = [];
for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) HOLES.push(circle(c * 10 + 5, r * 10 + 5, HOLE));
const FACE = `M0 0H${W * 10}V${H * 10}H0z` + HOLES.join('');
const RINGS = HOLES.join('');
