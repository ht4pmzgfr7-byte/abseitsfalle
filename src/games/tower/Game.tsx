// Fußball-Tower – geheime Kategorie erraten, Turm bauen. Besitzer: Spiele-Agent "tower".
import './tower.css';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { GameProps, Side } from '@/core/types';
import { sfx } from '@/core/audio';
import { normalize, useDb } from '@/data';
import type { FootballDb, PlayerRec, Position } from '@/data';
import {
  askClub,
  askPlayer,
  askText,
  burstConfetti,
  Button,
  confirm,
  flash,
  Flag,
  GameFrame,
  IconButton,
  IconShuffle,
  PassDevice,
  Scoreboard,
  Segmented,
  Spinner
} from '@/ui';
import {
  buildPools,
  catKey,
  catLabel,
  KINDS,
  QUESTIONS,
  startOptions,
  suggest,
  testCat,
  topicsOf,
  type Block,
  type BlockKind,
  type Cat,
  type Pools,
  type Topic
} from './cats';

interface Floor {
  name: string;
  key: string;
}
interface SideRound {
  secret: Cat | null;
  /** Startspieler, den dieser Spieler dem Gegner gibt */
  start: PlayerRec | null;
  /** Turm dieses Spielers (gebaut aus der Kategorie des Gegners) */
  floors: Floor[];
  extra: string[];
  no: string[];
  tested: string[];
  guesses: number;
  asked: { t: Topic; a: boolean }[];
  wrong: string[];
}
interface Last {
  tower: number;
  name: string;
  key: string;
  yes: boolean;
}
type Priv = { name: string; key: string; tower: number; override?: boolean; passed?: boolean };

const fresh = (): SideRound => ({ secret: null, start: null, floors: [], extra: [], no: [], tested: [], guesses: 0, asked: [], wrong: [] });
const MAXF = 4;

