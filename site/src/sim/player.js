import { passengerUse, passengerSit } from './trainpass.js';
import { startClimb, craneStart, climbTick, cancelClimb } from './trainmapfx.js';
import { manTick, manOff } from './trainbuild.js';
import { PLAYER, NOISE } from '../config.js';
import { sameTeam, hasTeam } from './entity.js';
import { ITEMS, GEAR, MEDS } from '../data/items.js';
import { B, BLOCK_INFO, FLOOR_INFO } from './tiles.js';
import { moveCircle } from './collision.js';
import { stepNoise, emitNoise } from './noise.js';
import { openDoor, closeDoor, unlockDoor } from './doors.js';
import { fire, startReload, switchWeapon, swapHolster, currentWeapon, currentMelee, startSwing, updateWeaponTimers, bleedTick, DOWNED, finishDowned, revive, FRACTURE, reviveTime, SELF_REVIVE, tmCancel } from './combat.js';
import { addItem, capacity, ammoTypes, findByUid, BASE_SLOTS, addToList, secureSlots, canSecure, sameStack, extraSlots, sortItems, makeItem, bagUsed, bagCost, bagFree, bagSlotsLeft } from './inventory.js';
import { findInteractable, searchTick, dropToGround, canReach, MAX_CONTAINER_ITEMS, putInStash } from './containers.js';
import { craftAtStation } from './reloader.js';
import { startUse, cancelUse, updateMedical, quickHealChoice } from './medical.js';
import { startGenerator } from './raid.js';
import { pullBreaker, BREAKER } from './power.js';
import { throwItem, THROW_KINDS } from './throwables.js';
import { armorSpeedMul } from './stats.js';
import { usePortal } from './portals.js';
import { zombieUse, zombieRepair, placeTurret, hooking } from './zombies.js';
import { trainKick, kickTarget } from './traindrive.js';
import { trainTurretSwitch } from './trainbuild.js';
import { TM } from '../data/train.js';
import { trainMeleeTick, tmAim, tmFrozen, tmShovePress, tmOf, tmMoveMul, tmNoSprint, tmSprintSwing, tmBusy } from './trainmelee.js';
import { heistUse, heistHold, placeDeploy, throwBag, heistSelfRevive } from './heist.js';
import { maskUp } from './stealth.js';
import { tasing } from './copspecial.js';
import { HEIST, CLIMB } from '../data/heist.js';
import { cleanPing, doPing } from './ping.js';
import { hasRoomFor, isFree, slotsLeft } from './stash.js';
import { stimMul, hasStim, isNeedle, updateStims, staminaCap } from './stims.js';
const LOOT_RANGE = 2.0;
const MAX_ACTIONS = 16;
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);
export function sanitizeInput(input) {
  const i = input && typeof input === 'object' ? input : {};
  return {
    moveX: num(i.moveX, -1, 1),
    moveY: num(i.moveY, -1, 1),
    aimX: Number.isFinite(i.aimX) ? i.aimX : NaN,
    aimY: Number.isFinite(i.aimY) ? i.aimY : NaN,
    sprint: i.sprint === true,
    aiming: i.aiming === true,
    crouchPressed: i.crouchPressed === true,
    interactPressed: i.interactPressed === true,
    interactHeld: i.interactHeld === true,
    fireHeld: i.fireHeld === true,
    firePressed: i.firePressed === true,
    reloadPressed: i.reloadPressed === true,
    ammoPressed: i.ammoPressed === true,
    healPressed: i.healPressed === true,
    placePressed: i.placePressed === true,
    maskPressed: i.maskPressed === true,
    ping: cleanPing(i.ping),
    throw: typeof i.throw === 'string' && THROW_KINDS.includes(i.throw) ? i.throw : null,
    slot: i.slot === 0 || i.slot === 1 || i.slot === 2 || i.slot === 3 ? i.slot : -1,
    actions: Array.isArray(i.actions) ? i.actions.slice(0, MAX_ACTIONS) : [],
  };
}
export function aimIsShove(world, p) {
  return Boolean(world.zm?.train) && p.slot === 2 && Boolean(p.melee);
}
export function inRange(world, p) {
  const r = world.range;
  return Boolean(r) && p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1;
}
export function updatePlayer(world, p, rawInput, dt) {
  if (p.dead || p.result) {
    if (p.result) {
      p.blind = null;
      p.burn = null;
    }
    return;
  }
  const map = world.map;
  const input = sanitizeInput(rawInput);
  blindTick(p, dt);
  if (input.ping) doPing(world, p, input.ping);
  if (p.climb && (p.downed || p.pinned)) cancelClimb(p);
  if (p.man !== undefined && p.man !== null && (p.downed || p.pinned)) manOff(world, p);
  if (p.downed) return updateDowned(world, p, input, dt);
  if (p.pinned) {
    const g = world.byId.get(p.pinned.by);
    if (!g || g.dead || g.despawn || g.grab?.id !== p.id) p.pinned = null;
    else return updatePinned(world, p, input, dt);
  }
  if (p.climb) return climbTick(world, p, dt);
  if (p.man !== undefined && p.man !== null) {
    manTick(world, p, input, dt);
    updateMedical(world, p, dt);
    updateStims(world, p, dt);
    bleedTick(world, p, dt);
    return;
  }
  for (const a of input.actions) applyAction(world, p, a);
  updateWeaponTimers(world, p, dt);
  const tmOn = Boolean(world.zm?.train);
  const prevAngle = p.angle;
  if (Number.isFinite(input.aimX) && Number.isFinite(input.aimY)) {
    const dx = input.aimX - p.x;
    const dy = input.aimY - p.y;
    if (dx * dx + dy * dy > 0.01) p.angle = Math.atan2(dy, dx);
  }
  if (tmOn) tmAim(world, p, prevAngle, dt);
  p.aimPt = Number.isFinite(input.aimX) && Number.isFinite(input.aimY) ? { x: input.aimX, y: input.aimY } : null;
  p.aiming = input.aiming && !p.using && !aimIsShove(world, p);
  if (tmOn) {
    const T = tmOf(p);
    if (input.aiming && !T.rmb && aimIsShove(world, p)) tmShovePress(p);
    T.rmb = input.aiming;
  }
  if (input.crouchPressed) p.crouching = !p.crouching;
  if (input.slot === 3) {
    if (world.zm) swapHolster(p);
  } else if (input.slot >= 0 && switchWeapon(p, input.slot)) cancelUse(p);
  if (input.reloadPressed) startReload(world, p);
  if (input.ammoPressed) cycleAmmo(world, p);
  if (p.throwCd > 0) p.throwCd -= dt;
  const bare = Boolean(world.hs) && !p.hsMasked;
  if (world.hs && input.maskPressed) maskUp(world, p);
  if (input.throw === 'smoke' && world.zm?.train) {
    if (!(world.zm.train.phase === 'drive' && kickTarget(world, p) && trainKick(world, p))) tmShovePress(p);
  }
  else if (input.throw && world.hs && p.hsBag !== null && input.throw === 'frag') throwBag(world, p, input.aimX, input.aimY);
  else if (input.throw && !bare) throwItem(world, p, input.throw, input.aimX, input.aimY);
  if (input.placePressed && world.zm?.train) trainTurretSwitch(world, p);
  else if (input.placePressed && world.zm) placeTurret(world, p);
  if (input.placePressed && world.hs && !bare) placeDeploy(world, p);
  if (bare && (input.throw || input.placePressed || input.firePressed)) world.events.push({ type: 'notice', id: p.id, text: '還沒戴面具：按 M 戴上（戴了就是搶匪）' });
  if (input.healPressed) {
    const uid = quickHealChoice(p);
    if (uid !== null) startUse(world, p, uid);
    else world.events.push({ type: 'notice', id: p.id, text: healNotice(p) });
  }
  if (p.hooked && !(world.zm && hooking(world, p))) p.hooked = null;
  if (p.hsTased && !tasing(world, p)) p.hsTased = null;
  const hooked = Boolean(p.hooked) || Boolean(p.hsTased);
  const tx = Math.floor(p.x);
  const ty = Math.floor(p.y);
  const floor = map.getFloor(tx, ty);
  const block = map.getBlock(tx, ty);
  const bx = p.x;
  const by = p.y;
  const moving = tmOn && tmFrozen(p) ? false : movePlayer(world, p, input, dt, hooked);
  const moved = Math.hypot(p.x - bx, p.y - by);
  p.moving = moved / dt > 0.5;
  if (moved / dt < 0.3) {
    p.noise = 0;
  } else {
    const base = p.sprinting ? NOISE.sprint : p.crouching ? NOISE.crouch : NOISE.walk;
    p.noise = base * FLOOR_INFO[floor].noiseMul + (block === B.BUSH ? NOISE.bushRustle : 0);
    if (p.hsClass === 'ghost') p.noise *= HEIST.quiet;
  }
  stepNoise(world, p, moved, p.noise);
  if (input.firePressed) p.fireBuffer = 0.15;
  else if (p.fireBuffer > 0) p.fireBuffer -= dt;
  const cw = currentWeapon(p);
  const cm = currentMelee(p);
  if (tmOn) {
    if (p.using && cm && input.firePressed) cancelUse(p);
    trainMeleeTick(world, p, input, dt);
  }
  if (!(tmOn && (cm || p.tm?.act)) && (!world.safehouse || inRange(world, p)) && !bare && (cm || (cw && !p.sprinting))) {
    const want = p.fireBuffer > 0 || (input.fireHeld && (cm !== null || cw.def.auto));
    if (want) {
      if (p.using) cancelUse(p);
      if (cm ? startSwing(world, p) : fire(world, p, p.angle, p.aiming, p.moving)) p.fireBuffer = 0;
    }
  }
  const mate = hasTeam(world, p) ? downedMateNear(world, p) : null;
  if (mate && input.interactHeld && !moving && !p.using && !hooked) {
    if (!p.reviving || p.reviving.id !== mate.id) p.reviving = { id: mate.id, t: 0 };
    p.reviving.t += dt;
    mate.downed.revive = Math.min(1, p.reviving.t / reviveTime(p));
    if (p.reviving.t >= reviveTime(p)) {
      revive(world, mate, p);
      p.reviving = null;
    }
  } else if (p.reviving) {
    const m = world.byId.get(p.reviving.id);
    if (m && m.downed) m.downed.revive = 0;
    p.reviving = null;
  }
  if (world.zm) zombieRepair(world, p, input.interactHeld && !mate && !p.using && !hooked, dt);
  if (world.breaker) {
    const b = world.breaker;
    const held = input.interactHeld && !mate && !p.using && !hooked && !moving && Math.hypot(p.x - b.x - 0.5, p.y - b.y - 0.5) <= BREAKER.range && findInteractable(world, p)?.kind === 'breaker';
    pullBreaker(world, p, held, dt);
  }
  if (world.hs) heistHold(world, p, input.interactHeld && !mate && !p.using && !moving && !hooked, dt, () => findInteractable(world, p));
  if (input.interactPressed && !mate && !p.hsTased) {
    if (p.looting !== null) p.looting = null;
    else {
      const t = findInteractable(world, p);
      if (t && t.kind === 'door') {
        if (t.open) closeDoor(world, t.x, t.y, p);
        else openDoor(world, t.x, t.y, p);
      } else if (t && t.kind === 'locked') {
        unlockDoor(world, t.x, t.y, p);
      } else if (t && t.kind === 'container') {
        p.looting = t.c.id;
      } else if (t && t.kind === 'generator') {
        startGenerator(world, p);
      } else if (t && t.kind === 'portal') {
        usePortal(world, p, t.portal);
      } else if (t && (t.kind === 'zbuy' || t.kind === 'zdoor' || t.kind === 'zbox' || t.kind === 'zperk' || t.kind === 'zpower' || t.kind === 'zammo' || t.kind === 'zpap' || t.kind === 'zturret' || t.kind === 'zfix' || t.kind === 'zfuel' || t.kind === 'zup' || t.kind === 'ztrap' || t.kind === 'zlamp' || t.kind === 'tlever' || t.kind === 'tbench' || t.kind === 'tturret' || t.kind === 'twinup' || t.kind === 'tboilup' || t.kind === 'tbed' || t.kind === 'tammoRack' || t.kind === 'trwd' || t.kind === 'thorn' || t.kind === 'tvent')) {
        zombieUse(world, p, t);
      } else if (t && t.kind === 'tpass') {
        passengerUse(world, p, t.id);
      } else if (t && t.kind === 'tsit') {
        passengerSit(world, p, t.id);
      } else if (t && t.kind === 'tclimb') {
        startClimb(world, p, t);
      } else if (t && t.kind === 'tcrane') {
        craneStart(world, p);
      } else if (t && t.kind.startsWith('hs')) {
        heistUse(world, p, t);
      } else if (t && (t.kind === 'trader' || t.kind === 'bench' || t.kind === 'exit')) {
        world.events.push({ type: 'ui', ui: t.kind, id: p.id });
      } else if (t && t.kind === 'read') {
        world.events.push({ type: 'ui', ui: 'read', what: t.what, id: p.id });
      }
    }
  }
  if (p.looting !== null) {
    const c = world.containerById.get(p.looting);
    if (!c || Math.hypot(c.x - p.x, c.y - p.y) > LOOT_RANGE || !canReach(world, p, c)) p.looting = null;
    else searchTick(world, p, c, dt);
  }
  updateMedical(world, p, dt);
  updateStims(world, p, dt);
  bleedTick(world, p, dt);
}
export function movePlayer(world, p, input, dt, hooked = false) {
  const map = world.map;
  let mx = hooked ? 0 : input.moveX;
  let my = hooked ? 0 : input.moveY;
  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }
  const moving = len > 0.01;
  const bone = hasStim(p, 'bone');
  const tmOn = Boolean(world.zm?.train);
  const fireStops = input.fireHeld && !(tmOn && tmSprintSwing(p));
  const wantSprint = input.sprint && moving && !p.aiming && !fireStops && (!p.using || isNeedle(p.using.id)) && (!p.fracture?.leg || bone) && !p.hsNoSprint && !(tmOn && tmNoSprint(p));
  p.sprinting = wantSprint && !p.exhausted && p.stamina > 0;
  if (p.sprinting && p.crouching) p.crouching = false;
  const regenMul = p.boost ? p.boost.regen : 1;
  if (p.sprinting) {
    if (!(p.boost && p.boost.free) && !hasStim(p, 'free')) p.stamina = Math.max(0, p.stamina - dt);
    p.staminaDelay = PLAYER.staminaRegenDelay * (p.staminaDelayMul ?? 1);
    if (p.stamina <= 0) p.exhausted = true;
  } else if (p.staminaDelay > 0) {
    p.staminaDelay -= dt;
  } else if (!(tmOn && tmBusy(p))) {
    p.stamina = Math.min(staminaCap(p), p.stamina + PLAYER.staminaRegen * regenMul * (p.staminaRegenMul ?? 1) * stimMul(p, 'staminaRegen') * dt);
    if (p.stamina >= PLAYER.staminaMinToSprint) p.exhausted = false;
  }
  if (p.stamina > staminaCap(p)) p.stamina = staminaCap(p);
  const tx = Math.floor(p.x);
  const ty = Math.floor(p.y);
  const floor = map.getFloor(tx, ty);
  const block = map.getBlock(tx, ty);
  const held = currentWeapon(p);
  let speed = p.sprinting ? PLAYER.speedSprint * (p.sprintMul ?? 1) : p.crouching ? (world.zm?.train ? TM.crouch : PLAYER.speedCrouch) : PLAYER.speedWalk;
  if (p.zslow > world.time) speed *= 0.6;
  if (p.aiming) speed *= PLAYER.aimSpeedMul * (held?.def.aimMoveMul ?? 1);
  if (p.fracture?.leg && !bone) speed *= FRACTURE.legSpeed;
  if (p.using && !isNeedle(p.using.id)) speed *= 0.5;
  speed *= stimMul(p, 'speed');
  if (p.armor) speed *= armorSpeedMul(p.armor);
  if (p.hsSpeed) speed *= p.hsSpeed;
  if (p.slot === 2 && p.melee) speed *= PLAYER.meleeSpeedMul;
  if (tmOn && p.tm) speed *= tmMoveMul(p);
  if (held && held.def.moveMul) speed *= held.def.moveMul;
  speed *= FLOOR_INFO[floor].speedMul * BLOCK_INFO[block].speedMul;
  if (block === B.WINDOW_BROKEN) speed = Math.min(speed, CLIMB.speed * (p.hsBag != null ? CLIMB.bag : 1));
  const k = Math.min(1, PLAYER.accel * dt);
  p.vx += (mx * speed - p.vx) * k;
  p.vy += (my * speed - p.vy) * k;
  if (block === B.WINDOW_BROKEN) {
    const v = Math.hypot(p.vx, p.vy);
    if (v > speed) {
      p.vx *= speed / v;
      p.vy *= speed / v;
    }
  }
  moveCircle(map, p, p.vx * dt, p.vy * dt, p.radius);
  return moving;
}
export function downedMateNear(world, p) {
  let best = null;
  let bd = DOWNED.range;
  for (const q of world.players) {
    if (q === p || !q.downed || q.dead || !sameTeam(world, p, q)) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d <= bd) {
      bd = d;
      best = q;
    }
  }
  return best;
}
function updateDowned(world, p, input, dt) {
  const d = p.downed;
  d.t -= dt;
  if (d.self) {
    d.revive = Math.min(1, 1 - d.t / SELF_REVIVE);
    if (d.t <= 0) return revive(world, p, p);
  } else {
    const helper = world.players.some((q) => q !== p && sameTeam(world, q, p) && !q.dead && !q.result && !q.downed);
    if (d.t <= 0 || (!helper && !world.hs)) return finishDowned(world, p);
    if (world.hs && input.healPressed && heistSelfRevive(world, p, helper)) return;
  }
  if (Number.isFinite(input.aimX) && Number.isFinite(input.aimY)) {
    const dx = input.aimX - p.x;
    const dy = input.aimY - p.y;
    if (dx * dx + dy * dy > 0.01) p.angle = Math.atan2(dy, dx);
  }
  if (world.zm || world.hs) lastStand(world, p, input, dt);
  let mx = input.moveX;
  let my = input.moveY;
  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }
  const speed = PLAYER.speedWalk * DOWNED.crawl;
  p.vx = mx * speed;
  p.vy = my * speed;
  const bx = p.x;
  const by = p.y;
  moveCircle(world.map, p, p.vx * dt, p.vy * dt, p.radius);
  p.moving = Math.hypot(p.x - bx, p.y - by) / dt > 0.3;
  stepNoise(world, p, Math.hypot(p.x - bx, p.y - by), NOISE.crouch);
}
function updatePinned(world, p, input, dt) {
  updateWeaponTimers(world, p, dt);
  if (Number.isFinite(input.aimX) && Number.isFinite(input.aimY)) {
    const dx = input.aimX - p.x;
    const dy = input.aimY - p.y;
    if (dx * dx + dy * dy > 0.01) p.angle = Math.atan2(dy, dx);
  }
  p.vx = 0;
  p.vy = 0;
  p.moving = false;
  p.sprinting = false;
  p.aiming = false;
  p.fireBuffer = 0;
  p.zrepairT = 0;
}
function lastStand(world, p, input, dt) {
  updateWeaponTimers(world, p, dt);
  if (input.reloadPressed) startReload(world, p);
  if (input.firePressed) p.fireBuffer = 0.15;
  else if (p.fireBuffer > 0) p.fireBuffer -= dt;
  const cw = currentWeapon(p);
  if (!cw) return;
  if ((p.fireBuffer > 0 || (input.fireHeld && cw.def.auto)) && fire(world, p, p.angle, false, p.moving)) p.fireBuffer = 0;
}
function healNotice(p) {
  const meds = p.inv.filter((s) => MEDS[s.id] && !MEDS[s.id].boost && !MEDS[s.id].stim);
  if (!meds.length) return p.inv.some((s) => MEDS[s.id]?.stim) ? '針要自己打（快捷欄 4～8 或背包）' : '沒有醫療品';
  if (p.bleeding && !meds.some((s) => MEDS[s.id].stopBleed)) return '沒有能止血的東西';
  if (p.fracture && !meds.some((s) => MEDS[s.id].fixBone)) return '沒有夾板';
  if (p.maxHp - p.hp >= 1) return '沒有能回血的東西';
  return '不需要治療';
}
function blindTick(p, dt) {
  if (!p.blind) return;
  p.blind.t -= dt;
  if (p.blind.t <= 0) p.blind = null;
}
function cycleAmmo(world, p) {
  const cw = currentWeapon(p);
  if (!cw) return;
  const types = ammoTypes(p, cw.def.caliber).filter((t) => t !== cw.inst.ammoId);
  if (!types.length) {
    world.events.push({ type: 'notice', id: p.id, text: '沒有其他種類的子彈' });
    return;
  }
  startReload(world, p, types[0]);
}
function fail(world, p, text) {
  world.events.push({ type: 'notice', id: p.id, text });
}
export function applyAction(world, p, a) {
  if (!a || typeof a !== 'object' || typeof a.op !== 'string') return;
  if ((world.zm && !world.zm.train) || world.hs) return;
  const looting = p.looting !== null ? world.containerById.get(p.looting) : null;
  const fromSecure = a.from === 'secure';
  const list = fromSecure ? (p.secure ??= []) : p.inv;
  const invIndex = Number.isInteger(a.uid) ? list.findIndex((s) => s.uid === a.uid) : -1;
  const it = invIndex >= 0 ? list[invIndex] : null;
  switch (a.op) {
    case 'craftAmmo':
      craftAtStation(world, p, a);
      return;
    case 'take': {
      if (!looting || a.c !== looting.id || !Number.isInteger(a.uid)) return;
      const i = looting.items.findIndex((s) => s.uid === a.uid);
      const n = Number.isInteger(a.n) && a.n >= 1 ? a.n : 0;
      if (a.to === 'secure') takeToSecure(world, p, looting, i, n);
      else if (n) takePart(world, p, looting, i, n);
      else takeFrom(world, p, looting, i, a.to === 'bag');
      return;
    }
    case 'secure': {
      if (!it || fromSecure) return;
      if (!canSecure(it.id)) return fail(world, p, '安全包只放得下小東西（貴重品、素材、鑰匙、醫療、彈藥、投擲物、修理工具）');
      if (p.using && p.using.uid === it.uid) cancelUse(p);
      const before = it.n;
      const left = addToList(world, p.secure ??= [], secureSlots(p), it);
      if (left === before) return fail(world, p, '安全包滿了');
      if (left === 0) p.inv.splice(p.inv.indexOf(it), 1);
      world.events.push({ type: 'moved', id: p.id });
      return;
    }
    case 'unsecure': {
      if (!it || !fromSecure) return;
      const before = it.n;
      const left = addItem(world, p, it);
      if (left === before) return fail(world, p, '背包滿了');
      if (left === 0) p.secure.splice(p.secure.indexOf(it), 1);
      world.events.push({ type: 'moved', id: p.id });
      return;
    }
    case 'split': {
      if (!it || it.n < 2) return;
      if (fromSecure ? list.length >= secureSlots(p) : bagSlotsLeft(p, it.id) <= 0) return fail(world, p, fromSecure ? '安全包沒有空格了' : '背包沒有空格了');
      if (p.using && p.using.uid === it.uid) cancelUse(p);
      const k = Math.floor(it.n / 2);
      it.n -= k;
      list.splice(invIndex + 1, 0, { ...it, uid: world.nextUid++, n: k });
      world.events.push({ type: 'moved', id: p.id });
      return;
    }
    case 'takeAll': {
      if (!looting || a.c !== looting.id) return;
      const porter = ((p.tfin ?? 0) & 8) !== 0;
      let full = false;
      for (let i = looting.revealed - 1; i >= 0; i--) {
        if (takeFrom(world, p, looting, i, false, porter)) continue;
        full = true;
        if (!porter) break;
      }
      if (full && porter) fail(world, p, '背包滿了（放不下的留在箱子裡）');
      return;
    }
    case 'store': {
      if (!looting || !it || a.c !== looting.id) return;
      if (p.using && p.using.uid === it.uid) cancelUse(p);
      if (looting.merge) {
        const max = ITEMS[it.id].stack ?? 1;
        for (const s of looting.items) {
          if (it.n <= 0) break;
          if (!sameStack(s, it) || s.n >= max || max <= 1) continue;
          const k = Math.min(max - s.n, it.n);
          s.n += k;
          it.n -= k;
        }
        if (it.n <= 0) {
          list.splice(invIndex, 1);
          world.events.push({ type: 'moved', id: p.id });
          return;
        }
      }
      if (!hasRoomFor(looting, it.id, looting.capacity ?? MAX_CONTAINER_ITEMS)) return fail(world, p, looting.kind === 'stashbox' ? '倉庫滿了' : looting.kind === 'tlocker' ? '置物櫃滿了' : looting.kind === 'tbox' ? '雜物箱滿了' : '放不下了');
      list.splice(invIndex, 1);
      looting.items.splice(looting.revealed, 0, it);
      looting.revealed++;
      world.events.push({ type: 'moved', id: p.id });
      return;
    }
    case 'equip':
      if (it && !fromSecure) equipFromInventory(world, p, invIndex, a.slot);
      return;
    case 'move': {
      if (!it) return;
      const j = Number.isInteger(a.onto) ? list.findIndex((s) => s.uid === a.onto) : -1;
      if (j === invIndex) return;
      if (j < 0) {
        list.splice(invIndex, 1);
        list.push(it);
      } else {
        const t = list[j];
        const max = ITEMS[it.id].stack ?? 1;
        if (max > 1 && sameStack(t, it) && t.n < max) {
          const k = Math.min(max - t.n, it.n);
          t.n += k;
          it.n -= k;
          if (it.n <= 0) {
            if (p.using && p.using.uid === it.uid) cancelUse(p);
            list.splice(invIndex, 1);
          }
        } else {
          list[invIndex] = t;
          list[j] = it;
        }
      }
      world.events.push({ type: 'moved', id: p.id });
      return;
    }
    case 'sort': {
      let list = null;
      if (a.what === 'inv') list = p.inv;
      else if (a.what === 'stash' && looting && looting.merge && a.c === looting.id && looting.revealed >= looting.items.length) list = looting.items;
      if (!list) return;
      list.splice(0, list.length, ...sortItems(list));
      if (list !== p.inv) looting.revealed = looting.items.length;
      if (p.using && !p.inv.some((s) => s.uid === p.using.uid)) cancelUse(p);
      world.events.push({ type: 'moved', id: p.id });
      return;
    }
    case 'swapWeapons': {
      if (!p.weapons[0] && !p.weapons[1]) return;
      p.weapons.reverse();
      if (p.slot === 0 || p.slot === 1) p.slot = 1 - p.slot;
      p.reloadT = 0;
      world.events.push({ type: 'moved', id: p.id });
      return;
    }
    case 'unequip':
      unequip(world, p, a.slot);
      return;
    case 'slotTo':
      slotTo(world, p, a, looting);
      return;
    case 'equipLoot':
      if (looting && a.c === looting.id) equipFromLoot(world, p, looting, a.uid, a.slot);
      return;
    case 'swap':
      swapItems(world, p, a, looting);
      return;
    case 'unload':
      unloadWeapon(world, p, a, looting);
      return;
    case 'use':
      if (it && !fromSecure && (ITEMS[it.id].cat === 'med' || ITEMS[it.id].cat === 'repair' || ITEMS[it.id].cat === 'ttool')) startUse(world, p, it.uid);
      return;
    case 'closeLoot':
      p.looting = null;
      return;
    case 'drop': {
      if (!it) return;
      if (world.safehouse) {
        if (!world.stash || !putInStash(world.stash, it)) return fail(world, p, '倉庫滿了');
      } else if (!dropToGround(world, p.x, p.y, it)) return fail(world, p, '地上放不下了');
      if (p.using && p.using.uid === it.uid) cancelUse(p);
      list.splice(invIndex, 1);
      world.events.push({ type: 'moved', id: p.id });
      return;
    }
    default:
  }
}
function unloadWeapon(world, p, a, looting) {
  if (!Number.isInteger(a.uid)) return;
  let gun = [p.weapons[0], p.weapons[1], ...p.inv].find((s) => s && s.uid === a.uid) ?? null;
  if (!gun && looting && a.c === looting.id) {
    const i = looting.items.findIndex((s) => s && s.uid === a.uid);
    if (i >= 0 && i < looting.revealed) gun = looting.items[i];
  }
  if (!gun || ITEMS[gun.id]?.cat !== 'weapon') return;
  if (!(gun.mag > 0) || !gun.ammoId || ITEMS[gun.ammoId]?.cat !== 'ammo') return fail(world, p, '槍裡沒有子彈');
  const { moved, toStash } = giveAmmo(world, p, gun.ammoId, gun.mag);
  if (!moved) return fail(world, p, world.safehouse ? '背包和倉庫都滿了，退不出子彈' : '背包滿了，退不出子彈');
  if (p.reloadT > 0 && p.weapons[p.reloadSlot] === gun) p.reloadT = 0;
  gun.mag -= moved;
  if (!world.safehouse) emitNoise(world, p.x, p.y, NOISE.reload, 'reload', p.id);
  world.events.push({ type: 'moved', id: p.id });
  if (gun.mag > 0) fail(world, p, `背包放不下，還有 ${gun.mag} 發留在槍裡`);
  else if (toStash) fail(world, p, '背包放不下的子彈放進倉庫了');
}
function giveAmmo(world, p, id, n) {
  const max = ITEMS[id].stack ?? 1;
  let moved = 0;
  let toStash = false;
  while (moved < n) {
    const k = Math.min(max, n - moved);
    const part = makeItem(world, id, k);
    part.n = k;
    const left = addItem(world, p, part);
    let placed = k - left;
    if (left > 0 && world.safehouse && world.stash && putInStash(world.stash, part)) {
      placed = k;
      toStash = true;
    }
    moved += placed;
    if (placed < k) break;
  }
  return { moved, toStash };
}
function takeFrom(world, p, c, i, bagOnly = false, quiet = false) {
  if (!Number.isInteger(i) || i < 0 || i >= c.revealed || i >= c.items.length) return true;
  const it = c.items[i];
  const d = ITEMS[it.id];
  if (d.cat === 'melee' && !p.melee && !bagOnly) {
    p.melee = it;
    removeFromContainer(world, c, i);
    world.events.push({ type: 'pickup', id: p.id, item: it.id });
    return true;
  }
  if (d.cat === 'weapon' && !bagOnly) {
    const slot = p.weapons[0] ? (p.weapons[1] ? -1 : 1) : 0;
    if (slot >= 0) {
      p.weapons[slot] = it;
      removeFromContainer(world, c, i);
      world.events.push({ type: 'pickup', id: p.id, item: it.id });
      return true;
    }
  }
  const before = it.n;
  const left = addItem(world, p, it);
  if (left === 0) removeFromContainer(world, c, i);
  if (left < before) {
    world.events.push({ type: 'pickup', id: p.id, item: it.id });
    return true;
  }
  if (!quiet) fail(world, p, '背包滿了');
  return false;
}
function takePart(world, p, c, i, n) {
  if (!Number.isInteger(i) || i < 0 || i >= c.revealed || i >= c.items.length) return;
  const it = c.items[i];
  if (n >= it.n) {
    takeFrom(world, p, c, i);
    return;
  }
  const part = { ...it, uid: world.nextUid++, n };
  const left = addItem(world, p, part);
  if (left === n) return fail(world, p, '背包滿了');
  it.n -= n - left;
  world.events.push({ type: 'pickup', id: p.id, item: it.id });
}
function takeToSecure(world, p, c, i, n) {
  if (!Number.isInteger(i) || i < 0 || i >= c.revealed || i >= c.items.length) return;
  const it = c.items[i];
  if (!canSecure(it.id)) return fail(world, p, '安全包只放得下小東西（貴重品、素材、鑰匙、醫療、彈藥、投擲物、修理工具）');
  const want = n && n < it.n ? n : it.n;
  const part = want === it.n ? it : { ...it, uid: world.nextUid++, n: want };
  const left = addToList(world, p.secure ??= [], secureSlots(p), part);
  if (left === want) return fail(world, p, '安全包滿了');
  if (part === it) {
    if (left === 0) removeFromContainer(world, c, i);
  } else it.n -= want - left;
  world.events.push({ type: 'pickup', id: p.id, item: it.id });
}
function removeFromContainer(world, c, i) {
  c.items.splice(i, 1);
  if (i < c.revealed) c.revealed--;
  if (c.kind === 'pile' && !c.items.length) {
    world.containers.splice(world.containers.indexOf(c), 1);
    world.containerById.delete(c.id);
  }
}
function equipFromInventory(world, p, i, want) {
  const it = Number.isInteger(i) && i >= 0 && i < p.inv.length ? p.inv[i] : null;
  if (!it) return;
  const d = ITEMS[it.id];
  if (d.cat === 'weapon') {
    const slot = want === 'w0' ? 0 : want === 'w1' ? 1 : !p.weapons[0] ? 0 : !p.weapons[1] ? 1 : p.slot === 2 ? 0 : p.slot;
    const old = p.weapons[slot];
    p.weapons[slot] = it;
    if (old) p.inv[i] = old;
    else p.inv.splice(i, 1);
    if (slot === p.slot) {
      p.reloadT = 0;
      p.fireCd = Math.max(p.fireCd, 0.35);
    }
  } else if (d.cat === 'melee') {
    const old = p.melee;
    p.melee = it;
    if (old) p.inv[i] = old;
    else p.inv.splice(i, 1);
    if (p.slot === 2) {
      p.swing = null;
      tmCancel(p);
      p.fireCd = Math.max(p.fireCd, 0.2);
    }
  } else if (d.cat === 'armor' || d.cat === 'helmet' || d.cat === 'backpack') {
    const old = p[d.cat];
    const cap = capacity(p) - extraSlots(old) + extraSlots(it);
    if (bagUsed(p) - bagCost(p, it) + bagCost(p, old) > cap) return fail(world, p, d.cat === 'armor' ? '換了之後插袋放不下這麼多東西' : '新背包放不下這麼多東西');
    p[d.cat] = it;
    if (old) p.inv[i] = old;
    else p.inv.splice(i, 1);
  } else if (d.cat === 'med' || d.cat === 'repair') {
    startUse(world, p, it.uid);
    return;
  } else {
    return;
  }
  world.events.push({ type: 'equip', id: p.id, item: it.id });
}
const SLOT_CAT = { w0: 'weapon', w1: 'weapon', melee: 'melee', armor: 'armor', helmet: 'helmet', backpack: 'backpack' };
function equipFromLoot(world, p, c, uid, slot) {
  if (typeof slot !== 'string' || !Object.hasOwn(SLOT_CAT, slot) || !Number.isInteger(uid)) return;
  const i = c.items.findIndex((s) => s && s.uid === uid);
  if (i < 0 || i >= c.revealed) return;
  const it = c.items[i];
  const cat = ITEMS[it.id].cat;
  if (cat !== SLOT_CAT[slot]) return;
  const old = slotGet(p, slot);
  if (bagUsed(p) > capacity(p) - extraSlots(old) + extraSlots(it)) return fail(world, p, cat === 'armor' ? '換了之後插袋放不下這麼多東西' : '新背包放不下這麼多東西');
  if (old) {
    detachSlot(p, slot);
    c.items[i] = old;
  } else {
    removeFromContainer(world, c, i);
  }
  attachSlot(p, slot, it);
  world.events.push({ type: 'pickup', id: p.id, item: it.id });
}
function attachSlot(p, slot, it) {
  if (slot === 'w0' || slot === 'w1') {
    const idx = slot === 'w0' ? 0 : 1;
    p.weapons[idx] = it;
    if (p.slot === idx) {
      p.reloadT = 0;
      p.fireCd = Math.max(p.fireCd, 0.35);
    }
  } else if (slot === 'melee') {
    p.melee = it;
    if (p.slot === 2) {
      p.swing = null;
      tmCancel(p);
      p.fireCd = Math.max(p.fireCd, 0.2);
    }
  } else {
    p[slot] = it;
  }
}
function swapItems(world, p, a, looting) {
  const listOf = (w) => (w === 'inv' ? p.inv : w === 'secure' ? (p.secure ??= []) : w === 'loot' && looting && a.c === looting.id ? looting.items : null);
  const la = listOf(a.from);
  const lb = listOf(a.to);
  if (!la || !lb || la === lb || !Number.isInteger(a.uid) || !Number.isInteger(a.with)) return;
  const i = la.findIndex((s) => s && s.uid === a.uid);
  const j = lb.findIndex((s) => s && s.uid === a.with);
  if (i < 0 || j < 0) return;
  const box = looting ? looting.items : null;
  if ((la === box && i >= looting.revealed) || (lb === box && j >= looting.revealed)) return;
  const x = la[i];
  const y = lb[j];
  const max = ITEMS[x.id].stack ?? 1;
  if (max > 1 && sameStack(x, y)) {
    if (y.n >= max) return;
    const k = Math.min(max - y.n, x.n);
    y.n += k;
    x.n -= k;
    if (x.n <= 0) {
      if (p.using && p.using.uid === x.uid) cancelUse(p);
      if (la === box) removeFromContainer(world, looting, i);
      else la.splice(i, 1);
    }
  } else {
    const secure = p.secure;
    if ((lb === secure && !canSecure(x.id)) || (la === secure && !canSecure(y.id))) return fail(world, p, '安全包只放得下小東西（貴重品、素材、鑰匙、醫療、彈藥、投擲物、修理工具）');
    if (box && looting.kind === 'stashbox' && (la === box || lb === box)) {
      const into = la === box ? y : x;
      const out = la === box ? x : y;
      if (isFree(into.id) !== isFree(out.id) && slotsLeft(looting, into.id) <= 0) return fail(world, p, '倉庫滿了');
    }
    if ((la === p.inv) !== (lb === p.inv)) {
      const into = lb === p.inv ? x : y;
      const out = lb === p.inv ? y : x;
      if (bagFree(p, into.id) !== bagFree(p, out.id) && bagSlotsLeft(p, into.id) <= 0) return fail(world, p, '背包滿了');
    }
    if (p.using && (p.using.uid === x.uid || p.using.uid === y.uid)) cancelUse(p);
    la[i] = y;
    lb[j] = x;
  }
  world.events.push({ type: 'moved', id: p.id });
}
function slotGet(p, slot) {
  if (slot === 'w0' || slot === 'w1') return p.weapons[slot === 'w0' ? 0 : 1];
  if (slot === 'melee' || slot === 'armor' || slot === 'helmet' || slot === 'backpack') return p[slot];
  return null;
}
function unequip(world, p, slot) {
  if (typeof slot !== 'string') return;
  const it = slotGet(p, slot);
  if (!it) return;
  const cap = capacity(p) - extraSlots(it);
  if (bagUsed(p) + bagCost(p, it) > cap || (bagFree(p, it.id) && bagSlotsLeft(p, it.id) <= 0)) return fail(world, p, '背包滿了');
  detachSlot(p, slot);
  p.inv.push(it);
  world.events.push({ type: 'equip', id: p.id, item: it.id });
}
function slotTo(world, p, a, looting) {
  const it = typeof a.slot === 'string' ? slotGet(p, a.slot) : null;
  if (!it) return;
  if (bagUsed(p) > capacity(p) - extraSlots(it)) return fail(world, p, '拿掉之後背包放不下這麼多東西');
  if (a.to === 'store') {
    if (!looting || a.c !== looting.id) return;
    if (!hasRoomFor(looting, it.id, looting.capacity ?? MAX_CONTAINER_ITEMS)) return fail(world, p, looting.kind === 'stashbox' ? '倉庫滿了' : looting.kind === 'tlocker' ? '置物櫃滿了' : looting.kind === 'tbox' ? '雜物箱滿了' : '放不下了');
    detachSlot(p, a.slot);
    looting.items.splice(looting.revealed, 0, it);
    looting.revealed++;
  } else if (a.to === 'drop') {
    if (world.safehouse) {
      if (!world.stash || !putInStash(world.stash, it)) return fail(world, p, '倉庫滿了');
    } else if (!dropToGround(world, p.x, p.y, it)) return fail(world, p, '地上放不下了');
    detachSlot(p, a.slot);
  } else return;
  world.events.push({ type: 'equip', id: p.id, item: it.id });
}
function detachSlot(p, slot) {
  if (slot === 'w0' || slot === 'w1') {
    const idx = slot === 'w0' ? 0 : 1;
    p.weapons[idx] = null;
    if (p.slot === idx) {
      p.reloadT = 0;
      if (p.weapons[1 - idx]) p.slot = 1 - idx;
      else if (p.melee) p.slot = 2;
    }
  } else if (slot === 'melee') {
    p.melee = null;
    if (p.slot === 2) {
      p.swing = null;
      tmCancel(p);
      p.slot = p.weapons[0] ? 0 : p.weapons[1] ? 1 : 0;
    }
  } else {
    p[slot] = null;
  }
}
