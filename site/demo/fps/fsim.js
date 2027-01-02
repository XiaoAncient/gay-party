
import { createWorld as createRaid, removePlayer } from '../../src/sim/world.js';
import { createSafehouse } from '../../src/sim/safehouse.js';
import { TEMPLATES } from '../../src/sim/templates.js';
import { inRange, updatePlayer } from '../../src/sim/player.js';
import { GameMap } from '../../src/sim/map.js';
import { moveCircle, resolveCircle } from '../../src/sim/collision.js';
import { updateNpc, canSee as canSee2D } from '../../src/sim/ai.js';
import { updateBeast } from '../../src/sim/beasts.js';
import { seekOn } from './fseek.js';
import { updateThrowables } from '../../src/sim/throwables.js';
import { hurlSpeed, windUp } from './fthrow.js';
import { updateRaid } from '../../src/sim/raid.js';
import { emitNoise, pruneNoises } from '../../src/sim/noise.js';
import { closeDoor, openDoor, unlockDoor } from '../../src/sim/doors.js';
import { usePortal } from '../../src/sim/portals.js';
import { damageBarrier, isBarrier } from '../../src/sim/cover.js';
import { SPECIALS } from '../../src/data/specials.js';
import { PIERCE, applyDamage, currentSpread, currentWeapon, startReload, switchWeapon } from '../../src/sim/combat.js';
import { weaponStats } from '../../src/sim/stats.js';
import { lightFx, lightOf } from '../../src/sim/light.js';
import { inSewer, zoneOf } from '../../src/sim/zones.js';
import { sewerView } from '../../src/sim/power.js';
import { Rng } from '../../src/sim/rng.js';
import { B, FLOOR_INFO } from '../../src/sim/tiles.js';
import { AMMO, WEAPONS, headshotMult } from '../../src/data/items.js';
import { lineText } from '../../src/data/voices.js';
import { cancelUse } from '../../src/sim/medical.js';
import { addItem, makeItem, takeAmmo } from '../../src/sim/inventory.js';
import { dropToGround, findInteractable, putInStash } from '../../src/sim/containers.js';
import { RANGE_ARMORS } from '../../src/sim/profile.js';
import { createTestRoom, respawnTester } from '../../src/sim/testroom.js';
import { hasStim, isNeedle } from '../../src/sim/stims.js';
import { NOISE, PLAYER, VISION } from '../../src/config.js';
import { ENEMIES } from '../../src/data/enemies.js';
import { ZOMBIE_MAP } from '../../src/data/maps.js';
import { BODY, DOORS, DT, FREE_KIT, GORE, GUNPLAY, GUN_KG, HIT, HOME, HURL, IMPULSE, JUMP, LAMP_OFF, MOVES, NET, NIGHT, PRESS, RANGE, RECOIL, RELOAD, SHAPES, SHELL, SHOVE, TEST, TOWER, TUNE, WHIZ, OFFICE } from './fdata.js';
import { pushOut, vaultSpot } from './fsolid.js';
import { sitesOf } from './fmine.js';
import { NO_LEGS } from './fhorde.js';
import { actOf } from './fspecial.js';
import { ONLY, asylumRoof, climbing, areaAt } from './fzombie.js';
import { placeTurret, updateZombie, updateZombieMode } from '../../src/sim/zombies.js';
import { buildSchool, schoolAgain, schoolRoof, teach } from './fschool.js';
import { cityRoofs, citySites } from './fcity.js';
import { climb, cross, crossing, floorOf, settle, stackCity, tail } from './fstack.js';
import { hideCases } from './fcase.js';
import { leanRoom, poseFoe } from './fpose.js';
import { findRoofs, rayWorld, rayBody, canSee, headOf, poseOf } from './fray.js';
const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const PITCH_MAX = 88 * RAD;
export function gauss(rng) {
  return Math.sqrt(-2 * Math.log(1 - rng.float())) * Math.cos(2 * Math.PI * rng.float());
}
export function dirOf(yaw, pitch) {
  const c = Math.cos(pitch);
  return { x: Math.cos(yaw) * c, y: Math.sin(yaw) * c, z: Math.sin(pitch) };
}
export const emptyCmd = () => ({
  fwd: 0, side: 0, sprint: false, aiming: false, fire: false, firePressed: false, crouch: false, prone: false, lean: 0, jump: false, lamp: false, ping: null, use: false, ease: false, useHeld: false,
  reload: false, ammo: false, heal: false, throw: null, stow: false, place: false, slot: -1, actions: [], yaw: null, pitch: null, show: null,
});
export function createWorld(seed, { tune = TUNE, loadout = FREE_KIT, upgrades, at = null, map } = {}) {
  const w = createRaid(seed, null, { loadout, upgrades, map });
  hideCases(w, seed);
  return dressUp(w, seed, tune, at);
}
export function createSafe(profile, seed, { tune = TUNE, cls = 0, from = 'bed' } = {}) {
  const w = createSafehouse(profile, seed);
  const { rows } = TEMPLATES.safehouse;
  const roof = new Uint8Array(w.map.w * w.map.h);
  w.home = { x: w.range.x0 - TEMPLATES.safehouse.range.x, y: w.range.y0 - TEMPLATES.safehouse.range.y };
  w.map.home = true;
  for (const k of [0, 1]) w.map.setBlock(w.home.x + HOME.bed[0], w.home.y + HOME.bed[1] + k, B.BED);
  const [x, y, a] = HOME.start[from];
  Object.assign(w.player, { x: w.home.x + x, px: w.home.x + x, y: w.home.y + y, py: w.home.y + y, angle: a, pangle: a });
  rows.forEach((r, y) => [...r].forEach((_, x) => (roof[(y + w.home.y) * w.map.w + x + w.home.x] = 1)));
  w.merchant.type = 'merchant';
  dress(w.merchant);
  oneDummy(w, w.home.x + RANGE.at[0], w.home.y + RANGE.at[1], cls);
  return dressUp(w, seed, tune, null, roof);
}
function oneDummy(w, x, y, cls) {
  for (const t of w.targets.splice(1)) {
    w.entities.splice(w.entities.indexOf(t), 1);
    w.byId.delete(t.id);
  }
  const [t] = w.targets;
  dress(t);
  Object.assign(t, { x, y, px: x, py: y, angle: Math.PI, pangle: Math.PI });
  dummyArmor(w, cls);
}
export function createTest(seed, { tune = TUNE, loadout = FREE_KIT, upgrades, cls = 0 } = {}) {
  const w = createTestRoom(seed, { loadout, upgrades });
  w.range = TEST.range;
  oneDummy(w, ...TEST.dummy, cls);
  w.pals = [];
  return dressUp(w, seed, tune, null, findRoofs(w.map, [{ name: 'plant', ...TEST.hall }]));
}
export function respawn(w, { loadout = FREE_KIT, upgrades } = {}) {
  w.pals.push(w.player);
  const p = dressPlayer(respawnTester(w, { loadout, upgrades }));
  collect(w);
  return p;
}
export function createSchool(seed, { tune = TUNE } = {}) {
  const w = buildSchool(seed);
  for (const t of w.targets) dress(t);
  return dressUp(w, seed, tune, null, schoolRoof());
}
export function createZombies(seed, { tune = TUNE } = {}) {
  return dressHorde(createRaid(seed, null, { map: ZOMBIE_MAP }), seed, tune);
}
export function dressHorde(w, seed, tune) {
  w.zm.only = ONLY;
  w.horde = true;
  return dressUp(w, seed, tune, null, asylumRoof(w.map));
}
export function schoolRetry(w) {
  const p = dressPlayer(schoolAgain(w));
  collect(w);
  return p;
}
export function dummyArmor(w, cls) {
  const [t] = w.targets;
  const id = RANGE_ARMORS[cls] ?? null;
  Object.assign(t, { armor: id ? makeItem(w, id) : null, name: id ? `靶（${cls} 級防彈衣）` : '靶（沒有護甲）', recentDmg: 0, lastHitTime: -99 });
}
export function facingThing(w, p) {
  const t = findInteractable(w, p);
  return t || !inRange(w, p) ? t : { kind: 'dummy', cls: w.targets[0].armor?.cls ?? 0, max: RANGE_ARMORS.length - 1 };
}
export function dressUp(w, seed, tune, at, roof = null) {
  stackCity(w);
  roof ??= findRoofs(w.map, w.buildings);
  sitesOf(w.map, w.mapDef?.id, w.buildings);
  citySites(w);
  cityRoofs(w, roof);
  Object.assign(w, {
    tune, roof, fx: new Rng(seed ^ 0x51f0),
    places: [...w.landmarks, ...w.buildings.filter((b) => !b.inside).map((b) => ({ name: w.zoneGrid ? b.label : b.name, x: b.x + b.w / 2, y: b.y + b.h / 2, raw: !w.zoneGrid }))],
    flying: [], out: [], enemies: [], kills: 0, heads: 0, shots: 0, hits: 0,
    dirty: [],
  });
  const set = w.map.setBlock.bind(w.map);
  w.map.setBlock = (x, y, b) => {
    if (w.map.inBounds(x, y) && w.map.getBlock(x, y) !== b) w.dirty.push([x, y, w.map.getBlock(x, y), b]);
    set(x, y, b);
  };
  if (at) Object.assign(w.player, { x: at.x, y: at.y, px: at.x, py: at.y });
  if (w.player) dressPlayer(w.player);
  collect(w);
  return w;
}
export function dressPlayer(p) {
  dress(p);
  return Object.assign(p, {
    pitch: 0, prone: false, stanceT: 0, lean: 0, leanOff: 0, pleanOff: 0, leanDrop: 0, eye: BODY.stand.eye, peye: BODY.stand.eye, eyeV: 0,
    hop: 0, phop: 0, hopV: 0, vault: null, lamp: true,
    cycle: 0, switchT: 0, load: null, pressing: false, fed: 0, halt: false, backed: false, fired: null, aim: 0, held: heldKey(p), was: null,
    kick: 0, kickV: 0, kickYaw: 0, kickYawV: 0, push: 0, pushV: 0, kickW: 15, rise: [0, 0], turn: [0, 0],
  });
}
export function standUp(p) {
  return Object.assign(dressPlayer(p), { deadT: 0, death: null, laid: false, swing: null, show: null, lunge: null, helping: false });
}
export function dress(e) {
  if (Object.hasOwn(e, 'yaw')) return e;
  Object.defineProperties(e, {
    yaw: { get() { return this.angle; }, set(v) { this.angle = v; } },
    pyaw: { get() { return this.pangle; }, set(v) { this.pangle = v; } },
    gun: { get() { return this.weapons?.[this.slot] ?? null; } },
  });
  return Object.assign(e, { reloadDur: 1, reloadEmpty: false, press: false, feedN: 0, reloading: false, walk: 0, pwalk: 0, pace: 0, hitN: 0, hitDir: 0, hitPow: 0, shotN: 0, deadT: 0, death: null, hot: false, heed: 0, lunge: null, prone: false, down: false, poseT: 0, poseCd: 0, peek: null, leanOff: 0, leanDrop: 0 });
}
export function collect(w) {
  w.enemies = w.entities.filter((e) => e.kind === 'npc');
  for (const e of w.enemies) dress(e);
  w.count = w.entities.length;
}
export function eyeOf(e) {
  const h = headOf(e);
  return { x: h.x, y: h.y, z: e.eye === undefined ? h.z : e.eye - (e.leanDrop ?? 0) + (e.hop ?? 0) + (e.lift ?? 0) };
}
const stanceOf = (p) => (p.prone ? 2 : p.crouching ? 1 : 0);
const heldKey = (p) => `${p.slot}:${(p.slot === 2 ? p.melee : p.weapons[p.slot])?.uid ?? ''}`;
export const gunOf = (p) => currentWeapon(p);
export function step(w, cmd) {
  const p = w.player;
  if (p.result?.extracted) return;
  const n = w.out.length;
  stepAll(w, new Map([[p.id, cmd]]));
  if (w.school && teach(w)) collect(w);
  for (const ev of w.out.splice(n)) {
    const v = personal(ev, p);
    if (v) w.out.push(tally(w, v));
  }
}
const lasersOf = (w) => w.entities.filter((e) => e.laser && !e.dead && !e.frozen).map((e) => ({ id: e.id, x0: e.x, y0: e.y, x1: e.laser.x, y1: e.laser.y, on: e.laser.on }));
export function stepAll(w, cmds) {
  const ev0 = w.events.length;
  w.tick++;
  w.time += DT;
  for (const e of w.entities) {
    e.px = e.x;
    e.py = e.y;
    e.pangle = e.angle;
    e.plift = e.lift ?? 0;
  }
  pruneNoises(w);
  flyBullets(w);
  updateThrowables(w, DT);
  for (const p of w.players) stepPlayer(w, p, cmds.get(p.id) ?? emptyCmd());
  launch(w);
  updateRaid(w, DT);
  w.humans = w.entities.filter((e) => e.kind === 'npc' && !e.beast && !e.dead);
  w.ferals = w.entities.filter((e) => e.feral && !e.dead);
  if (w.slip) ease(w.slip, SHOVE);
  for (const e of w.entities) if (e.kind === 'npc' && !e.frozen) stepNpc(w, e);
  if (!w.pve) flung(w);
  w.lasers = lasersOf(w);
  launch(w);
  if (w.horde) {
    updateZombieMode(w, DT, ev0);
    for (const e of w.enemies) climbing(w, e);
  }
  for (const o of w.players.slice()) if (o.result?.extracted) removePlayer(w, o.id);
  if (w.horde || w.entities.length !== w.count) collect(w);
  for (const e of w.enemies) follow(w, e);
  if (w.pals) for (const e of w.entities) if (e.kind === 'player' && e.dead) e.deadT += DT;
  for (const p of w.players) shove(w, p);
  settle(w);
  tuck(w, w.players);
  translate(w);
}
export function tuck(w, folk) {
  for (const e of w.enemies) {
    if (!e.beast) continue;
    const { tuck: T, hunch: H, coil, acts } = SHAPES[e.type] ?? {};
    if (H) {
      const go = Math.min(1, Math.hypot(e.x - e.px, e.y - e.py) * 30);
      const rush = acts?.[e.act?.[0]] ?? (e.charge?.phase === 'windup' && coil);
      e.hunch ??= [...H[0]];
      for (const k of [0, 1]) {
        const to = rush ? rush[k] : H[e.hot ? 1 : 0][k] + (H[2][k] - H[1][k]) * go;
        e.hunch[k] += (to - e.hunch[k]) * (1 - Math.exp(-(rush ? 15 : 9) * DT));
      }
    }
    if (!T) continue;
    let want = 0;
    if (!e.dead) for (const p of folk) {
      if (p.dead) continue;
      const [dx, dy] = [p.x - e.x, p.y - e.y];
      const d = Math.hypot(dx, dy);
      const face = d > 1e-3 ? (Math.cos(e.yaw) * dx + Math.sin(e.yaw) * dy) / d : 1;
      want = Math.max(want, Math.min(T[1], Math.max(0, T[0] - d)) * Math.max(0, Math.min(1, face * 2)));
    }
    if (SHAPES[e.type].wide && !e.dead) {
      const S = SHAPES[e.type];
      const front = S.head[0] + S.headR;
      const wall = rayWorld(w, { x: e.x, y: e.y, z: S.z }, dirOf(e.yaw, 0), front, 'bullet');
      if (wall) want = Math.max(want, Math.min(T[1], front - wall.t));
    }
    e.pback = e.back ?? 0;
    e.back = e.dead ? e.pback : e.pback + (want - e.pback) * (1 - Math.exp(-24 * DT));
  }
}
export function shove(w, p) {
  if (p.dead || p.result) return;
  for (const e of w.enemies) {
    const S = SHAPES[e.type];
    if (!S?.wide || e.dead) continue;
    const [c, s] = [Math.cos(e.yaw), Math.sin(e.yaw)];
    const [dx, dy] = [p.x - e.x, p.y - e.y];
    const a = dx * c + dy * s + (e.back ?? 0);
    const b = dy * c - dx * s;
    const k = clamp(a, -S.half, S.half);
    const d = Math.hypot(a - k, b);
    const push = S.r + S.wide - d;
    if (push <= 0) continue;
    const [u, v] = d > 1e-3 ? [(a - k) / d, b / d] : [0, 1];
    const go = Math.min(push, 0.12);
    moveCircle(w.map, p, (u * c - v * s) * go, (u * s + v * c) * go, p.radius);
  }
}
export function ease(slip, rate) {
  slip.px = slip.x;
  slip.py = slip.y;
  const k = Math.exp(-rate * DT);
  slip.x *= k;
  slip.y *= k;
}
function flung(w) {
  const p = w.player;
  if (p.portalTick === w.tick) return;
  const [dx, dy] = [p.px - p.x, p.py - p.y];
  const d = Math.hypot(dx, dy);
  if (d < 0.6 || d > 3) return;
  Object.assign(p, { px: p.x, py: p.y });
  w.slip = { x: dx, y: dy, px: dx, py: dy };
}
export function personal(ev, p) {
  if (ev.to !== undefined && ev.to !== p.id) return null;
  const me = ev.to === p.id || ev.id === p.id;
  if (ev.type === 'heard' && me) return null;
  const v = { ...ev, me };
  if (ev.type === 'hit' || ev.type === 'kill') v.mine = ev.by === p.id && !me && !ev.tur;
  if (ev.type === 'kill') v.dist = Math.hypot(ev.x - p.x, ev.y - p.y);
  if (ev.type === 'step' && !me) v.how = null;
  return v;
}
export function tally(w, v) {
  if (v.type === 'shot' && v.me) w.shots++;
  else if (v.type === 'hit' && v.mine && v.gun) w.hits++;
  else if (v.type === 'kill' && v.mine) {
    w.kills++;
    if (v.head) w.heads++;
  }
  return v;
}
const able = (p) => !p.dead && !p.result && !p.downed;
export function preyOf(w, e) {
  const { players } = w;
  if (players.length < 2) return players[0] ?? null;
  const t = w.byId.get(e.targetId);
  if (t?.kind === 'player' && able(t)) return t;
  let best = null;
  for (const p of players) {
    const d = Math.hypot(p.x - e.x, p.y - e.y) + (able(p) ? 0 : 1e4);
    if (!best || d < best.d) best = { p, d };
  }
  return best.p;
}
function stepNpc(w, e) {
  if (!w.wells) return think(w, e);
  if (crossing(w, e, DT)) return;
  const before = { x: e.x, y: e.y, px: e.px, py: e.py, angle: e.angle, lift: e.lift ?? 0 };
  think(w, e);
  cross(w, e, before);
}
function think(w, e) {
  if (e.horde) return updateZombie(w, e, DT);
  const prey = preyOf(w, e);
  if (e.beast || !prey) {
    const { awareness: was, state } = e;
    (e.beast ? updateBeast : updateNpc)(w, e, DT);
    const p = preyOf(w, e);
    if (e.beast && p && !HOT.has(state)) hide(p, e, was, p.x, p.y, ENEMIES[e.type].vision);
    return;
  }
  const back = [];
  for (const p of w.players) {
    if (!(Math.abs(p.leanOff) > 0.05) || p.dead || canSee2D(w, e, p)) continue;
    const h = headOf(p);
    back.push([p, p.x, p.y]);
    p.x = h.x;
    p.y = h.y;
  }
  const before = e.state;
  const calm = !HOT.has(before);
  const was = e.awareness;
  poseFoe(w, prey, e, () => updateNpc(w, e, DT));
  for (const [q, qx, qy] of back) Object.assign(q, { x: qx, y: qy });
  tail(w, e, before, preyOf(w, e));
  const p = preyOf(w, e);
  const { x, y } = p;
  if (calm) {
    const scoped = e.scope && Math.abs(wrap(Math.atan2(y - e.y, x - e.x) - e.angle)) <= e.scope.half;
    hide(p, e, was, x, y, scoped ? e.scope.range : VISION.range);
  }
  if (p.prone && calm && e.awareness > was && e.awareness < 1) {
    const far = Math.hypot(e.x - x, e.y - y) > VISION.range * MOVES.proneSeen;
    e.awareness = was + (e.awareness - was) * (far ? 0 : MOVES.proneNotice);
  }
  seekOn(w, e, before, p);
}
function hide(p, e, was, x, y, range) {
  if (p.lamp || p.lamp === undefined || e.awareness <= was || e.awareness >= 1) return;
  if (Math.hypot(e.x - x, e.y - y) > range * LAMP_OFF.seen) e.awareness = was;
}
export function spreadOf(w, p) {
  const cw = gunOf(p);
  if (!cw) return 0;
  const { def, inst } = cw;
  const G = GUNPLAY;
  const ammo = AMMO[inst.ammoId];
  const move = p.moving ? (p.sprinting ? 5 : 2.5) * G.move * (1 - 0.7 * p.aim) * (p.crouching ? 0.5 : 1) : 0;
  const base = def.spread * (1 - p.aim);
  const aim = def.aimSpread * p.aim;
  const deg = (ammo?.pellets ?? def.pellets) > 1 ? (base + aim) * G.pellet : base * G.hip + aim * G.aim;
  const mul = currentSpread({ ...p, bloom: 0, aimError: 0 }, { spread: 1, aimSpread: 1, type: def.type }, true, false);
  const air = p.hop > 0 ? JUMP.spread * (1 - 0.5 * p.aim) : 0;
  return (deg * (G.raritySpread[def.rarity] ?? 1) * mul * (p.prone ? G.proneSpread : 1) + move + air) * (ammo?.spreadMul ?? 1) + p.bloom * G.bloom * (1 - 0.6 * p.aim);
}
export function throwAt(p) {
  return p.pitch < -0.02 ? clamp(p.eye / Math.tan(-p.pitch), 1, HURL.far) : HURL.far;
}
function walk(w, p, input) {
  walking(w, p, () => updatePlayer(w, p, input, DT));
  for (const e of w.enemies) if (e.x !== e.px || e.y !== e.py) for (let i = 0; i < 3; i++) resolveCircle(w.map, e, e.radius);
}
export function walking(w, p, f) {
  const { map } = w;
  if (!w.walker) {
    w.walker = { on: null };
    map.isSolid = (x, y) => (w.walker.on ? pushOut(w, w.walker.on, x, y, w.walker.on.radius) : GameMap.prototype.isSolid.call(map, x, y));
  }
  w.walker.on = p;
  try {
    f();
  } finally {
    w.walker.on = null;
  }
}
function stepPlayer(w, p, c) {
  p.bloom0 = p.bloom;
  p.was = { aim: p.aim, kick: p.kick, kickYaw: p.kickYaw, push: p.push };
  if (Number.isFinite(c.kick)) Object.assign(p, { kick: c.kick, kickYaw: c.kickYaw ?? 0 });
  p.show = c.show ?? null;
  if (Number.isFinite(w.school?.brief)) {
    if (c.firePressed || c.throw) w.out.push({ type: 'notice', to: p.id, text: '先看完介紹，等一下就開打' });
    c = { ...c, fire: false, firePressed: false, throw: null, stow: true };
  }
  c = windUp(w, p, c);
  if (p.reloadT <= 0) p.press = false;
  loadOrder(w, p, c);
  if (p.press && p.reloadT > 0) pressing(w, p, c);
  stepBody(w, p, c, walk);
  if (c.place && w.horde) placeTurret(w, p);
  if (!p.dead) stepHands(w, p, c);
  easeDoor(w, p, c);
}
export const easy = (t) => t?.kind === 'door' || (t?.kind === 'locked' && Boolean(t.key)) || (t?.kind === 'portal' && t.portal.kind === 'door');
function easeDoor(w, p, c) {
  if (!c.ease) p.eased = false;
  const able = c.ease && !p.eased && !p.dead && !p.result && !p.downed && !p.reviving && !p.using && !p.vault && p.looting === null && !c.fire && !p.sprinting;
  const found = able ? findInteractable(w, p) : null;
  const t = easy(found) ? found : null;
  const k = t && `${t.kind}${t.x},${t.y}`;
  const stop = (q) => w.out.push({ type: 'ease', id: p.id, x: q.x, y: q.y, on: false });
  if (p.easing && p.easing.k !== k) {
    stop(p.easing);
    p.easing = null;
  }
  if (!t) return;
  if (!p.easing) {
    p.easing = { k, x: t.x, y: t.y, t: DOORS.tap };
    w.out.push({ type: 'ease', id: p.id, x: t.x, y: t.y, on: true });
  }
  const q = p.easing;
  q.t += DT;
  if (q.t < DOORS.hold) return;
  p.easing = null;
  p.eased = true;
  const ok = hush(w, () => (t.kind === 'portal' ? usePortal(w, p, t.portal) : t.kind === 'locked' ? unlockDoor(w, t.x, t.y, p) : t.open ? closeDoor(w, t.x, t.y, p) : openDoor(w, t.x, t.y, p)));
  if (!ok) stop(q);
}
function hush(w, f) {
  const from = w.noiseSeq;
  const ok = f();
  w.noises.splice(0, Infinity, ...w.noises.filter((n) => n.id <= from));
  w.events.splice(0, Infinity, ...w.events.filter((v) => v.type !== 'noise' || v.noise.id <= from));
  return ok;
}
export const canPress = (id) => !shellFed(id) && ![...RELOAD.drum, ...RELOAD.hinge, ...RELOAD.string, ...RELOAD.belt, ...RELOAD.cell, ...RELOAD.pair].includes(id);
export function pressTimes(id, n, dur) {
  const { reload, caliber } = WEAPONS[id];
  const all = reload * (PRESS.out + PRESS.back) + n * PRESS.each[caliber];
  const k = (dur ?? all) / all;
  return { all: all * k, out: reload * PRESS.out * k, each: PRESS.each[caliber] * k, back: reload * PRESS.back * k };
}
export function pressed(p, left = 0) {
  const T = pressTimes(p.gun.id, p.feedN, p.reloadDur);
  return clamp(Math.floor((p.reloadDur - p.reloadT - left - T.out) / T.each + 1 - PRESS.seat), 0, p.feedN);
}
function pressing(w, p, c) {
  const gun = p.weapons[p.reloadSlot];
  const T = pressTimes(gun.id, p.feedN, p.reloadDur);
  const type = p.reloadAmmo;
  for (const n = p.reloadT > T.back ? pressed(p) : p.fed; p.fed < n; p.fed++) {
    if (!takeAmmo(p, type, 1)) {
      p.halt = true;
      break;
    }
    if (type === gun.ammoId) gun.mag++;
    else {
      const old = gun.mag > 0 ? Object.assign(makeItem(w, gun.ammoId, gun.mag), { n: gun.mag }) : null;
      Object.assign(gun, { ammoId: type, mag: 1 });
      if (old && addItem(w, p, old) > 0 && !(w.safehouse && w.stash && putInStash(w.stash, old))) dropToGround(w, p.x, p.y, old);
    }
    w.out.push({ type: 'round', id: p.id, gun: gun.id, x: p.x, y: p.y, back: false });
  }
  if (c.firePressed || c.reload) p.halt = true;
  const u = (p.reloadDur - p.reloadT - T.out) / T.each;
  if (p.halt && p.fed > 0 && p.reloadT > T.back && Math.floor(u + 1e-6) >= p.fed) p.reloadT = T.back;
  if (!p.backed && p.reloadT <= T.back) {
    p.backed = true;
    w.out.push({ type: 'round', id: p.id, gun: gun.id, x: p.x, y: p.y, back: true });
  }
  if (p.reloadT <= DT) {
    p.reloadT = 0;
    w.events.push({ type: 'reloaded', id: p.id });
  }
}
const LOAD_WAIT = 3;
function loadOrder(w, p, c) {
  const a = c.actions.find((v) => v?.op === 'load');
  if (a) {
    const i = a.slot === 'w0' ? 0 : a.slot === 'w1' ? 1 : -1;
    const gun = p.weapons[i];
    const it = Number.isInteger(a.uid) ? p.inv.find((s) => s.uid === a.uid) : null;
    if (gun && AMMO[it?.id] && !p.dead && !p.downed) {
      if (AMMO[it.id].caliber !== WEAPONS[gun.id].caliber) w.events.push({ type: 'notice', id: p.id, text: '口徑不對，裝不進去' });
      else {
        if (p.slot !== i) switchWeapon(p, i);
        p.load = { gun: gun.uid, type: it.id, t: LOAD_WAIT };
      }
    }
  }
  const l = p.load;
  if (!l) return;
  if (p.reloadT <= 0) l.t -= DT;
  if (p.dead || p.downed || p.gun?.uid !== l.gun || l.t <= 0) p.load = null;
  else if (readyOf(p) && p.held === heldKey(p) && p.fireCd <= 0 && p.reloadT <= 0) {
    p.load = null;
    p.pressing = startReload(w, p, l.type);
  }
}
export const readyOf = (p) => p.stanceT <= 0 && p.switchT <= 0 && !p.vault;
export function stepBody(w, p, c, move) {
  p.peye = p.eye;
  p.pleanOff = p.leanOff;
  p.phop = p.hop;
  if (p.dead) {
    p.eye += (0.25 - p.eye) * 0.08;
    fall(w, p);
    if (p.vault) p.hop = p.phop = 0;
    p.vault = null;
    move(w, p, {});
    return;
  }
  if (p.downed) c = lying(w, p, c);
  else if (p.laid) {
    p.laid = false;
    if (p.prone) c = { ...c, prone: true, crouch: false };
  }
  if (c.use && w.range) {
    const f = facingThing(w, p);
    if (f?.kind === 'dummy') {
      const cls = (f.cls + (c.sprint ? f.max : 1)) % (f.max + 1);
      dummyArmor(w, cls);
      w.out.push({ type: 'dummy', to: p.id, cls });
    }
  }
  if (p.pinned || p.hooked) c = { ...c, jump: false };
  const yaw = Number.isFinite(c.yaw) ? c.yaw : p.angle;
  if (Number.isFinite(c.pitch)) p.pitch = clamp(c.pitch, -PITCH_MAX, PITCH_MAX);
  if (c.lamp) {
    p.lamp = !p.lamp;
    w.out.push({ type: 'lamp', to: p.id, on: p.lamp });
  }
  if (c.jump) jump(w, p, yaw);
  if (p.vault || p.hop > 0) c = { ...c, crouch: false, prone: false };
  if (p.vault) c = { ...c, fwd: 0, side: 0, sprint: false, lean: 0, aiming: false, use: false, useHeld: false, reload: false, ammo: false, heal: false, throw: null, slot: -1 };
  updateStance(w, p, c);
  p.switchT = Math.max(0, p.switchT - DT);
  const run = c.sprint && c.fwd > 0 && !p.prone && p.stanceT <= 0;
  const slow = p.downed ? 1 : (p.prone ? MOVES.proneSpeed / 1.6 : 1) * (p.stanceT > 0 ? 0.3 : 1) * (1 - 0.35 * Math.abs(p.lean));
  const len = Math.hypot(c.fwd, c.side) || 1;
  const f = (c.fwd / len) * slow;
  const s = (c.side / len) * slow;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const ready = readyOf(p);
  const cw = gunOf(p);
  if (p.hop > 0) p.stepAcc = 0;
  let reach = c.throw ? throwAt(p) : 10;
  let spot = null;
  if (cw?.def.launcher && !c.throw) {
    spot = rayWorld(w, eyeOf(p), dirOf(yaw, p.pitch), cw.def.range, 'bullet');
    reach = (spot?.t ?? cw.def.range) * (spot ? Math.cos(p.pitch) : 1);
  }
  const id0 = w.nextThrowId;
  move(w, p, {
    moveX: cy * f - sy * s, moveY: sy * f + cy * s, aimX: p.x + cy * reach, aimY: p.y + sy * reach,
    sprint: run, aiming: c.aiming, fireHeld: c.fire && ready, firePressed: c.firePressed && ready,
    interactPressed: c.use, interactHeld: c.useHeld, ping: c.ping, reloadPressed: c.reload, ammoPressed: c.ammo, healPressed: c.heal, throw: c.throw, slot: c.slot, actions: c.actions,
  });
  if (w.nextThrowId !== id0) for (const g of w.throwables) if (g.id >= id0 && g.owner === p.id) farther(p, g, spot, reach);
  if (w.wells) climb(w, p);
  p.angle = yaw;
  if (p.vault) vaulting(w, p);
  else fall(w, p);
  if (p.prone && !p.crouching) p.prone = false;
  {
    const k = p.stanceT > 0 || p.prone ? 8.5 : 17;
    const to = poseOf(p).eye;
    const x = p.eye - to;
    const u = p.eyeV + k * x;
    const e = Math.exp(-k * DT);
    p.eye = to + (x + u * DT) * e;
    p.eyeV = (p.eyeV - u * k * DT) * e;
  }
  updateLean(w, p, c, p.sprinting);
}
function farther(p, g, spot, reach) {
  if (g.energy) return;
  if (!g.shell) return void Object.assign(g, { left: reach, speed: hurlSpeed(reach) });
  const from = p.eye - SHELL.low;
  const to = spot ? clamp(p.eye + Math.sin(p.pitch) * spot.t, 0.05, SHELL.top) : 0.05;
  const all = Math.max(1, g.left);
  g.hz = [from, to, clamp(spot ? all * SHELL.lob : (Math.tan(p.pitch) * all - to + from) / 4, ...SHELL.arc)];
}
function lying(w, p, c) {
  if (!p.prone) Object.assign(p, { prone: true, crouching: true, stanceT: 0, vault: null, hop: 0, phop: 0, hopV: 0 });
  p.crouching = true;
  p.laid = true;
  const last = w.horde ? { fire: c.fire, firePressed: c.firePressed, reload: c.reload } : null;
  return { ...emptyCmd(), fwd: c.fwd, side: c.side, yaw: c.yaw, pitch: c.pitch, ping: c.ping, ...last };
}
export function stepHands(w, p, c) {
  const held = heldKey(p);
  if (held !== p.held) {
    p.held = held;
    p.switchT = p.fireCd;
    p.fired = null;
    p.cycle = 0;
    w.out.push({ type: 'switch', to: p.id });
  }
  if (p.cycle > 0 && p.fireCd < p.cycle) {
    p.cycle = 0;
    if (p.gun) w.out.push({ type: 'cycle', to: p.id, gun: p.gun.id });
  }
  if (!Number.isFinite(c.kick)) updateKick(p);
  const can = p.aiming && gunOf(p) && !p.sprinting && p.reloadT <= 0 && readyOf(p) && !p.downed;
  p.aim = clamp(p.aim + (can ? DT : -DT) / GUNPLAY.aimTime, 0, 1);
}
function jump(w, p, yaw) {
  if (p.stanceT > 0 || p.vault || p.hop > 0) return;
  if (p.prone) return updateStance(w, p, { prone: true });
  const V = JUMP.vault;
  const to = w.safehouse ? null : vaultSpot(w, p.x, p.y, yaw, p.radius, V);
  if (!to && p.crouching) {
    p.crouching = false;
    return;
  }
  if (p.fracture?.leg && !hasStim(p, 'bone')) return void w.out.push({ type: 'notice', to: p.id, text: '腳骨折了，跳不起來' });
  const cost = p.boost?.free || hasStim(p, 'free') ? 0 : to ? V.cost : JUMP.cost;
  if (cost && (p.exhausted || p.stamina < cost)) return void w.out.push({ type: 'tired', to: p.id });
  p.stamina -= cost;
  if (cost) p.staminaDelay = PLAYER.staminaRegenDelay;
  if (!to) {
    p.hopV = Math.sqrt(2 * JUMP.g * JUMP.up);
    p.hop = p.hopV * DT;
    w.out.push({ type: 'jump', to: p.id });
    return;
  }
  p.crouching = false;
  p.reloadT = 0;
  p.swing = null;
  p.looting = null;
  if (p.using && !isNeedle(p.using.id)) cancelUse(p);
  p.vault = { t: 0, x0: p.x, y0: p.y, x1: to.x, y1: to.y, h: to.h };
  w.out.push({ type: 'vault', to: p.id, h: to.h });
}
function vaulting(w, p) {
  const v = p.vault;
  const V = JUMP.vault;
  v.t = Math.min(V.time, v.t + DT);
  const u = v.t / V.time;
  const s = u * u * (3 - 2 * u);
  p.x = v.x0 + (v.x1 - v.x0) * s;
  p.y = v.y0 + (v.y1 - v.y0) * s;
  p.hop = Math.max(0.12, v.h - V.lift) * Math.sin(Math.PI * u) ** 2;
  p.vx = p.vy = 0;
  p.sprinting = false;
  if (u < 1) return;
  p.vault = null;
  p.hop = 0;
  landed(w, p);
}
function fall(w, p) {
  if (p.hop <= 0) return;
  p.hopV -= JUMP.g * DT;
  p.hop += p.hopV * DT;
  if (p.hop > 0) return;
  p.hop = 0;
  if (!p.dead) landed(w, p);
}
function landed(w, p) {
  p.stepAcc = 0;
  const floor = FLOOR_INFO[w.map.getFloor(Math.floor(p.x), Math.floor(p.y))];
  emitNoise(w, p.x, p.y, (p.sprinting ? NOISE.sprint : NOISE.walk) * floor.noiseMul, 'step', p.id);
  w.out.push({ type: 'landed', to: p.id });
}
function updateStance(w, p, c) {
  p.stanceT = Math.max(0, p.stanceT - DT);
  if (p.stanceT > 0) return;
  const was = stanceOf(p);
  let to = was;
  if (c.prone) to = was === 2 ? 0 : 2;
  else if (c.crouch) to = was === 1 ? 0 : 1;
  else if (c.sprint && c.fwd > 0 && was === 2) to = 0;
  if (to === was) return;
  p.prone = to === 2;
  p.crouching = to > 0;
  if (to === 2 || was === 2) {
    p.stanceT = MOVES.proneTime;
    w.out.push({ type: 'body', to: p.id, x: p.x, y: p.y });
  }
}
function updateLean(w, p, c, run) {
  const want = run || p.stanceT > 0 ? 0 : Math.sign(c.lean) || 0;
  const k = DT / MOVES.leanTime;
  p.lean += clamp(want - p.lean, -k, k);
  const a = Math.abs(p.lean);
  let off = a * a * (3 - 2 * a) * MOVES.lean * (p.prone ? MOVES.leanProne : 1);
  const s = Math.sign(p.lean);
  if (off > 0) off = leanRoom(w, p, s, off, p.eye + p.hop + (p.lift ?? 0));
  p.leanOff = off * s;
  p.leanDrop = (off / MOVES.lean) * MOVES.leanDrop * (p.prone ? 0.3 : 1);
}
function updateKick(p) {
  const { kickW: k } = p;
  const e = Math.exp(-k * DT);
  const spring = (x, v) => {
    const u = v + k * x;
    return [(x + u * DT) * e, (v - u * k * DT) * e];
  };
  [p.kick, p.kickV] = spring(p.kick, p.kickV);
  [p.kickYaw, p.kickYawV] = spring(p.kickYaw, p.kickYawV);
  [p.push, p.pushV] = spring(p.push, p.pushV);
  for (const i of [0, 1]) {
    const d = p.rise[i] * 0.22;
    p.rise[i] -= d;
    p.turn[i] += d;
  }
}
export function kickDeg(id, def = WEAPONS[id]) {
  const base = WEAPONS[id];
  const R = RECOIL[base.type] ?? RECOIL.rifle;
  return ((IMPULSE[base.caliber] ?? 6) / (GUN_KG[id] ?? R.kg)) * R.flip * GUNPLAY.rarityKick[base.rarity] * (def.recoil / base.recoil);
}
function addKick(w, p, def, id) {
  const R = RECOIL[def.type] ?? RECOIL.rifle;
  const deg = kickDeg(id, def) * w.tune.recoil * RECOIL.stance[stanceOf(p)] * (1 + (RECOIL.hip - 1) * (1 - p.aim)) * w.fx.range(0.88, 1.12);
  const side = deg * (R.drift + R.side * (w.fx.float() * 2 - 1));
  p.kickW = R.w;
  const hit = Math.E * R.w;
  p.kickV += deg * (1 - R.stay) * RAD * hit;
  p.kickYawV += side * (1 - R.stay) * RAD * hit;
  p.pushV += R.push * hit;
  p.rise[0] += deg * R.stay * RAD;
  p.rise[1] += side * R.stay * RAD;
}
export const shellFed = (id) => RELOAD.shell.includes(id);
export const handCycled = (id) => RELOAD.cycle.includes(id);
function launch(w) {
  if (!w.bullets.length) return;
  for (const b of w.bullets) {
    if (b.turret) {
      turretShot(w, b);
      continue;
    }
    const e = w.byId.get(b.shooter);
    if (!e) continue;
    const mine = e.kind === 'player';
    const from = eyeOf(e);
    let yaw;
    let pitch;
    if (mine) {
      const sigma = spreadOf(w, { ...e, bloom: Math.min(e.bloom, e.bloom0 ?? 0) }) * 0.5 * RAD;
      pitch = e.pitch + e.kick;
      yaw = e.yaw + e.kickYaw + (gauss(w.fx) * sigma) / Math.max(0.2, Math.cos(pitch));
      pitch += gauss(w.fx) * sigma;
    } else {
      const off = wrap(Math.atan2(b.dy, b.dx) - e.angle);
      const at = aimPoint(w, e, from);
      const def = weaponStats(e.gun);
      const sigma = (def.spread + (e.aimError || 0)) * 0.5 * RAD * GUNPLAY.foeUp;
      const flat = Math.hypot(at.x - from.x, at.y - from.y);
      yaw = e.angle + off * GUNPLAY.foeSide * w.tune.enemyAim;
      pitch = Math.atan2(at.z - from.z, flat) + gauss(w.fx) * sigma * w.tune.enemyAim;
    }
    const reach = Math.max(b.left * GUNPLAY.rangeMul, mine && WEAPONS[b.weapon]?.type === 'sniper' ? GUNPLAY.sniperReach : 0);
    w.flying.push({
      ...b, ...from, px: from.x, py: from.y, pz: from.z, d: dirOf(yaw, pitch), speed: b.speed * GUNPLAY.speedMul, left: reach, range: reach,
      gone: 0, by: b.shooter, mine, gun: b.weapon, fresh: true, deadeye: mine ? 1 + (weaponStats(e.gun).hsBonus || 0) * GUNPLAY.deadeye : 1, lag: mine ? e.lag ?? 0 : 0,
    });
    if (w.pve) w.out.push({ type: 'fly', by: b.shooter, gun: b.weapon, ...from, d: w.flying.at(-1).d, speed: w.flying.at(-1).speed, left: w.flying.at(-1).left, tier: b.tier, cal: b.cal, quiet: b.quiet });
  }
  w.bullets.length = 0;
}
function turretShot(w, b) {
  const from = { x: b.x, y: b.y, z: TOWER.muzzle };
  const yaw = Math.atan2(b.dy, b.dx);
  let best = null;
  let near = b.left + 1;
  for (const e of w.enemies) {
    const d = Math.hypot(e.x - b.x, e.y - b.y);
    if (!e.horde || e.dead || d >= near || Math.abs(wrap(Math.atan2(e.y - b.y, e.x - b.x) - yaw)) * d > 0.6 + d * 0.06) continue;
    near = d;
    best = e;
  }
  const at = best ? headOf(best) : null;
  const z = best ? (best.lift ?? 0) + (at.z - (best.lift ?? 0)) * 0.72 : 1;
  const d = dirOf(yaw, Math.atan2(z - from.z, best ? Math.max(0.5, near) : 8));
  w.flying.push({
    ...b, ...from, px: from.x, py: from.y, pz: from.z, d, speed: b.speed * GUNPLAY.speedMul, left: b.left * GUNPLAY.rangeMul, range: b.left * GUNPLAY.rangeMul,
    gone: 0, by: b.shooter, mine: false, tower: true, gun: b.weapon, fresh: true, deadeye: 1, lag: 0,
  });
  w.out.push({ type: 'tshot', gun: b.weapon, ...from, yaw });
  if (w.pve) w.out.push({ type: 'fly', by: b.shooter, gun: b.weapon, ...from, d, speed: w.flying.at(-1).speed, left: w.flying.at(-1).left, tier: b.tier, cal: b.cal, quiet: b.quiet });
}
function aimPoint(w, e, from) {
  const t = w.byId.get(e.targetId);
  if (!t || t.dead) return { x: from.x + Math.cos(e.angle) * 10, y: from.y + Math.sin(e.angle) * 10, z: 1.1 };
  const body = { x: t.x, y: t.y, z: poseOf(t).top * 0.75 + (t.hop ?? 0) + (t.lift ?? 0) };
  if (canSee(w, from, body)) return body;
  const head = headOf(t);
  return canSee(w, from, head) ? head : body;
}
function flyBullets(w) {
  let n = 0;
  for (const b of w.flying) if (flyBullet(w, b)) w.flying[n++] = b;
  w.flying.length = n;
}
function flyBullet(w, b) {
  b.px = b.x;
  b.py = b.y;
  b.pz = b.z;
  const len = Math.min(b.speed * DT, b.left);
  const wall = rayWorld(w, b, b.d, len, 'bullet');
  let best = wall ? wall.t : len;
  let who = null;
  for (const e of w.entities) {
    if (e.dead || e.hp === undefined || e.id === b.by || ((b.mine || b.tower) && e.kind === 'player') || b.through?.includes(e.id) || Math.abs(e.x - b.x) > len + 2 || Math.abs(e.y - b.y) > len + 2) continue;
    const g = b.lag > 0 ? ghostOf(w, e, b.lag) : e;
    const h = rayBody(g, b, b.d, best);
    if (h) {
      best = h.t;
      who = { e, g, head: h.head };
    }
  }
  if (!b.mine && !b.tower) for (const p of w.players) if (who?.e !== p) passBy(w, p, b, best);
  b.x += b.d.x * best;
  b.y += b.d.y * best;
  b.z += b.d.z * best;
  b.gone += best;
  b.left -= best;
  if (who) {
    b.x += who.e.x - who.g.x;
    b.y += who.e.y - who.g.y;
    hitBody(w, b, who.e, who.head);
    if (!(b.pierce > 0) || who.e.kind !== 'npc') return false;
    b.pierce--;
    (b.through ??= []).push(who.e.id);
    b.dmgMul = (b.dmgMul ?? 1) * PIERCE.falloff;
    b.x -= who.e.x - who.g.x;
    b.y -= who.e.y - who.g.y;
    return b.left > 0.01;
  }
  if (wall?.gate) {
    throughStairs(b, wall.gate);
    return b.left > 0.01;
  }
  if (wall) {
    if (wall.b > 0 && isBarrier(wall.b)) damageBarrier(w, wall.tx, wall.ty, (b.dmg ?? 10) * (b.dmgMul ?? 1));
    emitNoise(w, b.x, b.y, NOISE.impact, 'impact', b.by);
    w.out.push({ type: 'impact', x: b.x, y: b.y, z: b.z, d: b.d, b: wall.b });
    return false;
  }
  return b.left > 0.01;
}
export function throughStairs(b, g) {
  for (const [x, y, z] of [['x', 'y', 'z'], ['px', 'py', 'pz'], ['ox', 'oy', null]]) {
    if (b[x] === undefined) continue;
    b[x] += g.x;
    b[y] += g.y;
    if (z) b[z] -= g.z;
  }
  b.x += b.d.x * 1e-4;
  b.y += b.d.y * 1e-4;
  b.z += b.d.z * 1e-4;
}
function passBy(w, p, b, len) {
  if (b.near?.has(p.id)) return;
  const h = headOf(p);
  const t = (h.x - b.x) * b.d.x + (h.y - b.y) * b.d.y + (h.z - b.z) * b.d.z;
  if (p.dead || t < 0 || t > len || b.gone + t < 3) return;
  const at = { x: b.x + b.d.x * t, y: b.y + b.d.y * t, z: b.z + b.d.z * t };
  if (Math.hypot(at.x - h.x, at.y - h.y, at.z - h.z) > WHIZ) return;
  (b.near ??= new Set()).add(p.id);
  w.out.push({ type: 'whiz', to: p.id, gun: b.gun, ...at });
}
const POSE = ['x', 'y', 'angle', 'prone', 'crouching', 'leanOff', 'leanDrop', 'hop', 'lift'];
export function remember(w) {
  w.past ??= new Map();
  for (const e of w.enemies) {
    if (e.dead) {
      w.past.delete(e.id);
      continue;
    }
    let l = w.past.get(e.id);
    if (!l) w.past.set(e.id, (l = []));
    l.push(POSE.map((k) => e[k]));
    if (l.length > NET.back + 1) l.shift();
  }
}
export function ghostOf(w, e, lag) {
  const l = w.past?.get(e.id);
  if (!l?.length) return e;
  const was = l[Math.max(0, l.length - 1 - Math.floor(lag))];
  const old = l[Math.max(0, l.length - 1 - Math.ceil(lag))];
  const g = Object.create(e);
  POSE.forEach((k, i) => Object.defineProperty(g, k, { value: was[i], writable: true }));
  g.x += (old[0] - was[0]) * (lag % 1);
  g.y += (old[1] - was[1]) * (lag % 1);
  return g;
}
export function hitBody(w, b, e, head) {
  const def = WEAPONS[b.gun];
  let dmg = (b.dmg ?? def.damage) * (b.dmgMul ?? 1);
  if (b.pellets > 1 && b.gone > b.range * 0.5) dmg *= 1 - 0.5 * ((b.gone - b.range * 0.5) / (b.range * 0.5));
  const headshot = !e.noHead && (b.mine ? head : w.rng.float() < b.hs + (e.headWeak || 0));
  const mult = headshot ? headshotMult(def) * (b.mine ? w.tune.headMul * b.deadeye : 1) : 1;
  const live = w.byId.get(b.by);
  const from = { x: b.ox, y: b.oy };
  const source = live ? { ...live, ...from } : { id: b.by, kind: b.shooterKind ?? 'npc', name: b.shooterName, ...from };
  if (b.turret) source.turret = true;
  if (b.bossMul && (e.zboss || e.ot)) dmg *= b.bossMul;
  w.at = { b, head: headshot };
  applyDamage(w, e, dmg, b.pen, headshot, mult, source, def, 1 / (b.pellets || 1), b.shot || 0, b.quiet === true);
  for (const v of w.events) if (!v.at && (v.type === 'hit' || v.type === 'death')) v.at = w.at;
}
export function deathOf(w, e, b, head, blown = false) {
  const dir = Math.atan2(b.d.y, b.d.x);
  const front = Math.abs(wrap(dir + Math.PI - e.yaw)) < Math.PI / 2;
  const run = e.pace > 2.6;
  if (e.beast && SHAPES[e.type]?.four) return { type: 'beast', yaw: e.yaw, from: e.yaw, side: w.fx.chance(0.5) ? 1 : -1, part: 'torso', gone: [] };
  const part = head ? 'head' : partOf(e, b);
  const cut = w.tune.gore !== 0 && !OFFICE.includes(e.type);
  const gone = !cut ? [] : b.gun ? goneOf(w, b, part) : blown ? ['upperL', 'thighR', 'lowerR', 'shinL'].filter(() => w.fx.chance(0.6)) : [];
  const leg = gone.some((g) => /shin|thigh/.test(g));
  const arm = gone.find((g) => /upper|lower/.test(g));
  if (e.prone) return { type: 'lying', yaw: e.yaw, from: e.yaw, side: w.fx.chance(0.5) ? 1 : -1, part, gone };
  let type;
  if (blown || (b.gun && WEAPONS[b.gun].pellets > 1 && b.gone < 9)) type = front ? 'thrown' : 'front';
  else if (head) type = w.fx.chance(0.6) ? 'crumple' : 'sitback';
  else if (run) type = 'stumble';
  else if (leg) type = w.fx.pick(['crumple', 'spin']);
  else if (!front) type = 'front';
  else if (arm) type = 'spin';
  else type = w.fx.pick(['back', 'spin', 'slow']);
  let yaw = type === 'back' || type === 'thrown' || type === 'spin' ? dir + Math.PI : type === 'front' ? dir : e.yaw;
  const back = (t) => t === 'back' || t === 'thrown' || t === 'spin' || t === 'sitback';
  const open = (a) => [0.5, 0.9, 1.3].every((k) => !w.map.isSolid(Math.floor(e.x + Math.cos(a) * k), Math.floor(e.y + Math.sin(a) * k)));
  if (!open(back(type) ? yaw + Math.PI : yaw)) {
    if (open(back(type) ? yaw : yaw + Math.PI)) type = back(type) ? 'crumple' : 'sitback';
    else type = 'slump';
  }
  const side = type === 'spin' && arm ? (arm.endsWith('R') === front ? 1 : -1) : w.fx.chance(0.5) ? 1 : -1;
  return { type, yaw: wrap(yaw), from: e.yaw, side, part, gone };
}
export function partOf(e, b) {
  const right = (b.x - e.x) * -Math.sin(e.yaw) + (b.y - e.y) * Math.cos(e.yaw);
  const s = right > 0 ? 'R' : 'L';
  if (e.prone) {
    const back = -((b.x - e.x) * Math.cos(e.yaw) + (b.y - e.y) * Math.sin(e.yaw));
    if (back > 0.88) return (back > 1.28 ? 'shin' : 'thigh') + s;
    return Math.abs(right) > GORE.arm && back < 0.5 ? (back < 0.2 ? 'lower' : 'upper') + s : 'torso';
  }
  if (b.z < GORE.hip) return (b.z < GORE.knee ? 'shin' : 'thigh') + s;
  if (Math.abs(right) > GORE.arm) return (b.z < GORE.elbow ? 'lower' : 'upper') + s;
  return 'torso';
}
export function goneOf(w, b, part) {
  const def = WEAPONS[b.gun];
  const cut = GORE.cut[def.type];
  if (!cut || (def.pellets > 1 && b.gone > GORE.near)) return [];
  const [limb, body, head] = cut;
  const chance = part === 'head' ? head : part === 'torso' ? body : limb;
  if (!chance || !w.fx.chance(chance)) return [];
  const out = [part === 'torso' ? w.fx.pick(['upperL', 'upperR', 'lowerL', 'lowerR']) : part];
  if (def.pellets > 1 && w.fx.chance(GORE.second)) {
    const other = w.fx.pick(['lowerL', 'lowerR', 'shinL', 'shinR']);
    if (other.at(-1) !== out[0].at(-1)) out.push(other);
  }
  return out;
}
const HOT = new Set(['combat', 'chase', 'hunt']);
function follow(w, e) {
  e.pwalk = e.walk;
  if (e.dead) {
    e.deadT += DT;
    e.hot = false;
    return;
  }
  const m = Math.hypot(e.x - e.px, e.y - e.py);
  e.pace = m / DT;
  e.walk += m;
  const was = e.hot;
  e.hot = HOT.has(e.state);
  if (e.hot && !was) w.out.push({ type: 'spot', id: e.id, kind: e.type, gun: e.gun?.id ?? null, beast: Boolean(e.beast), x: e.x, y: e.y });
  if (e.lunge !== null && (e.lunge += DT) > 1) e.lunge = null;
  e.heed = e.hot ? 1 : clamp(e.awareness ?? 0, 0, 1);
  if (e.horde) e.act = actOf(w, e);
  reloadStart(w, e);
}
function reloadStart(w, e) {
  const on = e.reloadT > 0;
  if (on && !e.reloading && e.gun) {
    const def = weaponStats(e.gun);
    const have = e.infiniteAmmo ? Infinity : (e.inv ?? []).reduce((n, it) => n + (it.id === e.reloadAmmo ? it.n : 0), 0);
    e.reloadDur = e.reloadT;
    e.reloadEmpty = e.gun.mag <= 0;
    e.feedN = clamp(Math.min(def.mag - (e.reloadAmmo === e.gun.ammoId ? e.gun.mag : 0), have), 1, def.mag);
    e.press = e.pressing === true && canPress(e.gun.id);
    if (e.press) {
      const { all } = pressTimes(e.gun.id, e.feedN);
      e.reloadDur = e.reloadT = (all * e.reloadT) / WEAPONS[e.gun.id].reload;
      Object.assign(e, { fed: 0, halt: false, backed: false });
    }
    e.pressing = false;
    w.out.push({ type: 'reload', id: e.id, gun: e.gun.id, x: e.x, y: e.y, n: e.feedN, dur: e.reloadDur, empty: e.reloadEmpty, press: e.press });
  }
  e.reloading = on;
}
function translate(w) {
  for (const p of w.players) reloadStart(w, p);
  for (const v of w.events.splice(0)) {
    const e = w.byId.get(v.id);
    if (v.type === 'zsummon' && e) e.castAt = w.time;
    if (v.type === 'throw' && e) Object.assign(e, { threwAt: w.time, threw: v.kind });
    if (v.type === 'zscream' && e) e.screamAt = w.time;
    if (v.type === 'zrespawn' && e) standUp(e);
    if (v.type === 'muzzle') fired(w, v, e);
    else if (v.type === 'hit') struck(w, v, e);
    else if (v.type === 'death') died(w, v, e);
    else if (v.type === 'noise') heard(w, v.noise);
    else if (v.type === 'say') {
      w.out.push({ ...v, text: lineText(v.kind, v.line, v.v, Boolean(e?.beast)), beast: Boolean(e?.beast) });
    } else if (v.type === 'lunge') {
      if (e) e.lunge = 0;
      w.out.push({ ...v });
    } else if (v.type === 'extracted') w.out.push({ type: 'win', to: v.id });
    else if (v.type === 'notice' && w.horde) w.out.push({ ...v, text: v.text.replaceAll('按 E', '按 F') });
    else if (v.type !== 'bulletEnd' && ((v.type !== 'join' && v.type !== 'leave') || w.pve)) w.out.push({ ...v });
  }
}
function fired(w, v, e) {
  if (!e) return;
  const from = eyeOf(e);
  if (e.kind === 'player') recoil(w, e, v.weapon);
  e.shotN++;
  w.out.push({ type: 'shot', id: v.id, gun: v.weapon, x: e.x, y: e.y, z: from.z, yaw: v.angle, sup: v.sup, bow: v.bow, noise: v.noise });
}
export function recoil(w, p, id) {
  p.cycle = handCycled(id) ? p.fireCd * 0.72 : 0;
  p.fired = p.gun?.uid ?? null;
  addKick(w, p, weaponStats(p.gun), id);
}
function struck(w, v, e) {
  if (!e) return;
  const b = v.at?.b;
  const d = b?.d ?? toward(v.fromX, v.fromY, v.x, v.y);
  const z = b?.z ?? poseOf(e).top * 0.7;
  flinch(e, d, v);
  w.out.push({ type: 'hit', id: v.id, by: v.by, head: v.headshot, dmg: v.damage, ar: v.ar, bounced: v.bounced, melee: v.melee, crit: v.crit, fire: v.fire, gun: b?.gun ?? null, tur: v.tur, x: b?.x ?? v.x, y: b?.y ?? v.y, z, d, dead: e.dead, beast: Boolean(e.beast), dummy: e.kind === 'target' });
  if (e.kind === 'player') w.out.push({ type: 'hurt', to: e.id, from: Math.atan2(v.fromY - e.y, v.fromX - e.x), dmg: v.damage, ar: v.ar, fire: v.fire, melee: v.melee });
}
export function flinch(e, d, { damage, headshot = false, bounced = false }) {
  const [least, per, most, weak] = HIT.flinch;
  e.hitN++;
  e.hitHead = Boolean(headshot && !bounced);
  e.hitDir = Math.atan2(d.y, d.x);
  e.hitPow = Math.min(most, least + (damage ?? 0) * per) * (bounced ? weak : 1);
}
function toward(x0, y0, x1, y1) {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1;
  return { x: (x1 - x0) / l, y: (y1 - y0) / l, z: 0 };
}
function died(w, v, e) {
  if (!e) return;
  const shot = v.at?.b;
  const b = shot ?? { x: e.x, y: e.y, z: 1.1, gone: 0, gun: null, d: { x: Math.cos(v.angle), y: Math.sin(v.angle), z: 0 } };
  const head = Boolean(shot && v.at.head);
  if (e.kind === 'player') {
    w.out.push({ type: 'lose', to: e.id });
    if (w.players.length < 2 && !w.pve && !w.pals) return;
  }
  e.death = deathOf(w, e, b, head, v.gibbed);
  const { gone } = e.death;
  if (e.type === 'crawler') e.death.gone = [...new Set([...gone.filter((g) => !/shin|thigh/.test(g)), ...NO_LEGS])];
  w.out.push({ type: 'kill', id: e.id, by: v.by, name: e.name, kind: e.type, beast: Boolean(e.beast), x: e.x, y: e.y, death: e.death.type, gone: e.type === 'crawler' ? gone.filter((g) => !/shin|thigh/.test(g)) : gone, dir: { ...b.d }, head, gun: b.gun, tur: v.tur });
}
function heard(w, n) {
  const id = n.sourceId;
  const p = w.byId.get(id);
  w.out.push({ type: 'heard', id, kind: n.kind, x: n.x, y: n.y, r: n.radius, zone: n.zone, echo: Boolean(n.echo), dz: n.dz ?? 0 });
  if (n.kind === 'gun') return;
  if (n.kind === 'step') {
    const x = Math.floor(n.x);
    const y = Math.floor(n.y);
    const how = p?.kind !== 'player' ? null : p.prone ? 'prone' : p.crouching ? 'crouch' : p.sprinting ? 'run' : 'walk';
    w.out.push({ type: 'step', id, x: n.x, y: n.y, how, r: n.radius, beast: p?.beast ? p.type : null, floor: w.map.getFloor(x, y), bush: w.map.getBlock(x, y) === B.BUSH, echo: Boolean(n.echo), dz: n.dz ?? 0 });
  } else if (n.kind === 'door') w.out.push({ type: 'door', id, x: n.x, y: n.y, shut: n.shut ?? w.map.getBlock(Math.floor(n.x), Math.floor(n.y)) === B.DOOR, echo: Boolean(n.echo), dz: n.dz ?? 0 });
  else w.out.push({ type: 'noise', kind: n.kind, x: n.x, y: n.y, r: n.radius, id, echo: Boolean(n.echo), dz: n.dz ?? 0 });
}
const sightMul = (zm) => Math.min(zm.state === 'active' && zm.sp === 'fog' ? SPECIALS.fog.view : 1, zm.dark > 0 ? SPECIALS.blackout.view : 1);
export function lampOf(p, w = null) {
  const pipe = w?.zones && inSewer(w, p.x, p.y) ? lightOf(p) : null;
  if (pipe === 'nvg' && p.lamp === false) return { range: NIGHT.range, cone: NIGHT.cone, dim: 1 };
  if (pipe) {
    const l = lampOf(p);
    return { ...l, range: l.range * Math.min(1, p.lamp === false ? sewerView(w, 'dark') * (NIGHT.range / LAMP_OFF.range) : sewerView(w, pipe)) };
  }
  const thick = w?.horde ? sightMul(w.zm) : 1;
  if (thick < 1) {
    const l = lampOf(p);
    return { ...l, range: l.range * thick };
  }
  if (p.lamp === false) return { range: LAMP_OFF.range, cone: 360, dim: LAMP_OFF.light };
  const fx = lightFx(p);
  const cw = gunOf(p);
  const a = p.aim * p.aim * (3 - 2 * p.aim);
  const far = NIGHT.aimRange * (cw?.def.aimRangeMul ?? 1);
  const cone = NIGHT.cone * fx.cone;
  return { range: (NIGHT.range + (far - NIGHT.range) * a) * (1 + (fx.view - 1) * (1 - a)), cone: Math.min(170, cone + (NIGHT.aimCone - cone) * a), dim: 1 };
}
const MINE_NAMES = { house: '民宅', dorm: '礦工宿舍', canteen: '食堂', plant: '選礦廠', silo: '裝卸塔', railoffice: '站房', damhouse: '水壩控制室', magazine: '火藥庫', bearden: '熊窟', checkpoint: '警衛室', camp: '工人營地', hunter: '獵寮', lookout: '瞭望台', tower: '通訊塔', freightcar: '貨車車廂', shed: '工具間', cabin: '小屋' };
const NAMES = { house: '民宅', cabin: '小屋', shed: '工具間', ruin: '廢墟', visitor: '遊客中心', station: '林場車站', busstop: '巴士站', freightcar: '貨車廂' };
export function placeName(w) {
  if (w.safehouse) return '安全屋';
  if (w.horde) return areaAt(w.player.x, w.player.y)?.name ?? '';
  const room = floorOf(w, w.player.x, w.player.y);
  if (room) return room.stack.at[room.f].label;
  const zone = zoneOf(w, w.player.x, w.player.y);
  if (zone) return w.zones[zone - 1].label;
  let best = 22;
  let name = '';
  for (const l of w.places) {
    const n = l.raw ? (w.mapDef?.id === 'mine' ? MINE_NAMES : NAMES)[l.name] : l.name;
    const d = Math.hypot(l.x - w.player.x, l.y - w.player.y);
    if (n && d < best) {
      best = d;
      name = n;
    }
  }
  return name;
}
