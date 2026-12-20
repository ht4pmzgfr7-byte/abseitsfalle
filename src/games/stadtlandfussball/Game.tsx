// Stadt Land Fußball. Besitzer: Spiele-Agent "stadtlandfussball".
import './stadtlandfussball.css';
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameProps, Side } from '@/core/types';
import { sfx } from '@/core/audio';
import { pick, shuffle, uid } from '@/core/random';
import { normalize, useDb, type ClubRec, type Criterion, type FootballDb, type PlayerRec } from '@/data';
import {
  Button,
  Crest,
  Flag,
  GameFrame,
  IconButton,
  IconCheck,
  IconClose,
  IconPlus,
  IconShuffle,
  Jersey,
  PassDevice,
  Scoreboard,
  SlotReel,
  Spinner,
  TimerBar,
  askText,
  burstConfetti,
  confirm,
  flash,
  refereeCheck,
  useCountdown
} from '@/ui';
import { CATEGORIES, type SlfCat, type SlfKind } from './content';

interface Ans {
  text: string;
  pid?: string;
  cid?: string;
}
type Verdict = 'ok' | 'bad' | 'ask';
interface Entry {
  side: Side;
  ans: Ans;
  player?: PlayerRec;
  club?: ClubRec;
  verdict: Verdict;
  reason?: string;
}

const ALL = 'ABCDEFGHIJKLMNOPRSTUVWZ'.split('');
const HARD = ['Q', 'X', 'Y'];
const PARTICLES = new Set(['van', 'von', 'de', 'der', 'den', 'da', 'di', 'del', 'dos', 'do', 'le', 'la', 'ter', 'ten', 'mac', 'el', 'al']);
const GENERIC = new Set(
  'fc sv vfb vfl tsv sc ac as ss ssc cf cd ud afc rb sg spvgg tsg fsv bsc sk fk nk bv ca cs club real atletico athletic borussia eintracht olympique sporting dynamo racing stade the der die das la le el il de'.split(' ')
);

/* ---------- Prüf-Helfer ---------- */

function surname(name: string): string {
  const p = normalize(name).split(' ');
  let i = p.length - 1;
  while (i > 1 && PARTICLES.has(p[i - 1])) i--;
  return p.slice(i).join(' ');
}
const isPerson = (k: SlfKind) => k === 'player' || k === 'person';

function letterOk(text: string, kind: SlfKind, L: string, player?: PlayerRec): boolean {
  const l = L.toLowerCase();
  const n = normalize(text);
  if (!n) return false;
  if (isPerson(kind)) {
    const names = player ? [player.name, ...player.aliases] : [text];
    return names.some((nm) => {
      const w = normalize(nm).split(' ');
      return surname(nm).startsWith(l) || w[w.length - 1].startsWith(l) || (w.length === 1 && w[0].startsWith(l));
    });
  }
  const w = n.split(' ');
  if (w[0].startsWith(l)) return true;
  if (kind === 'own' && w[w.length - 1].startsWith(l)) return true;
  const sig = w.find((x) => !GENERIC.has(x) && !/^\d+$/.test(x));
  return !!sig && sig.startsWith(l);
}

function resolve(db: FootballDb, kind: SlfKind, a: Ans): { player?: PlayerRec; club?: ClubRec } {
  if (a.pid) return { player: db.player(a.pid) };
  if (a.cid) return { club: db.club(a.cid) };
  const n = normalize(a.text);
  if (n.length < 3) return {};
  if (isPerson(kind)) {
    const p = db.searchPlayers(a.text, { limit: 3 }).find((x) => [x.name, ...x.aliases].some((y) => normalize(y) === n));
    return p ? { player: p } : {};
  }
  if (kind === 'club') {
    const c = db.searchClubs(a.text, { limit: 3 }).find((x) => [x.name, x.short, ...x.aliases].some((y) => normalize(y) === n));
    return c ? { club: c } : {};
  }
  return {};
}

