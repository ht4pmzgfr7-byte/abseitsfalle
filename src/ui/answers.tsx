// Antwort-Eingabe mit Datenbank-Suche und Schiri-Entscheidung. Besitzer: Lead.
import { signal } from '@preact/signals';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { sfx } from '@/core/audio';
import { dbStatus, transfermarktUrl, useDb } from '@/data';
import type { ClubRec, Criterion, FootballDb, PlayerRec } from '@/data';
import { Button, Crest, Flag, Spinner, TextField } from './basics';
import { IconClose, IconExternal, IconWhistle } from './icons';

export interface PlayerPick {
  /** Treffer aus der Datenbank (fehlt bei freier Eingabe) */
  player?: PlayerRec;
  /** Was eingegeben/gewählt wurde */
  text: string;
}

export interface ClubPick {
  club?: ClubRec;
  text: string;
}

/* ---------- Hinweise in der Vorschlagsliste (ohne Spoiler) ---------- */

/**
 * Welche Kategorie-Arten kommen im laufenden Spiel vor? true = diese Art kommt vor →
 * der passende Hinweis wird in der Vorschlagsliste VERBORGEN (er würde die Lösung verraten).
 * Beispiel Tic Tac Toe mit Feldern „Frankreich" und „Jahrgang 1990–1999": { nation: true, born: true }.
 */
export interface HintContext {
  /** Nationen-Kategorie (verbirgt Flaggen) */
  nation?: boolean;
  /** Vereins-Kategorie (verbirgt den aktuellen Verein) */
  club?: boolean;
  /** Liga-Kategorie (verbirgt den aktuellen Verein) */
  league?: boolean;
  /** Mitspieler-Kategorie (verbirgt den aktuellen Verein) */
  teammate?: boolean;
  /** Jahrgangs-Kategorie (verbirgt das Geburtsjahr) */
  born?: boolean;
  /** Positions-Kategorie (verbirgt die Position) */
  position?: boolean;
}

/** Ohne Angabe konservativ: nur Position und Name zeigen (Verein/Liga/Nation/Jahrgang könnten Kategorie sein). */
const SAFE_CONTEXT: HintContext = { nation: true, club: true, league: true, teammate: true, born: true };

/** Leitet den Hinweis-Kontext aus den Kategorien (Bedingungen) eines Spiels ab. */
export function hintContextOf(criteria: Iterable<Criterion>): HintContext {
  const c: HintContext = {};
  for (const k of criteria) {
    if (k.type === 'club') c.club = true;
    else if (k.type === 'league') c.league = true;
    else if (k.type === 'teammate') c.teammate = true;
    else if (k.type === 'nation') c.nation = true;
    else if (k.type === 'born') c.born = true;
    else if (k.type === 'position') c.position = true;
  }
  return c;
}

const POS_LABEL: Record<string, string> = { TW: 'Torwart', AB: 'Abwehr', MF: 'Mittelfeld', ST: 'Sturm' };

/**
 * Aktueller Verein oder „Karriereende" – Heuristik aus den Stationen:
 * - letzte Station offen (kein „bis") und Jahrgang nicht vor 1984 → aktueller Verein;
 *   Jahrgang vor 1984 → eher beendet (Wikidata lässt Stationen alter Spieler oft offen);
 * - letzte Station endete im Vorjahr oder früher → Karriereende (keine neuere Station bekannt);
 * - sonst (Station endet dieses Jahr) → noch dort.
 * Ohne Stationen: undefined (nichts anzeigen).
 */
function currentClubText(db: FootballDb, p: PlayerRec): string | undefined {
  const last = p.stints[p.stints.length - 1];
  if (!last) return undefined;
  const year = new Date().getFullYear();
  const to = last.to ?? 0;
  const open = to <= 0;
  if (open ? !!p.born && p.born < 1984 : to <= year - 1) return 'Karriereende';
  const c = db.club(last.club);
  return c ? c.short || c.name : undefined;
}

/** Hinweise je Vorschlag: Flaggen, Meta-Zeile (Position · Verein), Jahrgang – alles was nicht zu einer Kategorie passt. */
function hintsOf(db: FootballDb, p: PlayerRec, ctx: HintContext) {
  const parts: string[] = [];
  if (!ctx.position && p.positions.length) parts.push(p.positions.slice(0, 2).map((x) => POS_LABEL[x] ?? x).join('/'));
  if (!ctx.club && !ctx.league && !ctx.teammate) {
    const cur = currentClubText(db, p);
    if (cur) parts.push(cur);
  }
  return {
    flags: ctx.nation ? [] : p.nations.slice(0, 2),
    meta: parts.join(' · '),
    year: ctx.born ? undefined : p.born
  };
}

