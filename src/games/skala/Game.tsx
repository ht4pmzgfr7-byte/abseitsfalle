// Skala – Spiel. Besitzer: Spiele-Agent "skala".
import './skala.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { sfx } from '@/core/audio';
import { shuffle } from '@/core/random';
import type { GameProps, Player, Side } from '@/core/types';
import { Button, GameFrame, IconShuffle, Jersey, PassDevice, Scoreboard, TextField, burstConfetti, flash } from '@/ui';
import { PAIRS, type Pair } from './content';
import { Dial, randomTarget, zonePoints } from './Dial';

type Phase = 'cat' | 'passClue' | 'secret' | 'passRate' | 'rate' | 'reveal';

function buzz(ms: number) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* iOS */
  }
}

function goalFor(setting: unknown, n: number): number {
  const v = Number(setting);
  if (v > 0) return v;
  return n >= 5 ? 20 : 15;
}

const VERDICT: Record<number, string> = { 4: 'Volltreffer!', 3: 'Stark!', 2: 'Knapp dran', 0: 'Daneben' };

export default function Game({ sides, settings, onExit, onFinish }: GameProps) {
  const N = sides.length;
  const goal = goalFor(settings.ziel, N);
  const deck = useMemo<Pair[]>(() => shuffle(PAIRS), []);
  const [deckPos, setDeckPos] = useState(0);
  const [dg, setDg] = useState(0);
  const [turn, setTurn] = useState(0);
  const [phase, setPhase] = useState<Phase>('cat');
  const [scores, setScores] = useState<Record<string, number>>(() => Object.fromEntries(sides.map((s) => [s.id, 0])));
  const [clueCount, setClueCount] = useState<Record<string, number>>({});
  const [target, setTarget] = useState(90);
  const [needle, setNeedle] = useState(90);
  const [clue, setClue] = useState('');
  const [peek, setPeek] = useState(false);
  const [peeked, setPeeked] = useState(false);
  const [stage, setStage] = useState(0);
  const [pts, setPts] = useState<number | null>(null);
  const [sudden, setSudden] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const pair = deck[deckPos % deck.length];
  const start = dg % N;
  const clueSide = sides[(start + turn) % N];
  const rateSide = sides[(start + turn + 1) % N];
  const cluePlayer: Player = clueSide.players[(clueCount[clueSide.id] ?? 0) % Math.max(1, clueSide.players.length)] ?? (clueSide as unknown as Player);

  // Kein Spicken über den App-Wechsel
  useEffect(() => {
    const h = () => document.hidden && setPeek(false);
    document.addEventListener('visibilitychange', h);
    return () => document.removeEventListener('visibilitychange', h);
  }, []);

  const redraw = () => {
    sfx.card();
    setDeckPos((p) => p + 1);
  };

  const startSecret = () => {
    setTarget(randomTarget());
    setClue('');
    setPeeked(false);
    setPeek(false);
    setPhase('secret');
  };

  const hold = (down: boolean) => {
    if (down && !peek) {
      sfx.select();
      buzz(10);
      setPeeked(true);
    }
    setPeek(down);
  };

  const closeFlap = () => {
    setPeek(false);
    sfx.card();
    buzz(25);
    setNeedle(90);
    setPhase('passRate');
  };

  const lockIn = () => {
    sfx.whistle();
    buzz(20);
    setStage(0);
    setPts(null);
    setPhase('reveal');
    later(() => sfx.drumroll(1.2), 250);
    later(() => {
      setStage(1);
      sfx.reveal();
    }, 1550);
    later(() => {
      const p = zonePoints(target, needle);
      setPts(p);
      setStage(2);
      setScores((s) => ({ ...s, [rateSide.id]: (s[rateSide.id] ?? 0) + p }));
      if (p === 4) {
        flash('tor', 'Volltreffer!');
        burstConfetti([rateSide.color, rateSide.color2]);
      } else if (p > 0) {
        flash('richtig', `+${p}`);
        sfx.points();
      } else flash('falsch', 'Daneben');
    }, 2500);
  };

  const next = () => {
    setClueCount((c) => ({ ...c, [clueSide.id]: (c[clueSide.id] ?? 0) + 1 }));
    setPts(null);
    setStage(0);
    if (turn + 1 < N) {
      setTurn(turn + 1);
      setPhase('cat');
      sfx.card();
      return;
    }
    // Durchgang vorbei → Sieg prüfen
    const max = Math.max(...sides.map((s) => scores[s.id] ?? 0));
    const leaders = sides.filter((s) => (scores[s.id] ?? 0) === max);
    if (max >= goal && leaders.length === 1) {
      sfx.finalWhistle();
      const ranking = [...sides].sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0)).map((s) => ({ sideId: s.id, score: scores[s.id] ?? 0 }));
      onFinish({
        winners: [leaders[0].id],
        ranking,
        headline: `${leaders[0].name} liest Gedanken!`,
        detail: `${max} Punkte – Ziel war ${goal}.${sudden ? ' Entschieden im Sudden Death.' : ''}`
      });
      return;
    }
    const sd = max >= goal;
    setSudden(sd);
    if (sd) sfx.shortWhistle();
    else sfx.card();
    setDg(dg + 1);
    setTurn(0);
    setDeckPos((p) => p + 1);
    setPhase('cat');
  };

  if (phase === 'passClue')
    return (
      <PassDevice
        to={cluePlayer}
        hint="Du gibst den Hinweis. Alle anderen schauen weg!"
        onReady={startSecret}
      />
    );
  if (phase === 'passRate')
    return (
      <PassDevice
        to={rateSide}
        hint={clue ? `Hinweis von ${cluePlayer.name}: „${clue}“` : `${cluePlayer.name} sagt dir den Hinweis.`}
        buttonLabel={rateSide.players.length > 1 ? `Wir sind ${rateSide.name}` : undefined}
        onReady={() => {
          sfx.whistle();
          setPhase('rate');
        }}
      />
    );

  const board = <Scoreboard sides={sides} scores={scores} active={phase === 'cat' ? clueSide.id : rateSide.id} />;

  const labels = (
    <div class="skala-labels">
      <span class="skala-labels__l">
        <b aria-hidden="true">←</b>
        {pair.l}
      </span>
      <span class="skala-labels__r">
        {pair.r}
        <b aria-hidden="true">→</b>
      </span>
    </div>
  );

  if (phase === 'cat') {
    return (
      <GameFrame
        title="Skala"
        onExit={onExit}
        top={board}
        footer={
          <Button size="lg" onClick={() => setPhase('passClue')}>
            {cluePlayer.name} gibt den Hinweis
          </Button>
        }
      >
        <div class="skala-stage">
          <div class="skala-meta">
            <span>Durchgang {dg + 1}</span>
            <span class="skala-meta__dot" />
            <span>Ziel {goal} Punkte</span>
            {sudden && <span class="skala-meta__sd">Sudden Death</span>}
          </div>
          <div class="skala-card" key={deckPos}>
            <span class="skala-card__about">{pair.about ?? 'Fußball'}</span>
            <div class="skala-card__pair">
              <span class="skala-card__l">{pair.l}</span>
              <span class="skala-card__vs">bis</span>
              <span class="skala-card__r">{pair.r}</span>
            </div>
          </div>
          <Dial value={90} open={false} needle={false} />
          {labels}
          <div class="skala-roles">
            <div class="skala-role">
              <Jersey color={cluePlayer.color} color2={cluePlayer.color2} kit={cluePlayer.kit} size={38} />
              <span>
                <small>Hinweis</small>
                {cluePlayer.name}
              </span>
            </div>
            <span class="skala-roles__arrow" aria-hidden="true">
              →
            </span>
            <div class="skala-role">
              <Jersey color={rateSide.color} color2={rateSide.color2} kit={rateSide.kit} size={38} />
              <span>
                <small>{rateSide.players.length > 1 ? 'raten' : 'rät'}</small>
                {rateSide.name}
              </span>
            </div>
          </div>
          {turn > 0 ? (
            <p class="skala-note">Gleiche Skala, neue Rollen.</p>
          ) : (
            <div class="skala-redraw">
              <Button variant="ghost" size="sm" icon={<IconShuffle size={18} />} onClick={redraw} sound={false}>
                Andere Skala
              </Button>
            </div>
          )}
          <p class="skala-rule">Genau ein Begriff aus dem Fußball. Keine Zahlen, keine Richtungen.</p>
        </div>
      </GameFrame>
    );
  }

  if (phase === 'secret') {
    return (
      <GameFrame
        title="Skala"
        onExit={onExit}
        footer={
          <Button size="lg" disabled={!peeked} onClick={closeFlap}>
            Fertig – Klappe zu
          </Button>
        }
      >
        <div class="skala-stage">
          <p class="skala-secret">
            Nur <b>{cluePlayer.name}</b> schaut!
          </p>
          <p class="skala-sub">{peek ? 'Merk dir die Lage der Zone.' : 'Halte die Scheibe gedrückt, um das Ziel zu sehen.'}</p>
          <div class={`skala-holdwrap${peek ? ' is-down' : ''}`}>
            <Dial value={90} target={target} open={peek} peek needle={false} holdHint={peek ? undefined : 'Gedrückt halten'} onHold={hold} />
          </div>
          {labels}
          <label class="skala-cluefield">
            <span>Dein Hinweis (optional, für alle sichtbar)</span>
            <TextField value={clue} onInput={setClue} placeholder="z. B. Kimmich" maxLength={40} />
          </label>
        </div>
      </GameFrame>
    );
  }

  // rate + reveal
  const revealing = phase === 'reveal';
  return (
    <GameFrame
      title="Skala"
      onExit={onExit}
      top={board}
      footer={
        revealing ? (
          <Button size="lg" disabled={stage < 2} onClick={next}>
            Weiter
          </Button>
        ) : (
          <Button size="lg" onClick={lockIn}>
            Einloggen
          </Button>
        )
      }
    >
      <div class="skala-stage">
        <RaterLine side={rateSide} revealing={revealing} />
        <div class="skala-bubble">
          <Jersey color={cluePlayer.color} color2={cluePlayer.color2} kit={cluePlayer.kit} size={30} />
          {clue ? <q>{clue}</q> : <span class="skala-bubble__oral">{cluePlayer.name} sagt den Hinweis</span>}
        </div>
        <div class="skala-dialwrap">
          <Dial
            value={needle}
            onChange={revealing ? undefined : setNeedle}
            target={revealing ? target : undefined}
            open={revealing && stage >= 1}
            hit={stage >= 2 ? pts : null}
          />
          {revealing && stage >= 2 && pts !== null && (
            <div class={`skala-points skala-points--${pts}`} key="pts">
              <b>{pts > 0 ? `+${pts}` : '0'}</b>
              <span>{VERDICT[pts]}</span>
            </div>
          )}
        </div>
        {labels}
        {!revealing && <p class="skala-sub">Zieh den roten Zeiger dorthin, wo {cluePlayer.name} den Hinweis einordnet.</p>}
        {revealing && stage < 2 && <p class="skala-sub skala-sub--drum">Klappe auf …</p>}
        {revealing && stage >= 2 && <p class="skala-sub">{cluePlayer.name}, erklär deinen Hinweis!</p>}
      </div>
    </GameFrame>
  );
}

function RaterLine({ side, revealing }: { side: Side; revealing: boolean }) {
  return (
    <p class="skala-rater">
      <span class="skala-rater__dot" style={{ background: side.color }} />
      {revealing ? `Auflösung für ${side.name}` : `${side.name} ${side.players.length > 1 ? 'stellen' : 'stellt'} den Zeiger`}
    </p>
  );
}
