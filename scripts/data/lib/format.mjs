// Kodierung der Fußball-Datenbank ins kompakte Dateiformat (siehe src/data/format.ts, docs/data.md).
// Wird von build.mjs (Wikidata-Pipeline) und seed.mjs (handkuratierte Startdaten) benutzt.

export const FORMAT_VERSION = 1;

const POS_LETTER = { TW: 'T', AB: 'A', MF: 'M', ST: 'S' };
const POS_ORDER = ['TW', 'AB', 'MF', 'ST'];

const qnum = (id) => {
  const n = Number(String(id).replace(/^Q/, ''));
  if (!Number.isInteger(n) || n <= 0) throw new Error(`Ungültige QID: ${id}`);
  return n;
};
const hex = (c) => String(c).replace(/^#/, '').toLowerCase();

/**
 * @param {{version:string, generated?:string, source?:string,
 *   leagues:{id:string,name:string,short:string,country:string,tier:number,key:string}[],
 *   clubs:{id:string,name:string,short:string,aliases?:string[],country:string,league?:string,colors:[string,string],fame:number}[],
 *   players:{id:string,name:string,aliases?:string[],born?:number,nations:string[],positions:string[],
 *     stints:{club:string,from?:number,to?:number,apps?:number,goals?:number,loan?:boolean}[],caps?:number,intlGoals?:number,fame:number}[]}} db
 */
export function encodeDb(db) {
  const leagueIdx = new Map(db.leagues.map((l, i) => [l.id, i]));
  const clubIdx = new Map(db.clubs.map((c, i) => [c.id, i]));
  if (clubIdx.size !== db.clubs.length) throw new Error('Doppelte Club-IDs');
  const leagues = db.leagues.map((l) => [qnum(l.id), l.name, l.short, l.country, l.tier, l.key]);
  const clubs = db.clubs.map((c) => {
    const row = [
      qnum(c.id),
      c.name,
      c.short,
      c.country || 'xx',
      c.league && leagueIdx.has(c.league) ? leagueIdx.get(c.league) : -1,
      hex(c.colors[0]),
      hex(c.colors[1]),
      Math.round(c.fame)
    ];
    if (c.aliases && c.aliases.length) row.push(c.aliases);
    return row;
  });
  const seenPlayers = new Set();
  const players = db.players.map((p) => {
    if (seenPlayers.has(p.id)) throw new Error(`Doppelte Spieler-ID ${p.id}`);
    seenPlayers.add(p.id);
    const stints = p.stints.map((s) => {
      const ci = clubIdx.get(s.club);
      if (ci === undefined) throw new Error(`Spieler ${p.id}: unbekannter Verein ${s.club}`);
      const row = [ci, s.from || 0, s.to || 0];
      const apps = s.apps ?? -1;
      const goals = s.goals ?? -1;
      if (s.loan) row.push(apps, goals, 1);
      else if (goals >= 0) row.push(apps, goals);
      else if (apps >= 0) row.push(apps);
      return row;
    });
    const pos = POS_ORDER.filter((x) => p.positions.includes(x))
      .map((x) => POS_LETTER[x])
      .join('');
    const row = [
      qnum(p.id),
      p.name,
      p.aliases && p.aliases.length ? p.aliases : 0,
      p.born || 0,
      p.nations,
      pos,
      Math.round(p.fame),
      stints
    ];
    if (p.intlGoals !== undefined && p.intlGoals !== null) row.push(p.caps ?? -1, p.intlGoals);
    else if (p.caps !== undefined && p.caps !== null) row.push(p.caps);
    return row;
  });
  return {
    format: FORMAT_VERSION,
    version: db.version,
    generated: db.generated ?? new Date().toISOString(),
    source: db.source ?? 'Wikidata (CC0)',
    counts: { players: players.length, clubs: clubs.length, leagues: leagues.length },
    leagues,
    clubs,
    players
  };
}

/** Kompaktes JSON: eine Zeile pro Datensatz (gut diffbar, klein). */
export function stringifyDb(encoded) {
  const { leagues, clubs, players, ...meta } = encoded;
  const head = JSON.stringify(meta).slice(0, -1);
  const block = (name, rows) => `"${name}":[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]`;
  return `${head},\n${block('leagues', leagues)},\n${block('clubs', clubs)},\n${block('players', players)}}\n`;
}
