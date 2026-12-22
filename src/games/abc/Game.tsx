// Fußball-ABC. Besitzer: Spiele-Agent "abc".
import './abc.css';
import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import type { GameProps, Side } from '@/core/types';
import { sfx } from '@/core/audio';
import { load, save } from '@/core/storage';
import { pick, shuffle } from '@/core/random';
import { getDb, type FootballDb } from '@/data';
import {
  Button,
  Countdown,
  GameFrame,
  IconBack,
  IconButton,
  IconCheck,
  IconClose,
  Jersey,
  PassDevice,
  Scoreboard,
  burstConfetti,
  flash,
  useCountdown
} from '@/ui';
import { ALPHABET, CONTAINS_LETTERS, QUESTIONS, type AbcQuestion } from './content';
import { fitsLetter, isLetter, surname } from './names';

type Level = 'mix' | 'leicht' | 'schwer';
type St = 'open' | 'right' | 'wrong';
interface Slot {
  letter: string;
  q: AbcQuestion;
  st: St;
}
interface Turn {
  side: number;
  round: number;
  tiebreak?: boolean;
}

/* ---------- Fragen ziehen ---------- */

const USED_KEY = 'abc-used';
function generate(db: FootballDb | null, letter: string, contains: boolean, used: Set<string>, level: Level): AbcQuestion | null {
  if (!db) return null;
  const minFame = level === 'leicht' ? 55 : level === 'schwer' ? 20 : 35;
  const cands = db.players.filter((p) => {
    if (p.fame < minFame || used.has(p.id) || p.stints.length < 2 || !/\s/.test(p.name.trim())) return false;
    return fitsLetter(surname(p.name), letter, contains);
  });
  if (!cands.length) return null;
  cands.sort((a, b) => b.fame - a.fame);
  const p = pick(cands.slice(0, 30));
  used.add(p.id);
  const clubs = [...new Map(db.clubsOf(p).map((c) => [c.id, c])).values()].sort((a, b) => b.fame - a.fame).slice(0, 3);
  const pos = p.positions[0] ? db.positionName(p.positions[0], true) : 'Fußballer';
  const nat = p.nations[0] ? db.nationName(p.nations[0]) : '';
  let q = `${pos}${nat ? ` aus ${nat}` : ''}${p.born ? `, Jahrgang ${p.born}` : ''}.`;
  if (clubs.length) q += ` Stationen u. a.: ${clubs.map((c) => c.name).join(', ')}.`;
  // Gemeint ist immer der Nachname (inkl. Partikel wie „van der", „de"): wird in der Lösung ausdrücklich
  // als „Nachname: …" gezeigt – so ist klar, woher der Buchstabe kommt (Vorname/Zweitname zählen nicht).
  const sn = surname(p.name);
  const alt = p.aliases.filter((x) => x && x !== p.name && x !== sn).slice(0, 2);
  return { id: 'gen-' + p.id, letter, contains, hint: 'Nachname', d: 2, q, a: p.name, alt, surname: sn, gen: true };
}

class Picker {
  used = new Set<string>(load<string[]>(USED_KEY, []));
  game = new Set<string>();
  gen = new Set<string>();
  constructor(private level: Level) {}
  pick(letter: string): AbcQuestion {
    const bank = QUESTIONS.filter((q) => q.letter === letter);
    const fresh = bank.filter((q) => !this.used.has(q.id) && !this.game.has(q.id));
    const lv = this.level;
    const fit = fresh.filter((q) => lv === 'mix' || (lv === 'leicht' ? q.d <= 2 : q.d >= 2));
    let q: AbcQuestion | null = fit.length ? pick(fit) : fresh.length ? pick(fresh) : null;
    if (!q) q = generate(getDb(), letter, CONTAINS_LETTERS.has(letter), this.gen, lv);
    if (!q) {
      for (const b of bank) this.used.delete(b.id);
      const again = bank.filter((b) => !this.game.has(b.id));
      q = pick(again.length ? again : bank);
    }
    this.game.add(q.id);
    if (!q.gen) {
      this.used.add(q.id);
      save(USED_KEY, [...this.used]);
    }
    return q;
  }
}

/** Hebt den gesuchten Buchstaben im Text hervor (Akzente/Umlaute werden mitgezählt). */
function Hl({ text, letter }: { text: string; letter: string }) {
  return <>{[...text].map((ch) => (isLetter(ch, letter) ? <mark class="abc-hl">{ch}</mark> : ch))}</>;
}

