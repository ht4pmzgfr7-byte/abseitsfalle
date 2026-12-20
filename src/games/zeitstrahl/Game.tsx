// Zeitstrahl – Fußballmomente chronologisch einordnen. Besitzer: Spiele-Agent "zeitstrahl".
import './zeitstrahl.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameProps } from '@/core/types';
import { sfx } from '@/core/audio';
import { shuffle } from '@/core/random';
import { Button, GameFrame, Jersey, PassDevice, Scoreboard, Spinner, burstConfetti, confirm, flash } from '@/ui';
import type { ZCard } from './content';

type Phase = 'start' | 'pass' | 'place' | 'stealpass' | 'steal' | 'reveal' | 'roundend';

interface Outcome {
  ok: boolean;
  exact: boolean;
  stealer?: string;
  stealOk?: boolean;
  to: string | null;
  tokenGain: boolean;
}

const MIN_YEAR = 1850;
const MAX_YEAR = 2026;

function fits(line: ZCard[], gap: number, year: number): boolean {
  const l = line[gap - 1];
  const r = line[gap];
  return (!l || l.year <= year) && (!r || year <= r.year);
}
function insertSorted(line: ZCard[], c: ZCard): ZCard[] {
  const out = [...line, c];
  out.sort((a, b) => a.year - b.year);
  return out;
}
function guessYear(line: ZCard[], gap: number): number {
  const l = line[gap - 1]?.year;
  const r = line[gap]?.year;
  if (l !== undefined && r !== undefined) return Math.round((l + r) / 2);
  if (l !== undefined) return Math.min(MAX_YEAR, l + 5);
  if (r !== undefined) return Math.max(MIN_YEAR, r - 5);
  return 2000;
}
function gapLabel(line: ZCard[], gap: number): string {
  const l = line[gap - 1];
  const r = line[gap];
  if (l && r) return `zwischen ${l.year} und ${r.year}`;
  if (l) return `nach ${l.year}`;
  if (r) return `vor ${r.year}`;
  return 'irgendwo';
}