export default function Game({ sides, settings, onExit, onFinish }: GameProps) {
  const db = useDb();
  const target = Number(settings.ziel ?? 15) || 15;
  const catPts = Number(settings.katpunkte ?? 1) || 1;
  const [pools, setPools] = useState<Pools | null>(null);
  useEffect(() => {
    if (!db || pools) return;
    const t = setTimeout(() => setPools(buildPools(db)), 30);
    return () => clearTimeout(t);
  }, [db]);

  const [round, setRound] = useState(1);
  const [st, setSt] = useState<SideRound[]>([fresh(), fresh()]);
  const [points, setPoints] = useState<number[]>([0, 0]);
  const [phase, setPhase] = useState<'setup' | 'play' | 'end'>('setup');
  const [setupIdx, setSetupIdx] = useState(0);
  const [setupPassed, setSetupPassed] = useState(false);
  const [turn, setTurn] = useState(0);
  const [turnPassed, setTurnPassed] = useState(true);
  const [priv, setPriv] = useState<Priv | null>(null);
  const [guess, setGuess] = useState<null | 'question' | 'build'>(null);
  const [last, setLast] = useState<Last | null>(null);
  const [winner, setWinner] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const roundStarter = (round - 1) % 2;
  const setupSide = (roundStarter + setupIdx) % 2;

  if (!db || !pools) {
    return (
      <GameFrame title="Fußball-Tower" onExit={onExit}>
        <Spinner label="Kategorien werden gemauert …" />
      </GameFrame>
    );
  }

  const upd = (i: number, f: (s: SideRound) => SideRound) => setSt((a) => a.map((s, j) => (j === i ? f(s) : s)));
  const addPts = (i: number, d: number) => setPoints((p) => p.map((v, j) => (j === i ? v + d : v)));

  const nextTurn = () => {
    setTurn((t) => 1 - t);
    sfx.card();
  };

  /* ---------- Antwort anwenden ---------- */
  const apply = (me: number, name: string, key: string, yes: boolean) => {
    const s = st[me];
    let full = false;
    if (yes) {
      if (s.floors.length < MAXF) {
        full = s.floors.length + 1 === MAXF;
        upd(me, (x) => ({ ...x, tested: [...x.tested, key], floors: [...x.floors, { name, key }] }));
        addPts(me, 1);
        flash('richtig', 'Ja!');
      } else {
        upd(me, (x) => ({ ...x, tested: [...x.tested, key], extra: [...x.extra, name] }));
        flash('richtig', 'Ja – ohne Punkt');
      }
    } else {
      upd(me, (x) => ({ ...x, tested: [...x.tested, key], no: [...x.no, name] }));
      flash('falsch', 'Nein');
    }
    setLast({ tower: me, name, key, yes });
    if (full) {
      setTimeout(async () => {
        sfx.fanfare();
        const go = await confirm({ title: 'Turm steht!', message: 'Willst du jetzt die Kategorie raten? Der erste Tipp geht ohne Frage.', ok: 'Jetzt raten', cancel: 'Später' });
        if (go) setGuess('build');
        else nextTurn();
      }, 1150);
    } else nextTurn();
  };

  const testPlayer = async () => {
    const me = turn;
    const opp = 1 - me;
    setBusy(true);
    const r = await askPlayer({
      title: 'Darf ich … haben?',
      subtitle: `${sides[me].name} fragt ${sides[opp].name}`,
      exclude: [...st[me].tested.filter((k) => !k.startsWith('n:')), st[opp].start?.id ?? ''],
      // Die Kategorie ist für den Fragenden geheim – Hinweise dienen nur dazu, Namensvetter zu erkennen
      context: {}
    });
    setBusy(false);
    if (!r) return;
    const key = r.player?.id ?? 'n:' + normalize(r.text);
    if (st[me].tested.includes(key) || key === st[opp].start?.id) {
      flash('falsch', 'Schon gefragt');
      return;
    }
    sfx.drumroll(0.6);
    if (r.player) {
      const yes = testCat(db, st[opp].secret!, r.player);
      setTimeout(() => apply(me, r.player!.name, key, yes), 650);
    } else setPriv({ name: r.text, key, tower: me });
  };

  /** Einspruch: Besitzer korrigiert die automatische Antwort. */
  const flip = (l: Last) => {
    const i = l.tower;
    if (l.yes) {
      const wasFloor = st[i].floors.some((f) => f.key === l.key);
      upd(i, (x) => ({ ...x, floors: x.floors.filter((f) => f.key !== l.key), extra: x.extra.filter((n) => n !== l.name), no: [...x.no, l.name] }));
      if (wasFloor) addPts(i, -1);
    } else {
      const room = st[i].floors.length < MAXF;
      upd(i, (x) => ({
        ...x,
        no: x.no.filter((n) => n !== l.name),
        floors: room ? [...x.floors, { name: l.name, key: l.key }] : x.floors,
        extra: room ? x.extra : [...x.extra, l.name]
      }));
      if (room) addPts(i, 1);
    }
    setLast({ ...l, yes: !l.yes });
    flash(l.yes ? 'falsch' : 'richtig', 'Korrigiert');
  };

  /* ---------- Raten ---------- */
  const startGuess = () => {
    setGuess(st[turn].guesses === 0 ? 'build' : 'question');
  };
  const askQuestion = (t: Topic) => {
    const opp = 1 - turn;
    const a = topicsOf(st[opp].secret!).has(t);
    upd(turn, (x) => ({ ...x, asked: [...x.asked, { t, a }] }));
    flash(a ? 'richtig' : 'falsch', a ? 'Ja' : 'Nein');
    setTimeout(() => setGuess('build'), 900);
  };
  const resolveGuess = async (blocks: Block[] | null, text?: string) => {
    const me = turn;
    const opp = 1 - me;
    let ok: boolean;
    let label: string;
    if (blocks) {
      ok = catKey({ blocks }) === catKey(st[opp].secret!);
      label = catLabel(db, { blocks });
    } else {
      label = text ?? '';
      ok = await confirm({
        title: `${sides[opp].name} entscheidet`,
        message: `Tipp: „${label}“. Ist das deine Kategorie? Gemeint sein muss das Gleiche.`,
        ok: 'Richtig',
        cancel: 'Falsch'
      });
    }
    setGuess(null);
    if (ok) {
      addPts(me, catPts);
      setWinner(me);
      flash('tor', 'Kategorie geknackt!');
      burstConfetti([sides[me].color, sides[me].color2]);
      setTimeout(() => setPhase('end'), 1200);
    } else {
      upd(me, (x) => ({ ...x, guesses: x.guesses + 1, wrong: [...x.wrong, label] }));
      flash('falsch', 'Leider nicht');
      nextTurn();
    }
  };

  const giveUp = async () => {
    const ok = await confirm({ title: 'Runde auflösen?', message: 'Beide Kategorien werden gezeigt. Niemand bekommt den Kategorie-Punkt.', ok: 'Auflösen', danger: true });
    if (!ok) return;
    setWinner(null);
    sfx.reveal();
    setPhase('end');
  };

  const nextRound = () => {
    const max = Math.max(...points);
    if (max >= target && points[0] !== points[1]) {
      sfx.finalWhistle();
      const w = points[0] > points[1] ? 0 : 1;
      onFinish({
        winners: [sides[w].id],
        ranking: [w, 1 - w].map((i) => ({ sideId: sides[i].id, score: points[i] })),
        headline: `${sides[w].name} baut den höchsten Turm!`,
        detail: `${points[w]} : ${points[1 - w]} nach ${round} Runden`
      });
      return;
    }
    setRound((r) => r + 1);
    setSt([fresh(), fresh()]);
    setSetupIdx(0);
    setSetupPassed(false);
    setWinner(null);
    setLast(null);
    setPhase('setup');
  };

  /* ---------- Render ---------- */
  const top = <Scoreboard sides={sides} scores={{ [sides[0].id]: points[0], [sides[1].id]: points[1] }} active={phase === 'play' ? sides[turn].id : null} />;

  // Setup (geheim)
  if (phase === 'setup') {
    const s = sides[setupSide];
    if (!setupPassed) {
      return (
        <PassDevice
          to={s}
          hint={`Runde ${round}: Wähle geheim deine Kategorie. ${sides[1 - setupSide].name} schaut weg!`}
          onReady={() => setSetupPassed(true)}
        />
      );
    }
    return (
      <GameFrame title="Fußball-Tower" onExit={onExit} top={top}>
        <SetupView
          key={`${round}-${setupSide}`}
          db={db}
          pools={pools}
          side={s}
          opp={sides[1 - setupSide]}
          avoid={st[1 - setupSide].secret ? [catKey(st[1 - setupSide].secret!)] : []}
          onDone={(cat, start) => {
            upd(setupSide, (x) => ({ ...x, secret: cat, start }));
            sfx.select();
            if (setupIdx === 0) {
              setSetupIdx(1);
              setSetupPassed(false);
            } else {
              setTurn(roundStarter);
              setTurnPassed(false);
              setPhase('play');
            }
          }}
        />
      </GameFrame>
    );
  }

  // Private Entscheidung des Kategorie-Besitzers
  if (priv) {
    const owner = 1 - priv.tower;
    if (!priv.passed) {
      return <PassDevice to={sides[owner]} hint="Nur du schaust kurz auf deine Kategorie." onReady={() => setPriv({ ...priv, passed: true })} />;
    }
    return (
      <GameFrame title="Fußball-Tower" onExit={onExit}>
        <div class="tower-priv">
          <p class="tower-kicker">Deine geheime Kategorie</p>
          <h2 class="tower-priv__cat">{catLabel(db, st[owner].secret!)}</h2>
          <p class="tower-priv__q">
            Gehört <b>{priv.name}</b> dazu?
          </p>
          <div class="tower-priv__btns">
            <Button
              variant="danger"
              size="lg"
              onClick={() => {
                const p = priv;
                setPriv(null);
                if (p.override) {
                  if (last && last.yes) flip(last);
                } else apply(p.tower, p.name, p.key, false);
              }}
            >
              Nein
            </Button>
            <Button
              variant="ok"
              size="lg"
              onClick={() => {
                const p = priv;
                setPriv(null);
                if (p.override) {
                  if (last && !last.yes) flip(last);
                } else apply(p.tower, p.name, p.key, true);
              }}
            >
              Ja
            </Button>
          </div>
        </div>
      </GameFrame>
    );
  }

  // Spielzug: kurzer Übergabe-Hinweis (öffentlich)
  if (phase === 'play' && !turnPassed) {
    return <PassDevice to={sides[turn]} hint="Ihr beginnt die Runde. Das Handy liegt jetzt offen in der Mitte." onReady={() => setTurnPassed(true)} />;
  }

  const me = turn;
  const opp = 1 - me;
  const towers = (
    <div class="tower-duo">
      {[0, 1].map((i) => (
        <TowerView
          key={i}
          side={sides[i]}
          start={st[1 - i].start}
          floors={st[i].floors}
          active={phase === 'play' && i === turn}
          reveal={phase === 'end' ? catLabel(db, st[1 - i].secret!) : null}
          owner={sides[1 - i].name}
          won={winner === i}
        />
      ))}
    </div>
  );

  if (phase === 'end') {
    const over = Math.max(...points) >= target && points[0] !== points[1];
    return (
      <GameFrame
        title="Fußball-Tower"
        onExit={onExit}
        top={top}
        footer={
          <Button size="lg" onClick={nextRound}>
            {over ? 'Zum Ergebnis' : `Runde ${round + 1}`}
          </Button>
        }
      >
        <div class="tower-endhead">
          <p class="tower-kicker">Runde {round} · Auflösung</p>
          <h2>{winner !== null ? `${sides[winner].name} knackt die Kategorie!` : 'Runde aufgelöst'}</h2>
          <p>
            Ziel: {target} Punkte · Stand {points[0]} : {points[1]}
          </p>
        </div>
        {towers}
      </GameFrame>
    );
  }

  const full = st[me].floors.length >= MAXF;
  const lastOwner = last ? sides[1 - last.tower] : null;
  return (
    <GameFrame
      title="Fußball-Tower"
      onExit={onExit}
      top={top}
      right={
        <IconButton label="Runde auflösen" onClick={giveUp}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">
            <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
          </svg>
        </IconButton>
      }
      footer={
        <>
          <Button variant="secondary" disabled={!full || busy} onClick={startGuess}>
            Kategorie raten
          </Button>
          <Button size="lg" disabled={busy} onClick={testPlayer}>
            Spieler testen
          </Button>
        </>
      }
    >
      <div class="tower-turn" style={{ ['--sc' as string]: sides[me].color }}>
        <b>{sides[me].name}</b>
        <span>
          {full
            ? st[me].guesses === 0
              ? 'Turm voll – du darfst raten!'
              : 'Turm voll – Frage stellen und raten, oder weiter testen'
            : `fragt ${sides[opp].name}: „Darf ich … haben?“ · noch ${MAXF - st[me].floors.length} Etagen`}
        </span>
      </div>
      {towers}
      <div class="tower-notes">
        {[0, 1].map((i) => (
          <Notes key={i} s={st[i]} side={sides[i]} />
        ))}
      </div>
      {last && lastOwner && (
        <button type="button" class="tower-objection" onClick={() => (sfx.shortWhistle(), setPriv({ name: last.name, key: last.key, tower: last.tower, override: true }))}>
          Letzte Antwort zu „{last.name}“ war „{last.yes ? 'Ja' : 'Nein'}“ – Einspruch von {lastOwner.name}?
        </button>
      )}
      {guess === 'question' && (
        <QuestionSheet asked={st[me].asked} onPick={askQuestion} onClose={() => setGuess(null)} />
      )}
      {guess === 'build' && (
        <GuessBuilder db={db} pools={pools} title={`${sides[me].name} rät ${sides[opp].name}s Kategorie`} onCancel={() => setGuess(null)} onGuess={resolveGuess} />
      )}
    </GameFrame>
  );
}

