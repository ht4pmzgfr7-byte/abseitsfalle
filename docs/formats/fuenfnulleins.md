# Fußball 501 („Fussball Dart")

Quellen: Playlist „Fußball 501" (11 Folgen), v. a. „WAS für eine Kategorie" (elYn-VYEQvU, Okt. 2026), „NEUE REGELN in unserem Lieblingsformat" (ZviBuPpQ6kU, 20.12.2026), „NEUE Regeln ballern rein!" (OgDdD-X4NNk, Dez. 2025). Ausgewertet über Transkripte + Thumbnails.

## Kurzbeschreibung
Darts-501 mit Fußballwissen: Jeder Spieler startet bei 501 und zieht pro Zug die Zahl ab, die zu einem genannten Spieler/Verein in der gezogenen Kategorie gehört (z. B. Bundesliga-Siege eines Vereins). Wer zuerst bei 0 (bis −9) landet, gewinnt das Leg; mehrere Kategorien = mehrere Legs.

## Spieler / Seiten
- Im Video 1 gegen 1. App: 2–4 Spieler oder 2 Teams; alle Zahlen sind öffentlich, Handy kann in der Mitte liegen.

## Aufbau
- **Kategorien-Pot** (Zuschauer-Einsendungen), pro Leg wird eine gezogen; Ziehen wechselt ab.
- Kategorie definiert: Objekttyp (Spieler/Verein/Torwart), Kennzahl, Abgrenzung (z. B. „nur Bundesliga", „Teams, nicht Spieler"), Teiler (z. B. Mitglieder ÷ 1000) und **Startwert**: normalerweise 501, bei Kategorien mit kleinen Zahlen auch 201 oder 101.
- Zahlenquelle im Video: transfermarkt.de / Wikipedia (live nachgeschaut).
- Matchlänge aktuell: **5 Kategorien/Legs**.

