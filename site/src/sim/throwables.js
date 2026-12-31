import { damageBarrier, SANDBAG } from './cover.js';
import { carAlarmBlast } from './trainmapfx.js';
import { THROWABLES, ITEMS, WEAPONS } from '../data/items.js';
import { MAX_THROWABLES } from '../config.js';
import { BLOCK_INFO, B, BULLETPROOF, OPAQUE, F } from './tiles.js';
import { castRayMask, lineClear, angleDiff, rayCircle } from './visibility.js';
import { emitNoise } from './noise.js';
import { applyDamage, dealDamage } from './combat.js';
import { consumeOne } from './inventory.js';
import { say } from './voice.js';
import { glassNear } from './glass.js';
import { ammoCarBlast } from './trainammo.js';
import { trapBlast } from './traintraps.js';
export const THROW_RANGE = 14;
export const THROW_SPEED = 13;
export const THROW_COOLDOWN = 0.8;
const MAX_SMOKES = 12;
const MAX_FIRES = 10;
export const BURN = { time: 3, dmg: 5 };
export const THROW_KINDS = ['frag', 'smoke', 'flash', 'molotov', 'decoy'];
const NONE_LEFT = { frag: '沒有手榴彈', smoke: '沒有煙霧彈', flash: '沒有閃光彈', molotov: '沒有汽油彈', decoy: '沒有誘餌娃娃、噪音罐' };
const THROW_BLOCK = Uint8Array.from(BLOCK_INFO, (b, i) => (
  i === B.WALL || i === B.WINDOW || i === B.DOOR || i === B.TREE || i === B.ROCK || i === B.WRECK || i === B.LOCKED ||
  i === B.EXIT || i === B.GENERATOR || i === B.COUNTER || i === B.CAVE || i === B.ROOF || i === B.VOID || i === B.ENTRANCE || i === B.STAIRS || i === B.BUYDOOR || i === B.WALLBUY || i === B.PERK || i === B.AMMOBOX || i === B.PAP || i === B.TURRETBOX || i === B.FLAMEBOX || i === B.TRAP ? 1 : 0
));
const ray = { dist: 0, tx: 0, ty: 0, hit: false };
export function throwableOf(p, kind) {
  return p.inv.find((it) => ITEMS[it.id] && ITEMS[it.id].cat === 'throw' && THROWABLES[it.id].kind === kind) ?? null;
}
export function throwLanding(world, x, y, tx, ty) {
  let dx = tx - x;
  let dy = ty - y;
  const d = Math.hypot(dx, dy);
  if (d < 1e-3) return { x, y };
  dx /= d;
  dy /= d;
  const dist = Math.min(THROW_RANGE, Math.max(1, d));
  const r = castRayMask(world.map, THROW_BLOCK, x, y, dx, dy, dist, ray);
  const go = r.hit && r.dist < dist ? Math.max(0, r.dist - 0.2) : dist;
  return { x: x + dx * go, y: y + dy * go };
}
export function throwItem(world, p, kind, aimX, aimY) {
  if (world.safehouse || p.dead || p.result || (p.throwCd ?? 0) > 0 || p.swing) return false;
  if (world.throwables.length >= MAX_THROWABLES) return false;
  const it = throwableOf(p, kind);
  if (!it) {
    world.events.push({ type: 'notice', id: p.id, text: NONE_LEFT[kind] ?? '沒有這種東西' });
    return false;
  }
  const def = THROWABLES[it.id];
  consumeOne(p, it.uid);
  p.throwCd = THROW_COOLDOWN;
  p.using = null;
  p.reloadT = 0;
  let dx = Number.isFinite(aimX) ? aimX - p.x : Math.cos(p.angle);
  let dy = Number.isFinite(aimY) ? aimY - p.y : Math.sin(p.angle);
  let d = Math.hypot(dx, dy);
  if (d < 1e-3) {
    dx = Math.cos(p.angle);
    dy = Math.sin(p.angle);
    d = 1;
  }
  const dist = Math.min(THROW_RANGE, Math.max(1, d));
  world.throwables.push({
    id: world.nextThrowId++, item: it.id, kind: def.kind, owner: p.id, ownerName: p.name,
    x: p.x, y: p.y, px: p.x, py: p.y, dx: dx / d, dy: dy / d, left: dist, t: 0, fuse: def.fuse, landed: false,
    ox: p.x, oy: p.y,
  });
  emitNoise(world, p.x, p.y, 3, 'swing', p.id);
  world.events.push({ type: 'throw', id: p.id, x: p.x, y: p.y, kind: def.kind });
  return true;
}
export function updateThrowables(world, dt) {
  for (const g of world.throwables) {
    g.px = g.x;
    g.py = g.y;
    g.t += dt;
    if (!g.landed) {
      const step = Math.min((g.speed ?? THROW_SPEED) * dt, g.left);
      const r = castRayMask(world.map, THROW_BLOCK, g.x, g.y, g.dx, g.dy, step + 0.15, ray);
      const wall = r.hit && r.dist < step + 0.15 ? r.dist : Infinity;
      const body = g.shell ? shellBody(world, g, Math.min(step, wall)) : null;
      if (body) {
        g.x += g.dx * body.dist;
        g.y += g.dy * body.dist;
        g.traveled += body.dist;
        g.landed = true;
        g.hitId = body.e.id;
      } else if (wall < Infinity) {
        const stop = Math.max(0, wall - 0.2);
        g.x += g.dx * stop;
        g.y += g.dy * stop;
        if (g.shell) g.traveled += stop;
        g.landed = true;
        if (!g.shell) world.events.push({ type: 'land', x: g.x, y: g.y, kind: g.kind });
      } else {
        g.x += g.dx * step;
        g.y += g.dy * step;
        g.left -= step;
        if (g.shell) g.traveled += step;
        if (g.left <= 1e-6) {
          g.landed = true;
          if (!g.shell) world.events.push({ type: 'land', x: g.x, y: g.y, kind: g.kind });
        }
      }
    }
    if (g.landed && !g.done && THROWABLES[g.item]?.lure && world.time >= (g.lureT ?? 0)) {
      g.lureT = world.time + 1;
      emitNoise(world, g.x, g.y, THROWABLES[g.item].noise, 'decoy', g.owner);
    }
    if (g.shell) {
      if (g.landed || g.t >= g.fuse) shellHit(world, g);
    } else if (g.t >= g.fuse || (g.landed && THROWABLES[g.item].impact)) detonate(world, g);
  }
  world.throwables = world.throwables.filter((g) => !g.done);
  for (const s of world.smokes) s.t += dt;
  world.smokes = world.smokes.filter((s) => s.t < s.dur);
  updateFires(world, dt);
  updateBurning(world, dt);
}
function detonate(world, g) {
  g.done = true;
  const def = THROWABLES[g.item];
  if (def.lure) return;
  if (def.kind === 'flash') return flashBang(world, g, def);
  if (def.kind === 'molotov') return ignite(world, g, def);
  if (def.kind === 'smoke') {
    if (world.smokes.length >= MAX_SMOKES) world.smokes.shift();
    world.smokes.push({ x: g.x, y: g.y, t: 0, dur: def.duration, radius: def.radius });
    emitNoise(world, g.x, g.y, 10, 'smoke', g.owner);
    world.events.push({ type: 'smoke', x: g.x, y: g.y });
    return;
  }
  explode(world, g, def, def);
}
export function turretBlast(world, x, y, b, name) {
  explode(world, { x, y, owner: -1, ownerName: name, ownerKind: 'player', turret: true }, b, { name, rarity: 'common' });
}
function explode(world, g, b, def) {
  if (world.zm?.train && !g.energy) carAlarmBlast(world, g.x, g.y, b.radius ?? 4);
  emitNoise(world, g.x, g.y, b.noise, g.energy ? 'impact' : 'explosion', g.owner);
  world.events.push({ type: g.energy ? 'zap' : 'explode', x: g.x, y: g.y, radius: b.radius });
  if (world.zm?.train && !g.energy) trapBlast(world, g.x, g.y, b.radius ?? 3);
  if (world.zm?.train && !g.energy && !g.turret) ammoCarBlast(world, g.x, g.y);
  const source = world.byId.get(g.owner) ?? { id: g.owner, kind: g.ownerKind ?? 'player', name: g.ownerName || '玩家', x: g.x, y: g.y };
  const blast = { ...source, x: g.x, y: g.y, ...(g.turret ? { turret: true } : {}) };
  if (world.hs && !g.energy) glassNear(world, g.x, g.y, b.radius, g.owner);
  const r = Math.ceil(b.radius);
  for (let ty = Math.floor(g.y) - r; ty <= Math.floor(g.y) + r; ty++) {
    for (let tx = Math.floor(g.x) - r; tx <= Math.floor(g.x) + r; tx++) {
      const d = Math.hypot(tx + 0.5 - g.x, ty + 0.5 - g.y);
      if (d <= b.radius && !g.energy && !g.turret) damageBarrier(world, tx, ty, SANDBAG.blast * (1 - d / (b.radius + 1)));
    }
  }
  for (const e of world.entities.slice()) {
    if (e.dead || e.hp === undefined) continue;
    if (g.energy && e.id === g.owner) continue;
    if (g.turret && e.kind === 'player') continue;
    const d = Math.hypot(e.x - g.x, e.y - g.y);
    if (d > b.radius) continue;
    if (!lineClear(world.map, BULLETPROOF, g.x, g.y, e.x, e.y)) continue;
    const k = d < 1.2 ? 1 : 1 - (d - 1.2) / (b.radius - 1.2);
    const boss = b.boss !== undefined && (e.zboss || e.ot) ? b.boss : 1;
    applyDamage(world, e, b.damage * k * zombieBlast(world, g, e) * boss, b.pen, false, 1, { ...blast, id: source.id, kind: source.kind, name: source.name, hsMods: source.hsMods }, def, 2, 0, false, true);
  }
}
function zombieBlast(world, g, e) {
  return world.zm && e.horde && !g.energy ? world.zm.blastMul ?? 1 : 1;
}
function shellBody(world, g, maxD) {
  let best = null;
  for (const o of world.entities) {
    if (o.id === g.owner || o.dead || o.hp === undefined) continue;
    if (world.pve && o.kind === 'player' && world.byId.get(g.owner)?.kind !== 'npc') continue;
    if (g.turret && (o.kind === 'player' || o.tpass || o.tally)) continue;
    const r = o.radius ?? 0.3;
    const t = Math.hypot(o.x - g.x, o.y - g.y) < r ? 0 : rayCircle(g.x, g.y, g.dx, g.dy, o.x, o.y, r);
    if (t >= 0 && t <= maxD && (!best || t < best.dist)) best = { e: o, dist: t };
  }
  return best;
}
function shellHit(world, g) {
  g.done = true;
  const def = WEAPONS[g.weapon];
  const live = world.byId.get(g.owner);
  const source = live ? { ...live, x: g.ox, y: g.oy } : { id: g.owner, kind: g.ownerKind ?? 'player', name: g.ownerName || '玩家', x: g.ox, y: g.oy, ...(g.turret ? { turret: true } : {}) };
  const hit = g.hitId !== undefined ? world.byId.get(g.hitId) : null;
  const armed = g.traveled >= g.arm;
  if (hit && !hit.dead) applyDamage(world, hit, g.direct * (armed ? 1 : 0.5) * zombieBlast(world, g, hit) * (g.blast.boss !== undefined && (hit.zboss || hit.ot) ? g.blast.boss : 1), g.blast.pen, false, 1, source, g.turret ? { name: g.ownerName, rarity: 'common' } : def);
  if (!armed) {
    world.events.push({ type: 'land', x: g.x, y: g.y, kind: 'shell' });
    return;
  }
  explode(world, g, g.blast, g.turret ? { name: g.ownerName, rarity: 'common' } : def);
}
function flashBang(world, g, def) {
  emitNoise(world, g.x, g.y, def.noise, 'explosion', g.owner);
  world.events.push({ type: 'flash', x: g.x, y: g.y, radius: def.radius });
  for (const e of world.entities) {
    if (e.dead || (e.kind !== 'player' && e.kind !== 'npc') || e.tpass || e.tally) continue;
    const d = Math.hypot(e.x - g.x, e.y - g.y);
    if (d > def.radius) continue;
    if (d > 0.8 && (!lineClear(world.map, OPAQUE, g.x, g.y, e.x, e.y) || smokeBlocks(world, g.x, g.y, e.x, e.y))) continue;
    const near = d <= 2 ? 1 : 1 - 0.7 * ((d - 2) / (def.radius - 2));
    const off = d <= 0.8 ? 0 : Math.abs(angleDiff(Math.atan2(g.y - e.y, g.x - e.x), e.angle));
    const facing = off < Math.PI / 3 ? 1 : off < (Math.PI * 2) / 3 ? 0.75 : 0.45;
    const t = Math.round(def.blind * near * facing * 100) / 100;
    if (t < 0.3) continue;
    if (e.kind === 'player') {
      if (!e.blind || e.blind.t < t) e.blind = { t, max: t };
      world.events.push({ type: 'blinded', id: e.id, k: Math.min(1, t / def.blind) });
    } else {
      if (!((e.blindT ?? 0) > 0.3)) say(world, e, 'blind');
      e.blindT = Math.max(e.blindT ?? 0, t);
    }
  }
}
function ignite(world, g, def) {
  const floor = world.map.getFloor(Math.floor(g.x), Math.floor(g.y));
  if (floor === F.WATER) return;
  if (world.fires.length >= MAX_FIRES) world.fires.shift();
  world.fires.push({
    x: g.x, y: g.y, t: 0, dur: def.duration, radius: def.radius, tick: 0, item: g.item,
    owner: g.owner, ownerName: g.ownerName, ox: g.ox ?? g.x, oy: g.oy ?? g.y,
  });
  emitNoise(world, g.x, g.y, def.noise, 'explosion', g.owner);
  world.events.push({ type: 'ignite', x: g.x, y: g.y, radius: def.radius });
}
export function spawnFire(world, x, y, { radius, dur, owner, ownerName = '', loud = false, trap = false }) {
  if (world.map.getFloor(Math.floor(x), Math.floor(y)) === F.WATER) return;
  if (world.fires.length >= MAX_FIRES) world.fires.shift();
  world.fires.push({ x, y, t: 0, dur, radius, tick: 0, item: 'throw_molotov', owner, ownerName, ox: x, oy: y, ...(trap ? { trap: true } : {}) });
  if (loud) world.events.push({ type: 'ignite', x, y, radius });
}
function updateFires(world, dt) {
  if (!world.fires.length) return;
  for (const f of world.fires) {
    f.t += dt;
    f.tick += dt;
    if (f.tick < 1) continue;
    f.tick -= 1;
    const def = THROWABLES[f.item];
    const owner = world.byId.get(f.owner);
    const source = { id: f.owner, kind: owner ? owner.kind : 'player', name: owner ? owner.name : f.ownerName || '玩家', x: f.ox, y: f.oy, hsMods: owner?.hsMods, ...(f.trap ? { turret: true } : {}) };
    for (const e of world.entities.slice()) {
      if (e.dead || e.downed || e.result || e.hp === undefined || e.kind === 'target') continue;
      if (world.pve && e.kind === 'player' && source.kind === 'player' && e.id !== f.owner) continue;
      if (f.trap && e.kind === 'player') continue;
      if (Math.hypot(e.x - f.x, e.y - f.y) > f.radius + (e.radius ?? 0.3) * 0.5) continue;
      if (!lineClear(world.map, BULLETPROOF, f.x, f.y, e.x, e.y)) continue;
      dealDamage(world, e, def.damage, source, def, { fire: true, bleed: 0 });
      if (!e.dead && !e.downed && !e.fireImmune && !e.tpass && !e.tally) setBurn(world, e, f.item, source);
    }
  }
  world.fires = world.fires.filter((f) => f.t < f.dur);
}
function setBurn(world, e, item, source) {
  if (!e.burn) {
    world.events.push({ type: 'burnStart', id: e.id });
    say(world, e, 'burn');
  }
  e.burn = { t: BURN.time, tick: 0, item, src: { ...source } };
}
function updateBurning(world, dt) {
  for (const e of world.entities.slice()) {
    const b = e.burn;
    if (!b) continue;
    if (e.dead || e.downed || e.result) {
      e.burn = null;
      continue;
    }
    if (world.map.getFloor(Math.floor(e.x), Math.floor(e.y)) === F.WATER) {
      e.burn = null;
      world.events.push({ type: 'extinguish', id: e.id });
      continue;
    }
    if (inFire(world, e.x, e.y, (e.radius ?? 0.3) * 0.5)) continue;
    b.t -= dt;
    b.tick += dt;
    if (b.tick >= 1) {
      b.tick -= 1;
      dealDamage(world, e, b.dps ?? BURN.dmg, b.src, b.def ?? THROWABLES[b.item], { fire: true, bleed: 0 });
    }
    if (b.t <= 0 && e.burn === b) e.burn = null;
  }
}
export function inFire(world, x, y, pad = 0) {
  for (const f of world.fires ?? []) if (Math.hypot(x - f.x, y - f.y) <= f.radius + pad) return f;
  return null;
}
export function smokeRadius(s) {
  const grow = Math.max(0, Math.min(1, s.t / 2));
  const fade = Math.max(0, Math.min(1, (s.dur - s.t) / 4));
  return s.radius * (0.4 + 0.6 * grow) * (0.6 + 0.4 * fade);
}
export function smokeBlocks(world, x0, y0, x1, y1) {
  const list = world.smokes;
  if (!list || !list.length) return false;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len2 = dx * dx + dy * dy;
  for (const s of list) {
    const r = smokeRadius(s) * 0.85;
    if (s.t > s.dur - 1.5) continue;
    const t = len2 > 0 ? Math.max(0, Math.min(1, ((s.x - x0) * dx + (s.y - y0) * dy) / len2)) : 0;
    const cx = x0 + dx * t;
    const cy = y0 + dy * t;
    if (Math.hypot(s.x - cx, s.y - cy) < r) return true;
  }
  return false;
}
