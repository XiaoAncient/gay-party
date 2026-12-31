import { ENEMIES } from '../data/enemies.js';
import { NPC, NPC_SKILL } from '../config.js';
import { OPAQUE, F, B } from './tiles.js';
import { castRayMask, rayCircle, lineClear, angleDiff } from './visibility.js';
import { currentWeapon, fire, startReload, roughFrom } from './combat.js';
import { canHear } from './noise.js';
import { zoneOf } from './zones.js';
import { findNearest } from './pathfind.js';
import { say } from './voice.js';
import { canSee, sightRange, followPath, turnToward, throwNade, carriesThrow, pickThrow, allyInLine } from './ai.js';
const DIRS = 16;
const ray = { dist: 0, tx: 0, ty: 0, hit: false };
const PERCH = { radius: 14, spacing: 6, max: 3, spawnSafe: 40, minView: 18 };
const AIM_ON = 0.035;
const FLASH = [11, 14];
const SMOKE_CD = 15;
const SEEK = 1.5;
const SUSPECT = 0.35;
const RELOC = { near: 60, look: 1.5, max: 15, gap: 20 };
export function sniperDef(e) {
  return ENEMIES[e.type]?.sniper ?? null;
}
function skillOf(e) {
  return NPC_SKILL[e.skill] ?? NPC_SKILL.normal;
}
function sightLines(map, x, y, range) {
  const out = [];
  for (let i = 0; i < DIRS; i++) {
    const a = (i / DIRS) * Math.PI * 2 - Math.PI;
    const r = castRayMask(map, OPAQUE, x, y, Math.cos(a), Math.sin(a), range, ray);
    out.push({ a, len: r.hit ? r.dist : range });
  }
  return out.sort((p, q) => q.len - p.len);
}
function makePerch(map, x, y, range) {
  const lines = sightLines(map, x, y, range);
  const far = lines.filter((l) => l.len >= PERCH.minView);
  return { x, y, views: (far.length ? far : lines.slice(0, 3)).map((l) => l.a) };
}
function standable(map, x, y) {
  return !map.isSolid(x, y) && map.getFloor(x, y) !== F.WATER && map.getBlock(x, y) !== B.BUSH;
}
function watchesSpawn(world, x, y, range) {
  for (const s of world.mapDef?.spawns ?? []) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < PERCH.spawnSafe) return true;
    if (d < range + 5 && lineClear(world.map, OPAQUE, x, y, s.x, s.y)) return true;
  }
  return false;
}
function pickPerches(world, hx, hy, S) {
  const map = world.map;
  const sx = Math.floor(hx);
  const sy = Math.floor(hy);
  const zone = world.zoneGrid ? zoneOf(world, hx, hy) : 0;
  const R = PERCH.radius;
  const seen = new Set([sy * map.w + sx]);
  const queue = [[sx, sy]];
  const cands = [];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    if (x % 2 === 0 && y % 2 === 0 && standable(map, x, y)) {
      const cx = x + 0.5;
      const cy = y + 0.5;
      if (!watchesSpawn(world, cx, cy, S.scope)) {
        const lines = sightLines(map, cx, cy, S.scope);
        cands.push({ x: cx, y: cy, score: lines[0].len + lines[1].len + lines[2].len + lines[3].len });
      }
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const k = ny * map.w + nx;
      if (seen.has(k) || !map.inBounds(nx, ny) || map.isSolid(nx, ny) || Math.hypot(nx - sx, ny - sy) > R) continue;
      if (world.zoneGrid && zoneOf(world, nx + 0.5, ny + 0.5) !== zone) continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  cands.sort((p, q) => q.score - p.score || p.y - q.y || p.x - q.x);
  const out = [];
  for (const c of cands) {
    if (out.length >= PERCH.max) break;
    if (out.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < PERCH.spacing)) continue;
    out.push(c);
  }
  return out;
}
export function setupSniper(world, e, sp) {
  const S = sniperDef(e);
  if (!S) return;
  e.sniper = true;
  e.scope = { range: S.scope, half: (S.cone * Math.PI) / 360 };
  const map = world.map;
  let pts;
  if (S.roam && Array.isArray(sp.route) && sp.route.length) {
    pts = sp.route.map(([x, y]) => openNear(map, x, y)).filter((pt) => pt && !watchesSpawn(world, pt.x, pt.y, S.scope));
  } else {
    pts = pickPerches(world, e.x, e.y, S);
    pts.sort((p, q) => Math.hypot(p.x - e.x, p.y - e.y) - Math.hypot(q.x - e.x, q.y - e.y));
  }
  if (!pts.length) pts = [{ x: e.x, y: e.y }];
  e.perches = pts.map((p) => makePerch(map, p.x, p.y, S.scope));
  e.perchI = 0;
  e.x = e.home.x = e.perches[0].x;
  e.y = e.home.y = e.perches[0].y;
  e.angle = e.look = e.perches[0].views[0];
  e.state = 'perch';
  e.stateT = S.scan[0];
  e.holdT = 0;
  e.needT = S.aim;
  e.laser = null;
}
function openNear(map, x, y) {
  for (let r = 0; r <= 6; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const tx = Math.floor(x) + dx;
        const ty = Math.floor(y) + dy;
        if (map.inBounds(tx, ty) && standable(map, tx, ty)) return { x: tx + 0.5, y: ty + 0.5 };
      }
    }
  }
  return null;
}
export function sniperHear(world, e) {
  for (const n of world.noises) {
    if (n.id <= e.lastNoise) continue;
    e.lastNoise = n.id;
    if (n.sourceId === e.id || e.state === 'combat' || e.state === 'relocate' || n.crouch) continue;
    const src = world.byId.get(n.sourceId);
    const ally = src && src.kind === 'npc';
    const quiet = n.kind === 'step' || n.kind === 'reload' || n.kind === 'door' || n.kind === 'search' || n.kind === 'swing';
    if (ally && (quiet || src.beast || n.kind === 'meleeHit')) continue;
    if (!canHear(world, n, e.x, e.y, NPC.hearing, NPC.hearingMax)) continue;
    const a = Math.atan2(n.y - e.y, n.x - e.x);
    e.focus = { a, until: world.time + (quiet ? 5 : 10) };
    e.look = a;
    e.lookT = world.rng.range(2.5, 4);
    e.awareness = Math.min(0.9, e.awareness + (quiet ? 0.15 : 0.3));
    if (e.state === 'perch') e.stateT = Math.max(e.stateT, 8);
  }
}
export function updateSniper(world, e, p, sees, dt) {
  const S = sniperDef(e);
  if (e.smokeCd > 0) e.smokeCd -= dt;
  const hitter = sniperHit(world, e, S);
  if (hitter && hitter !== p) {
    p = hitter;
    sees = canSee(world, e, hitter);
  }
  if (e.state === 'perch' || e.state === 'patrol') {
    if (sniperNotice(world, e, p, sees, dt)) return;
  }
  switch (e.state) {
    case 'perch':
      scan(world, e, dt);
      e.stateT -= dt;
      if (e.stateT <= 0) nextPerch(world, e, S);
      break;
    case 'patrol': {
      const r = followPath(world, e, NPC.speedWalk, dt, true);
      if (r === 'arrived') toPerch(world, e, S);
      else if (r === 'failed') nextPerch(world, e, S);
      break;
    }
    case 'relocate': {
      const ran = world.time - (e.relocAt ?? 0);
      if (sees && p && ran > RELOC.look && Math.hypot(p.x - e.x, p.y - e.y) >= S.close) {
        toCombat(world, e, p, S);
        break;
      }
      const r = ran > RELOC.max ? 'arrived' : followPath(world, e, NPC.speedJog, dt, true);
      if (r !== 'moving') {
        toPerch(world, e, S);
        if (e.threat) {
          e.focus = { a: Math.atan2(e.threat.y - e.y, e.threat.x - e.x), until: world.time + 12 };
          e.look = e.focus.a;
          e.awareness = Math.max(e.awareness, 0.8);
        }
      }
      break;
    }
    case 'combat':
      combat(world, e, p, sees, dt, S);
      break;
    default:
      toPerch(world, e, S);
  }
}
function sniperHit(world, e, S) {
  if (!(e.lastHitTime > e.handledHit)) return null;
  e.handledHit = e.lastHitTime;
  const hitter = world.byId.get(e.lastHitBy);
  if (!hitter || hitter.kind !== 'player' || hitter.dead || hitter.downed) return null;
  const from = e.lastHitArea ? roughFrom(world, e, hitter) : e.lastHitFrom;
  e.threat = { x: from.x, y: from.y };
  e.targetId = hitter.id;
  const sees = canSee(world, e, hitter);
  if (e.state === 'relocate' && !sees) return hitter;
  if (sees) {
    if (e.state !== 'combat') toCombat(world, e, hitter, S);
    return hitter;
  }
  if (e.state !== 'combat') toCombat(world, e, from, S);
  e.lastSeen = { x: from.x, y: from.y };
  e.lostT = 0;
  if (!e.seekUntil) e.seekUntil = world.time + SEEK;
  return hitter;
}
function sniperNotice(world, e, p, sees, dt) {
  if (!sees) {
    e.awareness = Math.max(0, e.awareness - 0.3 * dt);
    return false;
  }
  const d = Math.hypot(p.x - e.x, p.y - e.y);
  const range = Math.max(sightRange(p), e.scope.range);
  let rate = d <= NPC.nearRadius ? 8 : 2.4 * (1 - (0.65 * d) / range);
  if (p.crouching) rate *= 0.55;
  if (p.sprinting) rate *= 1.3;
  else if (Math.hypot(p.vx, p.vy) < 0.3) rate *= 0.75;
  e.awareness += rate * dt;
  e.targetId = p.id;
  if (e.awareness >= 1) {
    toCombat(world, e, p, sniperDef(e));
    return true;
  }
  if (e.awareness <= SUSPECT) return false;
  if (e.state === 'patrol') e.path = null;
  e.aimAt = { x: p.x, y: p.y };
  turnToward(e, Math.atan2(p.y - e.y, p.x - e.x), NPC.turnRate * dt);
  aimLaser(world, e);
  if (e.state === 'perch') e.stateT = Math.max(e.stateT, 4);
  return true;
}
function toCombat(world, e, pos, S) {
  const wasCalm = e.state !== 'combat';
  e.state = 'combat';
  e.alertAt = world.time;
  e.lastSeen = { x: pos.x, y: pos.y };
  if (wasCalm || !e.aimAt) e.aimAt = { x: pos.x, y: pos.y };
  e.holdId = pos.kind === 'player' ? pos.id : null;
  e.lostT = 0;
  e.awareness = 1;
  e.goal = null;
  e.path = null;
  e.jogging = false;
  e.holdT = 0;
  e.needT = S.aim;
  e.flashTried = false;
  e.seekUntil = 0;
  if (wasCalm && pos.kind === 'player') say(world, e, 'spot', 0.8);
}
function toPerch(world, e, S) {
  e.state = 'perch';
  e.stateT = world.rng.range(S.scan[0], S.scan[1]);
  e.goal = null;
  e.path = null;
  e.jogging = false;
  e.holdT = 0;
  e.lookT = 0;
}
function scan(world, e, dt) {
  const P = e.perches[e.perchI];
  e.lookT -= dt;
  if (e.lookT <= 0) {
    e.lookT = world.rng.range(3, 5.5);
    const focus = e.focus && e.focus.until > world.time ? e.focus.a : null;
    const views = P?.views ?? [e.angle];
    e.look = (focus ?? views[Math.floor(world.rng.float() * views.length)]) + world.rng.range(-0.25, 0.25);
  }
  turnToward(e, e.look, 0.9 * dt);
}
function nextPerch(world, e, S) {
  if (e.perches.length <= 1) {
    const P = e.perches[0];
    if (Math.hypot(P.x - e.x, P.y - e.y) > 1.5) goTo(e, P, 'patrol', false);
    else toPerch(world, e, S);
    return;
  }
  e.perchI = (e.perchI + 1) % e.perches.length;
  goTo(e, e.perches[e.perchI], 'patrol', false);
}
function goTo(e, pt, state, jog) {
  e.state = state;
  e.goal = { x: pt.x, y: pt.y };
  e.path = null;
  e.repathT = 0;
  e.jogging = jog;
  e.stuckT = 0;
  e.stuckCount = 0;
  e.pathFailT = 0;
  e.holdT = 0;
}
function relocate(world, e, threat, S) {
  e.threat = { x: threat.x, y: threat.y };
  let best = null;
  let bs = -Infinity;
  e.perches.forEach((P, i) => {
    if (i === e.perchI || Math.hypot(P.x - e.x, P.y - e.y) > RELOC.near) return;
    const s = Math.hypot(P.x - threat.x, P.y - threat.y) + (lineClear(world.map, OPAQUE, P.x, P.y, threat.x, threat.y) ? 0 : 15);
    if (s > bs) {
      bs = s;
      best = i;
    }
  });
  let dest = null;
  if (best !== null) dest = e.perches[best];
  else {
    const path = findNearest(world.map, Math.floor(e.x), Math.floor(e.y), (tx, ty) => {
      const x = tx + 0.5;
      const y = ty + 0.5;
      return Math.hypot(x - e.x, y - e.y) > 5 && Math.hypot(x - threat.x, y - threat.y) > Math.hypot(e.x - threat.x, e.y - threat.y) && !lineClear(world.map, OPAQUE, x, y, threat.x, threat.y);
    }, 600, false);
    const end = path && path.length ? path[path.length - 1] : null;
    if (!end) return false;
    dest = { x: end[0], y: end[1] };
  }
  if (carriesThrow(e, 'smoke') && !(e.smokeCd > 0)) {
    const a = Math.atan2(threat.y - e.y, threat.x - e.x);
    const keep = [e.nadeCd, world.npcNadeAt];
    if (throwNade(world, e, e.x + Math.cos(a) * 3, e.y + Math.sin(a) * 3, 'smoke')) e.smokeCd = SMOKE_CD;
    [e.nadeCd, world.npcNadeAt] = keep;
  }
  if (best !== null) e.perchI = best;
  goTo(e, dest, 'relocate', true);
  e.relocAt = world.time;
  say(world, e, 'lost', 0.5);
  return true;
}
function combat(world, e, p, sees, dt, S) {
  if (!p || p.dead || p.result) {
    e.targetId = null;
    toPerch(world, e, S);
    return;
  }
  const d = Math.hypot(p.x - e.x, p.y - e.y);
  if (sees) {
    e.lastSeen = { x: p.x, y: p.y };
    e.lostT = 0;
    e.seekUntil = 0;
    if (e.holdId !== p.id) {
      e.holdId = p.id;
      e.holdT = 0;
      e.needT = S.aim;
    }
    if (d < S.close && carriesThrow(e, 'smoke') && !(e.smokeCd > 0) && relocate(world, e, p, S)) return;
    if (!e.flashTried && d >= FLASH[0] && d <= FLASH[1] && (p.vx * (e.x - p.x) + p.vy * (e.y - p.y)) / d > 1.5) {
      e.flashTried = true;
      if (pickThrow(world, e, p.x, p.y, ['flash']) && throwNade(world, e, p.x, p.y, 'flash')) return;
    }
    const cw = currentWeapon(e);
    const t = cw ? d / cw.def.speed : 0;
    const lx = p.x + (p.vx || 0) * t * S.lead;
    const ly = p.y + (p.vy || 0) * t * S.lead;
    if (!e.aimAt) e.aimAt = { x: lx, y: ly };
    const k = Math.min(1, skillOf(e).track * dt);
    e.aimAt.x += (lx - e.aimAt.x) * k;
    e.aimAt.y += (ly - e.aimAt.y) * k;
  } else {
    e.lostT += dt;
    if (e.seekUntil && world.time >= e.seekUntil) {
      e.seekUntil = 0;
      const smoke = carriesThrow(e, 'smoke') && !(e.smokeCd > 0);
      if ((smoke || world.time - (e.relocAt ?? -99) > RELOC.gap) && relocate(world, e, e.threat ?? e.lastSeen, S)) return;
    }
    if (e.lostT > S.watch) {
      e.focus = { a: Math.atan2(e.lastSeen.y - e.y, e.lastSeen.x - e.x), until: world.time + 15 };
      e.awareness = 0.6;
      toPerch(world, e, S);
      say(world, e, 'calm', 0.5);
      return;
    }
    e.aimAt = { x: e.lastSeen.x, y: e.lastSeen.y };
    e.needT = Math.min(e.needT, S.reaim);
  }
  const want = Math.atan2(e.aimAt.y - e.y, e.aimAt.x - e.x);
  turnToward(e, want, NPC.turnRate * dt);
  if (e.laserTick !== world.tick - 1) e.holdT = 0;
  aimLaser(world, e);
  const on = Math.abs(angleDiff(want, e.angle)) < AIM_ON;
  e.holdT = sees && on ? e.holdT + dt : Math.max(0, e.holdT - dt);
  if (sees) snipe(world, e, p, S);
}
function snipe(world, e, p, S) {
  const cw = currentWeapon(e);
  if (!cw || e.reloadT > 0) return;
  if (cw.inst.mag <= 0) {
    startReload(world, e);
    say(world, e, 'reload', 0.4);
    return;
  }
  if (e.holdT < e.needT || e.fireCd > 0) return;
  const dist = Math.hypot(p.x - e.x, p.y - e.y);
  if (dist > cw.def.range || allyInLine(world, e, dist)) return;
  e.aimError = skillOf(e).aimError;
  if (!fire(world, e, e.angle, true, false)) return;
  e.holdT = 0;
  e.needT = S.reaim;
}
function aimLaser(world, e) {
  const dx = Math.cos(e.angle);
  const dy = Math.sin(e.angle);
  const max = e.scope.range + 12;
  const r = castRayMask(world.map, OPAQUE, e.x, e.y, dx, dy, max, ray);
  const wall = r.hit ? r.dist : max;
  let end = wall;
  let on = -1;
  for (const o of world.entities) {
    if (o === e || o.dead || o.hp === undefined || (o.kind !== 'player' && o.kind !== 'npc')) continue;
    const t = rayCircle(e.x, e.y, dx, dy, o.x, o.y, o.radius ?? 0.3);
    if (t > 0.5 && t < end) {
      end = t;
      on = o.id;
    }
  }
  e.laser = { x: e.x + dx * end, y: e.y + dy * end, on, wx: e.x + dx * wall, wy: e.y + dy * wall };
  e.laserTick = world.tick;
}
export function sniperLasers(world) {
  const out = [];
  for (const e of world.entities) {
    if (e.laser && !e.dead && !e.frozen) out.push({ x0: e.x, y0: e.y, x1: e.laser.x, y1: e.laser.y, on: e.laser.on, wx: e.laser.wx, wy: e.laser.wy });
  }
  return out;
}
