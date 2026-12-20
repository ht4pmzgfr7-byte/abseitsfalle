// Die Runde sagt – Spiel. Besitzer: Spiele-Agent "communitysagt".
// Ablauf: geheime Umfrage reihum → Moderator fasst Antworten zusammen → Board raten (3 Leben, Punkte = Prozent).
import './communitysagt.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { sfx } from '@/core/audio';
import { sample, shuffle } from '@/core/random';
import type { GameProps, Player } from '@/core/types';
import { normalize, useDb } from '@/data';
import {
  Button,
  Crest,
  Flag,
  GameFrame,
  IconBack,
  IconClose,
  IconPlus,
  Jersey,
  PassDevice,
  Scoreboard,
  Sheet,
  Spinner,
  TextField,
  burstConfetti,
  flash
} from '@/ui';
import { HINTS, QUESTIONS, type Question } from './content';

interface Answer {
  key: string;
  label: string;
  names: string[];
}
interface Group {
  key: string;
  label: string;
  names: string[];
  voters: string[];
}
interface Entry extends Group {
  pct: number;
}
type Phase =
  | { k: 'intro' }
  | { k: 'surveyPass'; p: number }
  | { k: 'survey'; p: number; q: number }
  | { k: 'boardIntro' }
  | { k: 'modPass' }
  | { k: 'merge' }
  | { k: 'play' }
  | { k: 'end' };
type Responses = Record<number, Record<string, Answer[]>>;

const LIVES = 3;

/* ---------- Zusammenfassen ---------- */