/* ---------- Turm ---------- */

function TowerView({
  side,
  start,
  floors,
  active,
  reveal,
  owner,
  won
}: {
  side: Side;
  start: PlayerRec | null;
  floors: Floor[];
  active: boolean;
  reveal: string | null;
  owner: string;
  won: boolean;
}) {
  const slots = Array.from({ length: MAXF }, (_, i) => floors[i] ?? null);
  const full = floors.length >= MAXF;
  return (
    <div class={`tower-col${active ? ' is-active' : ''}${full ? ' is-full' : ''}`} style={{ ['--sc' as string]: side.color }}>
      <div class="tower-top" aria-hidden="true">
        <svg class="tower-flag" viewBox="0 0 30 30" width="34" height="34">
          <path d="M8 28V3" stroke="currentColor" stroke-width="2" />
          <path d="M8 3l16 5-16 6z" class="tower-flag__cloth" />
        </svg>
        <div class="tower-battle">
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
      <ol class="tower-stack">
        {[...slots].reverse().map((f, j) => {
          const i = MAXF - 1 - j;
          return (
            <li key={f ? f.key : 'e' + i} class={`tower-floor${f ? ' is-built' : ' is-empty'}`}>
              {f ? f.name : <span class="tower-floor__ghost">Etage {i + 2}</span>}
            </li>
          );
        })}
        <li class="tower-floor is-start">
          <small>Start</small>
          {start?.name ?? '…'}
        </li>
      </ol>
      <div class="tower-base">
        <b>{side.name}</b>
        <span>Kategorie von {owner}</span>
      </div>
      {reveal && <div class={`tower-reveal${won ? ' is-won' : ''}`}>{reveal}</div>}
    </div>
  );
}

