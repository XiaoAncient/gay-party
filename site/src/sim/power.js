import { B } from './tiles.js';
import { emitNoise } from './noise.js';
import { SPECIALS } from '../data/specials.js';
export const BREAKER = { time: 3, range: 1.7, noise: 26, every: 0.8, done: 50 };
const VIEW_DARK = { dark: 0.2, lamp: SPECIALS.blackout.view, nvg: 1 };
const VIEW_LIT = { dark: SPECIALS.blackout.view, lamp: SPECIALS.blackout.view, nvg: 1 };
export function sewerPowered(world) {
  return (world.raid?.powerAt ?? -1) >= 0;
}
export function sewerView(world, light) {
  return (sewerPowered(world) ? VIEW_LIT : VIEW_DARK)[light] ?? VIEW_DARK.dark;
}
export function breakerHint(world) {
  const b = world.breaker;
  const z = world.zones?.find((q) => q.building === 'sewer');
  if (!b || !z) return '';
  const fx = (b.x + 0.5 - z.x) / z.w;
  const fy = (b.y + 0.5 - z.y) / z.h;
  const h = fx < 1 / 3 ? '西' : fx > 2 / 3 ? '東' : '';
  const v = fy < 0.5 ? '北' : '南';
  return h ? `${h}${v}邊` : `中間偏${v}`;
}
function stopPull(raid) {
  raid.pullId = null;
  raid.pull = 0;
}
const nearBreaker = (b, q) => Math.hypot(q.x - (b.x + 0.5), q.y - (b.y + 0.5)) <= BREAKER.range;
export function pullBreaker(world, p, held, dt) {
  const raid = world.raid;
  const b = world.breaker;
  if (!raid || !b || sewerPowered(world)) return;
  const near = held && !p.dead && !p.downed && nearBreaker(b, p);
  if (!near) {
    if (raid.pullId === p.id) stopPull(raid);
    return;
  }
  const other = raid.pullId !== null && raid.pullId !== p.id ? world.byId.get(raid.pullId) : null;
  if (other && !other.dead && !other.downed && nearBreaker(b, other)) return;
  if (raid.pullId !== p.id) {
    raid.pullId = p.id;
    raid.pull = 0;
    raid.pullAt = world.time;
    raid.pullNoise = 0;
  }
  if ((p.lastHitTime ?? -1) >= raid.pullAt) {
    stopPull(raid);
    world.events.push({ type: 'notice', id: p.id, text: '被打到了，電閘鬆開了' });
    return;
  }
  raid.pull += dt;
  raid.pullNoise -= dt;
  if (raid.pullNoise <= 0) {
    raid.pullNoise = BREAKER.every;
    emitNoise(world, b.x + 0.5, b.y + 0.5, BREAKER.noise, 'breaker', p.id);
  }
  if (raid.pull >= BREAKER.time) powerOn(world, p);
}
export function powerOn(world, p = null) {
  const raid = world.raid;
  if (!raid || sewerPowered(world)) return;
  raid.powerAt = world.time;
  stopPull(raid);
  const b = world.breaker;
  if (b) {
    world.map.setBlock(b.x, b.y, B.BREAKER_ON);
    emitNoise(world, b.x + 0.5, b.y + 0.5, BREAKER.done, 'breaker', p ? p.id : -1);
  }
  world.events.push({ type: 'powerOn', id: p ? p.id : -1 });
}
