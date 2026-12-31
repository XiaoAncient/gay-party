import { locoId, cleanFog, cleanUps, cleanBps } from '../data/trainmeta.js';
import { TU_KINDS, TMOD, TAIM, TDROP, TBOLT, TRAP_KINDS } from '../data/train.js';
import { setTide, MAPFX } from '../sim/trainmapfx.js';
import { cleanStart, cleanLups, LOCO_UP_IDS, TDROP_KINDS, RAID_KINDS, TKINDS, TSPIKE, CABDOOR } from '../data/train.js';
import { BOILER, DEPOT, boilerMax, CAR_IDS, WINX, TSPEC } from '../data/train.js';
import { cleanAff, FAC_IDS } from '../data/trainfaction.js';
import { START_EVENT, START_BONUS, TRAIN_EVENTS, QUARREL_EVENT } from '../data/trainevents.js';
import { createWorld } from '../sim/world.js';
import { BREAKER } from '../sim/power.js';
import { TRACER_CALS } from '../data/tracers.js';
import { TURRET, FLAME, turretLevel } from '../sim/zombies.js';
import { SECURE_BASE, SECURE_MAX, SECURE_CATS } from '../sim/inventory.js';
import { PLAYER, NPC, GAME_VERSION, SIM_DT } from '../config.js';
import { ITEMS, MELEE, WEAPONS, AMMO, defaultAmmo } from '../data/items.js';
import { cleanName, cleanText, THROW_CODES, SNAP_EVERY } from './protocol.js';
import { ENEMIES } from '../data/enemies.js';
import { cleanAffixes } from '../data/affixes.js';
import { cleanAttachments } from '../data/attachments.js';
import { cleanMapId, MAP_IDS, ZOMBIE_MAP, TRAIN_MAP } from '../data/maps.js';
import { cleanRun, TRAIN_PHASES, REWARD_KINDS, cleanCars } from '../sim/trainrun.js';
import { lootState } from '../sim/trainloot.js';
import { DRIVE, TTURRET } from '../data/train.js';
import { TMAT_KEYS } from '../data/trainmelee.js';
import { tmDecodeAct, tmDecodeHold, tmDecodeDown } from '../sim/trainmelee.js';
import { passDecode, passDecodeList } from '../sim/trainpass.js';
import { PASS_IDS } from '../data/trainpass.js';
import { ROUTE } from '../data/train.js';
import { cleanEvents } from './events.js';
import { papLevel } from '../sim/stats.js';
import { BLOCK_INFO } from '../sim/tiles.js';
import { BOX_SPOTS, BUY_DOORS, PERKS, PERK_MAX, DROP_KINDS, TRAPS } from '../data/asylum.js';
import { OT, OT_MARKS, OT_ENDS, OT_STAFF } from '../data/overtime.js';
import { SPECIAL_KINDS, SPECIALS } from '../data/specials.js';
import { colorOf } from '../data/players.js';
import { isNeedle } from '../sim/stims.js';
import { HS_PHASES, DEP_KINDS, STAT_KEYS } from '../sim/heist.js';
import { ALARM_WHY } from '../sim/stealth.js';
import { BAG_KINDS, CLASS_IDS, DEPLOYS, HOLD_KINDS, HEIST_MAPS, cleanDiff } from '../data/heist.js';
const ZSTATES = ['pre', 'active', 'break', 'over', 'calm'];
const MAX_ENTITY_ID = 1e7;
const STALE_SNAPS = 60;
const MAX_LOOT = 64;
const MAX_ENTITIES = 1024;
const MAX_DROPS = 512;
const MAX_MAP_CHANGES = 4096;
const PLACEHOLDER = () => ({ uid: -1, id: null, n: 1 });
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const int = (v, d = -1) => (Number.isInteger(v) ? v : d);
const str = (v, d = '') => (typeof v === 'string' ? v.slice(0, 64) : d);
const itemId = (v) => (typeof v === 'string' && Object.hasOwn(ITEMS, v) ? v : null);
const pos = (v, d, max) => Math.max(-8, Math.min(max + 8, num(v, d)));
export function createMirror(seed, myId, mapId, run = null) {
  const world = createWorld(seed >>> 0, null, { players: 0, map: cleanMapId(mapId), run });
  world.mirror = true;
  for (const e of world.entities.filter((o) => o.tpass)) {
    world.entities.splice(world.entities.indexOf(e), 1);
    world.byId.delete(e.id);
  }
  world.events.length = 0;
  for (const c of world.containers) {
    c.items = [];
    c.revealed = 0;
  }
  for (const e of world.entities) {
    e.seenTick = -Infinity;
    if (e.kind === 'npc') {
      e.carry = [];
      e.armor = null;
      e.helmet = null;
    }
  }
  world.snapAt = 0;
  world.snapGap = SIM_DT * 1000 * SNAP_EVERY;
  world.ackQ = null;
  world.snapSeq = 0;
  world.localAim = true;
  world.player = makeStub(world, myId, 'p');
  world.player.name = '你';
  world.players.push(world.player);
  return world;
}
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
function makeStub(world, id, k) {
  const e = {
    id, kind: k === 'n' ? 'npc' : 'player', name: k === 'n' ? '拾荒者' : '玩家', type: k === 'n' ? 'scav' : undefined,
    x: 0, y: 0, px: 0, py: 0, angle: 0, pangle: 0, radius: k === 'n' ? NPC.radius : PLAYER.radius,
    hp: PLAYER.hp, maxHp: PLAYER.hp, dead: false, slot: 0, weapons: [null, null], melee: null,
    armor: null, helmet: null, backpack: null, inv: [], swing: null, state: 'idle', awareness: 0,
    stamina: PLAYER.staminaMax, looting: null, using: null, result: null, fresh: true,
  };
  world.entities.push(e);
  world.byId.set(id, e);
  return e;
}
function setWeapon(e, o) {
  const melee = o.m === 1;
  const w = typeof o.w === 'string' && Object.hasOwn(melee ? MELEE : WEAPONS, o.w) ? o.w : null;
  if (melee) {
    if (!e.melee || e.melee.id !== w) e.melee = w ? { id: w } : null;
    e.slot = 2;
  } else {
    if (!e.weapons[0] || e.weapons[0].id !== w) e.weapons = [w ? { id: w } : null, null];
    e.slot = 0;
  }
}
function applyEntity(world, e, o) {
  const x = pos(o.x, e.x, world.map.w);
  const y = pos(o.y, e.y, world.map.h);
  const a = num(o.a, e.angle);
  const jump = Math.hypot(x - e.x, y - e.y) > 6;
  e.px = e.fresh || jump ? x : e.x;
  e.py = e.fresh || jump ? y : e.y;
  e.pangle = e.fresh ? a : e.angle;
  e.fresh = false;
  if (e !== world.player) e.burn = o.bn === 1 ? { t: 1 } : null;
  e.x = x;
  e.y = y;
  if (e !== world.player || !world.localAim) e.angle = a;
  e.hostAngle = a;
  if (e !== world.player) {
    setWeapon(e, o);
    if (e.kind === 'player') {
      e.crouching = o.cr === 1;
      e.downed = o.dn === 1 ? (e.downed ?? { t: 0, revive: 0 }) : null;
    }
  }
  if (e.kind === 'player') e.pinned = o.pn === 1 ? (e.pinned ?? {}) : null;
  if (e.kind === 'player') e.color = colorOf(o.cl, 1);
  if (e.kind === 'player') e.hooked = o.hd === 1 ? (e.hooked ?? {}) : null;
  if (e.kind === 'player' && e !== world.player) e.hsMasked = o.mk === 1;
  e.tase = Array.isArray(o.tz) && Number.isInteger(o.tz[0]) ? { id: o.tz[0], phase: o.tz[1] === 2 ? 'zap' : 'aim' } : null;
  const sw = Array.isArray(o.sw) && typeof o.sw[0] === 'string' && Object.hasOwn(MELEE, o.sw[0]) ? { weapon: o.sw[0], t: num(o.sw[1]), struck: true } : null;
  e.swing = sw;
  if (o.tm || o.th) {
    const act = tmDecodeAct(o.tm, e.melee?.id);
    const hold = tmDecodeHold(o.th);
    e.tm = act || hold ? { act, hold, swingDir: hold?.dir ?? -1, rx: performance.now() } : null;
  } else e.tm = null;
  const zd = tmDecodeDown(o.zd);
  e.tmDown = zd ? { ...zd, rx: performance.now() } : null;
  e.tmZap = o.zp === 1;
  const dead = o.d === 1;
  if (dead && !e.dead) e.deathTime = world.time;
  e.dead = dead;
  if (dead) {
    e.deathAngle = num(o.da);
    e.gibbed = o.g === 1;
    e.corpse = int(o.c, undefined);
  }
  e.bagged = dead && o.bb === 1;
  if (e.kind === 'npc') {
    e.state = o.es === 1 ? 'escort' : o.s === 'c' ? 'combat' : o.s === 'q' ? 'investigate' : 'idle';
    e.marked = o.tg === 1;
    const type = typeof o.t === 'string' && Object.hasOwn(ENEMIES, o.t) ? o.t : 'scav';
    if (type !== e.type) {
      e.type = type;
      e.name = ENEMIES[type].name;
      e.beast = Boolean(ENEMIES[type].beast);
      e.radius = ENEMIES[type].radius ?? NPC.radius;
    }
    e.horde = Boolean(world.zm) && type !== 'tpass' && type !== 'tally';
    e.tally = type === 'tally' && Number.isInteger(o.ta) && o.ta >= 0 && o.ta < FAC_IDS.length ? { f: o.ta } : null;
    e.tpass = type === 'tpass' ? passDecode(o.tp) : null;
    e.bite = o.bt !== undefined ? { t: Math.max(0, num(o.bt)), struck: true } : null;
    e.charge = o.cs === 1 ? { phase: 'windup' } : o.cs === 2 ? { phase: 'run' } : o.cs === 3 ? { phase: 'stun' } : null;
    e.spitW = o.sp === 1 ? {} : null;
    e.leapS = o.lp === 1 ? { phase: 'windup' } : o.lp === 2 ? { phase: 'air' } : o.lp === 3 ? { phase: 'land' } : null;
    e.grab = o.gb === 1 ? {} : null;
    e.cloaked = o.ck === 1;
    e.vestOff = o.vo === 1;
    e.hook = hookOf(o.hk, world.map.w, world.map.h);
    e.slamW = Number.isFinite(o.sl) ? { f: Math.max(0, Math.min(1, o.sl)) } : null;
    e.vanish = o.vn === 1 ? 1 : 0;
    e.otSkill = o.os === 1 ? {} : null;
    e.otHp = Number.isInteger(o.oh) ? Math.max(0, Math.min(100, o.oh)) / 100 : 1;
    e.civ = type === 'civilian';
    e.civState = o.td === 1 ? 'tied' : o.td === 2 ? 'down' : 'idle';
    e.tied = !e.civ && o.td === 1;
    e.manager = o.mg === 1;
  } else if (typeof o.nm === 'string' && e !== world.player) {
    e.name = cleanName(o.nm);
  }
}
function stimList(v, ok) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const s of v.slice(0, 12)) if (Array.isArray(s) && ok(s[0]) && isNum(s[1]) && !out.some((q) => q.id === s[0])) out.push({ id: s[0], t: Math.max(0, Math.min(600, s[1])) });
  return out;
}
function hookOf(v, W, H) {
  if (!Array.isArray(v)) return null;
  if (v[0] === 1) return { phase: 'windup' };
  if (v[0] === 2 && isNum(v[1]) && isNum(v[2])) return { phase: 'fly', x: pos(v[1], 0, W), y: pos(v[2], 0, H) };
  if (v[0] === 3 && Number.isInteger(v[1])) return { phase: 'pull', id: v[1] };
  return null;
}
function applyMe(world, me) {
  const p = world.player;
  applyEntity(world, p, me);
  p.hp = num(me.hp, p.hp);
  p.downed = Array.isArray(me.dn) && Number.isFinite(me.dn[0]) ? { t: Math.max(0, Math.min(60, me.dn[0])), revive: Math.max(0, Math.min(1, num(me.dn[1], 0))) } : null;
  p.reviveFrac = Number.isFinite(me.rv) ? Math.max(0, Math.min(1, me.rv)) : 0;
  p.maxHp = num(me.mh, p.maxHp);
  p.stamina = num(me.st, p.stamina);
  p.staminaMax = Math.max(1, Math.min(60, num(me.sx, p.staminaMax ?? PLAYER.staminaMax)));
  p.pocketBonus = Math.max(0, Math.min(20, int(me.pk, 0)));
  p.tfin = int(me.tf, 0) & 15;
  if (Array.isArray(me.te) && world.zm?.train) world.zm.train.emptyBoxes = new Set(me.te.slice(0, 200).filter((v) => Number.isInteger(v)));
  p.sewn = Math.max(0, Math.min(2, int(me.sw, 0)));
  p.secureBonus = Math.max(0, Math.min(SECURE_MAX - SECURE_BASE, int(me.sb, 0)));
  p.exhausted = me.ex === true;
  p.crouching = me.cr === true;
  p.sprinting = me.sp === true;
  p.aiming = me.am === true;
  p.slot = [0, 1, 2].includes(me.sl) ? me.sl : p.slot;
  p.reloadT = num(me.rl);
  p.bleeding = me.bl === true;
  const fr = int(me.fr, 0) & 3;
  p.fracture = fr ? { leg: (fr & 1) !== 0, arm: (fr & 2) !== 0 } : null;
  p.burn = isNum(me.bn) && me.bn > 0 ? { t: Math.min(10, me.bn) } : null;
  p.blind = Array.isArray(me.bd) && isNum(me.bd[0]) && me.bd[0] > 0 ? { t: Math.min(10, me.bd[0]), max: Math.max(0.3, Math.min(10, isNum(me.bd[1]) ? me.bd[1] : me.bd[0])) } : null;
  p.bloom = num(me.bm);
  p.moving = me.mv === true;
  p.fireCd = num(me.fc);
  p.noise = num(me.nz);
  p.vx = num(me.vx);
  p.vy = num(me.vy);
  p.regen = me.rg ? {} : null;
  p.stims = stimList(me.fx, (id) => isNeedle(id));
  p.sides = stimList(me.fs, (id) => id === 'overdose' || isNeedle(id));
  p.boost = me.bo && typeof me.bo === 'object' ? { t: num(me.bo.t), free: me.bo.f === 1, regen: Math.max(0, Math.min(5, num(me.bo.r, 1))) } : null;
  p.zslow = isNum(me.zs) && me.zs > 0 ? world.time + Math.min(5, me.zs) : 0;
  p.sprintMul = Math.max(0.5, Math.min(2, num(me.sm, 1)));
  p.staminaRegenMul = Math.max(0.1, Math.min(5, num(me.rm, 1)));
  p.staminaDelayMul = Math.max(0, Math.min(3, num(me.dm, 1)));
  p.staminaDelay = Math.max(0, Math.min(10, num(me.sd, 0)));
  if (world.zm?.train) p.manning = me.mn === 1;
  world.tmFull = Array.isArray(me.tmx) ? me.tmx : null;
  p.looting = Number.isInteger(me.lt) ? me.lt : null;
  p.extractT = num(me.et);
  p.extractId = typeof me.ei === 'string' ? me.ei : null;
  p.using = me.us && typeof me.us === 'object' && itemId(me.us.id)
    ? { uid: int(me.us.uid), id: me.us.id, t: num(me.us.t), total: Math.max(0.01, num(me.us.total, 1)) }
    : null;
  if (me.res && typeof me.res === 'object') p.result = cleanResult(me.res);
  if (Number.isInteger(me.za)) p.zammoRound = me.za;
  p.zturret = me.zt === 1 || me.zt === 2 ? me.zt : 0;
  p.color = colorOf(me.cl);
  p.otPies = Number.isInteger(me.zb) ? Math.max(0, Math.min(99, me.zb)) : 0;
  if (world.hs) {
    const ha = Array.isArray(me.ha) ? me.ha : [];
    p.hsArmorMax = Math.max(0, Math.min(500, int(ha[1], 0)));
    p.hsArmor = Math.max(0, Math.min(p.hsArmorMax, num(ha[0])));
    p.hsDowns = Math.max(0, Math.min(9, int(me.hd, 0)));
    p.hsClass = CLASS_IDS[int(me.hk)] ?? null;
    p.hsDep = DEP_KINDS[int(me.hdp)] ?? null;
    p.hsDepN = Math.max(0, Math.min(9, int(me.hdn, p.hsDep ? 1 : 0)));
    p.hsDownMax = Math.max(0, Math.min(9, int(me.hdm, 3)));
    p.hsSelfRev = Math.max(0, Math.min(9, int(me.hsv, 0)));
    p.hsSpread = Math.max(0.5, Math.min(1, num(me.hsr, 1)));
    p.hsMasked = me.mk === 1;
    p.hsMaskT = Math.max(0, Math.min(5, num(me.mt, 0)));
    p.hsSeen = Math.max(0, Math.min(1, num(me.sn, 0)));
    p.hsBodyBags = Math.max(0, Math.min(9, int(me.hbb, 0)));
    p.hsWarned = me.hw === 1 ? 1 : 0;
    p.hsEscortT = Math.max(0, Math.min(30, num(me.he, 0)));
    p.hsTased = me.tz === 1 ? { by: -1 } : null;
    p.hsMods = { c4: isNum(me.hc4) ? Math.max(0.5, Math.min(10, me.hc4)) : 0 };
    p.hsBag = Number.isInteger(me.hb) && me.hb >= 0 ? me.hb : null;
    p.hsHold = Array.isArray(me.hh) ? { kind: HOLD_KINDS[int(me.hh[0], 0)] ?? 'hsdrill', f: Math.max(0, Math.min(1, num(me.hh[1]))) } : null;
    p.hsSpeed = Math.max(0.3, Math.min(1.2, num(me.hv, 1)));
    p.hsNoSprint = me.hn === 1;
  }
  if (Array.isArray(me.zp)) p.perks = [...new Set(me.zp.filter((k) => typeof k === 'string' && Object.hasOwn(PERKS, k)))].slice(0, PERK_MAX);
  if (p.dead && me.dt !== undefined) p.deathTime = num(me.dt, world.time);
  if (me.inv && typeof me.inv === 'object') {
    applyInventory(p, me.inv);
    world.invReceived = true;
  }
  if (me.lk && typeof me.lk === 'object') applyLoot(world, me.lk);
}
function cleanItem(it, cats) {
  if (!it || typeof it !== 'object' || !itemId(it.id)) return null;
  const d = ITEMS[it.id];
  if (cats && !cats.includes(d.cat)) return null;
  const out = { uid: int(it.uid), id: it.id, n: Math.max(1, Math.min(d.stack ?? 1, int(it.n, 1))) };
  if (papLevel(it.pap) && d.cat === 'weapon') out.pap = papLevel(it.pap);
  const aff = cleanAffixes(it.aff, d.cat, d.rarity, it.id, true);
  if (aff) out.aff = aff;
  if (d.cat === 'weapon') {
    const cal = WEAPONS[it.id].caliber;
    out.mag = Math.max(0, int(it.mag, 0));
    out.ammoId = itemId(it.ammoId) && AMMO[it.ammoId]?.caliber === cal ? it.ammoId : defaultAmmo(cal);
    const att = cleanAttachments(it.att, it.id);
    if (att) out.att = att;
  }
  if (d.cat === 'helmet') {
    const att = cleanAttachments(it.att, it.id);
    if (att) out.att = att;
  }
  if (typeof it.ins === 'string' && /^[\w-]{1,32}$/.test(it.ins)) out.ins = it.ins;
  if (it.dur !== undefined) out.dur = num(it.dur);
  if (it.max !== undefined) out.max = num(it.max, 1);
  if (it.cls !== undefined) out.cls = int(it.cls, 0);
  return out;
}
function applyInventory(p, inv) {
  const w = Array.isArray(inv.weapons) ? inv.weapons : [];
  p.weapons = [cleanItem(w[0], ['weapon']), cleanItem(w[1], ['weapon'])];
  const back = cleanItem(w[2], ['weapon']);
  if (back) p.weapons.push(back);
  p.melee = cleanItem(inv.melee, ['melee']);
  p.armor = cleanItem(inv.armor, ['armor']);
  p.helmet = cleanItem(inv.helmet, ['helmet']);
  p.backpack = cleanItem(inv.backpack, ['backpack']);
  p.inv = Array.isArray(inv.inv) ? inv.inv.slice(0, 64).map((it) => cleanItem(it)).filter(Boolean) : [];
  p.secure = Array.isArray(inv.secure) ? inv.secure.slice(0, SECURE_MAX).map((it) => cleanItem(it, SECURE_CATS)).filter(Boolean) : [];
}
function applyLoot(world, lk) {
  const id = int(lk.id);
  if (id < 0) return;
  let c = world.containerById.get(id);
  if (!c) {
    if (id !== world.player.looting || (lk.kind !== 'pile' && lk.kind !== 'corpse')) return;
    c = { id, kind: lk.kind, x: pos(lk.x, 0, world.map.w), y: pos(lk.y, 0, world.map.h), items: [], revealed: 0, searchT: 0, name: cleanName(lk.name) };
    world.containers.push(c);
    world.containerById.set(id, c);
  }
  if (Array.isArray(lk.items)) {
    const shown = lk.items.slice(0, MAX_LOOT).map((it) => cleanItem(it)).filter(Boolean);
    const total = Math.max(shown.length, Math.min(MAX_LOOT, int(lk.count, shown.length)));
    c.items = [...shown, ...Array.from({ length: total - shown.length }, PLACEHOLDER)];
  }
  const known = c.items.findIndex((it) => !it || !it.id);
  c.revealed = Math.max(0, Math.min(known < 0 ? c.items.length : known, int(lk.revealed, 0)));
  c.need = Math.max(0.1, Math.min(10, num(lk.need, 1)));
  c.searchT = num(lk.searchT);
}
function cleanResult(r) {
  const out = {};
  if (r.extracted === true) {
    out.extracted = true;
    out.extract = str(r.extract);
    out.time = num(r.time);
  } else {
    out.killer = cleanName(r.killer);
    out.weapon = str(r.weapon);
    out.rarity = ['common', 'uncommon', 'rare', 'epic', 'legendary'].includes(r.rarity) ? r.rarity : 'common';
    if (r.title) out.title = str(r.title);
    if (r.reason) out.reason = cleanText(r.reason);
    if (r.zombies === true) out.zombies = true;
    if (r.heist === true) {
      out.heist = true;
      out.won = r.won === true;
      out.pay = Math.max(0, Math.min(1e8, int(r.pay, 0)));
      out.xp = Math.max(0, Math.min(1e6, int(r.xp, 0)));
      const st = cleanHeistStats(r.stats);
      if (st) out.stats = st;
    }
  }
  return out;
}
export function cleanHeistStats(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  const n = (v, max) => Math.max(0, Math.min(max, int(v, 0)));
  return {
    t: n(s.t, 99999), w: n(s.w, 999), why: Number.isInteger(s.why) && s.why >= 0 && s.why < ALARM_WHY.length ? s.why : -1,
    sec: BAG_KINDS.map((_, i) => n(Array.isArray(s.sec) ? s.sec[i] : 0, 999)), base: n(s.base, 1e8), all: s.all === 1 ? 1 : 0, civ: n(s.civ, 99), df: cleanDiff(s.df),
    pl: (Array.isArray(s.pl) ? s.pl : []).filter((r) => Array.isArray(r)).slice(0, 8).map((r) => {
      const id = r[STAT_KEYS.length + 1];
      return [cleanName(r[0]), ...STAT_KEYS.map((_, i) => n(r[i + 1], 9999)), Number.isInteger(id) ? id : -1];
    }),
  };
}
export function applyHeist(world, h) {
  const hs = world.hs;
  const W = world.map.w;
  const H = world.map.h;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  hs.phase = HS_PHASES[int(h.ph)] ?? hs.phase;
  hs.timer = clamp(num(h.t), 0, 999);
  hs.wave = clamp(int(h.w, 0), 0, 999);
  hs.alarm = h.al === 1;
  if (Array.isArray(h.dr)) {
    hs.drills.forEach((d, i) => {
      const a = h.dr[i];
      if (!Array.isArray(a)) return;
      d.placed = a[0] === 1;
      d.done = a[1] === 1;
      d.jam = a[2] === 1;
      d.need = clamp(num(a[4], d.need), 1, 999);
      d.t = clamp(num(a[3]), 0, d.need);
    });
  }
  if (hs.card) hs.card.taken = h.cd === 1;
  hs.hasCard = h.hc === 1;
  const idx = (v, list) => Number.isInteger(v) && v >= 0 && v < list.length;
  hs.bags = (Array.isArray(h.bg) ? h.bg : []).filter((b) => Array.isArray(b) && Number.isInteger(b[0]) && idx(b[1], BAG_KINDS) && isNum(b[2]) && isNum(b[3])).slice(0, 64)
    .map(([id, k, x, y, c, f]) => ({ id, kind: BAG_KINDS[k], x: pos(x, 0, W), y: pos(y, 0, H), carrier: Number.isInteger(c) && c >= 0 ? c : null, fly: f === 1 ? 1 : 0 }));
  hs.secured = Object.fromEntries(BAG_KINDS.map((k, i) => [k, clamp(int(Array.isArray(h.sc) ? h.sc[i] : 0, 0), 0, 999)]));
  hs.deps = (Array.isArray(h.dp) ? h.dp : []).filter((k) => Array.isArray(k) && Number.isInteger(k[0]) && idx(k[1], DEP_KINDS) && isNum(k[3]) && isNum(k[4])).slice(0, 16)
    .map(([id, k, owner, x, y, n, a, t, mx, r, hp, br]) => {
      const kind = DEP_KINDS[k];
      const top = kind === 'sentry' ? DEPLOYS.sentry.ammo * 2 : (DEPLOYS[kind].uses ?? 0) + 4;
      const max = clamp(int(mx, 0), 0, top);
      return {
        id, kind, owner: int(owner), x: pos(x, 0, W), y: pos(y, 0, H), uses: clamp(int(n, 0), 0, top), ammo: clamp(int(n, 0), 0, top), max, angle: num(a),
        t: clamp(num(t), 0, DEPLOYS.ecm.dur + 12), radius: clamp(num(r, DEPLOYS.ecm.radius), 0, DEPLOYS.ecm.radius * 1.5),
        hpFrac: clamp(num(hp, 1), 0, 1), broken: br === 1,
      };
    });
  hs.pickups = (Array.isArray(h.pk) ? h.pk : []).filter((k) => Array.isArray(k) && isNum(k[0]) && isNum(k[1])).slice(0, 32).map(([x, y, f]) => ({ x: pos(x, 0, W), y: pos(y, 0, H), item: f === 1 ? 'throw_flash' : null }));
  hs.escapeT = clamp(num(h.es), 0, 10);
  hs.over = Array.isArray(h.ov) ? { won: h.ov[0] === 1, pay: clamp(int(h.ov[1], 0), 0, 1e8), bags: clamp(int(h.ov[2], 0), 0, 999) } : null;
  hs.pagers = (Array.isArray(h.pg) ? h.pg : []).filter((g) => Array.isArray(g) && isNum(g[0]) && isNum(g[1])).slice(0, 8).map(([x, y, t], i) => ({ id: -1 - i, x: pos(x, 0, W), y: pos(y, 0, H), t: clamp(num(t), 0, 60) }));
  if (Array.isArray(h.cm)) {
    (hs.cams ?? []).forEach((c, i) => {
      const a = h.cm[i];
      if (!Array.isArray(a)) return;
      c.angle = num(a[0], c.angle);
      c.dead = a[1] === 1;
      c.detect = clamp(num(a[2]), 0, 1);
    });
  }
  hs.looped = h.lp === 1;
  hs.opDown = h.od === 1;
  hs.code = h.kc === 1;
  hs.civKilled = clamp(int(h.ck, 0), 0, 99);
  hs.why = ALARM_WHY[int(h.wy, 0)] ?? '';
  hs.diff = cleanDiff(h.df);
  hs.hostages = clamp(int(h.hg, 0), 0, 99);
  hs.custody = clamp(int(h.cu, 0), 0, 8);
  hs.fileKnown = h.fk === 1;
}
function applyZombies(world, z) {
  const zm = world.zm;
  zm.round = Math.max(0, Math.min(1000, int(z.r, zm.round)));
  zm.state = ZSTATES[int(z.s)] ?? zm.state;
  zm.left = Math.max(0, Math.min(100000, int(z.l, 0)));
  zm.timer = Math.max(0, Math.min(999, num(z.t)));
  if (Array.isArray(z.b) && zm.box) {
    const spot = int(z.b[0]);
    if (spot >= 0 && spot < BOX_SPOTS.length) zm.box.spot = spot;
    zm.box.away = Math.max(0, Math.min(60, num(z.b[1])));
    const t = num(z.b[2], -1);
    const shown = typeof z.b[4] === 'string' ? z.b[4] : '';
    zm.box.roll = t >= 0 ? { t: Math.min(60, t), owner: int(z.b[3]), teddy: shown === '!', weapon: Object.hasOwn(ITEMS, shown) && (ITEMS[shown].cat === 'weapon' || ITEMS[shown].cat === 'throw') ? shown : null, dur: Math.max(0, Math.min(30, num(z.b[5]))) } : null;
  }
  const d = int(z.d, 0);
  zm.doors = BUY_DOORS.map((_, i) => (d & (1 << i)) !== 0);
  zm.areas = zm.areas.map((_, a) => a === 0 || BUY_DOORS.some((k, i) => zm.doors[i] && k.areas.includes(a)));
  zm.players = (Array.isArray(z.pl) ? z.pl : []).filter(Array.isArray).slice(0, 8).map((q) => ({
    id: int(q[0]), name: cleanName(q[1]), pts: Math.max(0, Math.min(9999999, int(q[2], 0))), kills: Math.max(0, Math.min(1e6, int(q[3], 0))), state: int(q[4], 0),
  }));
  const me = zm.players.find((q) => q.id === world.player.id);
  if (me) {
    world.player.pts = me.pts;
    world.player.zkills = me.kills;
  }
  zm.overWon = int(z.ov, -1);
  zm.power = z.pw === 1;
  zm.dark = Math.max(0, Math.min(9, int(z.dk, 0)));
  zm.dogs = z.dg === 1;
  zm.sp = Number.isInteger(z.sk) && z.sk >= 0 && z.sk < SPECIAL_KINDS.length ? SPECIAL_KINDS[z.sk] : null;
  zm.hordeT = zm.sp === 'horde' ? Math.max(0, Math.min(SPECIALS.horde.dur, num(z.ht))) : 0;
  zm.insta = Array.isArray(z.pu) ? Math.max(0, Math.min(60, num(z.pu[0]))) : 0;
  zm.double = Array.isArray(z.pu) ? Math.max(0, Math.min(60, num(z.pu[1]))) : 0;
  const W = world.map.w;
  const H = world.map.h;
  const ALL_DROPS = [...DROP_KINDS, ...TDROP_KINDS];
  zm.drops = (Array.isArray(z.dr) ? z.dr : []).filter((d) => Array.isArray(d) && Number.isInteger(d[0]) && ALL_DROPS[d[0]]).slice(0, TDROP.max + TBOLT.max).map((d) => ({ kind: ALL_DROPS[d[0]], x: pos(d[1], 0, W), y: pos(d[2], 0, H), t: Math.max(0, Math.min(60, num(d[3]))) }));
  zm.spits = (Array.isArray(z.sp) ? z.sp : []).filter((s) => Array.isArray(s) && isNum(s[0]) && isNum(s[1])).slice(0, 32).map((s) => ({ x: pos(s[0], 0, W), y: pos(s[1], 0, H), fire: s[2] === 1 }));
  zm.acids = (Array.isArray(z.ac) ? z.ac : []).filter((a) => Array.isArray(a) && isNum(a[0]) && isNum(a[1])).slice(0, 32).map((a) => {
    const dur = Math.max(1, Math.min(20, num(a[3], 6)));
    return { x: pos(a[0], 0, W), y: pos(a[1], 0, H), t: Math.max(0, Math.min(dur, num(a[2]))), dur, r: Math.max(0.3, Math.min(3, num(a[4], 1.3))), lcd: a[5] === 1, gas: a[5] === 2 };
  });
  const tr = Array.isArray(z.tr) ? z.tr : [];
  zm.traps = zm.train ? [] : TRAPS.map((_, i) => {
    const t = Array.isArray(tr[i]) ? tr[i] : [];
    return { left: Math.max(0, Math.min(120, num(t[0], 0))), coolLeft: Math.max(0, Math.min(300, num(t[1], 0))) };
  });
  const bs = z.bs;
  zm.bossBar = Array.isArray(bs) && typeof bs[0] === 'string' && Object.hasOwn(ENEMIES, bs[0]) && ENEMIES[bs[0]].zboss
    ? { type: bs[0], max: Math.max(1, Math.min(1e7, num(bs[2], 1))), hp: Math.max(0, Math.min(1e7, num(bs[1], 0))), x: pos(bs[3], 0, W), y: pos(bs[4], 0, H), hidden: bs[5] === 1 }
    : null;
  if (zm.bossBar) zm.bossBar.hp = Math.min(zm.bossBar.hp, zm.bossBar.max);
  applyOvertime(world, z, W, H);
  if (zm.train && Array.isArray(z.tn)) {
    const T = zm.train;
    T.waves = Math.max(0, Math.min(20, int(z.tn[1], T.waves)));
    T.wave = Math.max(0, Math.min(T.waves, int(z.tn[0], 0)));
    T.wood = Math.max(0, Math.min(9999, int(z.tn[2], 0)));
    const ph = TRAIN_PHASES[int(z.tn[3], -1)];
    if (ph && (ph !== 'drive' || T.drive)) T.phase = ph;
    T.run.fuel = Math.round(Math.max(0, Math.min(999, num(z.tn[4], T.run.fuel))) * 10) / 10;
    T.run.mist = Math.max(-20, Math.min(ROUTE.cols, int(z.tn[5], T.run.mist)));
    T.timer = Math.max(0, Math.min(60, num(z.tn[6])));
    T.votes = {};
    for (const v of Array.isArray(z.tn[7]) ? z.tn[7].slice(0, 8) : []) if (Array.isArray(v) && Number.isInteger(v[0]) && Number.isInteger(v[1]) && v[1] >= 0 && v[1] < 8) T.votes[v[0]] = v[1];
    const nx = int(z.tn[8], -1);
    T.next = nx >= 0 && nx < 8 ? nx : null;
    T.rewards = {};
    for (const r of Array.isArray(z.tn[9]) ? z.tn[9].slice(0, 8) : []) {
      if (!Array.isArray(r) || !Number.isInteger(r[0])) continue;
      const opts = (Array.isArray(r[4]) ? r[4].slice(0, 5) : []).filter((o) => Array.isArray(o) && Number.isInteger(o[0]) && REWARD_KINDS[o[0]] && Number.isInteger(o[1])).map((o) => ({ k: REWARD_KINDS[o[0]], n: Math.max(0, Math.min(999, o[1])) }));
      const pick = int(r[3], -1);
      T.rewards[r[0]] = { dead: r[1] === 1, bandage: r[2] === 1, pick: pick >= 0 && pick < opts.length ? pick : null, opts };
    }
    const dv = z.tn[10];
    if (T.drive && Array.isArray(dv)) {
      T.drive.gear = Math.max(0, Math.min(DRIVE.gears.length - 1, int(dv[0], T.drive.gear)));
      T.drive.done = Math.max(0, Math.min(T.drive.dist, num(dv[1], T.drive.done)));
      T.drive.crawl = dv[2] === 1;
      T.drive.halt = Math.max(0, Math.min(60, num(dv[3], 0)));
      T.drive.evc = T.drive.ev && (dv[4] === 0 || dv[4] === 1) ? dv[4] : -1;
      T.drive.evOpen = Boolean(T.drive.ev) && dv[5] === 1 && T.drive.evc < 0;
    }
    const bv = z.tn[12];
    if (Array.isArray(bv)) {
      T.run.parts = Math.max(0, Math.min(99999, int(bv[0], T.run.parts ?? 0)));
      T.run.tammo = Math.max(0, Math.min(999, int(bv[1], T.run.tammo ?? 0)));
      T.turretAmmo = Math.max(0, Math.min(TTURRET.cap, int(bv[2], 0)));
      T.won = { parts: Math.max(0, Math.min(99, int(bv[3], 0))), tammo: Math.max(0, Math.min(9, int(bv[4], 0))) };
      T.turretAmmo2 = Math.max(0, Math.min(TTURRET.cap, int(bv[5], 0)));
      T.run.steel = Math.max(0, Math.min(999, int(bv[6], T.run.steel ?? 0)));
      T.turretAmmoX = [7, 8, 10].map((i) => Math.max(0, Math.min(TTURRET.cap, int(bv[i], 0))));
      T.run.shells = Math.max(0, Math.min(999, int(bv[9], T.run.shells ?? 0)));
    }
    T.pass = passDecodeList(z.tn[17]);
    T.run.dispatch = T.pass.some((r) => r.s === 'aboard' && PASS_IDS[r.t] === 'dispatcher');
    const uv = z.tn[19];
    if (Array.isArray(uv)) {
      T.run.boilerUp = Math.max(0, Math.min(DEPOT.boiler.max + DEPOT.boiler.more, int(uv[0], 0)));
      T.run.winLv = (Array.isArray(uv[1]) ? uv[1] : []).slice(0, 24).map((v) => Math.max(0, Math.min(DEPOT.win.tear.length - 1, int(v, 0))));
      T.run.winX = (Array.isArray(uv[2]) ? uv[2] : []).slice(0, 24).map((v) => (v === 1 ? 1 : 0));
      T.run.winBr = WINX.kinds[int(uv[3], -1)] ?? null;
      T.run.tspec = TSPEC.kinds[int(uv[4], -1)] ?? null;
    }
    if (Number.isFinite(z.tn[18])) T.run.boiler = Math.max(0, Math.min(boilerMax(T.run), Math.round(z.tn[18])));
    if (Array.isArray(z.tn[20])) T.run.cars = cleanCars(z.tn[20].slice(0, 8).map((i) => CAR_IDS[int(i, -1)]));
    if (Array.isArray(z.tn[21])) T.run.evs = z.tn[21].filter((v) => Number.isInteger(v) && v >= 0 && v < 64).slice(0, 32);
    if (T.rwd && (z.tn[24] === 0 || z.tn[24] === 1)) T.rwd.open = z.tn[24] === 1;
    if (Array.isArray(z.tn[26])) T.plan = z.tn[26].slice(0, 5).map((i) => TKINDS[int(i, 0)] ?? 'mg');
    if (Array.isArray(z.tn[28])) {
      T.hornAt = world.time + Math.max(0, Math.min(999, num(z.tn[28][0], 0)));
      T.ventAt = world.time + Math.max(0, Math.min(999, num(z.tn[28][1], 0)));
    }
    if (Array.isArray(z.tn[30])) T.run.ntraps = z.tn[30].slice(0, 12).filter(Array.isArray).map((k) => ({ x: num(k[0], 0) / 10, y: num(k[1], 0) / 10, n: int(k[2], 0) }));
    if (Array.isArray(z.tn[32])) T.run.aff = cleanAff(z.tn[32]);
    if (Array.isArray(z.tn[33])) {
      setTide(world, Math.max(0, Math.min(MAPFX.tide.rows, int(z.tn[33][0], 0))));
      if (T.crane) T.crane.used = z.tn[33][1] === 1;
    }
    if (Array.isArray(z.tn[34])) T.run.xtraps = z.tn[34].slice(0, 24).filter((k) => Array.isArray(k) && TRAP_KINDS[k[0]] && TRAP_KINDS[k[0]] !== 'wire').map((k) => ({ k: TRAP_KINDS[k[0]], x: num(k[1], 0) / 10, y: num(k[2], 0) / 10, n: Math.max(0, num(k[3], 0)) / 10 }));
    if (Array.isArray(z.tn[35])) T.run.wires = z.tn[35].slice(0, 24).map((v) => Math.max(0, Math.min(99, int(v, 0))));
    if (Array.isArray(z.tn[31])) T.brace = z.tn[31].slice(0, 32).map((v) => int(v, -1)).filter((v) => v >= 0);
    if (z.tn[29] !== undefined) T.run.cabDoor = (Math.max(0, Math.min(100, int(z.tn[29], 0))) / 100) * CABDOOR.hp;
    if (Array.isArray(z.tn[27])) T.run.spikes = z.tn[27].slice(0, 24).map((v) => (Math.max(0, Math.min(100, int(v, 0))) / 100) * TSPIKE.hp);
    const rv = z.tn[25];
    const rk = Array.isArray(rv) ? RAID_KINDS[int(rv[0], -1)] : undefined;
    T.raid = rk ? { k: rk, left: Math.max(0, Math.min(20, int(rv[1], 0))), n: Math.max(0, Math.min(20, int(rv[2], 0))), on: rv[3] === 1, mix: rv[4] === 1 } : null;
    if (rk && rv[5] === 1) T.exit = true;
    if (Array.isArray(z.tn[23])) T.run.lups = cleanLups(z.tn[23].slice(0, LOCO_UP_IDS.length).map((i) => LOCO_UP_IDS[int(i, -1)]));
    const sg = z.tn[22];
    if (Array.isArray(sg) && (sg[0] !== T.run.seg || sg[1] !== T.run.col || sg[2] !== T.run.node)) {
      const c = cleanRun({ ...T.run, seg: sg[0], col: sg[1], node: sg[2], path: Array.isArray(sg[3]) ? sg[3] : [0] });
      if (c && c.seg !== T.run.seg) {
        T.misty = false;
        if (T.station) T.station = { ...T.station, misty: false };
      }
      if (c) Object.assign(T.run, { seg: c.seg, col: c.col, node: c.node, path: c.path });
    }
    const iv = z.tn[16];
    T.intro = Array.isArray(iv) ? { wait: iv.filter((id) => Number.isInteger(id)).slice(0, 8) } : null;
    const mv = z.tn[15];
    if (Array.isArray(mv) && Array.isArray(mv[0])) {
      T.run.mats = {};
      TMAT_KEYS.forEach((k, i) => {
        const n = Math.max(0, Math.min(999, int(mv[0][i], 0)));
        if (n) T.run.mats[k] = n;
      });
      if (T.won) T.won.mats = Math.max(0, Math.min(99, int(mv[1], 0)));
    }
    const ev = z.tn[14];
    if (Array.isArray(ev) && int(ev[0], -1) === START_EVENT) {
      const pick = (Array.isArray(ev[3]) ? ev[3] : []).filter((i) => Number.isInteger(i) && i >= 0 && i < START_BONUS.pool.length).slice(0, START_BONUS.pickMax);
      if (T.event?.e !== START_EVENT || JSON.stringify(T.event.pick) !== JSON.stringify(pick)) T.event = { e: START_EVENT, c: null, r: -1, pick };
    } else if (Array.isArray(ev) && int(ev[0], -1) === QUARREL_EVENT) {
      const pick = (Array.isArray(ev[3]) ? ev[3] : []).filter((i) => Number.isInteger(i) && i >= 0 && i < PASS_IDS.length).slice(0, 2);
      if (T.event?.e !== QUARREL_EVENT || JSON.stringify(T.event.pick) !== JSON.stringify(pick)) T.event = { e: QUARREL_EVENT, c: null, r: -1, pick };
    } else if (T.event?.e === START_EVENT || T.event?.e === QUARREL_EVENT) T.event = null;
    if (T.event && Array.isArray(ev)) {
      const e = int(ev[0], -1);
      if (T.event.e !== START_EVENT && e >= 0 && e < TRAIN_EVENTS.length) T.event.e = e;
      const c = int(ev[1], -1);
      T.event.c = c >= 0 && c < 4 ? c : null;
      T.event.r = Math.max(-1, Math.min(1, int(ev[2], -1)));
    }
    const sv = z.tn[13];
    if (T.shop && Array.isArray(sv)) T.shop.forEach((s, i) => (s.left = Math.max(0, Math.min(99, int(sv[i], s.left)))));
    const lv = z.tn[11];
    if (Array.isArray(lv) && !T.loot && T.lootMap?.station) T.loot = lootState();
    if (T.loot && Array.isArray(lv)) {
      T.loot.left = Math.max(0, Math.min(999, num(lv[0], T.loot.left)));
      T.loot.whistled = lv[1] === 1;
      T.loot.horde = lv[2] === 1;
      T.loot.waiting = Math.max(0, Math.min(8, int(lv[3], 0)));
      T.loot.started = lv[4] === 1;
      T.loot.alarm = lv[5] === 1;
      T.loot.voteOpen = lv[6] === 1;
    }
  }
  zm.turrets = (Array.isArray(z.tu) ? z.tu : []).filter((k) => Array.isArray(k) && Number.isInteger(k[0]) && isNum(k[1]) && isNum(k[2])).slice(0, 8).map((k) => {
    const flame = k[7] === 1;
    const pct = (i) => Math.max(0, Math.min(100, num(k[i], 100))) / 100;
    return {
      id: k[0], kind: (Number.isInteger(k[7]) && TU_KINDS[k[7]]) || 'mg', x: pos(k[1], 0, W), y: pos(k[2], 0, H), angle: num(k[3]), hp: pct(4) * (flame ? FLAME.hp : TURRET.hp), owner: int(k[5], -1), broken: k[6] === 1,
      fuel: flame ? pct(8) * FLAME.fuel : 0, firing: flame && k[9] === 1 && k[6] !== 1, level: turretLevel({ level: k[10] }),
      ...(zm.train && int(k[5], 0) === -1 ? { train: true, slot: [1, 2, 3, 4].includes(k[11]) ? k[11] : 0, ammo: (k[11] === 1 ? zm.train.turretAmmo2 : k[11] >= 2 && k[11] <= 4 ? zm.train.turretAmmoX?.[k[11] - 2] : zm.train.turretAmmo) ?? 0, off: k[12] === 1, mod: TMOD.kinds[int(k[13], 0) - 1] ?? null, modPick: k[14] === 1 ? 1 : 0, aim: TAIM.kinds[int(k[15], 0)] ?? 'auto' } : {}),
    };
  });
}
function applyOvertime(world, z, W, H) {
  const zm = world.zm;
  if (!Array.isArray(z.ot)) {
    zm.ot = null;
    return;
  }
  const end = int(z.ot[4], 0);
  zm.ot = {
    t: Math.max(0, Math.min(OT.dur + 5, num(z.ot[0]))),
    phase: z.ot[1] === 2 ? 2 : 1,
    ff: Math.max(0, Math.min(30, num(z.ot[2]))),
    glare: Math.max(0, Math.min(1, num(z.ot[3]))),
    end: end >= 1 && end <= OT_ENDS.length ? OT_ENDS[end - 1] : null,
    called: Math.max(0, Math.min(OT_STAFF.length, int(z.ot[5], 0))),
    staff: (Array.isArray(z.os) ? z.os : []).slice(0, 16).filter((q) => Array.isArray(q) && Number.isInteger(q[0]) && OT_STAFF[q[0]] && Number.isInteger(q[1])).slice(0, 8).map((q) => ({ type: OT_STAFF[q[0]], hp: Math.max(0, Math.min(100, q[1])) / 100 })),
    marks: (Array.isArray(z.om) ? z.om : []).filter((m) => Array.isArray(m) && Number.isInteger(m[0]) && OT_MARKS[m[0]] && isNum(m[1]) && isNum(m[2])).slice(0, 48).map((m) => {
      const dur = Math.max(0.1, Math.min(10, num(m[7], 1)));
      return {
        k: OT_MARKS[m[0]], x: pos(m[1], 0, W), y: pos(m[2], 0, H), x2: pos(m[3], 0, W), y2: pos(m[4], 0, H), r: Math.max(0.2, Math.min(8, num(m[5], 1))),
        t: Math.max(0, Math.min(dur, num(m[6]))), dur, w: Math.max(0, Math.min(dur, num(m[8], dur))),
      };
    }),
    pies: (Array.isArray(z.op) ? z.op : []).filter((q) => Array.isArray(q) && isNum(q[0]) && isNum(q[1])).slice(0, 16).map((q) => ({ x: pos(q[0], 0, W), y: pos(q[1], 0, H) })),
    lamp: null,
  };
  const l = z.ol;
  if (Array.isArray(l) && isNum(l[0]) && isNum(l[1]) && Number.isInteger(l[2]) && Number.isInteger(l[3])) {
    const x = pos(l[0], 0, W);
    const y = pos(l[1], 0, H);
    zm.ot.lamp = { x, y, cx: Math.floor(x), cy: Math.floor(y) };
  }
}
function applyContainers(world, list, cx, cy, range) {
  const seen = new Set();
  let drops = world.containers.reduce((n, c) => n + (c.kind === 'pile' || c.kind === 'corpse' ? 1 : 0), 0);
  for (const c of list.slice(0, 512)) {
    if (!Array.isArray(c)) continue;
    const [id, kind, x, y, n, name, entityId, hasWeapon] = c;
    if (!Number.isInteger(id) || id <= 0 || id > MAX_ENTITY_ID || (kind !== 'pile' && kind !== 'corpse')) continue;
    seen.add(id);
    let m = world.containerById.get(id);
    if (!m) {
      if (drops >= MAX_DROPS) continue;
      drops++;
      m = { id, kind, x: num(x), y: num(y), items: [], revealed: 0, searchT: 0 };
      world.containers.push(m);
      world.containerById.set(id, m);
    }
    m.x = pos(x, m.x, world.map.w);
    m.y = pos(y, m.y, world.map.h);
    m.name = cleanName(name);
    m.seenTick = world.snapSeq;
    if (Number.isInteger(entityId) && entityId >= 0) m.entityId = entityId;
    const owner = m.entityId !== undefined ? world.byId.get(m.entityId) : null;
    const inst = owner ? (owner.slot === 2 ? owner.melee : owner.weapons[owner.slot]) : null;
    if (world.player.looting !== id) {
      const count = Math.max(0, Math.min(MAX_LOOT, int(n, 0)));
      m.items = hasWeapon === 1 && inst ? [inst, ...Array.from({ length: Math.max(0, count - 1) }, PLACEHOLDER)] : Array.from({ length: count }, PLACEHOLDER);
      m.revealed = 0;
    }
  }
  const keep = (c) => {
    if ((c.kind !== 'pile' && c.kind !== 'corpse') || seen.has(c.id) || world.player.looting === c.id) return true;
    const far = Math.hypot(c.x - cx, c.y - cy) > range - 2;
    return far ? world.snapSeq - (c.seenTick ?? -Infinity) <= STALE_SNAPS : c.kind !== 'pile';
  };
  if (!world.containers.every(keep)) {
    world.containers = world.containers.filter((c) => {
      if (keep(c)) return true;
      world.containerById.delete(c.id);
      return false;
    });
  }
}
export function applyMapChanges(world, list, max) {
  const map = world.map;
  for (const ch of list.slice(0, max)) {
    if (!Array.isArray(ch) || !Number.isInteger(ch[0]) || ch[0] < 0 || ch[0] >= map.block.length) continue;
    const b = ch[1];
    if (!Number.isInteger(b) || b < 0 || b >= BLOCK_INFO.length || map.block[ch[0]] === b) continue;
    map.setBlock(ch[0] % map.w, Math.floor(ch[0] / map.w), b);
  }
}
export function applySnapshot(world, s, range = 42) {
  if (!s || typeof s !== 'object' || s.t !== 's') return false;
  world.snapSeq = (world.snapSeq ?? 0) + 1;
  world.tick = int(s.k, world.tick);
  world.time = num(s.tm, world.time);
  if (Array.isArray(s.mp)) applyMapChanges(world, s.mp, MAX_MAP_CHANGES);
  if (s.me && typeof s.me === 'object') applyMe(world, s.me);
  world.watch = null;
  if (Array.isArray(s.wv) && Number.isInteger(s.wv[0])) {
    world.watch = { id: s.wv[0], hp: Math.max(0, Math.min(999, num(s.wv[1], 0))), max: Math.max(1, Math.min(999, num(s.wv[2], 100))), name: cleanName(s.wv[3]), down: s.wv[4] === 1 };
  }
  world.team = [];
  if ((world.coop || world.squad) && Array.isArray(s.team)) {
    for (const t of s.team.slice(0, 8)) {
      if (!Array.isArray(t) || !Number.isInteger(t[0])) continue;
      world.team.push({ id: t[0], name: cleanName(t[1]), color: colorOf(t[2]), hp: Math.max(0, Math.min(100, int(t[3], 0))) / 100, state: [0, 1, 2, 3].includes(t[4]) ? t[4] : 0 });
    }
  }
  world.mates = [];
  if ((world.coop || world.squad) && Array.isArray(s.mates)) {
    for (const m of s.mates.slice(0, 8)) {
      if (!Array.isArray(m) || !Number.isInteger(m[0]) || !Number.isFinite(m[1]) || !Number.isFinite(m[2])) continue;
      if (m[1] < 0 || m[2] < 0 || m[1] > world.map.w || m[2] > world.map.h) continue;
      const lamp = Array.isArray(m[5]) && isNum(m[5][0]) && isNum(m[5][1]) ? { view: Math.max(1, Math.min(2, m[5][0])), cone: Math.max(1, Math.min(2, m[5][1])) } : null;
      world.mates.push({ id: m[0], x: m[1], y: m[2], down: m[3] === 1, angle: isNum(m[4]) ? m[4] : 0, lamp });
    }
  }
  const p = world.player;
  if (Array.isArray(s.e)) {
    const seen = new Set();
    for (const o of s.e.slice(0, 512)) {
      if (!o || typeof o !== 'object' || !Number.isInteger(o.i) || o.i <= 0 || o.i > MAX_ENTITY_ID || o.i === p.id) continue;
      let e = world.byId.get(o.i);
      if (!e) {
        if (world.entities.length >= MAX_ENTITIES) continue;
        e = makeStub(world, o.i, o.k === 'n' ? 'n' : 'p');
      }
      seen.add(o.i);
      applyEntity(world, e, o);
      e.seenTick = world.snapSeq;
    }
    for (const e of world.entities) if (e.marked && !seen.has(e.id)) e.marked = false;
    const keep = (e) => e === p || seen.has(e.id) || (Math.hypot(e.x - p.x, e.y - p.y) > range - 2 && world.snapSeq - (e.seenTick ?? -Infinity) <= STALE_SNAPS);
    if (!world.entities.every(keep)) {
      world.entities = world.entities.filter((e) => {
        if (keep(e)) return true;
        world.byId.delete(e.id);
        return false;
      });
    }
  }
  if (Array.isArray(s.b)) {
    world.bullets = s.b.filter(Array.isArray).slice(0, 512).map(([x, y, px, py, dx, dy, tr, bolt, tier, cal, dim]) => ({
      x: num(x), y: num(y), px: num(px), py: num(py), dx: num(dx), dy: num(dy), traveled: num(tr), bolt: bolt === 1,
      tier: Number.isInteger(tier) && tier >= 0 && tier <= 4 ? tier : 0, cal: Number.isInteger(cal) && cal >= 0 && cal < TRACER_CALS.length ? TRACER_CALS[cal] : null, quiet: dim === 1,
    }));
  }
  if (Array.isArray(s.c)) applyContainers(world, s.c, p.x, p.y, range);
  if (Array.isArray(s.rd)) {
    s.rd.forEach((v, i) => {
      const st = world.raid.extracts[i];
      if (!st || !Number.isInteger(v)) return;
      st.enabled = (v & 1) !== 0;
      st.open = (v & 2) !== 0;
    });
  }
  world.raid.generatorAt = num(s.ga, world.raid.generatorAt);
  world.raid.powerAt = num(s.pa, world.raid.powerAt ?? -1);
  world.raid.pullId = Number.isInteger(s.pu) && s.pu >= 0 ? s.pu : null;
  world.raid.pull = Math.max(0, Math.min(BREAKER.time, num(s.pp, 0)));
  if (isNum(s.rc) && s.rc >= 0 && s.rc < 1e6) world.raid.clockAt = s.rc;
  const W = world.map.w;
  const H = world.map.h;
  const prev = world.throwables;
  world.throwables = (Array.isArray(s.th) ? s.th : []).filter(Array.isArray).slice(0, 64).map(([x, y, k], i) => {
    const g = { x: pos(x, 0, W), y: pos(y, 0, H), kind: Number.isInteger(k) && k >= 0 && k < THROW_CODES.length ? THROW_CODES[k] : 'smoke' };
    const old = prev[i];
    g.px = old && Math.hypot(old.x - g.x, old.y - g.y) < 2 ? old.x : g.x;
    g.py = old && Math.hypot(old.x - g.x, old.y - g.y) < 2 ? old.y : g.y;
    return g;
  });
  world.smokes = (Array.isArray(s.sm) ? s.sm : []).filter(Array.isArray).slice(0, 16).map(([x, y, t, dur, r]) => ({
    x: pos(x, 0, W), y: pos(y, 0, H), t: Math.max(0, Math.min(60, num(t))), dur: Math.max(1, Math.min(60, num(dur, 25))), radius: Math.max(0.5, Math.min(8, num(r, 4.5))),
  })).map((sm) => ({ ...sm, t: Math.min(sm.t, sm.dur) }));
  world.lasers = (Array.isArray(s.lz) ? s.lz : []).filter((a) => Array.isArray(a) && isNum(a[0]) && isNum(a[1]) && isNum(a[2]) && isNum(a[3])).slice(0, 16).map(([x0, y0, x1, y1, on]) => ({
    x0: pos(x0, 0, W), y0: pos(y0, 0, H), x1: pos(x1, 0, W), y1: pos(y1, 0, H), on: on === 1 ? (p?.id ?? 0) : on === 2 ? 0 : -1,
  }));
  world.fires = (Array.isArray(s.fi) ? s.fi : []).filter((a) => Array.isArray(a) && isNum(a[0]) && isNum(a[1])).slice(0, 16).map(([x, y, t, dur, r]) => {
    const d = Math.max(1, Math.min(20, num(dur, 8)));
    return { x: pos(x, 0, W), y: pos(y, 0, H), t: Math.max(0, Math.min(d, num(t))), dur: d, radius: Math.max(0.5, Math.min(4, num(r, 2.5))) };
  });
  if (world.zm && s.zm && typeof s.zm === 'object') applyZombies(world, s.zm);
  if (world.hs && s.hs && typeof s.hs === 'object') applyHeist(world, s.hs);
  if (Array.isArray(s.ev)) {
    for (const ev of cleanEvents(s.ev, world.map.w, world.map.h)) {
      if (ev.type === 'tman' && p && ev.id === p.id) p.manning = ev.on === true;
      if (ev.type === 'tclimb' && p && ev.id === p.id) p.climbUntil = performance.now() + MAPFX.climb.t * 1000 + 150;
      if (ev.type === 'leave' && Number.isInteger(ev.id)) {
        const e = world.byId.get(ev.id);
        if (e && !e.dead && e !== p) {
          world.entities.splice(world.entities.indexOf(e), 1);
          world.byId.delete(ev.id);
        }
      }
      world.events.push(ev);
    }
    if (world.events.length > 2000) world.events.splice(0, world.events.length - 2000);
  }
  return true;
}
export function queryServer(host, port, code, timeout = 3000) {
  return new Promise((resolve) => {
    let done = false;
    let timer = null;
    const finish = (v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
      }
      resolve(v);
    };
    let ws;
    try {
      ws = new WebSocket(`ws://${host}:${port}/game`);
    } catch {
      resolve({ error: '連不上' });
      return;
    }
    timer = setTimeout(() => finish({ error: '連不上' }), timeout);
    ws.onopen = () => ws.send(JSON.stringify({ t: 'info', v: GAME_VERSION, code }));
    ws.onmessage = (m) => {
      if (typeof m.data !== 'string' || m.data.length > 8192) return finish({ error: '不是遊戲伺服器' });
      let msg;
      try {
        msg = JSON.parse(m.data);
      } catch {
        return finish({ error: '不是遊戲伺服器' });
      }
      if (msg && msg.t === 'i' && Array.isArray(msg.rooms)) finish({ name: cleanName(msg.name), rooms: cleanRooms(msg.rooms) });
      else if (msg && msg.t === 'i') finish({ name: cleanName(msg.name), zr: Number.isInteger(msg.zr) ? Math.max(0, Math.min(1000, msg.zr)) : null, left: num(msg.left), total: num(msg.total, 1500), players: int(msg.players, 0), max: int(msg.max, 5), map: cleanMapId(msg.map), mode: msg.mode === 'coop' ? 'coop' : 'ffa', phase: msg.phase === 'lobby' ? 'lobby' : 'raid' });
      else if (msg && msg.t === 'x') finish({ error: cleanText(msg.text) || '被拒絕' });
      else finish({ error: '不是遊戲伺服器' });
    };
    ws.onerror = () => {};
    ws.onclose = () => finish({ error: '連不上' });
  });
}
const ROOM_KEYS = [...MAP_IDS, ZOMBIE_MAP, ...HEIST_MAPS, TRAIN_MAP];
export function cleanRooms(list) {
  const out = [];
  for (const r of list.slice(0, 16)) {
    if (!r || typeof r !== 'object' || !ROOM_KEYS.includes(r.id) || out.some((o) => o.id === r.id)) continue;
    out.push({
      id: r.id,
      left: Math.max(0, Math.min(99999, num(r.left))),
      total: Math.max(0, Math.min(99999, num(r.total, 1500))),
      zr: Number.isInteger(r.zr) ? Math.max(0, Math.min(1000, r.zr)) : null,
      hw: Number.isInteger(r.hw) ? Math.max(0, Math.min(1000, r.hw)) : null,
      hd: cleanDiff(r.hd),
      players: Math.max(0, Math.min(99, int(r.players, 0))),
      max: Math.max(1, Math.min(99, int(r.max, 5))),
      phase: r.phase === 'lobby' ? 'lobby' : 'raid',
      lobby: Math.max(0, Math.min(99, int(r.lobby, 0))),
      inside: Math.max(0, Math.min(99, int(r.inside, 0))),
      raid: Math.max(0, int(r.raid, 0)),
    });
  }
  return out;
}
export function resetRoom(host, port, code, room, timeout = 2500) {
  return new Promise((resolve) => {
    let done = false;
    let ws;
    const finish = (v) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
      }
      resolve(v);
    };
    const timer = setTimeout(() => finish({ ok: false, text: '連不上' }), timeout);
    try {
      ws = new WebSocket(`ws://${host}:${port}/game`);
    } catch {
      finish({ ok: false, text: '連不上' });
      return;
    }
    ws.onopen = () => ws.send(JSON.stringify({ t: 'reset', v: GAME_VERSION, code, room }));
    ws.onmessage = (m) => {
      let msg = null;
      try {
        msg = typeof m.data === 'string' && m.data.length < 2048 ? JSON.parse(m.data) : null;
      } catch {
      }
      if (msg && msg.t === 'rs') finish({ ok: msg.ok === true, text: cleanText(msg.text) });
      else finish({ ok: false, text: msg && msg.t === 'x' ? cleanText(msg.text) : '不是遊戲伺服器' });
    };
    ws.onerror = () => {};
    ws.onclose = () => finish({ ok: false, text: '連不上' });
  });
}
function cleanTokens(v) {
  return Array.isArray(v) ? v.slice(0, 10).filter((t) => typeof t === 'string' && /^[\w-]{1,32}$/.test(t)) : [];
}
export function cleanLobby(msg) {
  const players = (Array.isArray(msg.players) ? msg.players.slice(0, 8) : [])
    .filter((q) => q && typeof q === 'object')
    .map((q) => ({ name: cleanName(q.name), ready: q.ready === true, host: q.host === true, you: q.you === true }));
  return {
    players,
    isHost: msg.isHost === true,
    canStart: msg.canStart === true,
    auto: msg.auto === true,
    lead: msg.lead === true,
    squad: msg.squad === true,
    left: Math.max(0, Math.min(99999, num(msg.left))),
    late: msg.late === true,
    countdown: Math.max(0, Math.min(60, int(msg.countdown, 0))),
    mode: msg.mode === 'coop' ? 'coop' : 'ffa',
    map: cleanMapId(msg.map),
    diff: cleanDiff(msg.diff),
    loco: locoId(msg.loco),
    fog: cleanFog(msg.fog),
    start: cleanStart(msg.start),
    need: Number.isInteger(msg.need) ? Math.max(1, Math.min(8, msg.need)) : 1,
  };
}
export class NetClient {
  constructor({ host, port, code, name, loadout, upgrades, hostKey, room = null, squad = false, rejoin = null, heist = null, tal = null, locos = null, fogMax = null, ups = null, miles = null, bps = null }) {
    this.ups = Array.isArray(ups) ? cleanUps(ups) : null;
    this.miles = Number.isInteger(miles) ? miles : null;
    this.fogMax = Number.isInteger(fogMax) ? fogMax : null;
    this.bps = Array.isArray(bps) ? cleanBps(bps) : null;
    this.locos = Array.isArray(locos) ? locos : null;
    this.heist = heist && typeof heist === 'object' ? heist : null;
    this.tal = tal && typeof tal === 'object' ? tal : null;
    this.room = room;
    this.squad = squad === true;
    this.rejoin = typeof rejoin === 'string' ? rejoin : null;
    this.url = `ws://${host}:${port}/game`;
    this.hostKey = typeof hostKey === 'string' ? hostKey : null;
    this.code = code;
    this.name = name;
    this.loadout = loadout;
    this.upgrades = upgrades;
    this.world = null;
    this.ended = false;
    this.onWelcome = null;
    this.onStation = null;
    this.onReject = null;
    this.onEnd = null;
    this.seq = 0;
    this.sn = 0;
    this.sentQ = new Int32Array(128).fill(-1);
    this.sentAt = new Float64Array(128);
    this.lastAq = -1;
    this.rtt = null;
  }
  connect() {
    let ws;
    try {
      ws = new WebSocket(this.url);
    } catch {
      this.finish('lost');
      return;
    }
    this.ws = ws;
    this.ping = setInterval(() => {
      if (ws.readyState === 1 && (this.world || this.lobby)) ws.send(JSON.stringify({ t: 'p', a: this.sn }));
    }, 1000);
    ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', v: GAME_VERSION, code: this.code, name: this.name, loadout: this.loadout, upgrades: this.upgrades, ...(this.room ? { room: this.room } : {}), ...(this.squad ? { squad: true } : {}), ...(this.rejoin ? { rejoin: this.rejoin } : {}), ...(this.heist ? { heist: this.heist } : {}), ...(this.tal ? { tal: this.tal } : {}), ...(this.locos ? { locos: this.locos } : {}), ...(this.bps ? { bps: this.bps } : {}), ...(this.fogMax !== null ? { fogMax: this.fogMax } : {}), ...(this.ups ? { ups: this.ups } : {}), ...(this.miles !== null ? { miles: this.miles } : {}), ...(this.hostKey ? { hostKey: this.hostKey } : {}) }));
    ws.onmessage = (m) => {
      if (typeof m.data !== 'string' || m.data.length > 4 << 20) return;
      let msg;
      try {
        msg = JSON.parse(m.data);
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;
      try {
        this.handle(msg);
      } catch (err) {
        console.error('連線資料有問題，已忽略', err);
      }
    };
    ws.onclose = () => this.finish(this.world ? 'lost' : 'failed');
    ws.onerror = () => {};
  }
  handle(msg) {
    if (msg.t === 'w' && this.world && msg.st === 1 && this.world.zm?.train) {
      if (!Number.isInteger(msg.id) || !Number.isInteger(msg.seed)) return;
      const coop = this.world.coop;
      this.world = createMirror(msg.seed, msg.id, msg.mapId, cleanRun(msg.run));
      this.world.time = num(msg.time);
      this.world.tick = int(msg.tick, 0);
      this.world.coop = coop;
      this.world.raidNo = int(msg.raid, 0);
      if (Array.isArray(msg.map)) applyMapChanges(this.world, msg.map, 1 << 16);
      if (this.onStation) this.onStation(this.world);
      return;
    }
    if (msg.t === 'w' && !this.world) {
      if (!Number.isInteger(msg.id) || !Number.isInteger(msg.seed)) return;
      this.world = createMirror(msg.seed, msg.id, msg.mapId, cleanRun(msg.run));
      this.world.time = num(msg.time);
      this.world.tick = int(msg.tick, 0);
      this.world.coop = msg.coop === true;
      this.world.squad = msg.sq === 1;
      this.world.raidNo = int(msg.raid, 0);
      this.world.rejoinKey = typeof msg.rj === 'string' && /^[0-9a-f]{32}$/.test(msg.rj) ? msg.rj : null;
      if (Array.isArray(msg.map)) applyMapChanges(this.world, msg.map, 1 << 16);
      if (this.onWelcome) this.onWelcome(this.world);
    } else if (msg.t === 'lobby' && !this.world) {
      this.lobby = cleanLobby(msg);
      if (this.onLobby) this.onLobby(this.lobby);
    } else if (msg.t === 's' && this.world) {
      if (applySnapshot(this.world, msg)) this.gotSnapshot(msg);
    } else if (msg.t === 'x') {
      this.rejected = cleanText(msg.text) || '連線被拒絕';
      if (this.onReject) this.onReject(this.rejected);
    } else if (msg.t === 'ins') {
      if (this.claimDone) this.claimDone(cleanTokens(msg.back));
    } else if (msg.t === 'end') {
      this.insBack = cleanTokens(msg.ins);
      this.endRes = msg.res === 'x' || msg.res === 'd' ? msg.res : null;
      this.finish(str(msg.reason, 'host'));
    }
  }
  claim() {
    return new Promise((resolve) => {
      if (!this.ws || this.ws.readyState !== 1 || !this.world) return resolve(this.insBack ?? []);
      const t = setTimeout(() => resolve([]), 2500);
      this.claimDone = (back) => {
        clearTimeout(t);
        this.claimDone = null;
        resolve(back);
      };
      this.ws.send('{"t":"claim"}');
    });
  }
  watch(dir) {
    if (this.ws && this.ws.readyState === 1 && this.world) this.ws.send(JSON.stringify({ t: 'watch', dir: dir === -1 ? -1 : dir === 1 ? 1 : 0 }));
  }
  setGear(loadout) {
    this.loadout = loadout;
    if (this.ws && this.ws.readyState === 1 && this.lobby && !this.world) this.ws.send(JSON.stringify({ t: 'gear', loadout }));
  }
  setReady(on) {
    if (this.ws && this.ws.readyState === 1 && this.lobby && !this.world) this.ws.send(JSON.stringify({ t: 'ready', on: on === true }));
  }
  start(bps = null) {
    if (this.ws && this.ws.readyState === 1 && this.lobby && !this.world) this.ws.send(JSON.stringify({ t: 'start', ...(Array.isArray(bps) ? { bps: cleanBps(bps) } : {}) }));
  }
  setDiff(d) {
    if (this.ws && this.ws.readyState === 1 && this.lobby && !this.world) this.ws.send(JSON.stringify({ t: 'diff', d: cleanDiff(d) }));
  }
  setStart(opt, miles = null) {
    if (this.ws && this.ws.readyState === 1 && this.lobby && !this.world) this.ws.send(JSON.stringify({ t: 'tstart', opt: cleanStart(opt), ...(Number.isInteger(miles) ? { miles } : {}) }));
  }
  setFog(n, fogMax = null) {
    if (this.ws && this.ws.readyState === 1 && this.lobby && !this.world) this.ws.send(JSON.stringify({ t: 'fog', n: cleanFog(n), ...(Number.isInteger(fogMax) ? { fogMax } : {}) }));
  }
  setLoco(id, locos = null) {
    if (this.ws && this.ws.readyState === 1 && this.lobby && !this.world) this.ws.send(JSON.stringify({ t: 'loco', id: locoId(id), ...(Array.isArray(locos) ? { locos } : {}) }));
  }
  gotSnapshot(msg) {
    const w = this.world;
    const now = performance.now();
    if (Number.isInteger(msg.sn) && msg.sn > this.sn) this.sn = msg.sn;
    if (w.snapAt) w.snapGap += (Math.max(SIM_DT * 1000, Math.min(250, now - w.snapAt)) - w.snapGap) * 0.1;
    w.snapAt = now;
    const aq = msg.me && typeof msg.me === 'object' ? msg.me.aq : undefined;
    w.ackQ = Number.isInteger(aq) && aq >= 0 && aq < this.seq ? aq : null;
    if (w.ackQ !== null && aq !== this.lastAq && this.sentQ[aq % 128] === aq) {
      const rtt = Math.max(0, now - this.sentAt[aq % 128]);
      this.rtt = this.rtt === null ? rtt : this.rtt + (rtt - this.rtt) * 0.1;
    }
    if (w.ackQ !== null) this.lastAq = aq;
  }
  sendInput(cmd) {
    if (!this.ws || this.ws.readyState !== 1 || !this.world) return null;
    const q = this.seq++;
    this.sentQ[q % 128] = q;
    this.sentAt[q % 128] = performance.now();
    this.ws.send(JSON.stringify({ t: 'in', i: cmd, q, a: this.sn }));
    return q;
  }
  sendBuy(i) {
    if (this.ws && this.ws.readyState === 1 && this.world && Number.isInteger(i)) this.ws.send(JSON.stringify({ t: 'buy', i }));
  }
  sendSell(k) {
    if (this.ws && this.ws.readyState === 1 && this.world && Number.isInteger(k)) this.ws.send(JSON.stringify({ t: 'sell', k }));
  }
  sendCraft(r) {
    if (this.ws && this.ws.readyState === 1 && this.world && Number.isInteger(r)) this.ws.send(JSON.stringify({ t: 'craft', r }));
  }
  sendAffix(k, off) {
    if (this.ws && this.ws.readyState === 1 && this.world && Number.isInteger(k)) this.ws.send(JSON.stringify({ t: 'affix', k, off: off === true }));
  }
  sendTspec(k) {
    if (this.ws && this.ws.readyState === 1 && this.world && Number.isInteger(k)) this.ws.send(JSON.stringify({ t: 'tspec', k }));
  }
  sendWinBr(k) {
    if (this.ws && this.ws.readyState === 1 && this.world && Number.isInteger(k)) this.ws.send(JSON.stringify({ t: 'winbr', k }));
  }
  sendLup(k) {
    if (this.ws && this.ws.readyState === 1 && this.world && Number.isInteger(k)) this.ws.send(JSON.stringify({ t: 'lup', k }));
  }
  sendCar(k) {
    if (this.ws && this.ws.readyState === 1 && this.world && Number.isInteger(k)) this.ws.send(JSON.stringify({ t: 'car', k }));
  }
  sendPick(i) {
    if (this.ws && this.ws.readyState === 1 && this.world && Number.isInteger(i)) this.ws.send(JSON.stringify({ t: 'pick', i }));
  }
  sendIntro() {
    if (this.ws && this.ws.readyState === 1 && this.world) this.ws.send(JSON.stringify({ t: 'intro' }));
  }
  sendVote(c) {
    if (this.ws && this.ws.readyState === 1 && this.world && Number.isInteger(c)) this.ws.send(JSON.stringify({ t: 'vote', c }));
  }
  leave() {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ t: 'bye' }));
    this.ended = true;
    try {
      this.ws?.close();
    } catch {
    }
  }
  finish(reason) {
    clearInterval(this.ping);
    if (this.ended) return;
    this.ended = true;
    if (this.onEnd) this.onEnd({ reason, rejected: this.rejected, insBack: this.insBack ?? [] });
  }
}
