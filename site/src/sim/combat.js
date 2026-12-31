import { WEAPONS, MELEE, AMMO, ITEMS, headshotChance, headshotMult } from '../data/items.js';
import { carAlarmHit } from './trainmapfx.js';
import { NOISE, MAX_THROWABLES } from '../config.js';
import { BULLETPROOF, REACH_BLOCK, B, BLOCK_INFO } from './tiles.js';
import { TMELEE_FX, BOLT_BACK, TM_MELEE } from '../data/trainmelee.js';
import { hordeHp } from './zombies.js';
import { unaware } from './trainblind.js';
import { glassAlong } from './glass.js';
import { sentryInPath, damageSentry } from './sentry.js';
import { castRayMask, rayCircle, lineClear, angleDiff } from './visibility.js';
import { emitNoise, QUIET_SHOT, QUIET_FUZZ, DEATH_THUD } from './noise.js';
import { bulletRay, damageBarrier } from './cover.js';
import { makeItem, addItem, pickAmmoType, takeAmmo, roomCount, bagRoom } from './inventory.js';
import { dropToGround, makeCorpseContainer, putInStash } from './containers.js';
import { BLEED_RATE } from './medical.js';
import { moveCircle } from './collision.js';
import { weaponStats, meleeStats, wearMul, bleedMul } from './stats.js';
import { ENEMIES } from '../data/enemies.js';
import { say, SAY } from './voice.js';
import { otDamage } from './overtime.js';
import { stimMul, hasStim } from './stims.js';
import { sameTeam } from './entity.js';
import { heistAbsorb, heistDowned, heistOut, heistPen, heistRevived } from './heist.js';
import { heistWallHit } from './stealth.js';
import { shieldBlocks } from './copspecial.js';
import { HEIST, TASER } from '../data/heist.js';
import { TM, TGUN, THUMAN, TBOLT } from '../data/train.js';
const DEG = Math.PI / 180;
const wallRay = { dist: 0, tx: 0, ty: 0, hit: false };
export function currentWeapon(e) {
  const inst = e.slot === 0 || e.slot === 1 ? e.weapons[e.slot] : null;
  return inst ? { inst, def: weaponStats(inst) } : null;
}
export function currentMelee(e) {
  return e.slot === 2 && e.melee ? { inst: e.melee, def: meleeStats(e.melee) } : null;
}
export function updateWeaponTimers(world, e, dt) {
  if (e.fireCd > 0) e.fireCd -= dt;
  if (e.swing) updateSwing(world, e, dt);
  e.bloom = Math.max(0, e.bloom - dt * 14);
  if (e.reloadT > 0) {
    e.reloadT -= dt;
    if (e.reloadT <= 0) finishReload(world, e);
  }
}
export function startReload(world, e, forceType) {
  const cw = currentWeapon(e);
  if (!cw || e.reloadT > 0 || e.using) return false;
  const { inst, def } = cw;
  let type = forceType;
  if (!type) {
    type = pickAmmoType(e, def.caliber, inst.ammoId);
    if (type && type !== inst.ammoId && inst.mag > 0) {
      world.events.push({ type: 'notice', id: e.id, text: '沒有同種子彈了，按 T 換子彈' });
      return false;
    }
  }
  if (!type || !AMMO[type] || AMMO[type].caliber !== def.caliber) return false;
  if (world.safehouse && !e.infiniteAmmo && type !== inst.ammoId && inst.mag > 0 && magRoom(world, e, inst) < inst.mag) {
    world.events.push({ type: 'notice', id: e.id, text: '背包和倉庫都滿了，換不了子彈' });
    return false;
  }
  if (!e.infiniteAmmo && !e.inv.some((s) => s.id === type)) return false;
  if (inst.mag >= def.mag && type === inst.ammoId) return false;
  e.reloadT = def.reload * (e.reloadMul ?? 1) * stimMul(e, 'reload');
  e.reloadSlot = e.slot;
  e.reloadAmmo = type;
  emitNoise(world, e.x, e.y, NOISE.reload, 'reload', e.id);
  return true;
}
function finishReload(world, e) {
  e.reloadT = 0;
  const inst = e.weapons[e.reloadSlot];
  if (!inst) return;
  if (e.kind === 'player') world.events.push({ type: 'reloaded', id: e.id });
  const def = weaponStats(inst);
  const type = e.reloadAmmo;
  if (e.infiniteAmmo) {
    inst.mag = def.mag;
    inst.ammoId = type;
    return;
  }
  if (type !== inst.ammoId) {
    const oldType = inst.ammoId;
    const oldCount = inst.mag;
    inst.ammoId = type;
    inst.mag = takeAmmo(e, type, def.mag);
    if (oldCount > 0) {
      const back = makeItem(world, oldType, oldCount);
      back.n = oldCount;
      if (addItem(world, e, back) > 0) {
        if (world.safehouse && world.stash && putInStash(world.stash, back)) return;
        if (world.safehouse) world.events.push({ type: 'notice', id: e.id, text: '背包和倉庫都滿了，退下來的子彈放在地上' });
        dropToGround(world, e.x, e.y, back);
      }
    }
    return;
  }
  inst.mag += takeAmmo(e, type, def.mag - inst.mag);
}
function magRoom(world, e, inst) {
  let room = bagRoom(e, inst.ammoId);
  if (world.stash) room += roomCount(world.stash.items, world.stash.capacity, inst.ammoId);
  return room;
}
export function switchWeapon(e, slot) {
  const has = slot === 2 ? e.melee : e.weapons[slot];
  if (slot === e.slot || !has) return false;
  e.reloadT = 0;
  e.swing = null;
  tmCancel(e);
  e.slot = slot;
  e.fireCd = Math.max(e.fireCd, slot === 2 ? 0.2 : 0.35);
  return true;
}
export function swapHolster(e) {
  const back = e.weapons[2];
  if (!back) return false;
  const i = e.slot === 1 ? 1 : 0;
  e.weapons[2] = e.weapons[i] ?? null;
  e.weapons[i] = back;
  e.slot = i;
  e.reloadT = 0;
  e.swing = null;
  tmCancel(e);
  e.fireCd = Math.max(e.fireCd, 0.35);
  return true;
}
export function tmCancel(e) {
  const T = e.tm;
  if (!T) return;
  const a = T.act;
  if (a && a.kind === 'attack' && !a.pending) T.lock = Math.max(T.lock ?? 0, a.windup + a.strike + a.recover - a.t);
  T.act = null;
  T.hold = null;
  T.queued = null;
  T.lunge = null;
  T.hs = 0;
}
export function startSwing(world, e) {
  const cm = currentMelee(e);
  if (!cm || e.swing || e.fireCd > 0) return false;
  e.swing = { weapon: cm.inst.id, t: 0, struck: false, def: cm.def };
  e.fireCd = cm.def.windup + cm.def.recover;
  const n = emitNoise(world, e.x, e.y, cm.def.noise, 'swing', e.id);
  if (e.crouching) n.crouch = true;
  world.events.push({ type: 'swing', id: e.id, weapon: cm.inst.id, x: e.x, y: e.y, angle: e.angle });
  return true;
}
function updateSwing(world, e, dt) {
  const s = e.swing;
  const def = s.def ?? MELEE[s.weapon];
  s.t += dt;
  if (!s.struck && s.t >= def.windup) {
    s.struck = true;
    strike(world, e, def);
  }
  if (s.t >= def.windup + def.recover) e.swing = null;
}
const BOARD_MASK = Uint8Array.from(BLOCK_INFO, (_, i) => (i >= B.BOARDS_0 && i <= B.BOARDS_6 ? 1 : 0));
export function throughBoards(map, e, o) {
  const dx = o.x - e.x;
  const dy = o.y - e.y;
  const d = Math.hypot(dx, dy);
  return d > 1e-6 && castRayMask(map, BOARD_MASK, e.x, e.y, dx / d, dy / d, d).hit;
}
function strike(world, e, def) {
  const reach = e.radius + def.reach;
  const half = ((def.arc / 2) * Math.PI) / 180;
  const train = Boolean(world.zm?.train);
  const hits = [];
  for (const o of world.entities) {
    if (o === e || o.dead || o.hp === undefined) continue;
    if ((world.zm || world.pve) && o.kind === 'player') continue;
    const dx = o.x - e.x;
    const dy = o.y - e.y;
    const d = Math.hypot(dx, dy);
    const dd = train && o.horde && d - o.radius > reach && throughBoards(world.map, e, o) ? d - TMELEE_FX.window : d;
    if (dd - o.radius > reach) continue;
    const limit = d < e.radius + o.radius + 0.3 ? Math.max(half, (75 * Math.PI) / 180) : half;
    if (Math.abs(angleDiff(Math.atan2(dy, dx), e.angle)) > limit) continue;
    if (!lineClear(world.map, REACH_BLOCK, e.x, e.y, o.x, o.y)) continue;
    hits.push({ o, d: dd });
  }
  hits.sort((a, b) => a.d - b.d);
  const targets = hits.slice(0, Math.max(1, def.cleave ?? 1)).map((h) => h.o);
  world.events.push({ type: 'slash', id: e.id, weapon: e.swing.weapon, x: e.x, y: e.y, angle: e.angle, reach, hit: targets.length > 0 });
  if (!targets.length) return;
  emitNoise(world, targets[0].x, targets[0].y, NOISE.meleeHit, 'meleeHit', e.id);
  for (const target of targets) {
    if (target.dead) continue;
    const crit = isBackstab(world, e, target);
    const mult = crit ? (ENEMIES[target.type]?.boss ? BACKSTAB.boss : def.sneak ?? BACKSTAB.mult) : 1;
    dealDamage(world, target, def.damage * mult, e, def, { melee: true, bleed: def.bleed, crit });
    meleeFx(world, e, target, def);
  }
}
function meleeFx(world, e, t, def) {
  if (!world.zm || !t.horde || t.dead) return;
  const F = TMELEE_FX;
  const boss = Boolean(t.zboss || t.ot || ENEMIES[t.type]?.boss);
  const now = world.time;
  if (def.knock > 0 && !boss) {
    const dx = t.x - e.x;
    const dy = t.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const w = t.zstate === 'climb' ? world.zm.windows[t.win] : null;
    if (w) {
      t.zstate = 'out';
      t.x = w.ax;
      t.y = w.ay;
    }
    moveCircle(world.map, t, (dx / d) * def.knock, (dy / d) * def.knock, t.radius);
    t.bite = null;
    t.zstunUntil = Math.max(t.zstunUntil ?? 0, now + F.knockStun + (def.weight ? F.weightStun : 0));
  }
  if (def.stun > 0 && !boss) {
    t.zstunUntil = Math.max(t.zstunUntil ?? 0, now + def.stun);
    t.bite = null;
  }
  if (def.burn > 0 && !t.fireImmune && world.rng.float() < def.burn) {
    t.burn = { t: F.burn.t, tick: t.burn?.tick ?? 0, item: null, src: { id: e.id, kind: e.kind, name: e.name, x: e.x, y: e.y }, dps: Math.max(F.burn.min, hordeHp(world) * F.burn.dps) * (boss ? F.burn.boss : 1), def };
  }
  if (def.slow > 0) {
    t.zslowUntil = now + def.slow;
    t.zslowMul = boss ? F.slow.boss : F.slow.mul;
  }
}
export const BACKSTAB = { mult: 3, boss: 2, calm: 12 };
const AWARE_STATES = new Set(['combat', 'chase', 'hunt', 'lurk', 'hold']);
export function isBackstab(world, e, t) {
  if (t && !t.dead && e.kind === 'player' && t.horde && unaware(t)) return true;
  if (!t || t.kind !== 'npc' || t.dead || e.kind !== 'player') return false;
  if (AWARE_STATES.has(t.state) || (t.awareness ?? 0) >= 1) return false;
  if ((t.lastHitTime ?? -1) >= 0 && world.time - t.lastHitTime < 2) return false;
  if (t.alertAt !== undefined && world.time - t.alertAt < BACKSTAB.calm) return false;
  return Math.abs(angleDiff(Math.atan2(e.y - t.y, e.x - t.x), t.angle)) > Math.PI / 2;
}
function gauss(rng) {
  return (rng.float() + rng.float() + rng.float() - 1.5) / 0.5;
}
export const CROUCH = { spread: 0.75, recoil: 0.8, move: 0.5 };
const RIFLE_TYPES = new Set(['rifle', 'lmg', 'sniper']);
export function currentSpread(e, def, aiming, moving) {
  const c = e.crouching ? CROUCH : null;
  const move = moving ? (aiming ? 1 : 2.5) * (c ? c.move : 1) : 0;
  const arm = e.fracture?.arm && !hasStim(e, 'bone') ? FRACTURE.armSpread : 1;
  return ((aiming ? def.aimSpread : def.spread) * (c ? c.spread : 1) + e.bloom + move + (e.aimError || 0)) * arm * stimMul(e, 'spread') * (e.hsSpread && RIFLE_TYPES.has(def.type) ? e.hsSpread : 1) * (e.hsTased ? TASER.spread : 1);
}
export function fire(world, e, angle, aiming, moving) {
  const cw = currentWeapon(e);
  if (!cw || e.fireCd > 0 || e.reloadT > 0) return false;
  const { inst, def } = cw;
  if (inst.mag <= 0) {
    e.fireCd = 0.25;
    world.events.push({ type: 'dryfire', id: e.id });
    startReload(world, e);
    return false;
  }
  if (def.launcher) {
    if (world.safehouse) {
      e.fireCd = 0.5;
      world.events.push({ type: 'notice', id: e.id, text: '安全屋裡不能開榴彈發射器' });
      return false;
    }
    if (world.throwables.length >= MAX_THROWABLES) return false;
  }
  if (!world.safehouse) inst.mag--;
  e.lastGun = inst.id;
  e.fireCd = (60 / def.rpm) * (e.fireMul ?? 1);
  const spread = currentSpread(e, def, aiming, moving) * (AMMO[inst.ammoId].spreadMul ?? 1);
  e.bloom = Math.min(12, e.bloom + def.recoil * (e.crouching ? CROUCH.recoil : 1));
  const ammo = AMMO[inst.ammoId];
  const pellets = ammo.pellets ?? def.pellets;
  const hs = headshotChance(def, aiming, pellets) + (e.hsMods?.headshot ?? 0);
  const shot = pellets > 1 ? (world.shotSeq = (world.shotSeq ?? 0) + 1) : 0;
  const quiet = Boolean(def.sup) || def.noise <= QUIET_SHOT;
  if (def.launcher) launchShell(world, e, angle + gauss(world.rng) * spread * 0.5 * DEG, inst, def, ammo);
  else if (def.cone) coneBlast(world, e, angle, def, ammo);
  else if (def.chain) chainZap(world, e, angle, def, ammo);
  else for (let i = 0; i < pellets; i++) {
    const a = angle + gauss(world.rng) * spread * 0.5 * DEG;
    world.bullets.push({
      x: e.x, y: e.y, px: e.x, py: e.y,
      dx: Math.cos(a), dy: Math.sin(a),
      speed: def.speed, left: def.range, traveled: 0,
      shooter: e.id, shooterName: e.name, shooterKind: e.kind, weapon: inst.id, pen: ammo.pen + (def.penBonus ?? 0) + (e.hsMods ? heistPen(e, def) : 0), dmgMul: ammo.dmgMul, hs, pellets, dmg: def.damage, shot, quiet,
      tier: ammo.tier ?? 0, cal: ammo.caliber, ammoId: inst.ammoId,
      pierce: def.pierce ?? 0,
      ox: e.x, oy: e.y,
      aim: e.kind === 'player' && e.aimPt ? e.aimPt : null,
      aimed: Boolean(aiming),
    });
  }
  emitNoise(world, e.x, e.y, def.noise, 'gun', e.id);
  world.events.push({
    type: 'muzzle', id: e.id, weapon: inst.id, angle, sx: e.x, sy: e.y, bow: def.type === 'bow', noise: def.noise, sup: Boolean(def.sup),
    x: e.x + Math.cos(angle) * 0.6, y: e.y + Math.sin(angle) * 0.6,
  });
  return true;
}
function launchShell(world, e, a, inst, def, ammo) {
  const aim = e.kind === 'player' ? e.aimPt : null;
  const want = aim && Number.isFinite(aim.x) && Number.isFinite(aim.y) ? Math.hypot(aim.x - e.x, aim.y - e.y) : def.range;
  world.throwables.push({
    id: world.nextThrowId++, shell: true, kind: 'shell', item: inst.ammoId, weapon: inst.id,
    owner: e.id, ownerName: e.name, ownerKind: e.kind,
    x: e.x, y: e.y, px: e.x, py: e.y, dx: Math.cos(a), dy: Math.sin(a),
    left: Math.min(def.range, Math.max(1, want)), traveled: 0, speed: def.speed, arm: def.arm, direct: def.direct * ammo.dmgMul,
    t: 0, fuse: 10, landed: false, ox: e.x, oy: e.y,
    blast: { radius: def.blastRadius, damage: def.damage * ammo.dmgMul, pen: ammo.pen + (def.penBonus ?? 0), noise: def.blastNoise },
  });
  if (def.energy) Object.assign(world.throwables[world.throwables.length - 1], { kind: 'ray', energy: true });
}
function coneBlast(world, e, angle, def, ammo) {
  const C = def.cone;
  const half = (C.half * Math.PI) / 180;
  for (const o of world.entities.slice()) {
    if (o === e || o.dead || o.hp === undefined || o.kind !== 'npc') continue;
    const dx = o.x - e.x;
    const dy = o.y - e.y;
    const d = Math.hypot(dx, dy);
    if (d < 1e-3 || d > C.range + (o.radius ?? 0.3)) continue;
    if (Math.abs(angleDiff(Math.atan2(dy, dx), angle)) > half) continue;
    if (!lineClear(world.map, BULLETPROOF, e.x, e.y, o.x, o.y)) continue;
    const k = 1 - 0.4 * Math.min(1, d / C.range);
    applyDamage(world, o, def.damage * ammo.dmgMul * k, ammo.pen + (def.penBonus ?? 0), false, 1, e, def);
    if (!o.dead && !o.zboss) moveCircle(world.map, o, (dx / d) * C.push * k, (dy / d) * C.push * k, o.radius ?? 0.3);
  }
  world.events.push({ type: 'zblast', id: e.id, x: e.x, y: e.y, angle });
}
function chainZap(world, e, angle, def, ammo) {
  const C = def.chain;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const wall = castRayMask(world.map, BULLETPROOF, e.x, e.y, dx, dy, C.range, wallRay);
  let cur = null;
  let best = wall.dist;
  for (const o of world.entities) {
    if (o === e || o.dead || o.hp === undefined || o.kind !== 'npc') continue;
    const t = rayCircle(e.x, e.y, dx, dy, o.x, o.y, (o.radius ?? 0.3) + 0.25);
    if (t >= 0 && t < best) {
      best = t;
      cur = o;
    }
  }
  const pts = [[e.x + dx * 0.6, e.y + dy * 0.6]];
  if (!cur) pts.push([e.x + dx * best, e.y + dy * best]);
  const hit = new Set();
  let dmg = def.damage * ammo.dmgMul;
  while (cur && hit.size < C.max) {
    hit.add(cur);
    pts.push([cur.x, cur.y]);
    applyDamage(world, cur, dmg, ammo.pen + (def.penBonus ?? 0), false, 1, e, def);
    dmg *= C.falloff;
    let next = null;
    let nd = C.jump;
    for (const o of world.entities) {
      if (hit.has(o) || o === e || o.dead || o.hp === undefined || o.kind !== 'npc') continue;
      const d = Math.hypot(o.x - cur.x, o.y - cur.y);
      if (d < nd && lineClear(world.map, BULLETPROOF, cur.x, cur.y, o.x, o.y)) {
        nd = d;
        next = o;
      }
    }
    cur = next;
  }
  world.events.push({ type: 'zchain', id: e.id, pts, x: e.x, y: e.y });
}
export function traceShot(world, shooter, angle, maxDist) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const wall = castRayMask(world.map, BULLETPROOF, shooter.x, shooter.y, dx, dy, maxDist, wallRay);
  let dist = wall.dist;
  let target = null;
  for (const o of world.entities) {
    if (o === shooter || o.dead || o.hp === undefined) continue;
    const t = rayCircle(shooter.x, shooter.y, dx, dy, o.x, o.y, o.radius);
    if (t >= 0 && t < dist) {
      dist = t;
      target = o;
    }
  }
  return { dx, dy, dist, target, hitWall: !target && wall.hit };
}
export function updateBullets(world, dt) {
  let k = 0;
  for (const b of world.bullets) {
    b.px = b.x;
    b.py = b.y;
    if (stepBullet(world, b, dt)) world.bullets[k++] = b;
    else if (b.cal === 'bolt' && world.zm?.train && ITEMS[b.ammoId] && world.rng.float() < BOLT_BACK) dropBolt(world, b);
    else if (b.tbolt && world.zm?.train && world.rng.float() < BOLT_BACK) ballistaBolt(world, b);
  }
  world.bullets.length = k;
}
function dropBolt(world, b) {
  let x = b.x;
  let y = b.y;
  for (let i = 0; i < 4 && world.map.getBlock(Math.floor(x), Math.floor(y)) !== 0; i++) {
    x -= b.dx * 0.35;
    y -= b.dy * 0.35;
  }
  if (world.map.getBlock(Math.floor(x), Math.floor(y)) !== 0) return;
  dropToGround(world, x, y, makeItem(world, b.ammoId, 1));
}
function ballistaBolt(world, b) {
  let x = b.x;
  let y = b.y;
  for (let i = 0; i < 4 && world.map.isSolid(Math.floor(x), Math.floor(y)); i++) {
    x -= b.dx * 0.35;
    y -= b.dy * 0.35;
  }
  const drops = world.zm.drops;
  if (world.map.isSolid(Math.floor(x), Math.floor(y))) return;
  if (drops.filter((d) => d.kind === 'tbolt').length >= TBOLT.max) drops.splice(drops.findIndex((d) => d.kind === 'tbolt'), 1);
  drops.push({ kind: 'tbolt', x, y, t: TBOLT.life, n: 1 });
  world.events.push({ type: 'zdrop', kind: 'tbolt', x, y, quiet: true });
}
function stepBullet(world, b, dt) {
  return flyBullet(world, b, Math.min(b.speed * dt, b.left));
}
export const PIERCE = { falloff: 0.8 };
function flyBullet(world, b, step) {
  const wall = bulletRay(world, b, step);
  let dist = wall.hit ? wall.dist : step;
  let target = null;
  for (const o of world.entities) {
    if (o.id === b.shooter || o.dead || o.hp === undefined || o.tpass || o.tally || b.through?.includes(o.id)) continue;
    if ((world.zm || world.hs) && o.kind === 'player' && b.shooterKind === 'player' && (!(world.zm?.ot?.ff > 0) || (b.turret && world.zm?.train))) continue;
    if (world.hs && o.kind === 'npc' && b.shooterKind === 'npc') continue;
    if (world.zm?.train && o.traid && b.shooterKind === 'npc') continue;
    const t = Math.hypot(o.x - b.x, o.y - b.y) < o.radius ? 0 : rayCircle(b.x, b.y, b.dx, b.dy, o.x, o.y, o.radius);
    if (t >= 0 && t < dist) {
      dist = t;
      target = o;
    }
  }
  const sentry = world.hs ? sentryInPath(world, b, dist, target) : null;
  if (sentry) {
    dist = sentry.t;
    target = null;
  }
  if (world.hs) glassAlong(world, b.x, b.y, b.dx, b.dy, dist, b.shooter);
  b.x += b.dx * dist;
  b.y += b.dy * dist;
  b.traveled += dist;
  if (sentry) {
    damageSentry(world, sentry.k, (b.dmg ?? WEAPONS[b.weapon]?.damage ?? 10) * (b.dmgMul ?? 1));
    emitNoise(world, b.x, b.y, NOISE.impact, 'impact', b.shooter);
    world.events.push({ type: 'bulletEnd', x: b.x, y: b.y, hit: 'wall' });
    return false;
  }
  if (target) {
    if (target.hsSpec === 'shield' && shieldBlocks(target, b)) {
      world.events.push({ type: 'hsShield', x: b.x, y: b.y });
      emitNoise(world, b.x, b.y, NOISE.impact, 'impact', b.shooter);
      return false;
    }
    hitWithBullet(world, b, target);
    world.events.push({ type: 'bulletEnd', x: b.x, y: b.y, hit: 'body' });
    if (!(b.pierce > 0) || target.kind !== 'npc') return false;
    b.pierce--;
    (b.through ??= []).push(target.id);
    b.dmgMul *= PIERCE.falloff;
    b.left -= dist;
    return b.left > 1e-6 && flyBullet(world, b, Math.min(step - dist, b.left));
  }
  if (wall.hit) {
    if (world.hs) heistWallHit(world, wall.tx, wall.ty, b.dx, b.dy);
    if (wall.barrier) damageBarrier(world, wall.tx, wall.ty, (b.dmg ?? 10) * (b.dmgMul ?? 1));
    if (world.zm?.train) carAlarmHit(world, wall.tx, wall.ty);
    emitNoise(world, b.x, b.y, NOISE.impact, 'impact', b.shooter);
    world.events.push({ type: 'bulletEnd', x: b.x, y: b.y, hit: 'wall' });
    return false;
  }
  b.left -= step;
  return b.left > 1e-6;
}
export function riotShield(target, b) {
  const S = target.type === 'zriot' && !target.dead ? ENEMIES.zriot.shield : null;
  if (!S || (b.pellets ?? 1) > 1 || (b.pen ?? 0) >= S.pen) return null;
  return Math.abs(angleDiff(Math.atan2(-b.dy, -b.dx), target.angle)) <= (S.arc * Math.PI) / 360 ? S : null;
}
function hitWithBullet(world, b, target) {
  const def = WEAPONS[b.weapon];
  let dmg = (b.dmg ?? def.damage) * b.dmgMul;
  if (b.pellets > 1 && b.traveled > def.range * 0.5) dmg *= 1 - 0.5 * ((b.traveled - def.range * 0.5) / (def.range * 0.5));
  let headshot = !target.noHead && world.rng.float() < b.hs + (target.headWeak || 0);
  const live = world.byId.get(b.shooter);
  const from = { x: b.ox ?? b.x - b.dx, y: b.oy ?? b.y - b.dy };
  const source = live ? { ...live, ...from } : { id: b.shooter, kind: b.shooterKind ?? 'player', name: b.shooterName || '玩家', ...from };
  if (b.turret) source.turret = true;
  if (b.bossMul && (target.zboss || target.ot)) dmg *= b.bossMul;
  const riot = riotShield(target, b);
  if (riot) {
    dmg *= riot.front;
    headshot = false;
    world.events.push({ type: 'hsShield', x: target.x + Math.cos(target.angle) * 0.4, y: target.y + Math.sin(target.angle) * 0.4 });
  }
  let mult = headshot ? headshotMult(def) : 1;
  if (world.zm?.train && target.horde && !riot && !b.turret && (b.shooterKind ?? 'player') === 'player' && trainOneShot(world, b, target, def)) {
    headshot = true;
    if (TGUN.tough.includes(target.type)) mult = TGUN.toughMul;
    else {
      dmg = Math.max(target.hp + 1, target.maxHp * 1.2);
      mult = 1;
    }
  }
  applyDamage(world, target, dmg, b.pen, headshot, mult, source, def, 1 / (b.pellets || 1), b.shot || 0, b.quiet === true);
  if (b.ignite && target.horde && !target.dead && !target.fireImmune) {
    const I = b.ignite;
    target.burn = { t: I.t, tick: target.burn?.tick ?? 0, item: null, src: source, dps: I.dps * (target.zboss || target.ot ? I.boss : 1), def: IGNITE_DEF };
  }
}
const IGNITE_DEF = { name: '燃燒彈', rarity: 'common' };
export function trainOneShot(world, b, target, def) {
  if (target.zboss || target.ot || target.dead || !def) return false;
  let c;
  if ((b.pellets ?? 1) > 1) {
    if (b.shot && target.tOneShot === b.shot) return false;
    target.tOneShot = b.shot;
    const d = Math.hypot((b.ox ?? b.x) - target.x, (b.oy ?? b.y) - target.y);
    c = TGUN.shotgun.chance[d <= TGUN.shotgun.near ? 0 : 1];
  } else c = (TGUN.oneShot[b.weapon] ?? TGUN.other)[b.aimed ? 1 : 0];
  return world.rng.float() < c;
}
const ARMOR_TABLE = [
  { min: 1, factor: 0.9, wear: 0.6, base: 0.3 },
  { min: 0, factor: 0.6, wear: 0.6, base: 0.3 },
  { min: -1, factor: 0.25, wear: 0.4, base: 0.3 },
  { min: -2, factor: 0, flat: 1, wear: 0.06, base: 0.25 },
  { min: -Infinity, factor: 0, bounce: true, wear: 0.03, base: 0.25 },
];
export const PLAYER_WEAR = 0.4;
export function armorResult(pen, cls) {
  if (!cls || cls <= 0) return { factor: 1, wear: 0, base: 0 };
  const d = pen - cls;
  return ARMOR_TABLE.find((r) => d >= r.min);
}
export function armorFactor(pen, cls) {
  return armorResult(pen, cls).factor;
}
export function armorOutcome(r) {
  return ARMOR_TABLE.indexOf(r) + 1;
}
const pveMate = (world, target, source) => Boolean(world.pve) && target.kind === 'player' && source?.kind === 'player' && source.id !== target.id;
export function applyDamage(world, target, dmg, pen, headshot, mult, source, def, share = 1, shot = 0, quiet = false, blast = false) {
  if (pveMate(world, target, source)) return;
  let d = dmg * mult;
  let bounced = false;
  let ar = 0;
  const gear = headshot ? target.helmet : target.armor;
  if (gear && gear.dur > 0) {
    const r = armorResult(pen, gear.cls);
    const after = r.flat !== undefined ? Math.min(d, r.flat) : d * r.factor;
    const who = target.kind === 'player' ? PLAYER_WEAR : 1;
    gear.dur = Math.max(0, gear.dur - ((d - after) * r.wear + r.base * share) * wearMul(gear) * who);
    bounced = Boolean(r.bounce);
    ar = armorOutcome(r);
    d = after;
    if (gear.dur <= 0 && target.kind !== 'target') world.events.push({ type: 'armorBreak', id: target.id, head: Boolean(headshot), x: target.x, y: target.y });
  } else if (headshot ? target.headHide : target.hide) {
    const r = armorResult(pen, headshot ? target.headHide : target.hide);
    bounced = Boolean(r.bounce);
    ar = armorOutcome(r);
    d = r.flat !== undefined ? Math.min(d, r.flat) : d * r.factor;
  }
  dealDamage(world, target, d, source, def, { headshot, bounced, shot, quiet, blast, ar: blast ? -1 : ar });
}
export const BLEED = { min: 3, div: 65, max: 0.4 };
export function bleedChance(d) {
  return d >= BLEED.min ? Math.min(BLEED.max, d / BLEED.div) : 0;
}
export const FRACTURE = { min: 10, div: 160, max: 0.2, blast: 1.5, leg: 0.6, legBlast: 0.8, legSpeed: 0.75, armSpread: 1.4 };
export function fractureChance(d, blast = false) {
  return d >= FRACTURE.min ? Math.min(FRACTURE.max * (blast ? FRACTURE.blast : 1), (d / FRACTURE.div) * (blast ? FRACTURE.blast : 1)) : 0;
}
export function dealDamage(world, target, d, source, def, info = {}) {
  if (pveMate(world, target, source)) return;
  if (target.tpass || target.tally) return;
  if (world.test?.god && target.kind === 'player') d = 0;
  if (world.hs && target.kind === 'player') {
    const left = heistAbsorb(world, target, d, source, info);
    if (left === null) return;
    d = left;
  }
  if (world.hs && target.kind === 'npc' && source?.kind === 'player' && !source.turret && !info.raw) d *= heistOut(world, source, target, def, info);
  if (info.fire && target.fireImmune && !info.chip) return;
  if (world.zm && target.kind === 'player' && source && source.kind === 'player' && source.id !== target.id && !(world.zm.ot?.ff > 0)) return;
  const zmul = world.zm?.train && target.kind === 'player' && source?.kind !== 'player' ? (source?.traid ? THUMAN.dmg : TM.zombieDmg) : 1;
  d *= zmul;
  if (world.zm && info.blast && target.kind === 'player' && target.perks?.includes('phd')) {
    if (source && source.id === target.id) return;
    d *= 0.5;
  }
  if (world.zm && info.melee && target.horde) d *= ZOMBIE_MELEE;
  if (target.kind === 'player' && source && source.kind === 'player' && source.id !== target.id && sameTeam(world, target, world.byId.get(source.id) ?? source)) d *= FRIENDLY_FIRE;
  const headshot = Boolean(info.headshot);
  const bounced = Boolean(info.bounced);
  if (info.melee && target.hide) d *= 0.5;
  if (world.zm && target.zboss && target.charge?.phase === 'stun') d *= 2;
  if (target.vest > 0 && !headshot && !info.fire) {
    const a = Math.min(target.vest, d);
    target.vest -= a;
    d -= a;
    if (target.vest <= 0) {
      target.vest = 0;
      target.hide = 0;
      world.events.push({ type: 'zvest', x: target.x, y: target.y });
    }
  }
  if (world.zm && target.horde && !target.zboss && !target.ot && world.zm.insta > 0 && source && source.kind === 'player') d = Math.max(d, target.hp);
  if (world.zm?.ot && target.ot) d = otDamage(world, target, d, source, def, info);
  if (target.stims?.length || target.sides?.length) {
    d *= stimMul(target, 'dmg');
    if (hasStim(target, 'undying')) d = Math.min(d, Math.max(0, target.hp - 1));
  }
  target.hp -= d;
  if (world.time - target.recentT > 0.15) {
    target.recentDmg = 0;
    target.recentT = world.time;
  }
  target.recentDmg += d;
  const pad = target.canBleed ? bleedMul(headshot ? target.helmet : target.armor) : 1;
  if (target.canBleed && !info.fire && !target.bleeding && !hasStim(target, 'noBleed') && d >= BLEED.min && world.rng.float() < bleedRoll(target, d, info) * pad) {
    target.bleeding = true;
    if (world.zm?.train && target.kind === 'player') Object.assign(target, { bleedUntil: world.time + TM.bleed.secs, bleedLeft: TM.bleed.secs });
    world.events.push({ type: 'bleedStart', id: target.id });
  }
  if (target.kind === 'player' && !world.zm && !world.hs && !info.fire && !headshot && (info.shot || d / zmul >= FRACTURE.min)) {
    const chance = boneRoll(target, d / zmul, info);
    if (chance > 0 && world.rng.float() < chance) {
      const leg = world.rng.float() < (info.blast ? FRACTURE.legBlast : FRACTURE.leg);
      target.fracture = { leg: Boolean(target.fracture?.leg) || leg, arm: Boolean(target.fracture?.arm) || !leg };
      world.events.push({ type: 'fracture', id: target.id, limb: leg ? 'leg' : 'arm' });
    }
  }
  if (world.zm?.train && target.kind === 'player' && source?.horde && d > 0 && target.tm?.hold?.charging) {
    const h = target.tm.hold;
    h.t = TM_MELEE.tap;
    h.c = 0;
    h.full = false;
    world.events.push({ type: 'tmlost', id: target.id });
  }
  target.lastHitBy = source.turret && world.hs ? -1 : source.id;
  target.lastHitTime = world.time;
  target.lastHitFrom = info.quiet ? roughFrom(world, target, source) : { x: source.x, y: source.y };
  target.lastHitArea = Boolean(info.blast || info.fire);
  world.events.push({
    type: 'hit', id: target.id, by: source.id, damage: d, headshot, bounced, melee: Boolean(info.melee), crit: info.crit === true, fire: info.fire === true, ar: info.ar ?? -1, tm: info.tm === true,
    x: target.x, y: target.y, fromX: target.lastHitFrom.x, fromY: target.lastHitFrom.y, tur: source.turret === true,
  });
  if (world.test?.god && target.kind === 'player') return;
  if (target.kind === 'target') {
    target.hp = target.maxHp;
    if (target.armor) target.armor.dur = target.armor.max;
    return;
  }
  if (target.hp <= 0) {
    if (target.downed) kill(world, target, source, def, info);
    else if (canDown(world, target)) down(world, target, source, def);
    else kill(world, target, source, def, info);
  } else if (target.kind === 'npc' && d > 0 && !source?.tpass) say(world, target, 'hurt', SAY.hurtChance);
}
function gloat(world, target, source) {
  const k = source && target.kind === 'player' ? world.byId.get(source.id) : null;
  if (k && k.kind === 'npc' && !k.dead && !k.tpass) say(world, k, 'kill', 0.8);
}
export function roughFrom(world, target, source) {
  const d = Math.hypot(source.x - target.x, source.y - target.y);
  const a = Math.atan2(source.y - target.y, source.x - target.x) + world.rng.range(-QUIET_FUZZ.angle, QUIET_FUZZ.angle);
  const r = d * world.rng.range(QUIET_FUZZ.dist[0], QUIET_FUZZ.dist[1]);
  return { x: target.x + Math.cos(a) * r, y: target.y + Math.sin(a) * r };
}
function bleedRoll(target, d, info) {
  if (info.bleed !== undefined) return info.bleed;
  if (!info.shot) return bleedChance(d);
  if (target.bleedShot?.id !== info.shot) target.bleedShot = { id: info.shot, d: 0 };
  const acc = target.bleedShot;
  const before = bleedChance(acc.d);
  acc.d += d;
  return before >= 1 ? 0 : (bleedChance(acc.d) - before) / (1 - before);
}
function boneRoll(target, d, info) {
  if (!info.shot) return fractureChance(d, info.blast);
  if (target.boneShot?.id !== info.shot) target.boneShot = { id: info.shot, d: 0 };
  const acc = target.boneShot;
  const before = fractureChance(acc.d);
  acc.d += d;
  return before >= 1 ? 0 : (fractureChance(acc.d) - before) / (1 - before);
}
export const TRAIN_BONE = 0.5;
export const FRIENDLY_FIRE = 0.5;
export const ZOMBIE_MELEE = 2.5;
export const DOWNED = { time: 30, revive: 3, hp: 30, range: 1.4, crawl: 0.3 };
function canDown(world, t) {
  if (world.hs) return t.kind === 'player' && !t.downed && (t.hsDowns ?? 0) < (t.hsDownMax ?? HEIST.downs);
  if (world.zm && !world.coop && t.kind === 'player' && !t.downed && t.perks?.includes('revive')) return true;
  return t.kind === 'player' && !t.downed && world.players.some((q) => q !== t && sameTeam(world, q, t) && !q.dead && !q.result && !q.downed);
}
export function reviveTime(p) {
  if (p && p.hsClass) return DOWNED.revive * (p.hsClass === 'mastermind' ? HEIST.revive : 1) * (1 - (p.hsMods?.reviveFast ?? 0));
  return DOWNED.revive * (p && p.perks?.includes('revive') ? 0.5 : 1);
}
export const SELF_REVIVE = 4;
function down(world, t, source, def) {
  t.hp = 0;
  const src = source ? { id: source.id, kind: source.kind, name: source.name, type: source.type, x: source.x, y: source.y } : null;
  t.downed = { t: DOWNED.time, src, def: def ?? null, revive: 0 };
  if (world.zm && !world.coop) Object.assign(t.downed, { t: SELF_REVIVE, self: true });
  t.bleeding = false;
  t.using = null;
  t.swing = null;
  tmCancel(t);
  t.pinned = null;
  t.hooked = null;
  t.reloadT = 0;
  t.aiming = false;
  if ((world.zm || world.hs) && t.kind === 'player') lastStandGun(world, t);
  if (world.hs && t.kind === 'player') heistDowned(world, t);
  t.sprinting = false;
  t.looting = null;
  t.extractT = 0;
  t.deathAngle = source ? Math.atan2(t.y - source.y, t.x - source.x) : t.angle + Math.PI;
  world.events.push({ type: 'downed', id: t.id, by: source ? source.id : -1, x: t.x, y: t.y });
  gloat(world, t, source);
}
function lastStandGun(world, t) {
  const pistol = [0, 1].find((k) => t.weapons[k] && WEAPONS[t.weapons[k].id]?.type === 'pistol');
  if (pistol !== undefined) t.slot = pistol;
  else {
    const ammo = makeItem(world, 'ammo_9mm', 16);
    ammo.n = 16;
    t.inv.push(ammo);
    t.lastStand = { item: t.weapons[1] ?? null, ammo: ammo.uid };
    t.weapons[1] = makeItem(world, 'pistol_old');
    t.slot = 1;
  }
  t.fireCd = Math.max(t.fireCd ?? 0, 0.3);
}
function endLastStand(t) {
  if (!t.lastStand) return;
  const i = t.inv.findIndex((s) => s.uid === t.lastStand.ammo);
  if (i >= 0) t.inv.splice(i, 1);
  t.weapons[1] = t.lastStand.item;
  t.lastStand = null;
  t.reloadT = 0;
  if (t.slot === 1 && !t.weapons[1]) t.slot = t.weapons[0] ? 0 : 2;
}
export function finishDowned(world, t) {
  if (!t.downed || t.dead) return;
  const d = t.downed;
  const src = d.src ? (world.byId.get(d.src.id) ?? d.src) : null;
  t.downed = null;
  kill(world, t, src, d.def);
}
export function revive(world, t, by) {
  if (!t.downed || t.dead) return;
  t.downed = null;
  endLastStand(t);
  t.hp = Math.min(t.maxHp, world.zm?.train ? Math.max(1, Math.round(t.maxHp * TM.reviveHp)) : DOWNED.hp);
  t.bleeding = false;
  if (world.hs && t.kind === 'player') heistRevived(world, t, by);
  world.events.push({ type: 'revived', id: t.id, by: by.id, x: t.x, y: t.y });
}
export function bleedTick(world, e, dt) {
  if (!e.bleeding || e.dead) return;
  if (world.test?.god && e.kind === 'player') return;
  if (world.zm?.train && e.kind === 'player') {
    if (!Number.isFinite(e.bleedUntil)) e.bleedUntil = world.time + TM.bleed.secs;
    if (e.hp > TM.bleedFloor) e.hp = Math.max(TM.bleedFloor, e.hp - TM.bleed.rate * dt);
    e.bleedLeft = Math.max(0, e.bleedUntil - world.time);
    if (world.time >= e.bleedUntil) {
      e.bleeding = false;
      e.bleedUntil = null;
      e.bleedLeft = null;
      world.events.push({ type: 'bleedStop', id: e.id, self: true });
    }
    return;
  }
  e.hp -= BLEED_RATE * dt;
  if (e.hp <= 0) {
    if (canDown(world, e)) down(world, e, null, null);
    else kill(world, e, null, null);
  }
}
function kill(world, target, source, def, info = {}) {
  target.hp = 0;
  target.dead = true;
  target.bleeding = false;
  target.stims = [];
  target.sides = [];
  target.fracture = null;
  target.blind = null;
  target.burn = null;
  target.using = null;
  target.swing = null;
  tmCancel(target);
  target.deathTime = world.time;
  target.deathAngle = source ? Math.atan2(target.y - source.y, target.x - source.x) : target.angle + Math.PI;
  target.gibbed = typeof info.gib === 'boolean' ? info.gib : Boolean(source) && target.recentDmg >= target.maxHp * 1.1;
  if (target.kind === 'npc') emitNoise(world, target.x, target.y, DEATH_THUD, 'thud', target.id);
  target.pinned = null;
  target.hooked = null;
  world.events.push({
    type: 'death', id: target.id, by: source ? source.id : -1, x: target.x, y: target.y,
    angle: target.deathAngle, gibbed: target.gibbed, tur: source?.turret === true,
  });
  if (target.kind === 'npc') say(world, target, 'die');
  gloat(world, target, source);
  if (world.zm?.train && target.traid) target.corpse = makeCorpseContainer(world, target).id;
  if (world.zm || world.hs) return;
  target.corpse = makeCorpseContainer(world, target).id;
  if (target.kind === 'player' && source && source.id === target.id) {
    const burn = def && def.kind === 'molotov';
    target.result = { killer: '', weapon: '', rarity: 'common', title: burn ? '你被自己燒死了' : '你被自己炸死了', reason: `被自己的${def ? def.name : '東西'}${burn ? '燒死' : '炸死'}，身上的東西都沒了。` };
  } else if (target.kind === 'player' && source?.overdose) {
    target.result = { killer: '', weapon: '', rarity: 'common', title: '打太多針', reason: '同時打了太多針，身體撐不住了，身上的東西都沒了。' };
  } else if (target.kind === 'player') {
    target.result = source
      ? { killer: source.name || (source.kind === 'npc' ? '拾荒者' : '玩家'), weapon: def.name, rarity: def.rarity ?? 'common' }
      : { killer: '失血過多', weapon: '', rarity: 'common' };
  }
}