## Ablauf eines Zuges
1. **Ausbullen**: Schätzfrage vor Leg 1 (z. B. Tore eines Stars für sein Land); näher dran = beginnt. Danach beginnt **abwechselnd** der andere Spieler das nächste Leg.
2. Aktiver Spieler nennt **ein** Objekt der Kategorie. Wert wird nachgeschaut und vom eigenen Konto abgezogen. Dann ist der Gegner dran (kein Zeitlimit im Video).
3. **Max. 180 pro Zug.** Wert > 180 → zählt **0**, Konto bleibt (Zug verbrannt). Jede Zahl 1–180 ist erlaubt (auch „unwerfbare" wie 179 – bewusst entschieden).
4. Objekt passt nicht (z. B. Verein war nie in der Bundesliga) → 0.
5. Jedes Objekt darf pro Leg **nur einmal** genannt werden – auch vom Gegner nicht mehr („wegnehmen" ist Taktik).
6. **Finish**: Konto landet bei **0 bis −9** → Leg gewonnen. Exakt 0 nicht nötig.
7. Taktik: großer Wurf nahe 180 riskiert „drüber" = Nullrunde; kleine sichere Schritte sind langsam.

## Wertung (drei Varianten aus der Videohistorie)
- **A (Ur-Version 2025):** Leg-Sieger bekommt 1 Punkt, gespielt bis 3 Legs.
- **B (Dez. 2025 – Nov. 2026):** 5 Kategorien; Leg-Sieger bekommt **10 − Überschuss** (0 → 10, −1 → 9 … −9 → 1). Verlierer 0.
- **C (neu, 20.12.2026):** 5 Kategorien; Leg-Sieger bekommt **so viele Punkte, wie der Gegner noch Rest hat** (Überschuss egal). Wer bei 501 stehen bleibt, schenkt dem Finisher 501.
- Sieger = meiste Punkte nach 5 Kategorien. Bei knappen Spielen im Video auch Sonderdeal „letzte Kategorie entscheidet alles".

## Beispielinhalte (Kategorien)
Siege in der Bundesliga (Vereine, ewige Tabelle) · Vereinsmitglieder ÷ 1000 · Spiele für Werder Bremen · Bundesligaspiele von Torhütern · Siege in der Champions League (Vereine) · Spiele ohne Gegentor in der Bundesliga (Torhüter) · Europa-League-Spiele (Vereine) · Spiele für Heidenheim · Spiele für den HSV · Spiele außerhalb Europas (Spieler). Beispielzüge: St. Pauli 72 BL-Siege, Hansa Rostock 124, Bochum 391 (→ 0, zu viel), Manchester United 150 (Tsd. Mitglieder).

## Optik im Video
- **Kreidetafel** mit Holzrahmen, Kreideschrift „Fussball 5🎯1" (die 0 ist eine Dartscheibe), Kategorie in farbiger Kreide darunter.
- Zwei Spalten mit Spielernamen, getrennt durch Kreidestrich; Punktestände untereinander, alte Werte **durchgestrichen** (501 → 361 → 308 …).
- Neben jedem Schritt ein farbiger Kreidepfeil mit dem genannten Namen (z. B. „Schalke", „Bremen").

## Umsetzung für ein iPhone
- Screen = Tafel: beide Spalten, aktiver Spieler hervorgehoben, Rest groß, darunter verbrauchte Objekte.
- Eingabe: Suchfeld mit Autocomplete (Spieler/Vereine aus der Wikidata-DB bzw. aus der Werteliste der Kategorie). Nach Bestätigung: Dart-Animation, Zahl dreht hoch, Kreide streicht alten Wert durch; > 180 → „DRÜBER! 0" (rot); Finish → Konfetti + Leg-Punkte.
- Weitergabe: Hinweis „[Name] ist dran" reicht (keine geheimen Infos).
- **Wertprüfung:** (1) Kategorien aus DB-Feldern automatisch: Einsätze/Tore pro Verein, Länderspiele, ggf. Einsätze in Ligen; (2) kuratierte Kategorie-Pakete mit hinterlegten Werten (JSON Objekt→Wert, mit Datenstand); (3) sonst **Schiri-Modus**: App zeigt „Wert nachschlagen" (Link zu transfermarkt/Wikipedia), Gruppe tippt Zahl ein und bestätigt.
- **Zahl aus der Datenbank (umgesetzt):** Die Zahleneingabe belegt den Wert vor (`dbvalue.ts`, Feld `db` je Kategorie in `content.ts`); die Gruppe bestätigt oder korrigiert. Die erste Ziffer ersetzt den Datenbankwert, „Zurück auf N“ stellt ihn wieder her, ohne Datenbankwert steht dort „Keine Datenbankzahl – bitte nachschlagen.“ Quellen: Länderspiele/-tore, Jahrgang, Vereine × 10, Ligaspiele/-tore je Verein, **Bundesliga-Tore**, **Bundesligaspiele von Torhütern**, Premier-League-Tore, Spiele außerhalb Europas. Ohne Datenquelle bleiben Vorlagen, Karten, Zu-null-Spiele, CL/WM/EM, Trainer und alle Vereinskategorien.
- **Genauigkeit:** Die Stationsdaten (Wikidata/Wikipedia-Infobox) zählen meist nur Ligaspiele – deshalb sagen die Kategorien „Ligaspiele“, nicht „Pflichtspiele“. Bei älteren Spielern stehen teils alle Wettbewerbe drin (Gerd Müller: Bayern 453/398 statt 427/365 in der Bundesliga); die Eingabe warnt dann („bei älteren Karrieren … prüfen“). Liga-Summen (`leagueApps`/`leagueGoals`) sind eine **Näherung**: gezählt werden alle Stationen bei Vereinen, die *heute* in der Liga spielen (war der Verein damals in der 2. Liga oder ist er abgestiegen, stimmt die Zahl nicht; die Eingabe nennt dann die nicht mitgezählten deutschen/englischen Vereine). Fehlen bei einer relevanten Station Einsätze/Tore, gibt es keinen Vorschlag.
- Test-Abkürzung: `?dev=fuenfnulleins&n=2&cat=bl-tore&s.bull=zufall` startet mit dieser Kategorie.
- Kategorien-Pot: Liste, die die Gruppe ergänzen kann; Ziehen per Animation (Lostopf/Glas).

## Unklarheiten + Vorschlag
- **Überschuss > 9** (unter −9) nie explizit gezeigt → Vorschlag: wie Darts „überworfen" = Zug zählt 0, Konto bleibt.
- Standard-Wertung → Vorschlag: Variante C als Standard, B und A per Einstellung.
- Startwert je Kategorie → in Kategoriedaten (501/201/101).
- Uneindeutige Kategorien („Spiele" = alle Pflichtspiele oder nur Liga?) → Kategorie-Text muss das festlegen; im Zweifel Schiri.
- Datenaktualität: Werte ändern sich laufend → Datenstand anzeigen, Schiri kann überschreiben.
- Zeitlimit pro Zug fehlt im Video → optional (Standard aus, z. B. 60 s).