/* ---------- Spieler-Suche (Komponente) ---------- */

/**
 * Suchfeld mit Live-Vorschlägen aus der Datenbank.
 * exclude: Spieler-IDs, die schon genannt wurden (werden ausgegraut).
 * allowFree: freie Eingabe erlauben, wenn Spieler fehlt (geht dann zum Schiri).
 * context: welche Kategorie-Arten im Spiel vorkommen (siehe HintContext) – passende Hinweise
 *   (Flagge, Verein, Jahrgang, Position) werden nicht gezeigt, damit nichts verraten wird.
 *   Ohne Angabe: nur Name und Position.
 */
export function PlayerSearch({
  onPick,
  exclude = [],
  allowFree = true,
  placeholder = 'Spieler eintippen …',
  autoFocus = true,
  filter,
  context
}: {
  onPick: (p: PlayerPick) => void;
  exclude?: string[];
  allowFree?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  /** Nur Vorschläge anzeigen, die diese Bedingung erfüllen (z. B. für Hilfen) */
  filter?: (p: PlayerRec) => boolean;
  /** Kategorie-Arten des Spiels (verbirgt passende Hinweise); Standard: konservativ */
  context?: HintContext;
}) {
  const db = useDb();
  const ctx = context ?? SAFE_CONTEXT;
  const [q, setQ] = useState('');
  const ex = useMemo(() => new Set(exclude), [exclude.join('|')]);
  const hits = useMemo(() => {
    if (!db || q.trim().length < 2) return [];
    return db.searchPlayers(q, { limit: 8, where: filter });
  }, [db, q]);

  return (
    <div class="ui-search">
      <TextField value={q} onInput={setQ} placeholder={placeholder} autoFocus={autoFocus} onEnter={() => hits[0] && !ex.has(hits[0].id) && onPick({ player: hits[0], text: hits[0].name })} />
      {!db && dbStatus.value !== 'error' && <Spinner label="Datenbank lädt …" />}
      {dbStatus.value === 'error' && <p class="ui-search__note">Datenbank nicht verfügbar – freie Eingabe, der Schiri entscheidet.</p>}
      <ul class="ui-search__list">
        {db &&
          hits.map((p) => {
            const used = ex.has(p.id);
            const h = hintsOf(db, p, ctx);
            // Gleichnamige Treffer sonst nicht unterscheidbar: ein verborgenes Merkmal ergänzen (erst Jahrgang, sonst eine Flagge)
            const same = hits.some((o) => o !== p && o.name === p.name);
            const year = h.year ?? (same ? p.born : undefined);
            const flags = same && !h.flags.length && !year ? p.nations.slice(0, 1) : h.flags;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  class={`ui-search__hit${used ? ' is-used' : ''}`}
                  disabled={used}
                  onClick={() => {
                    sfx.select();
                    onPick({ player: p, text: p.name });
                  }}
                >
                  {flags.length > 0 && (
                    <span class="ui-search__flags">
                      {flags.map((n) => (
                        <Flag code={n} size={15} />
                      ))}
                    </span>
                  )}
                  <span class="ui-search__main">
                    <span class="ui-search__name">{p.name}</span>
                    {(used || h.meta) && <span class="ui-search__meta">{used ? 'schon genannt' : h.meta}</span>}
                  </span>
                  {year && <span class="ui-search__year">{year}</span>}
                </button>
              </li>
            );
          })}
      </ul>
      {allowFree && q.trim().length >= 2 && (
        <button
          type="button"
          class="ui-search__free"
          onClick={() => {
            sfx.tap();
            onPick({ text: q.trim() });
          }}
        >
          <IconWhistle size={18} /> „{q.trim()}“ nehmen – Schiri entscheidet
        </button>
      )}
    </div>
  );
}

/* ---------- Spieler fragen (Vollbild, imperativ) ---------- */

interface AskPlayerReq {
  title: string;
  subtitle?: string;
  exclude?: string[];
  allowFree?: boolean;
  /** Kategorie-Arten des Spiels (siehe HintContext) */
  context?: HintContext;
  resolve: (p: PlayerPick | null) => void;
}
const askPlayerReq = signal<AskPlayerReq | null>(null);

