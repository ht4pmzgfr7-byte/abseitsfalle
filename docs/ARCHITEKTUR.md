# Abseitsfalle – Architektur & Regeln für Spiele-Agenten

Fußball-Quiz-Partyspiele als PWA für **ein iPhone, das in der Runde herumgereicht wird** (Hochformat, 390×844; muss auch auf 375×667 funktionieren). Preact 11 + @preact/signals + TypeScript + Vite. Alle Texte Deutsch, Du-Form, kurze Sätze.

## Besitz (strikt)
- Du änderst/erstellst **nur** Dateien in `src/games/<deine-id>/**`. Alles andere (src/core, src/ui, src/app, src/data, styles, package.json, andere Spiele) ist tabu.
- Braucht dein Spiel etwas Gemeinsames, das fehlt: baue es lokal in deinem Ordner und nenne es im Abschlussbericht.
- Nicht committen. Der Lead committet.
- Eigene Styles: `src/games/<id>/<id>.css`, importiert aus deiner Game.tsx. **Jede Klasse beginnt mit `<id>-`** (z. B. `.ttt-…` ist NICHT erlaubt, sondern `.tictactoe-…`). Keine globalen Element-Selektoren.
- Inhalte (Fragen, Listen, Kategorien) als TS-Dateien in deinem Ordner (`content.ts`), lazy über Game.tsx geladen.

## Modul
- `meta.tsx` exportiert `meta: GameModule` (siehe `src/core/types.ts`). Passe Titel, short, rules (3–5 kurze Sätze), sides, teams, duration, settings an die Spec an und setze `status: 'ready'`, wenn das Spiel fertig ist. Pictogram darfst du verbessern (Kreidestil: stroke currentColor, 2.4, viewBox 48).
- `Game.tsx` default-export: `(props: GameProps) => JSX`. Props: `sides` (Seiten = Spieler oder Teams, haben name/color/color2/kit/players), `players`, `settings`, `onExit()` (Shell fragt selbst nach), `onFinish(result)` (Shell zeigt Siegerscreen mit Konfetti, Tabelle, Revanche).
- Die Shell zeigt vor dem Spiel bereits 3-2-1-Anpfiff. Nicht nochmal.

