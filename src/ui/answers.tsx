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

/* ---------- Spieler-Suche (Komponente) ---------- */

/**
 * Suchfeld mit Live-Vorschlägen aus der Datenbank.
 * exclude: Spieler-IDs, die schon genannt wurden (werden ausgegraut).
 * allowFree: freie Eingabe erlauben, wenn Spieler fehlt (geht dann zum Schiri).
 */
export function PlayerSearch({
  onPick,
  exclude = [],
  allowFree = true,
  placeholder = 'Spieler eintippen …',
  autoFocus = true,
  filter
}: {
  onPick: (p: PlayerPick) => void;
  exclude?: string[];
  allowFree?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  /** Nur Vorschläge anzeigen, die diese Bedingung erfüllen (z. B. für Hilfen) */
  filter?: (p: PlayerRec) => boolean;
}) {
  const db = useDb();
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
                  <span class="ui-search__flags">
                    {p.nations.slice(0, 2).map((n) => (
                      <Flag code={n} size={15} />
                    ))}
                  </span>
                  <span class="ui-search__main">
                    <span class="ui-search__name">{p.name}</span>
                    <span class="ui-search__meta">
                      {used ? 'schon genannt' : careerLine(db, p)}
                    </span>
                  </span>
                  {p.born && <span class="ui-search__year">{p.born}</span>}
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

function careerLine(db: FootballDb, p: PlayerRec): string {
  const clubs = db.clubsOf(p);
  const names = clubs.slice(-3).map((c) => c.short || c.name);
  return names.join(' → ') || '—';
}

/* ---------- Spieler fragen (Vollbild, imperativ) ---------- */

interface AskPlayerReq {
  title: string;
  subtitle?: string;
  exclude?: string[];
  allowFree?: boolean;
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
      <PlayerSearch onPick={done} exclude={r.exclude} allowFree={r.allowFree ?? true} />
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
