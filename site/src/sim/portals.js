import { NOISE } from '../config.js';
import { emitNoise } from './noise.js';
import { zoneOf } from './zones.js';
import { B } from './tiles.js';
import { keyFor, useUpKey } from './doors.js';
import { ITEMS } from '../data/items.js';
export function portalAt(world, x, y) {
  return world.portalAt?.get(y * world.map.w + x) ?? null;
}
export const PORTAL_COOLDOWN = 0.8;
export const PORTAL_FIRE_DELAY = 0.25;
export function portalLocked(world, p) {
  if (!p?.lock) return false;
  const q = world.portals?.[p.link];
  return world.map.getBlock(p.x, p.y) === B.MANHOLE_LOCKED || (q !== undefined && world.map.getBlock(q.x, q.y) === B.MANHOLE_LOCKED);
}
function unlockPortal(world, e, p) {
  let used = null;
  if (world.map.getBlock(p.x, p.y) === B.MANHOLE_LOCKED) {
    const key = keyFor(e, p.lock);
    if (!key) {
      const need = Object.values(ITEMS).find((d) => d.cat === 'key' && d.lock === p.lock);
      world.events.push({ type: 'notice', id: e.id, text: `人孔蓋鎖住了，要「${need?.name ?? '鑰匙'}」` });
      return false;
    }
    used = key.id;
    useUpKey(world, e, key);
  }
  for (const q of [p, world.portals[p.link]]) if (q && world.map.getBlock(q.x, q.y) === B.MANHOLE_LOCKED) world.map.setBlock(q.x, q.y, B.MANHOLE);
  world.portalRoutes = null;
  world.events.push({ type: 'unlock', id: e.id, x: p.x + 0.5, y: p.y + 0.5, key: used });
  return true;
}
export function usePortal(world, e, portal) {
  const to = world.portals?.[portal.link];
  if (!to || e.dead || e.result || e.downed) return false;
  if (e.portalT !== undefined && world.time - e.portalT < PORTAL_COOLDOWN) return false;
  if (portalLocked(world, portal) && (e.kind !== 'player' || !unlockPortal(world, e, portal))) return false;
  emitNoise(world, portal.ax, portal.ay, NOISE.door, 'door', e.id);
  e.x = e.px = to.ax;
  e.y = e.py = to.ay;
  e.vx = 0;
  e.vy = 0;
  const a = Math.atan2(to.ay - (to.y + 0.5), to.ax - (to.x + 0.5));
  e.angle = a;
  if (e.pangle !== undefined) e.pangle = a;
  e.path = null;
  e.portalT = world.time;
  e.portalTick = world.tick;
  e.stepAcc = 0;
  if (e.kind === 'player') {
    e.fireCd = Math.max(e.fireCd ?? 0, PORTAL_FIRE_DELAY);
    e.looting = null;
    e.portalTrail = { from: portal.id, to: to.id, t: world.time };
  }
  emitNoise(world, to.ax, to.ay, NOISE.door, 'door', e.id);
  world.events.push({ type: 'portal', id: e.id, kind: portal.kind });
  return true;
}
export function nextPortal(world, from, to) {
  if (from === to || !world.portals?.length) return null;
  world.portalRoutes ??= new Map();
  const key = from * 1024 + to;
  if (world.portalRoutes.has(key)) return world.portalRoutes.get(key);
  const first = new Map([[from, null]]);
  const queue = [from];
  let found = null;
  while (queue.length && !found) {
    const z = queue.shift();
    for (const p of world.portals) {
      if (p.zone !== z || portalLocked(world, p)) continue;
      const nz = world.portals[p.link].zone;
      if (first.has(nz)) continue;
      const step = first.get(z) ?? p;
      first.set(nz, step);
      if (nz === to) {
        found = step;
        break;
      }
      queue.push(nz);
    }
  }
  world.portalRoutes.set(key, found);
  return found;
}
export function followTrail(world, e, target) {
  const tr = target?.portalTrail;
  if (!tr || world.time - tr.t > 12 || !e.lastSeen) return null;
  const from = world.portals?.[tr.from];
  const to = world.portals?.[tr.to];
  if (!from || !to || Math.hypot(e.lastSeen.x - from.ax, e.lastSeen.y - from.ay) > 4) return null;
  if (zoneOf(world, e.x, e.y) !== from.zone) return null;
  return { x: to.ax, y: to.ay };
}
