// Fußball-Millionär – 15 Fragen, vier Antworten, drei Joker. Besitzer: Spiele-Agent "millionaer".
import './millionaer.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameProps, Side } from '@/core/types';
import { sfx } from '@/core/audio';
import { shuffle } from '@/core/random';
import { load, save } from '@/core/storage';
import {
  Button,
  GameFrame,
  Jersey,
  PassDevice,
  Sheet,
  Spinner,
  TimerBar,
  burstConfetti,
  confirm,
  flash,
  useCountdown
} from '@/ui';
import type { MQuestion } from './content';
import { tv } from './tvsound';

/* ---------- Leitern ---------- */

interface Ladder {
  amounts: number[];
  /** Sicherheitsstufen (1-basiert) */
  safe: number[];
  walkAway: boolean;
}

const LADDERS: Record<string, Ladder> = {
  million: {
    amounts: [50, 100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 500000, 1000000],
    safe: [5, 10],
    walkAway: true
  },
  klein: {
    amounts: [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 125, 150],
    safe: [],
    walkAway: false
  }
};

const LETTERS = ['A', 'B', 'C', 'D'];
const SEEN_KEY = 'millionaer.seen';

function euro(n: number): string {
  return n.toLocaleString('de-DE') + ' €';
}

/* ---------- Typen ---------- */

type Phase = 'pass' | 'ladder' | 'question' | 'locked' | 'reveal' | 'summary';
type Outcome = 'richtig' | 'falsch' | 'chance' | 'zeit' | 'aus';

interface Answer {
  text: string;
  correct: boolean;
}

interface Jokers {
  fifty: boolean;
  tipp: boolean;
  chance: boolean;
}

interface Result {
  amount: number;
  stage: number;
  jokersUsed: number;
  note: string;
}

const MOD_SIDE: Side = { id: 'millionaer-mod', name: 'Moderator', color: '#eef5ef', color2: '#12382e', kit: 'uni', players: [] };