export default function Game({ sides, settings, onExit, onFinish }: GameProps) {
  const [cards, setCards] = useState<ZCard[] | null>(null);
  useEffect(() => {
    void import('./content').then((m) => setCards(m.CARDS));
  }, []);

  const ziel = Math.max(3, Number(settings.ziel ?? 10));
  const runden = Math.max(1, Number(settings.runden ?? 2));
  const allowSteal = settings.klauen !== false && sides.length > 1;

  const deck = useRef<ZCard[]>([]);
  const [round, setRound] = useState(1);
  const [active, setActive] = useState(0);
  const [phase, setPhase] = useState<Phase>('start');
  const [lines, setLines] = useState<Record<string, ZCard[]>>({});
  const [tokens, setTokens] = useState<Record<string, number>>(() => Object.fromEntries(sides.map((s) => [s.id, 2])));
  const [totals, setTotals] = useState<Record<string, number>>(() => Object.fromEntries(sides.map((s) => [s.id, 0])));
  const [card, setCard] = useState<ZCard | null>(null);
  const [gap, setGap] = useState<number | null>(null);
  const [year, setYear] = useState(2000);
  const [queue, setQueue] = useState<string[]>([]);
  const [stealGap, setStealGap] = useState<number | null>(null);
  const [steal, setSteal] = useState<{ side: string; gap: number } | null>(null);
  const [out, setOut] = useState<Outcome | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [newId, setNewId] = useState<string | null>(null);
  const [roundWinner, setRoundWinner] = useState<string | null>(null);
  const [turns, setTurns] = useState(0);

  const side = sides[active];
  const sideById = (id: string) => sides.find((s) => s.id === id)!;
  const myLine = lines[side?.id] ?? [];

  const draw = (): ZCard => {
    if (!deck.current.length) {
      const inUse = new Set(Object.values(lines).flat().map((c) => c.id));
      deck.current = shuffle((cards ?? []).filter((c) => !inUse.has(c.id)));
    }
    return deck.current.pop()!;
  };

  /* ---------- Runde starten ---------- */
  const startRound = (r: number) => {
    if (!cards) return;
    if (r === 1) deck.current = shuffle(cards);
    const fresh: Record<string, ZCard[]> = {};
    for (const s of sides) fresh[s.id] = [draw()];
    setLines(fresh);
    if (r > 1) setTokens((t) => Object.fromEntries(sides.map((s) => [s.id, Math.min(4, Math.max(2, t[s.id] ?? 2))])));
    setActive((r - 1) % sides.length);
    setRound(r);
    setRoundWinner(null);
    setPhase('start');
  };
  useEffect(() => {
    if (cards && !Object.keys(lines).length) startRound(1);
  }, [cards]);

  /* ---------- Zug ---------- */
  const beginTurn = () => {
    const c = draw();
    setCard(c);
    setGap(null);
    setStealGap(null);
    setSteal(null);
    setOut(null);
    setFlipped(false);
    setNewId(null);
    setPhase('place');
    sfx.card();
  };

  const chooseGap = (g: number) => {
    setGap(g);
    setYear(guessYear(myLine, g));
    sfx.select();
  };

  const skip = async () => {
    if ((tokens[side.id] ?? 0) < 2) return;
    if (!(await confirm({ title: 'Karte überspringen?', message: 'Das kostet 2 Tokens. Du ziehst eine neue Karte.', ok: 'Überspringen' }))) return;
    setTokens((t) => ({ ...t, [side.id]: t[side.id] - 2 }));
    const c = draw();
    setCard(c);
    setGap(null);
    sfx.card();
  };

  const lockIn = () => {
    if (gap === null) return;
    sfx.select();
    const q: string[] = [];
    if (allowSteal) {
      for (let k = 1; k < sides.length; k++) {
        const s = sides[(active + k) % sides.length];
        if ((tokens[s.id] ?? 0) >= 1) q.push(s.id);
      }
    }
    if (q.length) {
      setQueue(q);
      setPhase('stealpass');
    } else reveal(null);
  };

  const passSteal = () => {
    const rest = queue.slice(1);
    setStealGap(null);
    if (rest.length) {
      setQueue(rest);
      setPhase('stealpass');
    } else reveal(null);
  };
  const doSteal = () => {
    if (stealGap === null) return;
    const sid = queue[0];
    setTokens((t) => ({ ...t, [sid]: t[sid] - 1 }));
    sfx.points();
    const s = { side: sid, gap: stealGap };
    setSteal(s);
    reveal(s);
  };

  /* ---------- Aufdecken ---------- */
  const reveal = (st: { side: string; gap: number } | null) => {
    if (!card || gap === null) return;
    setPhase('reveal');
    setTurns((n) => n + 1);
    sfx.drumroll(1.3);
    const ok = fits(myLine, gap, card.year);
    const exact = ok && year === card.year;
    const stealOk = !ok && !!st && fits(myLine, st.gap, card.year);
    const to = ok ? side.id : stealOk ? st!.side : null;
    const o: Outcome = { ok, exact, stealer: st?.side, stealOk: st ? stealOk : undefined, to, tokenGain: exact && (tokens[side.id] ?? 0) < 4 };
    window.setTimeout(() => {
      setFlipped(true);
      sfx.reveal();
    }, 1400);
    window.setTimeout(() => {
      setOut(o);
      if (to) {
        setLines((L) => ({ ...L, [to]: insertSorted(L[to] ?? [], card) }));
        setNewId(card.id);
      }
      if (o.tokenGain) setTokens((t) => ({ ...t, [side.id]: Math.min(4, t[side.id] + 1) }));
      if (ok) {
        sfx.correct();
        if (exact) window.setTimeout(() => flash('richtig', 'Jahr exakt! +1 Token', { sound: false }), 250);
      } else if (stealOk) {
        sfx.goal();
      } else {
        sfx.wrong();
      }
    }, 2050);
  };

  // Rundenende prüfen
  useEffect(() => {
    if (phase !== 'reveal' || !out) return;
    const done = sides.find((s) => (lines[s.id]?.length ?? 0) >= ziel);
    if (done && !roundWinner) setRoundWinner(done.id);
  }, [lines, out]);

  const nextTurn = () => {
    if (roundWinner) {
      const gained: Record<string, number> = {};
      for (const s of sides) gained[s.id] = s.id === roundWinner ? ziel : Math.min(ziel, lines[s.id]?.length ?? 0);
      setTotals((t) => Object.fromEntries(sides.map((s) => [s.id, (t[s.id] ?? 0) + gained[s.id]])));
      setPhase('roundend');
      sfx.finalWhistle();
      const w = sideById(roundWinner);
      window.setTimeout(() => {
        sfx.cheer();
        burstConfetti([w.color, w.color2, '#ffd23f']);
      }, 400);
      return;
    }
    setActive((a) => (a + 1) % sides.length);
    setPhase(sides.length > 1 ? 'pass' : 'place');
    if (sides.length === 1) beginTurnSolo();
  };
  const beginTurnSolo = () => {
    window.setTimeout(beginTurn, 0);
  };

  const afterRound = () => {
    if (round < runden) {
      startRound(round + 1);
      return;
    }
    const ranking = [...sides].sort((a, b) => (totals[b.id] ?? 0) - (totals[a.id] ?? 0));
    const max = totals[ranking[0].id] ?? 0;
    const winners = ranking.filter((s) => (totals[s.id] ?? 0) === max).map((s) => s.id);
    onFinish({
      winners,
      ranking: ranking.map((s) => ({ sideId: s.id, score: totals[s.id] ?? 0 })),
      headline:
        sides.length === 1
          ? `Zeitstrahl komplett in ${turns} Zügen`
          : winners.length > 1
            ? `Gleichstand mit ${max} Punkten`
            : `${ranking[0].name} beherrscht die Zeit`,
      detail: runden > 1 ? `${runden} Runden, Punkte addiert.` : undefined
    });
  };

  /* ---------- Render ---------- */
  if (!cards || !Object.keys(lines).length) {
    return (
      <GameFrame title="Zeitstrahl" onExit={onExit}>
        <Spinner label="Karten werden gemischt …" />
      </GameFrame>
    );
  }

  const counts = Object.fromEntries(sides.map((s) => [s.id, `${lines[s.id]?.length ?? 0}/${ziel}`]));
  const board = sides.length > 1 ? <Scoreboard sides={sides} scores={counts} active={side.id} compact={sides.length > 2} /> : undefined;

  if (phase === 'start') {
    return (
      <GameFrame
        title="Zeitstrahl"
        onExit={onExit}
        footer={
          <Button
            size="lg"
            onClick={() => {
              sfx.whistle();
              if (sides.length > 1) setPhase('pass');
              else beginTurn();
            }}
          >
            {round === 1 ? 'Anpfiff' : `Runde ${round} starten`}
          </Button>
        }
      >
        <div class="zeitstrahl-startscreen">
          <p class="zeitstrahl-kicker">{runden > 1 ? `Runde ${round} von ${runden}` : 'Startkarten'}</p>
          <h2>Jeder bekommt eine Startkarte</h2>
          <p class="zeitstrahl-muted">Sie ist der Anker deines Zeitstrahls und zählt schon als erste Karte. Ziel: {ziel} Karten.</p>
          <div class="zeitstrahl-starts">
            {sides.map((s, i) => {
              const c = lines[s.id][0];
              return (
                <div class="zeitstrahl-startrow" key={s.id} style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
                  <Jersey color={s.color} color2={s.color2} kit={s.kit} size={30} />
                  <div class="zeitstrahl-startrow__txt">
                    <b>{s.name}</b>
                    <span>{c.text}</span>
                  </div>
                  <span class="zeitstrahl-startrow__y">{c.year}</span>
                  <Tokens n={tokens[s.id] ?? 0} small />
                </div>
              );
            })}
          </div>
        </div>
      </GameFrame>
    );
  }

  if (phase === 'pass') {
    return <PassDevice to={side} hint="Zieh eine Karte und leg sie in deinen Zeitstrahl. Die anderen schauen nicht aufs Jahr – das kennt ohnehin niemand." onReady={beginTurn} />;
  }

  if (phase === 'stealpass') {
    const s = sideById(queue[0]);
    return (
      <PassDevice
        to={s}
        hint={`${side.name} hat die Karte ${gap !== null ? gapLabel(myLine, gap) : ''} gelegt. Willst du für 1 Token klauen?`}
        onReady={() => {
          setStealGap(null);
          setPhase('steal');
        }}
      />
    );
  }

  if (phase === 'roundend') {
    const w = sideById(roundWinner!);
    const rows = [...sides].sort((a, b) => (totals[b.id] ?? 0) - (totals[a.id] ?? 0));
    return (
      <GameFrame title="Zeitstrahl" onExit={onExit} footer={<Button size="lg" onClick={afterRound}>{round < runden ? `Runde ${round + 1}` : 'Zur Siegerehrung'}</Button>}>
        <div class="zeitstrahl-roundend">
          <Jersey color={w.color} color2={w.color2} kit={w.kit} size={90} />
          <p class="zeitstrahl-kicker">Runde {round} geht an</p>
          <h2>{w.name}</h2>
          {sides.length > 1 && (
            <ol class="zeitstrahl-table">
              {rows.map((s, i) => (
                <li key={s.id} class={s.id === w.id ? 'is-win' : ''} style={{ animationDelay: `${0.3 + i * 0.08}s` }}>
                  <span class="zeitstrahl-table__pos">{i + 1}</span>
                  <Jersey color={s.color} color2={s.color2} kit={s.kit} size={24} />
                  <span class="zeitstrahl-table__name">{s.name}</span>
                  <span class="zeitstrahl-table__cards">{lines[s.id]?.length ?? 0} Karten</span>
                  <b>{totals[s.id] ?? 0}</b>
                </li>
              ))}
            </ol>
          )}
          <Timeline cards={lines[w.id] ?? []} compact />
        </div>
      </GameFrame>
    );
  }

  if (!card) return null;

  /* ---------- Einordnen / Klauen / Aufdecken ---------- */
  const stealer = phase === 'steal' ? sideById(queue[0]) : steal ? sideById(steal.side) : null;
  const hud = (
    <div class="zeitstrahl-hud">
      <div class="zeitstrahl-hud__who">
        <Jersey color={(phase === 'steal' ? stealer! : side).color} color2={(phase === 'steal' ? stealer! : side).color2} kit={(phase === 'steal' ? stealer! : side).kit} size={30} />
        <div>
          <span>{phase === 'steal' ? 'Klau-Chance' : phase === 'reveal' ? 'Aufdecken' : 'Am Zug'}</span>
          <b>{(phase === 'steal' ? stealer! : side).name}</b>
        </div>
      </div>
      <Tokens n={tokens[(phase === 'steal' ? stealer! : side).id] ?? 0} />
    </div>
  );

  let footer;
  if (phase === 'place') {
    footer = (
      <>
        <Button variant="ghost" disabled={(tokens[side.id] ?? 0) < 2} onClick={skip}>
          Überspringen (2)
        </Button>
        <Button size="lg" disabled={gap === null} onClick={lockIn}>
          {gap === null ? 'Lücke wählen' : `${year} einloggen`}
        </Button>
      </>
    );
  } else if (phase === 'steal') {
    footer = (
      <>
        <Button variant="secondary" onClick={passSteal}>
          Passt
        </Button>
        <Button size="lg" disabled={stealGap === null} onClick={doSteal}>
          Klauen (1 Token)
        </Button>
      </>
    );
  } else {
    footer = (
      <Button size="lg" disabled={!out} onClick={nextTurn}>
        {roundWinner ? 'Runde beendet!' : sides.length > 1 ? `Weiter: ${sides[(active + 1) % sides.length].name}` : 'Nächste Karte'}
      </Button>
    );
  }

  let banner = null;
  if (phase === 'reveal' && out) {
    let txt = '';
    let tone = 'ok';
    if (out.ok) txt = out.exact ? `Richtig eingeordnet – und das Jahr exakt getroffen!` : 'Richtig eingeordnet!';
    else if (out.stealOk) {
      txt = `Falsch! ${sideById(out.stealer!).name} klaut die Karte.`;
      tone = 'steal';
    } else {
      txt = out.stealer ? `Falsch – und ${sideById(out.stealer).name} lag auch daneben. Karte weg, Token weg.` : 'Falsch eingeordnet. Die Karte ist weg.';
      tone = 'bad';
    }
    if (out.ok && out.stealer) txt += ` ${sideById(out.stealer).name} verliert den Token.`;
    banner = <p class={`zeitstrahl-banner is-${tone}`}>{txt}</p>;
  }

  const shownLine = phase === 'reveal' && out?.to ? lines[out.to] ?? [] : myLine;
  const lineOwner = phase === 'reveal' && out?.to ? sideById(out.to) : side;

  return (
    <GameFrame title="Zeitstrahl" onExit={onExit} top={<div class="zeitstrahl-tops">{board}{hud}</div>} footer={footer}>
      <div class="zeitstrahl-stage">
        <DrawnCard card={card} flipped={flipped} discarded={phase === 'reveal' && !!out && !out.to} />

        {phase === 'place' && gap !== null && (
          <div class="zeitstrahl-year">
            <span class="zeitstrahl-year__lbl">Dein Jahr</span>
            <div class="zeitstrahl-year__row">
              <button type="button" onClick={() => { setYear((y) => Math.max(MIN_YEAR, y - 10)); sfx.tap(); }} aria-label="10 Jahre früher">−10</button>
              <button type="button" onClick={() => { setYear((y) => Math.max(MIN_YEAR, y - 1)); sfx.tap(); }} aria-label="1 Jahr früher">−1</button>
              <output>{year}</output>
              <button type="button" onClick={() => { setYear((y) => Math.min(MAX_YEAR, y + 1)); sfx.tap(); }} aria-label="1 Jahr später">+1</button>
              <button type="button" onClick={() => { setYear((y) => Math.min(MAX_YEAR, y + 10)); sfx.tap(); }} aria-label="10 Jahre später">+10</button>
            </div>
            <span class="zeitstrahl-muted">Exakt getroffen = +1 Token. Zählt aber nur die Lücke.</span>
          </div>
        )}

        {phase === 'steal' && (
          <p class="zeitstrahl-hint">
            {side.name} sagt: <b>{gap !== null ? gapLabel(myLine, gap) : ''}</b>. Glaubst du, es gehört woandershin? Tippe eine andere Lücke in {side.name}s Zeitstrahl.
          </p>
        )}
        {phase === 'place' && gap === null && <p class="zeitstrahl-hint">Tippe die Lücke, in die das Ereignis gehört.</p>}
        {banner}

        <div class="zeitstrahl-linehead">
          <Jersey color={lineOwner.color} color2={lineOwner.color2} kit={lineOwner.kit} size={20} />
          <span>Zeitstrahl von {lineOwner.name}</span>
          <b>
            {shownLine.length}/{ziel}
          </b>
        </div>
        <Timeline
          cards={shownLine}
          gapSel={phase === 'place' ? gap : phase === 'steal' ? stealGap : null}
          mark={phase === 'steal' || (phase === 'reveal' && !out?.to) ? gap : null}
          onGap={phase === 'place' ? chooseGap : phase === 'steal' ? (g) => (g !== gap ? (setStealGap(g), sfx.select()) : undefined) : undefined}
          ghost={phase === 'place' || phase === 'steal' ? card : null}
          newId={newId}
          markLabel={side.name}
        />
      </div>
    </GameFrame>
  );
}

