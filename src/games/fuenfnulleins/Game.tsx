// 501 – Fußball-Darts. Besitzer: Spiele-Agent "fuenfnulleins".
import './fuenfnulleins.css';
import { useMemo, useState } from 'preact/hooks';
import type { GameProps, Side } from '@/core/types';
import { sfx } from '@/core/audio';
import { pick, shuffle } from '@/core/random';
import { normalize, transfermarktUrl, useDb } from '@/data';
import type { ClubRec, PlayerRec } from '@/data';
import {
  askClub,
  askPlayer,
  type HintContext,
  askText,
  burstConfetti,
  Button,
  flash,
  GameFrame,
  IconBack,
  IconButton,
  IconCheck,
  IconExternal,
  IconPlus,
  IconShuffle,
  Jersey,
  Scoreboard,
  Segmented,
  Sheet,
  SlotReel,
  Spinner,
  TextField,
  TimerBar,
  useCountdown
} from '@/ui';
import { BULL_QUESTIONS, CATEGORIES, type Cat501, type ObjKind } from './content';
import { dbRuleNote, dbValue, type DbSuggestion } from './dbvalue';
import { Dartboard, Keypad, ThrowFx, TweenNumber, type FxKind, type ThrowFxReq } from './Board';

type Scoring = 'rest' | 'ueberschuss' | 'legs';
type Phase = 'draw' | 'bull' | 'play' | 'legEnd';

