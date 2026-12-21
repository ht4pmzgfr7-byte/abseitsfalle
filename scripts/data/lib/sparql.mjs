// Minimaler Wikidata-SPARQL-Client: Drosselung, Retries (429/5xx/Timeout), optionaler Datei-Cache.
// Keine npm-Abhängigkeiten (Node ≥ 20: fetch, AbortSignal.timeout).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const ENDPOINT = 'https://query.wikidata.org/sparql';
export const USER_AGENT = 'Abseitsfalle/1.0 (https://github.com/ht4pmzgfr7-byte/abseitsfalle)';

const PREFIXES = `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX p: <http://www.wikidata.org/prop/>
PREFIX ps: <http://www.wikidata.org/prop/statement/>
PREFIX pq: <http://www.wikidata.org/prop/qualifier/>
PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX schema: <http://schema.org/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX hint: <http://www.bigdata.com/queryHints#>
PREFIX bd: <http://www.bigdata.com/rdf#>
`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Sparql {
  /**
   * @param {{cacheDir?: string|null, minIntervalMs?: number, timeoutMs?: number, retries?: number, log?: (s:string)=>void}} opts
   */
  constructor(opts = {}) {
    this.cacheDir = opts.cacheDir ?? null;
    this.minIntervalMs = opts.minIntervalMs ?? 400;
    this.timeoutMs = opts.timeoutMs ?? 90_000;
    this.retries = opts.retries ?? 6;
    this.log = opts.log ?? ((s) => console.error(s));
    this.last = 0;
    this.stats = { requests: 0, cached: 0, retries: 0, ms: 0 };
    if (this.cacheDir) mkdirSync(this.cacheDir, { recursive: true });
  }

  /** Führt eine SELECT-Abfrage aus und liefert die Zeilen als Objekte {var: string}. */
  async select(query, label = 'query', { retries = this.retries } = {}) {
    const full = PREFIXES + query;
    const key = createHash('sha1').update(full).digest('hex');
    const cacheFile = this.cacheDir ? join(this.cacheDir, key + '.json') : null;
    if (cacheFile && existsSync(cacheFile)) {
      this.stats.cached++;
      return JSON.parse(readFileSync(cacheFile, 'utf8'));
    }
    let attempt = 0;
    for (;;) {
      const wait = this.last + this.minIntervalMs - Date.now();
      if (wait > 0) await sleep(wait);
      this.last = Date.now();
      const t0 = Date.now();
      let res;
      let err;
      try {
        res = await fetch(ENDPOINT, {
          method: 'POST',
          headers: {
            'User-Agent': USER_AGENT,
            Accept: 'application/sparql-results+json',
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: new URLSearchParams({ query: full }),
          signal: AbortSignal.timeout(this.timeoutMs)
        });
      } catch (e) {
        err = e;
      }
      this.stats.requests++;
      if (res && res.ok) {
        let json;
        try {
          json = await res.json();
        } catch (e) {
          err = e;
        }
        if (json) {
          this.stats.ms += Date.now() - t0;
          const rows = json.results.bindings.map((b) => {
            const o = {};
            for (const [k, v] of Object.entries(b)) o[k] = v.value;
            return o;
          });
          if (cacheFile) writeFileSync(cacheFile, JSON.stringify(rows));
          return rows;
        }
      }
      attempt++;
      const status = res ? res.status : 0;
      const retryable = !!err || !res || status === 429 || status >= 500 || status === 408;
      let detail = err ? String(err.message ?? err) : `HTTP ${status}`;
      if (res && !res.ok) {
        const text = await res.text().catch(() => '');
        detail += ' ' + text.slice(0, 200).replace(/\s+/g, ' ');
      }
      if (!retryable || attempt > retries) {
        throw new Error(`SPARQL ${label} fehlgeschlagen nach ${attempt} Versuch(en): ${detail}`);
      }
      this.stats.retries++;
      let backoff = Math.min(120_000, 2000 * 2 ** (attempt - 1));
      const ra = res?.headers?.get('retry-after');
      if (ra && !Number.isNaN(Number(ra))) backoff = Math.max(backoff, Number(ra) * 1000);
      this.log(`  ↻ ${label}: ${detail.slice(0, 120)} – neuer Versuch in ${Math.round(backoff / 1000)} s`);
      await sleep(backoff);
    }
  }
}

/** 'http://www.wikidata.org/entity/Q123' → 'Q123' */
export const qid = (uri) => (uri ? uri.slice(uri.lastIndexOf('/') + 1) : uri);

/** VALUES-Liste aus QIDs */
export const values = (ids) => ids.map((id) => 'wd:' + id).join(' ');

export function chunk(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}
