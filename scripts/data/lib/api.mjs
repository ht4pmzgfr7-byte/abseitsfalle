// Wikidata-API (wbgetentities) für Labels, Aliase und Sitelinks – deutlich schneller als SPARQL dafür.
// Drosselung, maxlag, Retries bei 429/5xx; optionaler Datei-Cache.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { USER_AGENT } from './sparql.mjs';

const API = 'https://www.wikidata.org/w/api.php';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class WikidataApi {
  constructor({ cacheDir = null, minIntervalMs = 250, retries = 8, log = (s) => console.error(s) } = {}) {
    this.cacheDir = cacheDir;
    this.minIntervalMs = minIntervalMs;
    this.retries = retries;
    this.log = log;
    this.last = 0;
    this.stats = { requests: 0, cached: 0, retries: 0 };
    if (cacheDir) mkdirSync(cacheDir, { recursive: true });
  }

  /**
   * Holt bis zu 50 Entitäten. Liefert Map id → { labels: {de,en,mul}, aliases: string[], sitelinks: string[] }.
   */
  async entities(ids, { languages = ['de', 'en', 'mul'], sitefilter = null } = {}) {
    const params = new URLSearchParams({
      action: 'wbgetentities',
      format: 'json',
      ids: ids.join('|'),
      props: sitefilter ? 'labels|aliases|sitelinks' : 'labels|aliases',
      languages: languages.join('|'),
      maxlag: '5'
    });
    if (sitefilter) params.set('sitefilter', sitefilter);
    const url = `${API}?${params}`;
    const key = createHash('sha1').update(url).digest('hex');
    const file = this.cacheDir ? join(this.cacheDir, 'api-' + key + '.json') : null;
    let json;
    if (file && existsSync(file)) {
      this.stats.cached++;
      json = JSON.parse(readFileSync(file, 'utf8'));
    } else {
      json = await this.fetchJson(url);
      if (file) writeFileSync(file, JSON.stringify(json));
    }
    const out = new Map();
    for (const [id, e] of Object.entries(json.entities ?? {})) {
      if (e.missing !== undefined) continue;
      const labels = {};
      for (const [lang, v] of Object.entries(e.labels ?? {})) labels[lang] = v.value;
      const aliases = [];
      for (const list of Object.values(e.aliases ?? {})) for (const a of list) aliases.push(a.value);
      out.set(e.id ?? id, { labels, aliases, sitelinks: Object.keys(e.sitelinks ?? {}) });
    }
    return out;
  }

  async fetchJson(url) {
    for (let attempt = 0; ; attempt++) {
      const wait = this.last + this.minIntervalMs - Date.now();
      if (wait > 0) await sleep(wait);
      this.last = Date.now();
      let res;
      let err;
      let json;
      try {
        res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, 'Api-User-Agent': USER_AGENT }, signal: AbortSignal.timeout(60_000) });
        if (res.ok) json = await res.json();
      } catch (e) {
        err = e;
      }
      this.stats.requests++;
      if (json && !json.error) return json;
      const lag = json?.error?.code === 'maxlag';
      const status = res?.status ?? 0;
      const retryable = lag || !!err || !res || status === 429 || status >= 500;
      const detail = json?.error ? `${json.error.code}: ${json.error.info}` : err ? String(err.message ?? err) : `HTTP ${status}`;
      if (!retryable || attempt >= this.retries) throw new Error(`Wikidata-API fehlgeschlagen: ${detail}`);
      this.stats.retries++;
      let backoff = Math.min(120_000, 3000 * 2 ** attempt);
      const ra = Number(res?.headers?.get('retry-after'));
      if (ra) backoff = Math.max(backoff, ra * 1000);
      this.log(`  ↻ API: ${detail.slice(0, 100)} – neuer Versuch in ${Math.round(backoff / 1000)} s`);
      await sleep(backoff);
    }
  }
}