interface Throw {
  obj: string;
  value: number;
  before: number;
  after: number;
  kind: FxKind;
  by: string;
}
interface Leg {
  cat: Cat501;
  order: string[];
  turn: number;
  rests: Record<string, number>;
  throws: Record<string, Throw[]>;
  used: string[];
}
interface LegResult {
  cat: Cat501;
  winner: string;
  points: number;
  overshoot: number;
}
interface Entry {
  name: string;
  key: string;
  player?: PlayerRec;
  club?: ClubRec;
  /** Zahl aus der Datenbank (falls vorhanden); belegt die Eingabe vor */
  sugg?: DbSuggestion | null;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function legPoints(scoring: Scoring, leg: Leg, winner: string): { points: number; overshoot: number } {
  const overshoot = -Math.min(0, leg.rests[winner]);
  if (scoring === 'legs') return { points: 1, overshoot };
  if (scoring === 'ueberschuss') return { points: 10 - overshoot, overshoot };
  const others = leg.order.filter((id) => id !== winner).reduce((s, id) => s + Math.max(0, leg.rests[id]), 0);
  return { points: others, overshoot };
}

const OBJ_OPTS: { value: ObjKind; label: string }[] = [
  { value: 'player', label: 'Spieler' },
  { value: 'club', label: 'Verein' },
  { value: 'free', label: 'Frei' }
];
const START_OPTS = ['101', '201', '301', '501'].map((v) => ({ value: v, label: v }));

export default function Game({ sides, settings, onExit, onFinish }: GameProps) {
  const db = useDb();
  const legsTotal = Number(settings.legs ?? 5) || 5;
  const scoring = (settings.wertung as Scoring) || 'rest';
  const bullMode = (settings.bull as string) || 'frage';
  const turnSecs = Number(settings.zeit ?? 0) || 0;
  const n = sides.length;
  const sideById = useMemo(() => Object.fromEntries(sides.map((s) => [s.id, s])), [sides]);

  const [pot, setPot] = useState<Cat501[]>(() => {
    const p = shuffle(CATEGORIES);
    // Test-Abkürzung: ?cat=<kategorie-id> legt diese Kategorie als erste in den Pot.
    const want = new URLSearchParams(location.search).get('cat');
    const at = want ? p.findIndex((c) => c.id === want) : -1;
    return at > 0 ? [p[at], ...p.slice(0, at), ...p.slice(at + 1)] : p;
  });
  const [potIdx, setPotIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('draw');
  const [starter, setStarter] = useState(0);
  const [results, setResults] = useState<LegResult[]>([]);
  const [extraLegs, setExtraLegs] = useState(0);
  const [leg, setLeg] = useState<Leg | null>(null);
  const [undo, setUndo] = useState<{ leg: Leg; results: LegResult[]; phase: Phase }[]>([]);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [val, setVal] = useState('');
  /** true = Wert kommt unverändert aus der Datenbank: die nächste Ziffer ersetzt ihn */
  const [fresh, setFresh] = useState(false);
  const [fx, setFx] = useState<ThrowFxReq | null>(null);
  const [busy, setBusy] = useState(false);

  const legIdx = results.length;
  const points = useMemo(() => {
    const p: Record<string, number> = Object.fromEntries(sides.map((s) => [s.id, 0]));
    results.forEach((r) => (p[r.winner] += r.points));
    return p;
  }, [results, sides]);

  const activeId = phase === 'play' && leg ? leg.order[leg.turn] : null;
  const active = activeId ? sideById[activeId] : null;
  const throwerOf = (s: Side, l: Leg) => s.players[(l.throws[s.id]?.length ?? 0) % Math.max(1, s.players.length)];

  /* ---------- Zeitlimit ---------- */
  const throwCount = leg ? Object.values(leg.throws).reduce((a, t) => a + t.length, 0) : 0;
  const timerOn = turnSecs > 0 && phase === 'play' && !entry && !fx && !busy;
  const left = useCountdown(turnSecs || 1, timerOn, () => commit(0, '—', 'zeit'), `${legIdx}-${throwCount}`);

  /* ---------- Leg starten ---------- */
  const startLeg = (cat: Cat501, startIdx = starter) => {
    const first = (startIdx + legIdx) % n;
    const order = Array.from({ length: n }, (_, i) => sides[(first + i) % n].id);
    setLeg({
      cat,
      order,
      turn: 0,
      rests: Object.fromEntries(sides.map((s) => [s.id, cat.start])),
      throws: Object.fromEntries(sides.map((s) => [s.id, []])),
      used: []
    });
    setUndo([]);
    setPhase('play');
    sfx.whistle();
  };

  /* ---------- Wurf ---------- */
  const nameIt = async () => {
    if (!leg || !active) return;
    const cat = leg.cat;
    const thrower = throwerOf(active, leg);
    const title = `${cat.objLabel} nennen`;
    const subtitle = `${thrower?.name ?? active.name} · ${cat.title}`;
    let e: Entry | null = null;
    setBusy(true);
    if (cat.obj === 'player') {
      const r = await askPlayer({ title, subtitle, exclude: leg.used, context: hintContext501(cat) });
      if (r) e = { name: r.text, key: r.player?.id ?? 'n:' + normalize(r.text), player: r.player };
    } else if (cat.obj === 'club') {
      const r = await askClub({ title, subtitle, exclude: leg.used });
      if (r) e = { name: r.text, key: r.club?.id ?? 'n:' + normalize(r.text), club: r.club };
    } else {
      const r = await askText({ title, subtitle, placeholder: `${cat.objLabel} …`, ok: 'Nennen' });
      if (r) e = { name: r, key: 'n:' + normalize(r) };
    }
    setBusy(false);
    if (!e) return;
    if (leg.used.includes(e.key)) {
      flash('falsch', 'Schon genannt');
      return;
    }
    sfx.select();
    const sugg = db ? dbValue(db, leg.cat.db, e.player) : null;
    setVal(sugg ? String(sugg.value) : '');
    setFresh(!!sugg);
    setEntry({ ...e, sugg });
  };

  const commit = (value: number, obj: string, forced?: 'passt' | 'aus' | 'zeit', key?: string) => {
    if (!leg || !active) return;
    const l = clone(leg);
    const sid = active.id;
    const before = l.rests[sid];
    let kind: FxKind;
    let after = before;
    if (forced) kind = forced;
    else if (value > 180) kind = 'drueber';
    else if (before - value < -9) kind = 'ueberworfen';
    else {
      after = before - value;
      kind = after <= 0 ? 'finish' : 'ok';
    }
    const by = throwerOf(active, l)?.name ?? active.name;
    l.throws[sid].push({ obj, value: forced ? 0 : value, before, after, kind, by });
    l.rests[sid] = after;
    if (key) l.used.push(key);
    setUndo((u) => [...u, { leg: clone(leg), results, phase }]);
    setEntry(null);
    setFx({ key: Date.now(), kind, value, name: obj, color: active.color });
    if (kind === 'finish') {
      const pts = legPoints(scoring, l, sid);
      setLeg(l);
      setResults((r) => [...r, { cat: l.cat, winner: sid, points: pts.points, overshoot: pts.overshoot }]);
    } else {
      l.turn = (l.turn + 1) % l.order.length;
      setLeg(l);
    }
  };

  const fxDone = () => {
    const was = fx;
    setFx(null);
    if (was?.kind === 'finish') {
      flash('tor', 'Checkout!');
      burstConfetti(active ? [active.color, active.color2] : []);
      setPhase('legEnd');
    }
  };

  const doUndo = () => {
    const last = undo[undo.length - 1];
    if (!last) return;
    sfx.card();
    setUndo(undo.slice(0, -1));
    setLeg(last.leg);
    setResults(last.results);
    setPhase(last.phase === 'legEnd' ? 'play' : last.phase);
    setEntry(null);
  };

  /* ---------- Spielende ---------- */
  const need = Math.ceil(legsTotal / 2);
  const decided = () => {
    const vals = sides.map((s) => points[s.id]);
    const max = Math.max(...vals);
    const top = sides.filter((s) => points[s.id] === max);
    const regularDone = scoring === 'legs' ? max >= need || legIdx >= legsTotal : legIdx >= legsTotal;
    if (!regularDone) return { over: false, top };
    if (top.length > 1 && extraLegs < 1) return { over: false, top, tiebreak: true };
    return { over: true, top };
  };

  const next = () => {
    const d = decided();
    if (d.over) {
      sfx.finalWhistle();
      const ranking = [...sides].sort((a, b) => points[b.id] - points[a.id]).map((s) => ({ sideId: s.id, score: points[s.id] }));
      const winners = d.top.length === 1 ? [d.top[0].id] : [];
      const w = d.top[0];
      onFinish({
        winners,
        ranking,
        headline: winners.length ? `${w.name} macht den Checkout!` : 'Unentschieden!',
        detail: `${points[w.id]} ${scoring === 'legs' ? 'Legs' : 'Punkte'} nach ${legIdx} Kategorien`
      });
      return;
    }
    if (d.tiebreak) setExtraLegs((x) => x + 1);
    setLeg(null);
    setUndo([]);
    setPotIdx((i) => i + 1);
    setPhase('draw');
  };

  /* ---------- Render ---------- */
  const scores: Record<string, number> = points;
  const top = (
    <div class="fuenfnulleins-top">
      <Scoreboard sides={sides} scores={scores} active={activeId} compact={n > 2} />
      <div class="fuenfnulleins-top__meta">
        <span>
          Kategorie {Math.min(legIdx + 1, legsTotal + extraLegs)}
          <small>/{legsTotal + extraLegs}</small>
        </span>
        <span>{scoring === 'rest' ? 'Punkte = Rest der Gegner' : scoring === 'ueberschuss' ? 'Punkte = 10 − Überschuss' : `Legs · bis ${need}`}</span>
      </div>
    </div>
  );

  const right =
    undo.length > 0 && (phase === 'play' || phase === 'legEnd') && !fx ? (
      <IconButton label="Letzten Wurf zurücknehmen" onClick={doUndo}>
        <UndoIcon />
      </IconButton>
    ) : null;

  let body;
  let footer;
  if (phase === 'draw') {
    const drawer = sides[(starter + legIdx) % n];
    body = (
      <DrawView
        key={legIdx}
        drawer={drawer}
        pot={pot}
        idx={potIdx % pot.length}
        legNo={legIdx + 1}
        tiebreak={extraLegs > 0 && legIdx >= legsTotal}
        onReroll={() => setPotIdx((i) => i + 1)}
        onCustom={(c) => {
          const at = potIdx % pot.length;
          setPot((p) => [...p.slice(0, at), c, ...p.slice(at)]);
        }}
        onGo={(cat) => {
          if (legIdx === 0) setPhase('bull');
          else startLeg(cat);
        }}
        bullNext={legIdx === 0}
      />
    );
  } else if (phase === 'bull') {
    body = (
      <BullView
        sides={sides}
        mode={bullMode}
        onDone={(idx) => {
          setStarter(idx);
          startLeg(pot[potIdx % pot.length], idx);
        }}
      />
    );
  } else if (phase === 'play' && leg) {
    const thrower = active ? throwerOf(active, leg) : null;
    body = (
      <>
        <CatCard cat={leg.cat} legNo={legIdx + 1} />
        {active && (
          <div class="fuenfnulleins-turn" style={{ ['--sc' as string]: active.color }}>
            <Jersey color={active.color} color2={active.color2} kit={active.kit} size={34} />
            <div class="fuenfnulleins-turn__txt">
              <b>{active.name}</b>
              <span>{active.players.length > 1 && thrower ? `${thrower.name} wirft` : 'ist am Wurf'} · noch {leg.rests[active.id]}</span>
            </div>
            {turnSecs > 0 && (
              <div class="fuenfnulleins-turn__timer">
                <TimerBar left={left} total={turnSecs} />
              </div>
            )}
          </div>
        )}
        <div class={`fuenfnulleins-cols fuenfnulleins-cols--${Math.min(n, 4)}`}>
          {sides.map((s) => (
            <Column key={s.id} side={s} leg={leg} active={s.id === activeId} />
          ))}
        </div>
      </>
    );
    footer = (
      <>
        <Button variant="secondary" onClick={() => commit(0, 'Ausgesetzt', 'aus')} disabled={!!fx || busy}>
          Aussetzen
        </Button>
        <Button size="lg" onClick={nameIt} disabled={!!fx || busy} class="fuenfnulleins-throwbtn">
          {leg.cat.objLabel} nennen
        </Button>
      </>
    );
  } else if (phase === 'legEnd' && leg) {
    const r = results[results.length - 1];
    const w = r ? sideById[r.winner] : null;
    const d = r ? decided() : null;
    body = w && r && (
      <LegEndView winner={w} r={r} leg={leg} sides={sides} scoring={scoring} points={points} tiebreak={!!d?.tiebreak} />
    );
    footer = (
      <Button size="lg" onClick={next}>
        {d?.over ? 'Zum Ergebnis' : d?.tiebreak ? 'Entscheidungs-Kategorie' : 'Nächste Kategorie'}
      </Button>
    );
  }

  // Eingabe der Zahl: ersetzt Kopf, Spielfläche und Wurf-Footer des Rahmens (keine zweite fixierte Leiste).
  const entering = !!(entry && leg && active);
  return (
    <GameFrame
      title="501"
      onExit={onExit}
      top={entering ? undefined : top}
      footer={
        entering ? (
          <EntryActions cat={leg!.cat} entry={entry!} val={val} onThrow={(v) => commit(v, entry!.name, undefined, entry!.key)} onInvalid={() => commit(0, entry!.name, 'passt', entry!.key)} />
        ) : (
          footer
        )
      }
      right={entering ? null : right}
      class="fuenfnulleins"
    >
      {entering ? (
        <EntryBody
          entry={entry!}
          cat={leg!.cat}
          rest={leg!.rests[active!.id]}
          side={active!}
          val={val}
          fresh={fresh}
          dbVersion={db?.version}
          onVal={(v) => {
            setVal(v);
            setFresh(false);
          }}
          onReset={() => {
            setVal(String(entry!.sugg?.value ?? ''));
            setFresh(true);
          }}
          onCancel={() => setEntry(null)}
        />
      ) : (
        (body ?? <Spinner />)
      )}
      {fx && <ThrowFx fx={fx} onDone={fxDone} />}
    </GameFrame>
  );
}

/**
 * Welche Hinweise in der Spielersuche dürfen die Zahl nicht verraten? Nach Kategorie:
 * Jahrgang → Geburtsjahr; Länderspiele/-tore → Land; sonst (Verein, Liga, eigene/offene Kategorien) → Verein.
 * Eigene Kategorien kennen wir nicht → alles verbergen.
 */
function hintContext501(cat: Cat501): HintContext {
  if (cat.custom) return { nation: true, club: true, league: true, teammate: true, born: true, position: true };
  const k = cat.db?.kind;
  return { born: k === 'born2', nation: k === 'caps' || k === 'intlGoals', club: k !== 'caps' && k !== 'intlGoals' && k !== 'born2' };
}

/* ---------- Teile ---------- */

function UndoIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 010 11H11" />
    </svg>
  );
}

