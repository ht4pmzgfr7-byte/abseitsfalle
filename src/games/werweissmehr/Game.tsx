// Wer weiß mehr? Besitzer: Spiele-Agent "werweissmehr".
import './werweissmehr.css';
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameProps, Side } from '@/core/types';
import { sfx } from '@/core/audio';
import { shuffle } from '@/core/random';
import { normalize, useDb, type ClubRec, type FootballDb, type PlayerRec } from '@/data';
import {
  Button,
  Crest,
  Flag,
  GameFrame,
  IconWhistle,
  Jersey,
  PlayerSearch,
  hintContextOf,
  type HintContext,
  Scoreboard,
  Spinner,
  TextField,
  TimerRing,
  burstConfetti,
  confirm,
  flash,
  refereeCheck,
  useCountdown
} from '@/ui';
import { CATEGORIES, type WwmCat } from './content';

interface Pick {
  text: string;
  player?: PlayerRec;
  club?: ClubRec;
}
interface Named {
  display: string;
  side: string;
  pid?: string;
  cid?: string;
  li?: number;
  norm: string;
  flag?: string;
  club?: ClubRec;
}
interface Pending {
  pick: Pick;
  named: Named;
  reason: string;
}

/* ---------- Prüf-Helfer ---------- */

/** Offene Kategorie: keine Hinweise in der Spielersuche (nur Name) */
const HIDE_ALL_HINTS: HintContext = { nation: true, club: true, league: true, teammate: true, born: true, position: true };

function lev1(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1);
}

function namesOf(p: Pick): string[] {
  if (p.player) return [p.player.name, ...p.player.aliases, p.text];
  if (p.club) return [p.club.name, p.club.short, ...p.club.aliases, p.text];
  return [p.text];
}

function matchList(list: string[], names: string[]): number | undefined {
  const entries = list.map((e) => e.split('|').map(normalize));
  const ns = names.map(normalize).filter(Boolean);
  let i = entries.findIndex((alts) => alts.some((a) => ns.includes(a)));
  if (i >= 0) return i;
  i = entries.findIndex((alts) => alts.some((a) => ns.some((n) => n.length >= 6 && lev1(n, a))));
  if (i >= 0) return i;
  const single = ns.filter((n) => !n.includes(' '));
  const hits = entries.map((alts, k) => (alts.some((a) => single.some((n) => a.split(' ').pop() === n)) ? k : -1)).filter((k) => k >= 0);
  return hits.length === 1 ? hits[0] : undefined;
}

function remaining(db: FootballDb, cat: WwmCat, named: Named[]): string[] {
  if (cat.list) {
    const used = new Set(named.map((n) => n.li));
    return cat.list.map((e, i) => (used.has(i) ? '' : e.split('|')[0])).filter(Boolean);
  }
  if (cat.crit) {
    const c = cat.crit(db);
    if (!c) return [];
    const ids = new Set(named.map((n) => n.pid));
    return db
      .playersWhere(...c)
      .filter((p) => !ids.has(p.id))
      .sort((a, b) => b.fame - a.fame)
      .slice(0, 14)
      .map((p) => p.name);
  }
  if (cat.country) {
    const ids = new Set(named.map((n) => n.cid));
    return db.clubs
      .filter((c) => c.country === cat.country && !ids.has(c.id))
      .sort((a, b) => b.fame - a.fame)
      .slice(0, 14)
      .map((c) => c.name);
  }
  const ns = new Set(named.map((n) => n.norm));
  return (cat.examples ?? []).filter((e) => !ns.has(normalize(e)));
}

function eligible(db: FootballDb, c: WwmCat): boolean {
  if (c.crit) {
    const cr = c.crit(db);
    return !!cr && db.playersWhere(...cr).length >= 8;
  }
  if (c.country) return db.clubs.filter((x) => x.country === c.country).length >= 6;
  return true;
}

/* ---------- Bausteine ---------- */

function Marquee({ children, title, note }: { children: ComponentChildren; title: string; note?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div class="werweissmehr-board" ref={ref}>
      {box.w > 0 && (
        <svg class="werweissmehr-board__lights" width={box.w} height={box.h} aria-hidden="true">
          <rect x="5" y="5" width={box.w - 10} height={box.h - 10} rx="15" class="werweissmehr-board__l1" />
          <rect x="5" y="5" width={box.w - 10} height={box.h - 10} rx="15" class="werweissmehr-board__l2" />
        </svg>
      )}
      <div class="werweissmehr-board__band">
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      <div class="werweissmehr-board__body">{children}</div>
    </div>
  );
}

