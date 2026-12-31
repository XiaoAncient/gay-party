import { coveredFrom, bulletRay } from './cover.js';
import { throwItem, throwLanding, THROW_RANGE } from './throwables.js';
import { NPC, NPC_SKILL, NOISE } from '../config.js';
import { tmZombie } from './trainmelee.js';
import { B, F, OPAQUE, OPAQUE_NO_BUSH, FLOOR_INFO, BLOCK_INFO } from './tiles.js';
import { lineClear, angleDiff, coverHides } from './visibility.js';
import { moveCircle } from './collision.js';
import { findPath, findNearest, walkableLine } from './pathfind.js';
import { fire, startReload, currentWeapon, updateWeaponTimers, roughFrom } from './combat.js';
import { canHear, emitNoise, stepNoise } from './noise.js';
import { openDoor } from './doors.js';
import { smokeBlocks, inFire } from './throwables.js';
import { zoneOf } from './zones.js';
import { usePortal, nextPortal, followTrail } from './portals.js';
import { say } from './voice.js';
import { npcInject, updateStims } from './stims.js';
import { updateSniper, sniperHear } from './sniper.js';
import { lightFx } from './light.js';
import { targetable, visibleIn, seeRate, trespasser, suspect, startEscort, escortTick } from './stealth.js';
import { diffOf } from './heist.js';
import { PUSH } from '../data/heist.js';
import { sentryProxy } from './sentry.js';
import { copSpecial, copStunned } from './copspecial.js';
const HALF_CONE = (NPC.coneDeg * Math.PI) / 360;
export const BOSS_HUNT = 45;
const ESCORT_RANGE = 14;
export const MOB_HUNT = 15;
export const MOB_SEARCH = [2, 3.5];
const SUPPRESS = { boss: { error: 4, hold: 3 }, mob: { error: 8, hold: 1.5 } };
const SUPPRESS_MIN = 8;
const SQUEEZE_R = 0.42;
const PATH_BUDGET = 3;
function suppressing(world, e, p) {
  const o = e.hitOrigin;
  if (!(e.huntUntil > world.time) || !o || world.time - o.t > SUPPRESS[e.boss ? 'boss' : 'mob'].hold) return false;
  if (!p || p.dead || p.downed || p.result) return false;
  const cw = currentWeapon(e);
  const d = Math.hypot(o.x - e.x, o.y - e.y);
  if (!cw || d < SUPPRESS_MIN || d > cw.def.range * 0.9) return false;
  return lineClear(world.map, OPAQUE, e.x, e.y, o.x, o.y) && !smokeBlocks(world, e.x, e.y, o.x, o.y);
}
function nearDoor(map, x, y) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const b = map.getBlock(Math.floor(x) + dx, Math.floor(y) + dy);
      if (b === B.DOOR || b === B.DOOR_OPEN) return true;
    }
  }
  return false;
}
function guarding(world, e) {
  return e.guard && !(e.huntUntil > world.time);
}
function bossHunt(world, e, hitter, from) {
  const until = world.time + BOSS_HUNT;
  e.huntUntil = until;
  const zone = world.zoneGrid ? zoneOf(world, e.x, e.y) : 0;
  for (const q of world.entities) {
    if (q === e || q.kind !== 'npc' || q.beast || q.dead || !q.guard || q.boss) continue;
    if (Math.hypot(q.x - e.x, q.y - e.y) > ESCORT_RANGE) continue;
    if (world.zoneGrid && zoneOf(world, q.x, q.y) !== zone) continue;
    q.huntUntil = until;
    if (q.state !== 'combat' && q.state !== 'chase') {
      q.targetId = hitter.id;
      enterCombat(world, q, from, 0.4);
    }
  }
}
export function turnToward(e, target, maxStep) {
  const d = angleDiff(target, e.angle);
  e.angle += Math.abs(d) <= maxStep ? d : Math.sign(d) * maxStep;
}
export function sightRange(t) {
  return NPC.visionRange * (t.kind === 'player' ? lightFx(t).noticed : 1);
}
export function canSee(world, e, t) {
  if ((e.blindT ?? 0) > 0) return false;
  const dx = t.x - e.x;
  const dy = t.y - e.y;
  const d = Math.hypot(dx, dy);
  if (d > sightRange(t)) {
    const sc = e.scope;
    if (!sc || d > sc.range || Math.abs(angleDiff(Math.atan2(dy, dx), e.angle)) > sc.half) return false;
    if (coverHides(world.map, e.x, e.y, t)) return false;
    return lineClear(world.map, OPAQUE, e.x, e.y, t.x, t.y) && !smokeBlocks(world, e.x, e.y, t.x, t.y);
  }
  const near = d <= NPC.nearRadius;
  if (near && !t.crouching) return lineClear(world.map, OPAQUE_NO_BUSH, e.x, e.y, t.x, t.y);
  if (Math.abs(angleDiff(Math.atan2(dy, dx), e.angle)) > HALF_CONE) return false;
  if (near) return lineClear(world.map, OPAQUE_NO_BUSH, e.x, e.y, t.x, t.y);
  if (coverHides(world.map, e.x, e.y, t)) return false;
  return lineClear(world.map, OPAQUE, e.x, e.y, t.x, t.y) && !smokeBlocks(world, e.x, e.y, t.x, t.y);
}
export function pickTarget(world, e) {
  const cur = e.targetId !== null ? world.byId.get(e.targetId) : null;
  if (cur && !cur.dead && !cur.downed && targetable(world, cur) && canSee(world, e, cur) && visibleIn(world, e, cur)) return { p: cur, sees: true };
  if (cur && !cur.dead && !cur.downed && e.lastHitBy === cur.id && world.time - e.lastHitTime < 2.5) return { p: cur, sees: false };
  let best = null;
  let bestD = Infinity;
  for (const q of world.players) {
    if (q.dead || q.result || q.downed || !targetable(world, q)) continue;
    const d = Math.hypot(q.x - e.x, q.y - e.y);
    if (d < bestD && canSee(world, e, q) && visibleIn(world, e, q)) {
      bestD = d;
      best = q;
    }
  }
  for (const q of world.ferals ?? []) {
    if (q.dead) continue;
    const d = Math.hypot(q.x - e.x, q.y - e.y);
    if (d < bestD && d <= NPC.visionRange && canSee(world, e, q)) {
      bestD = d;
      best = q;
    }
  }
  if (world.hs && e.police && !e.hsSpec && !e.sniper) {
    for (const k of world.hs.deps) {
      if (k.kind !== 'sentry' || k.broken || k.ammo <= 0) continue;
      const d = Math.hypot(k.x - e.x, k.y - e.y);
      if (d < bestD && canSee(world, e, sentryProxy(k))) {
        bestD = d;
        best = sentryProxy(k);
      }
    }
  }
  if (best) return { p: best, sees: true };
  return { p: cur && !cur.dead ? cur : null, sees: false };
}
export function updateNpc(world, e, dt) {
  if (e.dead) return;
  if (e.tied) {
    e.moveSpeed = 0;
    return;
  }
  if (e.grab) {
    if (world.time - e.grab.t <= 0.12) {
      e.moveSpeed = 0;
      return;
    }
    const g = world.byId.get(e.grab.id);
    e.grab = null;
    if (g && !g.dead && !g.downed) {
      e.targetId = g.id;
      e.angle = Math.atan2(g.y - e.y, g.x - e.x);
      enterCombat(world, e, g, 0.2);
    }
  }
  if (e.traid && (tmZombie(world, e, dt) || (e.zstunUntil ?? 0) > world.time)) {
    e.moveSpeed = 0;
    return;
  }
  updateWeaponTimers(world, e, dt);
  updateStims(world, e, dt);
  if (e.nadeCd > 0) e.nadeCd -= dt;
  const wasBlind = (e.blindT ?? 0) > 0;
  if (wasBlind) e.blindT = Math.max(0, e.blindT - dt);
  const bx = e.x;
  const by = e.y;
  e.laser = null;
  if (e.sniper) sniperHear(world, e);
  else hear(world, e);
  if (evadeFire(world, e, dt)) {
    if (e.hsSpec) copStunned(world, e);
    const moved = Math.hypot(e.x - bx, e.y - by);
    e.moveSpeed = moved / dt;
    stepNoise(world, e, moved, NOISE.jog);
    return;
  }
  if (wasBlind) {
    if (e.blindT > 0) {
      if (e.hsSpec) copStunned(world, e);
      turnToward(e, e.angle + (world.rng.float() - 0.5) * 2, NPC.turnRate * 0.5 * dt);
      e.moveSpeed = 0;
      return;
    }
    e.reactT = Math.max(e.reactT ?? 0, 0.5);
  }
  if (evadeGrenade(world, e, dt)) {
    if (e.hsSpec) copStunned(world, e);
    const moved = Math.hypot(e.x - bx, e.y - by);
    e.moveSpeed = moved / dt;
    stepNoise(world, e, moved, NOISE.jog);
    return;
  }
  if (npcInject(world, e, dt)) {
    e.moveSpeed = 0;
    return;
  }
  const { p, sees } = pickTarget(world, e);
  if (e.sniper) updateSniper(world, e, p, sees, dt);
  else if (!(e.hsSpec && copSpecial(world, e, p, sees, dt))) regular(world, e, p, sees, dt);
  const moved = e.portalTick === world.tick ? 0 : Math.hypot(e.x - bx, e.y - by);
  e.moveSpeed = moved / dt;
  const floor = world.map.getFloor(Math.floor(e.x), Math.floor(e.y));
  stepNoise(world, e, moved, (e.jogging ? NOISE.jog : NOISE.walk) * FLOOR_INFO[floor].noiseMul * (e.quietMul ?? 1));
}
function regular(world, e, p, sees, dt) {
  if (e.lastHitTime > e.handledHit) {
    e.handledHit = e.lastHitTime;
    const hitter = world.byId.get(e.lastHitBy);
    if (hitter && hitter.kind === 'player' && !hitter.dead && !hitter.downed) {
      const from = e.lastHitArea ? roughFrom(world, e, hitter) : e.lastHitFrom;
      e.hitOrigin = e.lastHitArea ? null : { x: from.x, y: from.y, t: world.time };
      if (e.boss) bossHunt(world, e, hitter, from);
      else e.huntUntil = Math.max(e.huntUntil ?? 0, world.time + MOB_HUNT);
      if (hitter !== p) {
        p = hitter;
        sees = canSee(world, e, hitter);
      }
      e.targetId = hitter.id;
      if (!sees && !e.blindHunt && e.state !== 'combat' && e.state !== 'chase') e.blindHunt = true;
      if (e.state === 'combat' || e.state === 'chase') {
        if (!sees) e.lastSeen = { x: from.x, y: from.y };
        if (!sees && e.state === 'chase') {
          if (suppressing(world, e, hitter)) enterCombat(world, e, from, 0.3);
          else if (!e.goal || Math.hypot(e.goal.x - from.x, e.goal.y - from.y) > 4) setGoal(e, from.x, from.y, 'chase', true);
        }
      } else {
        enterCombat(world, e, from, 0.25);
      }
    } else if (hitter && hitter.feral && !hitter.dead) {
      if (hitter !== p) {
        p = hitter;
        sees = canSee(world, e, hitter);
      }
      e.targetId = hitter.id;
      if (e.state !== 'combat') enterCombat(world, e, hitter, 0.2);
    }
  }
  if (e.state === 'escort') {
    const s = e.escort;
    if (s && p && sees && p.id !== s.id && suspect(world, p)) {
      const keep = e.awareness;
      e.awareness = s.other ?? 0;
      notice(world, e, p, sees, dt);
      if (e.state === 'escort') {
        s.other = e.awareness;
        e.awareness = keep;
        e.targetId = s.id;
      }
    } else if (s) s.other = Math.max(0, (s.other ?? 0) - 0.3 * dt);
  } else if (e.state !== 'combat' && e.state !== 'chase' && e.state !== 'hold') notice(world, e, p, sees, dt);
  switch (e.state) {
    case 'idle':
      idle(world, e, dt);
      break;
    case 'patrol': {
      const r = followPath(world, e, NPC.speedWalk, dt, true);
      if (r === 'failed' && e.route) e.routeI = (e.routeI + 1) % e.route.length;
      if (r !== 'moving') toIdle(world, e);
      break;
    }
    case 'investigate':
      if (followPath(world, e, e.jogging ? NPC.speedJog : NPC.speedWalk, dt, true) !== 'moving') toSearch(world, e, 4, 6);
      break;
    case 'search':
      if (guarding(world, e)) turnToward(e, e.look, 2.5 * dt);
      else lookAround(world, e, dt, 2.2);
      e.stateT -= dt;
      if (e.stateT <= 0) {
        setGoal(e, e.home.x, e.home.y, 'patrol', false);
        say(world, e, 'calm', 0.5);
      }
      break;
    case 'chase': {
      if (sees) {
        enterCombat(world, e, p, 0.15);
        break;
      }
      const r = followPath(world, e, NPC.speedJog, dt, true);
      if (holdCop(world, e) && e.path?.length && pathLeft(e) <= PUSH.stop) {
        toHold(e, pathPeek(world, e), e.goal ?? null);
        break;
      }
      if (r !== 'moving') {
        if (e.blindHunt && !e.boss) toSearch(world, e, MOB_SEARCH[0], MOB_SEARCH[1]);
        else toSearch(world, e, 5, 8);
        e.blindHunt = false;
        say(world, e, 'search', 0.8);
      }
      break;
    }
    case 'hold':
      if (sees) enterCombat(world, e, p, holdReact(world, e, p));
      else if (!holdCop(world, e) && world.time >= (e.pushGo ?? 0)) setGoal(e, e.holdFor.x, e.holdFor.y, 'chase', true);
      else if (!holdCop(world, e)) turnToward(e, Math.atan2(e.y - e.holdAt.y, e.x - e.holdAt.x), NPC.turnRate * dt);
      else turnToward(e, Math.atan2(e.holdAt.y - e.y, e.holdAt.x - e.x), NPC.turnRate * dt);
      break;
    case 'combat':
      combat(world, e, p, sees, dt);
      break;
    case 'escort':
      escortTick(world, e, dt);
      break;
    default:
      toIdle(world, e);
  }
}
function evadeFire(world, e, dt) {
  if (!inFire(world, e.x, e.y, 0.4)) {
    e.fireEsc = null;
    e.fireEscRetry = 0;
    return false;
  }
  const map = world.map;
  if (!e.fireEsc || !e.fireEsc.length) {
    e.fireEsc = null;
    if (world.time < (e.fireEscRetry ?? 0)) return false;
    const pad = 0.4 + (e.radius ?? 0.3);
    const path = findNearest(map, Math.floor(e.x), Math.floor(e.y), (tx, ty) => !inFire(world, tx + 0.5, ty + 0.5, pad), 400, Boolean(e.noDoors));
    if (!path || !path.length) {
      e.fireEscRetry = world.time + 0.5;
      return false;
    }
    e.fireEsc = path;
  }
  const path = e.fireEsc;
  while (path.length > 1 && walkableLine(map, e.x, e.y, path[1][0], path[1][1], e.radius)) path.shift();
  const [wx, wy] = path[0];
  const dx = wx - e.x;
  const dy = wy - e.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.3) {
    path.shift();
    if (!path.length) e.fireEsc = null;
    return true;
  }
  const doorX = Math.floor(wx);
  const doorY = Math.floor(wy);
  if (!e.noDoors && map.getBlock(doorX, doorY) === B.DOOR && len < 1.4) openDoor(world, doorX, doorY, e);
  const sp = NPC.speedJog * dt;
  const ox = e.x;
  const oy = e.y;
  moveCircle(map, e, (dx / len) * sp, (dy / len) * sp, e.radius);
  turnToward(e, Math.atan2(dy, dx), NPC.turnRate * dt);
  e.path = null;
  e.awareness = Math.max(e.awareness, 0.6);
  if (Math.hypot(e.x - ox, e.y - oy) < sp * 0.2) {
    e.fireEsc = null;
    e.fireEscRetry = world.time + 0.5;
    return false;
  }
  return true;
}
function evadeGrenade(world, e, dt) {
  let g = null;
  let best = 6;
  for (const t of world.throwables) {
    if (t.kind !== 'frag') continue;
    const d = Math.hypot(t.x - e.x, t.y - e.y);
    if (d < best && lineClear(world.map, OPAQUE, e.x, e.y, t.x, t.y)) {
      best = d;
      g = t;
    }
  }
  if (!g) return false;
  if (e.evadeG !== g.id) {
    e.evadeG = g.id;
    say(world, e, 'nade');
  }
  let ax = e.x - g.x;
  let ay = e.y - g.y;
  const len = Math.hypot(ax, ay) || 1;
  ax /= len;
  ay /= len;
  const sp = NPC.speedJog * dt;
  const ox = e.x;
  const oy = e.y;
  moveCircle(world.map, e, ax * sp, ay * sp, e.radius);
  if (Math.hypot(e.x - ox, e.y - oy) < sp * 0.3) moveCircle(world.map, e, -ay * sp, ax * sp, e.radius);
  turnToward(e, Math.atan2(ay, ax), NPC.turnRate * dt);
  e.awareness = Math.max(e.awareness, 0.6);
  return true;
}
function holdCop(world, e) {
  return Boolean(world.hs?.alarm) && Boolean(e.police) && !e.hsSpec && !e.sniper && !(e.hsPush > world.time);
}
function toHold(e, at, from) {
  e.state = 'hold';
  e.awareness = 1;
  e.holdAt = { x: at.x, y: at.y };
  e.holdFor = from ? { x: from.x, y: from.y } : { x: at.x, y: at.y };
  e.goal = null;
  e.path = null;
  e.jogging = false;
  e.flank = null;
}
function pathLeft(e) {
  let len = 0;
  let px = e.x;
  let py = e.y;
  for (const [x, y] of e.path) {
    len += Math.hypot(x - px, y - py);
    px = x;
    py = y;
  }
  return len;
}
function pathPeek(world, e) {
  let last = { x: e.path[0][0], y: e.path[0][1] };
  for (const [x, y] of e.path) {
    if (!lineClear(world.map, OPAQUE, e.x, e.y, x, y)) break;
    last = { x, y };
  }
  return last;
}
function holdReact(world, e, p) {
  const a = Math.atan2(p.y - e.y, p.x - e.x);
  return Math.abs(angleDiff(a, e.angle)) < PUSH.cone ? world.rng.range(PUSH.react[0], PUSH.react[1]) : undefined;
}
export function setGoal(e, x, y, state, jog) {
  e.state = state;
  e.goal = { x, y };
  e.path = null;
  e.repathT = 0;
  e.jogging = jog;
  e.stuckT = 0;
  e.stuckCount = 0;
  e.pathFailT = 0;
}
function toIdle(world, e) {
  e.state = 'idle';
  e.stateT = world.rng.range(3, 8);
  e.goal = null;
  e.path = null;
  e.jogging = false;
  e.shouted = false;
  e.blindHunt = false;
}
function toSearch(world, e, min, max) {
  e.state = 'search';
  e.stateT = world.rng.range(min, max);
  e.jogging = false;
  e.goal = null;
  e.path = null;
}
function skillOf(e) {
  return NPC_SKILL[e.skill] ?? NPC_SKILL.normal;
}
const NADE = { cd: 20, global: 5, min: 4, err: 1.5 };
const NPC_THROWS = { frag: { id: 'throw_frag', min: 4 }, molotov: { id: 'throw_molotov', min: 5 }, flash: { id: 'throw_flash', min: 11 }, smoke: { id: 'throw_smoke', min: 2 } };
export function carriesThrow(e, kind) {
  return Boolean(e.inv) && e.inv.some((s) => s.id === NPC_THROWS[kind].id && s.n > 0);
}
export function pickThrow(world, e, x, y, kinds) {
  if ((e.blindT ?? 0) > 0 || (e.nadeCd ?? 0) > 0 || !e.inv) return null;
  if (world.time - (world.npcNadeAt ?? -99) < NADE.global) return null;
  const d = Math.hypot(x - e.x, y - e.y);
  if (d > THROW_RANGE) return null;
  const ok = kinds.filter((k) => carriesThrow(e, k) && d >= NPC_THROWS[k].min);
  if (!ok.length) return null;
  return ok.length === 1 ? ok[0] : ok[Math.floor(world.rng.float() * ok.length)];
}
const FLUSH = ['frag', 'molotov', 'flash'];
const NADE_SAFE = { frag: 3, molotov: 4, flash: 10, smoke: 1.5 };
export function throwNade(world, e, x, y, kind = 'frag') {
  let tx = x + world.rng.range(-NADE.err, NADE.err);
  let ty = y + world.rng.range(-NADE.err, NADE.err);
  const safe = NADE_SAFE[kind] ?? 3;
  const d = Math.hypot(tx - e.x, ty - e.y);
  if (d < safe) {
    const k = d > 1e-3 ? safe / d : 0;
    tx = k ? e.x + (tx - e.x) * k : e.x + Math.cos(e.angle) * safe;
    ty = k ? e.y + (ty - e.y) * k : e.y + Math.sin(e.angle) * safe;
  }
  const land = throwLanding(world, e.x, e.y, tx, ty);
  if (Math.hypot(land.x - e.x, land.y - e.y) < safe - 0.01) return false;
  e.throwCd = 0;
  e.angle = Math.atan2(ty - e.y, tx - e.x);
  if (!throwItem(world, e, kind, tx, ty)) return false;
  e.nadeCd = NADE.cd;
  world.npcNadeAt = world.time;
  if (kind !== 'flash') emitNoise(world, e.x, e.y, 14, 'shout', e.id);
  say(world, e, kind);
  return true;
}
function flankSpot(world, e, p) {
  const map = world.map;
  const base = Math.atan2(e.y - p.y, e.x - p.x);
  const r = Math.max(6, Math.min(11, Math.hypot(e.x - p.x, e.y - p.y)));
  let best = null;
  let bd = Infinity;
  const rings = world.hs ? [r, 4.5, 8, 10] : [r];
  const offs = world.hs ? [0.6, -0.6, 1, -1, 1.5, -1.5, 2, -2] : [1, -1, 1.5, -1.5, 2, -2];
  for (const rr of rings) for (const off of offs) {
    const x = p.x + Math.cos(base + off) * rr;
    const y = p.y + Math.sin(base + off) * rr;
    if (!map.inBounds(x, y) || map.isSolid(Math.floor(x), Math.floor(y))) continue;
    if (!lineClear(map, OPAQUE, x, y, p.x, p.y)) continue;
    if (coveredFrom(world, { id: e.id, x, y }, p)) continue;
    if (world.hs && hardBlocked(world, { id: e.id, x, y }, p)) continue;
    const d = Math.hypot(x - e.x, y - e.y);
    if (d < bd) {
      bd = d;
      best = { x, y };
    }
  }
  return best;
}
const HARD_RETRY = 5;
function hardBlocked(world, e, p) {
  const d = Math.hypot(p.x - e.x, p.y - e.y);
  if (d < 0.5) return false;
  const r = bulletRay(world, { x: e.x, y: e.y, dx: (p.x - e.x) / d, dy: (p.y - e.y) / d, ox: e.x, oy: e.y, aim: null, shooter: e.id }, d);
  if (!r.hit || r.dist >= d - (p.radius ?? 0.3)) return false;
  const b = world.map.getBlock(r.tx, r.ty);
  return b !== B.BARRIER && b !== B.BARRIER_DMG;
}
export function enterCombat(world, e, pos, react) {
  e.state = 'combat';
  e.alertAt = world.time;
  e.lastSeen = { x: pos.x, y: pos.y };
  e.aimAt = { x: pos.x, y: pos.y };
  e.lostT = 0;
  e.awareness = 1;
  e.goal = null;
  e.path = null;
  e.jogging = false;
  e.reactT = (react ?? world.rng.range(NPC.reaction[0], NPC.reaction[1])) * skillOf(e).react;
  e.combatStart = world.time;
  e.burstLeft = world.rng.int(3, 6);
  e.burstCd = 0;
  e.strafeT = 0;
  if (!e.shouted) {
    e.shouted = true;
    emitNoise(world, e.x, e.y, NOISE.shout, 'shout', e.id);
    say(world, e, 'spot');
  }
}
function idle(world, e, dt) {
  if (e.route) return routeIdle(world, e, dt);
  if (guarding(world, e)) {
    if (Math.hypot(e.x - e.home.x, e.y - e.home.y) > 1.2) {
      setGoal(e, e.home.x, e.home.y, 'patrol', false);
      return;
    }
    e.lookT -= dt;
    if (e.lookT <= 0) {
      e.lookT = world.rng.range(1.5, 3.5);
      e.look = e.post + world.rng.range(-(e.lookSpan ?? 0.7), e.lookSpan ?? 0.7);
    }
    turnToward(e, e.look, 1.8 * dt);
    return;
  }
  lookAround(world, e, dt, 1);
  e.stateT -= dt;
  if (e.stateT > 0) return;
  const pt = randomOpenPoint(world, e.home.x, e.home.y, NPC.homeRadius);
  if (pt) setGoal(e, pt.x, pt.y, 'patrol', false);
  else e.stateT = 3;
}
function routeIdle(world, e, dt) {
  const r = e.route;
  const pt = r[e.routeI] ?? r[0];
  if (Math.hypot(e.x - pt.x, e.y - pt.y) > 1.2) {
    e.home = { x: pt.x, y: pt.y };
    setGoal(e, pt.x, pt.y, 'patrol', false);
    return;
  }
  if (!(e.routeWait > 0)) e.routeWait = pt.wait * world.rng.range(0.8, 1.25);
  lookAround(world, e, dt, 1);
  e.routeWait -= dt;
  if (e.routeWait > 0) return;
  e.routeWait = 0;
  e.routeI = (e.routeI + 1) % r.length;
  const n = r[e.routeI];
  e.home = { x: n.x, y: n.y };
  setGoal(e, n.x, n.y, 'patrol', false);
}
function lookAround(world, e, dt, mul) {
  e.lookT -= dt * mul;
  if (e.lookT <= 0) {
    e.lookT = world.rng.range(1.5, 3.5);
    e.look = e.angle + world.rng.range(-1.6, 1.6);
  }
  turnToward(e, e.look, 1.8 * mul * dt);
}
function randomOpenPoint(world, cx, cy, r) {
  const map = world.map;
  for (let i = 0; i < 8; i++) {
    const a = world.rng.range(-Math.PI, Math.PI);
    const d = world.rng.range(1, r);
    const tx = Math.floor(cx + Math.cos(a) * d);
    const ty = Math.floor(cy + Math.sin(a) * d);
    if (!map.isSolid(tx, ty) && map.getFloor(tx, ty) !== F.WATER && map.getBlock(tx, ty) !== B.BUSH) return { x: tx + 0.5, y: ty + 0.5 };
  }
  return null;
}
function notice(world, e, p, sees, dt) {
  if (!sees) {
    e.awareness = Math.max(0, e.awareness - 0.3 * dt);
    return;
  }
  const d = Math.hypot(p.x - e.x, p.y - e.y);
  e.targetId = p.id;
  let rate = world.hs && !world.hs.alarm ? seeRate(d) : d <= NPC.nearRadius ? 8 : 2.4 * (1 - (0.65 * d) / sightRange(p));
  if (p.crouching) rate *= 0.55;
  if (p.detectMul) rate *= p.detectMul;
  if (world.hs) rate *= diffOf(world.hs).detect;
  if (p.sprinting) rate *= 1.3;
  else if (Math.hypot(p.vx, p.vy) < 0.3) rate *= 0.75;
  if (e.state === 'investigate' || e.state === 'search') rate *= 1.5;
  e.awareness += rate * dt;
  if (e.awareness >= 1) {
    if (world.hs && !world.hs.alarm && trespasser(world, p)) startEscort(world, e, p);
    else enterCombat(world, e, p);
  } else if (e.awareness > 0.35 && (e.state === 'idle' || e.state === 'patrol')) {
    if (e.op) {
      e.look = Math.atan2(p.y - e.y, p.x - e.x);
      toSearch(world, e, 3, 5);
    } else setGoal(e, p.x, p.y, 'investigate', false);
    say(world, e, 'hear', 0.7);
  }
}
function hear(world, e) {
  for (const n of world.noises) {
    if (n.id <= e.lastNoise) continue;
    e.lastNoise = n.id;
    if (n.sourceId === e.id || e.state === 'combat' || e.state === 'escort' || n.crouch) continue;
    const src = world.byId.get(n.sourceId);
    const ally = src && src.kind === 'npc';
    if (src && src.kind === 'player' && !targetable(world, src)) continue;
    const quiet = n.kind === 'step' || n.kind === 'reload' || n.kind === 'door' || n.kind === 'search' || n.kind === 'swing';
    if (ally && (quiet || src.beast || n.kind === 'meleeHit')) continue;
    if (!canHear(world, n, e.x, e.y, NPC.hearing, NPC.hearingMax)) continue;
    const fuzz = Math.hypot(n.x - e.x, n.y - e.y) * 0.12;
    let tx = n.x + (world.rng.float() * 2 - 1) * fuzz;
    let ty = n.y + (world.rng.float() * 2 - 1) * fuzz;
    if (world.zoneGrid && zoneOf(world, tx, ty) !== (n.zone ?? 0)) {
      tx = n.x;
      ty = n.y;
    }
    if (e.state === 'hold') {
      if (!ally && (n.kind === 'gun' || n.kind === 'explosion')) e.holdAt = { x: tx, y: ty };
      continue;
    }
    if (e.state === 'chase') {
      if (!ally && n.kind === 'gun' && (!e.guard || e.huntUntil > world.time)) e.goal = { x: tx, y: ty };
      continue;
    }
    if (guarding(world, e)) {
      e.look = Math.atan2(n.y - e.y, n.x - e.x);
      e.awareness = Math.min(0.9, e.awareness + (quiet ? 0.25 : 0.45));
      if (e.state !== 'search') {
        toSearch(world, e, 3, 5);
        say(world, e, 'hear', 0.5);
      }
      continue;
    }
    if (quiet) e.awareness = Math.min(0.9, e.awareness + 0.25);
    e.look = Math.atan2(n.y - e.y, n.x - e.x);
    if (e.state === 'investigate' && e.goal && Math.hypot(e.goal.x - tx, e.goal.y - ty) < 4) {
      e.goal = { x: tx, y: ty };
      e.jogging = e.jogging || !quiet;
      continue;
    }
    const was = e.state;
    setGoal(e, tx, ty, 'investigate', !quiet);
    if (was === 'idle' || was === 'patrol') say(world, e, 'hear', 0.6);
  }
}
export function followPath(world, e, speed, dt, faceMove) {
  const map = world.map;
  if (!e.goal) return 'arrived';
  let goal = e.goal;
  if (world.zoneGrid && e.zoneBound && zoneOf(world, goal.x, goal.y) !== zoneOf(world, e.x, e.y)) {
    e.goal = null;
    return 'failed';
  }
  if (world.zoneGrid) {
    const hop = nextPortal(world, zoneOf(world, e.x, e.y), zoneOf(world, goal.x, goal.y));
    if (hop) {
      if (Math.hypot(hop.ax - e.x, hop.ay - e.y) < 0.8) {
        usePortal(world, e, hop);
        e.path = null;
        e.hopId = null;
        return 'moving';
      }
      goal = { x: hop.ax, y: hop.ay };
      if (e.hopId !== hop.id) {
        e.hopId = hop.id;
        e.path = null;
      }
    } else if (e.hopId != null) {
      e.hopId = null;
      e.path = null;
    }
  }
  if (goal === e.goal && Math.hypot(e.goal.x - e.x, e.goal.y - e.y) < 0.5) {
    e.path = null;
    return 'arrived';
  }
  e.repathT -= dt;
  if (!e.path || e.repathT <= 0) {
    if (e.pathFailT > 0) {
      e.pathFailT -= dt;
      return 'failed';
    }
    const fg = e.failGoal;
    if (fg && world.time < fg.until && Math.hypot(fg.x - e.goal.x, fg.y - e.goal.y) < 3) {
      e.goal = null;
      return 'failed';
    }
    if (e.zoneBound) {
      if (world.pathTick !== world.tick) {
        world.pathTick = world.tick;
        world.pathCount = 0;
      }
      if (++world.pathCount > PATH_BUDGET) return 'moving';
    }
    e.path = findPath(map, Math.floor(e.x), Math.floor(e.y), Math.floor(goal.x), Math.floor(goal.y), 12000, Boolean(e.noDoors));
    e.repathT = 1.5;
    if (!e.path) {
      e.pathFailT = 1;
      e.failGoal = { x: e.goal.x, y: e.goal.y, until: world.time + 3 };
      e.goal = null;
      return 'failed';
    }
  }
  while (e.path.length > 1 && walkableLine(map, e.x, e.y, e.path[1][0], e.path[1][1], e.radius)) e.path.shift();
  const via = goal !== e.goal;
  if (!e.path.length) return via ? 'moving' : 'arrived';
  const [wx, wy] = e.path[0];
  const dx = wx - e.x;
  const dy = wy - e.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.3) {
    e.path.shift();
    return e.path.length || via ? 'moving' : 'arrived';
  }
  const tx = Math.floor(wx);
  const ty = Math.floor(wy);
  if (!e.noDoors && map.getBlock(tx, ty) === B.DOOR && len < 1.4) openDoor(world, tx, ty, e);
  const tile = map.getBlock(Math.floor(e.x), Math.floor(e.y));
  const sp = speed * (e.moveMul ?? 1) * FLOOR_INFO[map.getFloor(Math.floor(e.x), Math.floor(e.y))].speedMul * BLOCK_INFO[tile].speedMul * dt;
  const ox = e.x;
  const oy = e.y;
  const doorBoss = Boolean(e.zboss && world.zm?.train) && nearDoor(map, e.x, e.y);
  const r = (e.squeezeT > world.time && !nearDoor(map, e.x, e.y)) || doorBoss ? Math.min(e.radius, SQUEEZE_R) : e.radius;
  moveCircle(map, e, (dx / len) * sp, (dy / len) * sp, r);
  if (faceMove) turnToward(e, Math.atan2(dy, dx), (e.turnRate ?? NPC.turnRate) * dt);
  if (Math.hypot(e.x - ox, e.y - oy) < sp * 0.2) {
    e.stuckT += dt;
    if (e.stuckT > 0.8) {
      e.stuckT = 0;
      e.path = null;
      if (e.radius > SQUEEZE_R && !e.horde && !nearDoor(map, e.x, e.y)) e.squeezeT = world.time + 2.5;
      if (++e.stuckCount > 3) {
        e.goal = null;
        return 'failed';
      }
    }
  } else {
    e.stuckT = 0;
  }
  return 'moving';
}
function combat(world, e, p, sees, dt) {
  if (!p || p.dead) {
    e.targetId = null;
    toIdle(world, e);
    return;
  }
  e.targetId = p.id;
  if (sees) {
    e.lastSeen = { x: p.x, y: p.y };
    e.lastVel = { x: p.vx || 0, y: p.vy || 0 };
    e.lostT = 0;
    e.nadeTried = false;
    e.blindHunt = false;
  } else {
    e.lostT += dt;
    if (e.lostT > 0.8 && !suppressing(world, e, p) && !(e.flank && holdCop(world, e))) {
      if (!e.nadeTried) {
        e.nadeTried = true;
        const kind = pickThrow(world, e, e.lastSeen.x, e.lastSeen.y, FLUSH);
        if (kind && world.rng.chance(0.4)) throwNade(world, e, e.lastSeen.x, e.lastSeen.y, kind);
        e.flashTried = false;
      }
      if (guarding(world, e)) {
        toSearch(world, e, 4, 7);
        e.look = Math.atan2(e.lastSeen.y - e.y, e.lastSeen.x - e.x);
        say(world, e, 'lost', 0.7);
        return;
      }
      if (holdCop(world, e)) {
        toHold(e, e.lastSeen, e.lastSeen);
        return;
      }
      const guess = followTrail(world, e, p) ?? guessWhere(world, e);
      setGoal(e, guess.x, guess.y, 'chase', true);
      say(world, e, 'lost', 0.7);
      return;
    }
  }
  if (sees) {
    if (!e.aimAt) e.aimAt = { x: p.x, y: p.y };
    const k = Math.min(1, skillOf(e).track * dt);
    e.aimAt.x += (p.x - e.aimAt.x) * k;
    e.aimAt.y += (p.y - e.aimAt.y) * k;
  }
  if (sees && !e.flashTried && p.kind === 'player') {
    const kind = pickThrow(world, e, p.x, p.y, ['flash']);
    if (kind) {
      e.flashTried = true;
      if (world.rng.chance(0.35)) throwNade(world, e, p.x, p.y, kind);
    }
  }
  const at = sees ? e.aimAt : e.lastSeen;
  turnToward(e, Math.atan2(at.y - e.y, at.x - e.x), NPC.turnRate * dt);
  const hard = sees && Boolean(world.hs) && hardBlocked(world, e, p);
  const covered = sees && (hard || coveredFrom(world, e, p));
  if (sees && !hard && world.hs && e.police && p.kind === 'player') world.hs.seenAt = world.time;
  if (covered) e.coverT = (e.coverT ?? 0) + dt;
  else if (sees) {
    e.coverT = 0;
    e.coverPlan = false;
  }
  if (covered && e.coverT > 1.2 && !e.coverPlan && !e.flank) {
    e.coverPlan = true;
    const kind = pickThrow(world, e, p.x, p.y, FLUSH);
    if (kind && world.rng.chance(0.6)) throwNade(world, e, p.x, p.y, kind);
    else if (!guarding(world, e) && (e.type !== 'scav' || world.rng.chance(0.6))) {
      const spot = flankSpot(world, e, p);
      if (spot) {
        e.flank = { x: spot.x, y: spot.y, t: 8 };
        e.path = null;
        e.repathT = 0;
        say(world, e, 'flank', 0.7);
      }
    }
  }
  if (hard && e.coverPlan && !e.flank && e.coverT > HARD_RETRY) {
    e.coverPlan = false;
    e.coverT = 0;
  }
  combatMove(world, e, sees, dt);
  if (e.burstCd > 0) e.burstCd -= dt;
  if (sees) {
    e.reactT -= dt;
    if (e.reactT <= 0 && !(e.flank && covered) && !hard) shoot(world, e, p);
  } else if (suppressing(world, e, p)) {
    e.aimAt = { x: e.hitOrigin.x, y: e.hitOrigin.y };
    e.lastSeen = { x: e.hitOrigin.x, y: e.hitOrigin.y };
    e.reactT -= dt;
    if (e.reactT <= 0) shoot(world, e, e.hitOrigin, SUPPRESS[e.boss ? 'boss' : 'mob'].error);
  }
}
function guessWhere(world, e) {
  const v = e.lastVel;
  const at = e.lastSeen;
  if (!v || Math.hypot(v.x, v.y) < 0.5) return at;
  const gx = at.x + v.x * 1.5;
  const gy = at.y + v.y * 1.5;
  return walkableLine(world.map, at.x, at.y, gx, gy, 0.2) ? { x: gx, y: gy } : at;
}
function combatMove(world, e, sees, dt) {
  if (e.flank) {
    e.flank.t -= dt;
    e.goal = { x: e.flank.x, y: e.flank.y };
    const r = followPath(world, e, NPC.speedJog, dt, false);
    if (r !== 'moving' || e.flank.t <= 0) {
      e.flank = null;
      e.coverPlan = false;
      e.coverT = 0;
    }
    return;
  }
  const cw = currentWeapon(e);
  const d = Math.hypot(e.lastSeen.x - e.x, e.lastSeen.y - e.y);
  const want = cw ? Math.min(cw.def.range * 0.6, 9) : 6;
  if (guarding(world, e) && Math.hypot(e.x - e.home.x, e.y - e.home.y) > 5) {
    e.goal = { x: e.home.x, y: e.home.y };
    followPath(world, e, NPC.speedWalk, dt, false);
    return;
  }
  if (guarding(world, e) && (!sees || d > want + 3)) return;
  if (!sees && holdCop(world, e)) return;
  if (!sees || d > want + 3) {
    const g = e.traid && e.raidSpot ? e.raidSpot : e.lastSeen;
    e.goal = { x: g.x, y: g.y };
    followPath(world, e, NPC.speedWalk, dt, false);
    return;
  }
  const ux = (e.lastSeen.x - e.x) / d;
  const uy = (e.lastSeen.y - e.y) / d;
  let mx = 0;
  let my = 0;
  if (d < 3.5) {
    mx = -ux;
    my = -uy;
  } else {
    e.strafeT -= dt;
    if (e.strafeT <= 0) {
      e.strafeDir = world.rng.chance(0.5) ? 1 : -1;
      e.strafeT = world.rng.range(0.8, 1.8);
      e.strafeHold = world.rng.chance(0.35);
    }
    if (!e.strafeHold) {
      mx = -uy * e.strafeDir;
      my = ux * e.strafeDir;
    }
  }
  if (mx === 0 && my === 0) return;
  const sp = NPC.speedWalk * 0.8 * (e.moveMul ?? 1) * dt;
  const ox = e.x;
  const oy = e.y;
  moveCircle(world.map, e, mx * sp, my * sp, e.radius);
  if (Math.hypot(e.x - ox, e.y - oy) < sp * 0.3) e.strafeDir *= -1;
}
export function allyInLine(world, e, dist, widen = 0) {
  const dx = Math.cos(e.angle);
  const dy = Math.sin(e.angle);
  for (const o of world.entities) {
    if (o === e || o.dead || o.kind !== 'npc' || o.feral) continue;
    if (e.traid && !o.traid) continue;
    const ox = o.x - e.x;
    const oy = o.y - e.y;
    const along = ox * dx + oy * dy;
    if (along <= 0 || along > dist) continue;
    const side = Math.abs(ox * dy - oy * dx);
    if (side < o.radius + 0.3 + along * (0.12 + widen)) return true;
  }
  return false;
}
function shoot(world, e, p, extra = 0) {
  const cw = currentWeapon(e);
  if (!cw || e.reloadT > 0) return;
  if (cw.inst.mag <= 0) {
    startReload(world, e);
    say(world, e, 'reload', 0.6);
    return;
  }
  if (Math.hypot(p.x - e.x, p.y - e.y) > cw.def.range * 0.9) return;
  const at = e.aimAt ?? p;
  if (Math.abs(angleDiff(Math.atan2(at.y - e.y, at.x - e.x), e.angle)) > 0.2) return;
  if (e.burstCd > 0) return;
  const sk = skillOf(e);
  const aimError = sk.aimError + (world.time - e.combatStart < 1 ? sk.opening : 0) + extra;
  const dist = Math.hypot(p.x - e.x, p.y - e.y);
  const widen = extra ? Math.tan(((aimError + cw.def.spread) * Math.PI) / 180) : 0;
  if (allyInLine(world, e, extra ? cw.def.range : dist, widen)) {
    e.strafeT = 0;
    return;
  }
  e.aimError = aimError;
  if (!fire(world, e, e.angle, false, e.moveSpeed > NPC.speedWalk * 1.1)) return;
  if (cw.def.auto) {
    if (--e.burstLeft <= 0) {
      e.burstLeft = world.rng.int(3, 6);
      e.burstCd = world.rng.range(0.5, 0.9);
    }
  } else {
    e.burstCd = world.rng.range(0.3, 0.65);
  }
}