/** Antworten mischen; reine Zahlenantworten aufsteigend sortieren */
function arrange(q: MQuestion): Answer[] {
  const list: Answer[] = [{ text: q.r, correct: true }, ...q.f.map((t) => ({ text: t, correct: false }))];
  const num = (s: string) => {
    const m = s.replace(/\./g, '').replace(',', '.').match(/^-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  };
  if (q.keep) return list;
  if (list.every((a) => !isNaN(num(a.text)))) return list.sort((a, b) => num(a.text) - num(b.text));
  return shuffle(list);
}

export default function Game({ sides, settings, onExit, onFinish }: GameProps) {
  const [qs, setQs] = useState<MQuestion[] | null>(null);
  useEffect(() => {
    void import('./content').then((m) => setQs(m.QUESTIONS));
    return () => tv.stopPulse();
  }, []);

  const ladder = LADDERS[String(settings.leiter ?? 'million')] ?? LADDERS.million;
  const modMode = settings.modus === 'moderator';
  const timeLimit = Number(settings.zeit ?? 0) || 0;

  const [cand, setCand] = useState(0);
  const [phase, setPhase] = useState<Phase>('pass');
  const [stage, setStage] = useState(0); // geschaffte Stufen
  const [prevStage, setPrevStage] = useState(0);
  const [jokers, setJokers] = useState<Jokers>({ fifty: true, tipp: true, chance: true });
  const [q, setQ] = useState<MQuestion | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [removed, setRemoved] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [locked, setLocked] = useState<number | null>(null);
  const [tipShown, setTipShown] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [ladderOpen, setLadderOpen] = useState(false);
  const [qKey, setQKey] = useState(0);
  const [qLevel, setQLevel] = useState(1);
  const used = useRef(new Set<string>());
  const factRef = useRef<HTMLDivElement>(null);

  const side = sides[cand];
  const moderator = sides.length > 1 ? sides[(cand + 1) % sides.length] : MOD_SIDE;
  const level = stage + 1; // aktuelle Frage
  const jokersUsed = (jokers.fifty ? 0 : 1) + (jokers.tipp ? 0 : 1) + (jokers.chance ? 0 : 1);

  /** Gesicherter Betrag nach falscher Antwort */
  const fallback = (reached: number): number => {
    if (!ladder.walkAway) return reached > 0 ? ladder.amounts[reached - 1] : 0;
    const s = [...ladder.safe].reverse().find((x) => x <= reached);
    return s ? ladder.amounts[s - 1] : 0;
  };

  /* ---------- Frage ziehen ---------- */
  const drawQuestion = (lvl: number) => {
    if (!qs) return;
    const seen = new Set(load<string[]>(SEEN_KEY, []));
    const pool = qs.filter((x) => x.level === lvl && !used.current.has(x.id));
    const fresh = pool.filter((x) => !seen.has(x.id));
    const from = fresh.length ? fresh : pool.length ? pool : qs.filter((x) => x.level === lvl);
    const next = from[Math.floor(Math.random() * from.length)];
    used.current.add(next.id);
    const seenList = [...seen].filter((id) => id !== next.id);
    seenList.push(next.id);
    save(SEEN_KEY, seenList.slice(-120));
    setQ(next);
    setAnswers(arrange(next));
    setRemoved([]);
    setSelected(null);
    setLocked(null);
    setTipShown(false);
    setOutcome(null);
    setQKey((k) => k + 1);
  };

  const showQuestion = () => {
    drawQuestion(level);
    setQLevel(level);
    setPhase('question');
    tv.sting(level);
    tv.startPulse(level);
  };

  /* ---------- Einloggen & Auflösen ---------- */
  const revealTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(revealTimer.current), []);

  const lockIn = (idx: number | null) => {
    if (phase !== 'question') return;
    setLocked(idx);
    setPhase('locked');
    if (idx === null) {
      tv.stopPulse();
      flash('zeit', 'Zeit um!');
      revealTimer.current = window.setTimeout(() => resolve(null), 1300);
      return;
    }
    tv.lock();
    const dur = Math.min(3.4, 1.3 + qLevel * 0.14);
    window.setTimeout(() => sfx.drumroll(dur - 0.3), 350);
    revealTimer.current = window.setTimeout(() => resolve(idx), dur * 1000 + 250);
  };

  const resolve = (idx: number | null) => {
    setPhase('reveal');
    sfx.reveal();
    const ok = idx !== null && answers[idx]?.correct;
    if (ok) {
      setOutcome('richtig');
      setStage(qLevel);
      window.setTimeout(() => {
        tv.win(qLevel);
        sfx.correct();
        if (qLevel === 15) {
          sfx.fanfare();
          sfx.cheer();
          burstConfetti([side.color, side.color2, '#ffd23f']);
        } else if (ladder.safe.includes(qLevel)) {
          burstConfetti(['#ffd23f', '#eef5ef']);
        }
      }, 120);
    } else if (jokers.chance) {
      setOutcome('chance');
      setJokers((j) => ({ ...j, chance: false }));
      setStage(qLevel);
      window.setTimeout(() => sfx.wrong(), 120);
      window.setTimeout(() => {
        tv.joker();
        flash('info', 'Zweite Chance!', { sound: false });
      }, 1100);
    } else {
      setOutcome(idx === null ? 'zeit' : 'falsch');
      window.setTimeout(() => {
        sfx.wrong();
        tv.lose();
      }, 120);
    }
    window.setTimeout(() => factRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 900);
  };

  const walkAway = async () => {
    const amount = stage > 0 ? ladder.amounts[stage - 1] : 0;
    const ok = await confirm({
      title: 'Aussteigen?',
      message: `Du nimmst ${euro(amount)} mit. Danach siehst du noch, was richtig gewesen wäre.`,
      ok: 'Aussteigen',
      cancel: 'Weiterspielen'
    });
    if (!ok || phase !== 'question') return;
    tv.stopPulse();
    sfx.whistle();
    setOutcome('aus');
    setPhase('reveal');
    window.setTimeout(() => factRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 600);
  };

  /* ---------- Joker ---------- */
  const useFifty = async () => {
    if (!jokers.fifty || phase !== 'question') return;
    if (!(await confirm({ title: '50:50 ziehen?', message: 'Zwei falsche Antworten verschwinden.', ok: 'Joker ziehen' }))) return;
    const wrong = answers.map((a, i) => (a.correct ? -1 : i)).filter((i) => i >= 0);
    const gone = shuffle(wrong).slice(0, 2);
    setRemoved(gone);
    if (selected !== null && gone.includes(selected)) setSelected(null);
    setJokers((j) => ({ ...j, fifty: false }));
    tv.joker();
  };
  const useTipp = async () => {
    if (!jokers.tipp || phase !== 'question') return;
    if (!(await confirm({ title: 'Moderatortipp ziehen?', message: 'Der Moderator gibt dir einen Hinweis.', ok: 'Joker ziehen' }))) return;
    setTipShown(true);
    setJokers((j) => ({ ...j, tipp: false }));
    tv.joker();
  };

  /* ---------- Zeitlimit ---------- */
  const left = useCountdown(timeLimit || 1, timeLimit > 0 && phase === 'question', () => lockIn(null), qKey);

  /* ---------- Weiter ---------- */
  const endRun = (amount: number, note: string, reached: number) => {
    tv.stopPulse();
    setResults((r) => ({ ...r, [side.id]: { amount, stage: reached, jokersUsed, note } }));
    setPhase('summary');
  };

  const next = () => {
    if (outcome === 'richtig' || outcome === 'chance') {
      if (stage >= 15) {
        endRun(ladder.amounts[14], 'Alle 15 Fragen geschafft!', 15);
        return;
      }
      setPrevStage(stage - 1);
      setPhase('ladder');
      tv.climb(stage);
      return;
    }
    if (outcome === 'aus') {
      endRun(stage > 0 ? ladder.amounts[stage - 1] : 0, `Bei Frage ${qLevel} ausgestiegen`, stage);
      return;
    }
    const amount = fallback(stage);
    const note =
      outcome === 'zeit'
        ? `Bei Frage ${qLevel} lief die Zeit ab`
        : ladder.walkAway && amount > 0
          ? `Frage ${qLevel} falsch – Sicherheitsstufe hält`
          : `Frage ${qLevel} falsch beantwortet`;
    endRun(amount, note, stage);
  };

  const nextCandidate = () => {
    if (cand + 1 < sides.length) {
      setCand(cand + 1);
      setStage(0);
      setPrevStage(0);
      setJokers({ fifty: true, tipp: true, chance: true });
      setQ(null);
      setPhase('pass');
      return;
    }
    finish();
  };

  const finish = () => {
    const rows = sides.map((s) => ({ side: s, r: results[s.id] ?? { amount: 0, stage: 0, jokersUsed: 3, note: '' } }));
    rows.sort((a, b) => b.r.amount - a.r.amount || b.r.stage - a.r.stage || a.r.jokersUsed - b.r.jokersUsed);
    const top = rows[0];
    const winners = rows
      .filter((x) => x.r.amount === top.r.amount && x.r.stage === top.r.stage && x.r.jokersUsed === top.r.jokersUsed)
      .map((x) => x.side.id);
    const max = ladder.amounts[14];
    let headline: string;
    if (sides.length === 1) headline = top.r.amount === max ? `${euro(max)}!` : `${euro(top.r.amount)} erspielt`;
    else if (winners.length > 1) headline = `Gleichstand bei ${euro(top.r.amount)}`;
    else headline = top.r.amount === max ? `${top.side.name} knackt den Jackpot!` : `${top.side.name} holt ${euro(top.r.amount)}`;
    onFinish({
      winners: sides.length === 1 && top.r.amount === 0 ? [] : winners,
      ranking: rows.map((x) => ({ sideId: x.side.id, score: euro(x.r.amount) })),
      headline,
      detail: sides.length > 1 && winners.length === 1 && rows[1]?.r.amount === top.r.amount ? 'Entschieden durch weniger verbrauchte Joker.' : top.r.note
    });
  };

  /* ---------- Render ---------- */

  if (!qs) {
    return (
      <GameFrame title="Fußball-Millionär" onExit={onExit}>
        <Spinner label="Fragen werden gemischt …" />
      </GameFrame>
    );
  }

  if (phase === 'pass') {
    if (modMode)
      return (
        <PassDevice
          to={moderator}
          hint={`Du moderierst für ${side.name}. Die richtige Antwort ist für dich markiert – zeig das Handy erst nach dem Einloggen.`}
          buttonLabel={moderator === MOD_SIDE ? 'Ich moderiere' : undefined}
          onReady={() => {
            sfx.whistle();
            setPhase('ladder');
          }}
        />
      );
    return (
      <PassDevice
        to={side}
        hint={sides.length > 1 ? `Du bist Kandidat ${cand + 1} von ${sides.length}. Die anderen raten im Kopf mit.` : 'Lies selbst vor. Die anderen raten im Kopf mit.'}
        onReady={() => {
          sfx.whistle();
          setPhase('ladder');
        }}
      />
    );
  }

  const candChip = (
    <div class="millionaer-cand">
      <Jersey color={side.color} color2={side.color2} kit={side.kit} size={30} />
      <div class="millionaer-cand__txt">
        <span class="millionaer-cand__role">{modMode ? `Moderator: ${moderator.name}` : 'Kandidat'}</span>
        <b>{side.name}</b>
      </div>
    </div>
  );

  if (phase === 'summary') {
    const r = results[side.id];
    const rows = sides
      .filter((s) => results[s.id])
      .map((s) => ({ s, r: results[s.id] }))
      .sort((a, b) => b.r.amount - a.r.amount || b.r.stage - a.r.stage || a.r.jokersUsed - b.r.jokersUsed);
    const nextSide = sides[cand + 1];
    return (
      <GameFrame
        title="Fußball-Millionär"
        onExit={onExit}
        footer={
          <Button size="lg" onClick={nextCandidate}>
            {nextSide ? `Weiter: ${nextSide.name}` : sides.length > 1 ? 'Zur Siegerehrung' : 'Abpfiff'}
          </Button>
        }
      >
        <div class="millionaer-sum">
          <Jersey color={side.color} color2={side.color2} kit={side.kit} size={84} />
          <p class="millionaer-sum__name">{side.name}</p>
          <CountUp value={r.amount} />
          <p class="millionaer-sum__note">{r.note}</p>
          <p class="millionaer-sum__meta">
            {r.stage} von 15 Stufen · {r.jokersUsed} {r.jokersUsed === 1 ? 'Joker' : 'Joker'} verbraucht
          </p>
          {sides.length > 1 && (
            <ol class="millionaer-table">
              {rows.map(({ s, r: rr }, i) => (
                <li key={s.id} class={s.id === side.id ? 'is-me' : ''} style={{ animationDelay: `${0.5 + i * 0.08}s` }}>
                  <span class="millionaer-table__pos">{i + 1}</span>
                  <Jersey color={s.color} color2={s.color2} kit={s.kit} size={24} />
                  <span class="millionaer-table__name">{s.name}</span>
                  <span class="millionaer-table__amt">{euro(rr.amount)}</span>
                </li>
              ))}
              {sides
                .filter((s) => !results[s.id])
                .map((s) => (
                  <li key={s.id} class="is-wait">
                    <span class="millionaer-table__pos">–</span>
                    <Jersey color={s.color} color2={s.color2} kit={s.kit} size={24} />
                    <span class="millionaer-table__name">{s.name}</span>
                    <span class="millionaer-table__amt">wartet</span>
                  </li>
                ))}
            </ol>
          )}
        </div>
      </GameFrame>
    );
  }

  if (phase === 'ladder') {
    return (
      <GameFrame
        title="Fußball-Millionär"
        onExit={onExit}
        top={candChip}
        footer={
          <Button size="lg" onClick={showQuestion}>
            Frage {level} zeigen
          </Button>
        }
      >
        <div class="millionaer-ladderscreen">
          <div class="millionaer-ladderscreen__head">
            <span>Frage {level}</span>
            <b key={level}>{euro(ladder.amounts[level - 1])}</b>
            {ladder.safe.includes(level) && <em>Sicherheitsstufe</em>}
          </div>
          <LadderView ladder={ladder} target={level} from={Math.max(1, prevStage + 1)} reached={stage} animate />
          <JokerRow jokers={jokers} />
        </div>
      </GameFrame>
    );
  }

  /* ---------- Frage / Eingeloggt / Auflösung ---------- */
  if (!q) return null;
  const isQ = phase === 'question';
  const revealed = phase === 'reveal';
  const correctIdx = answers.findIndex((a) => a.correct);
  const amountNow = ladder.amounts[qLevel - 1];

  let footer;
  if (isQ) {
    footer = (
      <>
        {ladder.walkAway && (
          <Button variant="ghost" onClick={walkAway}>
            Aussteigen
          </Button>
        )}
        <Button size="lg" disabled={selected === null} onClick={() => selected !== null && lockIn(selected)}>
          {selected === null ? 'Antwort wählen' : `${LETTERS[selected]} einloggen`}
        </Button>
      </>
    );
  } else if (phase === 'locked') {
    footer = (
      <Button size="lg" disabled>
        {locked === null ? 'Zeit abgelaufen' : `${LETTERS[locked]} ist eingeloggt …`}
      </Button>
    );
  } else {
    const goesOn = outcome === 'richtig' || outcome === 'chance';
    footer = (
      <Button size="lg" variant={goesOn ? 'primary' : 'secondary'} onClick={next}>
        {goesOn ? (stage >= 15 ? 'Zur Auswertung' : `Weiter zu Frage ${stage + 1}`) : 'Zur Auswertung'}
      </Button>
    );
  }

  return (
    <GameFrame
      title="Fußball-Millionär"
      onExit={onExit}
      top={
        <div class="millionaer-top">
          <div class="millionaer-top__row">
            {candChip}
            <JokerRow jokers={jokers} onFifty={isQ ? useFifty : undefined} onTipp={isQ ? useTipp : undefined} />
          </div>
          <button type="button" class="millionaer-strip" onClick={() => setLadderOpen(true)} aria-label="Gewinnleiter anzeigen">
            <span class="millionaer-strip__dots" aria-hidden="true">
              {ladder.amounts.map((_, i) => (
                <i
                  key={i}
                  class={`${i < stage ? 'is-done' : ''}${i === qLevel - 1 ? ' is-now' : ''}${ladder.safe.includes(i + 1) ? ' is-safe' : ''}`}
                />
              ))}
            </span>
            <span class="millionaer-strip__txt">
              Frage {qLevel} · <b>{euro(amountNow)}</b>
            </span>
          </button>
          {timeLimit > 0 && (isQ || phase === 'locked') && <TimerBar left={left} total={timeLimit} />}
        </div>
      }
      footer={footer}
    >
      <div class={`millionaer-stage is-${phase}${outcome ? ` is-${outcome}` : ''}`} key={qKey}>
        {modMode && isQ && <p class="millionaer-modnote">Nur du siehst den Haken. Lies Frage und Antworten laut vor und tippe an, was eingeloggt wird.</p>}
        {modMode && phase === 'locked' && <p class="millionaer-modnote is-show">Jetzt das Handy allen zeigen!</p>}
        <div class="millionaer-q">
          <div class="millionaer-q__box">
            <p>{q.q}</p>
          </div>
        </div>
        <div class="millionaer-answers" role="radiogroup" aria-label="Antworten">
          {answers.map((a, i) => {
            const gone = removed.includes(i);
            const cls = [
              'millionaer-ans',
              gone ? 'is-gone' : '',
              selected === i && isQ ? 'is-sel' : '',
              locked === i ? 'is-locked' : '',
              revealed && a.correct ? 'is-right' : '',
              revealed && locked === i && !a.correct ? 'is-wrong' : '',
              modMode && isQ && a.correct ? 'is-key' : ''
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <div class="millionaer-ansrow" key={i} style={{ animationDelay: `${0.25 + i * 0.12}s` }}>
              <button
                type="button"
                role="radio"
                aria-checked={selected === i}
                class={cls}
                disabled={!isQ || gone}
                onClick={() => {
                  if (!isQ || gone) return;
                  if (selected === i) {
                    lockIn(i);
                    return;
                  }
                  sfx.select();
                  setSelected(i);
                }}
              >
                <span class="millionaer-ans__l">{LETTERS[i]}:</span>
                <span class="millionaer-ans__t">{gone ? '' : a.text}</span>
                {modMode && isQ && a.correct && (
                  <span class="millionaer-ans__key" aria-label="richtige Antwort">
                    ✓
                  </span>
                )}
              </button>
              </div>
            );
          })}
        </div>
        {isQ && selected !== null && <p class="millionaer-hint">Nochmal antippen oder unten einloggen.</p>}
        {tipShown && (
          <div class="millionaer-tipp">
            <span class="millionaer-tipp__who">Moderatortipp</span>
            <p>{q.tipp}</p>
          </div>
        )}
        {revealed && (
          <div class={`millionaer-fact is-${outcome}`} ref={factRef}>
            <p class="millionaer-fact__head">
              {outcome === 'richtig' && (qLevel === 15 ? 'Unglaublich – alle 15 Fragen!' : `Richtig! ${euro(amountNow)}`)}
              {outcome === 'chance' && 'Falsch – aber die zweite Chance rettet dich!'}
              {outcome === 'falsch' && `Leider falsch. Richtig ist ${LETTERS[correctIdx]}.`}
              {outcome === 'zeit' && `Zeit abgelaufen. Richtig ist ${LETTERS[correctIdx]}.`}
              {outcome === 'aus' && `Ausgestiegen. Richtig wäre ${LETTERS[correctIdx]} gewesen.`}
            </p>
            <p class="millionaer-fact__txt">{q.fact}</p>
          </div>
        )}
      </div>
      <Sheet open={ladderOpen} title="Gewinnleiter" onClose={() => setLadderOpen(false)}>
        <LadderView ladder={ladder} target={qLevel} from={qLevel} reached={stage} />
      </Sheet>
    </GameFrame>
  );
}

