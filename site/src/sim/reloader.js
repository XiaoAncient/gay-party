import { PLAYER } from '../config.js';
import { B, F, REACH_BLOCK } from './tiles.js';
import { lineClear } from './visibility.js';
import { AMMO_RECIPES } from '../data/workbench.js';
import { AMMO, ITEMS } from '../data/items.js';
import { makeItem, addItem, roomCount, capacity } from './inventory.js';
import { emitNoise } from './noise.js';
export const FIELD = { powderMul: 2, noise: 16, cooldown: 0.6 };
export const RELOADER_SITES = { forest: ['bunker', 'hunter'], mine: ['magazine', 'hunter'], city: ['gunshop'] };
export function fieldRecipe(id) {
  const r = Object.hasOwn(AMMO_RECIPES, id) && AMMO[id] ? AMMO_RECIPES[id] : null;
  if (!r) return null;
  const mats = {};
  for (const [m, n] of Object.entries(r.mats)) mats[m] = m === 'loot_powder' ? n * FIELD.powderMul : n;
  return { n: r.n, mats };
}
export function carriedCount(p, id) {
  let n = 0;
  for (const s of [...p.inv, ...(p.secure ?? [])]) if (s.id === id) n += s.n;
  return n;
}
function takeCarried(p, id, n) {
  let need = n;
  for (const list of [p.inv, p.secure ?? []]) {
    for (let i = list.length - 1; i >= 0 && need > 0; i--) {
      const s = list[i];
      if (s.id !== id) continue;
      const k = Math.min(s.n, need);
      s.n -= k;
      need -= k;
      if (s.n <= 0) list.splice(i, 1);
    }
  }
}
export function nearReloader(world, p, x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y) || world.map.getBlock(x, y) !== B.RELOADER) return false;
  if (Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) > PLAYER.interactRange + 0.6) return false;
  const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) || 1;
  return lineClear(world.map, REACH_BLOCK, p.x, p.y, x + 0.5 - ((x + 0.5 - p.x) / d) * 0.6, y + 0.5 - ((y + 0.5 - p.y) / d) * 0.6);
}
export function craftAtStation(world, p, a) {
  const notice = (text) => world.events.push({ type: 'notice', id: p.id, text });
  if (p.dead || p.downed || p.result || world.safehouse) return false;
  if ((p.craftT ?? -99) > world.time - FIELD.cooldown) return false;
  if (!nearReloader(world, p, a.x, a.y)) return false;
  const r = typeof a.id === 'string' ? fieldRecipe(a.id) : null;
  if (!r) return false;
  if (Object.entries(r.mats).some(([m, n]) => carriedCount(p, m) < n)) {
    notice(`素材不夠：要${Object.entries(r.mats).map(([k, v]) => `${ITEMS[k].name} ${v}`).join('、')}`);
    return false;
  }
  if (roomCount(p.inv, capacity(p), a.id) < r.n) {
    notice('背包放不下');
    return false;
  }
  for (const [m, n] of Object.entries(r.mats)) takeCarried(p, m, n);
  const it = makeItem(world, a.id, r.n);
  it.n = r.n;
  addItem(world, p, it);
  p.craftT = world.time;
  emitNoise(world, a.x + 0.5, a.y + 0.5, FIELD.noise, 'search', p.id);
  world.events.push({ type: 'moved', id: p.id });
  notice(`做好了：${ITEMS[a.id].name} ×${r.n}`);
  return true;
}
export function placeReloaders(gen, names) {
  const map = gen.map;
  const W = map.w;
  const walk = (x, y) => map.inBounds(x, y) && (!map.isSolid(x, y) || map.getBlock(x, y) === B.DOOR || map.getBlock(x, y) === B.MANHOLE_LOCKED);
  const reach = new Uint8Array(W * map.h);
  const stack = new Int32Array(W * map.h);
  const flood = (sx, sy) => {
    if (!walk(sx, sy) || reach[sy * W + sx]) return false;
    let top = 0;
    stack[top++] = sy * W + sx;
    reach[sy * W + sx] = 1;
    while (top) {
      const i = stack[--top];
      const x = i % W;
      const y = (i - x) / W;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (!walk(nx, ny) || reach[ny * W + nx]) continue;
        reach[ny * W + nx] = 1;
        stack[top++] = ny * W + nx;
      }
    }
    return true;
  };
  flood(Math.floor(gen.spawn.x), Math.floor(gen.spawn.y));
  for (let more = true; more; ) {
    more = false;
    for (const p of gen.portals ?? []) {
      const q = gen.portals[p.link];
      if (q && reach[Math.floor(p.ay) * W + Math.floor(p.ax)] && flood(Math.floor(q.ax), Math.floor(q.ay))) more = true;
    }
  }
  const wall = (x, y) => map.getBlock(x, y) === B.WALL;
  const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  const keepsPath = (x, y) => {
    const open = RING.map(([dx, dy]) => walk(x + dx, y + dy) && !map.isSolid(x + dx, y + dy));
    let runs = 0;
    for (let i = 0; i < 8; i++) if (open[i] && !open[(i + 7) % 8]) runs++;
    return runs === 1;
  };
  const out = [];
  for (const name of names) {
    const b = gen.buildings.find((q) => q.name === name);
    if (!b) continue;
    let pick = null;
    let best = 0;
    for (let y = b.y + 1; y < b.y + b.h - 1; y++) {
      for (let x = b.x + 1; x < b.x + b.w - 1; x++) {
        if (map.getBlock(x, y) !== B.NONE || map.getFloor(x, y) === F.WATER || !reach[y * W + x]) continue;
        const walls = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => wall(x + dx, y + dy)).length;
        if (walls <= best || !keepsPath(x, y)) continue;
        let busy = false;
        for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if ([B.DOOR, B.DOOR_OPEN, B.LOCKED, B.RELOADER, B.ENTRANCE, B.STAIRS].includes(map.getBlock(xx, yy))) busy = true;
        if (busy) continue;
        pick = { x, y };
        best = walls;
      }
    }
    if (!pick) continue;
    map.setBlock(pick.x, pick.y, B.RELOADER);
    out.push({ ...pick, site: name });
  }
  return out;
}