/* ---------- Bausteine ---------- */

function Tokens({ n, small }: { n: number; small?: boolean }) {
  return (
    <span class={`zeitstrahl-tokens${small ? ' is-small' : ''}`} aria-label={`${n} von 4 Tokens`}>
      {[0, 1, 2, 3].map((i) => (
        <i key={i} class={i < n ? 'is-on' : ''} />
      ))}
    </span>
  );
}

function DrawnCard({ card, flipped, discarded }: { card: ZCard; flipped: boolean; discarded: boolean }) {
  return (
    <div class={`zeitstrahl-draw${flipped ? ' is-flipped' : ''}${discarded ? ' is-discarded' : ''}`} key={card.id}>
      <div class="zeitstrahl-draw__inner">
        <div class="zeitstrahl-draw__face zeitstrahl-draw__front">
          <span class="zeitstrahl-draw__q">?</span>
          <p>{card.text}</p>
        </div>
        <div class="zeitstrahl-draw__face zeitstrahl-draw__back">
          <span class="zeitstrahl-draw__year">{card.year}</span>
          <p>{card.text}</p>
        </div>
      </div>
    </div>
  );
}

function Timeline({
  cards,
  gapSel,
  onGap,
  mark,
  ghost,
  newId,
  compact,
  markLabel
}: {
  cards: ZCard[];
  gapSel?: number | null;
  onGap?: (g: number) => void;
  mark?: number | null;
  ghost?: ZCard | null;
  newId?: string | null;
  compact?: boolean;
  markLabel?: string;
}) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (!newId) return;
    const t = window.setTimeout(() => ref.current?.querySelector('.is-new')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
    return () => window.clearTimeout(t);
  }, [newId]);
  const items = [];
  for (let g = 0; g <= cards.length; g++) {
    if (onGap || mark === g) {
      const sel = gapSel === g;
      const isMark = mark === g;
      items.push(
        <li key={`g${g}`} class={`zeitstrahl-gap${sel ? ' is-sel' : ''}${isMark ? ' is-mark' : ''}`}>
          {onGap && !isMark ? (
            <button type="button" onClick={() => onGap(g)} aria-label={`Hier einordnen, ${gapLabel(cards, g)}`}>
              {sel && ghost ? (
                <span class="zeitstrahl-ghost">
                  <b>?</b>
                  {ghost.text}
                </span>
              ) : (
                <span class="zeitstrahl-gap__plus">+</span>
              )}
            </button>
          ) : (
            <span class="zeitstrahl-gap__mark">{isMark ? `Tipp von ${markLabel ?? ''}` : ''}</span>
          )}
        </li>
      );
    }
    const c = cards[g];
    if (c)
      items.push(
        <li key={c.id} class={`zeitstrahl-item${c.id === newId ? ' is-new' : ''}`}>
          <span class="zeitstrahl-item__y">{c.year}</span>
          <span class="zeitstrahl-item__t">{c.text}</span>
        </li>
      );
  }
  return (
    <ol class={`zeitstrahl-line${compact ? ' is-compact' : ''}${onGap ? ' is-pick' : ''}`} ref={ref}>
      {items}
    </ol>
  );
}
