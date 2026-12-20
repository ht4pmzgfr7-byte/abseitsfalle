// Ranking – „Geschmacks-Duell“ (ab 3) bzw. „Gedankenleser“ (zu zweit). Besitzer: Spiele-Agent "ranking".
import './ranking.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { sfx } from '@/core/audio';
import { pick, sample } from '@/core/random';
import type { GameProps, Side } from '@/core/types';
import { Button, GameFrame, IconShuffle, Jersey, PassDevice, Scoreboard, Segmented, TimerRing, burstConfetti, flash, useCountdown } from '@/ui';
import { CATS, THEMES, TIER_SETS, type Item, type Theme } from './content';
import { ItemArt } from './Art';

type Phase = 'setup' | 'item' | 'pass' | 'vote' | 'reveal' | 'favPass' | 'fav' | 'gallery';
const TIER_COLORS = ['#39d98a', '#ffd23f', '#ffa53a', '#ff4d3d', '#b3200f'];

function consensus(vs: number[]): number {
  const cnt = [0, 0, 0, 0, 0];
  vs.forEach((v) => cnt[v]++);
  const max = Math.max(...cnt);
  const tied = cnt.map((c, i) => (c === max ? i : -1)).filter((i) => i >= 0);
  if (tied.length === 1) return tied[0];
  const s = [...vs].sort((a, b) => a - b);
  const n = s.length;
  const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  if (Number.isInteger(med)) return med;
  const lo = Math.floor(med);
  const hi = Math.ceil(med);
  return tied.includes(lo) || !tied.includes(hi) ? lo : hi;
}
const near = (a: number, b: number) => (a === b ? 2 : Math.abs(a - b) === 1 ? 1 : 0);