function lev(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

function similar(x: Group, y: Group): boolean {
  const kx = x.key[0];
  if (kx !== 't' && kx === y.key[0]) return false; // zwei verschiedene DB-Einträge
  for (const a0 of x.names)
    for (const b0 of y.names) {
      const a = normalize(a0);
      const b = normalize(b0);
      if (!a || !b) continue;
      if (a === b) return true;
      const ta = a.split(' ');
      const tb = b.split(' ');
      const sub = (s: string[], t: string[]) => s.every((w) => w.length >= 3 && t.includes(w));
      if (sub(ta, tb) || sub(tb, ta)) return true;
      const L = Math.max(a.length, b.length);
      const max = L >= 9 ? 2 : L >= 5 ? 1 : 0;
      if (max && Math.abs(a.length - b.length) <= max && lev(a, b) <= max) return true;
    }
  return false;
}

function mergeInto(groups: Group[], aKey: string, bKey: string): Group[] {
  const a = groups.find((g) => g.key === aKey);
  const b = groups.find((g) => g.key === bKey);
  if (!a || !b || a === b) return groups;
  const m: Group = { ...a, names: [...a.names, ...b.names], voters: [...new Set([...a.voters, ...b.voters])] };
  return groups.filter((g) => g.key !== bKey).map((g) => (g.key === aKey ? m : g));
}

function buildGroups(resp: Record<string, Answer[]>): Group[] {
  const map = new Map<string, Group>();
  for (const [pid, list] of Object.entries(resp))
    for (const a of list) {
      let g = map.get(a.key);
      if (!g) map.set(a.key, (g = { key: a.key, label: a.label, names: [...a.names], voters: [] }));
      if (!g.voters.includes(pid)) g.voters.push(pid);
    }
  let groups = [...map.values()];
  // Freitext, der exakt einem Datenbank-Eintrag entspricht → automatisch zusammen
  for (const t of groups.filter((g) => g.key.startsWith('t:'))) {
    const n = t.key.slice(2);
    const target = groups.find((g) => !g.key.startsWith('t:') && g.names.some((x) => normalize(x) === n));
    if (target) groups = mergeInto(groups, target.key, t.key);
  }
  return groups;
}

function buildBoard(groups: Group[]): { board: Entry[]; rest: Entry[] } {
  const total = groups.reduce((s, g) => s + g.voters.length, 0) || 1;
  const sorted = shuffle(groups).sort((a, b) => b.voters.length - a.voters.length);
  const multi = sorted.filter((g) => g.voters.length >= 2);
  const chosen = multi.length >= 5 ? multi.slice(0, 8) : sorted.slice(0, 8);
  const toE = (g: Group): Entry => ({ ...g, pct: Math.max(1, Math.round((100 * g.voters.length) / total)) });
  return { board: chosen.map(toE), rest: sorted.filter((g) => !chosen.includes(g)).map(toE) };
}

/* ---------- Spiel ---------- */

export default function Game({ sides, players, settings, onExit, onFinish }: GameProps) {
  const N = sides.length;
  const perSide = Math.max(1, Number(settings.fragen) || 2);
  const maxA = Math.max(1, Math.min(3, Number(settings.antworten) || 3));
  const total = N * perSide;
  const questions = useMemo<Question[]>(() => sample(QUESTIONS, total), []);

  const [phase, setPhase] = useState<Phase>({ k: 'intro' });
  const [resp, setResp] = useState<Responses>({});
  const [b, setB] = useState(0);
  const [results, setResults] = useState<Record<number, { side: string; pts: number }>>({});
  const [ask, setAsk] = useState(false);

  // Merge-Zustand
  const [groups, setGroups] = useState<Group[]>([]);
  const [undoG, setUndoG] = useState<Group[][]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [sel, setSel] = useState<string | null>(null);

  // Board-Zustand
  const [board, setBoard] = useState<Entry[]>([]);
  const [rest, setRest] = useState<Entry[]>([]);
  const [found, setFound] = useState<boolean[]>([]);
  const [lives, setLives] = useState(LIVES);
  const [log, setLog] = useState<(number | 'miss')[]>([]);
  const [sheet, setSheet] = useState(false);
  const [locked, setLocked] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const scores = useMemo(() => {
    const s: Record<string, number> = Object.fromEntries(sides.map((x) => [x.id, 0]));
    for (const r of Object.values(results)) s[r.side] = (s[r.side] ?? 0) + r.pts;
    return s;
  }, [results]);

  const round = Math.floor(b / N);
  const guesser = sides[b % N];
  const modSide = sides[(b + 1) % N];
  const moderator: Player = modSide.players[round % Math.max(1, modSide.players.length)] ?? players[0];
  const question = questions[b];
  const boardPts = board.reduce((s, e, i) => s + (found[i] ? e.pct : 0), 0);

  /* ----- Umfrage ----- */
  if (phase.k === 'intro')
    return (
      <GameFrame
        title="Die Runde sagt"
        onExit={onExit}
        top={<Scoreboard sides={sides} scores={scores} />}
        footer={
          <Button size="lg" onClick={() => setPhase({ k: 'surveyPass', p: 0 })}>
            Umfrage starten
          </Button>
        }
      >
        <div class="communitysagt-intro">
          <p class="communitysagt-kicker">Schritt 1 von 2</p>
          <h2 class="communitysagt-h">Die geheime Umfrage</h2>
          <p class="communitysagt-p">
            Das Handy geht reihum. Jeder beantwortet geheim <b>{total} Fragen</b> mit bis zu <b>{maxA} Antworten</b>. Daraus entstehen eure Boards.
          </p>
          <ol class="communitysagt-steps">
            <li>Antworten tippen – Spieler und Vereine kommen aus der Datenbank.</li>
            <li>Pro Board moderiert jemand und fasst gleiche Antworten zusammen.</li>
            <li>Dann wird geraten: Treffer bringen so viele Punkte, wie Prozent der Runde das genannt haben. Drei Fehlversuche, dann ist Schluss.</li>
          </ol>
          <div class="communitysagt-roster">
            {players.map((p) => (
              <span class="communitysagt-roster__p">
                <Jersey color={p.color} color2={p.color2} kit={p.kit} size={30} />
                {p.name}
              </span>
            ))}
          </div>
          {players.length < 4 && <p class="communitysagt-warn">Tipp: Ab vier Leuten wird es richtig spannend – mit weniger stehen viele Einzelnennungen auf dem Board.</p>}
        </div>
      </GameFrame>
    );

  if (phase.k === 'surveyPass') {
    const p = players[phase.p];
    return (
      <PassDevice
        to={p}
        hint={`Nur du schaust. ${total} Fragen, je bis zu ${maxA} Antworten.`}
        onReady={() => {
          sfx.whistle();
          setPhase({ k: 'survey', p: phase.p, q: 0 });
        }}
      />
    );
  }

  if (phase.k === 'survey') {
    const p = players[phase.p];
    const q = questions[phase.q];
    const mine = resp[phase.q]?.[p.id] ?? [];
    const setMine = (list: Answer[]) => setResp((r) => ({ ...r, [phase.q]: { ...(r[phase.q] ?? {}), [p.id]: list } }));
    const last = phase.q === total - 1;
    const next = () => {
      if (!last) return setPhase({ k: 'survey', p: phase.p, q: phase.q + 1 });
      sfx.card();
      if (phase.p + 1 < players.length) setPhase({ k: 'surveyPass', p: phase.p + 1 });
      else {
        sfx.fanfare();
        setB(0);
        setPhase({ k: 'boardIntro' });
      }
    };
    return (
      <GameFrame
        title="Umfrage"
        onExit={onExit}
        footer={
          <>
            <Button variant="secondary" disabled={phase.q === 0} onClick={() => setPhase({ k: 'survey', p: phase.p, q: phase.q - 1 })}>
              Zurück
            </Button>
            <Button onClick={next}>{last ? 'Fertig' : mine.length ? 'Weiter' : 'Überspringen'}</Button>
          </>
        }
      >
        <div class="communitysagt-survey">
          <div class="communitysagt-progress">
            <span>
              <Jersey color={p.color} color2={p.color2} kit={p.kit} size={22} /> Nur {p.name}
            </span>
            <span>
              Frage {phase.q + 1} / {total}
            </span>
          </div>
          <div class="communitysagt-bar">
            <i style={{ width: `${((phase.q + 1) / total) * 100}%` }} />
          </div>
          <div class="communitysagt-qcard" key={phase.q}>
            <span class="communitysagt-qcard__lead">Wir fragen dich</span>
            <h2>{q.q}</h2>
            {q.note && <p>{q.note}</p>}
          </div>
          <ul class="communitysagt-slots">
            {Array.from({ length: maxA }, (_, i) => {
              const a = mine[i];
              if (a)
                return (
                  <li class="communitysagt-slot is-filled" key={a.key}>
                    <span class="communitysagt-slot__n">{i + 1}</span>
                    <span class="communitysagt-slot__t">{a.label}</span>
                    <button
                      type="button"
                      class="communitysagt-slot__x"
                      aria-label={`${a.label} entfernen`}
                      onClick={() => {
                        sfx.tap();
                        setMine(mine.filter((x) => x.key !== a.key));
                      }}
                    >
                      <IconClose size={18} />
                    </button>
                  </li>
                );
              const first = i === mine.length;
              return (
                <li key={'e' + i}>
                  <button
                    type="button"
                    class={`communitysagt-slot is-empty${first ? ' is-next' : ''}`}
                    disabled={!first}
                    onClick={() => {
                      sfx.tap();
                      setAsk(true);
                    }}
                  >
                    <span class="communitysagt-slot__n">{i + 1}</span>
                    <span class="communitysagt-slot__t">{first ? (i === 0 ? 'Antwort eingeben' : 'Noch eine Antwort?') : '—'}</span>
                    {first && <IconPlus size={20} />}
                  </button>
                </li>
              );
            })}
          </ul>
          <p class="communitysagt-hint">Ehrlich antworten – es zählt die Meinung der Runde.</p>
        </div>
        {ask && (
          <AnswerInput
            question={q}
            exclude={mine.map((a) => a.key)}
            onClose={() => setAsk(false)}
            onPick={(a) => {
              setAsk(false);
              sfx.select();
              setMine([...mine, a].slice(0, maxA));
            }}
          />
        )}
      </GameFrame>
    );
  }

  /* ----- Boards ----- */
  const startMerge = () => {
    const g = buildGroups(resp[b] ?? {});
    setGroups(g);
    setUndoG([]);
    setDismissed([]);
    setSel(null);
    setPhase({ k: 'merge' });
  };

  const startPlay = () => {
    const { board: bd, rest: rs } = buildBoard(groups);
    setBoard(bd);
    setRest(rs);
    setFound(bd.map(() => false));
    setLives(LIVES);
    setLog([]);
    setSheet(false);
    setLocked(false);
    sfx.whistle();
    if (!bd.length) {
      setResults((r) => ({ ...r, [b]: { side: guesser.id, pts: 0 } }));
      setPhase({ k: 'end' });
      return;
    }
    setPhase({ k: 'play' });
  };

  const endBoard = (f: boolean[], allFound: boolean) => {
    setLocked(true);
    later(() => {
      const pts = board.reduce((s, e, i) => s + (f[i] ? e.pct : 0), 0);
      setResults((r) => ({ ...r, [b]: { side: guesser.id, pts } }));
      setLocked(false);
      setPhase({ k: 'end' });
      const hidden = f.filter((x) => !x).length;
      for (let i = 0; i < hidden; i++) later(() => sfx.reveal(), 350 + i * 380);
      if (allFound) burstConfetti([guesser.color, guesser.color2]);
    }, 1100);
  };

  const hit = (i: number) => {
    if (locked || found[i]) return;
    setSheet(false);
    const f = found.map((x, j) => x || j === i);
    setFound(f);
    setLog([...log, i]);
    sfx.correct();
    later(() => sfx.points(), 380);
    if (f.every(Boolean)) {
      later(() => flash('tor', 'Alles abgeräumt!'), 500);
      endBoard(f, true);
    }
  };

  const miss = (e?: Entry) => {
    if (locked) return;
    setSheet(false);
    const l = lives - 1;
    setLives(l);
    setLog([...log, 'miss']);
    flash('falsch', e ? `Zu selten (${e.voters.length}×)` : 'Nicht dabei');
    if (l <= 0) {
      later(() => sfx.buzzer(), 600);
      endBoard(found, false);
    }
  };

  const undo = () => {
    const last = log[log.length - 1];
    if (last === undefined || locked) return;
    sfx.tap();
    setLog(log.slice(0, -1));
    if (last === 'miss') setLives(lives + 1);
    else setFound(found.map((x, j) => (j === last ? false : x)));
  };

  const nextBoard = () => {
    if (b + 1 < total) {
      setB(b + 1);
      sfx.card();
      setPhase({ k: 'boardIntro' });
      return;
    }
    sfx.finalWhistle();
    const max = Math.max(...sides.map((s) => scores[s.id]));
    const winners = sides.filter((s) => scores[s.id] === max).map((s) => s.id);
    const ranking = [...sides].sort((x, y) => scores[y.id] - scores[x.id]).map((s) => ({ sideId: s.id, score: scores[s.id] }));
    const w = sides.find((s) => s.id === winners[0])!;
    onFinish({
      winners: winners.length === N ? [] : winners,
      ranking,
      headline: winners.length === 1 ? `${w.name} kennt die Runde am besten!` : 'Gleichstand an der Spitze!',
      detail: `${max} Punkte aus ${perSide} ${perSide === 1 ? 'Board' : 'Boards'}.`
    });
  };

  const top = <Scoreboard sides={sides} scores={scores} active={guesser.id} />;

  if (phase.k === 'boardIntro')
    return (
      <GameFrame
        title="Die Runde sagt"
        onExit={onExit}
        top={top}
        footer={
          <Button size="lg" onClick={() => setPhase({ k: 'modPass' })}>
            Handy an {moderator.name}
          </Button>
        }
      >
        <div class="communitysagt-intro">
          <p class="communitysagt-kicker">
            Board {b + 1} von {total}
          </p>
          <div class="communitysagt-qcard is-big" key={b}>
            <span class="communitysagt-qcard__lead">Wir haben die Runde gefragt</span>
            <h2>{question.q}</h2>
          </div>
          <div class="communitysagt-duo">
            <div>
              <Jersey color={guesser.color} color2={guesser.color2} kit={guesser.kit} size={54} />
              <b>{guesser.name}</b>
              <small>{guesser.players.length > 1 ? 'raten' : 'rät'}</small>
            </div>
            <div>
              <Jersey color={moderator.color} color2={moderator.color2} kit={moderator.kit} size={54} />
              <b>{moderator.name}</b>
              <small>moderiert</small>
            </div>
          </div>
          <p class="communitysagt-p">
            {moderator.name} sieht gleich die Antworten der Runde und hält sie geheim. Treffer = Prozent als Punkte, {LIVES} Fehlversuche.
          </p>
        </div>
      </GameFrame>
    );

  if (phase.k === 'modPass')
    return <PassDevice to={moderator} hint={`Du moderierst. ${guesser.name} darf nicht aufs Handy schauen.`} onReady={startMerge} />;

  if (phase.k === 'merge') {
    const suggestion = (() => {
      for (let i = 0; i < groups.length; i++)
        for (let j = i + 1; j < groups.length; j++) {
          const id = [groups[i].key, groups[j].key].sort().join('|');
          if (!dismissed.includes(id) && similar(groups[i], groups[j])) return { a: groups[i], b: groups[j], id };
        }
      return null;
    })();
    const doMerge = (aKey: string, bKey: string) => {
      setUndoG([...undoG, groups]);
      setGroups(mergeInto(groups, aKey, bKey));
      setSel(null);
      sfx.select();
    };
    const sorted = [...groups].sort((x, y) => y.voters.length - x.voters.length || x.label.localeCompare(y.label));
    const sum = groups.reduce((s, g) => s + g.voters.length, 0);
    return (
      <GameFrame
        title="Moderation"
        onExit={onExit}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={!undoG.length}
              onClick={() => {
                setGroups(undoG[undoG.length - 1]);
                setUndoG(undoG.slice(0, -1));
                setSel(null);
              }}
            >
              Rückgängig
            </Button>
            <Button onClick={startPlay}>Board bauen</Button>
          </>
        }
      >
        <div class="communitysagt-merge">
          <p class="communitysagt-secret">
            Nur <b>{moderator.name}</b> schaut
          </p>
          <h2 class="communitysagt-mq">{question.q}</h2>
          <p class="communitysagt-hint">
            {Object.keys(resp[b] ?? {}).length} Leute · {sum} Nennungen. Fasse gleiche Antworten zusammen.
          </p>
          {suggestion && (
            <div class="communitysagt-sugg" key={suggestion.id}>
              <span class="communitysagt-sugg__lead">Gleiche Antwort?</span>
              <div class="communitysagt-sugg__pair">
                <span>
                  {suggestion.a.label} <small>{suggestion.a.voters.length}×</small>
                </span>
                <b>=</b>
                <span>
                  {suggestion.b.label} <small>{suggestion.b.voters.length}×</small>
                </span>
              </div>
              <div class="communitysagt-sugg__btns">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setDismissed([...dismissed, suggestion.id])}
                >
                  Verschieden
                </Button>
                <Button
                  variant="ok"
                  size="sm"
                  onClick={() => {
                    const keepA =
                      suggestion.a.voters.length > suggestion.b.voters.length ||
                      (suggestion.a.voters.length === suggestion.b.voters.length && !suggestion.a.key.startsWith('t:'));
                    if (keepA) doMerge(suggestion.a.key, suggestion.b.key);
                    else doMerge(suggestion.b.key, suggestion.a.key);
                  }}
                >
                  Zusammen
                </Button>
              </div>
            </div>
          )}
          <p class="communitysagt-hint">{sel ? 'Jetzt die Antwort antippen, die dazugehört.' : 'Zwei Antworten nacheinander antippen = zusammenfassen.'}</p>
          <div class="communitysagt-chips">
            {sorted.map((g) => (
              <button
                type="button"
                key={g.key}
                class={`communitysagt-chip${sel === g.key ? ' is-sel' : ''}${g.voters.length > 1 ? ' is-multi' : ''}`}
                onClick={() => {
                  if (!sel) {
                    sfx.tap();
                    setSel(g.key);
                  } else if (sel === g.key) {
                    sfx.tap();
                    setSel(null);
                  } else doMerge(sel, g.key);
                }}
              >
                {g.label}
                <small>{g.voters.length}×</small>
              </button>
            ))}
            {!groups.length && <p class="communitysagt-hint">Keine Antworten zu dieser Frage.</p>}
          </div>
        </div>
      </GameFrame>
    );
  }

  // play + end
  const ending = phase.k === 'end';
  const maxPct = board[0]?.pct || 1;
  const left = board.length <= 4 ? board : board.slice(0, 4);
  const right = board.length <= 4 ? [] : board.slice(4);
  let hiddenOrder = 0;
  const tile = (e: Entry, i: number) => {
    const isOpen = found[i] || ending;
    const delay = ending && !found[i] ? hiddenOrder++ : 0;
    return (
      <div
        class={`communitysagt-tile${isOpen ? ' is-open' : ''}${found[i] ? ' is-found' : ending ? ' is-missed' : ''}`}
        style={{ ['--d' as string]: `${0.35 + delay * 0.38}s`, ['--sc' as string]: guesser.color }}
        key={e.key}
      >
        <div class="communitysagt-tile__in">
          <div class="communitysagt-tile__front">
            <b>{i + 1}</b>
          </div>
          <div class="communitysagt-tile__back">
            <i class="communitysagt-tile__bar" style={{ width: `${(e.pct / maxPct) * 100}%` }} />
            <span class="communitysagt-tile__rank">{i + 1}</span>
            <span class="communitysagt-tile__label">{e.label}</span>
            <span class="communitysagt-tile__pct">{e.pct}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <GameFrame
      title="Die Runde sagt"
      onExit={onExit}
      top={top}
      right={
        !ending && log.length > 0 ? (
          <button type="button" class="ui-iconbtn" aria-label="Rückgängig" title="Rückgängig" onClick={undo}>
            <IconBack />
          </button>
        ) : undefined
      }
      footer={
        ending ? (
          <Button size="lg" onClick={nextBoard}>
            {b + 1 < total ? 'Nächstes Board' : 'Zum Endstand'}
          </Button>
        ) : (
          <>
            <Button variant="danger" disabled={locked} onClick={() => miss()}>
              Nicht dabei
            </Button>
            <Button
              disabled={locked}
              onClick={() => {
                sfx.card();
                setSheet(true);
              }}
            >
              Treffer …
            </Button>
          </>
        )
      }
    >
      <div class="communitysagt-play">
        <div class="communitysagt-status">
          <span class="communitysagt-status__who">
            <Jersey color={guesser.color} color2={guesser.color2} kit={guesser.kit} size={26} />
            {guesser.name}
          </span>
          <span class="communitysagt-lives" aria-label={`${lives} Leben`}>
            {Array.from({ length: LIVES }, (_, i) => (i < lives ? <Ball key={'b' + i} /> : <span key={'c' + i} class="communitysagt-card" />))}
          </span>
          <span class="communitysagt-status__pts">
            <b>{ending ? results[b]?.pts ?? boardPts : boardPts}</b> Pkt.
          </span>
        </div>
        <h2 class="communitysagt-mq">{question.q}</h2>
        {board.length ? (
          <div class={`communitysagt-board${right.length ? '' : ' is-single'}`}>
            <div class="communitysagt-col">{left.map((e, i) => tile(e, i))}</div>
            {right.length > 0 && <div class="communitysagt-col">{right.map((e, i) => tile(e, i + 4))}</div>}
          </div>
        ) : (
          <p class="communitysagt-hint">Zu dieser Frage gab es keine Antworten – weiter geht’s.</p>
        )}
        {ending && (
          <div class="communitysagt-endinfo">
            <p class="communitysagt-endinfo__sum">
              +{results[b]?.pts ?? 0} für {guesser.name}
            </p>
            {rest.length > 0 && (
              <p class="communitysagt-hint">
                Knapp daneben: {rest.slice(0, 4).map((e) => `${e.label} (${e.voters.length}×)`).join(' · ')}
              </p>
            )}
          </div>
        )}
        {!ending && <p class="communitysagt-hint">{moderator.name} hält das Handy. Antwort von {guesser.name} unter „Treffer …“ suchen.</p>}
      </div>
      <Sheet open={sheet} title="Spickzettel – nur Moderation" onClose={() => setSheet(false)} tall>
        <ul class="communitysagt-list">
          {board.map((e, i) => (
            <li>
              <button type="button" class="communitysagt-li" disabled={found[i]} onClick={() => hit(i)}>
                <span class="communitysagt-li__rank">{i + 1}</span>
                <span class="communitysagt-li__label">{e.label}</span>
                <span class="communitysagt-li__pct">{found[i] ? '✓' : `${e.pct} %`}</span>
              </button>
            </li>
          ))}
        </ul>
        {rest.length > 0 && (
          <>
            <p class="communitysagt-li__head">Genannt, aber zu selten (zählt als Fehler)</p>
            <ul class="communitysagt-list">
              {rest.map((e) => (
                <li>
                  <button type="button" class="communitysagt-li is-rare" onClick={() => miss(e)}>
                    <span class="communitysagt-li__label">{e.label}</span>
                    <span class="communitysagt-li__pct">{e.voters.length}×</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <div class="communitysagt-li__foot">
          <Button variant="danger" block onClick={() => miss()}>
            Nicht auf dem Board
          </Button>
        </div>
      </Sheet>
    </GameFrame>
  );
}

function Ball() {
  return (
    <svg class="communitysagt-ball" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#eef5ef" stroke="#0b2620" stroke-width="1.2" />
      <path d="M12 7.2l3.6 2.6-1.4 4.2H9.8L8.4 9.8z" fill="#0b2620" />
      <path d="M12 7.2V2.6M15.6 9.8l4.3-1.5M14.2 14l2.7 3.7M9.8 14l-2.7 3.7M8.4 9.8L4.1 8.3" stroke="#0b2620" stroke-width="1.2" />
    </svg>
  );
}

/* ---------- Antwort-Eingabe (Vollbild, mit Datenbank-Vorschlägen) ---------- */

function AnswerInput({
  question,
  exclude,
  onPick,
  onClose
}: {
  question: Question;
  exclude: string[];
  onPick: (a: Answer) => void;
  onClose: () => void;
}) {
  const db = useDb();
  const [q, setQ] = useState('');
  const inputEl = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    const t = setTimeout(() => inputEl.current?.focus(), 30);
    return () => clearTimeout(t);
  }, []);
  const nq = normalize(q);
  const ex = new Set(exclude);
  type Hit = { a: Answer; sub?: string; flag?: string; crest?: { name: string; short: string; colors: [string, string]; id: string } };
  const hits: Hit[] = useMemo(() => {
    if (question.type === 'text') {
      const list = HINTS[question.hints ?? 'land'] ?? [];
      return list
        .filter((h) => !nq || normalize(h).includes(nq))
        .slice(0, nq ? 8 : 40)
        .map((h) => ({ a: { key: 't:' + normalize(h), label: h, names: [h] } }));
    }
    if (!db || nq.length < 2) return [];
    if (question.type === 'player')
      return db.searchPlayers(q, { limit: 7 }).map((p) => ({
        a: { key: 'p:' + p.id, label: p.name, names: [p.name, ...p.aliases] },
        sub: db.clubsOf(p).slice(-2).map((c) => c.short || c.name).join(' → '),
        flag: p.nations[0]
      }));
    return db.searchClubs(q, { limit: 7 }).map((c) => ({
      a: { key: 'c:' + c.id, label: c.name, names: [c.name, c.short, ...c.aliases].filter(Boolean) },
      sub: db.nationName(c.country),
      crest: { name: c.name, short: c.short, colors: c.colors, id: c.id }
    }));
  }, [db, nq, question]);
  const free = q.trim();
  const freeKey = 't:' + nq;
  return (
    <div class="communitysagt-ask" role="dialog" aria-modal="true">
      <div class="communitysagt-ask__head">
        <h2>{question.q}</h2>
        <button type="button" class="ui-iconbtn" aria-label="Abbrechen" onClick={onClose}>
          <IconClose />
        </button>
      </div>
      <TextField
        value={q}
        onInput={setQ}
        inputRef={(el) => (inputEl.current = el)}
        maxLength={48}
        placeholder={question.type === 'player' ? 'Name eintippen …' : question.type === 'club' ? 'Verein eintippen …' : 'Antwort eintippen …'}
        onEnter={() => {
          const h = hits.find((x) => !ex.has(x.a.key));
          if (h) onPick(h.a);
          else if (free.length >= 2 && !ex.has(freeKey)) onPick({ key: freeKey, label: free, names: [free] });
        }}
      />
      {!db && question.type !== 'text' && <Spinner label="Datenbank lädt …" />}
      <ul class="communitysagt-ask__list">
        {hits.map((h) => {
          const used = ex.has(h.a.key);
          return (
            <li key={h.a.key}>
              <button type="button" class="communitysagt-ask__hit" disabled={used} onClick={() => onPick(h.a)}>
                {h.flag && <Flag code={h.flag} size={16} />}
                {h.crest && <Crest {...h.crest} size={28} />}
                <span>
                  <b>{h.a.label}</b>
                  {(used || h.sub) && <small>{used ? 'schon genannt' : h.sub}</small>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {free.length >= 2 && !hits.some((h) => normalize(h.a.label) === nq) && (
        <button type="button" class="communitysagt-ask__free" disabled={ex.has(freeKey)} onClick={() => onPick({ key: freeKey, label: free, names: [free] })}>
          <IconPlus size={18} /> „{free}“ übernehmen
        </button>
      )}
    </div>
  );
}

