// Fußball-Golf – Ranglisten mit Zufalls-Zielplatz. Besitzer: Spiele-Agent "golf".
import './golf.css';
import { Fragment } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { GameProps, Side } from '@/core/types';
import { sfx } from '@/core/audio';
import { shuffle } from '@/core/random';
import { normalize } from '@/data';
import type { PlayerRec } from '@/data';
import {
  askPlayer,
  burstConfetti,
  Button,
  flash,
  GameFrame,
  Jersey,
  PassDevice,
  Scoreboard,
  Sheet,
  SlotReel,
  TextField
} from '@/ui';
import { LISTS, type GolfList } from './content';

type Phase = 'intro' | 'tips' | 'reveal' | 'card';
type Ace = 'minus25' | 'plus100' | 'keins';

interface Tip {
  text: string;
  pid?: string;
  entry: number | null;
}
interface Hole {
  list: GolfList;
  target: number;
  order: string[];
  tips: Record<string, Tip>;
  /** Stechen: nur diese Seiten spielen */
  playoff?: boolean;
}
interface Ranked {
  name: string;
  value: number;
  rank: number;
  end: number;
}

/** Competition Ranking (1, 2, 2, 4) bzw. vorgegebene Plätze. */
function rankList(l: GolfList): Ranked[] {
  const out: Ranked[] = l.entries.map(([name, value]) => ({ name, value, rank: 0, end: 0 }));
  out.forEach((r, i) => {
    r.rank = l.order === 'rank' ? r.value : l.order === 'index' ? i + 1 : i > 0 && out[i - 1].value === r.value ? out[i - 1].rank : i + 1;
  });
  out.forEach((r) => (r.end = r.rank + out.filter((o) => o.rank === r.rank).length - 1));
  return out;
}

function listLen(l: GolfList, ranked: Ranked[]): number {
  return Math.max(...ranked.map((r) => r.end), l.entries.length);
}

function findEntry(l: GolfList, texts: string[]): number | null {
  const cands = texts.map(normalize).filter(Boolean);
  for (let i = 0; i < l.entries.length; i++) {
    const e = l.entries[i];
    const names = [e[0], ...(e[2] ?? [])].map(normalize);
    if (cands.some((c) => names.includes(c))) return i;
  }
  const last = (s: string) => s.split(' ').pop() ?? s;
  const first = (s: string) => s.split(' ')[0]?.[0] ?? '';
  const hits: number[] = [];
  l.entries.forEach((e, i) => {
    const en = normalize(e[0]);
    if (cands.some((c) => last(c) === last(en) && c.split(' ').length > 1 && en.split(' ').length > 1 && first(c) === first(en))) hits.push(i);
  });
  return hits.length === 1 ? hits[0] : null;
}

function strokesFor(tip: Tip | undefined, ranked: Ranked[], len: number, target: number): number {
  if (!tip) return 0;
  if (tip.entry === null) return Math.max(0, len + 1 - target);
  const r = ranked[tip.entry];
  if (target >= r.rank && target <= r.end) return 0;
  return Math.min(Math.abs(r.rank - target), Math.abs(r.end - target));
}

function pickTarget(len: number): number {
  return 1 + Math.floor(len * Math.pow(Math.random(), 1.2));
}