const mmss = (s: number) => {
  const t = Math.ceil(Math.max(0, s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

/* ---------- Buchstabenring ---------- */

function Ring({
  slots,
  cur,
  passed,
  frac,
  children,
  mini
}: {
  slots: Slot[];
  cur: number;
  passed: Set<number>;
  frac: number;
  children?: ComponentChildren;
  mini?: boolean;
}) {
  const n = slots.length;
  const C = 2 * Math.PI * 35;
  const bs = n > 12 ? 9.4 : 15;
  return (
    <div class={`abc-ring${mini ? ' abc-ring--mini' : ''}`} style={{ ['--bs' as string]: bs }}>
      {!mini && (
        <svg class="abc-ring__clock" viewBox="0 0 100 100" aria-hidden="true">
          <circle class="abc-ring__track" cx="50" cy="50" r="35" />
          <circle
            class={`abc-ring__arc${frac < 0.12 ? ' is-urgent' : ''}`}
            cx="50"
            cy="50"
            r="35"
            stroke-dasharray={C}
            stroke-dashoffset={C * (1 - Math.max(0, Math.min(1, frac)))}
            transform="rotate(-90 50 50)"
          />
        </svg>
      )}
      {slots.map((s, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const skipped = s.st === 'open' && passed.has(i);
        return (
          <span
            key={i + s.st}
            class={`abc-ball abc-ball--${s.st}${i === cur ? ' is-cur' : ''}${skipped ? ' is-skipped' : ''}`}
            style={{ left: `${50 + 44 * Math.cos(a)}%`, top: `${50 + 44 * Math.sin(a)}%` }}
          >
            {s.letter}
          </span>
        );
      })}
      <div class="abc-ring__center">{children}</div>
    </div>
  );
}

/* ---------- Eine Runde (ein Alphabet) ---------- */

interface Snap {
  st: St[];
  queue: number[];
  pos: number;
  pass: number;
  last: boolean;
}

function RoundView({
  sides,
  scores,
  side,
  master,
  letters,
  seconds,
  picker,
  kulanz,
  label,
  onExit,
  onDone
}: {
  sides: Side[];
  scores: Record<string, number>;
  side: Side;
  master: Side;
  letters: string[];
  seconds: number;
  picker: Picker;
  kulanz: boolean;
  label: string;
  onExit: () => void;
  onDone: (right: number) => void;
}) {
  const [slots, setSlots] = useState<Slot[]>(() => letters.map((l) => ({ letter: l, q: picker.pick(l), st: 'open' as St })));
  const [queue, setQueue] = useState<number[]>(() => letters.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [pass, setPass] = useState(1);
  const [phase, setPhase] = useState<'ready' | 'count' | 'play' | 'pause' | 'review'>('ready');
  const [last, setLast] = useState(false);
  const [hist, setHist] = useState<Snap[]>([]);
  const [reason, setReason] = useState<'zeit' | 'fertig'>('fertig');

  const right = slots.filter((s) => s.st === 'right').length;
  const finish = (why: 'zeit' | 'fertig', sl: Slot[]) => {
    setReason(why);
    setPhase('review');
    if (why === 'fertig') {
      sfx.finalWhistle();
      if (sl.every((s) => s.st === 'right')) burstConfetti([side.color, side.color2]);
    }
  };
  const left = useCountdown(seconds, phase === 'play' && !last, () => {
    if (kulanz) {
      setLast(true);
      flash('zeit', 'Letzte Frage!');
    } else {
      flash('zeit');
      finish('zeit', slots);
    }
  });

  const cur = phase === 'play' ? queue[pos] : -1;
  const passed = new Set(phase === 'play' ? queue.slice(0, pos) : []);

  const answer = (kind: St | 'skip') => {
    if (phase !== 'play') return;
    const i = queue[pos];
    setHist((h) => [...h, { st: slots.map((s) => s.st), queue, pos, pass, last }]);
    const next = kind === 'skip' ? slots : slots.map((s, k) => (k === i ? { ...s, st: kind } : s));
    setSlots(next);
    if (kind === 'right') sfx.correct();
    else if (kind === 'wrong') sfx.wrong();
    else sfx.card();
    if (last) {
      sfx.finalWhistle();
      finish('zeit', next);
      return;
    }
    if (pos + 1 < queue.length) {
      setPos(pos + 1);
      return;
    }
    const open = next.map((s, k) => (s.st === 'open' ? k : -1)).filter((k) => k >= 0);
    if (!open.length) {
      finish('fertig', next);
      return;
    }
    setQueue(open);
    setPos(0);
    setPass(pass + 1);
    setPhase('pause');
    sfx.shortWhistle();
  };

  const undo = () => {
    const s = hist[hist.length - 1];
    if (!s) return;
    sfx.select();
    setHist(hist.slice(0, -1));
    setSlots(slots.map((x, i) => ({ ...x, st: s.st[i] })));
    setQueue(s.queue);
    setPos(s.pos);
    setPass(s.pass);
    setLast(s.last);
    setPhase('play');
  };

  const total = { ...scores, [side.id]: (scores[side.id] ?? 0) + right };
  const top = <Scoreboard sides={sides} scores={total} active={side.id} compact={sides.length > 2} />;
  const undoBtn =
    hist.length > 0 && (phase === 'play' || phase === 'pause' || phase === 'review') ? (
      <IconButton label="Rückgängig" onClick={undo}>
        <IconBack />
      </IconButton>
    ) : null;

  if (phase === 'ready' || phase === 'count') {
    return (
      <GameFrame
        title="Fußball-ABC"
        onExit={onExit}
        top={top}
        footer={
          <Button size="lg" onClick={() => setPhase('count')}>
            Uhr starten
          </Button>
        }
      >
        <div class="abc-ready">
          <p class="abc-kicker">{label}</p>
          <Jersey color={side.color} color2={side.color2} kit={side.kit} size={112} />
          <h2 class="abc-ready__name">{side.name}</h2>
          <p class="abc-ready__role">antwortet</p>
          <div class="abc-ready__card">
            <p>
              <b>{master.name}</b>, du bist Quizmaster. Lies Buchstabe und Frage laut vor – die Lösung siehst nur du.
            </p>
            <ul>
              <li>
                <b class="abc-ok">Richtig</b> gibt einen Punkt.
              </li>
              <li>
                <b class="abc-no">Falsch</b> schließt den Buchstaben.
              </li>
              <li>
                <b>Passe</b> – der Buchstabe kommt im nächsten Umlauf wieder.
              </li>
              {letters.some((l) => CONTAINS_LETTERS.has(l)) && (
                <li>
                  Bei <b>{letters.filter((l) => CONTAINS_LETTERS.has(l)).join(', ')}</b> muss der Buchstabe nur im Namen vorkommen – sag das beim Vorlesen dazu.
                </li>
              )}
            </ul>
            <p class="abc-ready__time">
              {letters.length} Buchstaben · {mmss(seconds)} Min.
            </p>
          </div>
        </div>
        {phase === 'count' && <Countdown label={`${side.name} antwortet`} onDone={() => setPhase('play')} />}
      </GameFrame>
    );
  }

  if (phase === 'review') {
    const miss = slots.filter((s) => s.st !== 'right');
    return (
      <GameFrame
        title="Fußball-ABC"
        onExit={onExit}
        top={top}
        right={undoBtn}
        footer={
          <Button size="lg" onClick={() => onDone(right)}>
            Weiter
          </Button>
        }
      >
        <div class="abc-review">
          <p class="abc-kicker">{reason === 'zeit' ? 'Zeit abgelaufen' : 'Alle Buchstaben gespielt'}</p>
          <div class="abc-review__head">
            <Ring slots={slots} cur={-1} passed={new Set()} frac={0} mini>
              <span class="abc-review__num">{right}</span>
              <span class="abc-review__of">von {slots.length}</span>
            </Ring>
            <div>
              <h2 class="abc-review__name">{side.name}</h2>
              <p class="abc-review__sub">
                {right === slots.length ? 'Perfekte Runde!' : right >= slots.length * 0.7 ? 'Starke Runde!' : right >= slots.length * 0.5 ? 'Solide.' : 'Da geht noch was.'}
              </p>
            </div>
          </div>
          {miss.length > 0 && <h3 class="abc-review__h">Auflösung</h3>}
          <ol class="abc-review__list">
            {miss.map((s, i) => (
              <li class="abc-review__item" style={{ animationDelay: `${Math.min(i, 12) * 60}ms` }}>
                <span class={`abc-ball abc-ball--${s.st} abc-ball--static`}>{s.letter}</span>
                <div>
                  <p class="abc-review__q">{s.q.q}</p>
                  <p class="abc-review__a">{s.q.a}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </GameFrame>
    );
  }

  if (phase === 'pause') {
    const open = slots.filter((s) => s.st === 'open');
    return (
      <GameFrame
        title="Fußball-ABC"
        onExit={onExit}
        top={top}
        right={undoBtn}
        footer={
          <Button size="lg" onClick={() => setPhase('count')}>
            Weiter – Umlauf {pass}
          </Button>
        }
      >
        <div class="abc-pause">
          <p class="abc-kicker">Uhr angehalten</p>
          <h2 class="abc-pause__title">Umlauf {pass - 1} geschafft</h2>
          <Ring slots={slots} cur={-1} passed={new Set()} frac={left / seconds}>
            <span class="abc-ring__time abc-ring__time--big">{mmss(left)}</span>
            <span class="abc-ring__mode">Restzeit</span>
          </Ring>
          <p class="abc-pause__open">Noch offen:</p>
          <div class="abc-pause__chips">
            {open.map((s) => (
              <span class="abc-ball abc-ball--open abc-ball--static">{s.letter}</span>
            ))}
          </div>
        </div>
      </GameFrame>
    );
  }

  // play
  const slot = slots[cur];
  const q = slot.q;
  return (
    <GameFrame
      title="Fußball-ABC"
      onExit={onExit}
      top={top}
      right={undoBtn}
      footer={
        <>
          <Button variant="danger" size="lg" class="abc-fbtn" icon={<IconClose />} onClick={() => answer('wrong')}>
            Falsch
          </Button>
          <Button variant="secondary" size="lg" class="abc-fbtn" onClick={() => answer('skip')}>
            Passe
          </Button>
          <Button variant="ok" size="lg" class="abc-fbtn" icon={<IconCheck />} onClick={() => answer('right')}>
            Richtig
          </Button>
        </>
      }
    >
      <div class="abc-play">
        <div class="abc-who">
          <Jersey color={side.color} color2={side.color2} kit={side.kit} size={30} />
          <span class="abc-who__name">{side.name}</span>
          <span class="abc-who__role">antwortet</span>
          <span class="abc-who__meta">
            {label} · Umlauf {pass}
          </span>
        </div>
        <Ring slots={slots} cur={cur} passed={passed} frac={left / seconds}>
          <span class="abc-ring__mode">{q.contains ? 'enthält' : 'beginnt mit'}</span>
          <span class="abc-ring__letter" key={cur}>
            {slot.letter}
          </span>
          <span class={`abc-ring__time${left <= 10 ? ' is-urgent' : ''}`}>{mmss(left)}</span>
        </Ring>
        {last && <div class="abc-last">Zeit um – das ist die letzte Frage!</div>}
        <div class="abc-q" key={`${cur}-${pass}`}>
          <div class="abc-q__chips">
            <span class="abc-chip abc-chip--mode">
              {q.contains ? 'Enthält' : 'Beginnt mit'} {slot.letter}
            </span>
            <span class="abc-chip">{q.hint}</span>
            {q.gen && <span class="abc-chip abc-chip--dim">aus der Datenbank</span>}
          </div>
          <p class="abc-q__text">{q.q}</p>
          {q.contains && (
            <p class="abc-q__contains">
              <span>Ansage:</span> „Gesucht: Antwort mit <b>{slot.letter}</b> im Namen – nicht unbedingt am Anfang.“
            </p>
          )}
          <div class="abc-q__sol">
            <span class="abc-q__sollabel">Lösung</span>
            <b>{q.contains ? <Hl text={q.a} letter={slot.letter} /> : q.a}</b>
            {q.surname && (
              <small>
                Nachname: <strong>{q.contains ? <Hl text={q.surname} letter={slot.letter} /> : q.surname}</strong>
              </small>
            )}
            {q.alt.length > 0 && <small>auch: {q.alt.join(', ')}</small>}
          </div>
        </div>
      </div>
    </GameFrame>
  );
}

/* ---------- Spiel ---------- */

export default function Game({ sides, settings, onExit, onFinish }: GameProps) {
  const seconds = Number(settings.time) || 260;
  const rounds = Number(settings.rounds) || 2;
  const level = (['mix', 'leicht', 'schwer'].includes(String(settings.level)) ? settings.level : 'mix') as Level;
  const kulanz = settings.kulanz !== false;
  const picker = useMemo(() => new Picker(level), []);
  const [turns, setTurns] = useState<Turn[]>(() => {
    const t: Turn[] = [];
    for (let r = 1; r <= rounds; r++) sides.forEach((_, i) => t.push({ side: i, round: r }));
    return t;
  });
  const [ti, setTi] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>(() => Object.fromEntries(sides.map((s) => [s.id, 0])));
  const [tb, setTb] = useState<Record<string, number>>({});
  const [tbLetters, setTbLetters] = useState<string[]>([]);
  const [phase, setPhase] = useState<'pass' | 'round' | 'tiebreak'>('pass');

  const turn = turns[ti];
  const side = sides[turn.side];
  const master = sides[(turn.side + 1) % sides.length];

  const end = (sc: Record<string, number>, tbs: Record<string, number>) => {
    const ranked = [...sides].sort((a, b) => sc[b.id] - sc[a.id] || (tbs[b.id] ?? -1) - (tbs[a.id] ?? -1));
    const best = sc[ranked[0].id];
    let winners = ranked.filter((s) => sc[s.id] === best);
    if (winners.length > 1 && Object.keys(tbs).length) {
      const m = Math.max(...winners.map((s) => tbs[s.id] ?? 0));
      winners = winners.filter((s) => (tbs[s.id] ?? 0) === m);
    }
    const draw = winners.length > 1;
    onFinish({
      winners: winners.map((s) => s.id),
      ranking: ranked.map((s) => ({ sideId: s.id, score: tbs[s.id] !== undefined ? `${sc[s.id]} (+${tbs[s.id]})` : sc[s.id] })),
      headline: draw ? 'Unentschieden!' : `${winners[0].name} kennt das ABC!`,
      detail: `${best} Punkte aus ${rounds} ${rounds === 1 ? 'Runde' : 'Runden'}${Object.keys(tbs).length ? ' – Stechen entschied' : ''}`
    });
  };

  const done = (right: number) => {
    let sc = scores;
    let tbs = tb;
    if (turn.tiebreak) {
      tbs = { ...tb, [side.id]: right };
      setTb(tbs);
    } else {
      sc = { ...scores, [side.id]: scores[side.id] + right };
      setScores(sc);
    }
    if (ti + 1 < turns.length) {
      setTi(ti + 1);
      setPhase('pass');
      return;
    }
    if (!turn.tiebreak) {
      const best = Math.max(...sides.map((s) => sc[s.id]));
      const tied = sides.map((s, i) => (sc[s.id] === best ? i : -1)).filter((i) => i >= 0);
      if (tied.length > 1) {
        setTbLetters(shuffle(ALPHABET.filter((l) => !CONTAINS_LETTERS.has(l))).slice(0, 5));
        setTurns([...turns, ...tied.map((i) => ({ side: i, round: 0, tiebreak: true }))]);
        setTi(ti + 1);
        setPhase('tiebreak');
        sfx.drumroll(1.2);
        return;
      }
    }
    end(sc, tbs);
  };

  if (phase === 'tiebreak') {
    const tied = turns.filter((t) => t.tiebreak).map((t) => sides[t.side]);
    return (
      <GameFrame
        title="Fußball-ABC"
        onExit={onExit}
        top={<Scoreboard sides={sides} scores={scores} compact={sides.length > 2} />}
        footer={
          <Button size="lg" onClick={() => setPhase('pass')}>
            Zum Stechen
          </Button>
        }
      >
        <div class="abc-ready">
          <p class="abc-kicker">Gleichstand</p>
          <h2 class="abc-ready__name">Stechen!</h2>
          <p class="abc-ready__role">{tied.map((s) => s.name).join(' gegen ')}</p>
          <div class="abc-ready__card">
            <p>Jeder bekommt dieselben 5 Buchstaben mit neuen Fragen und 50 Sekunden. Die meisten Treffer entscheiden.</p>
            <div class="abc-pause__chips">
              {tbLetters.map((l) => (
                <span class="abc-ball abc-ball--open abc-ball--static">{l}</span>
              ))}
            </div>
          </div>
        </div>
      </GameFrame>
    );
  }

  if (phase === 'pass') {
    return (
      <PassDevice
        to={master}
        hint={`Du bist Quizmaster für ${side.name}. ${side.name} darf nicht aufs Display schauen.`}
        buttonLabel={`Ich bin ${master.name} – Quizmaster`}
        onReady={() => setPhase('round')}
      />
    );
  }

  return (
    <RoundView
      key={ti}
      sides={sides}
      scores={scores}
      side={side}
      master={master}
      letters={turn.tiebreak ? tbLetters : ALPHABET}
      seconds={turn.tiebreak ? 50 : seconds}
      picker={picker}
      kulanz={kulanz}
      label={turn.tiebreak ? 'Stechen' : `Runde ${turn.round}/${rounds}`}
      onExit={onExit}
      onDone={done}
    />
  );
}
