
import { AREAS, ASYLUM_BOX } from '../../src/data/asylum.js';
import { ITEMS } from '../../src/data/items.js';
import { B, boardsAt } from '../../src/sim/tiles.js';
import { DT, SHAPES, ZOMB } from './fdata.js';
import { perched } from './fhorde.js';
export const zGun = (id) => Boolean(ITEMS[id]?.zombieOnly);
const SKIP = Object.keys(ITEMS).filter(zGun);
const SOON = new Set(['zpower', 'zperk', 'zpap', 'zturret', 'ztrap']);
export const soon = (t) => SOON.has(t?.kind) || (t?.kind === 'zbuy' && zGun(t.weapon));
export const ONLY = { types: ['zombie', 'runner', 'crawler'], specials: ['dogs'], boss: false, ot: false, skip: SKIP, off: soon };
export function asylumRoof(map) {
  const roof = new Uint8Array(map.w * map.h);
  const { x, y, w, h } = ASYLUM_BOX;
  const yard = AREAS[2];
  for (let Y = y; Y < y + h; Y++) for (let X = x; X < x + w; X++) {
    if (X >= yard.x && Y >= yard.y && X < yard.x + yard.w && Y < yard.y + yard.h) continue;
    const edge = (X >= yard.x && Y === y + h - 1) || (Y >= yard.y && X === x + w - 1);
    if (!edge) roof[Y * map.w + X] = 1;
  }
  return roof;
}
export const areaAt = (x, y) => AREAS.find((a) => x >= a.x - 1 && y >= a.y - 1 && x < a.x + a.w + 1 && y < a.y + a.h + 1) ?? null;
export function climbing(w, e) {
  const was = e.lift ?? 0;
  const crawler = e.type === 'crawler';
  if (e.dead) {
    if (e.climbK !== null && e.climbK !== undefined && e.deadT < 0.4) {
      const q = w.zm.windows[e.win];
      const [x, y] = e.climbK < 0.5 ? [q.ax, q.ay] : [q.ix, q.iy];
      const k = 1 - Math.exp(-9 * DT);
      e.x += (x - e.x) * k;
      e.y += (y - e.y) * k;
    }
    e.lift = was * Math.exp(-9 * DT);
    if (e.lift < 0.004 && e.lift > -0.004) e.lift = 0;
    return;
  }
  e.climbK = null;
  let to = 0;
  if (e.zstate === 'climb') {
    const k = Math.min(1, e.climbT / (ZOMB.climb[e.type] ?? ZOMB.climb.zombie));
    e.climbK = k;
    const up = Math.min(1, Math.sin(Math.PI * k) * 1.35);
    to = crawler ? 0.24 * up - ZOMB.hang * (1 - up) : ZOMB.sill * up;
    if (!crawler) {
      const low = perched(k);
      e.hunch = SHAPES[e.type].hunch[0].map((v, i) => v + (ZOMB.perch[i] - v) * low);
    }
  } else if (crawler && e.zstate === 'tear') to = -ZOMB.hang;
  if (crawler) e.down = e.prone = e.zstate !== 'tear' && e.zstate !== 'climb';
  e.lift = was + (to - was) * (1 - Math.exp(-(e.zstate === 'climb' ? 30 : 12) * DT));
  if (Math.abs(e.lift) < 0.004) e.lift = 0;
}
export const boardsOf = (w, q) => Math.max(0, boardsAt(w.map.getBlock(q.x, q.y)));
export const isWindow = (b) => b >= B.BOARDS_0 && b <= B.BOARDS_6;