export default function Game({ sides, settings, onExit, onFinish }: GameProps) {
  const holesTotal = Number(settings.loecher ?? 18) || 18;
  const hidden = settings.modus === 'verdeckt';
  const match = settings.wertung === 'matchplay';
  const ace = ((settings.ass as string) || 'minus25') as Ace;
  const n = sides.length;
  const sideById = useMemo(() => Object.fromEntries(sides.map((s) => [s.id, s])), [sides]);

  const [deck] = useState(() => shuffle(LISTS));
  const [holes, setHoles] = useState<Hole[]>(() => [newHole(deck[0], 0, sides.map((s) => s.id))]);
  const [phase, setPhase] = useState<Phase>('intro');
  const [k, setK] = useState(0);
  const [passed, setPassed] = useState(!hidden);
  const [fixing, setFixing] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [picker, setPicker] = useState(false);

  function newHole(list: GolfList, idx: number, ids: string[], playoff = false): Hole {
    const ranked = rankList(list);
    const order = ids.map((_, i) => ids[(i + idx) % ids.length]);
    return { list, target: pickTarget(listLen(list, ranked)), order, tips: {}, playoff };
  }

  const hi = holes.length - 1;
  const hole = holes[hi];
  const ranked = useMemo(() => rankList(hole.list), [hole.list]);
  const len = listLen(hole.list, ranked);

  /* ---------- Wertung ---------- */
  const holeScore = (h: Hole): Record<string, number> => {
    const rk = rankList(h.list);
    const L = listLen(h.list, rk);
    const raw: Record<string, number> = {};
    h.order.forEach((id) => (raw[id] = strokesFor(h.tips[id], rk, L, h.target)));
    const res: Record<string, number> = { ...raw };
    if (match) {
      const best = Math.min(...h.order.map((id) => raw[id]));
      h.order.forEach((id) => (res[id] = raw[id] === best ? 1 : 0));
      return res;
    }
    h.order.forEach((id) => {
      if (raw[id] === 0 && ace === 'minus25') res[id] -= 25;
      if (raw[id] === 0 && ace === 'plus100') h.order.forEach((o) => o !== id && (res[o] += 100));
    });
    return res;
  };
  const scored = holes.filter((_, i) => i < hi || phase === 'reveal' || phase === 'card');
  const perHole = scored.map(holeScore);
  const totals: Record<string, number> = Object.fromEntries(sides.map((s) => [s.id, 0]));
  perHole.forEach((h) => Object.entries(h).forEach(([id, v]) => (totals[id] += v)));

  const tipper = phase === 'tips' ? sideById[hole.order[k]] : null;

  /* ---------- Tipps ---------- */
  const usedIds = Object.values(hole.tips)
    .map((t) => t.pid)
    .filter(Boolean) as string[];
  const usedNames = Object.values(hole.tips).map((t) => normalize(t.text));

  const submitTip = (text: string, player?: PlayerRec, entry?: number | null) => {
    if (!tipper) return;
    if (!hidden && usedNames.includes(normalize(text))) {
      flash('falsch', 'Schon genannt');
      return;
    }
    const e = entry !== undefined ? entry : findEntry(hole.list, player ? [text, player.name, ...player.aliases] : [text]);
    const tip: Tip = { text, pid: player?.id, entry: e };
    const next = { ...hole, tips: { ...hole.tips, [tipper.id]: tip } };
    setHoles([...holes.slice(0, hi), next]);
    sfx.select();
    if (k + 1 >= hole.order.length) {
      setPhase('reveal');
      sfx.drumroll(1.2);
      setTimeout(() => {
        const rk = rankList(next.list);
        const raw = next.order.map((id) => strokesFor(next.tips[id], rk, listLen(next.list, rk), next.target));
        if (raw.includes(0)) {
          flash('tor', 'Hole-in-One!');
          burstConfetti(next.order.filter((_, i) => raw[i] === 0).map((id) => sideById[id].color));
        } else sfx.reveal();
      }, 1300 + next.order.length * 350);
    } else {
      setK(k + 1);
      setPassed(!hidden);
    }
  };

  const askTip = async () => {
    if (!tipper) return;
    if (hole.list.kind !== 'player') {
      setPicker(true);
      return;
    }
    const r = await askPlayer({
      title: `${tipper.name}: Wer steht auf Platz ${hole.target}?`,
      subtitle: hole.list.title,
      exclude: hidden ? [] : usedIds,
      // Ranglisten raten: jeder Hinweis (Land, Verein, Jahrgang, Position) würde den Platz verraten → nur Namen
      context: { nation: true, club: true, league: true, teammate: true, born: true, position: true }
    });
    if (r) submitTip(r.text, r.player);
  };

  /* ---------- Weiter ---------- */
  const finishOrNext = () => {
    const playedRegular = holes.filter((h) => !h.playoff).length;
    const alive = holes[hi].order;
    const metric = (id: string) => totals[id];
    const bestVal = match ? Math.max(...alive.map(metric)) : Math.min(...alive.map(metric));
    const leaders = (playedRegular >= holesTotal ? alive : sides.map((s) => s.id)).filter((id) => metric(id) === bestVal);
    const nextList = deck[holes.length % deck.length];
    if (playedRegular < holesTotal) {
      setHoles([...holes, newHole(nextList, holes.length, sides.map((s) => s.id))]);
    } else if (leaders.length > 1 && holes.length < deck.length && holes.length < holesTotal + 3) {
      flash('info', 'Stechen!');
      setHoles([...holes, newHole(nextList, holes.length, leaders, true)]);
    } else {
      sfx.finalWhistle();
      const sorted = [...sides].sort((a, b) => (match ? totals[b.id] - totals[a.id] : totals[a.id] - totals[b.id]));
      const winners = leaders.length === 1 ? leaders : [];
      const w = sideById[leaders[0]];
      onFinish({
        winners,
        ranking: sorted.map((s) => ({ sideId: s.id, score: totals[s.id] })),
        headline: winners.length ? `${w.name} holt den Pokal!` : 'Gleichstand auf dem Grün!',
        detail: match ? `${totals[w.id]} Löcher gewonnen` : `${totals[w.id]} Schläge nach ${holes.length} Löchern`
      });
      return;
    }
    setK(0);
    setPassed(!hidden);
    setPhase('intro');
  };

  /* ---------- Render ---------- */
  const top = (
    <Scoreboard sides={sides} scores={totals} active={tipper?.id ?? null} compact={n > 2} />
  );
  const holeNo = hi + 1;
  let body;
  let footer;

  if (phase === 'intro') {
    body = <IntroView key={hi} hole={hole} holeNo={holeNo} total={holesTotal} len={len} onDone={() => undefined} />;
    footer = (
      <Button size="lg" onClick={() => setPhase('tips')}>
        Abschlag
      </Button>
    );
  } else if (phase === 'tips' && tipper) {
    if (!passed) {
      return (
        <PassDevice
          to={tipper}
          hint={`Tippe geheim: Wer steht auf Platz ${hole.target}? Die anderen schauen weg.`}
          onReady={() => setPassed(true)}
        />
      );
    }
    body = (
      <div class="golf-tips">
        <HoleBar hole={hole} holeNo={holeNo} len={len} />
        <ul class="golf-tiplist">
          {hole.order.map((id, i) => {
            const s = sideById[id];
            const t = hole.tips[id];
            return (
              <li key={id} class={`golf-tipcard${i === k ? ' is-now' : ''}${t ? ' is-done' : ''}`} style={{ ['--sc' as string]: s.color }}>
                <span class="golf-tipcard__tag">{s.name}</span>
                <span class="golf-tipcard__name">{t ? (hidden ? 'verdeckt ✓' : t.text) : i === k ? (i === 0 ? 'legt vor …' : 'ist dran …') : '–'}</span>
              </li>
            );
          })}
        </ul>
        <div class="golf-now" style={{ ['--sc' as string]: tipper.color }}>
          <Jersey color={tipper.color} color2={tipper.color2} kit={tipper.kit} size={46} />
          <div>
            <b>{tipper.name}</b>
            <span>{k === 0 ? 'legt vor' : hidden ? 'tippt geheim' : 'ist dran – genannte Namen sind gesperrt'}</span>
          </div>
        </div>
      </div>
    );
    footer = (
      <Button size="lg" onClick={askTip}>
        {hole.list.kind === 'player' ? 'Spieler nennen' : 'Tipp wählen'}
      </Button>
    );
  } else if (phase === 'reveal') {
    const hs = perHole[hi] ?? {};
    body = (
      <div class="golf-reveal">
        <HoleBar hole={hole} holeNo={holeNo} len={len} />
        <div class={`golf-cards golf-cards--${Math.min(hole.order.length, 3)}`}>
          {hole.order.map((id, i) => {
            const s = sideById[id];
            const t = hole.tips[id];
            const st = strokesFor(t, ranked, len, hole.target);
            const place = t && t.entry !== null ? ranked[t.entry] : null;
            return (
              <button
                type="button"
                key={id}
                class={`golf-card${st === 0 ? ' is-ace' : st > 15 ? ' is-bad' : ''}`}
                style={{ ['--sc' as string]: s.color, ['--d' as string]: `${1.2 + i * 0.35}s` }}
                onClick={() => {
                  sfx.tap();
                  setFixing(id);
                }}
                aria-label={`${s.name}: Tipp korrigieren`}
              >
                <span class="golf-card__tag">{s.name}</span>
                <span class="golf-card__name">{t?.text ?? '–'}</span>
                <span class="golf-card__place">{place ? `${place.rank}.` : `>${len}`}</span>
                <span class="golf-card__delta">{st === 0 ? 'Ass!' : `+${st}`}</span>
                {!match && hs[id] !== st && <span class="golf-card__bonus">{hs[id] < st ? `${hs[id] - st}` : `+${hs[id] - st}`} Bonus</span>}
              </button>
            );
          })}
        </div>
        <Excerpt list={hole.list} ranked={ranked} target={hole.target} hole={hole} sideById={sideById} />
        <div class="golf-reveal__links">
          <button type="button" class="golf-link" onClick={() => (sfx.tap(), setShowAll(true))}>
            Ganze Liste ({len})
          </button>
          <span class="golf-reveal__src">
            {hole.list.source}
            {hole.list.asOf ? ` · ${hole.list.asOf}` : ''}
          </span>
        </div>
        <p class="golf-reveal__fix">Name falsch erkannt? Karte antippen zum Korrigieren.</p>
      </div>
    );
    footer = (
      <Button size="lg" onClick={() => (sfx.card(), setPhase('card'))}>
        Scorecard
      </Button>
    );
  } else if (phase === 'card') {
    body = <Scorecard holes={holes} perHole={perHole} sides={sides} totals={totals} match={match} total={holesTotal} />;
    const regular = holes.filter((h) => !h.playoff).length;
    footer = (
      <Button size="lg" onClick={finishOrNext}>
        {regular < holesTotal ? `Loch ${holeNo + 1}` : 'Auswertung'}
      </Button>
    );
  }

  return (
    <GameFrame title="Fußball-Golf" onExit={onExit} top={top} footer={footer} class="golf">
      {body}
      <Sheet open={showAll} title={hole.list.title} tall onClose={() => setShowAll(false)}>
        <FullList ranked={ranked} target={hole.target} hole={hole} sideById={sideById} unit={hole.list.unit} />
      </Sheet>
      <Sheet open={!!fixing} title="Tipp korrigieren" tall onClose={() => setFixing(null)}>
        {fixing && (
          <FixList
            ranked={ranked}
            current={hole.tips[fixing]?.entry ?? null}
            onPick={(e) => {
              const t = hole.tips[fixing];
              if (t) setHoles([...holes.slice(0, hi), { ...hole, tips: { ...hole.tips, [fixing]: { ...t, entry: e } } }]);
              sfx.select();
              setFixing(null);
            }}
          />
        )}
      </Sheet>
      <Sheet open={picker} title={`Platz ${hole.target}: ${hole.list.title}`} tall onClose={() => setPicker(false)}>
        {picker && (
          <OptionPicker
            list={hole.list}
            used={hidden ? [] : usedNames}
            onPick={(text, entry) => {
              setPicker(false);
              submitTip(text, undefined, entry);
            }}
          />
        )}
      </Sheet>
    </GameFrame>
  );
}

