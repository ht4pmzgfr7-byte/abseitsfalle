// Top 10 – zehn Antworten finden, drei Fehler erlaubt. Besitzer: Spiele-Agent "topzehn".
import './topzehn.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameProps, Side } from '@/core/types';
import { sfx } from '@/core/audio';
import { load, save } from '@/core/storage';
import {
  Button,
  Countdown,
  GameFrame,
  IconButton,
  IconCheck,
  IconClose,
  IconInfo,
  Jersey,
  PassDevice,
  Scoreboard,
  Sheet,
  Spinner,
  TextField,
  TimerBar,
  askText,
  burstConfetti,
  confirm,
  flash,
  useCountdown
} from '@/ui';
import type { TList } from './content';

type Phase = 'pass' | 'intro' | 'count' | 'play' | 'end' | 'half';
type EndReason = 'clear' | 'zeit' | 'leben' | 'stopp';
type Act = { t: 'hit'; i: number } | { t: 'miss' } | { t: 'extra'; name: string };

interface Turn {
  side: Side;
  bonus?: boolean;
  stechen?: boolean;
}

const QM_SIDE: Side = { id: 'topzehn-qm', name: 'Quizmaster', color: '#eef5ef', color2: '#12382e', kit: 'uni', players: [] };
const ALL_SIDE: Side = { id: 'topzehn-alle', name: 'Alle zusammen', color: '#ffd23f', color2: '#2a2100', kit: 'uni', players: [] };
const SEEN_KEY = 'topzehn.seen';

/* ---------- Unscharfer Vergleich für die Solo-Eingabe ---------- */
function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ae/g, 'a')
    .replace(/oe/g, 'o')
    .replace(/ue/g, 'u')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function lev(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return d[b.length];
}
function keysOf(n: string, a?: string[]): string[] {
  const all = [n, ...(a ?? [])].map((x) => norm(x.replace(/\(.*?\)/g, '')));
  const out = new Set(all);
  for (const k of all) {
    const parts = k.split(' ');
    if (parts.length > 1 && parts[parts.length - 1].length >= 4) out.add(parts[parts.length - 1]);
  }
  return [...out];
}
function matches(input: string, list: TList): number[] {
  const q = norm(input);
  if (!q) return [];
  const tol = q.length >= 9 ? 2 : q.length >= 5 ? 1 : 0;
  return list.items
    .map((it, i) => ({ i, ok: keysOf(it.n, it.a).some((k) => k === q || (tol > 0 && lev(k, q) <= tol)) }))
    .filter((x) => x.ok)
    .map((x) => x.i);
}