/** Schließt offene Eingabe-Overlays (z. B. bei Zeitablauf); offene Promises liefern null bzw. false. */
export function closeAnswerOverlays(): void {
  askPlayerReq.value?.resolve(null);
  askPlayerReq.value = null;
  askClubReq.value?.resolve(null);
  askClubReq.value = null;
  askTextReq.value?.resolve(null);
  askTextReq.value = null;
}

/** Öffnet die Vollbild-Spielersuche. null = abgebrochen. */
export function askPlayer(o: Omit<AskPlayerReq, 'resolve'>): Promise<PlayerPick | null> {
  return new Promise((resolve) => {
    askPlayerReq.value = { ...o, resolve };
  });
}

function AskPlayerView() {
  const r = askPlayerReq.value;
  if (!r) return null;
  const done = (p: PlayerPick | null) => {
    askPlayerReq.value = null;
    r.resolve(p);
  };
  return (
    <div class="ui-ask" role="dialog" aria-modal="true">
      <div class="ui-ask__head">
        <div>
          <h2 class="ui-ask__title">{r.title}</h2>
          {r.subtitle && <p class="ui-ask__sub">{r.subtitle}</p>}
        </div>
        <button type="button" class="ui-iconbtn" aria-label="Abbrechen" onClick={() => done(null)}>
          <IconClose />
        </button>
      </div>
      <PlayerSearch onPick={done} exclude={r.exclude} allowFree={r.allowFree ?? true} context={r.context} />
    </div>
  );
}

/* ---------- Verein fragen ---------- */

interface AskClubReq {
  title: string;
  subtitle?: string;
  exclude?: string[];
  resolve: (p: ClubPick | null) => void;
}
const askClubReq = signal<AskClubReq | null>(null);

export function askClub(o: Omit<AskClubReq, 'resolve'>): Promise<ClubPick | null> {
  return new Promise((resolve) => {
    askClubReq.value = { ...o, resolve };
  });
}

