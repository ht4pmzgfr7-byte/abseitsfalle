# Fußball-Datenbank (Daten-Agent)

STARTDATEN BEREIT

Laufzeit-API: `src/data` (`import { useDb, loadDb, … } from '@/data'`), Vertrag in `src/data/types.ts`.
Datei: `public/data/football.json` – derzeit handkuratierte Startdaten (70 Spieler, 77 Vereine, künstliche IDs Q9100…/Q9200…).
Die vollständige Wikidata-Datenbank folgt; IDs ändern sich dann → **keine IDs fest im Code verwenden**,
Ligen über `db.leagueByKey('bl1' | 'pl' | 'laliga' | …)`, Vereine über `db.searchClubs()` / `db.clubsInLeague()` holen.
