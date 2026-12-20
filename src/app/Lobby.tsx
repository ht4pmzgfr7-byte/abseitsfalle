// Lobby: Regeln, Mitspieler/Teams wählen, Einstellungen, Anpfiff. Besitzer: Lead.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { go } from '@/core/nav';
import { lastSelection, makeTeam, rememberSelection, roster, sideFromPlayer } from '@/core/roster';
import { load, save } from '@/core/storage';
import { shuffle } from '@/core/random';
import { sfx } from '@/core/audio';
import type { GameId, Player, SettingDef, SettingsValues, Side } from '@/core/types';
import { gameById } from '@/games';
import { useDb } from '@/data';
import { Button, IconBack, IconButton, IconClock, IconPlus, IconShuffle, IconUsers, Jersey, Segmented, Sheet, Stepper, Toggle, initials } from '@/ui';
import { PlayerEditor } from './Kader';

function defaults(defs: SettingDef[] = []): SettingsValues {
  const v: SettingsValues = {};
  for (const d of defs) v[d.key] = d.default;
  return v;
}

function DbPreload() {
  useDb();
  return null;
}

export function Lobby({ gameId }: { gameId: GameId }) {
  const g = gameById(gameId);
  const all = roster.value;
  const [selected, setSelected] = useState<string[]>(() => lastSelection.value.filter((id) => all.some((p) => p.id === id)));
  const [teamPref, setTeamPref] = useState<boolean>(() => load(`teams:${gameId}`, false));
  const [teamCount, setTeamCount] = useState(2);
  const [assign, setAssign] = useState<Record<string, number>>({});
  const [settings, setSettings] = useState<SettingsValues>(() => ({ ...defaults(g.settings), ...load(`settings:${gameId}`, {}) }));
  const [adding, setAdding] = useState(false);

  const picked: Player[] = selected.map((id) => all.find((p) => p.id === id)).filter(Boolean) as Player[];
  const n = picked.length;
  const teamMode = g.teams === 'always' || (g.teams === 'optional' && (teamPref || n > g.sides.max));
  const maxTeams = Math.max(2, Math.min(4, g.sides.max, Math.max(2, n)));

  // Teamzuordnung stabil halten, neue Spieler ins kleinste Team
  useEffect(() => {
    if (!teamMode) return;
    setAssign((prev) => {
      const next: Record<string, number> = {};
      const sizes = Array(teamCount).fill(0);
      for (const id of selected) {
        if (prev[id] !== undefined && prev[id] < teamCount) {
          next[id] = prev[id];
          sizes[prev[id]]++;
        }
      }
      for (const id of selected) {
        if (next[id] === undefined) {
          const t = sizes.indexOf(Math.min(...sizes));
          next[id] = t;
          sizes[t]++;
        }
      }
      return next;
    });
  }, [selected.join('|'), teamMode, teamCount]);

  const sides: Side[] = useMemo(() => {
    if (!teamMode) return picked.map(sideFromPlayer);
    return Array.from({ length: teamCount }, (_, i) => makeTeam(i, picked.filter((p) => assign[p.id] === i)));
  }, [picked.map((p) => p.id).join('|'), teamMode, teamCount, JSON.stringify(assign)]);

  let problem: string | null = null;
  if (g.status === 'soon') problem = 'Dieses Spiel wird gerade gebaut.';
  else if (n === 0) problem = 'Wählt aus, wer mitspielt.';
  else if (!teamMode && n < g.sides.min) problem = `Mindestens ${g.sides.min} Spieler.`;
  else if (!teamMode && n > g.sides.max) problem = `Höchstens ${g.sides.max} Spieler – oder als Teams spielen.`;
  else if (teamMode && sides.some((s) => s.players.length === 0)) problem = 'Jedes Team braucht mindestens einen Spieler.';
  else if (teamMode && n < 2) problem = 'Für Teams braucht ihr mindestens zwei Spieler.';

  const toggle = (id: string) => {
    sfx.tap();
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  const start = () => {
    if (problem) return;
    rememberSelection(selected);
    save(`settings:${gameId}`, settings);
    if (g.teams === 'optional') save(`teams:${gameId}`, teamPref);
    go({ name: 'play', match: { gameId, sides, players: picked, settings, round: 1 } });
  };

  return (
    <div class="app-page app-lobby">
      {g.usesDatabase && <DbPreload />}
      <header class="app-bar">
        <IconButton label="Zurück" onClick={() => go({ name: 'home' })}>
          <IconBack />
        </IconButton>
        <h1 class="app-bar__title">{g.title}</h1>
        <span style={{ width: 44 }} />
      </header>

      <section class="app-lobby__hero">
        <span class="app-lobby__pic">
          <g.Pictogram size={64} />
        </span>
        <div>
          <p class="app-lobby__short">{g.short}</p>
          <p class="app-lobby__facts">
            <span>
              <IconUsers size={16} /> {g.sides.min === g.sides.max ? g.sides.min : `${g.sides.min}–${g.sides.max}`}
              {g.teams !== 'never' ? ' Spieler oder Teams' : ' Spieler'}
            </span>
            <span>
              <IconClock size={16} /> {g.duration}
            </span>
          </p>
        </div>
      </section>

      <section class="app-block">
        <h2 class="app-block__title">So geht's</h2>
        <ol class="app-rules">
          {g.rules.map((r) => (
            <li>{r}</li>
          ))}
        </ol>
      </section>

      <section class="app-block">
        <h2 class="app-block__title">Wer spielt mit?</h2>
        <div class="app-chips">
          {all.map((p) => {
            const idx = selected.indexOf(p.id);
            return (
              <button class={`app-chip${idx >= 0 ? ' is-on' : ''}`} aria-pressed={idx >= 0} onClick={() => toggle(p.id)}>
                <Jersey color={p.color} color2={p.color2} kit={p.kit} size={30} label={initials(p.name)} />
                <span>{p.name}</span>
                {idx >= 0 && !teamMode && <b class="app-chip__order">{idx + 1}</b>}
              </button>
            );
          })}
          <button class="app-chip app-chip--add" onClick={() => (sfx.tap(), setAdding(true))}>
            <IconPlus size={20} />
            <span>Neu</span>
          </button>
        </div>
        {!teamMode && n > 1 && <p class="app-hint">Die Zahl zeigt die Reihenfolge, in der ihr dran seid.</p>}
      </section>

      {g.teams === 'optional' && (
        <section class="app-block">
          <Segmented
            value={teamMode ? 'teams' : 'einzeln'}
            options={[
              { value: 'einzeln', label: 'Jeder für sich' },
              { value: 'teams', label: 'In Teams' }
            ]}
            onChange={(v) => setTeamPref(v === 'teams')}
          />
          {n > g.sides.max && !teamPref && <p class="app-hint">Mehr als {g.sides.max} Spieler – ihr spielt in Teams.</p>}
        </section>
      )}

      {teamMode && (
        <section class="app-block">
          <div class="app-block__row">
            <h2 class="app-block__title">Teams</h2>
            <div class="app-block__tools">
              {maxTeams > 2 && <Stepper value={teamCount} min={2} max={maxTeams} onChange={setTeamCount} />}
              <IconButton
                label="Teams mischen"
                onClick={() => {
                  const order = shuffle(selected);
                  const next: Record<string, number> = {};
                  order.forEach((id, i) => (next[id] = i % teamCount));
                  setAssign(next);
                  sfx.reveal();
                }}
              >
                <IconShuffle />
              </IconButton>
            </div>
          </div>
          <div class="app-teams" style={{ gridTemplateColumns: `repeat(${Math.min(teamCount, 2)}, 1fr)` }}>
            {sides.map((s, ti) => (
              <div class="app-team" key={s.id}>
                <div class="app-team__head">
                  <Jersey color={s.color} color2={s.color2} kit={s.kit} size={34} />
                  <span>{s.name}</span>
                </div>
                {s.players.map((p) => (
                  <button
                    class="app-team__player"
                    onClick={() => {
                      sfx.tap();
                      setAssign((a) => ({ ...a, [p.id]: (ti + 1) % teamCount }));
                    }}
                  >
                    {p.name}
                  </button>
                ))}
                {s.players.length === 0 && <p class="app-team__empty">leer</p>}
              </div>
            ))}
          </div>
          <p class="app-hint">Tippe auf einen Namen, um ihn ins nächste Team zu schieben.</p>
        </section>
      )}

      {g.settings && g.settings.length > 0 && (
        <section class="app-block">
          <h2 class="app-block__title">Einstellungen</h2>
          <div class="app-settings">
            {g.settings.map((d) => (
              <div class={`app-setting app-setting--${d.kind}`}>
                <span class="app-setting__label">{d.label}</span>
                {d.kind === 'choice' &&
                  (d.options.length <= 3 ? (
                    <Segmented value={String(settings[d.key])} options={d.options} onChange={(v) => setSettings({ ...settings, [d.key]: v })} />
                  ) : (
                    <div class="app-options">
                      {d.options.map((o) => (
                        <button
                          class={`app-option${settings[d.key] === o.value ? ' is-on' : ''}`}
                          aria-pressed={settings[d.key] === o.value}
                          onClick={() => (sfx.tap(), setSettings({ ...settings, [d.key]: o.value }))}
                        >
                          <b>{o.label}</b>
                          {o.hint && <small>{o.hint}</small>}
                        </button>
                      ))}
                    </div>
                  ))}
                {d.kind === 'number' && (
                  <Stepper value={Number(settings[d.key])} min={d.min} max={d.max} step={d.step} unit={d.unit} onChange={(v) => setSettings({ ...settings, [d.key]: v })} />
                )}
                {d.kind === 'toggle' && <Toggle label={d.label} checked={Boolean(settings[d.key])} onChange={(v) => setSettings({ ...settings, [d.key]: v })} />}
                {d.kind === 'toggle' && d.hint && <small class="app-setting__hint">{d.hint}</small>}
              </div>
            ))}
          </div>
        </section>
      )}

      <div class="app-sticky">
        {problem && <p class="app-sticky__note">{problem}</p>}
        <Button block size="lg" disabled={!!problem} onClick={start}>
          Anpfiff
        </Button>
      </div>

      <Sheet open={adding} title="Neuer Spieler" onClose={() => setAdding(false)} tall>
        {adding && (
          <PlayerEditor
            onDone={(p) => {
              setAdding(false);
              if (p) setSelected((s) => [...s, p.id]);
            }}
          />
        )}
      </Sheet>
    </div>
  );
}
