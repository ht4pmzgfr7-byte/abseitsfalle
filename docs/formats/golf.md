# Fußball Golf

Quellen: `OLqTO6aGXL4` („Wir probieren ein NEUES FORMAT – Fussball Golf", 30 min, vs. Dennis) – Transkript komplett; Short `8EtUFj5pCLk` (Ausschnitt derselben Aufnahme) – Thumbnail mit Overlay. Das Format ist laut Video eine Idee eines TikTok-Kanals, von Grabo zum 18-Loch-Duell ausgebaut. Die Playlist hat nur diese zwei Einträge (Video + Short); es gibt also keine spätere Regelversion.

## Kurzbeschreibung
Pro „Loch" gibt es eine Rangliste (z. B. „Rekordspieler SC Freiburg") und eine Zufallszahl als Ziel-Platz (z. B. 22). Jeder nennt einen Spieler, den er auf diesem Platz vermutet. Der Abstand zwischen tatsächlichem Platz und Ziel-Platz sind die Schläge bzw. Strafpunkte, und wie beim Golf gewinnt die **niedrigste** Gesamtsumme.

## Spieler / Seiten
- Im Video 2 Spieler. Lässt sich problemlos auf 3–6 Einzelspieler erweitern, weil jeder für sich punktet.

## Aufbau
- **18 Löcher = 18 Kategorien**, jede eine geordnete Liste (Platz 1 = Spitze).
- Typen von Ranglisten:
  - Rekordspieler (Einsätze) eines Vereins, einer Liga oder eines Turniers
  - Rekordtorschützen einer Liga
  - Rekordnationalspieler einer Nation
  - Stadiongrößen
  - Jahres-Rankings (Ballon d'Or)
- Ziel-Platz per **Zufallsgenerator**. Im Video lag er zwischen 6 und 86; Listen gingen typischerweise bis Platz 150, teils über 200.

## Ablauf eines Lochs
1. Kategorie und Zufallszahl werden aufgedeckt.
2. **Einer legt vor** und nennt zuerst einen Namen. Wer vorlegt, wechselt jedes Loch.
3. Der Zweite kennt den Namen des Ersten und darf ihn **nicht** nochmal nennen („das war mein Call").
4. Auflösung anhand der Liste. Punkte je Spieler = |tatsächlicher Platz − Ziel-Platz|.
   - Steht der Genannte **nicht auf der Liste**, gilt der letzte Listenplatz. Beispiel: Liste bis 150, Ziel 34 → 116 Punkte.
   - **Hole-in-One** (exakter Treffer): Im Video wurde spontan ein Bonus vereinbart, der Gegner bekommt +100 Punkte. Auch −50 für den Treffer selbst wurde diskutiert.
   - Geteilte Plätze (z. B. WM-Einsätze, wo viele Spieler gleich viele Spiele haben) werden im Video als Problem angesprochen, aber nicht geregelt.
5. Kein Zeitlimit.
6. Strategie aus dem Video: Lieber einen bekannteren Namen nehmen, der „zu weit oben" steht, als einen, der womöglich gar nicht auf der Liste ist. Wer nicht auf der Liste steht, kostet sehr viele Punkte.

## Wertung & Sieg
- Summe über 18 Löcher, **niedrigste Summe gewinnt**.
- Gag am Ende: Das letzte Loch wurde als „doppelt oder nichts" gespielt. Der Zurückliegende konnte das Video noch „rausreißen", wenn er auf diesem Loch näher dran war.

## Beispielinhalte (sinngemäß, Ziel-Platz in Klammern)
- Rekordspieler SC Freiburg (22): Lienhart (Platz 11) → 11 Punkte; Flekken (Platz 91) → 69 Punkte
- Bundesliga-Rekordspieler (34): Arnold (Platz 73); Süle stand nicht auf der Liste bis 150 → 116 Punkte
- Weitere Rekordspieler-Listen: Werder Bremen (19), 1. FC Köln (33), VfB Stuttgart (73), Bayer Leverkusen (8), Hamburger SV (einstellig, wohl 7)
- Größte deutsche Stadien (29): Millerntor (Platz 30) → 1 Punkt
- Rekordtorschützen: Bundesliga (85), 2. Bundesliga (12), Premier League (86), La Liga (55), Süper Lig (73)
- Premier-League-Rekordspieler (6), WM-Rekordspieler (22), Rekordnationalspieler Frankreich (7)
- Champions-League-Einsätze (27)
- Ballon-d'Or-Top-30 des Jahres (26): ein exakter Treffer (Hole-in-One); ein Tipp auf Messi lag mit Platz 5 daneben

## Optik (Short-Overlay / Thumbnail)
- Kleines Banner „⛳ Fussball Golf ⛳" in cremefarbener, kursiver Schreibschrift auf dunklem Grund, Golffähnchen-Icons links und rechts.
- **Scorecard-Tabelle**:
  - Kopfzeile creme/gelb mit den Lochnummern 1, 2, 3 … und „Ges."
  - pro Spieler eine Zeile in seiner Farbe (Alex dunkelrot, Denny dunkelgrün), Name in weißer Serifenschrift
- **Loch-Leiste**: graublaue Pille mit dem Text „Loch 1:", dem Ziel-Platz „22." in einer dunklen Zahlenbox und der Kategorie „meiste SC Freiburg Spiele" in weißer Kursiv-Serif.
- **Darunter zwei Spielerkarten nebeneinander**:
  - Namensschild in Spielerfarbe
  - Freisteller-Foto des genannten Spielers im Trikot
  - cremefarbenes Badge mit dem erreichten Platz („11.")
  - kleines Delta-Badge mit den Punkten („+11" blau, „+69" rot)
- Video-Thumbnail: Golfplatz-Grün mit Wappen-Emblem „FUSSBALL GOLF".

## Umsetzung fürs herumgereichte iPhone
- Ablauf pro Loch:
  1. Reveal-Animation: Kategorie-Karte und eine „Zufallszahl-Walze", die ausrollt
  2. Wer vorlegt, gibt seinen Tipp per Autocomplete über **alle** Spieler ein, nicht nur die Listenspieler, sonst wäre die Liste verraten
  3. Handy zum Nächsten, der den Tipp des Vorlegers sieht (wie im Video). Bereits genannte Namen sind gesperrt
  4. Auflösung: Karten drehen sich, Platz und Punkte erscheinen
  5. Die **Liste rund um den Ziel-Platz wird angezeigt**, ±5 Plätze plus die Positionen der Tipps. Zuschauer haben sich das in den Kommentaren gewünscht
- Optional für 3+ Spieler: **„Verdeckt"-Modus**. Jeder tippt geheim (Übergabe-Screen „Nicht hinschauen"), danach Auflösung für alle. Doppelte Namen sind dann erlaubt.
- Scorecard-Screen nach jedem Loch, wie das Overlay.
- Optionen: 9 oder 18 Löcher.
- Daten:
  - Ranglisten lassen sich aus unserer Datenbank berechnen:
    - Länderspiele je Nation → Rekordnationalspieler
    - Einsätze/Tore pro Station → Vereins-Rekordspieler und -torschützen, wo die Daten vollständig genug sind
    - Wikidata-Stadionkapazität → Stadiongrößen
  - Liga-weite Listen (Bundesliga-Einsätze und -Tore) nur, wenn die Daten zuverlässig sind. Sonst kuratierte statische Listen.
  - Listenlänge N festlegen, z. B. Top 100/150. Ziel-Platz zufällig aus 1..N, etwas gewichtet zur oberen Hälfte.

## Unklarheiten & Vorschläge
- Die Strafe für „nicht auf der Liste" ist im Video der Abstand zum Listenende. Vorschlag: genau so (N − Ziel), optional gedeckelt (z. B. max. 100, Zuschauervorschlag).
- **Hole-in-One-Bonus** war improvisiert (Gegner +100). Vorschlag als Einstellung: „Hole-in-One: −25 Punkte für sich" (Standard) oder „+100 für die Gegner".
- **Geteilte Plätze**: Vorschlag „Competition Ranking" (1, 2, 2, 4) und Abstand zum nächstgelegenen Platz des gemeinsamen Blocks.
- Alternative Wertung aus den Kommentaren: **Matchplay**. Wer pro Loch näher dran ist, bekommt 1 Punkt, damit ein einziger Ausreißer nicht das ganze Spiel entscheidet. Als Modus anbieten.
- Gleichstand nach 18 Löchern ist nicht geregelt. Vorschlag: Stechen über ein Extra-Loch.
