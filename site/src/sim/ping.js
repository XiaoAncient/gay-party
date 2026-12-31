import { lineClear } from './visibility.js';
import { OPAQUE } from './tiles.js';
import { smokeBlocks } from './throwables.js';
export const PING_KINDS = ['spot', 'ask', 'help', 'warn', 'loot'];
export const PING = { cd: 0.3 };
export const MARK = { time: 10, pick: 1.5, range: 24 };
export function cleanPing(v) {
  if (!v || typeof v !== 'object') return null;
  if (typeof v.k !== 'string' || !PING_KINDS.includes(v.k)) return null;
  if (!Number.isFinite(v.x) || !Number.isFinite(v.y)) return null;
  return { k: v.k, x: v.x, y: v.y };
}
export function doPing(world, p, ping) {
  if (!ping) return;
  if (world.time - (p.pingAt ?? -99) < PING.cd) return;
  p.pingAt = world.time;
  const map = world.map;
  const x = Math.max(0, Math.min(map.w, ping.x));
  const y = Math.max(0, Math.min(map.h, ping.y));
  const e = ping.k === 'spot' ? markable(world, p, x, y) : null;
  if (e) {
    e.marked = true;
    e.markUntil = world.time + MARK.time;
    (world.marks ??= new Set()).add(e.id);
    world.events.push({ type: 'ping', id: p.id, name: p.name ?? '', k: 'warn', x: e.x, y: e.y });
    return;
  }
  world.events.push({ type: 'ping', id: p.id, name: p.name ?? '', k: ping.k, x, y });
}
function markable(world, p, x, y) {
  if (!world.hs && !world.zm) return null;
  let best = null;
  let bd = MARK.pick;
  for (const e of world.entities) {
    if (e.kind !== 'npc' || e.dead || e.civ || e.tpass || e.tally || hidden(e)) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d >= bd || Math.hypot(e.x - p.x, e.y - p.y) > MARK.range || !lineClear(world.map, OPAQUE, p.x, p.y, e.x, e.y) || smokeBlocks(world, p.x, p.y, e.x, e.y)) continue;
    bd = d;
    best = e;
  }
  return best;
}
const hidden = (e) => Boolean(e.cloaked) || e.vanish > 0;
export function tickMarks(world) {
  if (!world.marks?.size) return;
  for (const id of world.marks) {
    const e = world.byId.get(id);
    if (e && !e.dead && !hidden(e) && world.time < e.markUntil) continue;
    if (e) e.marked = false;
    world.marks.delete(id);
  }
}