function Lamps({ n, on, color }: { n: number; on: number; color: string }) {
  return (
    <span class="werweissmehr-lamps" style={{ ['--lc' as string]: color }}>
      {Array.from({ length: n }, (_, i) => (
        <i class={i < on ? 'is-on' : ''} key={i + (i < on ? 'on' : '')} />
      ))}
    </span>
  );
}

function ClubInput({ onPick, exclude }: { onPick: (p: Pick) => void; exclude: string[] }) {
  const db = useDb();
  const [q, setQ] = useState('');
  const hits = db && q.trim().length >= 2 ? db.searchClubs(q, { limit: 7 }) : [];
  return (
    <div class="werweissmehr-search">
      <TextField value={q} onInput={setQ} placeholder="Verein eintippen …" autoFocus onEnter={() => hits[0] && !exclude.includes(hits[0].id) && onPick({ text: hits[0].name, club: hits[0] })} />
      <ul class="werweissmehr-search__list">
        {hits.map((c) => {
          const used = exclude.includes(c.id);
          return (
            <li key={c.id}>
              <button
                type="button"
                class={`werweissmehr-search__hit${used ? ' is-used' : ''}`}
                disabled={used}
                onClick={() => {
                  sfx.select();
                  onPick({ text: c.name, club: c });
                }}
              >
                <Crest name={c.name} short={c.short} colors={c.colors} id={c.id} size={28} />
                <span>
                  <b>{c.name}</b>
                  <small>{used ? 'schon genannt' : db?.nationName(c.country)}</small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {q.trim().length >= 2 && (
        <button type="button" class="werweissmehr-search__free" onClick={() => onPick({ text: q.trim() })}>
          <IconWhistle size={18} /> „{q.trim()}“ nehmen
        </button>
      )}
    </div>
  );
}

function TextInput({ onPick }: { onPick: (p: Pick) => void }) {
  const [v, setV] = useState('');
  return (
    <div class="werweissmehr-search">
      <TextField value={v} onInput={setV} placeholder="Antwort …" autoFocus onEnter={() => v.trim() && onPick({ text: v.trim() })} />
      <Button block disabled={!v.trim()} onClick={() => onPick({ text: v.trim() })}>
        Antworten
      </Button>
    </div>
  );
}

/* ---------- Spiel ---------- */

type Phase = 'draw' | 'turn' | 'input' | 'verdict' | 'won';

export default function Game({ sides, settings, onExit, onFinish }: GameProps) {
  const db = useDb();
  const target = Number(settings.target) || 4;
  const tsec = Number(settings.timer) || 0;
  const n = sides.length;

  const [pot, setPot] = useState<WwmCat[] | null>(null);
  const [cat, setCat] = useState<WwmCat | null>(null);
  const [catNo, setCatNo] = useState(0);
  const [drawKey, setDrawKey] = useState(0);
  const [start0] = useState(() => Math.floor(Math.random() * n));
  const [scores, setScores] = useState<Record<string, number>>(() => Object.fromEntries(sides.map((s) => [s.id, 0])));
  const [alive, setAlive] = useState<number[]>([]);
  const [ti, setTi] = useState(0);
  const [named, setNamed] = useState<Named[]>([]);
  const [phase, setPhase] = useState<Phase>('draw');
  const [pending, setPending] = useState<Pending | null>(null);
  const [turnKey, setTurnKey] = useState(0);
  const [result, setResult] = useState<{ winner: Side; why: string; rest: string[] } | null>(null);
  const [out, setOut] = useState<string>('');

  useEffect(() => {
    if (db && !pot) setPot(shuffle(CATEGORIES.filter((c) => eligible(db, c))));
  }, [db]);

  const starter = (start0 + catNo) % n;
  const order = useMemo(() => sides.map((_, i) => (starter + i) % n), [starter]);
  const cur = alive.length ? sides[alive[ti % alive.length]] : sides[starter];
  const running = tsec > 0 && (phase === 'turn' || phase === 'input');
  const left = useCountdown(tsec || 1, running, () => fail(cur, 'Zeit abgelaufen'), turnKey);

  if (!db || !pot) {
    return (
      <GameFrame title="Wer weiß mehr?" onExit={onExit}>
        <Spinner label="Datenbank lädt …" />
      </GameFrame>
    );
  }

  const top = <Scoreboard sides={sides} scores={scores} active={phase === 'draw' || phase === 'won' ? null : cur.id} compact={n > 2} />;

  /* ----- Ablauf ----- */
  const drawCat = () => {
    const queue = pot.length ? pot : shuffle(CATEGORIES.filter((c) => eligible(db, c)));
    const next = queue[0];
    setPot([...queue.slice(1), ...(cat ? [cat] : [])]);
    setCat(next);
    setDrawKey(drawKey + 1);
    sfx.card();
  };
  const begin = () => {
    setAlive(order);
    setTi(0);
    setNamed([]);
    setOut('');
    setTurnKey(turnKey + 1);
    setPhase('turn');
    sfx.whistle();
  };
  const nextTurn = (al: number[], idx: number) => {
    setAlive(al);
    setTi(idx % al.length);
    setTurnKey((k) => k + 1);
    setPhase('turn');
  };
  function fail(side: Side, why: string) {
    if (!cat) return;
    const idx = alive.indexOf(sides.indexOf(side));
    const al = alive.filter((_, i) => i !== idx);
    if (why === 'Zeit abgelaufen') flash('zeit');
    else flash('falsch', n > 2 ? `${side.name} ist raus` : undefined);
    setPending(null);
    if (al.length <= 1) {
      const w = sides[al[0]];
      const sc = { ...scores, [w.id]: scores[w.id] + 1 };
      setScores(sc);
      setResult({ winner: w, why: `${side.name}: ${why}`, rest: remaining(db!, cat, named) });
      setAlive(al);
      setPhase('won');
      setTimeout(() => {
        sfx.points();
        if (sc[w.id] >= target) {
          sfx.fanfare();
          burstConfetti([w.color, w.color2]);
        }
      }, 450);
      return;
    }
    setOut(`${side.name} ist raus (${why})`);
    nextTurn(al, idx);
  }
  const accept = (nm: Named) => {
    sfx.correct();
    setNamed((x) => [...x, nm]);
    setPending(null);
    nextTurn(alive, ti + 1);
  };
  const submit = async (p: Pick) => {
    if (!cat) return;
    const names = namesOf(p);
    const li = cat.list ? matchList(cat.list, names) : undefined;
    const display = li !== undefined ? cat.list![li].split('|')[0] : p.player?.name ?? p.club?.name ?? p.text;
    const nm: Named = { display, side: cur.id, pid: p.player?.id, cid: p.club?.id, li, norm: normalize(display), flag: p.player?.nations[0], club: p.club };
    const ns = names.map(normalize);
    const dup = named.find(
      (x) => (nm.pid && x.pid === nm.pid) || (nm.cid && x.cid === nm.cid) || (li !== undefined && x.li === li) || ns.includes(x.norm) || x.norm === nm.norm
    );
    setPhase('verdict');
    if (dup) {
      sfx.wrong();
      setPending({ pick: p, named: nm, reason: `Schon genannt: ${dup.display}` });
      return;
    }
    let res: 'ok' | 'bad' | 'ask' = 'ask';
    let reason = '';
    if (cat.list) {
      res = li !== undefined ? 'ok' : 'bad';
      reason = 'Steht nicht auf der Liste';
    } else if (cat.crit && p.player) {
      const c = cat.crit(db);
      res = c && c.every((k) => db.matches(p.player!, k)) ? 'ok' : 'bad';
      reason = 'Passt laut Datenbank nicht';
    } else if (cat.country && p.club) {
      res = p.club.country === cat.country ? 'ok' : 'bad';
      reason = `Verein aus ${db.nationName(p.club.country)}`;
    }
    if (res === 'ok') return accept(nm);
    if (res === 'bad') {
      sfx.wrong();
      setPending({ pick: p, named: nm, reason });
      return;
    }
    const ok = await refereeCheck({ answer: display, task: cat.title, player: p.player, criteria: cat.crit?.(db) ?? undefined });
    if (ok) accept(nm);
    else fail(cur, `„${display}“ gilt nicht`);
  };
  const objection = async () => {
    if (!pending || !cat) return;
    const ok = await refereeCheck({ answer: pending.named.display, task: `${cat.title} – ${pending.reason}`, player: pending.pick.player, criteria: cat.crit?.(db) ?? undefined });
    if (ok) accept(pending.named);
    else fail(cur, `„${pending.named.display}“ gilt nicht`);
  };
  const pass = async () => {
    const ok = await confirm({ title: `${cur.name} passt?`, message: n > 2 ? 'Dann bist du in dieser Kategorie raus.' : 'Dann geht der Punkt an den Gegner.', ok: 'Ich passe', cancel: 'Doch nicht', danger: true });
    if (ok) fail(cur, 'gepasst');
  };

  /* ----- Kategorie ziehen ----- */
  if (phase === 'draw') {
    const st = sides[starter];
    return (
      <GameFrame
        title="Wer weiß mehr?"
        onExit={onExit}
        top={top}
        footer={
          cat ? (
            <>
              <Button variant="secondary" size="lg" onClick={drawCat}>
                Neu ziehen
              </Button>
              <Button size="lg" onClick={begin}>
                Los geht's
              </Button>
            </>
          ) : (
            <Button size="lg" onClick={drawCat}>
              Kategorie ziehen
            </Button>
          )
        }
      >
        <div class="werweissmehr-draw">
          <p class="werweissmehr-kicker">
            Kategorie {catNo + 1} · erster mit {target} Punkten gewinnt
          </p>
          {n === 2 && (
            <div class="werweissmehr-duel">
              {sides.map((s) => (
                <div class="werweissmehr-duel__side">
                  <Jersey color={s.color} color2={s.color2} kit={s.kit} size={44} />
                  <b>{s.name}</b>
                  <Lamps n={target} on={scores[s.id]} color={s.color} />
                </div>
              ))}
            </div>
          )}
          {cat ? (
            <div class="werweissmehr-slip" key={drawKey}>
              <span class="werweissmehr-slip__lead">Aus dem Glas</span>
              <h2>{cat.title}</h2>
              {cat.note && <p>{cat.note}</p>}
              <span class="werweissmehr-slip__check">
                {cat.list ? 'Feste Liste – die App prüft' : cat.crit || cat.country ? 'Die Datenbank prüft mit' : 'Ihr entscheidet als Schiri'}
              </span>
            </div>
          ) : (
            <div class="werweissmehr-jar" aria-hidden="true">
              <svg viewBox="0 0 120 120">
                <path d="M38 14h44M40 14v10c-12 6-18 16-18 30v46c0 8 6 12 14 12h48c8 0 14-4 14-12V54c0-14-6-24-18-30V14" />
                <path d="M34 86l14-10 10 12M60 94l16-14 14 10M44 72l20 4M70 66l14 8" />
                <text x="60" y="58" text-anchor="middle">?</text>
              </svg>
            </div>
          )}
          <p class="werweissmehr-draw__start">
            <Jersey color={st.color} color2={st.color2} kit={st.kit} size={24} /> <b>{st.name}</b> beginnt
          </p>
        </div>
      </GameFrame>
    );
  }

  if (!cat) return null;

  /* ----- Kategorie gewonnen ----- */
  if (phase === 'won' && result) {
    const w = result.winner;
    const over = scores[w.id] >= target;
    const ranked = [...sides].sort((a, b) => scores[b.id] - scores[a.id]);
    return (
      <GameFrame
        title="Wer weiß mehr?"
        onExit={onExit}
        top={top}
        footer={
          <Button
            size="lg"
            onClick={() => {
              if (over) {
                onFinish({
                  winners: [w.id],
                  ranking: ranked.map((s) => ({ sideId: s.id, score: scores[s.id] })),
                  headline: `${w.name} weiß mehr!`,
                  detail: n === 2 ? `${scores[sides[0].id]} : ${scores[sides[1].id]} nach ${catNo + 1} Kategorien` : `${target} Kategorien gewonnen`
                });
                return;
              }
              setCat(null);
              setCatNo(catNo + 1);
              setResult(null);
              setPhase('draw');
            }}
          >
            {over ? 'Zur Siegerehrung' : 'Nächste Kategorie'}
          </Button>
        }
      >
        <div class="werweissmehr-won">
          <p class="werweissmehr-kicker">{cat.title}</p>
          <div class="werweissmehr-won__hero" style={{ ['--wc' as string]: w.color }}>
            <Jersey color={w.color} color2={w.color2} kit={w.kit} size={86} />
            <div>
              <h2>{w.name}</h2>
              <p>holt den Punkt</p>
              <Lamps n={target} on={scores[w.id]} color={w.color} />
            </div>
          </div>
          <p class="werweissmehr-won__why">{result.why}</p>
          <p class="werweissmehr-won__count">{named.length} gültige Antworten</p>
          {result.rest.length > 0 && (
            <>
              <h3 class="werweissmehr-won__h">Das hättet ihr noch nennen können</h3>
              <ul class="werweissmehr-rest">
                {result.rest.map((r, i) => (
                  <li style={{ animationDelay: `${Math.min(i, 14) * 45}ms` }}>{r}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </GameFrame>
    );
  }

  /* ----- Am Zug ----- */
  const activeBlock = (
    <div class="werweissmehr-active" style={{ ['--ac' as string]: cur.color }} key={turnKey}>
      <Jersey color={cur.color} color2={cur.color2} kit={cur.kit} size={phase === 'input' ? 38 : 54} />
      <div class="werweissmehr-active__txt">
        <b>{cur.name}</b>
        <span>{phase === 'verdict' ? 'Prüfung läuft' : n > 2 ? `ist dran · noch ${alive.length} im Rennen` : 'ist dran'}</span>
      </div>
      {tsec > 0 && <TimerRing left={left} total={tsec} size={phase === 'input' ? 48 : 60} />}
    </div>
  );

  if (phase === 'input') {
    const exP = named.map((x) => x.pid).filter(Boolean) as string[];
    const exC = named.map((x) => x.cid).filter(Boolean) as string[];
    return (
      <GameFrame
        title="Wer weiß mehr?"
        onExit={onExit}
        footer={
          <Button variant="secondary" onClick={() => setPhase('turn')}>
            Zurück
          </Button>
        }
      >
        <div class="werweissmehr-input">
          <div class="werweissmehr-input__cat">{cat.title}</div>
          {activeBlock}
          {cat.kind === 'player' ? (
            <PlayerSearch
              onPick={(p) => submit({ text: p.text, player: p.player })}
              exclude={exP}
              allowFree
              // Hinweise nach den Bedingungen der Kategorie verbergen; offene Kategorien (Schiri): alles verbergen
              context={db && cat.crit?.(db) ? hintContextOf(cat.crit(db) ?? []) : HIDE_ALL_HINTS}
            />
          ) : cat.kind === 'club' ? (
            <ClubInput onPick={submit} exclude={exC} />
          ) : (
            <TextInput onPick={submit} />
          )}
        </div>
      </GameFrame>
    );
  }

  return (
    <GameFrame
      title="Wer weiß mehr?"
      onExit={onExit}
      top={top}
      footer={
        phase === 'verdict' && pending ? (
          <>
            <Button variant="secondary" size="lg" icon={<IconWhistle />} onClick={objection}>
              Einspruch
            </Button>
            <Button variant="danger" size="lg" onClick={() => fail(cur, pending.reason)}>
              Akzeptiert
            </Button>
          </>
        ) : (
          <>
            <Button variant="danger" size="lg" disabled={phase !== 'turn'} onClick={pass}>
              Ich passe
            </Button>
            <Button size="lg" disabled={phase !== 'turn'} onClick={() => setPhase('input')}>
              Antwort
            </Button>
          </>
        )
      }
    >
      <div class="werweissmehr-turn">
        <Marquee title={cat.title} note={cat.note}>
          {n === 2 && (
            <div class="werweissmehr-board__lamps">
              {sides.map((s) => (
                <Lamps n={target} on={scores[s.id]} color={s.color} />
              ))}
            </div>
          )}
          {named.length === 0 ? (
            <p class="werweissmehr-board__empty">Noch nichts genannt. {cur.name} legt vor.</p>
          ) : (
            <ul class="werweissmehr-tiles">
              {named.map((x) => {
                const s = sides.find((y) => y.id === x.side)!;
                return (
                  <li class="werweissmehr-tile" style={{ ['--tc' as string]: s.color }}>
                    {x.club ? <Crest name={x.club.name} short={x.club.short} colors={x.club.colors} id={x.club.id} size={20} /> : x.flag ? <Flag code={x.flag} size={14} /> : null}
                    <span>{x.display}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Marquee>
        {out && phase === 'turn' && <p class="werweissmehr-out">{out}</p>}
        {phase === 'verdict' && pending ? (
          <div class="werweissmehr-verdict">
            <span class="werweissmehr-verdict__card" aria-hidden="true" />
            <div>
              <b>{pending.named.display}</b>
              <p>{pending.reason}</p>
              <small>Akzeptiert {cur.name} das, ist die Kategorie für {cur.name} verloren. Mit Einspruch entscheidet ihr gemeinsam.</small>
            </div>
          </div>
        ) : (
          activeBlock
        )}
      </div>
    </GameFrame>
  );
}