function CatCard({ cat, legNo }: { cat: Cat501; legNo: number }) {
  return (
    <section class="fuenfnulleins-cat">
      <div class="fuenfnulleins-cat__txt">
        <p class="fuenfnulleins-cat__kicker">
          Kategorie {legNo} · {cat.objLabel}
        </p>
        <h2 class="fuenfnulleins-cat__title">{cat.title}</h2>
        <p class="fuenfnulleins-cat__detail">{cat.detail}</p>
      </div>
      <div class="fuenfnulleins-cat__start">
        <span>Start</span>
        <b>{cat.start}</b>
      </div>
    </section>
  );
}

function Column({ side, leg, active }: { side: Side; leg: Leg; active: boolean }) {
  const rest = leg.rests[side.id];
  const list = [...(leg.throws[side.id] ?? [])].reverse();
  return (
    <div class={`fuenfnulleins-col${active ? ' is-active' : ''}`} style={{ ['--sc' as string]: side.color }}>
      <div class="fuenfnulleins-col__head">
        <span class="fuenfnulleins-col__dot" />
        <span class="fuenfnulleins-col__name">{side.name}</span>
      </div>
      <div class={`fuenfnulleins-col__rest${rest <= 0 ? ' is-out' : rest <= 180 ? ' is-check' : ''}`}>
        <TweenNumber value={rest} />
      </div>
      {rest > 0 && rest <= 180 && <div class="fuenfnulleins-col__chk">Checkout möglich</div>}
      <ol class="fuenfnulleins-col__list">
        {list.map((t, i) => (
          <li key={list.length - i} class={`fuenfnulleins-row is-${t.kind}`}>
            <div class="fuenfnulleins-row__line">
              <s class="fuenfnulleins-row__old">{t.before}</s>
              <span class="fuenfnulleins-row__val">
                {t.kind === 'ok' || t.kind === 'finish' ? `−${t.value}` : t.kind === 'drueber' ? `${t.value}!` : '0'}
              </span>
            </div>
            <div class="fuenfnulleins-row__name">
              <ChalkArrow /> {t.kind === 'aus' ? 'ausgesetzt' : t.kind === 'zeit' ? 'Zeit um' : t.obj}
              {t.kind === 'drueber' && <em> · drüber</em>}
              {t.kind === 'ueberworfen' && <em> · überworfen</em>}
              {t.kind === 'passt' && <em> · passt nicht</em>}
            </div>
          </li>
        ))}
        <li class="fuenfnulleins-row is-start">
          <div class="fuenfnulleins-row__line">
            <span class="fuenfnulleins-row__old">Start {leg.cat.start}</span>
          </div>
        </li>
      </ol>
    </div>
  );
}

