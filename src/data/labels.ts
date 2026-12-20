// Deutsche Bezeichnungen für Nationen und Positionen. Besitzer: Daten-Agent.
import type { CountryCode, Position } from './types';

/** Fußballübliche deutsche Namen, wo Intl.DisplayNames unpassend oder nicht vorhanden ist */
const NATION_OVERRIDES: Record<string, string> = {
  'gb-eng': 'England',
  'gb-sct': 'Schottland',
  'gb-wls': 'Wales',
  'gb-nir': 'Nordirland',
  gb: 'Großbritannien',
  xk: 'Kosovo',
  us: 'USA',
  cd: 'DR Kongo',
  cg: 'Kongo',
  ci: 'Elfenbeinküste',
  kr: 'Südkorea',
  kp: 'Nordkorea',
  ba: 'Bosnien-Herzegowina',
  mk: 'Nordmazedonien',
  cz: 'Tschechien',
  ae: 'VAE',
  cv: 'Kap Verde',
  tr: 'Türkei',
  ru: 'Russland',
  ie: 'Irland',
  nl: 'Niederlande',
  va: 'Vatikanstadt',
  ps: 'Palästina',
  tw: 'Taiwan',
  hk: 'Hongkong',
  mo: 'Macau',
  cw: 'Curaçao'
};

/** Kurzformen für enge Rasterzellen */
const NATION_SHORT: Record<string, string> = {
  ba: 'Bosnien',
  mk: 'N.-Mazedonien',
  'gb-nir': 'Nordirland',
  cf: 'ZAR',
  do: 'Dom. Rep.',
  tt: 'Trinidad',
  ag: 'Antigua',
  kn: 'St. Kitts',
  vc: 'St. Vincent',
  gq: 'Äq.-Guinea',
  st: 'São Tomé',
  pg: 'Papua-Neug.'
};

let displayNames: Intl.DisplayNames | null | undefined;
const nameCache = new Map<string, string>();

export function nationName(code: CountryCode): string {
  const c = (code || '').toLowerCase();
  const cached = nameCache.get(c);
  if (cached) return cached;
  let name = NATION_OVERRIDES[c];
  if (!name) {
    if (displayNames === undefined) {
      try {
        displayNames = new Intl.DisplayNames(['de'], { type: 'region' });
      } catch {
        displayNames = null;
      }
    }
    try {
      name = displayNames?.of(c.toUpperCase()) ?? '';
    } catch {
      name = '';
    }
    if (!name || name.toUpperCase() === c.toUpperCase()) name = c.toUpperCase();
  }
  nameCache.set(c, name);
  return name;
}

export function nationShortName(code: CountryCode): string {
  const c = (code || '').toLowerCase();
  return NATION_SHORT[c] ?? nationName(c);
}

const POS_SHORT: Record<Position, string> = { TW: 'Torwart', AB: 'Abwehr', MF: 'Mittelfeld', ST: 'Sturm' };
const POS_LONG: Record<Position, string> = {
  TW: 'Torwart',
  AB: 'Verteidiger',
  MF: 'Mittelfeldspieler',
  ST: 'Stürmer'
};

export function positionName(pos: Position, long = false): string {
  return (long ? POS_LONG : POS_SHORT)[pos] ?? pos;
}

export const POSITION_CODES: Record<string, Position> = { T: 'TW', A: 'AB', M: 'MF', S: 'ST' };
