import { NOISE } from '../config.js';
import { B } from './tiles.js';
import { circleOverlapsTile } from './collision.js';
import { emitNoise } from './noise.js';
import { ITEMS } from '../data/items.js';
export function openDoor(world, x, y, by) {
  if (world.map.getBlock(x, y) !== B.DOOR) return false;
  world.map.setBlock(x, y, B.DOOR_OPEN);
  doorNoise(world, x, y, by);
  return true;
}
export function closeDoor(world, x, y, by) {
  if (world.map.getBlock(x, y) !== B.DOOR_OPEN) return false;
  for (const e of world.entities) {
    if (!e.dead && circleOverlapsTile(e.x, e.y, e.radius, x, y)) return false;
  }
  world.map.setBlock(x, y, B.DOOR);
  doorNoise(world, x, y, by);
  return true;
}
function doorNoise(world, x, y, by) {
  const quiet = Boolean(world.hs) && by?.kind === 'player' && by.crouching;
  const n = emitNoise(world, x + 0.5, y + 0.5, quiet ? NOISE.door * 0.3 : NOISE.door, 'door', by.id);
  if (quiet) n.crouch = true;
}
export function lockAt(world, x, y) {
  return world.locks ? world.locks.get(y * world.map.w + x) ?? null : null;
}
export function keyFor(p, lock) {
  if (!lock || !p.inv) return null;
  const fits = (it) => ITEMS[it.id] && ITEMS[it.id].cat === 'key' && ITEMS[it.id].lock === lock;
  return p.inv.find(fits) ?? (p.secure ?? []).find(fits) ?? null;
}
export function useUpKey(world, p, key) {
  for (const list of [p.inv, p.secure ?? []]) {
    const i = list.indexOf(key);
    if (i < 0) continue;
    if (key.n > 1) key.n--;
    else list.splice(i, 1);
    world.events.push({ type: 'notice', id: p.id, text: `「${ITEMS[key.id]?.name ?? '鑰匙'}」用掉了` });
    return true;
  }
  return false;
}
export function unlockDoor(world, x, y, p) {
  if (world.map.getBlock(x, y) !== B.LOCKED) return false;
  const lock = lockAt(world, x, y);
  const key = keyFor(p, lock);
  if (!key) {
    const need = Object.values(ITEMS).find((d) => d.cat === 'key' && d.lock === lock);
    world.events.push({ type: 'notice', id: p.id, text: need ? `鎖住了，要「${need.name}」` : '鎖住了' });
    return false;
  }
  world.map.setBlock(x, y, B.DOOR_OPEN);
  emitNoise(world, x + 0.5, y + 0.5, NOISE.door, 'door', p.id);
  world.events.push({ type: 'unlock', id: p.id, x: x + 0.5, y: y + 0.5, key: key.id });
  useUpKey(world, p, key);
  return true;
}