function ChalkArrow() {
  return (
    <svg class="fuenfnulleins-arrow" width="16" height="12" viewBox="0 0 16 12" aria-hidden="true">
      <path d="M1 3c4 5 8 6 13 5M10 4.5l4 3.5-4.5 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

function DrawView({
  drawer,
  pot,
  idx,
  legNo,
  tiebreak,
  bullNext,
  onReroll,
  onCustom,
  onGo
}: {
  drawer: Side;
  pot: Cat501[];
  idx: number;
  legNo: number;
  tiebreak: boolean;
  bullNext: boolean;
  onReroll: () => void;
  onCustom: (c: Cat501) => void;
  onGo: (c: Cat501) => void;
}) {
  const [run, setRun] = useState(0);
  const [shown, setShown] = useState(false);
  const [sheet, setSheet] = useState(false);
  const cat = pot[idx];
  const titles = pot.map((c) => c.title);
  return (
    <div class="fuenfnulleins-draw">
      <div class="fuenfnulleins-draw__logo" aria-hidden="true">
        <span>5</span>
        <Dartboard size={86} />
        <span>1</span>
      </div>
      <p class="fuenfnulleins-draw__lead">
        {tiebreak ? 'Gleichstand – Entscheidungs-Kategorie' : `Kategorie ${legNo}`}
      </p>
      <div class="fuenfnulleins-draw__who" style={{ ['--sc' as string]: drawer.color }}>
        <Jersey color={drawer.color} color2={drawer.color2} kit={drawer.kit} size={30} />
        <span>
          <b>{drawer.name}</b> zieht aus dem Pot
        </span>
      </div>
      <div class="fuenfnulleins-draw__jar">
        {run > 0 ? (
          <SlotReel items={titles} finalIndex={idx} runKey={run} onDone={() => setShown(true)} />
        ) : (
          <div class="fuenfnulleins-draw__lid">{pot.length} Kategorien im Pot</div>
        )}
      </div>
      {shown && cat && (
        <div class="fuenfnulleins-draw__card" key={cat.id + run}>
          <p class="fuenfnulleins-cat__detail">{cat.detail}</p>
          {cat.hint && <p class="fuenfnulleins-draw__hint">{cat.hint}</p>}
          <div class="fuenfnulleins-draw__facts">
            <span>
              Start <b>{cat.start}</b>
            </span>
            <span>
              Nennt <b>{cat.objLabel}</b>
            </span>
            <span>
              max. <b>180</b>
            </span>
          </div>
        </div>
      )}
      <div class="fuenfnulleins-draw__actions">
        {!shown ? (
          <Button size="lg" block onClick={() => setRun((r) => r + 1)} disabled={run > 0} icon={<IconShuffle />}>
            Kategorie ziehen
          </Button>
        ) : (
          <>
            <Button size="lg" block onClick={() => onGo(cat)}>
              {bullNext ? 'Weiter zum Ausbullen' : 'Anwurf'}
            </Button>
            <div class="fuenfnulleins-draw__row">
              <Button
                variant="ghost"
                size="sm"
                icon={<IconShuffle size={18} />}
                onClick={() => {
                  setShown(false);
                  onReroll();
                  setRun((r) => r + 1);
                }}
              >
                Neu ziehen
              </Button>
              <Button variant="ghost" size="sm" icon={<IconPlus size={18} />} onClick={() => setSheet(true)}>
                Eigene Kategorie
              </Button>
            </div>
          </>
        )}
      </div>
      <CustomSheet
        open={sheet}
        onClose={() => setSheet(false)}
        onSave={(c) => {
          setSheet(false);
          onCustom(c);
          setShown(false);
          setRun((r) => r + 1);
        }}
      />
    </div>
  );
}

function CustomSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (c: Cat501) => void }) {
  const [title, setTitle] = useState('');
  const [obj, setObj] = useState<ObjKind>('player');
  const [start, setStart] = useState('501');
  return (
    <Sheet open={open} title="Eigene Kategorie" onClose={onClose}>
      <div class="fuenfnulleins-form">
        <label>Was wird gezählt?</label>
        <TextField value={title} onInput={setTitle} placeholder="z. B. Spiele für den VfL Bochum" maxLength={60} />
        <label>Was wird genannt?</label>
        <Segmented value={obj} options={OBJ_OPTS} onChange={setObj} />
        <label>Startwert</label>
        <Segmented value={start} options={START_OPTS} onChange={setStart} />
        <Button
          block
          size="lg"
          disabled={title.trim().length < 3}
          onClick={() => {
            const label = obj === 'player' ? 'Spieler' : obj === 'club' ? 'Verein' : 'Antwort';
            onSave({
              id: 'eigen-' + Date.now(),
              title: title.trim(),
              detail: 'Eigene Kategorie – im Zweifel entscheidet die Gruppe.',
              obj,
              objLabel: label,
              start: Number(start),
              unit: '',
              custom: true
            });
            setTitle('');
          }}
        >
          In den Pot und ziehen
        </Button>
      </div>
    </Sheet>
  );
}