/* ---------- Bausteine ---------- */

function LadderView({ ladder, target, from, reached, animate }: { ladder: Ladder; target: number; from: number; reached: number; animate?: boolean }) {
  const [pos, setPos] = useState(animate ? from : target);
  useEffect(() => {
    if (!animate) {
      setPos(target);
      return;
    }
    setPos(from);
    const t = window.setTimeout(() => setPos(target), 120);
    return () => window.clearTimeout(t);
  }, [target, from, animate]);
  const rows = useMemo(() => ladder.amounts.map((a, i) => ({ n: i + 1, a })).reverse(), [ladder]);
  return (
    <div class="millionaer-ladder" style={{ ['--millionaer-pos' as string]: 15 - pos }}>
      <span class="millionaer-ladder__hl" aria-hidden="true" />
      {rows.map(({ n, a }) => (
        <div
          key={n}
          class={`millionaer-ladder__row${n <= reached ? ' is-done' : ''}${n === target ? ' is-target' : ''}${ladder.safe.includes(n) ? ' is-safe' : ''}${n === 15 ? ' is-top' : ''}`}
        >
          <span class="millionaer-ladder__n">{n}</span>
          <span class="millionaer-ladder__d" aria-hidden="true">
            {n <= reached ? '◆' : ''}
          </span>
          <span class="millionaer-ladder__a">{euro(a)}</span>
        </div>
      ))}
    </div>
  );
}