function Notes({ s, side }: { s: SideRound; side: Side }) {
  if (!s.no.length && !s.asked.length && !s.wrong.length && !s.extra.length) return <div class="tower-note is-empty" />;
  return (
    <div class="tower-note" style={{ ['--sc' as string]: side.color }}>
      {s.no.length > 0 && (
        <p>
          <span class="tower-note__h">Nein</span>
          {s.no.map((n) => (
            <s class="tower-chip is-no">{n}</s>
          ))}
        </p>
      )}
      {s.extra.length > 0 && (
        <p>
          <span class="tower-note__h">Auch Ja</span>
          {s.extra.map((n) => (
            <span class="tower-chip is-yes">{n}</span>
          ))}
        </p>
      )}
      {s.asked.length > 0 && (
        <p>
          <span class="tower-note__h">Fragen</span>
          {s.asked.map((a) => (
            <span class={`tower-chip ${a.a ? 'is-yes' : 'is-no'}`}>
              {QUESTIONS.find((q) => q.t === a.t)?.q.replace('?', '')}: {a.a ? 'Ja' : 'Nein'}
            </span>
          ))}
        </p>
      )}
      {s.wrong.length > 0 && (
        <p>
          <span class="tower-note__h">Falsch geraten</span>
          {s.wrong.map((w) => (
            <s class="tower-chip is-no">{w}</s>
          ))}
        </p>
      )}
    </div>
  );
}

