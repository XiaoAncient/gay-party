import { NOISE } from '../config.js';
import { SOUNDPROOF, B } from './tiles.js';
import { lineClear } from './visibility.js';
import { zoneOf } from './zones.js';
export function emitNoise(world, x, y, radius, kind, sourceId, echo = false) {
  const n = { id: ++world.noiseSeq, x, y, radius, kind, sourceId, time: world.time, zone: zoneOf(world, x, y) };
  if (echo) n.echo = true;
  world.noises.push(n);
  world.events.push({ type: 'noise', noise: n });
  if (!echo && world.zones?.length) (world.echo ?? echoNoise)(world, n);
  return n;
}
export const ECHO = 0.5;
function closedManhole(world, p) {
  const q = world.portals[p.link];
  return p.kind === 'manhole' && (world.map.getBlock(p.x, p.y) === B.MANHOLE_LOCKED || (q !== undefined && world.map.getBlock(q.x, q.y) === B.MANHOLE_LOCKED));
}
export function echoNoise(world, n) {
  if (n.zone && world.zones[n.zone - 1]?.building === 'sewer') {
    for (const p of world.portals) {
      if (p.zone !== n.zone || closedManhole(world, p)) continue;
      const r = (n.radius - Math.hypot(p.ax - n.x, p.ay - n.y)) * ECHO;
      if (r < 3) continue;
      const q = world.portals[p.link];
      emitNoise(world, q.ax, q.ay, r, n.kind, n.sourceId, true);
    }
    return;
  }
  if (n.zone) {
    const z = world.zones[n.zone - 1];
    const r = n.radius * ECHO;
    if (r < 3) return;
    emitNoise(world, z.anchor.x, z.anchor.y, r, n.kind, n.sourceId, true);
    world.zones.forEach((o, i) => {
      if (i + 1 !== n.zone && o.building === z.building) emitNoise(world, o.x + o.w / 2, o.y + o.h / 2, r, n.kind, n.sourceId, true);
    });
    return;
  }
  for (const p of world.portals) {
    if (p.zone !== 0 || closedManhole(world, p)) continue;
    const r = (n.radius - Math.hypot(p.ax - n.x, p.ay - n.y)) * ECHO;
    if (r < 3) continue;
    const q = world.portals[p.link];
    emitNoise(world, q.ax, q.ay, r, n.kind, n.sourceId, true);
  }
}
export function canHear(world, n, x, y, mul = 1, max = Infinity) {
  if ((n.zone ?? 0) !== zoneOf(world, x, y)) return false;
  const r = Math.min(n.radius * mul, max);
  const d = Math.hypot(x - n.x, y - n.y);
  if (d > r) return false;
  if (d <= r * 0.5) return true;
  return lineClear(world.map, SOUNDPROOF, n.x, n.y, x, y);
}
export const PLAYER_HEARING = { step: 2, door: 1.5, reload: 1.5, search: 1.5, swing: 1.5, meleeHit: 1.5, impact: 1.3, bark: 1.6, groan: 1.5, roar: 1.5, shriek: 1.5 };
export function playerHearMul(kind) {
  return PLAYER_HEARING[kind] ?? 1;
}
export const QUIET_SHOT = 6;
export const QUIET_FUZZ = { angle: (35 * Math.PI) / 180, dist: [0.5, 1] };
export const DEATH_THUD = 8;
export function pruneNoises(world) {
  const cutoff = world.time - 0.5;
  let k = 0;
  for (const n of world.noises) if (n.time >= cutoff) world.noises[k++] = n;
  world.noises.length = k;
}
export function stepNoise(world, e, moved, radius) {
  if (radius <= 0 || moved <= 0) return;
  e.stepAcc = (e.stepAcc || 0) + moved;
  if (e.stepAcc >= NOISE.stride) {
    e.stepAcc -= NOISE.stride;
    const n = emitNoise(world, e.x, e.y, radius, 'step', e.id);
    if (e.crouching) n.crouch = true;
  }
}
