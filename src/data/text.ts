// Text-Normalisierung und Hilfen für die Suche. Besitzer: Daten-Agent.

const SPECIAL: Record<string, string> = {
  ß: 'ss',
  ø: 'o',
  æ: 'ae',
  œ: 'oe',
  ł: 'l',
  đ: 'd',
  ð: 'd',
  þ: 'th',
  ı: 'i',
  ħ: 'h',
  ŀ: 'l',
  ĸ: 'k',
  ŉ: 'n',
  ſ: 's'
};
const SPECIAL_RE = /[ßøæœłđðþıħŀĸŉſ]/g;
const APOSTROPHES = /['’ʼ`´‘]/g;

/** Akzent-/Groß-Klein-unabhängige Normalisierung für Vergleiche. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(SPECIAL_RE, (c) => SPECIAL[c] ?? c)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(APOSTROPHES, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Deutsche Umschrift ä→ae, ö→oe, ü→ue (für Eingaben wie „Mueller“). Liefert null, wenn nichts zu tun ist. */
export function germanVariant(s: string): string | null {
  if (!/[äöüÄÖÜ]/.test(s)) return null;
  return normalize(
    s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue')
  );
}

/**
 * Begrenzte Damerau-Levenshtein-Distanz (OSA). Gibt max+1 zurück, sobald die Distanz max überschreitet.
 */
export function editDistance(a: string, b: string, max: number): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  if (la === 0) return lb;
  if (lb === 0) return la;
  let prev2 = new Array<number>(lb + 1);
  let prev = new Array<number>(lb + 1);
  let cur = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    cur[0] = i;
    let rowMin = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cb = b.charCodeAt(j - 1);
      const cost = ca === cb ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && ca === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === cb) {
        v = Math.min(v, prev2[j - 2] + 1);
      }
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    const t = prev2;
    prev2 = prev;
    prev = cur;
    cur = t;
  }
  return prev[lb];
}

/**
 * Kleinste Distanz zwischen der Eingabe q und einem Präfix von word (Länge |q|-1 … |q|+1).
 * Damit findet „lewandowsky“ → „lewandowski“ und „kimich“ → „kimmich“.
 */
export function prefixDistance(q: string, word: string, max: number): number {
  let best = max + 1;
  const lq = q.length;
  for (let len = Math.max(1, lq - max); len <= Math.min(word.length, lq + max); len++) {
    const d = editDistance(q, len === word.length ? word : word.slice(0, len), max);
    if (d < best) {
      best = d;
      if (best === 0) break;
    }
  }
  return best;
}