/* ---------- Setup ---------- */

const DIFF = [
  { value: '1', label: 'Leicht' },
  { value: '2', label: 'Mittel' },
  { value: '3', label: 'Schwer' }
];

function SetupView({
  db,
  pools,
  side,
  opp,
  avoid,
  onDone
}: {
  db: FootballDb;
  pools: Pools;
  side: Side;
  opp: Side;
  avoid: string[];
  onDone: (c: Cat, start: PlayerRec) => void;
}) {
  const [diff, setDiff] = useState('1');
  const [seed, setSeed] = useState(0);
  const [cat, setCat] = useState<Cat | null>(null);
  const [optSeed, setOptSeed] = useState(0);
  const sugg = useMemo(() => suggest(pools, Number(diff) as 1 | 2 | 3, 3, avoid), [diff, seed]);
  const opts = useMemo(() => (cat ? startOptions(db, pools, cat) : []), [cat, optSeed]);
  if (!cat) {
    return (
      <div class="tower-setup">
        <p class="tower-kicker">Geheim · nur {side.name}</p>
        <h2 class="tower-setup__h">Wähle deine Kategorie</h2>
        <p class="tower-setup__p">{opp.name} versucht, sie zu erraten, und baut dabei einen Turm aus passenden Spielern.</p>
        <Segmented value={diff} options={DIFF} onChange={(v) => setDiff(v)} />
        <div class="tower-setup__list">
          {sugg.map((c, i) => (
            <button type="button" key={catKey(c) + seed} class="tower-catcard" style={{ ['--d' as string]: `${i * 0.07}s` }} onClick={() => (sfx.select(), setCat(c))}>
              <b>{catLabel(db, c)}</b>
              <small>{c.count} passende Spieler in der Datenbank</small>
            </button>
          ))}
        </div>
        <Button variant="ghost" icon={<IconShuffle size={18} />} onClick={() => setSeed((s) => s + 1)}>
          Andere Vorschläge
        </Button>
      </div>
    );
  }
  return (
    <div class="tower-setup">
      <p class="tower-kicker">Geheim · nur {side.name}</p>
      <h2 class="tower-setup__h">{catLabel(db, cat)}</h2>
      <p class="tower-setup__p">
        Wähle den <b>Startspieler</b>, den {opp.name} als erste Etage bekommt. Gut getarnt = passt auch zu vielen anderen Kategorien.
      </p>
      <div class="tower-setup__list">
        {opts.map(({ p, cover }, i) => {
          const bars = cover >= 7 ? 3 : cover >= 3 ? 2 : 1;
          return (
            <button type="button" key={p.id} class="tower-catcard is-player" style={{ ['--d' as string]: `${i * 0.06}s` }} onClick={() => onDone(cat, p)}>
              <span class="tower-catcard__flags">
                {p.nations.slice(0, 2).map((n) => (
                  <Flag code={n} size={16} />
                ))}
              </span>
              <b>{p.name}</b>
              <span class={`tower-cover is-${bars}`} title="Tarnung">
                <i />
                <i />
                <i />
                <em>{bars === 3 ? 'gut getarnt' : bars === 2 ? 'mittel' : 'verrät viel'}</em>
              </span>
            </button>
          );
        })}
      </div>
      <div class="tower-setup__row">
        <Button variant="ghost" onClick={() => setCat(null)}>
          Zurück
        </Button>
        <Button variant="ghost" icon={<IconShuffle size={18} />} onClick={() => setOptSeed((s) => s + 1)}>
          Andere Spieler
        </Button>
      </div>
    </div>
  );
}

