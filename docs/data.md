# Fußball-Datenbank

**Stand: 2026-12-21 – VOLLE DATENBANK** aus Wikidata: 27.022 Spieler, 9.151 Vereine (20 Ligen), 171.259 Stationen, 12.818 Spieler mit Länderspielen, 5,7 MB (≈ 2,1 MB gzip). Wird wöchentlich durch `data.yml` aktualisiert.

Besitzer: Daten-Agent. Quelle: [Wikidata](https://www.wikidata.org) (CC0, frei nutzbar ohne Namensnennungspflicht).
Spiele greifen nur über `@/data` zu – nie direkt auf die JSON-Datei.

## Benutzung in Spielen

```ts
import { useDb, loadDb, dbStatus, dbError, normalize, transfermarktUrl } from '@/data';

const db = useDb();                 // null, solange geladen wird (dbStatus: 'loading' | 'ready' | 'error')
db.searchPlayers('kimmich');        // Autovervollständigung: akzent-/tippfehlertolerant, beste Treffer zuerst
db.searchPlayers('mül', { limit: 5, minFame: 40, where: (p) => p.born! > 1990 });
db.searchClubs('bvb');              // Vereine (auch Kurznamen/Aliase)
const bl = db.leagueByKey('bl1')!;  // Ligen über stabile Schlüssel, siehe unten
db.matches(player, { type: 'club', club: bayern.id });
db.playersWhere({ type: 'club', club: bayern.id }, { type: 'nation', nation: 'fr' }); // nach fame absteigend
db.label(c) / db.shortLabel(c)      // 'FC Bayern München' / 'Bayern', 'Frankreich', 'Jg. '90–'99' …
db.nationName('gb-eng')             // 'England'
db.clubsOf(player)                  // Vereine chronologisch (ohne Doppelte)
db.clubsInLeague(bl.id), db.playersOfClub(id), db.playersOfNation('de'), db.teammatesOf(p), db.wereTeammates(a, b)
```

**Keine IDs fest im Code verwenden.** IDs sind Wikidata-QIDs (`'Q15789'`), Ligen immer über `leagueByKey`,
Vereine über `searchClubs()` / `clubsInLeague()` / `fame` auswählen.

Regeln der Prüfungen (`matches`):
- `club`: irgendeine Profi-Station beim Verein (Leihen zählen, Jugend-/Reserveteams nicht).
- `nation`: irgendeine der Nationen des Spielers (Nationalmannschaft zuerst, dann Sport-Nationalität, dann Staatsbürgerschaften).
- `league`: Station bei einem Verein, der **aktuell** in der Liga spielt.
- `teammate`: gleicher Verein mit überlappenden Jahren (reiner Wechsel im selben Jahr zählt nicht).
- `born`, `clubCount` (verschiedene Vereine), `caps` (Länderspiele, unbekannt = 0).

Ligaschlüssel: `bl1` `bl2` `bl3` `pl` `elc` (Championship) `laliga` `seriea` `ligue1` `ere` `por` `tur` `bel` `aut` `sui`
`sco` `pol` `mls` `sau` `den` `gre`.

`fame` (0–100): Bekanntheit aus der Zahl der Wikipedia-Sprachversionen (log-skaliert, 100 ≈ Weltstar), ±Bonus für
einen deutschen Wikipedia-Artikel. Gut für Schwierigkeitsgrade (z. B. Raster nur mit Lösungen ≥ 50).

## Dateiformat `public/data/football.json`

Kompakte Arrays (Typen: `src/data/format.ts`), eine Zeile pro Datensatz; die Laufzeit expandiert in `PlayerRec`/`ClubRec`.

```
{ "format": 1, "version": "YYYY-MM-DD", "generated": ISO, "source": …, "counts": {…},
  "leagues": [[qid, name, kurz, land, stufe, schlüssel], …],
  "clubs":   [[qid, name, kurz, land, ligaIndex|-1, farbe1, farbe2, fame, aliase?], …],
  "players": [[qid, name, aliase|0, geburtsjahr|0, [nationen], "TAMS", fame, [[vereinsIndex, von|0, bis|0, einsätze?, tore?, leihe?], …], länderspiele?, länderspieltore?], …] }
```
- QIDs als Zahl ohne `Q`; Länder ISO-3166 alpha-2 klein, England/Schottland/Wales/Nordirland `gb-eng|gb-sct|gb-wls|gb-nir` (passend zu flag-icons).
- Positionen: `T` Torwart, `A` Abwehr, `M` Mittelfeld, `S` Sturm (Flügelspieler = Sturm, wie bei Transfermarkt).
- Stationen chronologisch; `-1` = unbekannt (nur als Platzhalter vor späteren Feldern), `bis` 0 = offen/unbekannt.
- Farben 6-stelliges Hex ohne `#`.

## Pipeline

| Datei | Zweck |
|---|---|
| `scripts/data/build.mjs` | baut die Datei aus Wikidata (Node 22, keine npm-Abhängigkeiten) |
| `scripts/data/check.mjs` | Plausibilitätsprüfung (Mindestmengen, Struktur, Stichproben Müller/Messi/Lewandowski/Neuer …); Exit ≠ 0 bei Fehlern |
| `scripts/data/curated.mjs` | Ligen (QIDs), Kurznamen + Farben von ~240 bekannten Vereinen, Länder-Sonderfälle |
| `scripts/data/seed.mjs` | kleiner handkuratierter Notfall-Datensatz (künstliche IDs) |
| `scripts/data/lib/*` | SPARQL-/API-Client (Drosselung, Retries, Cache), Format-Encoder, Vereins-Hilfen |
| `.github/workflows/data.yml` | wöchentlich Mo 03:17 UTC + manuell: bauen → prüfen → nur bei Änderung committen → `deploy.yml` anstoßen |

Ablauf von `build.mjs`:
1. Vereine im Umfeld der 20 Ligen: `P118` (Liga) + Teilnehmer aller Saisons (`P3450`/`P1923`).
   Aktuelle Liga = Teilnehmer der aktuellen Saison, sonst bevorzugte `P118`-Aussage ohne Enddatum.
2. Kandidaten: alle Spieler mit Station (`P54`) bei diesen Vereinen; Auswahl nach Sitelinks (Standard: Top 26.000, `--max`)
   plus aktuelle Kader (offene Stationen seit ≤ 6 Jahren bei aktuellen Ligavereinen, ≥ 2 Sitelinks).
3. Details: Labels/Aliase/deutscher Artikel über die Wikidata-API; Geburtsjahr, Nationen (`P1532`, `P27`, Geburtsort
   für Briten), Positionen (`P413`), Stationen mit Jahren, Einsätzen (`P1350`), Toren (`P1351`), Leihen (`P1642`) per SPARQL.
4. Teams der Karrieren klassifizieren: Verein / Reserve-Jugend (`P831`, Typ, Name) / Frauen / Nationalteam (→ Länderspiele).
5. Vereine: deutsches Label, Kurzname (kuratiert → `P1813` → automatisch gekürzt), Farben (kuratiert → `P6364`/`P465` → aus der ID), Land.

Manuell starten:
```bash
node scripts/data/build.mjs --out .tmp/football.json   # Cache in .tmp/wikidata-cache, Optionen: --max, --min-sitelinks, --no-cache
node scripts/data/check.mjs .tmp/football.json && cp .tmp/football.json public/data/football.json
```
Auf GitHub: Actions → „Fußball-Datenbank aktualisieren“ → *Run workflow*. Läuft ca. 4,5 Std. mit `--no-cache` (Testlauf: 4 Std. 32 Min.; Wikidata drosselt), Job-Limit `timeout-minutes: 350` (GitHub-Maximum 360).

## Aktualisierung
- **Wöchentlich, Montag 03:17 UTC** (`data.yml`, Cron `17 3 * * 1`) und manuell über Actions → *Run workflow*. Ablauf: bauen (`--no-cache`) → `check.mjs` → nur wenn sich der Inhalt (ohne Zeile 1 mit `version`/`generated`) ändert, wird `public/data/football.json` committet und `deploy.yml` angestoßen (nur auf `main`).
- **Fehler lassen die alten Daten stehen:** Schlägt Bau oder Prüfung fehl (oder läuft der Job in das Zeitlimit), endet der Job vor dem Commit. Vor dem Commit wird der Branch aktualisiert, weil er während der Stunden dauernden Bauzeit weitergekommen sein kann; der Push wird bis zu dreimal wiederholt.
- **Wie die App neue Daten bekommt:** Die Datei liegt im Service-Worker-Cache `abseitsfalle-data` (`StaleWhileRevalidate`, `vite.config.ts`). Beim ersten Start nach dem Deployment liefert der Cache noch den alten Stand und lädt im Hintergrund den neuen; **ab dem übernächsten App-Start** sind die neuen Daten da (der Datenstand steht z. B. im 501-Hinweis „Aus der Datenbank (Stand …)“).
- **Grenzen der Aktualität:** Die Statistiken aktiver Spieler (Einsätze, Tore, Länderspiele) stammen aus Wikidata und sind nur so aktuell, wie die Wikipedia-Infoboxen gepflegt werden – frisch geschossene Tore stehen oft erst mit Verzögerung drin. Neue Spieler erscheinen erst, wenn Wikidata sie führt.
- GitHub schaltet Cron-Workflows nach 60 Tagen ohne Repository-Aktivität ab; die wöchentlichen Daten-Commits halten das Repository aktiv, bei einer Pause ggf. in Actions wieder aktivieren.

## Bekannte Lücken
- Griechische Super League: Wikidata kennt für die aktuelle Saison nur wenige Teilnehmer (Olympiakos, PAOK, AEK ohne Liga-Zuordnung) – die Liga ist dünn besetzt.
- Prominente Nicht-Fußballer mit P54-Jugendstationen (Erdoğan, Statham, Iglesias …) stehen in `EXCLUDE_PLAYERS` (`curated.mjs`); weitere dort ergänzen.
- Reserve-/Jugendmannschaften zählen nicht als Station. Als „Reserve“ gilt `P831` nur, wenn der Mutterverein selbst vorkommt (sonst würde z. B. FC Barcelona mit seinem Multisport-Dachverein ausgeschlossen).
- Einsätze/Tore pro Station nur, wo Wikidata sie hat (meist Ligaspiele; nicht bei allen Spielern).
- Länderspiele nur, wenn an der Nationalteam-Station hinterlegt; Nationen-Prüfung akzeptiert jede Nationalität des Spielers.
- „Aktuelle Liga“ ist so aktuell wie Wikidata (Saison-Teilnehmer bzw. `P118`); Auf-/Absteiger können kurz hinterherhinken.
- Sehr unbekannte Spieler (< ~8 Sprachversionen, nicht im aktuellen Kader) fehlen bewusst.