/* ---------- Teile ---------- */

function Flag({ size = 40 }: { size?: number }) {
  return (
    <svg class="golf-flag" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <ellipse cx="18" cy="35" rx="11" ry="3" class="golf-flag__cup" />
      <path d="M14 35V5" class="golf-flag__pole" />
      <path d="M14 5l17 5.5L14 16z" class="golf-flag__cloth" />
    </svg>
  );
}

function IntroView({ hole, holeNo, total, len, onDone }: { hole: Hole; holeNo: number; total: number; len: number; onDone: () => void }) {
  const [done, setDone] = useState(false);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setRun(1), 700);
    sfx.whistle();
    return () => clearTimeout(t);
  }, []);
  const items = Array.from({ length: len }, (_, i) => `${i + 1}.`);
  return (
    <div class="golf-intro">
      <div class="golf-intro__hole">
        <Flag size={56} />
        <div>
          <span class="golf-intro__kicker">{hole.playoff ? 'Stechen' : `Loch ${holeNo} von ${total}`}</span>
          <h2 class="golf-intro__title">{hole.list.title}</h2>
        </div>
      </div>
      <p class="golf-intro__detail">{hole.list.detail}</p>
      <div class="golf-intro__facts">
        <span>
          Liste: <b>Top {len}</b>
        </span>
        {hole.list.asOf && <span>{hole.list.asOf}</span>}
      </div>
      <div class="golf-intro__target">
        <span class="golf-intro__label">Ziel-Platz</span>
        <div class="golf-intro__reel">
          {run > 0 ? (
            <SlotReel
              items={items}
              finalIndex={hole.target - 1}
              runKey={run}
              onDone={() => {
                setDone(true);
                onDone();
              }}
            />
          ) : (
            <span class="golf-intro__q">?</span>
          )}
        </div>
        <p class={`golf-intro__ask${done ? ' is-on' : ''}`}>Wer steht auf Platz {hole.target}?</p>
      </div>
    </div>
  );
}