## Gemeinsame Bausteine (`import { … } from '@/ui'`)
- `GameFrame({title, onExit, top?, footer?, right?})` – Vollbildrahmen. `top` für Anzeigetafel, `footer` = Daumenzone für Aktionen (Knöpfe nebeneinander, flex:1).
- `Scoreboard({sides, scores?, active?, compact?})` – 2 Seiten = Duell-Tafel, sonst Liste.
- `Button({variant:'primary'|'secondary'|'ghost'|'danger'|'ok', size:'sm'|'md'|'lg', block, icon})`, `IconButton`, Icons (`IconCheck`, `IconClose`, `IconShuffle`, `IconWhistle` …).
- `Jersey({color,color2,kit,size,label?})`, `SideBadge({side,size,active})`, `Flag({code,size,square?})` (ISO alpha-2 lowercase, 'gb-eng' etc.), `Crest({name,short,colors,id,size})` (eigenes Wappen aus Vereinsfarben – **nie echte Logos/Fotos**).
- `PassDevice({to, hint?, buttonLabel?, onReady})` – Vollbild „Handy an …“. Immer rendern, wenn ein anderer Spieler dran ist UND etwas geheim ist, oder wenn klar sein muss, wer jetzt das Handy hält.
- `flash(kind, text?)` – großes Feedback mit Ton: 'richtig' | 'falsch' | 'tor' | 'zeit' | 'info'.
- `confirm({title,message,ok,cancel,danger}) → Promise<boolean>`.
- `askPlayer({title, subtitle?, exclude?, allowFree?, context?}) → Promise<{player?: PlayerRec, text} | null>` – Vollbild-Spielersuche mit Datenbank-Autovervollständigung. `askClub(...)`, `askText(...)` analog. `PlayerSearch` als eingebettete Komponente (ebenfalls mit `context`).
- **Spielersuche ohne Spoiler (`context: HintContext`):** Die Vorschlagsliste zeigt nur Hinweise, die zu keiner Kategorie des laufenden Spiels passen: Flagge (Nation), Meta-Zeile Position · aktueller Verein bzw. „Karriereende" (Verein/Liga/Mitspieler), Jahrgang rechts. `context` = Kategorie-Arten, die im Spiel vorkommen (`{nation?, club?, league?, teammate?, born?, position?}`, true = Hinweis verbergen). Ohne `context` gilt konservativ: nur Name und Position. Raster-Spiele leiten ihn aus den Kategorien ab: `hintContextOf(criteria)`; Ranglisten/offene Kategorien: alles auf true (nur Name). „Aktueller Verein" ist eine Heuristik aus den Stationen (offene Station + Jahrgang ab 1984 → Verein; letzte Station endete im Vorjahr oder früher → „Karriereende"). Gleichnamige Treffer bekommen ein verborgenes Merkmal (Jahrgang) zur Unterscheidung.
- `refereeCheck({answer, task?, player?, criteria?}) → Promise<boolean>` – Schiri-Dialog: zeigt Karriere aus DB + automatische Prüfung der Bedingungen + Transfermarkt-Link; die Gruppe entscheidet. Nutzen, wenn Spieler nicht in DB ist, Prüfung negativ ausfällt (Einspruch!) oder das Kriterium nicht in der DB steht.
- `useCountdown(seconds, running, onEnd, resetKey) → left`, `TimerRing({left,total,size})`, `TimerBar({left,total})` – tickt hörbar in den letzten 5 s.
- `SlotReel({items, finalIndex, runKey, onDone, big?})` – Walze für Buchstaben/Kategorien. `Sheet`, `Segmented`, `Stepper`, `Toggle`, `TextField`, `Panel`, `Spinner`, `burstConfetti(colors?)`.
- Sound: `import { sfx } from '@/core/audio'` – tap, select, correct, wrong, whistle, finalWhistle, shortWhistle, tick, buzzer, reveal, card, points, drumroll(dauer), cheer, fanfare, goal. Jede Interaktion soll hörbar sein (Buttons machen tap schon selbst).
- Helfer: `@/core/random` (shuffle, pick, sample, seeded, uid, hash, clamp), `@/core/storage` (load/save).

## Datenbank (`import { useDb, type PlayerRec, type Criterion } from '@/data'`)
`const db = useDb()` → null solange lädt (dann `<Spinner label="Datenbank lädt …"/>`). API siehe `src/data/types.ts`: searchPlayers, searchClubs, player, club, matches(p, criterion), playersWhere(...criteria), label/shortLabel(criterion), nationName(code), clubsOf(p). Daten aus Wikidata: Vereinsstationen mit Jahren, Nationen, Positionen, Geburtsjahr, Länderspiele, fame 0–100. **Nicht** enthalten: Titel, Rückennummern, Marktwerte, Ablösen – dafür Schiri oder kuratierte Inhalte.
Gemeinsame Startdaten liegen erst als kleine Datei vor; die volle DB (~20–40k Spieler) kommt während deiner Arbeit. Code muss mit beiden funktionieren (z. B. Raster nur aus Kombinationen mit genügend Lösungen bauen).

## Design-Sprache
Flutlichtabend auf dem Platz: Nachtrasen-Grün mit Mähstreifen (kommt global), Kreidelinien (`--kreide-line`, `--kreide-line-strong`), Kreideweiß `--kreide`, gedämpft `--kreide-2/-3`. Einzige Akzente: Karten-Gelb `--gelb` (Aktion, aktiv, Highlight) und Karten-Rot `--rot` (Fehler, Gefahr). Seitenfarben (`side.color`) markieren Besitz (Felder, Steine, Punkte). Schrift: `--font-display` (Big Shoulders, für Titel, Zahlen, große Wörter) und `--font-ui` (Archivo, Fließtext). Radien: Knöpfe 12, Karten 16. Keine neuen Schriften, keine Verläufe als Deko, keine generischen Karten-Grids mit Schatten.
Qualitätsanspruch „TV-Show auf dem Handy“: große, klare Spielfläche, flüssige Animationen bei Zustandswechseln (Stein fällt mit Bounce, Feld färbt sich mit Flip, Liste deckt auf), Ton bei jeder Aktion, auf jedem Bildschirm steht klar, wer dran ist und was zu tun ist. `prefers-reduced-motion` respektieren. Touch-Ziele ≥ 44 px. Keine Sackgassen: Rückgängig für Fehleingaben des Moderators, wo sinnvoll.

## Inhalte
Alle Fakten müssen stimmen: mit WebSearch prüfen, im Zweifel weglassen. Zeitlose/historische Fakten bevorzugen; bei veränderlichen Fakten „Stand: Dezember 2026“. Eigene Formulierungen, keine Texte kopieren. Keine Marken-/Formatnamen von TV-Shows im UI (also nicht „Wer wird Millionär“, „Tenable“, „Hitster“, „Wavelength“), keine Namen von Grabo/PFOSTEN RETTET.

## Testen
- Typen: `npx tsc --noEmit` (Fehler in fremden Ordnern ignorieren, nicht anfassen).
- Eigener Dev-Server (jeder Agent eigener Port!): `npx vite --port <PORT> --strictPort --host 127.0.0.1 > /tmp/vite<PORT>.log 2>&1 &`
- Direktstart mit Demo-Spielern: `http://127.0.0.1:<PORT>/abseitsfalle/?dev=<id>&n=<anzahl>` (`&teams=1` für 2 Teams, `&s.<key>=<wert>` für Einstellungen, `&lobby=1` für die Lobby; nur 501: `&cat=<kategorie-id>` legt diese Kategorie als erste in den Pot, z. B. `bl-tore`).
- Screenshots im iPhone-Format: `python3 scripts/shot.py "<url>" /tmp/x.png --wait 3500 --tap "Ich bin Lena" --type "Müller" --shot /tmp/zwischen.png` (siehe Kopf von scripts/shot.py). Gibt Seitenfehler aus. Bilder mit dem Read-Tool ansehen. Sparsam: nur wenige gezielte Screenshots.
- Kein `vite build` parallel laufen lassen (teilt sich dist/) – das macht der Lead.