/* ---------- Fragen & Raten ---------- */

function QuestionSheet({ asked, onPick, onClose }: { asked: { t: Topic }[]; onPick: (t: Topic) => void; onClose: () => void }) {
  const done = new Set(asked.map((a) => a.t));
  return (
    <div class="tower-over" role="dialog" aria-modal="true">
      <div class="tower-over__head">
        <h2>Erst eine Ja/Nein-Frage</h2>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Abbrechen
        </Button>
      </div>
      <p class="tower-setup__p">Danach darfst du einmal raten.</p>
      <div class="tower-qlist">
        {QUESTIONS.map((q) => (
          <button type="button" class="tower-q" disabled={done.has(q.t)} onClick={() => (sfx.select(), onPick(q.t))}>
            {q.q}
          </button>
        ))}
      </div>
    </div>
  );
}

const POS: { v: Position; l: string }[] = [
  { v: 'TW', l: 'Torwart' },
  { v: 'AB', l: 'Abwehr' },
  { v: 'MF', l: 'Mittelfeld' },
  { v: 'ST', l: 'Sturm' }
];

function GuessBuilder({
  db,
  pools,
  title,
  onCancel,
  onGuess
}: {
  db: FootballDb;
  pools: Pools;
  title: string;
  onCancel: () => void;
  onGuess: (b: Block[] | null, text?: string) => void;
}) {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [kind, setKind] = useState<BlockKind | null>(null);
  const add = (b: Block) => {
    sfx.select();
    setBlocks((x) => [...x, b]);
    setKind(null);
  };
  const choose = async (k: BlockKind) => {
    sfx.tap();
    if (k === 'oneClub' || k === 'blOnly' || k === 'homeOnly') return add({ k } as Block);
    if (k === 'club') {
      const r = await askClub({ title: 'Welcher Verein?' });
      if (r?.club) add({ k: 'club', v: r.club.id });
      return;
    }
    if (k === 'mate') {
      const r = await askPlayer({ title: 'Mitspieler von …?', allowFree: false, context: {} });
      if (r?.player) add({ k: 'mate', v: r.player.id });
      return;
    }
    setKind(k);
  };
  const free = async () => {
    const t = await askText({ title: 'Kategorie in eigenen Worten', placeholder: 'z. B. Spieler mit Rückennummer 9', ok: 'Raten' });
    if (t) onGuess(null, t);
  };
  const opts: { label: string; b: Block; flag?: string }[] =
    kind === 'nation'
      ? pools.nations.map((v) => ({ label: db.nationName(v), b: { k: 'nation', v }, flag: v }))
      : kind === 'country'
        ? pools.countries.map((v) => ({ label: db.nationName(v), b: { k: 'country', v }, flag: v }))
        : kind === 'pos'
          ? POS.map((p) => ({ label: p.l, b: { k: 'pos', v: p.v } }))
          : kind === 'decade'
            ? [1960, 1970, 1980, 1990, 2000].map((v) => ({ label: `${v}–${v + 9}`, b: { k: 'decade', v } }))
            : kind === 'clubsMin'
              ? [5, 7].map((v) => ({ label: `mind. ${v} Vereine`, b: { k: 'clubsMin', v } }))
              : kind === 'capsMin'
                ? [50, 100].map((v) => ({ label: `mind. ${v} Länderspiele`, b: { k: 'capsMin', v } }))
                : [];
  return (
    <div class="tower-over" role="dialog" aria-modal="true">
      <div class="tower-over__head">
        <h2>{title}</h2>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Abbrechen
        </Button>
      </div>
      <div class="tower-guess">
        {blocks.length > 0 ? (
          <div class="tower-guess__now">
            {catLabel(db, { blocks })}
            <button type="button" class="tower-guess__x" aria-label="Zurücksetzen" onClick={() => (sfx.tap(), setBlocks([]))}>
              ✕
            </button>
          </div>
        ) : (
          <div class="tower-guess__now is-empty">Baue deinen Tipp aus Bausteinen</div>
        )}
      </div>
      {kind ? (
        <>
          <p class="tower-setup__p">{KINDS.find((x) => x.k === kind)?.label}</p>
          <div class="tower-opts">
            {opts.map((o) => (
              <button type="button" class="tower-opt" onClick={() => add(o.b)}>
                {o.flag && <Flag code={o.flag} size={18} />} {o.label}
              </button>
            ))}
          </div>
          <Button variant="ghost" onClick={() => setKind(null)}>
            Zurück
          </Button>
        </>
      ) : blocks.length < 2 ? (
        <>
          <p class="tower-setup__p">{blocks.length ? 'Zweite Bedingung dazu (optional):' : 'Worum geht es?'}</p>
          <div class="tower-opts">
            {KINDS.map((k) => (
              <button type="button" class="tower-opt" onClick={() => choose(k.k)}>
                {k.label}
              </button>
            ))}
          </div>
        </>
      ) : null}
      <div class="tower-over__foot">
        <Button variant="secondary" onClick={free}>
          Freitext
        </Button>
        <Button size="lg" disabled={!blocks.length} onClick={() => onGuess(blocks)}>
          Tipp abgeben
        </Button>
      </div>
    </div>
  );
}