function BullView({ sides, mode, onDone }: { sides: Side[]; mode: string; onDone: (idx: number) => void }) {
  const [q] = useState(() => pick(BULL_QUESTIONS));
  const [tips, setTips] = useState<number[]>([]);
  const [val, setVal] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [reel, setReel] = useState(0);
  const [reelDone, setReelDone] = useState(false);
  const [rndIdx] = useState(() => Math.floor(Math.random() * sides.length));

  if (mode === 'zufall') {
    return (
      <div class="fuenfnulleins-bull">
        <p class="fuenfnulleins-draw__lead">Ausbullen</p>
        <h2 class="fuenfnulleins-bull__q">Das Los entscheidet, wer anwirft.</h2>
        <div class="fuenfnulleins-draw__jar">
          {reel > 0 ? (
            <SlotReel items={sides.map((s) => s.name)} finalIndex={rndIdx} runKey={reel} onDone={() => setReelDone(true)} />
          ) : (
            <div class="fuenfnulleins-draw__lid">Wer beginnt?</div>
          )}
        </div>
        <div class="fuenfnulleins-draw__actions">
          {reelDone ? (
            <Button size="lg" block onClick={() => onDone(rndIdx)}>
              {sides[rndIdx].name} wirft an
            </Button>
          ) : (
            <Button size="lg" block disabled={reel > 0} onClick={() => setReel(1)} icon={<IconShuffle />}>
              Auslosen
            </Button>
          )}
        </div>
      </div>
    );
  }

  const cur = tips.length;
  const diffs = tips.map((t) => Math.abs(t - q.a));
  const best = revealed ? diffs.indexOf(Math.min(...diffs)) : -1;
  return (
    <div class="fuenfnulleins-bull">
      <p class="fuenfnulleins-draw__lead">Ausbullen · Wer näher dran ist, wirft an</p>
      <div class="fuenfnulleins-bull__board">
        <Dartboard size={64} />
        <h2 class="fuenfnulleins-bull__q">{q.q}</h2>
      </div>
      <ul class="fuenfnulleins-bull__tips">
        {sides.map((s, i) => (
          <li
            key={s.id}
            class={`${i === cur && !revealed ? 'is-now' : ''}${i === best ? ' is-best' : ''}`}
            style={{ ['--sc' as string]: s.color }}
          >
            <Jersey color={s.color} color2={s.color2} kit={s.kit} size={24} />
            <span class="fuenfnulleins-bull__name">{s.name}</span>
            <span class="fuenfnulleins-bull__tip">{i < cur ? tips[i] : i === cur && !revealed ? val || '…' : '–'}</span>
            {revealed && <span class="fuenfnulleins-bull__diff">{diffs[i] === 0 ? 'Bull!' : `±${diffs[i]}`}</span>}
          </li>
        ))}
      </ul>
      {revealed ? (
        <>
          <div class="fuenfnulleins-bull__answer">
            <span>Richtig:</span> <b>{q.a}</b> {q.unit}
          </div>
          <Button size="lg" block onClick={() => onDone(best)}>
            {sides[best].name} wirft an
          </Button>
        </>
      ) : cur < sides.length ? (
        <div class="fuenfnulleins-bull__entry">
          <p class="fuenfnulleins-bull__ask" style={{ ['--sc' as string]: sides[cur].color }}>
            Tipp von <b>{sides[cur].name}</b>
          </p>
          <Keypad value={val} onChange={setVal} />
          <Button
            size="lg"
            block
            disabled={!val}
            onClick={() => {
              sfx.select();
              const t = [...tips, Number(val)];
              setTips(t);
              setVal('');
              if (t.length === sides.length) {
                sfx.drumroll(1.1);
                setTimeout(() => {
                  setRevealed(true);
                  sfx.reveal();
                }, 1150);
              }
            }}
          >
            Tipp abgeben
          </Button>
        </div>
      ) : (
        <Spinner label="Auflösung …" />
      )}
    </div>
  );
}

