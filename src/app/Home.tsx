// Startseite: Wortmarke, Kader, Spielplan. Besitzer: Lead.
import { go } from '@/core/nav';
import { roster } from '@/core/roster';
import { soundOn, toggleSound } from '@/core/audio';
import { CATEGORY_LABEL, type GameCategory } from '@/core/types';
import { useDb } from '@/data';
import { GAMES } from '@/games';
import { IconButton, IconChevron, IconMute, IconSound, IconUsers, Jersey, Button } from '@/ui';
import { sfx } from '@/core/audio';

const ORDER: GameCategory[] = ['raster', 'wissen', 'quiz', 'party'];

function OffsideFlag() {
  // Linienrichterfahne: rot-gelb kariert, weht leicht
  const cells = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++)
      cells.push(<rect x={c * 9} y={r * 9} width="9" height="9" fill={(r + c) % 2 ? '#ffd23f' : '#ff4d3d'} />);
  return (
    <svg class="app-flag" viewBox="0 0 60 92" aria-hidden="true">
      <rect x="4" y="4" width="3.4" height="86" rx="1.7" fill="#eef5ef" />
      <g class="app-flag__cloth" transform="translate(7.4 6)">
        {cells}
      </g>
    </svg>
  );
}

function datumDe(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

export function Home() {
  const players = roster.value;
  const db = useDb();
  return (
    <div class="app-page app-home">
      <header class="app-home__bar">
        <button class="app-kaderbtn" onClick={() => (sfx.tap(), go({ name: 'kader' }))}>
          <span class="app-kaderbtn__stack">
            {players.slice(0, 4).map((p) => (
              <Jersey color={p.color} color2={p.color2} kit={p.kit} size={26} />
            ))}
            {players.length === 0 && <IconUsers />}
          </span>
          <span>{players.length ? `${players.length} im Kader` : 'Kader'}</span>
        </button>
        <IconButton label={soundOn.value ? 'Ton aus' : 'Ton an'} onClick={toggleSound}>
          {soundOn.value ? <IconSound /> : <IconMute />}
        </IconButton>
      </header>

      <section class="app-hero">
        <div class="app-hero__line" aria-hidden="true" />
        <h1 class="app-hero__mark">
          <span>Abseits</span>
          <span>falle</span>
        </h1>
        <OffsideFlag />
        <p class="app-hero__claim">Fußball-Quizspiele für ein Handy, das in der Runde herumgeht.</p>
      </section>

      {players.length < 2 && (
        <div class="app-cta">
          <p>
            <b>Wer spielt mit?</b> Legt einmal euren Kader an – jeder bekommt ein eigenes Trikot.
          </p>
          <Button onClick={() => go({ name: 'kader' })}>Kader anlegen</Button>
        </div>
      )}

      {ORDER.map((cat) => (
        <section class="app-cat" key={cat}>
          <h2 class="app-cat__title">{CATEGORY_LABEL[cat]}</h2>
          <ul class="app-games">
            {GAMES.filter((g) => g.category === cat).map((g) => (
              <li key={g.id}>
                <button
                  class={`app-game${g.status === 'soon' ? ' is-soon' : ''}`}
                  onClick={() => {
                    sfx.tap();
                    go({ name: 'lobby', gameId: g.id });
                  }}
                >
                  <span class="app-game__pic">
                    <g.Pictogram size={36} />
                  </span>
                  <span class="app-game__text">
                    <span class="app-game__title">
                      {g.title}
                      {g.status === 'soon' && <em class="app-game__soon">in Arbeit</em>}
                    </span>
                    <span class="app-game__short">{g.short}</span>
                  </span>
                  <span class="app-game__meta">
                    {g.sides.min === g.sides.max ? g.sides.min : `${g.sides.min}–${g.sides.max}`}
                    <IconChevron size={18} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <footer class="app-foot">
        <p>
          Spielerdaten: Wikidata (CC0){db ? <>, Stand <b>{datumDe(db.version)}</b></> : ''}. Wappen sind eigene Entwürfe in Vereinsfarben.
        </p>
      </footer>
    </div>
  );
}