function JokerRow({ jokers, onFifty, onTipp }: { jokers: Jokers; onFifty?: () => void; onTipp?: () => void }) {
  return (
    <div class="millionaer-jokers" role="group" aria-label="Joker">
      <button
        type="button"
        class={`millionaer-joker${jokers.fifty ? '' : ' is-used'}`}
        disabled={!jokers.fifty || !onFifty}
        onClick={onFifty}
        aria-label={jokers.fifty ? '50:50-Joker' : '50:50-Joker verbraucht'}
      >
        <span class="millionaer-joker__ff">50:50</span>
      </button>
      <button
        type="button"
        class={`millionaer-joker${jokers.tipp ? '' : ' is-used'}`}
        disabled={!jokers.tipp || !onTipp}
        onClick={onTipp}
        aria-label={jokers.tipp ? 'Moderatortipp-Joker' : 'Moderatortipp verbraucht'}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M12 3a4 4 0 0 1 4 4v4a4 4 0 0 1-8 0V7a4 4 0 0 1 4-4zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
      </button>
      <span
        class={`millionaer-joker is-passive${jokers.chance ? '' : ' is-used'}`}
        role="img"
        aria-label={jokers.chance ? 'Zweite Chance aktiv: greift bei der ersten falschen Antwort' : 'Zweite Chance verbraucht'}
        title="Zweite Chance: greift automatisch bei der ersten falschen Antwort"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
          <path d="M9.5 9.5h3.2a1.6 1.6 0 0 1 0 3.2h-1.6a1.6 1.6 0 0 0 0 3.2H14.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
        </svg>
      </span>
    </div>
  );
}

function CountUp({ value }: { value: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (value <= 0) {
      setV(0);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const dur = 1400;
    let lastBlip = 0;
    const loop = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      setV(Math.round(value * e));
      if (now - lastBlip > 110 && p < 1) {
        lastBlip = now;
        sfx.tick(false);
      }
      if (p < 1) raf = requestAnimationFrame(loop);
      else sfx.points();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <p class="millionaer-sum__amt">{euro(v)}</p>;
}
