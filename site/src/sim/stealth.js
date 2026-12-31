import { STEALTH, SMASH, HEIST_LAYOUTS, HOSTAGE } from '../data/heist.js';
import { NPC } from '../config.js';
import { B, OPAQUE } from './tiles.js';
import { Rng } from './rng.js';
import { lineClear, angleDiff } from './visibility.js';
import { canHear, emitNoise, QUIET_SHOT } from './noise.js';
import { combatant, addEntity } from './entity.js';
import { followPath, setGoal, turnToward, enterCombat, canSee } from './ai.js';
import { say } from './voice.js';
import { soundAlarm, giveBag, tradeHostage, diffOf, DRILL_KINDS, addBag } from './heist.js';
export const ALARM_WHY = ['', 'gun', 'guard', 'camera', 'call', 'body', 'pager', 'cams', 'boom', 'tied'];
const CIV = { walk: 1.3, run: 4.2, half: (60 * Math.PI) / 180, wander: 3 };
const BODY = { range: 9, half: (60 * Math.PI) / 180, every: 0.3 };
export function setupStealth(world, h) {
  const hs = world.hs;
  Object.assign(hs, {
    cams: (h.cams ?? []).map((c, i) => ({ i, tx: c.tx, ty: c.ty, x: c.x, y: c.y, base: c.base, angle: c.base, t: i * 1.7, dead: false, detect: 0, target: -1 })),
    restricted: h.restricted ?? [],
    pagers: [],
    pagersUsed: 0,
    looped: false,
    camsBroken: 0,
    code: false,
    civKilled: 0,
    bodyT: 0,
    why: '',
    noiseSeen: world.noiseSeq ?? 0,
    dark: h.dark ?? [],
    opDown: false,
  });
  const rng = new Rng((world.seed + 9393) >>> 0);
  for (const c of h.civs ?? []) addCivilian(world, c, rng);
}
function addCivilian(world, c, rng) {
  return addEntity(world, combatant({
    kind: 'npc', type: 'civilian', name: c.manager ? '銀行經理' : '平民', civ: true, manager: Boolean(c.manager), noLoot: true,
    x: c.x, y: c.y, angle: rng.range(-Math.PI, Math.PI), radius: 0.3, hp: 60, maxHp: 60, weapons: [null, null],
    home: { x: c.x, y: c.y }, civState: 'idle', state: 'idle', stateT: rng.range(1, 6), aware: 0, awareness: 0, callT: 0,
    goal: null, path: null, repathT: 0, stuckT: 0, stuckCount: 0, pathFailT: 0, lastNoise: 0, targetId: null, moveSpeed: 0,
  }));
}
export function inRestricted(hs, x, y) {
  return (hs.restricted ?? []).some((r) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1);
}
export function suspect(world, p) {
  if (p.hsMasked || (p.hsBag !== null && p.hsBag !== undefined)) return true;
  return Boolean(p.hsWarned) && !(p.hsEscortT > 0) && inRestricted(world.hs, p.x, p.y);
}
export function trespasser(world, p) {
  return !p.hsMasked && (p.hsBag === null || p.hsBag === undefined) && !p.hsWarned && inRestricted(world.hs, p.x, p.y);
}
export function targetable(world, p) {
  return !world.hs || world.hs.alarm || suspect(world, p) || trespasser(world, p);
}
export function inDark(hs, x, y) {
  for (const d of hs?.dark ?? []) if (x >= d.x0 && x < d.x1 && y >= d.y0 && y < d.y1) return true;
  return false;
}
export function torchLit(world, x, y) {
  const T = STEALTH.torch;
  const half = (T.cone * Math.PI) / 360;
  for (const e of world.entities) {
    if (e.dead || e.tied || e.type !== 'guard' || e.kind !== 'npc') continue;
    const d = Math.hypot(x - e.x, y - e.y);
    if (d > T.range) continue;
    if (d > 0.3 && Math.abs(angleDiff(Math.atan2(y - e.y, x - e.x), e.angle)) > half) continue;
    if (lineClear(world.map, OPAQUE, e.x, e.y, x, y)) return true;
  }
  return false;
}
export function litAt(world, x, y) {
  const hs = world.hs;
  if (!hs || hs.alarm || !inDark(hs, x, y)) return true;
  return torchLit(world, x, y);
}
export function visibleIn(world, from, p) {
  return !world.hs || world.hs.alarm || Math.hypot(p.x - from.x, p.y - from.y) <= STEALTH.dark || litAt(world, p.x, p.y);
}
export function seeRate(d) {
  const S = STEALTH.see;
  return 1 / (S.near + S.per * Math.max(0, d - S.from));
}
function opWatching(world) {
  const hs = world.hs;
  if (hs.opId === undefined) hs.opId = world.entities.find((e) => e.op)?.id ?? -1;
  if (hs.opId < 0) return true;
  const e = world.byId.get(hs.opId);
  return Boolean(e) && !e.dead && !e.tied;
}
export function jammed(world) {
  return world.hs.deps.some((k) => k.kind === 'ecm' && k.t > 0);
}
function sees(world, from, angle, half, range, x, y) {
  const d = Math.hypot(x - from.x, y - from.y);
  if (d > range) return false;
  if (d > 1.2 && Math.abs(angleDiff(Math.atan2(y - from.y, x - from.x), angle)) > half) return false;
  return lineClear(world.map, OPAQUE, from.x, from.y, x, y);
}
function spot(world, from, angle, half, range, cam = false, who = suspect) {
  let best = null;
  for (const p of world.players) {
    if (p.dead || p.result || p.downed || !who(world, p)) continue;
    if (!sees(world, from, angle, half, range, p.x, p.y)) continue;
    if (cam ? !litAt(world, p.x, p.y) : !visibleIn(world, from, p)) continue;
    const d = Math.hypot(p.x - from.x, p.y - from.y);
    if (!best || d < best.d) best = { p, d };
  }
  return best;
}
export function stealthTick(world, dt, ev0) {
  const hs = world.hs;
  for (const p of world.players) {
    if (p.hsMaskT > 0 && (p.hsMaskT -= dt) <= 0) {
      p.hsMaskT = 0;
      p.hsMasked = true;
      world.events.push({ type: 'hsMask', id: p.id });
    }
  }
  countCivDeaths(world, ev0);
  if (hs.alarm) {
    for (const p of world.players) p.hsSeen = 0;
    return;
  }
  scanEvents(world, ev0);
  if (!hs.alarm) scanNoises(world);
  if (hs.alarm) return;
  for (const p of world.players) {
    if (!(p.hsEscortT > 0)) continue;
    if (!inRestricted(hs, p.x, p.y)) p.hsEscortT = 0;
    else p.hsEscortT = Math.max(0, p.hsEscortT - dt);
  }
  if (!hs.opDown && !opWatching(world)) {
    hs.opDown = true;
    world.events.push({ type: 'hsOpDown' });
  }
  updateCams(world, dt);
  updatePagers(world, dt);
  hs.bodyT -= dt;
  if (hs.bodyT <= 0) {
    hs.bodyT = BODY.every;
    watchBodies(world);
  }
  if (!hs.alarm && world.entities.some((e) => e.type === 'guard' && !e.dead && (e.state === 'combat' || e.state === 'chase'))) soundAlarm(world, 'guard');
  seenMeter(world);
}
function countCivDeaths(world, ev0) {
  for (let i = Math.max(0, ev0); i < world.events.length; i++) {
    const ev = world.events[i];
    if (ev.type !== 'death') continue;
    const e = world.byId.get(ev.id);
    if (e?.civ && world.byId.get(ev.by)?.kind === 'player') world.hs.civKilled++;
  }
}
function scanEvents(world, ev0) {
  const hs = world.hs;
  for (let i = Math.max(0, ev0); i < world.events.length; i++) {
    const ev = world.events[i];
    if (ev.type === 'explode') return soundAlarm(world, 'boom');
    if (ev.type === 'death') {
      const e = world.byId.get(ev.id);
      if (!e || e.kind !== 'npc') continue;
      if (e.type === 'guard') {
        if (hs.pagersUsed >= maxPagers(world)) return soundAlarm(world, 'pager');
        hs.pagers.push({ id: e.id, x: e.x, y: e.y, t: STEALTH.pager });
        world.events.push({ type: 'hsPager', x: e.x, y: e.y });
      }
    }
  }
}
function scanNoises(world) {
  const hs = world.hs;
  for (const n of world.noises) {
    if (n.id <= hs.noiseSeen) continue;
    hs.noiseSeen = n.id;
    const loud = (n.kind === 'gun' && n.radius > QUIET_SHOT) || n.kind === 'explosion';
    if (!loud || world.byId.get(n.sourceId)?.kind === 'npc') continue;
    if (heardBy(world, n)) return soundAlarm(world, n.kind === 'gun' ? 'gun' : 'boom');
  }
}
function heardBy(world, n) {
  for (const e of world.entities) {
    if (e.dead || e.tied || e.kind !== 'npc' || !(e.type === 'guard' || (e.civ && e.civState !== 'tied'))) continue;
    if (canHear(world, n, e.x, e.y, NPC.hearing, NPC.hearingMax)) return true;
  }
  return false;
}
export function maxPagers(world) {
  return STEALTH.pagers + Math.max(0, ...world.players.map((p) => p.hsMods?.pagers ?? 0));
}
function updateCams(world, dt) {
  const hs = world.hs;
  const C = STEALTH.cam;
  const off = hs.looped || jammed(world) || hs.opDown;
  for (const c of hs.cams) {
    if (c.dead) continue;
    c.t += dt;
    c.angle = c.base + Math.sin(c.t * C.speed) * ((C.sweep * Math.PI) / 180);
    if (c.cool > 0) c.cool -= dt;
    const half = (C.cone * Math.PI) / 360;
    const s = off ? null : spot(world, c, c.angle, half, C.range, true) ?? (c.cool > 0 ? null : spot(world, c, c.angle, half, C.range, true, trespasser));
    if (!s) {
      c.detect = Math.max(0, c.detect - 0.5 * dt);
      if (c.detect <= 0) c.target = -1;
      continue;
    }
    c.target = s.p.id;
    const rate = (s.d <= 3 ? 1 : 1 - (0.6 * (s.d - 3)) / (C.range - 3)) / C.fill;
    c.detect = Math.min(1, c.detect + rate * (s.p.detectMul ?? 1) * (s.p.crouching ? 0.7 : 1) * diffOf(hs).detect * dt);
    if (c.detect < 1) continue;
    if (!trespasser(world, s.p)) return soundAlarm(world, 'camera');
    c.detect = 0;
    c.target = -1;
    c.cool = STEALTH.escort.camCool;
    callGuard(world, s.p);
  }
}
function callGuard(world, p) {
  let best = null;
  for (const e of world.entities) {
    if (e.dead || e.tied || e.type !== 'guard' || e.op || e.guard || !['idle', 'patrol', 'search'].includes(e.state)) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (!best || d < best.d) best = { e, d };
  }
  world.events.push({ type: 'hsCamCall', id: p.id, ok: best ? 1 : 0 });
  if (!best) return;
  setGoal(best.e, p.x, p.y, 'investigate', false);
  best.e.awareness = Math.max(best.e.awareness ?? 0, 0.4);
  say(world, best.e, 'radio');
}
export function heistWallHit(world, tx, ty, dx = 0, dy = 0) {
  const hs = world.hs;
  const c = hs?.cams?.find((q) => q.tx === tx && q.ty === ty && !q.dead);
  if (!c || Math.cos(c.base) * dx + Math.sin(c.base) * dy > 0.05) return;
  c.dead = true;
  c.detect = 0;
  world.events.push({ type: 'hsCamDead', x: c.x, y: c.y });
  if (hs.alarm || hs.looped || hs.opDown) return;
  if (++hs.camsBroken >= STEALTH.broken) soundAlarm(world, 'cams');
}
function updatePagers(world, dt) {
  const hs = world.hs;
  if (jammed(world)) return;
  for (const g of hs.pagers) {
    g.t -= dt;
    if (g.t <= 0) return soundAlarm(world, 'pager');
  }
}
function watchBodies(world) {
  const bodies = [];
  for (const e of world.entities) {
    if (e.kind !== 'npc' || !(e.type === 'guard' || e.civ)) continue;
    if (e.dead ? !e.bagged : e.tied) bodies.push(e);
  }
  for (const b of world.hs.bags) if (b.kind === 'body' && b.carrier === null) bodies.push(b);
  if (!bodies.length) return;
  for (const w of world.entities) {
    if (w.dead || w.tied || w.kind !== 'npc' || !(w.type === 'guard' || (w.civ && (w.civState === 'idle' || w.civState === 'alert')))) continue;
    for (const b of bodies) {
      if (b === w || !sees(world, w, w.angle, BODY.half, BODY.range, b.x, b.y) || !visibleIn(world, w, b)) continue;
      return soundAlarm(world, b.tied && !b.dead ? 'tied' : 'body');
    }
  }
}
function seenMeter(world) {
  const hs = world.hs;
  for (const p of world.players) {
    let v = 0;
    for (const c of hs.cams) if (!c.dead && c.target === p.id) v = Math.max(v, c.detect);
    for (const e of world.entities) {
      if (e.dead || e.kind !== 'npc' || e.targetId !== p.id) continue;
      if (e.civ && e.civState === 'alert') v = Math.max(v, e.aware);
      else if (e.type === 'guard' && e.state !== 'combat' && e.state !== 'escort' && !(e.op && trespasser(world, p))) v = Math.max(v, Math.min(1, e.awareness ?? 0));
    }
    p.hsSeen = v;
  }
}
export function updateCivilian(world, e, dt) {
  if (e.dead) return;
  const hs = world.hs;
  e.moveSpeed = 0;
  if (!hs) return;
  if (e.civState === 'tied' || e.civState === 'down') {
    e.state = 'idle';
    e.awareness = 0;
    return;
  }
  if (hs.alarm) {
    e.civState = 'down';
    e.goal = null;
    e.path = null;
    e.state = 'idle';
    e.awareness = 0;
    return;
  }
  const bx = e.x;
  const by = e.y;
  if (e.civState !== 'flee') {
    const heard = heardLoud(world, e);
    const s = spot(world, e, e.angle, CIV.half, STEALTH.civSee);
    if (s) {
      e.targetId = s.p.id;
      const rate = seeRate(s.d) * (s.p.detectMul ?? 1) * (s.p.crouching ? 0.6 : 1) * diffOf(hs).detect;
      e.aware = Math.min(1, e.aware + rate * dt);
      e.civState = 'alert';
      e.goal = null;
      turnToward(e, Math.atan2(s.p.y - e.y, s.p.x - e.x), 4 * dt);
    } else {
      e.aware = Math.max(0, e.aware - 0.3 * dt);
      if (e.aware <= 0 && e.civState === 'alert') e.civState = 'idle';
    }
    const hit = (e.lastHitTime ?? -1) > (e.hitSeen ?? -1);
    if (hit) e.hitSeen = e.lastHitTime;
    if (e.aware >= 1 || heard || hit) flee(world, e);
  }
  if (e.civState === 'flee') {
    if (!jammed(world)) e.callT -= dt;
    if (!e.goal) runOut(world, e);
    const r = followPath(world, e, CIV.run, dt, true);
    if (e.callT <= 0 || r === 'arrived') return soundAlarm(world, 'call');
    if (r === 'failed') e.goal = null;
  } else if (e.civState === 'idle') wander(world, e, dt);
  e.moveSpeed = Math.hypot(e.x - bx, e.y - by) / dt;
  e.state = e.civState === 'flee' ? 'chase' : e.civState === 'alert' ? 'investigate' : 'idle';
  e.awareness = e.aware;
}
function flee(world, e) {
  e.civState = 'flee';
  e.aware = 1;
  e.callT = STEALTH.call;
  runOut(world, e);
  emitNoise(world, e.x, e.y, 14, 'shout', e.id);
  world.events.push({ type: 'hsScream', id: e.id, x: e.x, y: e.y });
}
function runOut(world, e) {
  const L = HEIST_LAYOUTS[world.mapId];
  let best = null;
  for (const [x, y] of L.police) if (!best || Math.hypot(x - e.x, y - e.y) < Math.hypot(best[0] - e.x, best[1] - e.y)) best = [x, y];
  if (best) setGoal(e, best[0], best[1], 'chase', true);
}
function wander(world, e, dt) {
  if (e.goal) {
    if (followPath(world, e, CIV.walk, dt, true) !== 'moving') {
      e.goal = null;
      e.stateT = world.hs.rng.range(3, 8);
    }
    return;
  }
  e.stateT -= dt;
  if (e.stateT > 0) return;
  const r = world.hs.rng;
  const a = r.range(-Math.PI, Math.PI);
  const d = r.range(0.5, CIV.wander);
  const x = e.home.x + Math.cos(a) * d;
  const y = e.home.y + Math.sin(a) * d;
  if (world.map.isSolid(Math.floor(x), Math.floor(y))) {
    e.stateT = 1;
    return;
  }
  setGoal(e, Math.floor(x) + 0.5, Math.floor(y) + 0.5, 'patrol', false);
}
function heardLoud(world, e) {
  let loud = false;
  for (const n of world.noises) {
    if (n.id <= e.lastNoise) continue;
    e.lastNoise = n.id;
    const big = (n.kind === 'gun' && n.radius > QUIET_SHOT) || n.kind === 'explosion' || n.kind === 'generator' || (n.kind === 'impact' && n.radius >= 12);
    if (big && !loud && canHear(world, n, e.x, e.y, NPC.hearing, NPC.hearingMax)) loud = true;
  }
  return loud;
}
export function maskUp(world, p) {
  if (!world.hs || p.hsMasked || p.hsMaskT > 0) return;
  p.hsMaskT = STEALTH.mask;
}
export function stealthTargets(world, p, out) {
  const hs = world.hs;
  for (const e of world.entities) {
    if (!e.civ || e.dead || Math.hypot(e.x - p.x, e.y - p.y) > 1.6) continue;
    const at = { id: e.id, x: e.x - 0.5, y: e.y - 0.5, cx: e.x, cy: e.y, tx: -9999, ty: -9999, range: 1.5 };
    if (e.civState !== 'tied') out.push({ kind: 'hstie', ...at });
    else if (e.manager && !hs.code && !hs.alarm) out.push({ kind: 'hscode', ...at });
    else if (hs.alarm && hs.custody > 0) out.push({ kind: 'hstrade', ...at });
  }
  if (!hs.alarm) {
    for (const e of world.entities) {
      if (e.kind !== 'npc' || !(e.type === 'guard' || e.civ)) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      const at = { id: e.id, x: e.x - 0.5, y: e.y - 0.5, cx: e.x, cy: e.y, tx: -9999, ty: -9999 };
      if (e.dead && !e.bagged && p.hsBag === null && d <= 1.6) out.push({ kind: 'hsbody', left: p.hsBodyBags ?? 0, range: 1.5, bias: p.hsBodyBags > 0 ? 0.2 : 1.2, ...at });
      else if (!e.dead && e.type === 'guard' && !e.tied && d <= 1.4 && canSubdue(e, p)) out.push({ kind: 'hssubdue', range: 1.3, bias: -0.3, ...at });
    }
  }
  for (const g of hs.pagers ?? []) out.push({ kind: 'hspager', id: g.id, t: g.t, x: g.x - 0.5, y: g.y - 0.5, cx: g.x, cy: g.y, tx: -9999, ty: -9999, range: 1.6, bias: -0.5 });
  const cx = Math.floor(p.x);
  const cy = Math.floor(p.y);
  for (let y = cy - 2; y <= cy + 2; y++) {
    for (let x = cx - 2; x <= cx + 2; x++) {
      const blk = world.map.getBlock(x, y);
      if (blk === B.CONSOLE && !hs.looped) out.push({ kind: 'hsconsole', x, y, cx: x + 0.5, cy: y + 0.5, tx: x, ty: y, range: 1.5 });
      if (blk === B.SHELF) out.push({ kind: 'hsshelf', x, y, cx: x + 0.5, cy: y + 0.5, tx: x, ty: y, range: 1.5 });
      if (blk === B.LOCKED) out.push({ kind: 'hspick', x, y, cx: x + 0.5, cy: y + 0.5, tx: x, ty: y, range: 1.5 });
      if (blk === B.DUMPSTER && carryingBody(world, p)) out.push({ kind: 'hsdump', x, y, cx: x + 0.5, cy: y + 0.5, tx: x, ty: y, range: 1.5 });
    }
  }
  for (const d of hs.drills) if ((d.kind === 'vault' || d.kind === 'hack') && hs.code && !d.done && !d.placed) out.push({ kind: 'hsvault', i: d.i, x: d.x - 0.5, y: d.y - 0.5, cx: d.x, cy: d.y, tx: -9999, ty: -9999, range: 1.6, bias: -0.2 });
}
export const STEALTH_HOLDS = { hstie: true, hscode: true, hspager: true, hsconsole: true, hsshelf: true, hsvault: true, hstrade: true, hspick: true, hsbody: true, hsdump: true, hssubdue: true };
export function canSubdue(e, p) {
  if (e.grab?.id === p.id) return true;
  if (['combat', 'chase', 'hold', 'escort'].includes(e.state)) return false;
  return Math.abs(angleDiff(Math.atan2(p.y - e.y, p.x - e.x), e.angle)) > (STEALTH.behind * Math.PI) / 180;
}
function carryingBody(world, p) {
  return p.hsBag !== null && p.hsBag !== undefined && world.hs.bags.some((b) => b.id === p.hsBag && b.kind === 'body');
}
export function hideBody(world, b, p) {
  const hs = world.hs;
  const i = hs.bags.indexOf(b);
  if (i >= 0) hs.bags.splice(i, 1);
  if (p && p.hsBag === b.id) p.hsBag = null;
  world.events.push({ type: 'hsDump', id: p ? p.id : -1, x: b.x, y: b.y });
}
export function stealthNeed(p, t) {
  const fast = 1 - (p.hsMods?.pagerFast ?? 0);
  if (t.kind === 'hstie') return STEALTH.tie * fast;
  if (t.kind === 'hspager') return STEALTH.pagerHold * fast;
  if (t.kind === 'hscode') return STEALTH.code;
  if (t.kind === 'hsconsole') return STEALTH.console;
  if (t.kind === 'hsvault') return STEALTH.vault;
  if (t.kind === 'hstrade') return HOSTAGE.trade;
  if (t.kind === 'hspick') return STEALTH.pick;
  if (t.kind === 'hsbody') return STEALTH.bag;
  if (t.kind === 'hsdump') return STEALTH.dump;
  if (t.kind === 'hssubdue') return STEALTH.subdue;
  return SMASH;
}
export function stealthDo(world, p, t) {
  const hs = world.hs;
  if (t.kind === 'hstie') {
    const e = world.byId.get(t.id);
    if (!e || !e.civ || e.dead || e.civState === 'tied') return;
    Object.assign(e, { civState: 'tied', goal: null, path: null, aware: 0, awareness: 0, state: 'idle' });
    world.events.push({ type: 'hsTie', id: p.id, x: e.x, y: e.y });
  } else if (t.kind === 'hstrade') {
    tradeHostage(world, p, world.byId.get(t.id));
  } else if (t.kind === 'hscode') {
    if (hs.code || hs.alarm) return;
    hs.code = true;
    world.events.push({ type: 'hsCode', id: p.id });
  } else if (t.kind === 'hspager') {
    const i = hs.pagers.findIndex((g) => g.id === t.id);
    if (i < 0) return;
    hs.pagers.splice(i, 1);
    hs.pagersUsed++;
    world.events.push({ type: 'hsPagerOk', id: p.id, n: hs.pagersUsed, max: maxPagers(world) });
  } else if (t.kind === 'hsconsole') {
    if (hs.looped || world.map.getBlock(t.x, t.y) !== B.CONSOLE) return;
    hs.looped = true;
    world.events.push({ type: 'hsLoop', id: p.id });
  } else if (t.kind === 'hsbody') {
    const e = world.byId.get(t.id);
    if (!e || !e.dead || e.bagged || hs.alarm || p.hsBag !== null || !(p.hsBodyBags > 0)) return;
    e.bagged = true;
    p.hsBodyBags--;
    const b = addBag(world, 'body', e.x, e.y, p.id);
    p.hsBag = b.id;
    world.events.push({ type: 'hsBody', id: p.id, x: e.x, y: e.y, n: p.hsBodyBags });
  } else if (t.kind === 'hsdump') {
    const b = carryingBody(world, p) ? hs.bags.find((q) => q.id === p.hsBag) : null;
    if (b && world.map.getBlock(t.x, t.y) === B.DUMPSTER) hideBody(world, b, p);
  } else if (t.kind === 'hssubdue') {
    const e = world.byId.get(t.id);
    if (!e || e.dead || e.tied || hs.alarm) return;
    Object.assign(e, { tied: true, grab: null, state: 'idle', route: null, escort: null, goal: null, path: null, awareness: 0, targetId: null, moveSpeed: 0 });
    world.events.push({ type: 'hsSubdue', id: p.id, x: e.x, y: e.y });
  } else if (t.kind === 'hspick') {
    if (world.map.getBlock(t.x, t.y) !== B.LOCKED) return;
    world.map.setBlock(t.x, t.y, B.DOOR_OPEN);
    world.events.push({ type: 'hsPick', id: p.id, x: t.x + 0.5, y: t.y + 0.5 });
  } else if (t.kind === 'hsshelf') {
    if (world.map.getBlock(t.x, t.y) !== B.SHELF) return;
    world.map.setBlock(t.x, t.y, B.SHELF_EMPTY);
    emitNoise(world, t.x + 0.5, t.y + 0.5, 5, 'search', p.id);
    giveBag(world, p, 'goods');
    world.events.push({ type: 'hsBag', id: p.id, kind: 'goods' });
  } else if (t.kind === 'hsvault') {
    const d = hs.drills[t.i];
    if (!d || d.done) return;
    d.done = true;
    d.placed = true;
    for (const tl of d.tiles) world.map.setBlock(tl.x, tl.y, B.NONE);
    world.events.push({ type: 'hsOpen', x: d.x, y: d.y, kind: DRILL_KINDS.indexOf(d.kind) });
  }
}
export function stealthPayMul(hs) {
  return (hs.alarm ? 1 : 1 + STEALTH.bonus) * (1 - Math.min(STEALTH.civMax, (hs.civKilled ?? 0) * STEALTH.civPenalty));
}
export function startEscort(world, e, p) {
  if (e.op) {
    e.awareness = 0.6;
    if (world.time < (e.callAt ?? -1e9) + STEALTH.escort.camCool) return;
    e.callAt = world.time;
    callGuard(world, p);
    return;
  }
  e.state = 'escort';
  e.escort = { id: p.id, phase: 'go', t: 0, lost: 0 };
  e.targetId = p.id;
  e.awareness = 1;
  e.goal = null;
  e.path = null;
  e.jogging = false;
  say(world, e, 'escort');
  world.events.push({ type: 'hsEscort', id: p.id, by: e.id });
}
function endEscort(world, e, line) {
  e.escort = null;
  e.awareness = 0.3;
  if (line) say(world, e, line);
  setGoal(e, e.home.x, e.home.y, 'patrol', false);
}
export function escortTick(world, e, dt) {
  const hs = world.hs;
  const s = e.escort;
  const p = s ? world.byId.get(s.id) : null;
  if (!hs || hs.alarm || !p || p.dead || p.result || p.downed) return endEscort(world, e, null);
  const sees = canSee(world, e, p) && visibleIn(world, e, p);
  if (p.hsMasked || (p.hsBag !== null && p.hsBag !== undefined)) {
    if (sees) enterCombat(world, e, p);
    else endEscort(world, e, null);
    return;
  }
  const inside = inRestricted(hs, p.x, p.y);
  const d = Math.hypot(p.x - e.x, p.y - e.y);
  s.lost = sees ? 0 : s.lost + dt;
  if (s.phase === 'go') {
    if (!inside) return endEscort(world, e, 'calm');
    if (s.lost > 6) return endEscort(world, e, 'calm');
    if (sees && d <= STEALTH.escort.reach) {
      if (p.hsEscortT > 0) {
        s.phase = 'watch';
        return;
      }
      if (p.hsWarned) return enterCombat(world, e, p);
      p.hsWarned = 1;
      p.hsEscortT = STEALTH.escort.grace;
      s.phase = 'watch';
      say(world, e, 'getout');
      world.events.push({ type: 'hsWarn', id: p.id, by: e.id, t: STEALTH.escort.grace });
      return;
    }
    s.t -= dt;
    if (s.t <= 0 || !e.goal) {
      s.t = 0.4;
      e.goal = { x: p.x, y: p.y };
      e.path = null;
    }
    followPath(world, e, NPC.speedWalk * 1.3, dt, true);
    return;
  }
  if (!inside) {
    p.hsEscortT = 0;
    return endEscort(world, e, 'okay');
  }
  if (!(p.hsEscortT > 0) && sees) return enterCombat(world, e, p);
  if (s.lost > 6) return endEscort(world, e, null);
  turnToward(e, Math.atan2(p.y - e.y, p.x - e.x), 4 * dt);
  if (d > 3) {
    s.t -= dt;
    if (s.t <= 0 || !e.goal) {
      s.t = 0.4;
      e.goal = { x: p.x, y: p.y };
      e.path = null;
    }
    followPath(world, e, NPC.speedWalk, dt, false);
  }
}
