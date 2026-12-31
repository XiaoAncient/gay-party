import { PLAYER, NPC, SIM_DT } from '../config.js';
import { tickMarks } from './ping.js';
import { WEAPONS, defaultAmmo, GEAR } from '../data/items.js';
import { generateFor } from './mapgen.js';
import { Rng } from './rng.js';
import { updateBullets } from './combat.js';
import { makeItem } from './inventory.js';
import { setupContainers, setupSewerContainers, rollMapFinds, rollGoldFinds, rollNpcCarry, pickWeighted, rollCraftLoot, rollAttachments, rollExtraGear, rollNewFinds, rollMedMats, rollNeedles, rollExtras } from './containers.js';
import { NPC_THROW_MIX } from '../data/loot.js';
import { pruneNoises } from './noise.js';
import { updatePlayer } from './player.js';
import { updateNpc } from './ai.js';
import { setupSniper, sniperLasers } from './sniper.js';
import { makeBeast, updateBeast } from './beasts.js';
import { ENEMIES } from '../data/enemies.js';
import { CARRY } from '../data/loot.js';
import { setupRaid, updateRaid } from './raid.js';
import { updateThrowables } from './throwables.js';
import { STARTER_LOADOUT, sanitizeLoadout, buildLoadout } from './loadout.js';
import { mapDef, cleanMapId } from '../data/maps.js';
import { perksOf, cleanUpgrades } from '../data/upgrades.js';
import { buildZoneGrid, zoneOf } from './zones.js';
import { lineClear } from './visibility.js';
import { SOLID } from './tiles.js';
import { combatant, addEntity, sameTeam } from './entity.js';
import { setupZombies, updateZombieMode, updateZombie, zombieKit, zombieSpawn, ZM, trainLeave, trainRejoin } from './zombies.js';
import { setupTrainLoot } from './trainloot.js';
import { setupCars } from './traincars.js';
import { setupPassengers, updatePassenger } from './trainpass.js';
import { allyTick } from './trainfaction.js';
import { setupMapFx } from './trainmapfx.js';
import { tmWorld } from './trainmelee.js';
import { applyTalents } from './traintalent.js';
import { cleanUps } from '../data/trainmeta.js';
import { setupHeist, updateHeistMode, heistKit, heistSpawn, heistPlayer, heistRejoin, heistLeave, heistNpcs } from './heist.js';
import { updateCivilian } from './stealth.js';
import { freeColor } from '../data/players.js';
export function emptyInput() {
  return {
    moveX: 0,
    moveY: 0,
    aimX: NaN,
    aimY: NaN,
    sprint: false,
    aiming: false,
    crouchPressed: false,
    interactPressed: false,
    interactHeld: false,
    fireHeld: false,
    firePressed: false,
    reloadPressed: false,
    ammoPressed: false,
    healPressed: false,
    placePressed: false,
    maskPressed: false,
    ping: null,
    throw: null,
    slot: -1,
    actions: [],
  };
}
export function createWorld(seed, custom, opts = {}) {
  const mapId = opts.def ? opts.def.id : cleanMapId(opts.map);
  const gen = custom ?? generateFor(mapId, seed, { run: opts.run ?? null });
  gen.map.trackChanges = true;
  const world = {
    seed,
    mapId,
    mapDef: opts.def ?? mapDef(mapId),
    tick: 0,
    time: 0,
    map: gen.map,
    spawn: gen.spawn,
    buildings: gen.buildings ?? [],
    landmarks: gen.landmarks ?? [],
    entities: [],
    byId: new Map(),
    nextId: 1,
    player: null,
    players: [],
    rng: new Rng((seed ^ 0x5bd1e995) >>> 0),
    noises: [],
    noiseSeq: 0,
    bullets: [],
    events: [],
    get over() {
      return this.player ? this.player.result : null;
    },
    nextUid: 1,
    containers: [],
    containerById: new Map(),
    containerAt: new Map(),
    nextContainerId: 1,
    throwables: [],
    smokes: [],
    fires: [],
    lasers: [],
    nextThrowId: 1,
    locks: new Map((gen.locks ?? []).map((l) => [l.y * gen.map.w + l.x, l.lock])),
    regions: gen.regions ?? {},
    zones: gen.zones ?? [],
    portals: gen.portals ?? [],
    portalAt: new Map((gen.portals ?? []).map((p) => [p.y * gen.map.w + p.x, p])),
    zoneGrid: buildZoneGrid(gen.map, gen.zones),
    breaker: gen.breaker ?? null,
  };
  if (world.mapDef.zombies) setupZombies(world, gen, opts.run ?? null);
  if (world.mapDef.heist) setupHeist(world, gen);
  const count = opts.players ?? 1;
  for (let i = 0; i < count; i++) {
    const p = addPlayer(world, { spawn: i === 0 ? gen.spawn : undefined, name: '你', loadout: i === 0 ? opts.loadout : undefined, upgrades: i === 0 ? opts.upgrades : undefined, heist: i === 0 ? opts.heist : undefined, tal: i === 0 ? opts.tal : undefined });
    if (i === 0) world.player = p;
  }
  if (world.zm) {
    if (world.zm.train) {
      setupTrainLoot(world, gen);
      setupPassengers(world);
      setupMapFx(world, seed);
      setupCars(world);
    }
    setupRaid(world);
    return world;
  }
  const loot = new Rng((seed + 77) >>> 0);
  const throwRng = new Rng((seed + 8181) >>> 0);
  for (const sp of gen.npcSpawns) {
    const type = sp.type ?? 'scav';
    const def = ENEMIES[type];
    if (def.beast) {
      const e = addEntity(world, combatant(makeBeast(type, sp, loot)));
      e.carry = rollDrops(world, loot, def, null, sp);
    } else {
      const e = addEntity(world, combatant(makeHuman(world, loot, sp, type, throwRng)));
      if (def.sniper) setupSniper(world, e, sp);
      if (sp.extra) Object.assign(e, sp.extra);
    }
  }
  if (world.hs) {
    heistNpcs(world);
    setupRaid(world);
    return world;
  }
  setupContainers(world, new Rng((seed + 4242) >>> 0));
  rollAttachments(world, new Rng((seed + 6161) >>> 0));
  rollCraftLoot(world, new Rng((seed + 5151) >>> 0));
  rollExtraGear(world, new Rng((seed + 7171) >>> 0));
  rollNewFinds(world, new Rng((seed + 9191) >>> 0));
  rollMedMats(world, new Rng((seed + 3737) >>> 0));
  rollNeedles(world, new Rng((seed + 6363) >>> 0));
  rollMapFinds(world, new Rng((seed + 2929) >>> 0));
  rollGoldFinds(world, new Rng((seed + 8383) >>> 0));
  setupSewerContainers(world, new Rng((seed + 4343) >>> 0), new Rng((seed + 9191) >>> 0));
  setupRaid(world);
  return world;
}
function posRoll(x, y) {
  const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return v - Math.floor(v);
}
function capGear(table, max, fallback) {
  if (!max) return table;
  const out = {};
  for (const [id, w] of Object.entries(table)) if (id === 'none' || (GEAR[id]?.cls ?? 0) <= max) out[id] = w;
  return Object.keys(out).some((k) => k !== 'none') ? out : { ...out, [fallback]: 1 };
}
function makeHuman(world, loot, s, type, throwRng) {
  const def = ENEMIES[type];
  const item = (id, n) => makeItem(world, id, n);
  let weapon;
  let armor;
  let helmet;
  let ammoId;
  let skill;
  if (type === 'scav') {
    const r = loot.float();
    weapon = s.weapon ?? (r < 0.4 ? 'pistol_old' : r < 0.62 ? 'smg_worn' : r < 0.82 ? 'shotgun_pump' : 'shotgun_double');
    const armorRoll = s.noArmor ? 1 : loot.float();
    armor = armorRoll < 0.35 ? 'armor_cloth' : armorRoll < 0.5 ? 'armor_police' : null;
    helmet = !s.noArmor && loot.chance(0.25) ? 'helmet_hard' : null;
    const ap = loot.chance(0.2);
    ammoId = defaultAmmo(WEAPONS[weapon].caliber, ap ? 2 : 1);
    const power = (armor === 'armor_police' ? 2 : armor ? 1 : 0) + (helmet ? 0.5 : 0) + (weapon === 'pistol_old' ? 0 : 1) + (ap ? 1 : 0);
    skill = s.skill ?? (power <= 1 ? 'weak' : power <= 2.5 ? 'normal' : 'strong');
  } else {
    weapon = s.weapon ?? pickWeighted(loot, def.weapons);
    const cap = def.boss ? 0 : world.mapDef?.gearMax ?? 0;
    const mg = type === 'merc' ? world.mapDef?.mercGear : null;
    armor = pickWeighted(loot, capGear(mg?.armor ?? def.armor, cap, 'armor_police'));
    helmet = pickWeighted(loot, capGear(mg?.helmet ?? def.helmet, cap, 'helmet_police'));
    if (armor === 'none') armor = null;
    if (helmet === 'none') helmet = null;
    const tier = Number(pickWeighted(loot, def.ammoTier));
    ammoId = defaultAmmo(WEAPONS[weapon].caliber, tier) ?? defaultAmmo(WEAPONS[weapon].caliber, 1);
    skill = s.skill ?? def.skill;
  }
  const gun = item(weapon);
  gun.ammoId = ammoId;
  if (def.att) gun.att = { ...def.att };
  const nades = def.grenades ?? (type === 'scav' && posRoll(s.x, s.y) < 0.1 ? 1 : 0);
  const inv = [];
  for (let i = 0; i < nades; i++) {
    let r = throwRng.float();
    const id = Object.keys(NPC_THROW_MIX).find((k) => (r -= NPC_THROW_MIX[k]) < 0) ?? 'throw_frag';
    const have = inv.find((g) => g.id === id);
    if (have) have.n++;
    else {
      const g = item(id, 1);
      g.n = 1;
      inv.push(g);
    }
  }
  for (const [id, n] of Object.entries(def.kit ?? {})) {
    const g = item(id, n);
    g.n = n;
    inv.push(g);
  }
  return {
    kind: 'npc',
    inv,
    type,
    name: def.name,
    boss: Boolean(def.boss),
    skill,
    guard: Boolean(s.guard),
    post: s.angle,
    aimAt: null,
    targetId: null,
    x: s.x,
    y: s.y,
    angle: s.angle,
    radius: NPC.radius,
    hp: def.hp,
    maxHp: def.hp,
    weapons: [gun],
    infiniteAmmo: true,
    carry: rollDrops(world, loot, def, ammoId, s),
    armor: armor ? item(armor) : null,
    helmet: helmet ? item(helmet) : null,
    home: { x: s.x, y: s.y },
    state: 'idle',
    stateT: loot.range(1, 6),
    goal: null,
    path: null,
    repathT: 0,
    stuckT: 0,
    stuckCount: 0,
    pathFailT: 0,
    awareness: 0,
    look: s.angle,
    lookT: 0,
    lastNoise: 0,
    handledHit: -1,
    lastSeen: null,
    lastVel: null,
    lostT: 0,
    reactT: 0,
    combatStart: 0,
    burstLeft: 0,
    burstCd: 0,
    strafeDir: 1,
    strafeT: 0,
    strafeHold: false,
    shouted: false,
    jogging: false,
    moveSpeed: 0,
  };
}
function rollDrops(world, loot, def, ammoId, spawn) {
  const items = def.carry ? rollNpcCarry(world, loot, def.ammoDrop ? null : ammoId, CARRY[def.carry]) : [];
  if (def.ammoDrop) items.unshift(makeItem(world, def.ammoDrop.id, loot.int(def.ammoDrop.n[0], def.ammoDrop.n[1])));
  for (const d of [...(def.drops ?? []), ...(spawn.drops ?? [])]) if (loot.float() < d.chance) items.push(makeItem(world, d.id, d.n ? loot.int(d.n[0], d.n[1]) : 1));
  for (const id of def.sure ?? []) items.push(makeItem(world, id, 1));
  const keys = world.mapDef?.scavKeys ?? SCAV_KEYS;
  if (def === ENEMIES.scav && loot.chance(SCAV_KEY_CHANCE) && keys.length) items.push(makeItem(world, keys[loot.int(0, keys.length - 1)], 1));
  return items;
}
const SCAV_KEY_CHANCE = 0.03;
export function spawnEnemy(world, type, x, y, angle = 0) {
  if (!Object.hasOwn(ENEMIES, type) || ENEMIES[type].horde || ENEMIES[type].civ) return null;
  const def = ENEMIES[type];
  world.testRng ??= new Rng((world.seed + 2468) >>> 0);
  const rng = world.testRng;
  const sp = { x, y, angle, type };
  let e;
  if (def.beast) {
    e = addEntity(world, combatant(makeBeast(type, sp, rng)));
    e.carry = rollDrops(world, rng, def, null, sp);
  } else {
    e = addEntity(world, combatant(makeHuman(world, rng, sp, type, rng)));
    if (def.sniper) setupSniper(world, e, sp);
    if (def.special) Object.assign(e, { hsSpec: def.special, moveMul: def.moveMul ?? 1, radius: def.radius ?? e.radius, quietMul: def.silent ? 0.35 : 1 });
  }
  rollExtras(world, rng, { entities: [e] });
  return e;
}
export const SCAV_KEYS = ['key_radar', 'key_bunker', 'key_sanatorium', 'key_magazine', 'key_tunnel'];
export function addPlayer(world, opts = {}) {
  const zm = Boolean(world.zm);
  const hs = Boolean(world.hs);
  const perks = perksOf(cleanUpgrades(zm || hs ? undefined : opts.upgrades));
  const kit = zm ? zombieKit(world) : hs ? heistKit(world, opts.heist) : buildLoadout(world, sanitizeLoadout(opts.loadout ?? STARTER_LOADOUT, perks.pockets, perks.secure));
  const team = Number.isInteger(opts.team) && opts.team > 0 ? opts.team : null;
  const spawn = opts.spawn ?? (zm ? zombieSpawn(world) : hs ? heistSpawn(world) : pickSpawn(world, opts.spawnKey ?? opts.name, team));
  const color = freeColor(world.entities.filter((e) => e.kind === 'player'));
  const p = addEntity(world, combatant({
    kind: 'player',
    team,
    color,
    name: typeof opts.name === 'string' && opts.name ? opts.name.slice(0, 12) : '玩家',
    x: spawn.x,
    y: spawn.y,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    hp: PLAYER.hp + perks.health,
    maxHp: PLAYER.hp + perks.health,
    pocketBonus: perks.pockets,
    secureBonus: perks.secure,
    staminaMax: PLAYER.staminaMax + perks.stamina,
    staminaRegenMul: 1 + perks.staminaRegen,
    staminaDelayMul: 1,
    ...kit,
    canBleed: !zm || Boolean(world.zm.train),
    bleeding: false,
    fracture: null,
    blind: null,
    burn: null,
    using: null,
    regen: null,
    stims: [],
    sides: [],
    looting: null,
    extractT: 0,
    extractId: null,
    result: null,
    stamina: PLAYER.staminaMax + perks.stamina,
    staminaDelay: 0,
    exhausted: false,
    crouching: false,
    sprinting: false,
    aiming: false,
    noise: 0,
    fireBuffer: 0,
    throwCd: 0,
    boost: null,
  }));
  if (!p.weapons[0]) p.slot = p.weapons[1] ? 1 : p.melee ? 2 : 0;
  if (zm) Object.assign(p, { pts: world.zm.train ? 0 : ZM.startPoints, zkills: 0, zrepair: 0, zrepairT: 0, perks: [], zturret: 0, pinned: null });
  if (world.zm?.train) {
    p.noSecure = true;
    p.ups = cleanUps(opts.ups);
    applyTalents(p, opts.tal);
    trainRejoin(world, p, opts.trainRec ?? null);
  }
  if (hs) {
    heistPlayer(p, opts.heist);
    heistRejoin(world, p);
    if (world.hs.alarm) p.hsMasked = true;
  }
  world.players.push(p);
  world.events.push({ type: 'join', id: p.id, name: p.name });
  return p;
}
export function addMerchant(world, x, y, angle = Math.PI / 2) {
  return addEntity(world, {
    kind: 'merchant', name: '商人', x, y, angle, radius: PLAYER.radius, slot: 0, weapons: [null, null], melee: null,
    dead: false, swing: null,
  });
}
export function addTarget(world, x, y, armorId) {
  const armor = armorId ? makeItem(world, armorId) : null;
  return addEntity(world, {
    kind: 'target', name: armor ? `靶（${armor.cls} 級防彈衣）` : '靶（沒有護甲）', x, y, angle: Math.PI, radius: PLAYER.radius,
    hp: 100, maxHp: 100, armor, helmet: null, slot: 0, weapons: [null, null], melee: null, dead: false, swing: null,
    recentT: -1, recentDmg: 0, lastHitTime: -99, noHead: true,
  });
}
export function teamList(world, of = null) {
  const out = world.players.filter((o) => !of || sameTeam(world, of, o)).map((o) => ({ id: o.id, name: o.name, color: o.color ?? 0, hp: Math.max(0, Math.min(1, Math.max(0, o.hp) / Math.max(1, o.maxHp))), state: o.result?.extracted ? 3 : o.dead ? 2 : o.downed ? 1 : 0 }));
  for (const g of world.gone ?? []) if (!out.some((o) => o.id === g.id) && (!of || world.coop || (of.team !== null && g.team === of.team))) out.push({ ...g, hp: 0, state: 3 });
  return out.slice(0, 8);
}
export function removePlayer(world, id) {
  const p = world.byId.get(id);
  if (!p || p.kind !== 'player') return;
  const i = world.players.indexOf(p);
  if (i < 0) return;
  if (world.hs) heistLeave(world, p);
  if (world.zm?.train) trainLeave(world, p);
  world.players.splice(i, 1);
  if (p.result?.extracted) (world.gone ??= []).push({ id, name: p.name, color: p.color ?? 0, team: p.team ?? null });
  if (p.dead && !world.zm && !world.hs) return;
  world.entities.splice(world.entities.indexOf(p), 1);
  world.byId.delete(id);
  world.events.push({ type: 'leave', id });
}
function pickSpawn(world, key, team = null) {
  const used = spawnsUsed(world, key);
  const spot = team !== null ? squadSpawn(world, used, team) : world.coop ? coopSpawn(world, used) : farSpawn(world, used);
  if (spot.i !== undefined) used.add(spot.i);
  return spot;
}
function spawnsUsed(world, key) {
  world.spawnsUsed ??= new Map();
  const k = typeof key === 'string' ? key : '';
  if (!world.spawnsUsed.has(k)) world.spawnsUsed.set(k, new Set());
  return world.spawnsUsed.get(k);
}
function openSpawns(world, used) {
  const map = world.map;
  const all = [];
  world.mapDef.spawns.forEach((s, i) => {
    if (map.inBounds(s.x, s.y) && !map.isSolid(Math.floor(s.x), Math.floor(s.y))) all.push({ s, i });
  });
  const fresh = all.filter((c) => !used.has(c.i));
  return fresh.length ? fresh : all;
}
function farSpawn(world, used) {
  const others = world.players.filter((q) => !q.dead);
  const list = openSpawns(world, used).map((c) => ({ ...c, d: others.length ? Math.min(...others.map((q) => Math.hypot(q.x - c.s.x, q.y - c.s.y))) : Infinity }));
  if (!list.length) return { x: world.spawn.x, y: world.spawn.y };
  const far = Math.max(...list.map((c) => c.d));
  const pool = others.length ? list.filter((c) => c.d >= far * 0.7) : list;
  const pick = pool[world.rng.int(0, pool.length - 1)];
  return { x: pick.s.x + 0.5, y: pick.s.y + 0.5, i: pick.i };
}
function coopSpawn(world, used) {
  const list = openSpawns(world, used);
  if (!list.length) return { x: world.spawn.x, y: world.spawn.y };
  if (!world.teamSpawn) {
    const c = list[world.rng.int(0, list.length - 1)];
    world.teamSpawn = { x: c.s.x + 0.5, y: c.s.y + 0.5, i: c.i };
  }
  if (!used.has(world.teamSpawn.i)) return { ...nearFree(world, world.teamSpawn), i: world.teamSpawn.i };
  const mates = world.players.filter((q) => !q.dead && !q.result);
  let best = list[world.rng.int(0, list.length - 1)];
  if (mates.length) {
    const dist = (c) => Math.min(...mates.map((q) => Math.hypot(q.x - c.s.x, q.y - c.s.y)));
    best = list.reduce((a, b) => (dist(b) < dist(a) ? b : a));
  }
  return { ...nearFree(world, { x: best.s.x + 0.5, y: best.s.y + 0.5 }), i: best.i };
}
function squadSpawn(world, used, team) {
  world.teamSpawns ??= new Map();
  if (!world.teamSpawns.has(team)) world.teamSpawns.set(team, farSpawn(world, used));
  const base = world.teamSpawns.get(team);
  return { ...nearFree(world, base), i: base.i };
}
export function spawnNear(world, mate) {
  const z = zoneOf(world, mate.x, mate.y);
  const base = { x: Math.floor(mate.x) + 0.5, y: Math.floor(mate.y) + 0.5 };
  return nearFree(world, base, (x, y) => zoneOf(world, x, y) === z && lineClear(world.map, SOLID, base.x, base.y, x, y));
}
function nearFree(world, base, ok = null) {
  const map = world.map;
  for (let r = 0; r <= 3; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = base.x + dx;
        const y = base.y + dy;
        if (!map.inBounds(x, y) || map.isSolid(Math.floor(x), Math.floor(y))) continue;
        if (world.players.some((q) => !q.dead && Math.hypot(q.x - x, q.y - y) < 0.9)) continue;
        if (ok && !ok(x, y)) continue;
        return { x, y };
      }
    }
  }
  return { x: base.x, y: base.y };
}
export function stepWorld(world, input) {
  const inputs = new Map();
  if (world.player) inputs.set(world.player.id, input);
  stepWorldMulti(world, inputs);
}
export function stepWorldMulti(world, inputs) {
  if (world.player && world.player.result && world.player.result.extracted && !world.players.length) return;
  world.tick++;
  world.time += SIM_DT;
  const ev0 = world.events.length;
  tickMarks(world);
  for (const e of world.entities) {
    e.px = e.x;
    e.py = e.y;
    e.pangle = e.angle;
  }
  pruneNoises(world);
  updateBullets(world, SIM_DT);
  updateThrowables(world, SIM_DT);
  for (const p of world.players) updatePlayer(world, p, inputs.get(p.id), SIM_DT);
  updateRaid(world, SIM_DT);
  world.humans = world.entities.filter((e) => e.kind === 'npc' && !e.beast && !e.dead);
  world.ferals = world.entities.filter((e) => e.feral && !e.dead);
  for (const e of world.entities) {
    if (e.kind === 'npc' && !e.frozen) {
      if (e.horde) updateZombie(world, e, SIM_DT);
      else if (e.tpass) updatePassenger(world, e, SIM_DT);
      else if (e.tally) allyTick(world, e, SIM_DT);
      else if (e.civ) updateCivilian(world, e, SIM_DT);
      else if (e.beast) updateBeast(world, e, SIM_DT);
      else updateNpc(world, e, SIM_DT);
    }
  }
  if (world.zm?.train) tmWorld(world, SIM_DT);
  world.lasers = sniperLasers(world);
  if (world.zm) updateZombieMode(world, SIM_DT, ev0);
  if (world.hs) updateHeistMode(world, SIM_DT, ev0);
  for (const p of world.players.slice()) if (p.result && p.result.extracted) removePlayer(world, p.id);
  if (world.events.length > 2000) world.events.splice(0, world.events.length - 2000);
}