function judge(db: FootballDb, cat: SlfCat, L: string, side: Side, ans: Ans): Entry {
  const { player, club } = resolve(db, cat.kind, ans);
  const e: Entry = { side, ans, player, club, verdict: 'ask' };
  if (!normalize(ans.text)) return { ...e, verdict: 'bad', reason: 'Keine Antwort' };
  if (!letterOk(ans.text, cat.kind, L, player)) return { ...e, verdict: 'bad', reason: `Beginnt nicht mit ${L}` };
  if (cat.kind === 'player' && player) {
    const crit = cat.crit?.(db);
    if (crit) return db && crit.every((c) => db.matches(player, c)) ? { ...e, verdict: 'ok' } : { ...e, verdict: 'bad', reason: 'Passt laut Datenbank nicht' };
    if (cat.id === 'legende' || cat.id === 'tattoo' || cat.id === 'cl10' || cat.id === 'wm' || cat.id === 'links' || cat.id === 'flop') return e;
  }
  if (cat.kind === 'club' && club) {
    const ok = cat.clubOk?.(db);
    if (ok) return ok(club) ? { ...e, verdict: 'ok' } : { ...e, verdict: 'bad', reason: 'Passt laut Datenbank nicht' };
  }
  if (cat.list) {
    const n = normalize(ans.text);
    if (cat.list.some((x) => normalize(x) === n)) return { ...e, verdict: 'ok' };
  }
  return e;
}

/** Gleiche Antwort? (Datenbank-ID, Text, oder Nachname = Name) */
function same(a: Entry, b: Entry): boolean {
  if (a.player && b.player) return a.player.id === b.player.id;
  if (a.club && b.club) return a.club.id === b.club.id;
  const na = normalize(a.ans.text);
  const nb = normalize(b.ans.text);
  if (na === nb) return true;
  const names = (e: Entry, n: string) => (e.player ? [e.player.name, ...e.player.aliases].map(normalize) : e.club ? [e.club.name, e.club.short, ...e.club.aliases].map(normalize) : [n]);
  const A = names(a, na);
  const B = names(b, nb);
  if (A.some((x) => B.includes(x))) return true;
  const last = (s: string) => s.split(' ').pop() ?? s;
  return A.some((x) => B.some((y) => (x.split(' ').length === 1 && last(y) === x) || (y.split(' ').length === 1 && last(x) === y)));
}

function points(entries: Entry[], valid: boolean[]): number[] {
  const n = valid.filter(Boolean).length;
  return entries.map((e, i) => {
    if (!valid[i]) return 0;
    if (n === 1) return 20;
    return entries.some((f, j) => j !== i && valid[j] && same(e, f)) ? 5 : 10;
  });
}

/* ---------- Schreibphase ---------- */

