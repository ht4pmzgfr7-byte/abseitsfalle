// Kader verwalten: Spieler mit eigenem Trikot. Besitzer: Lead.
import { useState } from 'preact/hooks';
import { go } from '@/core/nav';
import { JERSEY_COLORS, KITS, addPlayer, removePlayer, roster, suggestColor, updatePlayer } from '@/core/roster';
import type { KitPattern, Player } from '@/core/types';
import { sfx } from '@/core/audio';
import { Button, IconBack, IconButton, IconEdit, IconPlus, Jersey, Sheet, TextField, confirm, initials } from '@/ui';

function defaultSecond(primary: string): string {
  return primary.toLowerCase() === '#f3f5f2' ? '#1d2220' : '#f3f5f2';
}

export function PlayerEditor({
  initial,
  onDone
}: {
  initial?: Player;
  onDone: (p: Player | null) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState(initial?.color ?? suggestColor());
  const [color2, setColor2] = useState(initial?.color2 ?? defaultSecond(initial?.color ?? suggestColor()));
  const [kit, setKit] = useState<KitPattern>(initial?.kit ?? 'uni');
  const taken = roster.value.some((p) => p.id !== initial?.id && p.name.trim().toLowerCase() === name.trim().toLowerCase());
  const valid = name.trim().length > 0 && !taken;

  const save = () => {
    if (!valid) return;
    sfx.select();
    if (initial) {
      updatePlayer(initial.id, { name: name.trim(), color, color2, kit });
      onDone({ ...initial, name: name.trim(), color, color2, kit });
    } else {
      onDone(addPlayer(name, color, color2, kit));
    }
  };

  return (
    <div class="app-editor">
      <div class="app-editor__preview">
        <Jersey color={color} color2={color2} kit={kit} size={120} label={name.trim() ? initials(name) : undefined} />
      </div>
      <label class="app-label">Name</label>
      <TextField value={name} onInput={setName} placeholder="z. B. Lena" autoFocus={!initial} maxLength={18} onEnter={save} />
      {taken && <p class="app-error">Den Namen gibt es schon im Kader.</p>}

      <label class="app-label">Trikotfarbe</label>
      <div class="app-swatches">
        {JERSEY_COLORS.map((c) => (
          <button
            type="button"
            class={`app-swatch${c.hex === color ? ' is-on' : ''}`}
            style={{ background: c.hex }}
            aria-label={c.name}
            aria-pressed={c.hex === color}
            onClick={() => {
              sfx.tap();
              setColor(c.hex);
              if (c.hex === color2) setColor2(defaultSecond(c.hex));
            }}
          />
        ))}
      </div>

      <label class="app-label">Muster</label>
      <div class="app-kits">
        {KITS.map((k) => (
          <button
            type="button"
            class={`app-kit${k.id === kit ? ' is-on' : ''}`}
            aria-pressed={k.id === kit}
            onClick={() => {
              sfx.tap();
              setKit(k.id);
            }}
          >
            <Jersey color={color} color2={color2} kit={k.id} size={40} />
            <span>{k.name}</span>
          </button>
        ))}
      </div>

      <label class="app-label">Zweitfarbe</label>
      <div class="app-swatches app-swatches--small">
        {JERSEY_COLORS.filter((c) => c.hex !== color).map((c) => (
          <button
            type="button"
            class={`app-swatch${c.hex === color2 ? ' is-on' : ''}`}
            style={{ background: c.hex }}
            aria-label={c.name}
            aria-pressed={c.hex === color2}
            onClick={() => {
              sfx.tap();
              setColor2(c.hex);
            }}
          />
        ))}
      </div>

      <div class="app-editor__actions">
        {initial && (
          <Button
            variant="ghost"
            onClick={async () => {
              const ok = await confirm({ title: `${initial.name} entfernen?`, message: 'Der Spieler verschwindet aus dem Kader.', ok: 'Entfernen', danger: true });
              if (ok) {
                removePlayer(initial.id);
                onDone(null);
              }
            }}
          >
            Entfernen
          </Button>
        )}
        <Button block disabled={!valid} onClick={save}>
          {initial ? 'Speichern' : 'Zum Kader hinzufügen'}
        </Button>
      </div>
    </div>
  );
}

export function Kader() {
  const [editing, setEditing] = useState<Player | 'new' | null>(null);
  const players = roster.value;
  return (
    <div class="app-page">
      <header class="app-bar">
        <IconButton label="Zurück" onClick={() => go({ name: 'home' })}>
          <IconBack />
        </IconButton>
        <h1 class="app-bar__title">Kader</h1>
        <span style={{ width: 44 }} />
      </header>
      <p class="app-intro">Alle, die bei euch mitspielen. Vor jedem Spiel wählt ihr aus, wer dabei ist.</p>

      <ul class="app-roster">
        {players.map((p) => (
          <li key={p.id}>
            <button class="app-roster__row" onClick={() => (sfx.tap(), setEditing(p))}>
              <Jersey color={p.color} color2={p.color2} kit={p.kit} size={48} label={initials(p.name)} />
              <span class="app-roster__name">{p.name}</span>
              <IconEdit size={20} />
            </button>
          </li>
        ))}
      </ul>
      {players.length === 0 && <p class="app-empty">Noch niemand im Kader. Füge dich und deine Freunde hinzu.</p>}

      <div class="app-sticky">
        <Button block size="lg" icon={<IconPlus />} onClick={() => setEditing('new')}>
          Spieler hinzufügen
        </Button>
      </div>

      <Sheet open={editing !== null} title={editing === 'new' ? 'Neuer Spieler' : 'Spieler bearbeiten'} onClose={() => setEditing(null)} tall>
        {editing !== null && <PlayerEditor key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </div>
  );
}