function HoleBar({ hole, holeNo, len }: { hole: Hole; holeNo: number; len: number }) {
  return (
    <div class="golf-bar">
      <span class="golf-bar__hole">{hole.playoff ? 'Stechen' : `Loch ${holeNo}`}</span>
      <span class="golf-bar__target">{hole.target}.</span>
      <span class="golf-bar__title">
        {hole.list.title}
        <small>Top {len}</small>
      </span>
    </div>
  );
}

function Excerpt({
  ranked,
  target,
  hole,
  sideById,
  list
}: {
  ranked: Ranked[];
  target: number;
  hole: Hole;
  sideById: Record<string, Side>;
  list: GolfList;
}) {
  const tipIdx = new Set(Object.values(hole.tips).map((t) => t.entry).filter((e) => e !== null) as number[]);
  const rows = ranked
    .map((r, i) => ({ r, i }))
    .filter(({ r, i }) => (r.end >= target - 4 && r.rank <= target + 4) || tipIdx.has(i));
  let prev = -1;
  return (
    <ol class="golf-excerpt">
      {rows.map(({ r, i }) => {
        const gap = prev >= 0 && i > prev + 1;
        prev = i;
        const who = hole.order.filter((id) => hole.tips[id]?.entry === i);
        const isTarget = target >= r.rank && target <= r.end;
        return (
          <Fragment key={i}>
            {gap && <li class="golf-excerpt__gap" aria-hidden="true">⋮</li>}
            <li class={`golf-excerpt__row${isTarget ? ' is-target' : ''}${who.length ? ' is-tip' : ''}`}>
              <span class="golf-excerpt__rank">{r.rank}.</span>
              <span class="golf-excerpt__name">{r.name}</span>
              {who.map((id) => (
                <span class="golf-excerpt__dot" style={{ background: sideById[id].color }} title={sideById[id].name} />
              ))}
              <span class="golf-excerpt__val">{list.order === 'rank' ? '' : r.value}</span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}

function FullList({ ranked, target, hole, sideById, unit }: { ranked: Ranked[]; target: number; hole: Hole; sideById: Record<string, Side>; unit: string }) {
  return (
    <ol class="golf-full">
      {ranked.map((r, i) => {
        const who = hole.order.filter((id) => hole.tips[id]?.entry === i);
        return (
          <li class={target >= r.rank && target <= r.end ? 'is-target' : ''}>
            <span class="golf-excerpt__rank">{r.rank}.</span>
            <span class="golf-excerpt__name">{r.name}</span>
            {who.map((id) => (
              <span class="golf-excerpt__dot" style={{ background: sideById[id].color }} />
            ))}
            <span class="golf-excerpt__val">{unit ? `${r.value} ${unit}` : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}

function FixList({ ranked, current, onPick }: { ranked: Ranked[]; current: number | null; onPick: (e: number | null) => void }) {
  const [q, setQ] = useState('');
  const nq = normalize(q);
  return (
    <div class="golf-pick">
      <TextField value={q} onInput={setQ} placeholder="Name auf der Liste suchen …" />
      <button type="button" class={`golf-pick__opt is-none${current === null ? ' is-on' : ''}`} onClick={() => onPick(null)}>
        Nicht auf der Liste
      </button>
      {ranked.map((r, i) =>
        !nq || normalize(r.name).includes(nq) ? (
          <button type="button" class={`golf-pick__opt${current === i ? ' is-on' : ''}`} onClick={() => onPick(i)}>
            <span class="golf-excerpt__rank">{r.rank}.</span> {r.name}
          </button>
        ) : null
      )}
    </div>
  );
}

function OptionPicker({ list, used, onPick }: { list: GolfList; used: string[]; onPick: (text: string, entry: number | null) => void }) {
  const [q, setQ] = useState('');
  const opts = useMemo(
    () =>
      [...list.entries.map((e, i) => ({ name: e[0], entry: i as number | null })), ...(list.decoys ?? []).map((d) => ({ name: d, entry: null }))].sort((a, b) =>
        a.name.localeCompare(b.name, 'de')
      ),
    [list]
  );
  const nq = normalize(q);
  return (
    <div class="golf-pick">
      <TextField value={q} onInput={setQ} placeholder="Suchen …" autoFocus />
      {opts
        .filter((o) => !nq || normalize(o.name).includes(nq))
        .map((o) => {
          const u = used.includes(normalize(o.name));
          return (
            <button type="button" class="golf-pick__opt" disabled={u} onClick={() => onPick(o.name, o.entry)}>
              {o.name}
              {u && <small> · schon genannt</small>}
            </button>
          );
        })}
    </div>
  );
}

function Scorecard({
  holes,
  perHole,
  sides,
  totals,
  match,
  total
}: {
  holes: Hole[];
  perHole: Record<string, number>[];
  sides: Side[];
  totals: Record<string, number>;
  match: boolean;
  total: number;
}) {
  const cols = Math.max(total, holes.length);
  const best = match ? Math.max(...sides.map((s) => totals[s.id])) : Math.min(...sides.map((s) => totals[s.id]));
  return (
    <div class="golf-sc">
      <div class="golf-sc__banner">
        <Flag size={26} />
        <span>Scorecard</span>
        <Flag size={26} />
      </div>
      <div class="golf-sc__scroll">
        <table class="golf-sc__table">
          <thead>
            <tr>
              <th class="golf-sc__side">Loch</th>
              {Array.from({ length: cols }, (_, i) => (
                <th class={i === holes.length - 1 ? 'is-cur' : ''}>{holes[i]?.playoff ? 'S' : i + 1}</th>
              ))}
              <th class="golf-sc__tot">{match ? 'Pkt' : 'Ges.'}</th>
            </tr>
            <tr class="golf-sc__par">
              <th class="golf-sc__side">Ziel</th>
              {Array.from({ length: cols }, (_, i) => (
                <td>{holes[i] ? holes[i].target : ''}</td>
              ))}
              <td class="golf-sc__tot" />
            </tr>
          </thead>
          <tbody>
            {sides.map((s) => (
              <tr style={{ ['--sc' as string]: s.color }}>
                <th class="golf-sc__side">
                  <span class="golf-sc__chip" />
                  {s.name}
                </th>
                {Array.from({ length: cols }, (_, i) => {
                  const v = perHole[i]?.[s.id];
                  const cls = v === undefined ? '' : match ? (v > 0 ? 'is-win' : '') : v <= 0 ? 'is-ace' : v <= 3 ? 'is-good' : v >= 20 ? 'is-bad' : '';
                  return (
                    <td class={i === holes.length - 1 ? 'is-cur' : ''}>
                      <span class={`golf-sc__v ${cls}`}>{v ?? ''}</span>
                    </td>
                  );
                })}
                <td class={`golf-sc__tot${totals[s.id] === best ? ' is-lead' : ''}`}>{totals[s.id]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="golf-sc__legend">
        {match ? 'Wer pro Loch am nächsten dran ist, holt den Punkt.' : 'Schläge = Abstand zum Ziel-Platz. Wenigste Schläge gewinnen.'}
      </p>
      <ol class="golf-sc__hist">
        {[...holes].reverse().map((h, j) => {
          const i = holes.length - 1 - j;
          return (
            <li>
              <b>{h.playoff ? 'S' : i + 1}</b> {h.list.title} <small>· Ziel {h.target}.</small>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