export default function Game({ sides, settings, onExit, onFinish }: GameProps) {
  const N = sides.length;
  const mind = N === 2;
  const timerSec = Number(settings.timer) || 0;
  const loner = settings.einzel === true && N >= 3;

  const [phase, setPhase] = useState<Phase>('setup');
  const [theme, setTheme] = useState<Theme>(() => pick(THEMES));
  const [tierKey, setTierKey] = useState('klassisch');
  const [items, setItems] = useState<Item[]>([]);
  const [idx, setIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [votes, setVotes] = useState<Record<number, Record<string, number>>>({});
  const [pts, setPts] = useState<Record<number, Record<string, number>>>({});
  const [bonus, setBonus] = useState<Record<number, string[]>>({});
  const [kons, setKons] = useState<Record<number, number>>({});
  const [sel, setSel] = useState<number | null>(null);
  const [favs, setFavs] = useState<Record<string, number>>({});
  const [guess, setGuess] = useState<Record<string, number>>({});
  const [tied, setTied] = useState<string[]>([]);
  const [favStep, setFavStep] = useState<'own' | 'guess'>('own');
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const rowRefs = useRef<(HTMLElement | null)[]>([]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tiers = TIER_SETS[tierKey].tiers;
  const order: Side[] = mind ? (idx % 2 ? [sides[1], sides[0]] : [sides[0], sides[1]]) : sides.map((_, i) => sides[(i + idx) % N]);
  const ranker = order[0];
  const reader = order[1];
  const voter = order[step] ?? order[0];

  const scores = useMemo(() => {
    const s: Record<string, number> = Object.fromEntries(sides.map((x) => [x.id, 0]));
    for (const m of Object.values(pts)) for (const [id, v] of Object.entries(m)) s[id] += v;
    for (const ids of Object.values(bonus)) for (const id of ids) s[id] += 1;
    for (const id of tied) {
      const target = tied[(tied.indexOf(id) + 1) % tied.length];
      if (guess[id] !== undefined && guess[id] === favs[target]) s[id] += 1;
    }
    return s;
  }, [pts, bonus, guess, favs, tied]);

  const left = useCountdown(timerSec || 1, phase === 'item' && timerSec > 0, () => flash('zeit', 'Einstufen!'), idx);

  /* ----- Ablauf ----- */
  const start = () => {
    let n = Math.max(4, Math.min(theme.items.length, Number(settings.eintraege) || 8));
    if (mind && n % 2) n -= 1;
    setItems(sample(theme.items, n));
    setIdx(0);
    sfx.whistle();
    setPhase('item');
  };

  const choose = (t: number) => {
    setSel(t);
    sfx.select();
    try {
      navigator.vibrate?.(8);
    } catch {
      /* iOS */
    }
  };

  const confirmVote = () => {
    if (sel === null) return;
    const v = { ...(votes[idx] ?? {}), [voter.id]: sel };
    setVotes({ ...votes, [idx]: v });
    setSel(null);
    sfx.card();
    if (step + 1 < order.length) {
      setStep(step + 1);
      setPhase('pass');
      return;
    }
    // Auflösen
    const p: Record<string, number> = {};
    let c: number;
    if (mind) {
      c = v[ranker.id];
      p[reader.id] = near(v[reader.id], c);
    } else {
      c = consensus(sides.map((s) => v[s.id]));
      for (const s of sides) p[s.id] = near(v[s.id], c);
    }
    setKons({ ...kons, [idx]: c });
    setPts({ ...pts, [idx]: p });
    setPhase('reveal');
    sfx.drumroll(0.9);
    timers.current.push(
      window.setTimeout(() => {
        const best = Math.max(...Object.values(p));
        if (best === 2) sfx.correct();
        else sfx.reveal();
        sfx.points();
      }, 1300)
    );
  };

  const nextItem = () => {
    if (idx + 1 < items.length) {
      setIdx(idx + 1);
      setStep(0);
      sfx.card();
      setPhase('item');
      return;
    }
    // Finale: Lieblingseintrag
    const max = Math.max(...sides.map((s) => scores[s.id]));
    const t = sides.filter((s) => scores[s.id] === max).map((s) => s.id);
    setTied(t.length > 1 ? t : []);
    setStep(0);
    setFavStep('own');
    sfx.fanfare();
    setPhase('favPass');
  };

  const confirmFav = () => {
    if (sel === null) return;
    const me = sides[step];
    if (favStep === 'own') {
      setFavs({ ...favs, [me.id]: sel });
      setSel(null);
      sfx.card();
      if (tied.includes(me.id)) {
        setFavStep('guess');
        return;
      }
    } else {
      setGuess({ ...guess, [me.id]: sel });
      setSel(null);
      sfx.card();
    }
    setFavStep('own');
    if (step + 1 < N) {
      setStep(step + 1);
      setPhase('favPass');
    } else {
      sfx.cheer();
      setPhase('gallery');
    }
  };

  const finish = () => {
    const max = Math.max(...sides.map((s) => scores[s.id]));
    const winners = sides.filter((s) => scores[s.id] === max).map((s) => s.id);
    const ranking = [...sides].sort((a, b) => scores[b.id] - scores[a.id]).map((s) => ({ sideId: s.id, score: scores[s.id] }));
    const w = sides.find((s) => s.id === winners[0])!;
    sfx.finalWhistle();
    onFinish({
      winners: winners.length === N ? [] : winners,
      ranking,
      headline: winners.length > 1 ? 'Geschmack geteilt – Gleichstand!' : mind ? `${w.name} liest Gedanken!` : `${w.name} trifft den Geschmack der Runde!`,
      detail: `Thema: ${theme.title}`
    });
  };

  /* ----- Drag & Drop ----- */
  const rowAt = (x: number, y: number) =>
    rowRefs.current.findIndex((el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return y >= r.top && y <= r.bottom && x >= r.left - 20 && x <= r.right + 20;
    });
  const dragProps = {
    onPointerDown: (e: PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      setDrag({ x: e.clientX, y: e.clientY });
      sfx.tap();
    },
    onPointerMove: (e: PointerEvent) => {
      if (!drag) return;
      setDrag({ x: e.clientX, y: e.clientY });
      const r = rowAt(e.clientX, e.clientY);
      const h = r >= 0 ? r : null;
      if (h !== hover) {
        setHover(h);
        if (h !== null) sfx.tick(false);
      }
    },
    onPointerUp: () => {
      if (hover !== null) choose(hover);
      setDrag(null);
      setHover(null);
    },
    onPointerCancel: () => {
      setDrag(null);
      setHover(null);
    }
  };

  const top = <Scoreboard sides={sides} scores={scores} active={phase === 'pass' || phase === 'vote' ? voter.id : null} />;

  /* ----- Setup ----- */
  if (phase === 'setup')
    return (
      <GameFrame
        title="Ranking"
        onExit={onExit}
        footer={
          <Button size="lg" onClick={start}>
            Los geht’s
          </Button>
        }
      >
        <div class="ranking-setup">
          <p class="ranking-kicker">{mind ? 'Zu zweit: Gedankenleser' : 'Geschmacks-Duell'}</p>
          <p class="ranking-p">
            {mind
              ? 'Abwechselnd stuft einer geheim ein, der andere tippt, wohin. Genau getroffen: 2 Punkte, eine Stufe daneben: 1.'
              : 'Jeder stuft geheim ein. Wer bei der Mehrheit landet, bekommt 2 Punkte, eine Stufe daneben 1.'}
          </p>
          <h3 class="ranking-h3">Stufen</h3>
          <Segmented value={tierKey} options={Object.entries(TIER_SETS).map(([v, t]) => ({ value: v, label: t.label }))} onChange={setTierKey} />
          <div class="ranking-tierpreview">
            {tiers.map((t, i) => (
              <span style={{ ['--tc' as string]: TIER_COLORS[i] }}>
                <b>{i + 1}</b>
                {t}
              </span>
            ))}
          </div>
          <div class="ranking-themehead">
            <h3 class="ranking-h3">Thema</h3>
            <Button
              variant="ghost"
              size="sm"
              icon={<IconShuffle size={18} />}
              onClick={() => {
                setTheme(pick(THEMES.filter((t) => t.id !== theme.id)));
                sfx.select();
              }}
              sound={false}
            >
              Zufall
            </Button>
          </div>
          {CATS.map((cat) => (
            <div class="ranking-cat">
              <span class="ranking-cat__name">{cat}</span>
              <div class="ranking-cat__chips">
                {THEMES.filter((t) => t.cat === cat).map((t) => (
                  <button
                    type="button"
                    class={`ranking-chip${t.id === theme.id ? ' is-on' : ''}`}
                    onClick={() => {
                      sfx.select();
                      setTheme(t);
                    }}
                  >
                    {t.title}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </GameFrame>
    );

  const item = items[idx];

  if (phase === 'pass')
    return (
      <PassDevice
        to={voter}
        hint={mind && step === 1 ? `Tippe, wo ${ranker.name} das einsortiert hat.` : 'Stufe geheim ein. Niemand schaut mit.'}
        onReady={() => {
          setSel(null);
          setPhase('vote');
        }}
      />
    );

  if (phase === 'favPass')
    return (
      <PassDevice
        to={sides[step]}
        hint="Finale: Wähle geheim deinen Lieblingseintrag."
        onReady={() => {
          setSel(null);
          setPhase('fav');
        }}
      />
    );

  /* ----- Eintrag (offen) ----- */
  if (phase === 'item')
    return (
      <GameFrame
        title={theme.title}
        onExit={onExit}
        top={top}
        footer={
          <Button
            size="lg"
            onClick={() => {
              setStep(0);
              setPhase('pass');
            }}
          >
            Geheim einstufen
          </Button>
        }
      >
        <div class="ranking-stage">
          <div class="ranking-progress">
            <span>
              Eintrag {idx + 1} / {items.length}
            </span>
            {timerSec > 0 && <TimerRing left={left} total={timerSec} size={44} />}
          </div>
          <div class="ranking-card" key={idx}>
            <div class="ranking-card__art">
              <ItemArt item={item} size={150} />
            </div>
            <h2 class="ranking-card__name">{item.n}</h2>
            {item.s && <p class="ranking-card__sub">{item.s}</p>}
          </div>
          {mind ? (
            <p class="ranking-p">
              <b>{ranker.name}</b> stuft ein, <b>{reader.name}</b> liest Gedanken.
            </p>
          ) : (
            <p class="ranking-p">Kurz diskutieren erlaubt – dann stuft jeder geheim ein.</p>
          )}
          <div class="ranking-tierpreview is-dim">
            {tiers.map((t, i) => (
              <span style={{ ['--tc' as string]: TIER_COLORS[i] }}>
                <b>{i + 1}</b>
                {t}
              </span>
            ))}
          </div>
        </div>
      </GameFrame>
    );

  /* ----- Geheim einstufen ----- */
  if (phase === 'vote') {
    const owner = mind ? ranker : voter;
    const placed = (t: number) =>
      items.slice(0, idx).filter((_, i) => votes[i]?.[owner.id] === t && (!mind || (i % 2 ? sides[1] : sides[0]).id === owner.id));
    return (
      <GameFrame
        title="Geheim"
        onExit={onExit}
        footer={
          <Button size="lg" disabled={sel === null} onClick={confirmVote}>
            Festlegen
          </Button>
        }
      >
        <div class="ranking-stage">
          <p class="ranking-secret">
            <strong>Nur <b>{voter.name}</b></strong>
            <span>{mind && step === 1 ? `Wo hat ${ranker.name} das einsortiert?` : 'Wo landet das bei dir?'}</span>
          </p>
          <div class={`ranking-mini${drag ? ' is-lifted' : ''}`} {...(dragProps as object)}>
            <ItemArt item={item} size={64} />
            <span>
              <b>{item.n}</b>
              <small>Ziehen oder Stufe antippen</small>
            </span>
          </div>
          <div class="ranking-ladder">
            {tiers.map((t, i) => (
              <button
                type="button"
                ref={(el) => {
                  rowRefs.current[i] = el;
                }}
                class={`ranking-row${sel === i ? ' is-sel' : ''}${hover === i ? ' is-hover' : ''}`}
                style={{ ['--tc' as string]: TIER_COLORS[i] }}
                onClick={() => choose(i)}
              >
                <span class="ranking-row__label">
                  <b>{i + 1}</b>
                  {t}
                </span>
                <span class="ranking-row__items">
                  {placed(i).map((it) => (
                    <span class="ranking-row__chip" title={it.n}>
                      <ItemArt item={it} size={30} />
                    </span>
                  ))}
                  {sel === i && (
                    <span class="ranking-row__chip is-new">
                      <ItemArt item={item} size={30} />
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
        {drag && (
          <div class="ranking-ghost" style={{ left: drag.x, top: drag.y }}>
            <ItemArt item={item} size={72} />
          </div>
        )}
      </GameFrame>
    );
  }

  /* ----- Auflösung ----- */
  if (phase === 'reveal') {
    const v = votes[idx] ?? {};
    const c = kons[idx];
    const p = pts[idx] ?? {};
    const lone = loner ? sides.filter((s) => v[s.id] !== c && sides.filter((o) => v[o.id] === v[s.id]).length === 1) : [];
    let n = 0;
    return (
      <GameFrame
        title={theme.title}
        onExit={onExit}
        top={top}
        footer={
          <Button size="lg" onClick={nextItem}>
            {idx + 1 < items.length ? 'Nächster Eintrag' : 'Zum Finale'}
          </Button>
        }
      >
        <div class="ranking-stage">
          <div class="ranking-mini is-static">
            <ItemArt item={item} size={56} />
            <span>
              <b>{item.n}</b>
              <small>{item.s ?? theme.title}</small>
            </span>
          </div>
          <div class="ranking-ladder is-reveal">
            {tiers.map((t, i) => (
              <div class={`ranking-row${i === c ? ' is-kons' : ''}`} style={{ ['--tc' as string]: TIER_COLORS[i] }}>
                <span class="ranking-row__label">
                  <b>{i + 1}</b>
                  {t}
                </span>
                <span class="ranking-row__items">
                  {order
                    .filter((s) => v[s.id] === i)
                    .map((s) => (
                      <span class="ranking-avatar" style={{ ['--i' as string]: n++ }}>
                        <Jersey color={s.color} color2={s.color2} kit={s.kit} size={30} />
                        <small>{mind ? (s.id === ranker.id ? 'Rang' : 'Tipp') : s.name}</small>
                      </span>
                    ))}
                  {i === c && <em class="ranking-row__kons">{mind ? ranker.name : 'Mehrheit'}</em>}
                </span>
              </div>
            ))}
          </div>
          <div class="ranking-gains">
            {(mind ? [reader] : sides).map((s, i) => (
              <span class={`ranking-gain ranking-gain--${p[s.id] ?? 0}`} style={{ ['--i' as string]: i }}>
                <Jersey color={s.color} color2={s.color2} kit={s.kit} size={22} />
                {s.name}
                <b>+{p[s.id] ?? 0}</b>
              </span>
            ))}
          </div>
          {lone.map((s) => {
            const on = (bonus[idx] ?? []).includes(s.id);
            return (
              <div class="ranking-loner">
                <span>
                  <b>{s.name}</b> liegt allein. Überzeugt die Begründung?
                </span>
                <Button
                  size="sm"
                  variant={on ? 'ok' : 'secondary'}
                  onClick={() => {
                    const cur = bonus[idx] ?? [];
                    setBonus({ ...bonus, [idx]: on ? cur.filter((x) => x !== s.id) : [...cur, s.id] });
                    if (!on) sfx.points();
                  }}
                >
                  {on ? '+1 vergeben' : 'Ja, +1'}
                </Button>
              </div>
            );
          })}
        </div>
      </GameFrame>
    );
  }

  /* ----- Finale: Lieblingseintrag ----- */
  if (phase === 'fav') {
    const me = sides[step];
    const target = tied.length ? sides.find((s) => s.id === tied[(tied.indexOf(me.id) + 1) % tied.length]) : undefined;
    return (
      <GameFrame
        title="Finale"
        onExit={onExit}
        footer={
          <Button size="lg" disabled={sel === null} onClick={confirmFav}>
            Festlegen
          </Button>
        }
      >
        <div class="ranking-stage">
          <p class="ranking-secret">
            <strong>Nur <b>{me.name}</b></strong>
            <span>{favStep === 'own' ? 'Dein Lieblingseintrag?' : `Gleichstand! Tipp: Was ist der Liebling von ${target?.name}?`}</span>
          </p>
          <div class="ranking-grid">
            {items.map((it, i) => (
              <button type="button" class={`ranking-tile${sel === i ? ' is-sel' : ''}`} onClick={() => choose(i)}>
                <ItemArt item={it} size={56} />
                <span>{it.n}</span>
              </button>
            ))}
          </div>
        </div>
      </GameFrame>
    );
  }

  /* ----- Galerie ----- */
  const lists: { title: string; side?: Side; of: (i: number) => number | undefined }[] = [];
  if (!mind) lists.push({ title: 'Die Runde', of: (i) => kons[i] });
  for (const s of sides) lists.push({ title: s.name, side: s, of: (i) => (mind && (i % 2 ? sides[1] : sides[0]).id !== s.id ? undefined : votes[i]?.[s.id]) });
  return (
    <GameFrame
      title="Eure Tier-Listen"
      onExit={onExit}
      top={top}
      footer={
        <Button
          size="lg"
          onClick={() => {
            burstConfetti();
            finish();
          }}
        >
          Zum Endstand
        </Button>
      }
    >
      <div class="ranking-stage">
        {tied.length > 0 && (
          <p class="ranking-p">
            Stechen um Platz 1: Wer den Liebling des anderen richtig getippt hat, bekam +1.
          </p>
        )}
        {lists.map((l) => (
          <section class="ranking-list">
            <h3 class="ranking-list__head">
              {l.side && <Jersey color={l.side.color} color2={l.side.color2} kit={l.side.kit} size={26} />}
              {l.title}
              {l.side && favs[l.side.id] !== undefined && (
                <small>
                  Liebling: <b>{items[favs[l.side.id]].n}</b>
                </small>
              )}
            </h3>
            {tiers.map((t, ti) => (
              <div class="ranking-list__row" style={{ ['--tc' as string]: TIER_COLORS[ti] }}>
                <span class="ranking-list__tier">{t}</span>
                <span class="ranking-list__items">
                  {items.map((it, i) =>
                    l.of(i) === ti ? (
                      <span class={`ranking-row__chip${l.side && favs[l.side.id] === i ? ' is-fav' : ''}`} title={it.n}>
                        <ItemArt item={it} size={30} />
                      </span>
                    ) : null
                  )}
                </span>
              </div>
            ))}
          </section>
        ))}
      </div>
    </GameFrame>
  );
}