function WriteView({
  side,
  letter,
  cats,
  seconds,
  onExit,
  onDone
}: {
  side: Side;
  letter: string;
  cats: SlfCat[];
  seconds: number;
  onExit: () => void;
  onDone: (a: Ans[]) => void;
}) {
  const db = useDb();
  const [ans, setAns] = useState<Ans[]>(() => cats.map(() => ({ text: '' })));
  const [focus, setFocus] = useState(-1);
  const [over, setOver] = useState(false);
  const left = useCountdown(seconds, !over, () => {
    setOver(true);
    (document.activeElement as HTMLElement | null)?.blur?.();
    flash('zeit');
  });
  const set = (i: number, a: Ans) => setAns(ans.map((x, k) => (k === i ? a : x)));
  const L = letter.toLowerCase();
  const hints = useMemo(() => {
    if (!db || focus < 0 || over) return null;
    const c = cats[focus];
    const q = ans[focus].text.trim();
    if (q.length < 2 || ans[focus].pid || ans[focus].cid) return null;
    if (isPerson(c.kind)) return { players: db.searchPlayers(q, { limit: 6 }).filter((p) => letterOk(p.name, c.kind, letter, p)).slice(0, 3) };
    if (c.kind === 'club') return { clubs: db.searchClubs(q, { limit: 6 }).filter((x) => letterOk(x.name, 'club', letter) || normalize(x.short).startsWith(L)).slice(0, 3) };
    return null;
  }, [db, focus, ans, over]);
  const filled = ans.filter((a) => a.text.trim()).length;

  const finish = async () => {
    if (!over && left > 1) {
      const ok = await confirm({ title: 'Schon fertig?', message: `Du hast noch ${Math.ceil(left)} Sekunden.`, ok: 'Abgeben', cancel: 'Weiterschreiben' });
      if (!ok) return;
    }
    onDone(ans);
  };

  return (
    <GameFrame
      title="Stadt Land Fußball"
      onExit={onExit}
      class="stadtlandfussball-frame"
      top={
        <div class="stadtlandfussball-wtop">
          <span class="stadtlandfussball-tile stadtlandfussball-tile--sm">{letter}</span>
          <div class="stadtlandfussball-wtop__mid">
            <span class="stadtlandfussball-wtop__who">
              <Jersey color={side.color} color2={side.color2} kit={side.kit} size={22} /> {side.name} schreibt
            </span>
            <TimerBar left={left} total={seconds} />
          </div>
        </div>
      }
      footer={
        <Button size="lg" variant={over ? 'primary' : 'secondary'} onClick={finish}>
          {over ? 'Weiter – Handy abgeben' : `Abgeben (${filled}/${cats.length})`}
        </Button>
      }
    >
      <div class={`stadtlandfussball-sheet${over ? ' is-over' : ''}`}>
        {cats.map((c, i) => {
          const a = ans[i];
          const linked = !!(a.pid || a.cid);
          return (
            <div class={`stadtlandfussball-row${focus === i ? ' is-focus' : ''}`} key={c.id}>
              <label class="stadtlandfussball-row__label" for={`stadtlandfussball-in-${i}`}>
                <span class="stadtlandfussball-row__no">{i + 1}</span>
                {c.title}
              </label>
              <div class="stadtlandfussball-row__field">
                <input
                  id={`stadtlandfussball-in-${i}`}
                  class={`stadtlandfussball-input${linked ? ' is-linked' : ''}`}
                  value={a.text}
                  disabled={over}
                  placeholder={`${letter} …`}
                  autocomplete="off"
                  autocorrect="off"
                  autocapitalize="words"
                  spellcheck={false}
                  enterKeyHint="next"
                  onFocus={() => setFocus(i)}
                  onInput={(e) => set(i, { text: (e.target as HTMLInputElement).value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (document.getElementById(`stadtlandfussball-in-${i + 1}`) as HTMLInputElement | null)?.focus();
                  }}
                />
                {linked && <IconCheck size={18} />}
              </div>
              {focus === i && hints && (
                <div class="stadtlandfussball-hints">
                  {hints.players?.map((p) => (
                    <button
                      type="button"
                      class="stadtlandfussball-hint"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        sfx.select();
                        set(i, { text: p.name, pid: p.id });
                      }}
                    >
                      {p.nations[0] && <Flag code={p.nations[0]} size={14} />} {p.name}
                    </button>
                  ))}
                  {hints.clubs?.map((c) => (
                    <button
                      type="button"
                      class="stadtlandfussball-hint"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        sfx.select();
                        set(i, { text: c.name, cid: c.id });
                      }}
                    >
                      <Crest name={c.name} short={c.short} colors={c.colors} id={c.id} size={18} /> {c.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {over && <div class="stadtlandfussball-over">Zeit um! Stift weg.</div>}
      </div>
    </GameFrame>
  );
}

/* ---------- Spiel ---------- */

type Phase = 'setup' | 'letter' | 'pass' | 'write' | 'center' | 'eval' | 'table';

export default function Game({ sides, settings, onExit, onFinish }: GameProps) {
  const db = useDb();
  const nCats = Number(settings.cats) || 7;
  const nLetters = Number(settings.letters) || 5;
  const seconds = Number(settings.seconds) || 60;
  const stopMode = settings.mode !== 'zufall';
  const hardOk = settings.hard === true;
  const zero = () => Object.fromEntries(sides.map((s) => [s.id, 0]));

  const [phase, setPhase] = useState<Phase>('setup');
  const [pot, setPot] = useState<SlfCat[] | null>(null);
  const [cats, setCats] = useState<SlfCat[]>([]);
  const [drawKey, setDrawKey] = useState(0);
  const [letter, setLetter] = useState('');
  const [usedL, setUsedL] = useState<string[]>([]);
  const [no, setNo] = useState(0);
  const [wi, setWi] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Ans[]>>({});
  const [ci, setCi] = useState(0);
  const [dec, setDec] = useState<Record<string, boolean>>({});
  const [scored, setScored] = useState(false);
  const [scores, setScores] = useState<Record<string, number>>(zero);
  const [roundPts, setRoundPts] = useState<Record<string, number>>(zero);

  useEffect(() => {
    if (db && !pot) setPot(shuffle(CATEGORIES.filter((c) => (c.crit ? !!c.crit(db) : c.clubOk ? !!c.clubOk(db) : true))));
  }, [db]);

  const order = useMemo(() => sides.map((_, i) => sides[(i + no) % sides.length]), [no, sides]);

  if (!db || !pot) {
    return (
      <GameFrame title="Stadt Land Fußball" onExit={onExit}>
        <Spinner label="Datenbank lädt …" />
      </GameFrame>
    );
  }

  const top = <Scoreboard sides={sides} scores={scores} compact={sides.length > 2} />;

  /* ----- Kategorien ziehen ----- */
  if (phase === 'setup') {
    const drawer = sides[cats.length % sides.length];
    const draw = (replace?: number) => {
      const rest = pot.filter((c) => !cats.includes(c));
      if (!rest.length) return;
      const c = pick(rest);
      sfx.card();
      setDrawKey(drawKey + 1);
      if (replace === undefined) setCats([...cats, c]);
      else setCats(cats.map((x, i) => (i === replace ? c : x)));
    };
    const own = async () => {
      const t = await askText({ title: 'Eigene Kategorie', subtitle: 'Zum Beispiel „Spieler mit Bart“', placeholder: 'Kategorie …', ok: 'Hinzufügen' });
      if (!t) return;
      sfx.select();
      setCats([...cats, { id: uid('own'), title: t, kind: 'own' }]);
    };
    const full = cats.length >= nCats;
    return (
      <GameFrame
        title="Stadt Land Fußball"
        onExit={onExit}
        footer={
          full ? (
            <Button size="lg" onClick={() => setPhase('letter')}>
              Zum ersten Buchstaben
            </Button>
          ) : (
            <>
              <Button variant="secondary" size="lg" icon={<IconPlus />} onClick={own}>
                Eigene
              </Button>
              <Button size="lg" onClick={() => draw()}>
                {drawer.name} zieht
              </Button>
            </>
          )
        }
      >
        <div class="stadtlandfussball-setup">
          <div class="stadtlandfussball-logo" aria-hidden="true">
            <span class="stadtlandfussball-logo__b stadtlandfussball-logo__b--1">Stadt</span>
            <span class="stadtlandfussball-logo__b stadtlandfussball-logo__b--2">Land</span>
            <span class="stadtlandfussball-logo__b stadtlandfussball-logo__b--3">Fußball</span>
          </div>
          <p class="stadtlandfussball-setup__lead">
            Zieht abwechselnd {nCats} Kategorien aus dem Glas. Sie gelten für alle Buchstaben.
          </p>
          <div class="stadtlandfussball-jar" key={drawKey} aria-hidden="true">
            <svg viewBox="0 0 120 120" class={drawKey ? 'is-shake' : ''}>
              <path d="M38 16h44M40 16v10c-12 6-18 16-18 30v44c0 8 6 12 14 12h48c8 0 14-4 14-12V56c0-14-6-24-18-30V16" />
              <path d="M34 84l14-10 10 12M60 92l16-14 14 10M44 70l20 4M70 64l14 8" />
            </svg>
          </div>
          <ol class="stadtlandfussball-cards">
            {cats.map((c, i) => (
              <li class="stadtlandfussball-card" key={c.id}>
                <span class="stadtlandfussball-card__no">{i + 1}</span>
                <div class="stadtlandfussball-card__body">
                  <b>{c.title}</b>
                  {c.note && <small>{c.note}</small>}
                </div>
                <IconButton label="Andere Kategorie ziehen" onClick={() => draw(i)}>
                  <IconShuffle />
                </IconButton>
              </li>
            ))}
            {Array.from({ length: Math.max(0, nCats - cats.length) }, (_, i) => (
              <li class="stadtlandfussball-card stadtlandfussball-card--empty">
                <span class="stadtlandfussball-card__no">{cats.length + i + 1}</span>
              </li>
            ))}
          </ol>
        </div>
      </GameFrame>
    );
  }

  /* ----- Buchstabe ----- */
  if (phase === 'letter') {
    const pool = [...ALL, ...(hardOk ? HARD : [])].filter((l) => !usedL.includes(l));
    return (
      <LetterPicker
        key={no}
        pool={pool.length ? pool : ALL}
        caller={sides[no % sides.length]}
        stopMode={stopMode}
        top={top}
        no={no}
        total={nLetters}
        onExit={onExit}
        onPicked={(l) => {
          setLetter(l);
          setUsedL([...usedL, l]);
          setAnswers({});
          setWi(0);
          setPhase('pass');
        }}
      />
    );
  }

  /* ----- Schreiben, reihum ----- */
  if (phase === 'pass') {
    const s = order[wi];
    return (
      <PassDevice
        to={s}
        hint={`Buchstabe ${letter} · ${seconds} Sekunden. Nur du schaust hin – die Uhr läuft sofort.`}
        buttonLabel={`Ich bin ${s.name} – los!`}
        onReady={() => setPhase('write')}
      />
    );
  }
  if (phase === 'write') {
    const s = order[wi];
    return (
      <WriteView
        key={s.id + letter}
        side={s}
        letter={letter}
        cats={cats}
        seconds={seconds}
        onExit={onExit}
        onDone={(a) => {
          setAnswers({ ...answers, [s.id]: a });
          if (wi + 1 < order.length) {
            setWi(wi + 1);
            setPhase('pass');
          } else {
            sfx.finalWhistle();
            setPhase('center');
          }
        }}
      />
    );
  }

  if (phase === 'center') {
    return (
      <GameFrame
        title="Stadt Land Fußball"
        onExit={onExit}
        top={top}
        footer={
          <Button
            size="lg"
            onClick={() => {
              setCi(0);
              setDec({});
              setScored(false);
              setRoundPts(zero());
              setPhase('eval');
            }}
          >
            Auswertung starten
          </Button>
        }
      >
        <div class="stadtlandfussball-center">
          <span class="stadtlandfussball-tile">{letter}</span>
          <h2>Alle haben geschrieben</h2>
          <p>Legt das Handy in die Mitte. Kategorie für Kategorie wird aufgedeckt – Zweifelsfälle entscheidet ihr gemeinsam.</p>
        </div>
      </GameFrame>
    );
  }

  /* ----- Auswertung ----- */
  if (phase === 'eval') {
    return (
      <EvalView
        db={db}
        key={ci}
        cat={cats[ci]}
        ci={ci}
        nCats={cats.length}
        letter={letter}
        sides={order}
        allSides={sides}
        answers={answers}
        dec={dec}
        setDec={setDec}
        scored={scored}
        scores={scores}
        roundPts={roundPts}
        onExit={onExit}
        onScore={(pts) => {
          const sc = { ...scores };
          const rp = { ...roundPts };
          order.forEach((s, i) => {
            sc[s.id] += pts[i];
            rp[s.id] += pts[i];
          });
          setScores(sc);
          setRoundPts(rp);
          setScored(true);
        }}
        onNext={() => {
          setScored(false);
          if (ci + 1 < cats.length) setCi(ci + 1);
          else {
            sfx.fanfare();
            setPhase('table');
          }
        }}
      />
    );
  }

  /* ----- Tabelle ----- */
  const ranked = [...sides].sort((a, b) => scores[b.id] - scores[a.id]);
  const played = no + 1;
  const gap = ranked.length > 1 ? scores[ranked[0].id] - scores[ranked[1].id] : 99;
  const regular = played < nLetters;
  const max = Math.max(1, ...ranked.map((s) => scores[s.id]));
  const nextLetter = () => {
    setNo(no + 1);
    setPhase('letter');
  };
  const finish = () => {
    const best = scores[ranked[0].id];
    const winners = ranked.filter((s) => scores[s.id] === best);
    burstConfetti(winners.map((s) => s.color));
    onFinish({
      winners: winners.length === sides.length ? [] : winners.map((s) => s.id),
      ranking: ranked.map((s) => ({ sideId: s.id, score: scores[s.id] })),
      headline: winners.length > 1 ? 'Punktgleich!' : `${winners[0].name} schreibt am schnellsten!`,
      detail: `${best} Punkte nach ${played} Buchstaben`
    });
  };
  return (
    <GameFrame
      title="Stadt Land Fußball"
      onExit={onExit}
      footer={
        regular ? (
          <Button size="lg" onClick={nextLetter}>
            Buchstabe {played + 1} von {nLetters}
          </Button>
        ) : gap < 20 ? (
          <>
            <Button variant="secondary" size="lg" onClick={finish}>
              Beenden
            </Button>
            <Button size="lg" onClick={nextLetter}>
              Zusatzbuchstabe
            </Button>
          </>
        ) : (
          <Button size="lg" onClick={finish}>
            Zum Ergebnis
          </Button>
        )
      }
    >
      <div class="stadtlandfussball-table">
        <p class="stadtlandfussball-kicker">
          Nach Buchstabe {played}
          {played > nLetters ? ' (Zusatz)' : ''} · {usedL.join(' ')}
        </p>
        <h2 class="stadtlandfussball-table__title">Zwischenstand</h2>
        <ol class="stadtlandfussball-ranks">
          {ranked.map((s, i) => (
            <li class="stadtlandfussball-rank" style={{ animationDelay: `${i * 90}ms` }}>
              <span class="stadtlandfussball-rank__pos">{i + 1}</span>
              <Jersey color={s.color} color2={s.color2} kit={s.kit} size={30} />
              <div class="stadtlandfussball-rank__mid">
                <b>{s.name}</b>
                <span class="stadtlandfussball-rank__bar">
                  <span style={{ width: `${(scores[s.id] / max) * 100}%`, background: s.color }} />
                </span>
              </div>
              <span class="stadtlandfussball-rank__plus">+{roundPts[s.id]}</span>
              <span class="stadtlandfussball-rank__num">{scores[s.id]}</span>
            </li>
          ))}
        </ol>
        {!regular && gap < 20 && <p class="stadtlandfussball-table__hint">Weniger als 20 Punkte Abstand – noch ein Buchstabe?</p>}
      </div>
    </GameFrame>
  );
}

/* ---------- Buchstabe bestimmen ---------- */

function LetterPicker({
  pool,
  caller,
  stopMode,
  top,
  no,
  total,
  onExit,
  onPicked
}: {
  pool: string[];
  caller: Side;
  stopMode: boolean;
  top: ComponentChildren;
  no: number;
  total: number;
  onExit: () => void;
  onPicked: (l: string) => void;
}) {
  const [cur, setCur] = useState(0);
  const [fixed, setFixed] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const final = useMemo(() => Math.floor(Math.random() * pool.length), [run]);
  const timer = useRef(0);
  useEffect(() => {
    if (!stopMode || fixed) return;
    timer.current = window.setInterval(() => {
      setCur((c) => (c + 1) % pool.length);
      sfx.tick(false);
    }, 95);
    return () => clearInterval(timer.current);
  }, [fixed]);
  const stop = () => {
    clearInterval(timer.current);
    const l = pool[cur];
    setFixed(l);
    sfx.whistle();
  };
  return (
    <GameFrame
      title="Stadt Land Fußball"
      onExit={onExit}
      top={top}
      footer={
        fixed ? (
          <Button size="lg" onClick={() => onPicked(fixed)}>
            Los geht's mit {fixed}
          </Button>
        ) : stopMode ? (
          <Button size="lg" class="stadtlandfussball-stopbtn" onClick={stop}>
            Stopp!
          </Button>
        ) : (
          <Button size="lg" disabled={run > 0} onClick={() => setRun(run + 1)}>
            Buchstaben drehen
          </Button>
        )
      }
    >
      <div class="stadtlandfussball-letter">
        <p class="stadtlandfussball-kicker">
          Buchstabe {no + 1}
          {no + 1 > total ? ' · Zusatz' : ` von ${total}`}
        </p>
        {stopMode && !fixed && (
          <p class="stadtlandfussball-letter__who">
            <Jersey color={caller.color} color2={caller.color2} kit={caller.kit} size={26} /> <b>{caller.name}</b> ruft Stopp
          </p>
        )}
        {stopMode ? (
          <span class={`stadtlandfussball-tile stadtlandfussball-tile--huge${fixed ? ' is-fixed' : ''}`} key={fixed ?? 'run'}>
            {fixed ?? pool[cur]}
          </span>
        ) : (
          <div class="stadtlandfussball-reel">
            {run > 0 ? <SlotReel items={pool} finalIndex={final} runKey={run} big onDone={() => setFixed(pool[final])} /> : <span class="stadtlandfussball-tile stadtlandfussball-tile--huge">?</span>}
          </div>
        )}
        <p class="stadtlandfussball-letter__note">{fixed ? 'Jeder hat gleich nacheinander das Handy – Antworten bleiben geheim.' : `Noch ${pool.length} Buchstaben im Rennen.`}</p>
      </div>
    </GameFrame>
  );
}

/* ---------- Auswertung einer Kategorie ---------- */

function EvalView({
  db,
  cat,
  ci,
  nCats,
  letter,
  sides,
  allSides,
  answers,
  dec,
  setDec,
  scored,
  scores,
  roundPts,
  onExit,
  onScore,
  onNext
}: {
  db: FootballDb;
  cat: SlfCat;
  ci: number;
  nCats: number;
  letter: string;
  sides: Side[];
  allSides: Side[];
  answers: Record<string, Ans[]>;
  dec: Record<string, boolean>;
  setDec: (d: Record<string, boolean>) => void;
  scored: boolean;
  scores: Record<string, number>;
  roundPts: Record<string, number>;
  onExit: () => void;
  onScore: (pts: number[]) => void;
  onNext: () => void;
}) {
  const entries = useMemo(() => sides.map((s) => judge(db, cat, letter, s, answers[s.id]?.[ci] ?? { text: '' })), [ci]);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (shown >= entries.length) return;
    const t = setTimeout(() => {
      setShown(shown + 1);
      sfx.reveal();
    }, shown === 0 ? 450 : 520);
    return () => clearTimeout(t);
  }, [shown]);
  const key = (s: Side) => `${ci}:${s.id}`;
  const valid = entries.map((e) => (dec[key(e.side)] !== undefined ? dec[key(e.side)] : e.verdict === 'ok' ? true : e.verdict === 'bad' ? false : undefined));
  const pending = valid.some((v) => v === undefined);
  const pts = useMemo(() => (pending ? [] : points(entries, valid as boolean[])), [pending, valid.join()]);
  const decide = (e: Entry, v: boolean) => {
    if (v) sfx.correct();
    else sfx.wrong();
    setDec({ ...dec, [key(e.side)]: v });
  };
  const ref = async (e: Entry) => {
    if (scored || !normalize(e.ans.text)) return;
    const crit: Criterion[] | undefined = cat.kind === 'player' ? cat.crit?.(db) ?? undefined : undefined;
    const ok = await refereeCheck({ answer: e.ans.text, task: `${cat.title} · ${letter}`, player: e.player, criteria: crit });
    decide(e, ok);
  };
  const score = () => {
    sfx.points();
    if (pts.some((p) => p === 20)) flash('tor', '20 Punkte!', { sound: false });
    onScore(pts);
  };
  const all = shown >= entries.length;

  return (
    <GameFrame
      title="Stadt Land Fußball"
      onExit={onExit}
      top={<Scoreboard sides={allSides} scores={scores} compact={allSides.length > 2} />}
      footer={
        scored ? (
          <Button size="lg" onClick={onNext}>
            {ci + 1 < nCats ? 'Nächste Kategorie' : 'Zwischenstand'}
          </Button>
        ) : (
          <Button size="lg" disabled={!all || pending} onClick={score}>
            {!all ? 'Wird aufgedeckt …' : pending ? 'Erst alle ✓/✗ entscheiden' : 'Punkte vergeben'}
          </Button>
        )
      }
    >
      <div class="stadtlandfussball-eval">
        <div class="stadtlandfussball-pad">
          <div class="stadtlandfussball-pad__rings" aria-hidden="true">
            {Array.from({ length: 9 }, () => (
              <i />
            ))}
          </div>
          <p class="stadtlandfussball-pad__meta">
            Kategorie {ci + 1}/{nCats} · <b>{letter}</b>
          </p>
          <h2 class="stadtlandfussball-pad__title">{cat.title}</h2>
          {cat.note && <p class="stadtlandfussball-pad__note">{cat.note}</p>}
        </div>
        <ul class="stadtlandfussball-answers">
          {entries.slice(0, shown).map((e, i) => {
            const v = valid[i];
            const empty = !normalize(e.ans.text);
            return (
              <li class={`stadtlandfussball-ans${v === true ? ' is-ok' : v === false ? ' is-bad' : ' is-ask'}`} key={e.side.id}>
                <div class="stadtlandfussball-ans__who">
                  <Jersey color={e.side.color} color2={e.side.color2} kit={e.side.kit} size={30} />
                  <span>{e.side.name}</span>
                </div>
                <button type="button" class={`stadtlandfussball-bubble${empty ? ' is-empty' : ''}`} onClick={() => ref(e)} disabled={scored || empty}>
                  <span class="stadtlandfussball-bubble__text">{empty ? '—' : e.ans.text}</span>
                  {v === false && e.reason && dec[key(e.side)] === undefined && <small>{e.reason}</small>}
                  {v === undefined && <small>Gilt das? Tippen für Schiri</small>}
                  {e.player && !empty && (
                    <small class="stadtlandfussball-bubble__db">
                      {e.player.nations.slice(0, 1).map((n) => (
                        <Flag code={n} size={12} />
                      ))}{' '}
                      in der Datenbank
                    </small>
                  )}
                </button>
                <div class="stadtlandfussball-ans__side">
                  {scored ? (
                    <span class={`stadtlandfussball-pts stadtlandfussball-pts--${pts[i]}`}>+{pts[i]}</span>
                  ) : v === undefined ? (
                    <div class="stadtlandfussball-yn">
                      <button type="button" class="stadtlandfussball-yn__b stadtlandfussball-yn__b--no" aria-label="Gilt nicht" onClick={() => decide(e, false)}>
                        <IconClose size={20} />
                      </button>
                      <button type="button" class="stadtlandfussball-yn__b stadtlandfussball-yn__b--ok" aria-label="Gilt" onClick={() => decide(e, true)}>
                        <IconCheck size={20} />
                      </button>
                    </div>
                  ) : (
                    <button type="button" class={`stadtlandfussball-mark${v ? ' is-ok' : ' is-bad'}`} aria-label="Entscheidung ändern" disabled={empty} onClick={() => decide(e, !v)}>
                      {v ? <IconCheck size={20} /> : <IconClose size={20} />}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {all && !scored && <p class="stadtlandfussball-eval__hint">Antwort antippen öffnet den Schiri · ✓/✗ antippen ändert die Wertung</p>}
        {scored && (
          <p class="stadtlandfussball-eval__hint">
            Diese Runde:{' '}
            {sides.map((s) => (
              <span class="stadtlandfussball-eval__rp">
                {s.name} {roundPts[s.id]}
              </span>
            ))}
          </p>
        )}
      </div>
    </GameFrame>
  );
}
