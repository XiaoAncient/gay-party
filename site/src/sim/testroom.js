import { GameMap } from './map.js';
import { F, B } from './tiles.js';
import { createWorld, addPlayer, addTarget, removePlayer, spawnEnemy } from './world.js';
import { ITEMS, WEAPONS, defaultAmmo } from '../data/items.js';
import { ENEMIES } from '../data/enemies.js';
import { makeItem, addItem } from './inventory.js';
import { dropToGround, restockContainers } from './containers.js';
import { RANGE_ARMORS } from './profile.js';
import { Rng } from './rng.js';
import { revive } from './combat.js';
export const TEST_W = 64;
export const TEST_H = 44;
export const TEST_SPAWN = { x: 14.5, y: 12.5 };
export const TEST_ROOM = {
  id: 'testroom', name: '測試房間', w: TEST_W, h: TEST_H, spawns: [{ id: 'T1', x: 14, y: 12 }], extracts: [], raidTime: Infinity, test: true,
  desc: '測試房間：大廳（各種箱子、上鎖的小房間）、東邊的靶場、南邊的院子（樹、灌木、水池、圍籬、沙包、廢車、小倉庫）。',
};
export function generateTestRoom() {
  const map = new GameMap(TEST_W, TEST_H);
  const rect = (x0, y0, w, h, fn) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) fn(x, y);
  };
  const floor = (x, y, w, h, f) => rect(x, y, w, h, (xx, yy) => map.setFloor(xx, yy, f));
  const walls = (x, y, w, h) => rect(x, y, w, h, (xx, yy) => {
    if (xx === x || yy === y || xx === x + w - 1 || yy === y + h - 1) map.setBlock(xx, yy, B.WALL);
  });
  const put = (b, ...cells) => {
    for (const [x, y] of cells) map.setBlock(x, y, b);
  };
  walls(0, 0, TEST_W, TEST_H);
  floor(4, 4, 22, 14, F.WOOD);
  walls(3, 3, 24, 16);
  put(B.DOOR, [14, 18], [26, 10]);
  put(B.WINDOW, [18, 3], [19, 3], [3, 10], [3, 11]);
  put(B.CRATE, [5, 4], [15, 4]);
  put(B.CABINET, [7, 4]);
  put(B.MEDBOX, [9, 4]);
  put(B.GUNBOX, [11, 4]);
  put(B.SAFE, [13, 4]);
  for (let y = 4; y <= 8; y++) map.setBlock(20, y, B.WALL);
  for (let x = 20; x <= 25; x++) map.setBlock(x, 8, B.WALL);
  put(B.LOCKED, [22, 8]);
  put(B.SAFE, [22, 5]);
  put(B.GUNBOX, [24, 5]);
  const locks = [{ x: 22, y: 8, lock: ITEMS.key_radar.lock }];
  floor(27, 1, 36, 16, F.CONCRETE);
  floor(27, 10, 2, 2, F.CONCRETE);
  for (let y = 1; y <= 16; y++) map.setBlock(54, y, B.WALL);
  put(B.BARRIER, [34, 4], [34, 5], [34, 12], [34, 13], [42, 8], [42, 9]);
  floor(14, 19, 2, 23, F.GRAVEL);
  rect(4, 22, 9, 11, (x, y) => {
    if ((x * 7 + y * 3) % 5 === 0) map.setBlock(x, y, B.TREE);
    else if ((x + y * 2) % 7 === 0) map.setBlock(x, y, B.BUSH);
  });
  rect(18, 22, 8, 7, (x, y) => {
    if ((x + y) % 2 === 0) map.setBlock(x, y, B.BUSH);
  });
  put(B.ROCK, [20, 33], [22, 35], [6, 38]);
  rect(38, 21, 13, 10, (x, y) => {
    const dx = (x - 44) / 6.5;
    const dy = (y - 25.5) / 5;
    if (dx * dx + dy * dy <= 1) map.setFloor(x, y, F.WATER);
    if (dx * dx + dy * dy <= 0.3) map.setBlock(x, y, B.DEEP);
  });
  for (let x = 26; x <= 36; x++) map.setBlock(x, 33, B.FENCE);
  floor(26, 34, 11, 8, F.DIRT);
  for (let x = 28; x <= 34; x++) map.setBlock(x, 36, B.BARRIER);
  put(B.BARRIER, [28, 37], [28, 38], [28, 39], [34, 37], [34, 38], [34, 39]);
  put(B.WRECK, [54, 24], [55, 24], [56, 24]);
  floor(51, 34, 9, 7, F.CONCRETE);
  walls(50, 33, 11, 9);
  put(B.DOOR, [50, 37]);
  put(B.WINDOW, [55, 33]);
  put(B.CRATE, [52, 35], [58, 35]);
  put(B.MEDBOX, [58, 39]);
  put(B.STASH, [8, 36], [24, 40]);
  return { map, spawn: { ...TEST_SPAWN }, npcSpawns: [], locks };
}
function rangeArmors() {
  const out = [null];
  for (const id of RANGE_ARMORS) if (id && !out.some((x) => x && ITEMS[x].cls === ITEMS[id].cls)) out.push(id);
  return out;
}
export function createTestRoom(seed, opts = {}) {
  const world = createWorld(seed, generateTestRoom(), { def: TEST_ROOM, loadout: opts.loadout, upgrades: opts.upgrades });
  world.test = { god: false, ammo: false, frozen: false, see: false };
  world.testRng = new Rng((seed + 2468) >>> 0);
  world.player.angle = world.player.pangle = 0;
  world.targets = rangeArmors().map((id, i) => addTarget(world, 50.5, 3.6 + i * 1.6, id));
  return world;
}
export function testItems(cat) {
  return Object.values(ITEMS).filter((d) => !d.zombieOnly && (cat === 'gear' ? ['armor', 'helmet', 'backpack'].includes(d.cat) : d.cat === cat));
}
export function giveItem(world, p, id) {
  const d = ITEMS[id];
  if (!Object.hasOwn(ITEMS, id) || d.zombieOnly || p.dead) return null;
  const n = d.stack;
  const it = makeItem(world, id, n);
  const left = addItem(world, p, it);
  if (left > 0 && !dropToGround(world, p.x, p.y, it)) return { name: d.name, n, dropped: left, lost: true };
  return { name: d.name, n, dropped: left };
}
export function giveAmmoForGuns(world, p) {
  const ids = new Set();
  for (const w of p.weapons) if (w && WEAPONS[w.id]) ids.add(w.ammoId ?? defaultAmmo(WEAPONS[w.id].caliber));
  for (const id of ids) if (id) giveItem(world, p, id);
  return ids.size;
}
export function clearBag(p) {
  const n = p.inv.length;
  p.inv.splice(0);
  p.using = null;
  return n;
}
function spotAhead(world, p, dist) {
  const map = world.map;
  const free = (x, y) => [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45], [0, 0]].every(([dx, dy]) => !map.isSolid(Math.floor(x + dx), Math.floor(y + dy)));
  const open = (a, r) => {
    for (let s = 0.25; s < r; s += 0.25) if (map.isSolid(Math.floor(p.x + Math.cos(a) * s), Math.floor(p.y + Math.sin(a) * s))) return false;
    return true;
  };
  let best = null;
  for (let r = 1; r <= dist; r += 0.5) {
    const x = p.x + Math.cos(p.angle) * r;
    const y = p.y + Math.sin(p.angle) * r;
    if (map.isSolid(Math.floor(x), Math.floor(y))) break;
    if (r >= 1.5 && free(x, y)) best = { x, y };
  }
  if (best) return best;
  for (let r = 1.5; r <= 4; r += 0.5) {
    for (let k = 1; k < 16; k++) {
      const a = p.angle + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8);
      const x = p.x + Math.cos(a) * r;
      const y = p.y + Math.sin(a) * r;
      if (free(x, y) && open(a, r)) return { x, y };
    }
  }
  return { x: p.x, y: p.y };
}
export function spawnTestEnemy(world, p, type) {
  const at = spotAhead(world, p, 6);
  const face = Math.atan2(p.y - at.y, p.x - at.x);
  const e = spawnEnemy(world, type, at.x, at.y, face);
  if (!e) return null;
  e.angle = e.pangle = e.look = face;
  if (world.test?.frozen) e.frozen = true;
  return e;
}
export function clearEnemies(world) {
  let n = 0;
  if (world.zm) {
    for (const e of world.entities) {
      if (!e.horde || e.dead || e.despawn) continue;
      e.despawn = true;
      n++;
    }
    world.zm.bossPending = null;
    return n;
  }
  for (let i = world.entities.length - 1; i >= 0; i--) {
    const e = world.entities[i];
    const body = e.kind === 'player' && e.dead && !world.players.includes(e);
    if (e.kind !== 'npc' && !body) continue;
    world.entities.splice(i, 1);
    world.byId.delete(e.id);
    if (e.kind === 'npc' && !e.dead) n++;
  }
  for (let i = world.containers.length - 1; i >= 0; i--) {
    const c = world.containers[i];
    if (c.kind !== 'corpse' && c.kind !== 'pile') continue;
    world.containers.splice(i, 1);
    world.containerById.delete(c.id);
  }
  for (const p of world.players) if (p.looting !== null && !world.containerById.has(p.looting)) p.looting = null;
  return n;
}
export function restock(world) {
  return restockContainers(world, world.testRng);
}
export function healTester(world, p) {
  if (p.dead) return;
  if (p.downed) revive(world, p, p);
  Object.assign(p, { hp: p.maxHp, bleeding: false, fracture: null, burn: null, blind: null, regen: null, stims: [], sides: [], stamina: p.staminaMax, exhausted: false, staminaDelay: 0 });
}
export function hurtTester(world, p, what) {
  if (p.dead) return;
  if (what === 'hp') p.hp = Math.max(1, p.hp - 30);
  else if (what === 'bleed' && p.canBleed && !p.bleeding) {
    p.bleeding = true;
    world.events.push({ type: 'bleedStart', id: p.id });
  } else if ((what === 'leg' || what === 'arm') && p.canBleed) {
    p.fracture = { leg: Boolean(p.fracture?.leg) || what === 'leg', arm: Boolean(p.fracture?.arm) || what === 'arm' };
    world.events.push({ type: 'fracture', id: p.id, limb: what });
  } else if (what === 'blind') p.blind = { t: 3, max: 3 };
}
export function toSpawn(world, p) {
  if (p.dead) return;
  p.x = p.px = world.spawn.x;
  p.y = p.py = world.spawn.y;
  p.looting = null;
}
export function setInfiniteAmmo(world, on) {
  world.test.ammo = Boolean(on);
  for (const p of world.players) p.infiniteAmmo = world.test.ammo || undefined;
}
export function respawnTester(world, opts = {}) {
  const old = world.player;
  removePlayer(world, old.id);
  const p = addPlayer(world, { spawn: { ...world.spawn }, name: old.name, loadout: opts.loadout, upgrades: opts.upgrades });
  p.color = old.color;
  p.angle = p.pangle = 0;
  if (world.test.ammo) p.infiniteAmmo = true;
  world.player = p;
  return p;
}