function AskClubView() {
  const r = askClubReq.value;
  const db = useDb();
  const [q, setQ] = useState('');
  useEffect(() => setQ(''), [r]);
  if (!r) return null;
  const done = (p: ClubPick | null) => {
    askClubReq.value = null;
    r.resolve(p);
  };
  const ex = new Set(r.exclude ?? []);
  const hits = db && q.trim().length >= 2 ? db.searchClubs(q, { limit: 8 }) : [];
  return (
    <div class="ui-ask" role="dialog" aria-modal="true">
      <div class="ui-ask__head">
        <div>
          <h2 class="ui-ask__title">{r.title}</h2>
          {r.subtitle && <p class="ui-ask__sub">{r.subtitle}</p>}
        </div>
        <button type="button" class="ui-iconbtn" aria-label="Abbrechen" onClick={() => done(null)}>
          <IconClose />
        </button>
      </div>
      <div class="ui-search">
        <TextField value={q} onInput={setQ} placeholder="Verein eintippen …" autoFocus />
        <ul class="ui-search__list">
          {hits.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                class={`ui-search__hit${ex.has(c.id) ? ' is-used' : ''}`}
                disabled={ex.has(c.id)}
                onClick={() => {
                  sfx.select();
                  done({ club: c, text: c.name });
                }}
              >
                <Crest name={c.name} short={c.short} colors={c.colors} id={c.id} size={30} />
                <span class="ui-search__main">
                  <span class="ui-search__name">{c.name}</span>
                  <span class="ui-search__meta">{ex.has(c.id) ? 'schon genannt' : db?.nationName(c.country)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {q.trim().length >= 2 && (
          <button type="button" class="ui-search__free" onClick={() => done({ text: q.trim() })}>
            <IconWhistle size={18} /> „{q.trim()}“ nehmen – Schiri entscheidet
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- Freitext fragen ---------- */

interface AskTextReq {
  title: string;
  subtitle?: string;
  placeholder?: string;
  ok?: string;
  resolve: (t: string | null) => void;
}
const askTextReq = signal<AskTextReq | null>(null);

/** Freie Texteingabe im Vollbild. null = abgebrochen. */
export function askText(o: Omit<AskTextReq, 'resolve'>): Promise<string | null> {
  return new Promise((resolve) => {
    askTextReq.value = { ...o, resolve };
  });
}

function AskTextView() {
  const r = askTextReq.value;
  const [v, setV] = useState('');
  useEffect(() => setV(''), [r]);
  if (!r) return null;
  const done = (t: string | null) => {
    askTextReq.value = null;
    r.resolve(t);
  };
  return (
    <div class="ui-ask" role="dialog" aria-modal="true">
      <div class="ui-ask__head">
        <div>
          <h2 class="ui-ask__title">{r.title}</h2>
          {r.subtitle && <p class="ui-ask__sub">{r.subtitle}</p>}
        </div>
        <button type="button" class="ui-iconbtn" aria-label="Abbrechen" onClick={() => done(null)}>
          <IconClose />
        </button>
      </div>
      <div class="ui-search">
        <TextField value={v} onInput={setV} placeholder={r.placeholder ?? 'Antwort …'} autoFocus onEnter={() => v.trim() && done(v.trim())} />
        <Button block disabled={!v.trim()} onClick={() => done(v.trim())}>
          {r.ok ?? 'Antworten'}
        </Button>
      </div>
    </div>
  );
}

/* ---------- Schiri ---------- */

interface RefReq {
  /** Was behauptet wird, z. B. "Mario Gomez" */
  answer: string;
  /** Aufgabe/Frage, z. B. "VfB Stuttgart × Spanien" */
  task?: string;
  player?: PlayerRec;
  criteria?: Criterion[];
  resolve: (ok: boolean) => void;
}
const refReq = signal<RefReq | null>(null);

/**
 * Schiri-Entscheidung durch die Gruppe. Zeigt (falls bekannt) Karriere aus der
 * Datenbank und die automatische Prüfung der Bedingungen; Gruppe entscheidet final.
 * true = gilt.
 */
export function refereeCheck(o: Omit<RefReq, 'resolve'>): Promise<boolean> {
  sfx.shortWhistle();
  return new Promise((resolve) => {
    refReq.value = { ...o, resolve };
  });
}

function RefereeView() {
  const r = refReq.value;
  const db = useDb();
  if (!r) return null;
  const done = (ok: boolean) => {
    refReq.value = null;
    r.resolve(ok);
  };
  const p = r.player;
  return (
    <div class="ui-scrim ui-scrim--dialog">
      <div class="ui-ref" role="dialog" aria-modal="true">
        <div class="ui-ref__cards" aria-hidden="true">
          <span class="ui-ref__card ui-ref__card--y" />
          <span class="ui-ref__card ui-ref__card--r" />
        </div>
        <p class="ui-ref__lead">Schiri-Entscheidung</p>
        <h2 class="ui-ref__answer">{r.answer}</h2>
        {r.task && <p class="ui-ref__task">{r.task}</p>}

        {db && p && (
          <div class="ui-ref__facts">
            <div class="ui-ref__flags">
              {p.nations.map((n) => (
                <span class="ui-ref__nation">
                  <Flag code={n} size={16} /> {db.nationName(n)}
                </span>
              ))}
            </div>
            <ol class="ui-ref__career">
              {p.stints.map((s) => {
                const c = db.club(s.club);
                return (
                  <li>
                    <span>{c?.name ?? s.club}</span>
                    <span class="ui-ref__yrs">
                      {s.from ?? '?'}–{s.to ?? (s.from ? 'heute' : '?')}
                      {s.loan ? ' (Leihe)' : ''}
                    </span>
                  </li>
                );
              })}
            </ol>
            {r.criteria && r.criteria.length > 0 && (
              <ul class="ui-ref__checks">
                {r.criteria.map((c) => {
                  const ok = db.matches(p, c);
                  return (
                    <li class={ok ? 'is-ok' : 'is-no'}>
                      <b>{ok ? '✓' : '✗'}</b> {db.label(c)}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
        {!p && <p class="ui-ref__unknown">Nicht in der Datenbank. Ihr entscheidet gemeinsam.</p>}

        <a class="ui-ref__tm" href={transfermarktUrl(r.answer)} target="_blank" rel="noopener noreferrer">
          Auf Transfermarkt prüfen <IconExternal size={16} />
        </a>
        <div class="ui-ref__actions">
          <Button variant="danger" onClick={() => done(false)}>
            Gilt nicht
          </Button>
          <Button variant="ok" onClick={() => done(true)}>
            Gilt
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Mountet die Eingabe-Overlays (in der App einmal eingebunden). */
export function AnswerHost() {
  return (
    <>
      <AskPlayerView />
      <AskClubView />
      <AskTextView />
      <RefereeView />
    </>
  );
}
