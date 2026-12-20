# Fußball ABC

Quellen: „Die Zeit RENNT beim FUSSBALL ABC" (4FDlsTrDM8M, Okt. 2026), „Der Druck BRICHT uns – FUSSBALL ABC" (-vOzIJAeP6Q, Nov. 2026), Playlist „Fussball ABC" (3 Folgen, Pilot: L5SigdLU2Ww). Ausgewertet über Transkripte + Thumbnails (Videoplayer im Cloud-Browser gesperrt).

## Kurzbeschreibung
Fußball-Version von „Pasapalabra"/„Rosco": Ein Spieler beantwortet unter Zeitdruck 26 Ein-Satz-Fragen, deren Antwort mit dem jeweiligen Buchstaben A–Z beginnt. Wer nach zwei Durchgängen die meisten richtigen Antworten hat, gewinnt.

## Spieler / Seiten
- Im Video 1 gegen 1. Der Gegner ist „Quizmaster": liest die Fragen vor, sieht die Lösung, stoppt die Zeit und wertet.
- Jeder Spieler spielt **2 Runden** (je ein komplettes Alphabet mit anderen Fragen). Runden wechseln sich ab (A antwortet, dann B, dann A, dann B).
- App: 2–8 Spieler, Reihenfolge rotiert; Quizmaster ist immer der nächste Spieler in der Liste.

## Aufbau
- 26 Fragen pro Alphabet, eine pro Buchstabe. Antwort **beginnt** mit dem Buchstaben.
- Bei schwierigen Buchstaben (v. a. Q, X, Y, Z) lautet die Regel „**enthält** den Buchstaben" – wird in der Frage angesagt.
- Seit Folge 2 wird in der Frage präzisiert, ob **Vorname, Nachname** oder ganzer Begriff gemeint ist (Community-Feedback, weil sonst Streit).
- Zeitbudget pro Runde: **4:20 min** (= 10 s pro Buchstabe).
- Max. 26 Punkte pro Runde, 52 pro Spieler.

## Ablauf einer Runde
1. Countdown „3-2-1-go", Uhr läuft.
2. Quizmaster liest „Buchstabe + Frage". Spieler antwortet mündlich.
   - **Richtig** → 1 Punkt, Buchstabe erledigt, sofort nächster Buchstabe.
   - **Falsch** → 0 Punkte, Buchstabe ist **endgültig zu** (kein zweiter Versuch).
   - **Skip** („Pasapalabra") → Buchstabe bleibt offen, weiter zum nächsten.
3. Nach Z ist ein **Umlauf** vorbei: Uhr wird **pausiert** (kurze Verschnaufpause), dann neuer Umlauf nur über die offenen (geskippten) Buchstaben. Beliebig viele Umläufe, solange Zeit übrig ist.
4. Runde endet, wenn die Zeit abgelaufen ist **oder** kein Buchstabe mehr offen ist (kommt vor).
5. Läuft die Zeit während einer Frage ab, durfte die gerade gestellte Frage im Video noch beantwortet werden (Kulanz).
6. Danach liest der Quizmaster die Lösungen der falschen/offenen Fragen vor (Auflösung).
- Kein Joker. Taktik-Hinweis aus dem Video: am Ende lieber raten als skippen, weil man oft nicht mehr dorthin kommt.

## Wertung / Sieg
- 1 Punkt pro richtiger Antwort, Summe beider Runden. Höchste Summe gewinnt. Gute Werte laut Video: 17–20 pro Runde.
- Gleichstand ist im Video nicht geregelt.

## Beispielinhalte (sinngemäß)
- A: österreichischer Rekordnationalspieler → Arnautović · A: Land des Klubs Qarabağ → Aserbaidschan
- B: von Manfred Kaltz geprägte Flanke → Bananenflanke · C: Klub des Keepers Bossio? → Colo-Colo
- D: Ausrüster der Roma Ende der 90er → Diadora · E: BVB-Maskottchen → Emma
- F: Tier im Wappen von Valencia → Fledermaus · H: Rekordmeister Finnland → HJK Helsinki
- I: Spielfortsetzung ohne direkten Torschuss → Indirekter Freistoß · K: japanischer Rekordmeister → Kashima Antlers
- M: Nachname Premier-League-Rekordspieler → Milner · N: ehem. Fiorentina-Sponsor → Nintendo
- Q (enthält): Gegner beim berühmten Agüero-Tor → QPR · X (enthält): französischer Ligue-1-Klub von 1905 → AJ Auxerre
- Y: alter Chelsea-Brustsponsor → Yokohama Tyres · Z: Ex-Klub von Hulk → Zenit St. Petersburg
- Themenmix: Spieler, Trainer, Vereine, Sponsoren/Ausrüster, Regeln, Stadien, Spitznamen, Memes, Ligen.

## Optik im Video
- Thumbnail/Overlay: dunkelroter Stadion-Hintergrund, **Ring aus 26 glänzenden Kugeln** (A oben, im Uhrzeigersinn).
- Kugelzustände: grau-transparent = offen, orange/gold = richtig, rot = falsch (aus Thumbnail abgeleitet).
- Großer weißer, kursiver Schriftzug „FUSSBALL ABC"; Score-Overlay oben im Bild (z. B. „19:0").

## Umsetzung für ein herumgereichtes iPhone
- **Handy hält der Quizmaster** (nächster Spieler). Screen: Buchstabenring oben, groß Buchstabe + Frage, darunter klein die Lösung (+ akzeptierte Alternativen), Restzeit groß, Punkte.
- Drei große Buttons: ✓ Richtig (grün) · ✗ Falsch (rot) · ⏭ Skip (grau). Haptik + Kugel-Animation (Färben, kurzer Pop).
- Ende Umlauf → Pause-Screen „Umlauf 2 – offen: B, O, V…" mit Button „Weiter (3-2-1)".
- Rundenende → Auflösung der offenen/falschen Fragen, dann Übergabe-Screen „Gib das Handy an [Name], [Name] ist dran".
- Prüfung: Quizmaster entscheidet (= Schiri). Bei knappen Fällen „Schiri-Dialog" (Gruppe stimmt ab). Fragen kommen aus einer **kuratierten Fragenbank** (JSON: buchstabe, modus beginnt/enthält, frage, antwort, alternativen[], namensteil). Optional automatisch generierte Füllfragen aus der Wikidata-DB (z. B. „Nachname mit K, spielte für X und Y, Nation Z").
- Keine Frage in einer Session doppelt; pro Spieler/Runde eigenes Set.

## Unklarheiten + Vorschlag
- Gleichstand → Vorschlag: Stechen mit 5 Zusatzbuchstaben, sonst Unentschieden.
- Kulanz bei Zeitablauf → Vorschlag: laufende Frage darf noch beantwortet werden (Einstellung, Standard an).
- Tippfehler/Aussprache („Kawashima" vs. „Kashima") → Quizmaster entscheidet; Fragenbank pflegt Alternativen.
- Einstellbar: Zeit (Standard 4:20), Anzahl Runden (Standard 2), Schwierigkeit der Fragenbank.