export default function Game({ sides, settings, onExit, onFinish }: GameProps) {
  const [lists, setLists] = useState<TList[] | null>(null);
  useEffect(() => {
    void import('./content').then((m) => setLists(m.LISTS));
  }, []);

  const rounds = Math.max(1, Number(settings.runden ?? 3));
  const total = Number(settings.zeit ?? 180) || 0;
  const solo = settings.modus === 'solo';
  const withBonus = settings.bonus === true;

  const plan = useMemo<Turn[]>(() => {
    const t: Turn[] = [];
    for (let r = 0; r < rounds; r++) for (const s of sides) t.push({ side: s });
    return t;
  }, []);
  const [turns, setTurns] = useState<Turn[]>(plan);
  const [ti, setTi] = useState(0);
  const [phase, setPhase] = useState<Phase>('pass');
  const [scores, setScores] = useState<Record<string, number>>(() => Object.fromEntries(sides.map((s) => [s.id, 0])));
  const [list, setList] = useState<TList | null>(null);
  const [found, setFound] = useState<number[]>([]);
  const [extras, setExtras] = useState<string[]>([]);
  const [lives, setLives] = useState(3);
  const [hist, setHist] = useState<Act[]>([]);
  const [reason, setReason] = useState<EndReason | null>(null);
  const [boardView, setBoardView] = useState(false);
  const [tipOpen, setTipOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [guess, setGuess] = useState('');
  const [turnKey, setTurnKey] = useState(0);
  const [lastHit, setLastHit] = useState<number | null>(null);
  const used = useRef(new Set<string>());
  const stechenDone = useRef(false);

  const turn = turns[ti];
  const side = turn?.side;
  const idx = sides.findIndex((s) => s.id === side?.id);
  const qm: Side = turn?.bonus || sides.length < 2 ? QM_SIDE : sides[(idx + 1) % sides.length];
  const maxPts = Math.min(10, list?.items.length ?? 10);
  const points = Math.min(maxPts, found.length + extras.length);
  const isRank = list?.kind === 'rang';

  /* ---------- Kategorie ziehen ---------- */
  const draw = (bonus?: boolean) => {
    if (!lists) return;
    const seen = new Set(load<string[]>(SEEN_KEY, []));
    let pool = lists.filter((l) => !used.current.has(l.id));
    if (!pool.length) pool = lists;
    if (bonus && pool.some((l) => l.hard)) pool = pool.filter((l) => l.hard);
    const fresh = pool.filter((l) => !seen.has(l.id));
    const from = fresh.length ? fresh : pool;
    const next = from[Math.floor(Math.random() * from.length)];
    used.current.add(next.id);
    save(SEEN_KEY, [...[...seen].filter((x) => x !== next.id), next.id].slice(-25));
    setList(next);
    setFound([]);
    setExtras([]);
    setLives(3);
    setHist([]);
    setReason(null);
    setFilter('');
    setGuess('');
    setLastHit(null);
    setBoardView(false);
  };

  const startTurn = () => {
    draw(turn.bonus);
    setPhase('intro');
    sfx.reveal();
  };

  /* ---------- Spielzüge ---------- */
  const endTurn = (why: EndReason) => {
    if (phase !== 'play') return;
    setReason(why);
    setPhase('end');
    if (why === 'clear') {
      flash('tor', 'Board gecleart!');
      burstConfetti([side.color, side.color2, '#39d98a']);
    } else if (why === 'zeit') flash('zeit', 'Zeit!');
    else if (why === 'leben') window.setTimeout(() => sfx.buzzer(), 450);
    else sfx.finalWhistle();
    if (list?.kind === 'rang') {
      const miss = list.items.filter((_, i) => !found.includes(i)).length;
      for (let k = 0; k < miss; k++) window.setTimeout(() => sfx.card(), 700 + k * 140);
    }
    if (!turn.bonus) setScores((s) => ({ ...s, [side.id]: (s[side.id] ?? 0) + Math.min(maxPts, found.length + extras.length) }));
  };

  // Board gecleart → automatisch beenden
  useEffect(() => {
    if (phase === 'play' && list && found.length + extras.length >= maxPts) {
      const t = window.setTimeout(() => endTurn('clear'), 500);
      return () => window.clearTimeout(t);
    }
  }, [found, extras, phase]);

  const hit = (i: number) => {
    if (phase !== 'play' || found.includes(i)) return;
    setFound((f) => [...f, i]);
    setHist((h) => [...h, { t: 'hit', i }]);
    setLastHit(i);
    sfx.correct();
    window.setTimeout(() => sfx.points(), 160);
  };
  const miss = () => {
    if (phase !== 'play') return;
    const left = lives - 1;
    setLives(left);
    setHist((h) => [...h, { t: 'miss' }]);
    flash('falsch', left > 0 ? `Noch ${left} ${left === 1 ? 'Leben' : 'Leben'}` : 'Drei Fehler!');
    if (left <= 0) window.setTimeout(() => endTurnRef.current('leben'), 700);
  };
  const endTurnRef = useRef(endTurn);
  endTurnRef.current = endTurn;

  const extra = async () => {
    if (phase !== 'play') return;
    const name = await askText({ title: 'Antwort gilt', subtitle: 'Quizmaster-Entscheidung: Welche Antwort zählt zusätzlich?', placeholder: 'Genannte Antwort', ok: 'Zählt' });
    if (!name || !name.trim()) return;
    setExtras((e) => [...e, name.trim()]);
    setHist((h) => [...h, { t: 'extra', name: name.trim() }]);
    sfx.correct();
  };
  const undo = () => {
    const last = hist[hist.length - 1];
    if (!last || phase !== 'play') return;
    setHist((h) => h.slice(0, -1));
    if (last.t === 'hit') setFound((f) => f.filter((x) => x !== last.i));
    else if (last.t === 'miss') setLives((l) => Math.min(3, l + 1));
    else setExtras((e) => e.slice(0, -1));
    sfx.select();
  };

  const submitGuess = () => {
    if (!list || phase !== 'play') return;
    const g = guess.trim();
    if (!g) return;
    const m = matches(g, list);
    const open = m.filter((i) => !found.includes(i));
    setGuess('');
    if (!m.length) {
      miss();
      return;
    }
    if (!open.length) {
      flash('info', 'Schon gefunden', { sound: false });
      sfx.select();
      return;
    }
    if (open.length > 1 && !isRank) {
      flash('info', 'Genauer bitte', { sound: false });
      sfx.select();
      return;
    }
    if (open.length > 1) {
      flash('info', 'Mit Vornamen bitte', { sound: false });
      sfx.select();
      return;
    }
    hit(open[0]);
  };

  const left = useCountdown(total || 1, total > 0 && phase === 'play', () => endTurnRef.current('zeit'), turnKey);

  /* ---------- Weiter ---------- */
  const nextTurn = () => {
    const n = ti + 1;
    if (n < turns.length) {
      setTi(n);
      if (sides.length > 1 && rounds >= 2 && n === Math.ceil(rounds / 2) * sides.length && n < plan.length) {
        setPhase('half');
        sfx.finalWhistle();
      } else setPhase('pass');
      return;
    }
    // Stechen bei Gleichstand
    const max = Math.max(...sides.map((s) => scores[s.id] ?? 0));
    const top = sides.filter((s) => (scores[s.id] ?? 0) === max);
    if (sides.length > 1 && top.length > 1 && !stechenDone.current && lists && lists.length > used.current.size) {
      stechenDone.current = true;
      setTurns((t) => [...t, ...top.map((s) => ({ side: s, stechen: true }))]);
      setTi(n);
      flash('info', 'Stechen!');
      setPhase('pass');
      return;
    }
    if (withBonus && !turns.some((t) => t.bonus)) {
      setTurns((t) => [...t, { side: ALL_SIDE, bonus: true }]);
      setTi(n);
      setPhase('pass');
      return;
    }
    finish();
  };

  const finish = () => {
    const ranking = [...sides].sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0));
    const max = scores[ranking[0].id] ?? 0;
    const winners = ranking.filter((s) => (scores[s.id] ?? 0) === max).map((s) => s.id);
    onFinish({
      winners: sides.length === 1 ? (max > 0 ? winners : []) : winners,
      ranking: ranking.map((s) => ({ sideId: s.id, score: scores[s.id] ?? 0 })),
      headline:
        sides.length === 1
          ? `${max} Treffer`
          : winners.length > 1
            ? `Gleichstand mit ${max} Punkten`
            : `${ranking[0].name} gewinnt mit ${max} Punkten`,
      detail: stechenDone.current ? 'Inklusive Stechen.' : undefined
    });
  };

  /* ---------- Render ---------- */
  if (!lists) {
    return (
      <GameFrame title="Top 10" onExit={onExit}>
        <Spinner label="Listen werden geladen …" />
      </GameFrame>
    );
  }

  const scoreTop = sides.length > 1 ? <Scoreboard sides={sides} scores={scores} active={turn?.bonus ? null : side?.id} compact={sides.length > 2} /> : undefined;

  if (phase === 'half') {
    return (
      <GameFrame title="Top 10" onExit={onExit} footer={<Button size="lg" onClick={() => setPhase('pass')}>Zweite Halbzeit</Button>}>
        <div class="topzehn-half">
          <p class="topzehn-half__kicker">Pfiff!</p>
          <h2>Halbzeit</h2>
          <Scoreboard sides={sides} scores={scores} />
        </div>
      </GameFrame>
    );
  }

  if (phase === 'pass') {
    if (solo && !turn.bonus)
      return <PassDevice to={side} hint={`${turn.stechen ? 'Stechen! ' : ''}Du rätst und tippst deine Antworten selbst ein.`} onReady={startTurn} />;
    return (
      <PassDevice
        to={qm}
        hint={
          turn.bonus
            ? 'Bonuskategorie außer Konkurrenz: Alle raten mit, du moderierst.'
            : `${turn.stechen ? 'Stechen! ' : ''}Du bist Quizmaster für ${side.name}. Nicht dem Rater zeigen!`
        }
        buttonLabel={qm === QM_SIDE ? 'Ich bin Quizmaster' : undefined}
        onReady={startTurn}
      />
    );
  }

  if (!list) return null;

  const raterChip = (
    <div class="topzehn-rater">
      <Jersey color={side.color} color2={side.color2} kit={side.kit} size={30} />
      <div class="topzehn-rater__txt">
        <span>{turn.bonus ? 'Bonus' : turn.stechen ? 'Stechen' : 'Rät jetzt'}</span>
        <b>{side.name}</b>
      </div>
    </div>
  );

  if (phase === 'intro' || phase === 'count') {
    return (
      <GameFrame
        title="Top 10"
        onExit={onExit}
        top={scoreTop}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                draw(turn.bonus);
                sfx.card();
              }}
            >
              Andere Liste
            </Button>
            <Button size="lg" onClick={() => setPhase('count')}>
              {total ? '3, 2, 1 – los!' : 'Los!'}
            </Button>
          </>
        }
      >
        <div class="topzehn-intro" key={list.id}>
          {raterChip}
          <p class="topzehn-intro__kind">{isRank ? 'Rangliste · Platz 1 bis 10' : 'Offene Liste · jede gültige Antwort zählt'}</p>
          <h2 class="topzehn-intro__title">{list.title}</h2>
          {list.sub && <p class="topzehn-intro__sub">{list.sub}</p>}
          <ul class="topzehn-intro__rules">
            <li>{total ? `${total >= 60 ? `${total / 60} Min.` : `${total} s`} Zeit` : 'Ohne Zeitlimit'}</li>
            <li>3 Leben</li>
            <li>max. {maxPts} Punkte</li>
          </ul>
          {list.stand && <p class="topzehn-intro__stand">{list.stand}</p>}
          <p class="topzehn-intro__how">
            {solo && !turn.bonus
              ? 'Tippe jede Antwort ins Feld. Falsche Antworten kosten ein Leben.'
              : 'Lies die Kategorie laut vor. Tippe Treffer in der Liste an, sonst „Falsch“.'}
          </p>
        </div>
        {phase === 'count' && (
          <Countdown
            label="Los!"
            onDone={() => {
              setTurnKey((k) => k + 1);
              setPhase('play');
            }}
          />
        )}
      </GameFrame>
    );
  }

  /* ---------- Spiel & Auflösung ---------- */
  const ended = phase === 'end';
  const showNames = !solo || turn.bonus;
  const qmView = showNames && !boardView;
  const missingCount = list.items.length - found.length;

  const top = (
    <div class="topzehn-hudwrap">
    <div class="topzehn-hud">
      {raterChip}
      <div class="topzehn-lives" aria-label={`${lives} Leben`}>
        {[0, 1, 2].map((i) => (
          <span key={i} class={`topzehn-life${i >= lives ? ' is-lost' : ''}`} />
        ))}
      </div>
      <div class="topzehn-pts" key={points}>
        <b>{points}</b>
        <small>Punkte</small>
      </div>
    </div>
    {total > 0 && !ended && <TimerBar left={left} total={total} />}
    </div>
  );

  let footer;
  if (ended) {
    footer = (
      <Button size="lg" onClick={nextTurn}>
        Weiter
      </Button>
    );
  } else if (solo && !turn.bonus) {
    footer = (
      <>
        <Button variant="ghost" disabled={!hist.length || hist[hist.length - 1].t !== 'miss'} onClick={undo}>
          Tippfehler
        </Button>
        <Button
          variant="secondary"
          onClick={async () => {
            if (await confirm({ title: 'Aufhören?', message: 'Deine Punkte bleiben.', ok: 'Aufhören' })) endTurn('stopp');
          }}
        >
          Aufhören
        </Button>
      </>
    );
  } else {
    footer = (
      <>
        <Button variant="ghost" disabled={!hist.length} onClick={undo} aria-label="Letzte Eingabe zurücknehmen">
          Zurück
        </Button>
        {!isRank && (
          <Button variant="secondary" onClick={extra} icon={<IconCheck />}>
            Gilt
          </Button>
        )}
        <Button variant="danger" size="lg" onClick={miss} icon={<IconClose />}>
          Falsch
        </Button>
      </>
    );
  }

  const fl = filter.trim() ? norm(filter) : '';
  const pool = list.items.map((it, i) => ({ it, i })).filter(({ it }) => !fl || norm(it.n + ' ' + (it.a ?? []).join(' ')).includes(fl));

  return (
    <GameFrame
      title="Top 10"
      onExit={onExit}
      top={top}
      right={
        <>
          {list.tipp && (
            <IconButton label="Tipp anzeigen" onClick={() => setTipOpen(true)}>
              <IconInfo />
            </IconButton>
          )}
          {!ended && !solo && (
            <IconButton label={boardView ? 'Lösungen zeigen' : 'Board-Ansicht für alle'} onClick={() => setBoardView((b) => !b)}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
                {boardView && <path d="M4 4l16 16" />}
              </svg>
            </IconButton>
          )}
        </>
      }
      footer={footer}
    >
      <div class={`topzehn-play${ended ? ' is-ended' : ''}`}>
        <div class="topzehn-cat">
          <b>{list.title}</b>
          {ended && (
            <span class={`topzehn-cat__res is-${reason}`}>
              {reason === 'clear' ? 'Board gecleart!' : reason === 'zeit' ? 'Zeit abgelaufen' : reason === 'leben' ? 'Drei Fehler' : 'Beendet'} · +{points}
            </span>
          )}
        </div>

        {!isRank && qmView && !ended ? (
          <div class="topzehn-meter" aria-label={`${points} von ${maxPts}`}>
            {Array.from({ length: 10 }, (_, k) => (
              <span key={k} class={k < points ? 'is-on' : k >= maxPts ? 'is-none' : ''} />
            ))}
          </div>
        ) : (
        <ol class={`topzehn-tower${isRank ? ' is-rank' : ' is-open'}`}>
          {Array.from({ length: 10 }, (_, slot) => {
            // Rangliste: Slot = Platz. Offene Liste: Slot = Reihenfolge der Treffer (von unten nach oben gefüllt).
            let name = '';
            let value = '';
            let state: 'open' | 'hit' | 'miss' | 'qm' | 'extra' | 'none' = 'open';
            let itemIdx = -1;
            if (isRank) {
              const it = list.items[slot];
              itemIdx = slot;
              if (!it) state = 'none';
              else if (found.includes(slot)) {
                state = 'hit';
                name = it.n;
                value = it.v ?? '';
              } else if (ended) {
                state = 'miss';
                name = it.n;
                value = it.v ?? '';
              } else if (qmView) {
                state = 'qm';
                name = it.n;
                value = it.v ?? '';
              }
            } else {
              const order = 9 - slot; // unten zuerst
              const all = [...found.map((i) => ({ n: list.items[i].n, i })), ...extras.map((n) => ({ n, i: -1 }))];
              const f = all[order];
              if (order >= maxPts) state = 'none';
              else if (f) {
                state = f.i < 0 ? 'extra' : 'hit';
                name = f.n;
                itemIdx = f.i;
              }
            }
            const w = 70 + slot * 3.3;
            const clickable = isRank && !ended && !solo && state === 'qm';
            const cls = `topzehn-bar is-${state}${itemIdx === lastHit && state === 'hit' ? ' is-new' : ''}`;
            const body = (
              <>
                <span class="topzehn-bar__n">{isRank ? slot + 1 : ''}</span>
                <span class="topzehn-bar__name">{name}</span>
                {value && <span class="topzehn-bar__v">{value}</span>}
              </>
            );
            return (
              <li key={slot} style={{ width: `${w}%`, animationDelay: ended && state === 'miss' ? `${slot * 0.14}s` : undefined }}>
                {clickable ? (
                  <button type="button" class={cls} onClick={() => hit(slot)}>
                    {body}
                  </button>
                ) : (
                  <div class={cls}>{body}</div>
                )}
              </li>
            );
          })}
        </ol>
        )}

        {/* Quizmaster: Lösungspool bei offenen Listen */}
        {!isRank && qmView && !ended && (
          <div class="topzehn-pool">
            <div class="topzehn-pool__head">
              <span>Lösungen ({found.length}/{list.items.length}) – Treffer antippen</span>
            </div>
            {list.items.length > 14 && <TextField value={filter} onInput={setFilter} placeholder="Lösung suchen …" />}
            <div class="topzehn-pool__chips">
              {pool.map(({ it, i }) => {
                const on = found.includes(i);
                return (
                  <button type="button" key={i} class={`topzehn-chip${on ? ' is-on' : ''}`} disabled={on} onClick={() => hit(i)}>
                    {on && <IconCheck />}
                    {it.n}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Solo: Eingabe */}
        {solo && !turn.bonus && !ended && (
          <div class="topzehn-solo">
            <TextField value={guess} onInput={setGuess} onEnter={submitGuess} placeholder="Antwort eintippen …" autoFocus />
            <Button onClick={submitGuess} disabled={!guess.trim()}>
              Prüfen
            </Button>
          </div>
        )}

        {/* Auflösung offene Liste */}
        {!isRank && ended && missingCount > 0 && (
          <div class="topzehn-rest">
            <p>Das hätte auch gezählt:</p>
            <div class="topzehn-pool__chips">
              {list.items
                .map((it, i) => ({ it, i }))
                .filter(({ i }) => !found.includes(i))
                .map(({ it, i }, k) => (
                  <span key={i} class="topzehn-chip is-rest" style={{ animationDelay: `${0.2 + k * 0.05}s` }}>
                    {it.n}
                  </span>
                ))}
            </div>
          </div>
        )}
        {ended && extras.length > 0 && <p class="topzehn-note">Quizmaster-Entscheid: {extras.join(', ')}</p>}
      </div>

      <Sheet open={tipOpen} title="Tipp vom Quizmaster" onClose={() => setTipOpen(false)}>
        <p class="topzehn-tip">{list.tipp}</p>
        {list.sub && <p class="topzehn-tip__sub">{list.sub}</p>}
      </Sheet>
    </GameFrame>
  );
}
