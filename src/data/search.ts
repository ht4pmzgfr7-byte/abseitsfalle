// Schnelle, akzent- und tippfehlertolerante Namenssuche. Besitzer: Daten-Agent.
// Ziel: < 10 ms pro Tastendruck bei ~30.000 Spielern auf dem iPhone.
import { germanVariant, normalize, prefixDistance } from './text';

interface Entry<T> {
  item: T;
  fame: number;
  /** normalisierte Namen; [0] ist der Anzeigename */
  names: string[];
  /** alle Wörter aller Namen (eindeutig) */
  words: string[];
  /** '|' + names.join('|') + '|' für schnelle Teilstring-Prüfung */
  hay: string;
}

/** Trefferqualität 0–100 (0 = kein Treffer) */
function quality<T>(e: Entry<T>, q: string, qWords: string[]): number {
  let best = 0;
  const names = e.names;
  for (let i = 0; i < names.length; i++) {
    const n = names[i];
    const main = i === 0;
    if (n === q) return main ? 100 : 96;
    if (n.startsWith(q)) {
      const v = main ? 90 : 86;
      if (v > best) best = v;
      continue;
    }
    // Wortanfang innerhalb des Namens, z. B. „mul“ in „thomas muller“ oder „thomas mu“ in „bastian thomas mu…“
    const idx = n.indexOf(' ' + q);
    if (idx >= 0) {
      const end = idx + 1 + q.length;
      const whole = end === n.length || n.charCodeAt(end) === 32;
      const isLast = whole && n.indexOf(' ', end) < 0;
      let v = whole ? (isLast ? 85 : 82) : 76;
      if (!main) v -= 3;
      if (v > best) best = v;
    }
  }
  if (best > 0) return best;
  if (qWords.length > 1) {
    // alle Wörter der Eingabe sind Präfixe irgendeines Namenswortes (Reihenfolge egal: „muller thomas“)
    let all = true;
    for (const w of qWords) {
      let found = false;
      for (const x of e.words) {
        if (x.startsWith(w)) {
          found = true;
          break;
        }
      }
      if (!found) {
        all = false;
        break;
      }
    }
    if (all) return 70;
  }
  if (q.length >= 3 && e.hay.includes(q)) return 45;
  return 0;
}

export interface SearchParams<T> {
  limit: number;
  filter?: (item: T) => boolean;
}

export class SearchIndex<T> {
  private entries: Entry<T>[] = [];
  /** Erster Buchstabe eines Wortes → Indizes der Einträge (für die Tippfehler-Suche) */
  private byInitial = new Map<string, number[]>();

  constructor(items: readonly T[], getNames: (t: T) => string[], getFame: (t: T) => number) {
    for (const item of items) {
      const raw = getNames(item);
      const names: string[] = [];
      for (const r of raw) {
        const n = normalize(r);
        if (n && !names.includes(n)) names.push(n);
        const g = germanVariant(r);
        if (g && !names.includes(g)) names.push(g);
      }
      if (names.length === 0) continue;
      const words: string[] = [];
      for (const n of names) for (const w of n.split(' ')) if (w && !words.includes(w)) words.push(w);
      const idx = this.entries.length;
      this.entries.push({ item, fame: getFame(item), names, words, hay: '|' + names.join('|') + '|' });
      const initials = new Set<string>();
      for (const w of words) initials.add(w[0]);
      for (const c of initials) {
        let list = this.byInitial.get(c);
        if (!list) this.byInitial.set(c, (list = []));
        list.push(idx);
      }
    }
  }

  get size(): number {
    return this.entries.length;
  }

  search(query: string, { limit, filter }: SearchParams<T>): T[] {
    const q = normalize(query);
    if (!q || limit <= 0) return [];
    const qWords = q.split(' ');
    const first = qWords[0];
    // Bestenliste (absteigend nach Score), begrenzt auf limit
    const top: { e: Entry<T>; s: number }[] = [];
    const push = (e: Entry<T>, s: number) => {
      if (top.length >= limit && s <= top[top.length - 1].s) return;
      let i = top.length;
      while (i > 0 && top[i - 1].s < s) i--;
      top.splice(i, 0, { e, s });
      if (top.length > limit) top.pop();
    };
    const matched = new Set<Entry<T>>();
    const entries = this.entries;
    const shortQuery = q.length < 2;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!e.hay.includes(first)) continue;
      let qual = quality(e, q, qWords);
      if (shortQuery && qual < 70) qual = 0;
      if (qual === 0) continue;
      if (filter && !filter(e.item)) continue;
      matched.add(e);
      push(e, score(qual, e.fame));
    }
    // Tippfehler-Toleranz, nur wenn es zu wenige direkte Treffer gibt
    if (q.length >= 4 && top.length < limit) {
      const max = q.length >= 8 ? 2 : 1;
      const lastWord = qWords[qWords.length - 1];
      const candidates = this.byInitial.get(q[0]) ?? [];
      for (const idx of candidates) {
        const e = entries[idx];
        if (matched.has(e)) continue;
        let d = max + 1;
        if (qWords.length === 1) {
          for (const w of e.words) {
            if (w[0] !== q[0]) continue;
            const dw = prefixDistance(q, w, max);
            if (dw < d) d = dw;
            if (d === 0) break;
          }
        } else {
          for (const n of e.names) {
            const dn = prefixDistance(q, n, max);
            if (dn < d) d = dn;
          }
          if (d > max && lastWord.length >= 4) {
            // Nur das letzte Wort vertippt: „thomas mueler“
            const rest = qWords.slice(0, -1);
            if (rest.every((w) => e.words.some((x) => x.startsWith(w)))) {
              for (const w of e.words) {
                const dw = prefixDistance(lastWord, w, 1);
                if (dw <= 1 && dw < d) d = dw;
              }
            }
          }
        }
        if (d > max) continue;
        if (filter && !filter(e.item)) continue;
        push(e, score(50 - 12 * d, e.fame));
      }
    }
    return top.map((t) => t.e.item);
  }
}

function score(qual: number, fame: number): number {
  // Trefferqualität × Bekanntheit; kleiner Bonus bricht Gleichstände zugunsten bekannterer Namen
  return qual * (0.5 + fame / 200) + fame / 1000;
}