/** Status unter der Zahl: Rest, Checkout, überworfen … */
function entryStatus(val: string, rest: number) {
  const v = Number(val || 0);
  const after = rest - v;
  if (!val) return { cls: '', txt: `Rest ${rest}` };
  if (v > 180) return { cls: 'is-bad', txt: 'Über 180 – zählt null' };
  if (after < -9) return { cls: 'is-bad', txt: `Überworfen – Rest bleibt ${rest}` };
  if (after <= 0) return { cls: 'is-win', txt: `Checkout! (${after})` };
  return { cls: 'is-ok', txt: `Rest ${rest} → ${after}` };
}

/** Zahleneingabe (Inhalt): Name, Links, Zahl, Ziffernblock. Scrollt im Spielrahmen; die Aktionen stehen im Footer (EntryActions). */
function EntryBody({
  entry,
  cat,
  rest,
  side,
  val,
  fresh,
  dbVersion,
  onVal,
  onReset,
  onCancel
}: {
  entry: Entry;
  cat: Cat501;
  rest: number;
  side: Side;
  val: string;
  fresh: boolean;
  dbVersion?: string;
  onVal: (v: string) => void;
  onReset: () => void;
  onCancel: () => void;
}) {
  const status = entryStatus(val, rest);
  const sugg = entry.sugg ?? null;
  const wiki = `https://de.wikipedia.org/w/index.php?search=${encodeURIComponent(entry.name)}`;
  return (
    <div class="fuenfnulleins-entry" style={{ ['--sc' as string]: side.color }}>
      <div class="fuenfnulleins-entry__head">
        <button type="button" class="ui-iconbtn" aria-label="Zurück" onClick={onCancel}>
          <IconBack />
        </button>
        <div>
          <p class="fuenfnulleins-entry__kicker">
            {side.name} · {cat.title}
          </p>
          <h2 class="fuenfnulleins-entry__name">{entry.name}</h2>
        </div>
      </div>
      <div class="fuenfnulleins-entry__look">
        <a href={transfermarktUrl(entry.name)} target="_blank" rel="noopener noreferrer">
          Transfermarkt <IconExternal size={15} />
        </a>
        <a href={wiki} target="_blank" rel="noopener noreferrer">
          Wikipedia <IconExternal size={15} />
        </a>
        {sugg && val !== String(sugg.value) && (
          <button
            type="button"
            class="fuenfnulleins-entry__sugg"
            onClick={() => {
              sfx.select();
              onReset();
            }}
          >
            Zurück auf <b>{sugg.value}</b>
          </button>
        )}
      </div>
      <p class="fuenfnulleins-entry__help">
        {sugg
          ? `Aus der Datenbank${dbVersion ? ` (Stand ${dbVersion})` : ''} – bei Zweifel korrigieren.`
          : 'Keine Datenbankzahl – bitte nachschlagen.'}
        {sugg ? ` ${[sugg.note, dbRuleNote(cat.db)].filter(Boolean).join(' ')}` : ''}
        {cat.hint ? ` ${cat.hint}` : ''}
      </p>
      <div class={`fuenfnulleins-entry__display ${status.cls}`}>
        {fresh && <span class="fuenfnulleins-entry__tag">Datenbank</span>}
        <span class="fuenfnulleins-entry__num">{val || '0'}</span>
        <span class="fuenfnulleins-entry__status">{status.txt}</span>
      </div>
      <Keypad value={val} onChange={onVal} replace={fresh} />
    </div>
  );
}

/** Aktionszeile der Zahleneingabe – steht als Footer im Spielrahmen (ersetzt den Wurf-Footer). */
function EntryActions({
  cat,
  entry,
  val,
  onThrow,
  onInvalid
}: {
  cat: Cat501;
  entry: Entry;
  val: string;
  onThrow: (v: number) => void;
  onInvalid: () => void;
}) {
  const v = Number(val || 0);
  return (
    <>
      <Button variant="danger" size="lg" class="fuenfnulleins-entry__no" onClick={onInvalid}>
        <span class="fuenfnulleins-entry__btn">
          <b>Passt nicht</b>
          <small>zählt 0</small>
        </span>
      </Button>
      <Button size="lg" class="fuenfnulleins-entry__ok" disabled={!val} onClick={() => onThrow(v)} icon={<IconCheck size={26} />}>
        <span class="fuenfnulleins-entry__btn">
          <b>Bestätigen</b>
          <small>{val ? `${v} ${cat.unit || 'Punkte'} für ${entry.name}` : 'erst Zahl eintippen'}</small>
        </span>
      </Button>
    </>
  );
}

function LegEndView({
  winner,
  r,
  leg,
  sides,
  scoring,
  points,
  tiebreak
}: {
  winner: Side;
  r: LegResult;
  leg: Leg;
  sides: Side[];
  scoring: Scoring;
  points: Record<string, number>;
  tiebreak: boolean;
}) {
  const last = leg.throws[winner.id]?.[leg.throws[winner.id].length - 1];
  const why =
    scoring === 'rest'
      ? 'Punkte = Rest der Gegner'
      : scoring === 'ueberschuss'
        ? `10 − Überschuss ${r.overshoot}`
        : 'Leg gewonnen';
  return (
    <div class="fuenfnulleins-end" style={{ ['--sc' as string]: winner.color }}>
      <p class="fuenfnulleins-draw__lead">{r.cat.title}</p>
      <div class="fuenfnulleins-end__hero">
        <Jersey color={winner.color} color2={winner.color2} kit={winner.kit} size={84} />
        <h2 class="fuenfnulleins-end__title">Checkout!</h2>
        <p class="fuenfnulleins-end__by">
          <b>{winner.name}</b> {last ? `mit ${last.obj} (${last.value})` : ''}
        </p>
        <p class="fuenfnulleins-end__pts">
          +<TweenNumber value={r.points} ms={900} />
          <small>{why}</small>
        </p>
      </div>
      <ul class="fuenfnulleins-end__table">
        {[...sides]
          .sort((a, b) => points[b.id] - points[a.id])
          .map((s) => (
            <li key={s.id} style={{ ['--sc' as string]: s.color }}>
              <Jersey color={s.color} color2={s.color2} kit={s.kit} size={22} />
              <span>{s.name}</span>
              <small>Rest {leg.rests[s.id]}</small>
              <b>{points[s.id]}</b>
            </li>
          ))}
      </ul>
      {tiebreak && <p class="fuenfnulleins-end__tie">Gleichstand an der Spitze – eine Kategorie entscheidet alles!</p>}
    </div>
  );
}
