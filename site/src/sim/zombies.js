import { depotAt, BOILER, DEPOT, boilerMax, boilerUps, layOf, trainLay, turretSpots } from '../data/train.js';
import { bedUse, isMedBed, rackUse, isAmmoRack } from './traincars.js';
import { ammoCarBlast } from './trainammo.js';
import { mileArrive, legArrive, addStack } from './trainrun.js';
import { TMAT_WEIGHT } from '../data/trainmelee.js';
import { MILES, MILE_KINDS } from '../data/train.js';
import { passArrive, passHas, passRecHas } from './trainpass.js';
import { allyHelp, allyBye } from './trainfaction.js';
import { mapFxTick } from './trainmapfx.js';
import { PASS } from '../data/trainpass.js';
import { locoOf, FOG, fogLv, fogMiles } from '../data/trainmeta.js';
import { WEAPONS, ITEMS, THROWABLES, defaultAmmo } from '../data/items.js';
import { ENEMIES } from '../data/enemies.js';
import { B, BULLETPROOF, REACH_BLOCK, OPAQUE, boardsAt, FLOOR_INFO } from './tiles.js';
import { AREAS, WINDOWS, BUY_DOORS, WALL_BUYS, BOX_SPOTS, BOX_PRICE, ASYLUM_SPAWNS, PERKS, PERK_SPOTS, PERK_MAX, STAMINA_PERK, GENERATOR, DROP_KINDS, DROP_NAMES, AMMO_SPOTS, AMMO_BOX, PAP_SPOT, PAP_PRICES, TURRET_SPOT, TURRET_PRICE, TURRET_FIX, FLAME_PRICE, FLAME_FIX, FLAME_FUEL, TRAP, TRAPS, trapZone, TURRET_MAX_LV, TURRET_UP, FLAME_UP } from '../data/asylum.js';
import { PLAYER, MAX_THROWABLES } from '../config.js';
import { windowOut, windowPair } from './mapgen_asylum.js';
import { Rng } from './rng.js';
import { makeItem } from './inventory.js';
import { combatant, addEntity } from './entity.js';
import { makeBeast, updateBeast, separate } from './beasts.js';
import { applyDamage, dealDamage, swapHolster, tmCancel } from './combat.js';
import { tmZombie } from './trainmelee.js';
import { emitNoise, canHear } from './noise.js';
import { lineClear, angleDiff } from './visibility.js';
import { walkableLine } from './pathfind.js';
import { moveCircle } from './collision.js';
import { followPath, turnToward } from './ai.js';
import { findInteractable, dropToGround } from './containers.js';
import { spawnFire, turretBlast } from './throwables.js';
import { xtrapTick, wireTick } from './traintraps.js';
import { weaponStats, PAP, papLevel, papOf } from './stats.js';
import { otRoll, startOvertime, updateOvertime, otBoss, otStaff, otLeap, otLeapStart, otLanded, otEvent, otEnd, otBossHp, otPoints, lampOff } from './overtime.js';
import { OT, OT_TRAIN } from '../data/overtime.js';
import { SPECIALS, SPECIAL_KINDS, SILENT } from '../data/specials.js';
import { CULT, CURSE } from '../data/train.js';
import { TSHOT, TLAMP, TSPIKE, THORN, TVENT, CABDOOR, AISLE, WINX, winTear, cleanWinBr, TSPEC, CAR_TYPES, LINE_Z, TGUN_KINDS, TGUNS, TKIND_NAME, shellsOn, TSHELL_KINDS, TGREN, TMORTAR, TBOLT, TMOD, TSHIELD, TLURE } from '../data/train.js';
import { cabTools, hornUse, ventUse, hornWait, ventWait, hornCalm } from './trainloco.js';
import { TM, TRAIN_KIT, TRAIN_SPAWNS, LEVER, TTURRET, ELITE, CARS, TOP, SEGS, segOf, hasLup, LOCO_UPS, ROUTE, REWARD_CAR, TDROP, TDROP_KINDS, TBOSS, TZ, trainDoors } from '../data/train.js';
import { rewardOpen } from './trainreward.js';
import { newRun, stationOf, fightOf, personOf, applyPerson, trainPhaseTick, stationWin, driveOf, keepSpot, placeAt, trainIntroTick, nextSeg } from './trainrun.js';
import { driveState, driveTick, driveZombie, trainLever, roofAdd, roofTick } from './traindrive.js';
import { lootState, lootZombie, trainDeposit, isBench, inTrain, startScavenge } from './trainloot.js';
import { cabDoorTick, cabDoorFront, atCabDoor, cabDoorShut, hurtCabDoor, cabDoorRepair, cabDoorHp } from './traincab.js';
import { trapTick, braceMul, armMul } from './traintools.js';
import { benchUse } from './traincraft.js';
import { blindZombie, unaware } from './trainblind.js';
import { placeTrainTurret, trainTurretUse, trainTurret, turretAction, trainTurretAuto, spikeTick, spikeInfo, winxTick, tspecOf, boltHome } from './trainbuild.js';
import { talentTick, talentKill } from './traintalent.js';
import { startRaid, raidTick, raidersLeft } from './trainraid.js';
import { tradeState } from './traintrade.js';
import { pickEvent, eventFightWon } from './trainevent.js';
export const ZM = {
  maxRound: 50,
  startPoints: 500,
  firstDelay: 8,
  breakTime: 12,
  maxAlive: Infinity,
  haste: 0.5,
  minGap: 0.25,
  lowAlive: 3,
  lowGap: 0.6,
  hit: 10,
  kill: 50,
  head: 50,
  melee: 80,
  board: 10,
  boardCap: 300,
  repairTime: 0.55,
  regenDelay: 4,
  regenRate: 30,
  meleeMul: 2.5,
  grenadesMax: 4,
  boxRoll: 4,
  boxTake: 10,
  boxAway: 6,
  bodies: 5,
  stuck: 25,
  drop: 0.015,
  dropW: { ammo: 2, insta: 1, double: 1, nuke: 1, carpenter: 1 },
  dropsPerRound: 4,
  dropLife: 25,
  powerTime: 30,
  nukePts: 400,
  carpenterPts: 200,
  selfRevives: 3,
  rescue: 100,
};
export const TURRET = { hp: 1200, aggro: 2.6, radius: 0.3, blast: 3, pick: 1.6, range: 14, rpm: 440, turn: 4, spread: 3, speed: 80, pen: 3, weapon: 'lmg_556', bossMul: 0.5 };
export const FLAME = { hp: 1200, range: 5.5, cone: 22, turn: 3, aim: 0.35, tick: 0.2, dmg: 0.08, minDmg: 6, burn: { t: 5, dps: 0.12, min: 3 }, slow: { t: 3, mul: 0.6, boss: 0.85 }, fuel: 40, bossMul: 0.5, immune: 1 };
const FLAME_DEF = { name: '火焰塔', rarity: 'rare' };
export const TURRET_LV = { turn: [0.5, 0.625, 0.75, 0.875, 1], rate: [0.6, 0.7, 0.8, 0.9, 1], dmg: [0.5, 0.625, 0.75, 0.875, 1] };
export function turretLevel(k) {
  return Number.isInteger(k?.level) ? Math.max(1, Math.min(TURRET_MAX_LV, k.level)) : 1;
}
export function turretLv(k) {
  const i = turretLevel(k) - 1;
  return { turn: TURRET_LV.turn[i], rate: TURRET_LV.rate[i], dmg: TURRET_LV.dmg[i] * (k?.mod === 'power' ? TMOD.power.dmg : 1) };
}
export function upgradePrice(k) {
  return (k.kind === 'flame' ? FLAME_UP : TURRET_UP)[turretLevel(k) - 1] ?? 0;
}
export function turretMaxHp(k) {
  return k.kind === 'flame' ? FLAME.hp : TURRET.hp;
}
const TNAME = { mg: '機槍塔', flame: '火焰塔' };
export function turretDamage(r) {
  return Math.max(30, roundHp(r) * 0.15);
}
export const MINI_BOSSES = ['butcher', 'plague', 'summoner'];
export const BIG_BOSSES = ['giant', 'stitch', 'burner', 'warden'];
export const FINAL_BOSS = 'mistmother';
export const BOSS = { delay: 5, miniHp: 25, mini5: 16, bigHp: 45, finalHp: 75, perMate: 0.6, kill: 500, team: 1000 };
const BIG_DROPS = ['insta', 'double', 'carpenter'];
export function bossHp(r, n = 1, kind = 'mini') {
  const mul = kind === 'final' ? BOSS.finalHp : kind === 'big' ? BOSS.bigHp : r === 5 ? BOSS.mini5 : BOSS.miniHp;
  return Math.round(roundHp(r) * mul * (1 + BOSS.perMate * (Math.max(1, n) - 1)));
}
export function bossRound(r) {
  if (r % 10 === 5) return 'mini';
  if (r > 0 && r % 10 === 0) return r >= ZM.maxRound ? 'final' : 'big';
  return null;
}
function bigOrder(seed) {
  const rng = new Rng((seed + 4747) >>> 0);
  const list = [...BIG_BOSSES];
  for (let i = list.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
export { DROP_KINDS, DROP_NAMES };
const NUKE = { id: -2, kind: 'env', name: '全場爆炸', x: 0, y: 0 };
const NUKE_DEF = { name: '全場爆炸', rarity: 'common' };
export const UNIFORM = { chance: 0.1, soldier: 0.3 };
export const HP_MUL = { zombie: 1, runner: 0.65, crawler: 0.8, bloater: 1.7, spitter: 0.8, armored: 1.4, screamer: 0.8, dog: 0.35, tank: 4, jumper: 0.75, grabber: 1.1, shade: 0.8, snagger: 1.1, fireman: 1.2, zcop: 1, zsoldier: 1.1, zalarm: 1.5, zacid: 0.8, zriot: 1.6, zwater: 0.9, zsoak: 1.5 };
const DMG = { zombie: 40, runner: 30, crawler: 25, bloater: 40, spitter: 25, armored: 40, screamer: 25, dog: 20, tank: 55, jumper: 25, grabber: 20, shade: 30, snagger: 25, fireman: 35, zcop: 40, zsoldier: 40, zalarm: 25, zacid: 25, zriot: 40, zwater: 30, zsoak: 40 };
const CLIMB = { zombie: 1.2, runner: 0.7, crawler: 1.6, bloater: 1.5, spitter: 1.2, armored: 1.4, screamer: 0.9, tank: 1.8, jumper: 0.6, grabber: 1, shade: 0.8, snagger: 1.1, fireman: 1.3, zcop: 1.2, zsoldier: 1.2, zalarm: 1, zacid: 1.2, zriot: 1.7, zwater: 1, zsoak: 1.5 };
const LEAP_DEFS = {};
const GRAB_DEFS = {};
const HOOK_DEFS = {};
const SPIT_DEFS = {};
const GAS_DEF = { name: '爬屍的毒氣', rarity: 'common' };
const SWIPE_REACH = 2.0;
const APPROACH = 0.92;
const EXPLODE_DEFS = {};
const SWIPE_DEFS = {};
export const BOX_POOL = {
  pistol_auto: 5, pistol_45: 5, pistol_revolver: 3, smg_compact: 4, smg_45: 4, smg_rapid: 5, smg_silenced: 4,
  shotgun_pump: 3, shotgun_police: 5, shotgun_auto: 5, shotgun_foreman: 2,
  rifle_ar: 5, rifle_556: 5, rifle_battle: 4, rifle_marksman: 5, rifle_dmr: 4, rifle_mil: 3, rifle_silenced: 3,
  sniper_bolt: 3, sniper_mist: 1.5, lmg_556: 4, crossbow: 3, launcher_40: 2.5,
  zw_drum: 4, zw_dual: 4, zw_belt: 2.5, zw_amr: 2.5,
  zw_raygun: 0, zw_thunder: 1, zw_tesla: 1.5, throw_decoy: 3,
};
export const RAYGUN_CHANCE = 0.02;
BOX_POOL.zw_raygun = Math.round(((Object.values(BOX_POOL).reduce((s, w) => s + w, 0) * RAYGUN_CHANCE) / (1 - RAYGUN_CHANCE)) * 1000) / 1000;
const Z_RESERVE = { zw_raygun: 160, zw_thunder: 12, zw_tesla: 15 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function roundCount(r, n = 1) {
  return Math.round((4 + 2 * r + 0.12 * r * r) * 1.5 * (1 + 0.5 * (Math.max(1, n) - 1)));
}
export function roundHp(r) {
  return r <= 9 ? 60 + 25 * (r - 1) : 260 * 1.03 ** (r - 9);
}
export function hordeHp(world, r = world?.zm?.round ?? 1) {
  return world?.zm?.train ? TZ.hp : roundHp(r);
}
export function typeHp(world, type, r = world?.zm?.round ?? 1) {
  if (world?.zm?.train && type === 'zalarm') return TZ.alarm;
  return Math.max(1, Math.round(hordeHp(world, r) * (HP_MUL[type] ?? 1)));
}
export function blastMul(r) {
  return Math.max(1, (roundHp(r) / roundHp(1)) * 0.55);
}
function blastMulOf(world, r) {
  return world.zm?.train ? Math.max(1, (TZ.hp / roundHp(1)) * 0.55) : blastMul(r);
}
export function pickType(rng, r, coop = false) {
  const mix = [
    ['bloater', r >= 5 ? Math.min(0.1, 0.04 + (r - 5) * 0.005) : 0],
    ['crawler', r >= 3 ? 0.08 : 0],
    ['runner', r >= 4 ? Math.min(0.25, (r - 3) * 0.04) : 0],
    ['spitter', r >= 8 ? 0.06 : 0],
    ['armored', r >= 9 ? Math.min(0.12, 0.03 + (r - 9) * 0.01) : 0],
    ['screamer', r >= 10 ? 0.05 : 0],
    ['jumper', r >= 7 ? Math.min(0.08, 0.03 + (r - 7) * 0.005) : 0],
    ['shade', r >= 8 ? Math.min(0.06, 0.03 + (r - 8) * 0.003) : 0],
    ['snagger', r >= 10 ? Math.min(0.05, 0.025 + (r - 10) * 0.0025) : 0],
    ['fireman', r >= 8 ? Math.min(0.06, 0.03 + (r - 8) * 0.003) : 0],
    ['grabber', coop && r >= 11 ? 0.04 : 0],
    ['tank', r >= 12 ? Math.min(0.06, 0.02 + (r - 12) * 0.004) : 0],
  ];
  const total = mix.reduce((s, [, p]) => s + p, 0);
  let x = rng.float() * Math.max(1, total / SPECIAL_MAX);
  for (const [type, p] of mix) if ((x -= p) < 0) return type;
  return 'zombie';
}
export const SPECIAL_MAX = 0.9;
export function dogCount(r, n = 1) {
  return Math.round((6 + Math.floor(r / 3)) * (1 + 0.5 * (Math.max(1, n) - 1)));
}
function walkerSpeed(rng, r) {
  const pRun = clamp((r - 7) * 0.08, 0, 0.6);
  const pJog = clamp((r - 2) * 0.15, 0, 1 - pRun);
  const x = rng.float();
  const base = x < pRun ? 3.6 : x < pRun + pJog ? 2.4 : 1.35;
  return base * rng.range(0.92, 1.08);
}
export const SPECIAL_SPEED = 1.1;
export function speedFor(type, rng, r) {
  const v = baseSpeed(type, rng, r);
  return type === 'zombie' || type === 'dog' || ENEMIES[type]?.uniform || ENEMIES[type]?.alarm ? v : v * SPECIAL_SPEED;
}
function baseSpeed(type, rng, r) {
  if (type === 'runner') return rng.range(4.3, 4.8);
  if (type === 'crawler') return Math.min(1.8, 1 + 0.03 * r) * rng.range(0.9, 1.1);
  if (type === 'screamer') return rng.range(3, 3.6);
  if (type === 'dog') return rng.range(4.8, 5.2);
  if (type === 'jumper') return rng.range(3, 3.4);
  if (type === 'grabber') return rng.range(3.1, 3.5);
  if (type === 'shade') return rng.range(3, 3.5);
  if (type === 'snagger') return rng.range(2.4, 2.8);
  const w = walkerSpeed(rng, r);
  if (type === 'tank') return Math.min(1.9, w * 0.75);
  if (type === 'bloater') return Math.min(2.4, w * 0.8);
  if (type === 'spitter') return Math.min(2.6, w * 0.9);
  if (type === 'armored') return Math.min(3, w);
  if (type === 'fireman') return Math.min(2.8, w);
  if (type === 'zriot' || type === 'zsoak') return Math.min(2.1, w * 0.8);
  if (type === 'zwater') return Math.max(w, rng.range(2.5, 2.9));
  return w;
}
function traits(e, type) {
  if (type === 'armored') e.vest = e.maxHp;
  if (ENEMIES[type]?.fireproof) e.fireImmune = true;
}
export function tearTime(r) {
  return Math.max(0.45, 1.3 - 0.03 * (r - 1));
}
export function spawnGap(r) {
  return Math.max(0.4, 2.2 - 0.08 * (r - 1));
}
function currentGap(world) {
  if (world.zm.sp === 'horde') return SPECIALS.horde.gap;
  const n = Math.max(1, world.players.filter((p) => !p.result).length);
  return spawnGap(world.zm.round) * (aliveCount(world) < ZM.lowAlive * n ? ZM.lowGap : 1);
}
function hasten(world) {
  const zm = world.zm;
  if (zm.state !== 'active' || zm.toSpawn <= 0) return;
  zm.spawnT = Math.min(zm.spawnT, Math.max(ZM.minGap, zm.spawnT - spawnGap(zm.round) * ZM.haste));
}
export function setupZombies(world, gen = null, run = null) {
  const rng = new Rng((world.seed + 3131) >>> 0);
  const train = Boolean(world.mapDef.train && gen?.zwindows);
  const src = train ? gen.zwindows.map((w) => ({ ...w, area: 0 })) : WINDOWS.flatMap((w) => windowPair(w).map((t) => ({ ...t, area: w.area })));
  const windows = src.map((w, i) => {
    const [dx, dy] = w.out ?? windowOut(w);
    return {
      i, area: w.area, x: w.x, y: w.y, dx, dy, side: w.side ?? null, steel: Boolean(w.steel), wi: w.wi ?? -1,
      ax: w.x + 0.5 + dx * APPROACH, ay: w.y + 0.5 + dy * APPROACH,
      ix: w.x + 0.5 - dx, iy: w.y + 0.5 - dy,
      sx: w.x + 0.5 + dx * 7, sy: w.y + 0.5 + dy * 7,
    };
  });
  if (train && Array.isArray(run?.boards)) {
    const tech = !run.drive && passRecHas(run, 'tech');
    windows.forEach((w, i) => {
      const n = tech ? 6 : run.boards[i];
      if (Number.isInteger(n) && n >= 0 && n <= 6) world.map.setBlock(w.x, w.y, B.BOARDS_0 + n);
    });
  }
  const first = rng.int(0, 2);
  world.zm = {
    rng,
    round: 0,
    state: 'pre',
    timer: train ? TM.first : ZM.firstDelay,
    toSpawn: 0,
    spawnT: 0,
    areas: train ? [true] : AREAS.map((a) => a.id === 0),
    doors: train ? [] : BUY_DOORS.map(() => false),
    windows,
    box: train ? null : { spot: first, uses: 0, moveAfter: rng.int(4, 9), roll: null, away: 0, next: -1 },
    over: null,
    overAt: null,
    blastMul: 1,
    power: false,
    dark: 0,
    darkPower: false,
    insta: 0,
    double: 0,
    drops: [],
    dropsRound: 0,
    spits: [],
    acids: [],
    dogs: false,
    dogRound: rng.int(5, 7),
    sp: null,
    spLast: null,
    spCount: 0,
    spForce: null,
    hordeT: 0,
    lastKill: null,
    turrets: [],
    turretSeq: 1,
    bossPending: null,
    bossId: null,
    bossParts: [],
    bossType: null,
    bossBar: null,
    bigOrder: bigOrder(world.seed),
    traps: train ? [] : TRAPS.map(() => ({ left: 0, coolLeft: 0, by: -1, tick: 0 })),
    ot: null,
    otDone: false,
    otForce: false,
    train: train ? trainState(world, gen, run) : null,
  };
  if (train) placeTrainTurret(world, world.zm.train.run.turret);
  if (train) placeTrainTurret(world, world.zm.train.run.turret2, 1);
  if (train) for (const i of [0, 1, 2]) placeTrainTurret(world, world.zm.train.run.tx?.[i], 2 + i);
  if (train && Array.isArray(run?.locoCd)) {
    world.zm.train.hornAt = world.time + Math.max(0, Math.min(THORN.cd, Number(run.locoCd[0]) || 0));
    world.zm.train.ventAt = world.time + Math.max(0, Math.min(TVENT.cd, Number(run.locoCd[1]) || 0));
  }
  if (train && world.zm.train.exit) for (const d of trainDoors(layOf(world))) world.map.setBlock(d.x, d.y, B.DOOR);
  if (!train) world.map.setBlock(BOX_SPOTS[first].x, BOX_SPOTS[first].y, B.MYSTERYBOX);
  else if (world.zm.train.phase === 'drive') {
    world.zm.state = 'active';
    world.zm.timer = 0;
    world.zm.round = driveOf(world.zm.train.run).diff;
    world.zm.blastMul = blastMulOf(world, world.zm.round);
  } else if (world.zm.train.phase !== 'fight') {
    if (world.zm.train.loot) world.zm.round = 2 + Math.floor(world.zm.train.run.col / 3) + (fogLv(world.zm.train.run) >= 7 ? FOG.diff : 0) + segOf(world.zm.train.run).diff;
    world.zm.state = 'calm';
    world.zm.timer = 0;
  }
}
const TRAIN_INSIDE = [
  { x: CARS.living.x0 + 1, y: TOP + 1, w: CARS.living.x1 - CARS.living.x0 - 1, h: 4 },
  { x: CARS.flat.x0 + 1, y: TOP + 1, w: CARS.flat.x1 - CARS.flat.x0 - 1, h: 4 },
];
function trainInside(world) {
  return [...TRAIN_INSIDE, ...layOf(world).cars.map((c) => ({ x: c.x0 + 1, y: TOP + 1, w: c.x1 - c.x0 - 1, h: 4 }))];
}
function trainState(world, gen, run) {
  const r = run ? { ...run, path: [...run.path], ...(run.drive ? { drive: { ...run.drive } } : {}) } : newRun(world.seed);
  const segEnd = (r.seg ?? 1) > 1 && r.col === 0 && (r.station ?? 0) > 0 && !r.drive;
  const station = segEnd ? { ...stationOf({ ...r, seg: r.seg - 1, col: ROUTE.cols - 1, node: 0 }), misty: false } : stationOf(r);
  if (r.drive) {
    return {
      wave: 0, waves: 0, wood: r.wood, sources: gen.zsources ?? { north: [], south: [] }, lay: gen.lay ?? trainLay(r.cars, hasLup(r, 'flatx')),
      run: r, station, fight: null, misty: false, phase: 'drive', votes: {}, timer: 0, next: r.drive.to, swap: false, gone: null, drive: driveState(r),
    };
  }
  const fight = ['rest', 'supply', 'horde', 'loot', 'trade', 'event', 'depot', 'reward'].includes(station.type) ? null : fightOf(r);
  if (fight && station.type === 'elite') fight.boss = ELITE.types[new Rng((world.seed + 913) >>> 0).int(0, ELITE.types.length - 1)];
  if (fight && r.bless) {
    fight.count = fight.count.map((c) => Math.max(1, Math.round(c * CULT.bless)));
    fight.blessed = true;
    r.bless = false;
  }
  if (fight && (r.curse ?? 0) > 0) {
    fight.count = fight.count.map((c) => Math.max(1, Math.round(c * CURSE.count)));
    fight.cursed = true;
    r.curse -= 1;
  }
  if (fight && station.type === 'fight' && Number.isInteger(r.cult) && r.cult >= 0 && (r.station ?? 0) >= r.cult) {
    fight.raidMix = 'cult';
    r.cult = -1;
  }
  if (fight && station.type === 'end') fight.boss = ELITE.endTypes[new Rng((world.seed + 917) >>> 0).int(0, ELITE.endTypes.length - 1)];
  const loot = station.type === 'loot';
  const trade = station.type === 'trade';
  return {
    wave: 0, waves: fight ? fight.waves : 0, wood: r.wood, sources: gen.zsources ?? { north: [], south: [] }, lay: gen.lay ?? trainLay(r.cars, hasLup(r, 'flatx')),
    run: r, station, fight, misty: station.misty, phase: fight ? 'fight' : loot || trade || station.type === 'reward' || (r.skipped && station.type === 'horde') ? 'route' : station.type, votes: {}, timer: 0, next: null, swap: false, gone: null,
    ...(loot ? { loot: lootState() } : {}),
    ...(trade ? { shop: tradeState(world.seed, passRecHas(r, 'smuggler'), shellsOn(r)) } : {}),
    ...(station.type === 'event' ? { event: { e: pickEvent(world.seed, r), c: null, r: -1 } } : {}),
    ...(station.type === 'reward' ? { rwd: { k: station.reward, open: false } } : {}),
    ...(station.type === 'elite' || station.type === 'end' ? { exit: true } : {}),
  };
}
export function trainCount(wave, n = 2, count = TM.count) {
  const base = count[wave - 1] ?? count[count.length - 1];
  return Math.max(1, Math.round(base * (1 + TM.per * (Math.max(2, n) - 2))));
}
function startWave(world) {
  const zm = world.zm;
  const T = zm.train;
  T.wave++;
  const F = T.fight;
  zm.round = F.diff[T.wave - 1] ?? F.diff[F.diff.length - 1];
  zm.state = 'active';
  zm.blastMul = blastMulOf(world, zm.round);
  zm.sp = null;
  zm.dogs = false;
  zm.bossPending = null;
  zm.toSpawn = trainCount(T.wave, world.players.filter((p) => !p.result).length, F.count);
  zm.spawnT = 1.5;
  for (const p of world.players) p.zrepair = 0;
  if (F.raid) {
    zm.toSpawn = 0;
    startRaid(world, F.raid.k);
    if (F.boss) trainBoss(world, F.boss);
    return;
  }
  world.events.push({ type: 'zround', round: T.wave, train: true, ...(F.ot && T.wave === T.waves ? { ot: true } : {}), ...(F.blessed && T.wave === 1 ? { bless: true } : {}), ...(F.cursed && T.wave === 1 ? { curse: true } : {}) });
  if (F.raidMix && T.wave === 1) startRaid(world, F.raidMix, true);
  if (F.boss && T.wave === T.waves && T.station.type === 'end' && fogLv(T.run) >= 10) trainBoss(world, ELITE.types[new Rng((world.seed + 919) >>> 0).int(0, ELITE.types.length - 1)]);
  if (F.boss && T.wave === T.waves) trainBoss(world, F.boss);
  if (T.wave === T.waves) allyHelp(world);
  if (F.ot && T.wave === T.waves) {
    startOvertime(world);
    trainBoss(world, 'aiwang');
  }
}
export function trainBossHp(world, mul) {
  const zm = world.zm;
  const n = world.players.filter((p) => !p.result).length;
  return Math.round(roundHp(zm.round) * mul * (1 + ELITE.perMate * (Math.max(1, n) - 1)) * (fogLv(zm.train.run) >= 3 ? FOG.bossHp : 1));
}
function trainBoss(world, type) {
  const zm = world.zm;
  const T = zm.train;
  const def = ENEMIES[type];
  const live = world.players.filter((p) => !p.dead && !p.result);
  const wins = zm.windows.filter((q) => !q.steel);
  const w = wins[zm.rng.int(0, wins.length - 1)];
  const list = T.sources[w.side] ?? [];
  const far = list.filter((c) => !live.some((p) => Math.hypot(p.x - c.x - 0.5, p.y - c.y - 0.5) < 10));
  const pool = far.length ? far : list;
  const c = pool.length ? pool[zm.rng.int(0, pool.length - 1)] : { x: w.sx - 0.5, y: w.sy - 0.5 };
  const e = spawnHordeAt(world, type, w, c.x + 0.5, c.y + 0.5);
  e.noDoors = false;
  const hp = trainBossHp(world, def.ot ? OT_TRAIN.boss : def.zboss === 'big' ? ELITE.endHpMul : ELITE.hpMul);
  Object.assign(e, { zboss: def.zboss, hp, maxHp: hp, lastHp: hp, dmg: def.attack.damage, groanT: 2 });
  if (def.ot) Object.assign(e, { ot: true, otGuard: true, groanT: 99, lastHitTime: world.time });
  if (def.fireImmune) Object.assign(e, { fireImmune: true, aflame: true });
  e.speed = e.baseSpeed = def.speed;
  e.bossGroup = e.id;
  zm.bossId = e.id;
  zm.bossParts = [];
  zm.bossType = type;
  emitNoise(world, e.x, e.y, 60, 'roar', e.id);
  world.events.push({ type: 'zboss', kind: type, x: e.x, y: e.y });
  updateBossBar(world);
}
const TRAIN_GONE_MAX = 8;
export function trainLeave(world, p) {
  const T = world.zm?.train;
  if (!T || world.zm.over || p.result) return;
  T.gone ??= new Map();
  T.gone.delete(p.name);
  if (T.gone.size >= TRAIN_GONE_MAX) T.gone.delete(T.gone.keys().next().value);
  T.gone.set(p.name, { ...personOf(p), at: keepSpot(p, world) });
  if (T.votes) delete T.votes[p.id];
}
export function trainRejoin(world, p, rec = null) {
  const T = world.zm?.train;
  if (rec) return applyPerson(world, p, rec, true);
  const g = T?.gone?.get(p.name);
  if (!g) return;
  T.gone.delete(p.name);
  applyPerson(world, p, g, g.wake === true);
  if (g.at) placeAt(world, p, g.at);
  for (const [id, r] of Object.entries(T.rewards ?? {})) {
    if (r.name !== p.name || world.players.some((q) => q.id === Number(id) && !q.result)) continue;
    T.rewards[p.id] = r;
    delete T.rewards[id];
  }
}
function trainKit(world) {
  const K = TRAIN_KIT;
  return {
    weapons: [null, makeItem(world, K.gun)],
    melee: makeItem(world, K.melee),
    armor: null,
    helmet: null,
    backpack: K.backpack ? makeItem(world, K.backpack) : null,
    inv: [...stacks(world, ammoFor(K.gun), K.ammo), ...K.items.flatMap(([id, n]) => stacks(world, id, n))],
    secure: [],
  };
}
export function zombieKit(world) {
  if (world.zm?.train) return trainKit(world);
  const gun = makeItem(world, 'pistol_old');
  return {
    weapons: [null, gun],
    melee: makeItem(world, 'melee_knife'),
    armor: null,
    helmet: null,
    backpack: null,
    inv: [...stacks(world, ammoFor('pistol_old'), reserveFor('pistol_old')), ...stacks(world, 'throw_frag', 2)],
    secure: [],
  };
}
function stacks(world, id, n) {
  const out = [];
  const max = ITEMS[id].stack ?? 1;
  while (n > 0) {
    const k = Math.min(max, n);
    const it = makeItem(world, id, k);
    it.n = k;
    out.push(it);
    n -= k;
  }
  return out;
}
export function zombieSpawn(world) {
  const list = world.zm?.train ? TRAIN_SPAWNS : ASYLUM_SPAWNS;
  for (const s of list) {
    const x = s.x + 0.5;
    const y = s.y + 0.5;
    if (!world.players.some((q) => !q.dead && Math.hypot(q.x - x, q.y - y) < 0.9)) return { x, y };
  }
  return { x: list[0].x + 0.5, y: list[0].y + 0.5 };
}
export function ammoFor(id) {
  return defaultAmmo(WEAPONS[id].caliber, 1);
}
export function reserveFor(id, pap = 0) {
  const base = baseReserve(id);
  const k = papOf(pap);
  return k ? Math.ceil(base * k.mag) : base;
}
function baseReserve(id) {
  const d = WEAPONS[id];
  if (Object.hasOwn(Z_RESERVE, id)) return Z_RESERVE[id];
  if (d.launcher) return 8;
  if (d.type === 'bow') return 20;
  if (Object.hasOwn(BOX_POOL, id) && !WALL_GUNS.has(id)) return Math.min(400, Math.max(d.type === 'shotgun' || d.type === 'sniper' ? 50 : 30, d.mag * 8));
  return Math.min(300, Math.max(30, d.mag * 7));
}
function fullMag(inst) {
  return weaponStats(inst).mag;
}
const WALL_GUNS = new Set(WALL_BUYS.map((g) => g.weapon));
export function ammoBoxPrice(id, pap = 0) {
  const wb = WALL_BUYS.find((g) => g.weapon === id);
  const base = wb ? Math.ceil(wb.price / 2) : id === 'pistol_old' ? AMMO_BOX.starter : AMMO_BOX.price;
  return base * (papOf(pap)?.ammoBox ?? 1);
}
function ammoCount(p, ammoId) {
  return p.inv.reduce((s, it) => s + (it.id === ammoId ? it.n : 0), 0);
}
export function ammoFull(p, id) {
  const w = p.weapons.find((it) => it && it.id === id);
  return Boolean(w) && w.mag >= fullMag(w) && ammoCount(p, ammoFor(id)) >= reserveFor(id, w.pap);
}
export function giveWeapon(world, p, id) {
  if (ITEMS[id]?.cat === 'throw') return giveDecoys(world, p, id);
  let slot = p.weapons.findIndex((w) => w && w.id === id);
  if (slot === 2) {
    swapHolster(p);
    slot = p.slot;
    p.weapons[slot].mag = fullMag(p.weapons[slot]);
  } else if (slot < 0) {
    const hand = p.slot === 1 ? 1 : 0;
    if (!p.weapons[0]) slot = 0;
    else if (!p.weapons[1]) slot = 1;
    else if ((p.perks ?? []).includes('mule') && !p.weapons[2]) {
      p.weapons[2] = p.weapons[hand];
      slot = hand;
    } else slot = hand;
    p.weapons[slot] = makeItem(world, id);
  } else {
    p.weapons[slot].mag = fullMag(p.weapons[slot]);
  }
  if (p.reloadSlot === slot) p.reloadT = 0;
  p.slot = slot;
  p.swing = null;
  tmCancel(p);
  p.fireCd = Math.max(p.fireCd, 0.35);
  fillAmmo(world, p, id);
  world.events.push({ type: 'zgun', id: p.id, weapon: id });
}
const DECOYS = 3;
function giveDecoys(world, p, id) {
  p.hasDecoy = true;
  const have = p.inv.reduce((s, it) => s + (it.id === id ? it.n : 0), 0);
  if (have < DECOYS) p.inv.push(...stacks(world, id, DECOYS - have));
  world.events.push({ type: 'zgun', id: p.id, weapon: id });
}
function fillAmmo(world, p, id) {
  const ammoId = ammoFor(id);
  const inst = p.weapons.find((w) => w && w.id === id);
  const want = reserveFor(id, inst?.pap) - ammoCount(p, ammoId);
  if (want > 0) {
    const max = ITEMS[ammoId].stack ?? 1;
    let left = want;
    for (const it of p.inv) {
      if (it.id !== ammoId || it.n >= max) continue;
      const k = Math.min(max - it.n, left);
      it.n += k;
      left -= k;
    }
    p.inv.push(...stacks(world, ammoId, left));
  }
}
export function addPoints(world, p, n, earn = true) {
  if (!p || p.kind !== 'player' || !n) return;
  if (n > 0 && earn && world.zm.double > 0) n *= 2;
  p.pts = Math.min(9999999, (p.pts ?? 0) + n);
  if (n > 0) p.zearned = (p.zearned ?? 0) + n;
  world.events.push({ type: 'zpts', id: p.id, n });
}
function notice(world, p, text) {
  world.events.push({ type: 'notice', id: p.id, text });
}
export function zombieUse(world, p, t) {
  const zm = world.zm;
  if (!zm || zm.over || p.dead || p.downed) return;
  if (zm.only?.off(t)) return notice(world, p, '這個還沒開放');
  if (t.kind === 'tlever') return void trainLever(world, p);
  if (t.kind === 'tbench') return void benchUse(world, p);
  if (t.kind === 'tturret') return void trainTurretUse(world, p, t.slot ?? 0);
  if (t.kind === 'tbed') return void bedUse(world, p);
  if (t.kind === 'tammoRack') return void rackUse(world, p);
  if (t.kind === 'trwd') return void rewardOpen(world, p);
  if (t.kind === 'twinup' || t.kind === 'tboilup') return void depotUse(world, p, t);
  if (t.kind === 'thorn') return void hornUse(world, p);
  if (t.kind === 'tvent') return void ventUse(world, p);
  if (t.kind === 'zbuy') {
    const wb = WALL_BUYS[t.i];
    if (!wb) return;
    const held = p.weapons.find((w) => w && w.id === wb.weapon);
    const has = Boolean(held);
    const price = wallPrice(wb, held);
    if (has && ammoFull(p, wb.weapon)) return notice(world, p, '子彈已經是滿的');
    if (p.pts < price) return notice(world, p, `分數不夠（要 ${price}）`);
    addPoints(world, p, -price);
    giveWeapon(world, p, wb.weapon);
    world.events.push({ type: 'zbuy', id: p.id, x: wb.x + 0.5, y: wb.y + 0.5 });
  } else if (t.kind === 'zdoor') {
    const i = BUY_DOORS.findIndex((d) => d.id === t.door);
    if (i < 0 || zm.doors[i]) return;
    const d = BUY_DOORS[i];
    if (p.pts < d.price) return notice(world, p, `分數不夠（要 ${d.price}）`);
    addPoints(world, p, -d.price);
    openBuyDoor(world, i, p);
  } else if (t.kind === 'zbox') {
    useBox(world, p);
  } else if (t.kind === 'zammo') {
    const cw = p.slot === 0 || p.slot === 1 ? p.weapons[p.slot] : null;
    if (!cw) return notice(world, p, '手上要拿著槍');
    if ((p.zammoRound ?? -1) === zm.round) return notice(world, p, '彈藥箱這一回合用過了（下一回合再來）');
    if (ammoFull(p, cw.id)) return notice(world, p, '子彈已經是滿的');
    const price = ammoBoxPrice(cw.id, cw.pap);
    if (p.pts < price) return notice(world, p, `分數不夠（要 ${price}）`);
    addPoints(world, p, -price);
    p.zammoRound = zm.round;
    cw.mag = fullMag(cw);
    fillAmmo(world, p, cw.id);
    world.events.push({ type: 'zammo', id: p.id, weapon: cw.id });
  } else if (t.kind === 'zpap') {
    const cw = p.slot === 0 || p.slot === 1 ? p.weapons[p.slot] : null;
    if (!zm.power) return notice(world, p, zm.dark > 0 ? '停電中：強化台不能用' : '沒有電：先去停屍間開發電機');
    if (!cw) return notice(world, p, '手上要拿著槍');
    const lv = papLevel(cw);
    if (lv >= PAP.length) return notice(world, p, '這把已經強化到最高了');
    const price = PAP_PRICES[lv];
    if (p.pts < price) return notice(world, p, `分數不夠（要 ${price}）`);
    addPoints(world, p, -price);
    cw.pap = lv + 1;
    cw.mag = fullMag(cw);
    if (p.reloadSlot === p.slot) p.reloadT = 0;
    fillAmmo(world, p, cw.id);
    world.events.push({ type: 'zpap', id: p.id, weapon: cw.id, level: lv + 1 });
  } else if (t.kind === 'zturret') {
    const kind = t.tkind === 'flame' ? 'flame' : 'mg';
    const price = kind === 'flame' ? FLAME_PRICE : TURRET_PRICE;
    if ((p.zturret ?? 0) > 0) return notice(world, p, `身上已經有一座${TNAME[carried(p)]}了（按 B 放下）`);
    if (zm.turrets.some((k) => k.owner === p.id && (k.kind ?? 'mg') === kind)) return notice(world, p, `你已經有一座${TNAME[kind]}了（站在旁邊按 B 收回；壞了按 E 修理）`);
    if (p.pts < price) return notice(world, p, `分數不夠（要 ${price}）`);
    addPoints(world, p, -price);
    p.zturret = kind === 'flame' ? 2 : 1;
    p.zturretHp = kind === 'flame' ? FLAME.hp : TURRET.hp;
    p.zturretFuel = FLAME.fuel;
    p.zturretLv = 1;
    world.events.push({ type: 'zbuy', id: p.id, x: t.x + 0.5, y: t.y + 0.5 });
    notice(world, p, `買了一座${TNAME[kind]}：按 B 放在面前`);
  } else if (t.kind === 'zfix') {
    fixTurret(world, p, t.id);
  } else if (t.kind === 'zfuel') {
    refuel(world, p, t.id);
  } else if (t.kind === 'zup') {
    upgradeTurret(world, p, t.id);
  } else if (t.kind === 'ztrap') {
    useTrap(world, p, t.i);
  } else if (t.kind === 'zperk') {
    buyPerk(world, p, t.perk);
  } else if (t.kind === 'zlamp') {
    lampOff(world, p);
  } else if (t.kind === 'zpower') {
    if (zm.power) return;
    if (zm.dark > 0) return notice(world, p, `停電中：發電機修不好（還要撐 ${zm.dark} 回合）`);
    zm.power = true;
    emitNoise(world, GENERATOR.x + 0.5, GENERATOR.y + 0.5, 40, 'generator', p.id);
    world.events.push({ type: 'zpower', by: p.id });
  }
}
const TRAP_DEFS = { shock: { name: '電網', rarity: 'common' }, fire: { name: '火牆', rarity: 'common', kind: 'molotov' } };
function useTrap(world, p, i) {
  const zm = world.zm;
  const def = TRAPS[i];
  const t = zm.traps[i];
  if (!def || !t) return;
  if (!zm.doors[BUY_DOORS.findIndex((d) => d.id === def.door)]) return notice(world, p, '門還沒打開');
  if (!zm.power) return notice(world, p, zm.dark > 0 ? '停電中：陷阱不能用' : '沒有電：先去停屍間開發電機');
  if (t.left > 0) return;
  if (t.coolLeft > 0) return notice(world, p, `陷阱冷卻中（${Math.ceil(t.coolLeft)} 秒後可以再開）`);
  if (p.pts < TRAP.price) return notice(world, p, `分數不夠（要 ${TRAP.price}）`);
  addPoints(world, p, -TRAP.price);
  Object.assign(t, { left: TRAP.dur, coolLeft: TRAP.dur + TRAP.cool, by: p.id, tick: 0 });
  world.events.push({ type: 'ztrap', i, on: true, x: def.x + 0.5, y: def.y + 0.5 });
}
function updateTraps(world, dt) {
  const zm = world.zm;
  zm.traps.forEach((t, i) => {
    t.coolLeft = Math.max(0, t.coolLeft - dt);
    if (t.left <= 0) return;
    t.left -= dt;
    const def = TRAPS[i];
    const z = trapZone(def);
    const inZone = (e) => e.x >= z.x0 && e.x < z.x1 + 1 && e.y >= z.y0 && e.y < z.y1 + 1;
    const src = { id: -3, kind: 'env', name: TRAP_DEFS[def.kind].name, x: (z.x0 + z.x1 + 1) / 2, y: (z.y0 + z.y1 + 1) / 2 };
    const info = { fire: def.kind === 'fire', bleed: 0 };
    t.tick += dt;
    if (t.tick >= TRAP.tick) {
      t.tick -= TRAP.tick;
      const hp = hordeHp(world);
      for (const e of world.entities.slice()) {
        if (e.dead || e.despawn || !inZone(e)) continue;
        if (e.horde && !e.zboss && !e.ot) dealDamage(world, e, hp * TRAP.dps * TRAP.tick, src, TRAP_DEFS[def.kind], info);
        else if (e.horde) dealDamage(world, e, e.maxHp * TRAP.bossPct * TRAP.tick, src, TRAP_DEFS[def.kind], info);
        else if (standing(e)) dealDamage(world, e, TRAP.hurt * TRAP.tick, src, TRAP_DEFS[def.kind], info);
      }
    }
    if (t.left <= 0) {
      t.left = 0;
      world.events.push({ type: 'ztrap', i, on: false, x: def.x + 0.5, y: def.y + 0.5 });
    }
  });
}
export function perkPrice(world, id) {
  const k = PERKS[id];
  return id === 'revive' && world.coop ? k.coopPrice : k.price;
}
function buyPerk(world, p, id) {
  const zm = world.zm;
  const k = PERKS[id];
  if (!k) return;
  if ((id !== 'revive' || zm.dark > 0) && !zm.power) return notice(world, p, zm.dark > 0 ? '停電中：能力飲料機不能用' : '沒有電：先去停屍間開發電機');
  p.perks ??= [];
  if (p.perks.includes(id)) return notice(world, p, `已經喝過${k.name}了`);
  if (p.perks.length >= PERK_MAX) return notice(world, p, `能力飲料最多同時 ${PERK_MAX} 種`);
  if (id === 'revive' && !world.coop && (p.zrevives ?? 0) >= ZM.selfRevives) return notice(world, p, `自救一場最多買 ${ZM.selfRevives} 次`);
  const price = perkPrice(world, id);
  if (p.pts < price) return notice(world, p, `分數不夠（要 ${price}）`);
  addPoints(world, p, -price);
  p.perks.push(id);
  if (id === 'revive' && !world.coop) p.zrevives = (p.zrevives ?? 0) + 1;
  const before = p.maxHp;
  applyPerks(p);
  if (p.maxHp > before) p.hp += p.maxHp - before;
  world.events.push({ type: 'zperk', id: p.id, perk: id });
}
export function applyPerks(p) {
  const has = (k) => (p.perks ?? []).includes(k);
  p.maxHp = has('jug') ? 250 : PLAYER.hp;
  if (p.hp > p.maxHp) p.hp = p.maxHp;
  p.reloadMul = has('speed') ? 0.5 : 1;
  p.fireMul = has('tap') ? 0.75 : 1;
  const S = has('stamina') ? STAMINA_PERK : null;
  p.sprintMul = S ? S.sprint : 1;
  p.staminaMax = PLAYER.staminaMax * (S ? S.max : 1);
  p.staminaRegenMul = S ? S.regen : 1;
  p.staminaDelayMul = S ? S.delay : 1;
  if (p.stamina > p.staminaMax) p.stamina = p.staminaMax;
}
function clearPerks(p) {
  if (!p.perks?.length) return;
  p.perks = [];
  applyPerks(p);
  p.weapons.length = 2;
}
export function openBuyDoor(world, i, by) {
  const zm = world.zm;
  const d = BUY_DOORS[i];
  zm.doors[i] = true;
  for (const c of d.cells) world.map.setBlock(c.x, c.y, B.NONE);
  const fresh = d.areas.filter((a) => !zm.areas[a]);
  for (const a of d.areas) zm.areas[a] = true;
  const c = d.cells[0];
  emitNoise(world, c.x + 0.5, c.y + 0.5, 20, 'door', by ? by.id : -1);
  world.events.push({ type: 'zdoor', door: d.id, x: c.x + 0.5, y: c.y + 0.5, area: fresh.length ? AREAS[fresh[0]].name : '', by: by ? by.id : -1 });
}
function useBox(world, p) {
  const zm = world.zm;
  const box = zm.box;
  if (box.away > 0) return;
  const r = box.roll;
  if (r) {
    if (r.owner !== p.id) return notice(world, p, '別人在抽');
    if (r.t < rollTime(r) || r.teddy || !r.weapon) return;
    giveWeapon(world, p, r.weapon);
    box.roll = null;
    return;
  }
  if (p.pts < BOX_PRICE) return notice(world, p, `分數不夠（要 ${BOX_PRICE}）`);
  addPoints(world, p, -BOX_PRICE);
  box.uses++;
  const teddy = box.uses > box.moveAfter;
  box.roll = { t: 0, owner: p.id, teddy, weapon: teddy ? null : rollBoxWeapon(zm.rng, p, zm.only?.skip), dur: ZM.boxRoll * (zm.ot ? OT.boxMul : 1) };
  const s = BOX_SPOTS[box.spot];
  world.events.push({ type: 'zbox', x: s.x + 0.5, y: s.y + 0.5, open: true });
}
export function rollTime(r) {
  return r && r.dur > 0 ? r.dur : ZM.boxRoll;
}
function wallPrice(wb, held) {
  if (!held) return wb.price;
  return Math.ceil(wb.price / 2) * (papOf(held)?.wall ?? 1);
}
export function rollBoxWeapon(rng, p, skip = null) {
  const pool = Object.entries(BOX_POOL).filter(([id]) => !skip?.includes(id) && !p.weapons.some((w) => w && w.id === id) && !(id === 'throw_decoy' && p.inv.some((it) => it.id === id)));
  let x = rng.float() * pool.reduce((s, [, w]) => s + w, 0);
  for (const [id, w] of pool) if ((x -= w) < 0) return id;
  return pool[pool.length - 1][0];
}
function updateBox(world, dt) {
  const zm = world.zm;
  const box = zm.box;
  if (!box) return;
  if (box.away > 0) {
    box.away -= dt;
    if (box.away <= 0) {
      box.away = 0;
      box.spot = box.next;
      box.uses = 0;
      box.moveAfter = zm.rng.int(4, 9);
      const s = BOX_SPOTS[box.spot];
      world.map.setBlock(s.x, s.y, B.MYSTERYBOX);
      world.events.push({ type: 'zbox', x: s.x + 0.5, y: s.y + 0.5, arrive: true });
    }
    return;
  }
  const r = box.roll;
  if (!r) return;
  r.t += dt;
  if (r.teddy && r.t >= rollTime(r)) {
    const owner = world.byId.get(r.owner);
    if (owner && owner.kind === 'player') {
      addPoints(world, owner, BOX_PRICE, false);
      notice(world, owner, '抽到熊：分數退給你，箱子搬到別的地方了');
    }
    const s = BOX_SPOTS[box.spot];
    world.map.setBlock(s.x, s.y, B.NONE);
    world.events.push({ type: 'zbox', x: s.x + 0.5, y: s.y + 0.5, leave: true });
    const others = BOX_SPOTS.map((_, i) => i).filter((i) => i !== box.spot);
    box.next = others[zm.rng.int(0, others.length - 1)];
    box.away = ZM.boxAway;
    box.roll = null;
  } else if (r.t >= rollTime(r) + ZM.boxTake) {
    box.roll = null;
  }
}
export function zombieRepair(world, p, held, dt) {
  if (!held || !world.zm || world.zm.over) {
    p.zrepairT = 0;
    return;
  }
  const t = findInteractable(world, p);
  if (t && t.kind === 'tboiler') return boilerRepair(world, p, dt);
  if (t && t.kind === 'tcabdoor') return cabDoorRepair(world, p, dt);
  if (!t || t.kind !== 'zwindow' || t.boards >= 6) {
    p.zrepairT = 0;
    return;
  }
  const at = t.y * world.map.w + t.x;
  if (p.zrepairAt !== at) {
    p.zrepairAt = at;
    p.zrepairT = 0;
  }
  const T = world.zm.train;
  if (T && T.wood <= 0) {
    p.zrepairT = 0;
    if (world.time - (p.zwoodWarn ?? -9) > 2) {
      p.zwoodWarn = world.time;
      notice(world, p, '木板用完了：修不了窗戶');
    }
    return;
  }
  p.zrepairT = (p.zrepairT ?? 0) + dt;
  if (p.zrepairT < ZM.repairTime) return;
  p.zrepairT = 0;
  const n = t.boards + 1;
  if (T) {
    T.wood--;
    world.map.setBlock(t.x, t.y, B.BOARDS_0 + n);
    emitNoise(world, t.x + 0.5, t.y + 0.5, 10, 'impact', p.id);
    world.events.push({ type: 'zboard', x: t.x + 0.5, y: t.y + 0.5, n, fix: true });
    return;
  }
  world.map.setBlock(t.x, t.y, B.BOARDS_0 + n);
  emitNoise(world, t.x + 0.5, t.y + 0.5, 10, 'impact', p.id);
  world.events.push({ type: 'zboard', x: t.x + 0.5, y: t.y + 0.5, n, fix: true });
  const add = Math.min(ZM.board, ZM.boardCap - (p.zrepair ?? 0));
  if (add > 0) {
    p.zrepair = (p.zrepair ?? 0) + add;
    addPoints(world, p, add);
  }
}
export function updateZombieMode(world, dt, ev0) {
  scoreEvents(world, ev0);
  const mid = world.events.length;
  cleanup(world);
  tick(world, dt);
  scoreEvents(world, mid);
}
function tick(world, dt) {
  const zm = world.zm;
  if (zm.over) return;
  if (zm.train && !zm.train.passIn) passArrive(world);
  if (zm.train && !zm.train.mileIn) mileArrive(world);
  if (zm.train && !zm.train.legIn) legArrive(world);
  if (zm.train) talentTick(world, dt);
  updateBox(world, dt);
  zm.insta = Math.max(0, zm.insta - dt);
  zm.double = Math.max(0, zm.double - dt);
  updateDrops(world, dt);
  updateSpits(world, dt);
  updateAcids(world, dt);
  updateTurrets(world, dt);
  updateTraps(world, dt);
  for (const p of world.players) {
    if ((p.downed || p.dead) && p.perks?.length) clearPerks(p);
    if (p.pinned && !grabbing(world, p)) p.pinned = null;
    if (p.hooked && !hooking(world, p)) p.hooked = null;
    regen(world, p, dt);
  }
  if (!world.players.length) {
    if (zm.round > 0) gameOver(world, false);
    return;
  }
  if (zm.train) zm.train.run.dispatch = passHas(world, 'dispatcher');
  if (zm.train) trainDeposit(world);
  if (zm.train) cabDoorTick(world);
  if (zm.train) trapTick(world);
  if (zm.train) xtrapTick(world, dt);
  if (world.players.every((p) => p.dead || p.result)) {
    if (zm.train && zm.train.phase !== 'fight' && zm.train.phase !== 'drive' && !zm.train.loot) return trainPhaseTick(world, dt);
    return gameOver(world, false);
  }
  if (zm.train?.lootMap && zm.train.phase !== 'drive') mapFxTick(world, dt);
  if (zm.train?.roof?.length && zm.train.phase !== 'drive') roofTick(world, dt);
  if (zm.train?.phase === 'drive') return driveTick(world, dt);
  if (zm.train && zm.train.phase !== 'fight') return trainPhaseTick(world, dt);
  if (zm.state === 'pre' || zm.state === 'break') {
    if (zm.train?.intro) {
      trainIntroTick(world);
      if (zm.train.intro) return;
    }
    zm.timer -= dt;
    if (zm.timer <= 0) {
      if (zm.train) startWave(world);
      else startRound(world, zm.round + 1);
    }
    return;
  }
  updateOvertime(world, dt);
  hordeTick(world, dt);
  if (zm.train) raidTick(world, dt);
  if (zm.bossPending) {
    const bp = zm.bossPending;
    bp.t -= dt;
    if (bp.t <= 0) {
      if (spawnBoss(world, bp.type, (bp.tries ?? 0) >= 3 ? 0 : 10)) zm.bossPending = null;
      else Object.assign(bp, { t: 1, tries: (bp.tries ?? 0) + 1 });
    }
  }
  updateBossBar(world);
  if (zm.toSpawn > 0) {
    zm.spawnT -= dt;
    if (zm.spawnT <= 0) {
      zm.spawnT = currentGap(world);
      const full = zm.ot ? normalAlive(world) >= OT.zombieCap : aliveCount(world) >= ZM.maxAlive;
      if (!full && spawnOne(world)) zm.toSpawn--;
    }
  } else if (aliveCount(world) === 0 && !(zm.train && raidersLeft(world) > 0) && !zm.bossPending && !(zm.ot?.end && zm.ot.endT > 0)) endRound(world);
}
function normalAlive(world) {
  let n = 0;
  for (const e of world.entities) if (e.horde && !e.ot && !e.dead && !e.despawn) n++;
  return n;
}
export function aliveCount(world) {
  let n = world.zm?.train?.drive ? 0 : world.zm?.train?.roof?.length ?? 0;
  for (const e of world.entities) if (e.horde && !e.dead && !e.despawn) n++;
  return n;
}
function startRound(world, r) {
  const zm = world.zm;
  zm.round = r;
  zm.state = 'active';
  zm.blastMul = blastMul(r);
  const forced = !zm.otForce && SPECIALS[zm.spForce] && bossRound(r) !== 'final' ? zm.spForce : null;
  zm.spForce = null;
  const only = zm.only;
  const boss = forced || only?.boss === false ? null : bossRound(r);
  const ot = forced || only?.ot === false ? false : otRoll(world, r, boss);
  if ((boss || ot) && zm.dogRound === r) zm.dogRound = r + 1;
  const sp = ot ? null : forced ?? (r === zm.dogRound ? pickSpecial(world, r) : null);
  zm.sp = sp;
  zm.dogs = sp === 'dogs';
  if (sp) {
    zm.spLast = sp;
    zm.spCount++;
  }
  zm.bossPending = ot ? { type: 'aiwang', t: OT.bossDelay } : boss ? { type: pickBoss(zm, boss, r), t: BOSS.delay } : null;
  const n = world.players.filter((p) => !p.result).length;
  zm.toSpawn = specialCount(sp, r, n);
  if (ot) startOvertime(world);
  startSpecial(world, sp);
  zm.spawnT = 1.5;
  zm.dropsRound = 0;
  for (const p of world.players) {
    if (p.result) continue;
    if (p.dead) respawn(world, p);
    p.zrepair = 0;
    if (r > 1) giveGrenade(world, p);
  }
  world.events.push({ type: 'zround', round: r, dogs: zm.dogs, ot, sp });
}
function pickSpecial(world, r) {
  const zm = world.zm;
  if (zm.spCount === 0) return 'dogs';
  const pool = SPECIAL_KINDS.filter((k) => (!zm.only?.specials || zm.only.specials.includes(k)) && r >= SPECIALS[k].from && k !== zm.spLast && (!SPECIALS[k].power || zm.power));
  return pool.length ? pool[zm.rng.int(0, pool.length - 1)] : 'dogs';
}
function specialCount(sp, r, n) {
  if (sp === 'dogs') return dogCount(r, n);
  if (sp === 'horde') return 1e6;
  const S = SPECIALS[sp];
  if (S?.inside) return Math.max(1, Math.round(dogCount(r, n) * (S.count ?? 1)));
  return Math.max(1, Math.round(roundCount(r, n) * (S?.count ?? 1)));
}
function startSpecial(world, sp) {
  const zm = world.zm;
  zm.hordeT = sp === 'horde' ? SPECIALS.horde.dur : 0;
  if (sp === 'blackout') {
    if (!(zm.dark > 0)) zm.darkPower = zm.power;
    zm.dark = SPECIALS.blackout.rounds;
    zm.power = false;
    world.events.push({ type: 'zpowerOff' });
    zm.traps.forEach((t, i) => {
      if (t.left <= 0) return;
      t.left = 0;
      world.events.push({ type: 'ztrap', i, on: false, x: TRAPS[i].x + 0.5, y: TRAPS[i].y + 0.5 });
    });
  }
}
function hordeTick(world, dt) {
  const zm = world.zm;
  if (zm.sp !== 'horde' || zm.hordeT <= 0) return;
  zm.hordeT = Math.max(0, zm.hordeT - dt);
  if (zm.hordeT > 0) return;
  zm.toSpawn = 0;
  for (const e of world.entities) {
    if (!e.horde || e.dead || e.despawn || e.zboss || e.ot) continue;
    e.despawn = true;
    world.events.push({ type: 'zretreat', x: e.x, y: e.y });
  }
}
function endRound(world) {
  const zm = world.zm;
  if (zm.train) {
    const T = zm.train;
    if (T.wave >= T.waves) {
      allyBye(world);
      if (T.station.type === 'end') {
        world.events.push({ type: 'tmile', k: MILE_KINDS.indexOf('boss'), n: fogMiles(T.run, MILES.boss) });
        if ((T.run.seg ?? 1) >= SEGS) {
          world.events.push({ type: 'tmile', k: MILE_KINDS.indexOf('clear'), n: fogMiles(T.run, MILES.clear) });
          return gameOver(world, true);
        }
      }
      if (T.eventFight) eventFightWon(world);
      else stationWin(world);
      zm.ot = null;
      if (T.station.type === 'end') nextSeg(world);
      T.phase = 'route';
      T.votes = {};
      zm.state = 'calm';
      world.events.push({ type: 'zroundEnd', round: T.wave, train: true, last: true });
      if (!T.eventFight && T.lootMap?.station) startScavenge(world);
      return;
    }
    zm.state = 'break';
    zm.timer = TM.break;
    world.events.push({ type: 'zroundEnd', round: zm.train.wave, train: true });
    return;
  }
  if (zm.round >= ZM.maxRound) return gameOver(world, true);
  const sp = zm.sp;
  if (zm.sp) {
    const at = zm.lastKill ?? zombieSpawn(world);
    addDrop(world, 'ammo', at.x, at.y);
    zm.dogs = false;
    zm.sp = null;
    zm.hordeT = 0;
    if (zm.round >= zm.dogRound) zm.dogRound = zm.round + zm.rng.int(4, 6);
  }
  zm.ot = null;
  if (zm.dark > 0 && --zm.dark === 0) {
    zm.power = zm.darkPower;
    world.events.push({ type: 'zpower', by: -1, back: true, on: zm.power });
  }
  zm.state = 'break';
  zm.timer = ZM.breakTime;
  world.events.push({ type: 'zroundEnd', round: zm.round, sp });
}
function gameOver(world, won) {
  const zm = world.zm;
  zm.over = { won, round: zm.round };
  zm.overAt = world.time;
  zm.state = 'over';
  zm.ot = null;
  zm.sp = null;
  zm.dark = 0;
  for (const k of zm.turrets) k.firing = false;
  zm.dogs = false;
  const T = zm.train;
  for (const p of world.players) {
    if (p.result) continue;
    p.result = T
      ? {
        killer: '', weapon: '', rarity: 'common', zombies: true, train: true,
        title: won ? `通關！開到了${T.station.name}（三段都開完了）` : T.boom ? `鍋爐爆了！火車停在${T.drive ? `開往${T.drive.toName}的路上` : T.station.name}（第 ${T.run.station + 1} 站）` : T.drive ? `全隊倒在開往${T.drive.toName}的路上（第 ${T.run.station + 1} 站之後）` : T.loot ? `全隊倒在${T.station.name}（第 ${T.run.station + 1} 站，搜刮的時候）` : `全隊倒在${T.station.name}（第 ${T.run.station + 1} 站、第 ${T.wave} 波）`,
        reason: won ? `一路開了 ${T.run.station + 1} 站，你殺了 ${p.zkills ?? 0} 隻殭屍。` : `一路開了 ${T.run.station + 1} 站，你殺了 ${p.zkills ?? 0} 隻殭屍。`,
      }
      : {
        killer: '', weapon: '', rarity: 'common', zombies: true,
        title: won ? `撐過了第 ${ZM.maxRound} 回合！` : `撐到第 ${zm.round} 回合`,
        reason: `殺了 ${p.zkills ?? 0} 隻殭屍，一共拿到 ${p.zearned ?? 0} 分。`,
      };
  }
  world.events.push({ type: 'zover', won: won ? 1 : 0, round: T ? T.wave : zm.round, ...(T ? { train: true } : {}) });
}
function giveGrenade(world, p) {
  const have = p.inv.reduce((s, it) => s + (it.id === 'throw_frag' ? it.n : 0), 0);
  if (have >= ZM.grenadesMax) return;
  const max = ITEMS.throw_frag.stack ?? 1;
  const st = p.inv.find((it) => it.id === 'throw_frag' && it.n < max);
  if (st) st.n++;
  else p.inv.push(...stacks(world, 'throw_frag', 1));
}
function respawn(world, p) {
  const mate = world.players.find((q) => q !== p && !q.dead && !q.result && !q.downed);
  let spot = null;
  if (mate) {
    for (let r = 1; r <= 3 && !spot; r++) {
      for (let k = 0; k < 8 && !spot; k++) {
        const a = (k / 8) * Math.PI * 2;
        const x = mate.x + Math.cos(a) * r;
        const y = mate.y + Math.sin(a) * r;
        if (!world.map.isSolid(Math.floor(x), Math.floor(y)) && lineClear(world.map, REACH_BLOCK, mate.x, mate.y, x, y)) spot = { x, y };
      }
    }
  }
  spot ??= zombieSpawn(world);
  clearPerks(p);
  Object.assign(p, zombieKit(world), {
    dead: false, hp: p.maxHp, downed: null, pinned: null, hooked: null, lastStand: null, x: spot.x, y: spot.y, px: spot.x, py: spot.y, slot: 1, reloadT: 0, fireCd: 0.5, swing: null,
    gibbed: false, recentDmg: 0, using: null, regen: null, burn: null, blind: null, looting: null, reviving: null, bleeding: false, fracture: null,
    stamina: p.staminaMax, exhausted: false, crouching: false, sprinting: false,
  });
  world.events.push({ type: 'zrespawn', id: p.id, x: spot.x, y: spot.y });
}
function regen(world, p, dt) {
  if (world.zm.train) return;
  if (p.dead || p.downed || p.result || p.hp >= p.maxHp) return;
  if (world.zm.ot) return;
  if (world.time - p.lastHitTime < ZM.regenDelay) return;
  p.hp = Math.min(p.maxHp, p.hp + ZM.regenRate * dt);
}
function scoreEvents(world, ev0) {
  const evs = world.events;
  const hitOnce = new Set();
  const lastHit = new Map();
  for (let i = Math.max(0, ev0); i < evs.length; i++) {
    const ev = evs[i];
    if (world.zm.ot) otEvent(world, ev);
    if (ev.type === 'hit') {
      const t = world.byId.get(ev.id);
      const by = world.byId.get(ev.by);
      if (!t || !t.horde || !by || by.kind !== 'player') continue;
      lastHit.set(ev.id, ev);
      if (ev.tur && ev.fire) continue;
      if (world.zm.train && t.zboss) bossAggro(world, t, by);
      if (world.zm.train) continue;
      const k = `${ev.id}:${ev.by}`;
      if (!hitOnce.has(k)) {
        hitOnce.add(k);
        addPoints(world, by, otPoints(t, ZM.hit));
      }
    } else if (ev.type === 'death') {
      const t = world.byId.get(ev.id);
      if (!t || !t.horde) continue;
      const at = dropSpot(world, t);
      world.zm.lastKill = at;
      if (world.zm.sp === 'crawler' && t.type === 'crawler') addGas(world, t);
      if (t.zboss) bossDeath(world, t, world.byId.get(ev.by));
      else hasten(world);
      if (ENEMIES[t.type].explode && !t.exploded && ev.by !== NUKE.id) {
        t.exploded = true;
        explode(world, t, ev.by);
      }
      const by = world.byId.get(ev.by);
      const mine = by?.kind === 'player';
      const helper = Boolean(world.zm.train && (by?.tpass || by?.tally));
      if (!mine && !(world.zm.train && ev.tur) && !helper) continue;
      if (mine) by.zkills = (by.zkills ?? 0) + 1;
      if (world.zm.train) {
        if (mine) talentKill(by);
        uniformDrop(world, t, at);
        if (!t.summoned) trainDrop(world, t, at);
        continue;
      }
      maybeDrop(world, at.x, at.y);
      const h = lastHit.get(ev.id);
      addPoints(world, by, otPoints(t, ZM.kill + (h && h.melee ? ZM.melee : h && h.headshot ? ZM.head : 0)));
      const held = t.grab ? world.byId.get(t.grab.id) : null;
      if (held && held !== by && held.kind === 'player') {
        addPoints(world, by, ZM.rescue);
        notice(world, by, `救了 ${held.name}（+${ZM.rescue}）`);
      }
    }
  }
}
function addGas(world, t) {
  const zm = world.zm;
  const G = SPECIALS.crawler.gas;
  const gases = zm.acids.filter((a) => a.gas);
  if (gases.length >= 20) zm.acids.splice(zm.acids.indexOf(gases[0]), 1);
  zm.acids.push({ x: t.x, y: t.y, t: 0, dur: G.dur, r: G.r, dps: G.dps, owner: t.id, type: 'crawler', gas: true });
}
function explode(world, z, killerId) {
  const ex = ENEMIES[z.type].explode;
  const def = (EXPLODE_DEFS[z.type] ??= { name: ex.name, rarity: 'common', kind: 'explode' });
  emitNoise(world, z.x, z.y, 40, 'explosion', z.id);
  world.events.push({ type: 'explode', x: z.x, y: z.y, radius: ex.radius });
  const killer = world.byId.get(killerId);
  const credit = killer && killer.kind === 'player' ? { id: killer.id, kind: 'player', name: killer.name, x: z.x, y: z.y } : { id: z.id, kind: 'npc', name: z.name, type: z.type, x: z.x, y: z.y };
  const blame = { id: z.id, kind: 'npc', name: z.name, type: z.type, x: z.x, y: z.y };
  const zdmg = hordeHp(world) * 0.6;
  for (const e of world.entities.slice()) {
    if (e === z || e.dead || e.despawn || (e.kind !== 'player' && !e.horde)) continue;
    const d = Math.hypot(e.x - z.x, e.y - z.y);
    if (d > ex.radius || !lineClear(world.map, BULLETPROOF, z.x, z.y, e.x, e.y)) continue;
    const k = d < 1 ? 1 : 1 - ((d - 1) / (ex.radius - 1)) * 0.6;
    if (e.kind === 'player') applyDamage(world, e, ex.damage * k, 3, false, 1, blame, def, 1, 0, false, true);
    else applyDamage(world, e, zdmg * k, 3, false, 1, credit, def, 1, 0, false, true);
  }
  for (const t of world.zm.turrets.slice()) {
    const d = Math.hypot(t.x - z.x, t.y - z.y);
    if (d > ex.radius || !lineClear(world.map, BULLETPROOF, z.x, z.y, t.x, t.y)) continue;
    hurtTurret(world, t, ex.damage * TURRET.blast * (d < 1 ? 1 : 1 - ((d - 1) / (ex.radius - 1)) * 0.6));
  }
  if (world.zm.train) ammoCarBlast(world, z.x, z.y);
}
function cleanup(world) {
  const gone = (e) => (e.horde && (e.despawn || (e.dead && world.time - e.deathTime > ZM.bodies))) || (e.traid && e.despawn);
  if (!world.entities.some(gone)) return;
  world.entities = world.entities.filter((e) => {
    if (!gone(e)) return true;
    world.byId.delete(e.id);
    return false;
  });
}
function spawnOne(world) {
  const zm = world.zm;
  if (zm.dogs) return spawnDog(world);
  const S = SPECIALS[zm.sp];
  if (S?.inside) return spawnInside(world, S.type);
  const open = zm.windows.filter((w) => zm.areas[w.area]);
  if (!open.length) return false;
  const live = world.players.filter((p) => !p.dead && !p.result);
  const weight = open.map((w) => {
    const d = live.length ? Math.min(...live.map((p) => Math.hypot(p.x - w.x, p.y - w.y))) : 20;
    return 1 / (1 + (d / 10) ** 2);
  });
  let x = zm.rng.float() * weight.reduce((s, v) => s + v, 0);
  let w = open[open.length - 1];
  for (let i = 0; i < open.length; i++) if ((x -= weight[i]) < 0) {
    w = open[i];
    break;
  }
  let type = S?.type ?? pickType(zm.rng, zm.round, world.players.filter((p) => !p.result).length >= 2);
  if (zm.only?.types && !zm.only.types.includes(type)) type = 'zombie';
  const side = zm.rng.range(-1.2, 1.2);
  let sx = w.sx + (w.dy ? side : 0);
  let sy = w.sy + (w.dx ? side : 0);
  const list = zm.train ? zm.train.sources[w.side] ?? [] : null;
  if (list?.length) {
    const live2 = world.players.filter((p) => !p.dead && !p.result);
    const near = list.filter((c) => Math.hypot(c.x - w.x, c.y - w.y) < 50);
    const far = (near.length ? near : list).filter((c) => !live2.some((p) => Math.hypot(p.x - c.x - 0.5, p.y - c.y - 0.5) < 8));
    const pool = far.length ? far : near.length ? near : list;
    const c = pool[zm.rng.int(0, pool.length - 1)];
    sx = c.x + 0.5;
    sy = c.y + 0.5;
  }
  fromSea(world, spawnHordeAt(world, type, w, sx, sy, S));
  return true;
}
export function fromSea(world, e) {
  const zm = world.zm;
  const T = zm.train;
  if (!T || T.drive || !e || !ENEMIES[e.type]?.roof) return;
  const shore = (T.shore ??= shoreOf(world.map));
  if (!shore.length) return;
  const live = world.players.filter((p) => !p.dead && !p.result);
  const far = shore.filter((c) => !live.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < 8));
  const pool = far.length ? far : shore;
  const c = pool[zm.rng.int(0, pool.length - 1)];
  let w = null;
  for (const q of zm.windows) if (!q.steel && (!w || Math.hypot(q.ax - c.x, q.ay - c.y) < Math.hypot(w.ax - c.x, w.ay - c.y))) w = q;
  if (!w) return;
  Object.assign(e, { x: c.x, y: c.y, win: w.i, angle: Math.atan2(w.ay - c.y, w.ax - c.x), prog: { x: c.x, y: c.y, t: world.time } });
  world.events.push({ type: 'tsplash', x: c.x, y: c.y + 0.6 });
}
export function shoreOf(map) {
  const out = [];
  for (let y = TOP + 7; y < map.h - 1; y++) {
    for (let x = 1; x < map.w - 1; x++) if (map.getBlock(x, y) === B.NONE && map.getBlock(x, y + 1) === B.DEEP) out.push({ x: x + 0.5, y: y + 0.5 });
  }
  return out;
}
function uniformDrop(world, t, at) {
  const d = ENEMIES[t.type]?.ammoDrop;
  if (!d || world.zm.rng.float() >= d.chance) return;
  const it = makeItem(world, d.id, 1);
  it.n = world.zm.rng.int(d.n[0], d.n[1]);
  dropToGround(world, at.x, at.y, it);
}
function trainDrop(world, t, at) {
  const zm = world.zm;
  const out = (t.blind || t.hunt) && !world.map.isSolid(Math.floor(t.x), Math.floor(t.y));
  const x0 = out ? t.x : at.x;
  const y0 = out ? t.y : at.y;
  let k = 0;
  const shells = shellsOn(zm.train?.run);
  for (const [kind, chance, n] of TDROP.table) {
    if (kind === 'shell' && !shells) continue;
    if (zm.rng.float() >= chance) continue;
    const a = k * 2.2 + zm.rng.range(0, 0.6);
    const r = k ? 0.35 : 0;
    const x = world.map.isSolid(Math.floor(x0 + Math.cos(a) * r), Math.floor(y0 + Math.sin(a) * r)) ? x0 : x0 + Math.cos(a) * r;
    const y = x === x0 ? y0 : y0 + Math.sin(a) * r;
    k++;
    const d = { kind: `t${kind}`, x, y, t: TDROP.life, n: zm.rng.int(n[0], n[1]) };
    if (kind === 'mat') d.mat = weightedKey(zm.rng, TMAT_WEIGHT);
    zm.drops.push(d);
    const capped = (q) => TDROP_KINDS.includes(q.kind) && q.kind !== 'tbolt';
    while (zm.drops.filter(capped).length > TDROP.max) zm.drops.splice(zm.drops.findIndex(capped), 1);
    world.events.push({ type: 'zdrop', kind: d.kind, x, y, quiet: true });
  }
}
function weightedKey(rng, pool) {
  let x = rng.float() * pool.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of pool) if ((x -= w) < 0) return k;
  return pool[pool.length - 1][0];
}
function pickTrainDrop(world, d, by) {
  const T = world.zm.train;
  const n = Math.max(1, d.n ?? 1);
  if (d.kind === 'tparts') T.run.parts = (T.run.parts ?? 0) + n;
  else if (d.kind === 'ttammo') T.run.tammo = (T.run.tammo ?? 0) + n;
  else if (d.kind === 'tshell') T.run.shells = (T.run.shells ?? 0) + n;
  else if (d.kind === 'tbolt') {
    const k = boltHome(world);
    if (k) k.ammo = Math.min(TBOLT.cap, (k.ammo ?? 0) + n);
  }
  else if (d.kind === 'twood') {
    T.wood += n;
    T.run.wood = T.wood;
  } else if (d.kind === 'tmat') {
    T.run.mats ??= {};
    const k = d.mat ?? TMAT_WEIGHT[0][0];
    T.run.mats[k] = (T.run.mats[k] ?? 0) + n;
  } else if (d.kind === 'tcloth') addStack(world, by, 'loot_cloth', n);
  else if (d.kind === 'tband') addStack(world, by, 'med_bandage', n);
  world.events.push({ type: 'tloot', id: by.id, k: TDROP_KINDS.indexOf(d.kind), n, x: d.x, y: d.y, ...(d.mat ? { m: d.mat } : {}) });
}
function bossAggro(world, t, by) {
  const cur = world.byId.get(t.aggroId);
  const ok = cur && standing(cur);
  if (ok && cur.id === by.id) {
    t.aggroHit = world.time;
    return;
  }
  if (ok && world.time - (t.aggroAt ?? -99) < TBOSS.hold) return;
  t.aggroId = by.id;
  t.aggroAt = world.time;
  t.aggroHit = world.time;
}
function bossTarget(world, e) {
  const q = world.byId.get(e.aggroId);
  if (q && standing(q) && world.time - (e.aggroHit ?? -99) < TBOSS.forget) return q;
  return null;
}
function bossOut(world, e) {
  if (e.zstate !== 'out' && e.zstate !== 'tear') return;
  const tgt = bossTarget(world, e);
  const near = world.players.some((q) => standing(q) && !inTrain(q, world) && Math.hypot(q.x - e.x, q.y - e.y) < TBOSS.see);
  if (!near && !(tgt && !inTrain(tgt, world))) return;
  Object.assign(e, { zstate: 'in', hunt: true, bite: null, tearT: 0, state: 'idle', goal: null, path: null, prog: { x: e.x, y: e.y, t: world.time } });
}
export function spawnHordeAt(world, type, w, sx, sy, S = null) {
  const zm = world.zm;
  const LZ = zm.train ? LINE_Z[zm.train.run?.seg ?? 1] : null;
  if (LZ && type === 'zombie' && !S && zm.rng.float() < LZ.chance) type = LZ.types[zm.rng.int(0, LZ.types.length - 1)];
  if (zm.train && type === 'zombie' && !S && zm.rng.float() < UNIFORM.chance) type = zm.rng.float() < UNIFORM.soldier ? 'zsoldier' : 'zcop';
  const e = addEntity(world, combatant(makeBeast(type, { x: sx, y: sy, angle: Math.atan2(-w.dy, -w.dx) }, zm.rng)));
  const hp = Math.max(1, Math.round(typeHp(world, type) * (S?.hp ?? 1)));
  Object.assign(e, {
    horde: true, hp, maxHp: hp, lastHp: hp, dmg: DMG[type],
    zstate: 'out', win: w.i, tearT: 0, climbT: 0, groanT: zm.rng.range(1, 6), prog: { x: sx, y: sy, t: world.time },
  });
  traits(e, type);
  e.speed = e.baseSpeed = Math.min(S?.maxSpeed ?? Infinity, speedFor(type, zm.rng, zm.round) * (S?.speed ?? 1));
  if (zm.train) e.noDoors = true;
  return e;
}
function spawnInside(world, type) {
  const zm = world.zm;
  const spot = openSpot(world, 9);
  if (!spot) return false;
  const e = addEntity(world, combatant(makeBeast(type, { x: spot.x, y: spot.y, angle: zm.rng.range(0, Math.PI * 2) }, zm.rng)));
  const hp = typeHp(world, type);
  Object.assign(e, { horde: true, hp, maxHp: hp, lastHp: hp, dmg: DMG[type], zstate: 'in', win: -1, groanT: zm.rng.range(1, 6), prog: { x: spot.x, y: spot.y, t: world.time } });
  traits(e, type);
  e.speed = e.baseSpeed = speedFor(type, zm.rng, zm.round);
  world.events.push({ type: 'zjump', x: spot.x, y: spot.y });
  return true;
}
export function openSpot(world, far) {
  const zm = world.zm;
  const live = world.players.filter((p) => !p.dead && !p.result);
  const areas = zm.train ? trainInside(world) : AREAS.filter((a) => zm.areas[a.id]);
  for (let k = 0; k < 40; k++) {
    const a = areas[zm.rng.int(0, areas.length - 1)];
    const x = zm.rng.int(a.x, a.x + a.w - 1);
    const y = zm.rng.int(a.y, a.y + a.h - 1);
    if (world.map.isSolid(x, y)) continue;
    const min = k < 30 ? far : Math.min(far, 4);
    if (live.some((p) => Math.hypot(p.x - x - 0.5, p.y - y - 0.5) < min)) continue;
    return { x: x + 0.5, y: y + 0.5 };
  }
  return null;
}
function spawnDog(world) {
  const zm = world.zm;
  const spot = openSpot(world, 9);
  if (!spot) return false;
  const e = addEntity(world, combatant(makeBeast('dog', { x: spot.x, y: spot.y, angle: 0 }, zm.rng)));
  const hp = typeHp(world, 'dog');
  Object.assign(e, { horde: true, hp, maxHp: hp, lastHp: hp, dmg: DMG.dog, zstate: 'in', win: -1, groanT: 99, prog: { x: spot.x, y: spot.y, t: world.time } });
  e.speed = e.baseSpeed = speedFor('dog', zm.rng, zm.round);
  world.events.push({ type: 'zdog', x: spot.x, y: spot.y });
  return true;
}
function spawnBoss(world, type, far = 10) {
  const zm = world.zm;
  const spot = openSpot(world, far);
  if (!spot) return false;
  const def = ENEMIES[type];
  const n = world.players.filter((p) => !p.result).length;
  const e = addEntity(world, combatant(makeBeast(type, { x: spot.x, y: spot.y, angle: 0 }, zm.rng)));
  const hp = def.ot ? otBossHp(zm.round, n) : bossHp(zm.round, n, def.zboss);
  Object.assign(e, { horde: true, zboss: def.zboss, hp, maxHp: hp, lastHp: hp, dmg: def.attack.damage, zstate: 'in', win: -1, groanT: 2, prog: { x: spot.x, y: spot.y, t: world.time } });
  if (def.ot) Object.assign(e, { ot: true, otGuard: true, groanT: 99, lastHitTime: world.time });
  if (def.fireImmune) Object.assign(e, { fireImmune: true, aflame: true });
  e.bossGroup = e.id;
  e.speed = e.baseSpeed = def.speed;
  zm.bossId = e.id;
  zm.bossParts = [];
  zm.bossType = type;
  emitNoise(world, spot.x, spot.y, 60, 'roar', e.id);
  world.events.push({ type: 'zboss', kind: type, x: spot.x, y: spot.y });
  updateBossBar(world);
  return true;
}
function pickBoss(zm, kind, r) {
  if (kind === 'mini') return MINI_BOSSES[zm.rng.int(0, MINI_BOSSES.length - 1)];
  if (kind === 'final') return FINAL_BOSS;
  return zm.bigOrder[(Math.floor(r / 10) - 1) % zm.bigOrder.length];
}
function bossAlive(world) {
  const zm = world.zm;
  return [zm.bossId, ...zm.bossParts].map((id) => (id !== null ? world.byId.get(id) : null)).filter((b) => b && !b.dead && !b.despawn);
}
function updateBossBar(world) {
  const zm = world.zm;
  const alive = bossAlive(world);
  if (!alive.length) {
    zm.bossId = null;
    zm.bossParts = [];
    zm.bossBar = null;
    return;
  }
  const hp = alive.reduce((s, b) => s + Math.max(0, b.hp), 0);
  const max = alive.reduce((s, b) => s + b.maxHp, 0);
  zm.bossBar = { type: zm.bossType ?? alive[0].type, hp, max, x: alive[0].x, y: alive[0].y, hidden: alive.every((b) => b.vanish > 0) };
}
export function bossDeath(world, t, by) {
  const zm = world.zm;
  const def = ENEMIES[t.type];
  if (def.split) return splitBoss(world, t, def);
  if (t.zboss === 'part') {
    zm.partsLeft = Math.max(0, (zm.partsLeft ?? 0) - 1);
    if (zm.partsLeft > 0) return;
  }
  bossDown(world, t.zboss === 'part' ? zm.bossType ?? t.type : t.type, t, by);
}
function bossDown(world, type, t, by) {
  const zm = world.zm;
  if (t.bossGroup !== undefined && zm.bossDone === t.bossGroup) return;
  zm.bossDone = t.bossGroup;
  if (ENEMIES[type].ot) return otEnd(world, 'pay');
  if (zm.train) return void world.events.push({ type: 'zbossDown', kind: type, by: by ? by.id : -1 });
  if (by && by.kind === 'player') addPoints(world, by, BOSS.kill);
  addDrop(world, 'ammo', t.x, t.y);
  if (ENEMIES[type].zboss !== 'mini') {
    for (const p of world.players) if (!p.result) addPoints(world, p, BOSS.team, false);
    addDrop(world, BIG_DROPS[zm.rng.int(0, BIG_DROPS.length - 1)], t.x, t.y);
  }
  world.events.push({ type: 'zbossDown', kind: type, by: by ? by.id : -1 });
}
function splitBoss(world, t, def) {
  const zm = world.zm;
  const S = def.split;
  const pdef = ENEMIES[S.into];
  zm.bossParts = [];
  const outside = Boolean(zm.train) && !inTrain(t, world);
  const win = outside ? (zm.windows[t.win] && !zm.windows[t.win].steel ? t.win : nearestWindow(zm, t.x, t.y)) : -1;
  for (let k = 0; k < S.n; k++) {
    const a = (k / S.n) * Math.PI * 2;
    let x = t.x + Math.cos(a) * 0.8;
    let y = t.y + Math.sin(a) * 0.8;
    if (world.map.isSolid(Math.floor(x), Math.floor(y))) {
      x = t.x;
      y = t.y;
    }
    const e = addEntity(world, combatant(makeBeast(S.into, { x, y, angle: a }, zm.rng)));
    const hp = Math.max(1, Math.round(t.maxHp * S.hp));
    Object.assign(e, { horde: true, zboss: 'part', bossGroup: t.bossGroup, hp, maxHp: hp, lastHp: hp, dmg: pdef.attack.damage, zstate: outside && win >= 0 ? 'out' : 'in', win: outside ? win : -1, groanT: 2, prog: { x, y, t: world.time } });
    if (zm.train) e.noDoors = false;
    e.speed = e.baseSpeed = pdef.speed;
    zm.bossParts.push(e.id);
  }
  zm.partsLeft = zm.bossParts.length;
  emitNoise(world, t.x, t.y, 40, 'roar', t.id);
  world.events.push({ type: 'zsplit', id: t.id, x: t.x, y: t.y });
}
function nearestWindow(zm, x, y) {
  let best = -1;
  let bd = Infinity;
  zm.windows.forEach((w, i) => {
    if (w.steel) return;
    const d = Math.hypot(w.ax - x, w.ay - y);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}
const SLAM_DEFS = {};
function slam(world, e, def, t, dt) {
  const S = def.slam;
  if (e.slamW) {
    e.slamW.t += dt;
    e.moveSpeed = 0;
    if (e.slamW.t < S.windup) return true;
    e.slamW = null;
    e.slamReady = world.time + S.cooldown;
    for (const q of world.players) {
      if (!standing(q)) continue;
      const d = Math.hypot(q.x - e.x, q.y - e.y);
      if (d > S.radius || !lineClear(world.map, BULLETPROOF, e.x, e.y, q.x, q.y)) continue;
      const k = 1 - 0.5 * Math.min(1, d / S.radius);
      dealDamage(world, q, S.damage * k, e, (SLAM_DEFS[e.type] ??= { name: S.name, rarity: 'legendary' }), { melee: true, bleed: 0 });
      if (q.dead || q.downed) continue;
      const ux = d > 0.01 ? (q.x - e.x) / d : Math.cos(e.angle);
      const uy = d > 0.01 ? (q.y - e.y) / d : Math.sin(e.angle);
      moveCircle(world.map, q, ux * S.push * k, uy * S.push * k, q.radius);
      if (S.slow) q.zslow = Math.max(q.zslow ?? 0, world.time + S.slow);
    }
    emitNoise(world, e.x, e.y, 40, S.scream ? 'shriek' : 'explosion', e.id);
    world.events.push({ type: 'zslam', id: e.id, kind: e.type, x: e.x, y: e.y, r: S.radius });
    return true;
  }
  if (!t || e.bite || e.charge || world.time < (e.slamReady ?? 0) || Math.hypot(t.x - e.x, t.y - e.y) > S.range) return false;
  e.slamW = { t: 0 };
  e.path = null;
  e.goal = null;
  e.moveSpeed = 0;
  world.events.push({ type: 'zslamW', id: e.id, kind: e.type, x: e.x, y: e.y });
  return true;
}
function vanishTick(world, e, def, dt) {
  const V = def.vanish;
  const zm = world.zm;
  if (e.vanish > 0) {
    e.vanish -= dt;
    e.speed *= V.speed;
    if (e.vanish <= 0) {
      e.vanish = 0;
      world.events.push({ type: 'zvanish', id: e.id, x: e.x, y: e.y, on: false });
    }
    return;
  }
  e.vanishT = (e.vanishT ?? zm.rng.range(V.every[0], V.every[1])) - dt;
  if (e.vanishT > 0) return;
  e.vanishT = zm.rng.range(V.every[0], V.every[1]);
  e.vanish = V.dur;
  e.speed *= V.speed;
  world.events.push({ type: 'zvanish', id: e.id, x: e.x, y: e.y, on: true });
}
function trailTick(world, e, def, dt) {
  const T = def.trail;
  e.trailT = (e.trailT ?? T.every) - dt;
  if (e.trailT > 0 || (e.moveSpeed ?? 0) < 0.3) return;
  e.trailT = T.every;
  spawnFire(world, e.x, e.y, { radius: T.radius, dur: T.dur, owner: e.id, ownerName: e.name });
}
function summon(world, e, def, dt) {
  const S = def.summon;
  const zm = world.zm;
  e.summonT = (e.summonT ?? 3) - dt;
  if (e.summonT > 0) return;
  e.summonT = zm.rng.range(S.every[0], S.every[1]);
  const room = Math.max(0, ZM.maxAlive - aliveCount(world));
  const cap = zm.train ? Math.max(0, ELITE.summonCap - world.entities.filter((m) => m.summoned && !m.dead && !m.despawn).length) : Infinity;
  let made = 0;
  for (let k = 0; k < 16 && made < Math.min(S.n, room, cap); k++) {
    const a = zm.rng.range(0, Math.PI * 2);
    const r = zm.rng.range(1.4, 2.6);
    const x = e.x + Math.cos(a) * r;
    const y = e.y + Math.sin(a) * r;
    if (world.map.isSolid(Math.floor(x), Math.floor(y)) || !walkableLine(world.map, e.x, e.y, x, y, 0.3)) continue;
    const type = S.type ?? pickType(zm.rng, zm.round, world.players.filter((p) => !p.result).length >= 2);
    const m = addEntity(world, combatant(makeBeast(type, { x, y, angle: a }, zm.rng)));
    const hp = typeHp(world, type);
    Object.assign(m, { horde: true, hp, maxHp: hp, lastHp: hp, dmg: DMG[type], zstate: 'in', win: -1, groanT: zm.rng.range(1, 6), prog: { x, y, t: world.time }, summoned: true });
    traits(m, type);
    m.speed = m.baseSpeed = speedFor(type, zm.rng, zm.round);
    made++;
  }
  if (!made) return;
  emitNoise(world, e.x, e.y, 30, 'shriek', e.id);
  world.events.push({ type: 'zsummon', id: e.id, x: e.x, y: e.y });
}
function keepAway(world, e, def, t, dt) {
  if (!t || e.bite) return false;
  const d = Math.hypot(t.x - e.x, t.y - e.y);
  const [lo, hi] = def.summon.keep;
  if (d <= e.radius + t.radius + def.attack.reach) return false;
  const bx = e.x;
  const by = e.y;
  if (d < lo) {
    const a = Math.atan2(e.y - t.y, e.x - t.x);
    walkTo(world, e, e.x + Math.cos(a) * 3, e.y + Math.sin(a) * 3, dt);
  } else if (d <= hi && lineClear(world.map, OPAQUE, e.x, e.y, t.x, t.y)) {
    turnToward(e, Math.atan2(t.y - e.y, t.x - e.x), e.turnRate * dt);
  } else return false;
  separate(world, e);
  e.moveSpeed = Math.hypot(e.x - bx, e.y - by) / dt;
  return true;
}
function busy(e) {
  return Boolean(e.bite || e.tbite || e.leapS || e.grabW || e.spitW || e.hook || e.charge || e.slamW);
}
function silentTarget(world, e, near) {
  if (near && Math.hypot(near.x - e.x, near.y - e.y) <= SILENT.touch) return near;
  const h = e.heard;
  if (!h) return null;
  const who = world.byId.get(h.id);
  if (world.time - h.t <= SILENT.chase && standing(who) && Math.hypot(who.x - e.x, who.y - e.y) <= SILENT.near) return who;
  return null;
}
function listen(world, e) {
  for (const n of world.noises) {
    if (n.id <= (e.heardId ?? 0)) continue;
    e.heardId = n.id;
    if (n.turret) {
      if (canHear(world, n, e.x, e.y, SILENT.hear)) e.heard = { x: n.x, y: n.y, id: -1, t: world.time };
      continue;
    }
    const src = world.byId.get(n.sourceId);
    if (!src || src.kind !== 'player' || n.crouch || !standing(src)) continue;
    if (canHear(world, n, e.x, e.y, SILENT.hear)) e.heard = { x: n.x, y: n.y, id: src.id, t: world.time };
  }
}
function silentWander(world, e, dt) {
  const zm = world.zm;
  const bx = e.x;
  const by = e.y;
  e.rageId = null;
  e.bite = null;
  e.awareness = 0;
  const h = e.heard && world.time - e.heard.t <= SILENT.memory ? e.heard : null;
  if (!h) e.heard = null;
  if (h && Math.hypot(h.x - e.x, h.y - e.y) > 1) {
    e.state = 'investigate';
    walkTo(world, e, h.x, h.y, dt);
  } else {
    if (h) e.heard = null;
    e.state = 'idle';
    e.wanderT = (e.wanderT ?? 0) - dt;
    if (e.wanderT <= 0 || !e.wanderTo) {
      e.wanderT = zm.rng.range(SILENT.wander[0], SILENT.wander[1]);
      const a = zm.rng.range(0, Math.PI * 2);
      const r = zm.rng.range(1.5, 4);
      const x = e.x + Math.cos(a) * r;
      const y = e.y + Math.sin(a) * r;
      e.wanderTo = !world.map.isSolid(Math.floor(x), Math.floor(y)) && walkableLine(world.map, e.x, e.y, x, y, e.radius) ? { x, y } : { x: e.x, y: e.y };
    }
    const speed = e.speed;
    e.speed = speed * SILENT.slow;
    if (Math.hypot(e.wanderTo.x - e.x, e.wanderTo.y - e.y) > 0.3) walkTo(world, e, e.wanderTo.x, e.wanderTo.y, dt);
    e.speed = speed;
  }
  separate(world, e);
  groan(world, e, dt);
  e.moveSpeed = Math.hypot(e.x - bx, e.y - by) / dt;
  e.prog = { x: e.x, y: e.y, t: world.time };
}
export function updateZombie(world, e, dt) {
  const zm = world.zm;
  if (e.dead || e.despawn || !zm) return;
  if (zm.train && tmZombie(world, e, dt)) return;
  if (zm.train?.phase === 'drive' && driveZombie(world, e, dt)) return;
  if (zm.train?.loot || zm.train?.exit) lootZombie(world, e);
  if (zm.train?.exit && e.zboss) bossOut(world, e);
  const def = ENEMIES[e.type];
  if (e.zstunUntil > world.time) {
    if (e.grab) releaseGrab(world, e, def);
    if (e.hook) releaseHook(world, e, def);
    e.bite = null;
    e.bbite = null;
    e.moveSpeed = 0;
    return;
  }
  if (def.cloak) e.cloaked = cloaked(world, e, def);
  e.speed = (e.baseSpeed ?? e.speed) * (e.rushUntil > world.time ? RUSH : 1) * (e.zslowUntil > world.time ? e.zslowMul ?? FLAME.slow.mul : 1) * (e.lampUntil > world.time ? (e.zboss || e.ot ? TLAMP.boss : TLAMP.slow) : 1);
  if (e.blind && blindZombie(world, e, dt)) return;
  if (e.zstate === 'in') {
    const dec = e.zboss ? null : decoyNear(world, e);
    if (dec) {
      if (e.grab) releaseGrab(world, e, def);
      if (e.hook) releaseHook(world, e, def);
      e.grabW = null;
      e.leapS = null;
      e.rageId = null;
      e.bite = null;
      e.tbite = null;
      const bx = e.x;
      const by = e.y;
      if (Math.hypot(dec.x - e.x, dec.y - e.y) > 1.1) walkTo(world, e, dec.x, dec.y, dt);
      separate(world, e);
      groan(world, e, dt);
      e.moveSpeed = Math.hypot(e.x - bx, e.y - by) / dt;
      return;
    }
    if (e.grab) return holdGrab(world, e, def, dt);
    let t = (zm.train && e.zboss && bossTarget(world, e)) || nearestStanding(world, e);
    if (e.bbite && zm.train && hitBoiler(world, e, def, t, dt)) return;
    if (zm.sp === 'silent' && !e.zboss && !e.ot) listen(world, e);
    if (zm.sp === 'silent' && !e.zboss && !e.ot && busy(e)) {
      const r = world.byId.get(e.rageId);
      t = standing(r) ? r : null;
    } else if (zm.sp === 'silent' && !e.zboss && !e.ot) {
      t = silentTarget(world, e, t);
      if (!t) {
        if (hitTurret(world, e, def, null, dt)) return;
        return silentWander(world, e, dt);
      }
      e.wanderTo = null;
    }
    e.rageId = t ? t.id : null;
    if (e.ot) {
      if (e.zboss ? otBoss(world, e, def, t, dt) : otStaff(world, e, def, t, dt)) return;
    } else groan(world, e, dt);
    if (def.scream) scream(world, e, def, t, dt);
    if (def.vanish) vanishTick(world, e, def, dt);
    if (def.trail) trailTick(world, e, def, dt);
    if (def.slam && slam(world, e, def, t, dt)) return;
    if (def.spit && spit(world, e, def, t, dt)) {
      e.moveSpeed = 0;
      return;
    }
    if (def.leap && leap(world, e, def, t, dt)) return;
    if (def.grab && grab(world, e, def, t, dt)) return;
    if (def.hook && hook(world, e, def, t, dt)) return;
    if (def.summon) {
      summon(world, e, def, dt);
      if (def.summon.keep && keepAway(world, e, def, t, dt)) return;
    }
    const rush = Boolean(zm.train) && BOILER.rush.includes(e.type);
    if (!e.zboss && !e.ot && !rush && hitTurret(world, e, def, t, dt)) return;
    if (zm.train && hitBoiler(world, e, def, t, dt)) return;
    updateBeast(world, e, dt);
    stuckCheck(world, e);
    return;
  }
  const w = zm.windows[e.win];
  const bx = e.x;
  const by = e.y;
  if (e.fleeUntil > world.time && e.zstate !== 'climb') {
    e.zstate = 'out';
    e.bite = null;
    e.tearT = 0;
    walkTo(world, e, w.ax + w.dx * THORN.away, w.ay + w.dy * THORN.away, dt);
    separate(world, e);
    e.moveSpeed = Math.hypot(e.x - bx, e.y - by) / dt;
    return;
  }
  const lure = zm.train && !e.zboss && e.zstate !== 'climb' ? lureNear(world, e) : null;
  if (lure) {
    e.zstate = 'out';
    e.bite = null;
    e.tearT = 0;
    walkTo(world, e, lure.x, lure.y, dt);
    separate(world, e);
    e.moveSpeed = Math.hypot(e.x - bx, e.y - by) / dt;
    return;
  }
  if (e.bite) updateSwipe(world, e, def, w, dt);
  if (e.zstate === 'climb') {
    e.climbT += dt;
    const k = Math.min(1, e.climbT / (CLIMB[e.type] ?? 1.2));
    e.x = w.ax + (w.ix - w.ax) * k;
    e.y = w.ay + (w.iy - w.ay) * k;
    e.angle = Math.atan2(-w.dy, -w.dx);
    if (k >= 1) {
      e.zstate = 'in';
      e.state = 'idle';
      e.goal = null;
      e.path = null;
      e.bite = null;
      e.prog = { x: e.x, y: e.y, t: world.time };
    }
    e.moveSpeed = Math.hypot(e.x - bx, e.y - by) / dt;
    return;
  }
  groan(world, e, dt);
  const s = standAt(w, e);
  const d = Math.hypot(s.x - e.x, s.y - e.y);
  if (e.zstate === 'out') {
    if (def.acid && acidSpit(world, e, def, w, d, dt)) e.moveSpeed = 0;
    else if (def.roof && roofClimb(world, e, def, w, d, dt)) e.moveSpeed = 0;
    else if (d < 0.45) e.zstate = 'tear';
    else walkTo(world, e, s.x, s.y, dt);
    separate(world, e);
  } else if (e.zstate === 'tear') {
    if (d > 0.9) e.zstate = 'out';
    else tear(world, e, def, w, d, dt);
  }
  e.moveSpeed = Math.hypot(e.x - bx, e.y - by) / dt;
  stuckCheck(world, e);
}
function roofClimb(world, e, def, w, d, dt) {
  if (!world.zm.train || e.noRoof || e.bite || d > def.roof.reach || boardsAt(world.map.getBlock(w.x, w.y)) <= 0) {
    e.roofT = 0;
    return false;
  }
  turnToward(e, Math.atan2(-w.dy, -w.dx), e.turnRate * dt);
  e.roofT = (e.roofT ?? 0) + dt;
  if (e.roofT < def.roof.climb) return true;
  if (roofAdd(world, e.type, e.x, e.y, e.hp)) e.despawn = true;
  else e.noRoof = true;
  return true;
}
function acidSpit(world, e, def, w, d, dt) {
  const A = def.acid;
  const n = boardsAt(world.map.getBlock(w.x, w.y));
  if (n <= 0 || d < A.min || d > A.max || !lineClear(world.map, BULLETPROOF, e.x, e.y, w.ax, w.ay)) {
    e.acidT = Math.min(e.acidT ?? 0, 0);
    return false;
  }
  turnToward(e, Math.atan2(w.ay - e.y, w.ax - e.x), e.turnRate * dt);
  e.acidT = (e.acidT ?? 0) + dt;
  if (e.acidT >= 0 && !e.acidCharge) {
    e.acidCharge = true;
    world.events.push({ type: 'zspit', id: e.id, x: e.x, y: e.y });
  }
  if (e.acidT < A.windup) return true;
  e.acidT = -A.cd;
  e.acidCharge = false;
  world.map.setBlock(w.x, w.y, B.BOARDS_0 + n - 1);
  e.prog = { x: e.x, y: e.y, t: world.time };
  world.events.push({ type: 'zacidw', x: e.x, y: e.y, tx: w.x + 0.5, ty: w.y + 0.5 });
  world.events.push({ type: 'zboard', x: w.x + 0.5, y: w.y + 0.5, n: n - 1 });
  emitNoise(world, w.x + 0.5, w.y + 0.5, 14, 'impact', e.id);
  return true;
}
function tear(world, e, def, w, d, dt) {
  const zm = world.zm;
  if (!e.bite) turnToward(e, Math.atan2(-w.dy, -w.dx), e.turnRate * dt);
  if (e.bite) return;
  const p = !boardedTrain(world, w) && playerAtWindow(world, e);
  if (p) {
    e.targetId = p.id;
    e.bite = { t: 0, struck: false };
    world.events.push({ type: 'lunge', id: e.id, beast: e.type, x: e.x, y: e.y, angle: e.angle });
    return;
  }
  if (!frontOf(world, e, w)) {
    if (d > 0.3) {
      const s = standAt(w, e);
      walkTo(world, e, s.x, s.y, dt);
    }
    separate(world, e);
    return;
  }
  const n = boardsAt(world.map.getBlock(w.x, w.y));
  if (n > 0) {
    if (zm.train) {
      spikeTick(world, e, w, dt);
      if (!e.dead) wireTick(world, e, w, dt);
      if (e.dead) return;
      winxTick(world, e, w, dt);
      if (e.dead || e.zstunUntil > world.time) return;
    }
    e.tearT += dt;
    if (e.tearT >= tearTime(zm.round) * (zm.train && passHas(world, 'tech') ? PASS.tear : 1) * (zm.train && fogLv(zm.train.run) >= 5 ? 1 / FOG.tear : 1) * (zm.train ? winTear(zm.train.run, w.wi) * braceMul(world, w.wi) : 1)) {
      e.tearT = 0;
      const left = Math.max(0, n - (def.tear ?? 1));
      world.map.setBlock(w.x, w.y, B.BOARDS_0 + left);
      emitNoise(world, w.x + 0.5, w.y + 0.5, 14, 'impact', e.id);
      world.events.push({ type: 'zboard', x: w.x + 0.5, y: w.y + 0.5, n: left });
    }
  } else if (n === 0) {
    e.zstate = 'climb';
    e.climbT = 0;
    e.tearT = 0;
    e.x = w.ax;
    e.y = w.ay;
  }
}
function updateSwipe(world, e, def, w, dt) {
  const a = def.attack;
  e.bite.t += dt;
  if (!e.bite.struck && e.bite.t >= a.windup) {
    e.bite.struck = true;
    const t = world.byId.get(e.targetId);
    const hit = t && standing(t) && !boardedTrain(world, w) && Math.hypot(t.x - e.x, t.y - e.y) <= SWIPE_REACH + 0.1 && lineClear(world.map, REACH_BLOCK, e.x, e.y, t.x, t.y);
    world.events.push({ type: 'bite', id: e.id, beast: e.type, x: e.x, y: e.y, angle: e.angle, hit: Boolean(hit) });
    if (hit) {
      const atk = (SWIPE_DEFS[e.type] ??= { name: a.name, rarity: 'common' });
      dealDamage(world, t, (e.dmg ?? a.damage) * armMul(world, t), e, atk, { melee: true, bleed: 0 });
    }
  }
  if (e.bite.t >= a.windup + a.recover) e.bite = null;
}
const standing = (q) => q && q.kind === 'player' && !q.dead && !q.result && !q.downed;
export function boardedTrain(world, w) {
  return Boolean(world.zm?.train && w) && boardsAt(world.map.getBlock(w.x, w.y)) > 0;
}
function playerAtWindow(world, e) {
  for (const q of world.players) {
    if (!standing(q) || Math.hypot(q.x - e.x, q.y - e.y) > SWIPE_REACH) continue;
    if (lineClear(world.map, REACH_BLOCK, e.x, e.y, q.x, q.y)) return q;
  }
  return null;
}
function standAt(w, e) {
  const k = Math.max(0, (e.radius ?? 0) - 0.38);
  return k > 0 ? { x: w.ax + w.dx * k, y: w.ay + w.dy * k } : { x: w.ax, y: w.ay };
}
function frontOf(world, e, w) {
  const de = Math.hypot(e.x - w.ax, e.y - w.ay);
  for (const o of world.entities) {
    if (o === e || !o.horde || o.dead || o.despawn || o.win !== w.i || (o.zstate !== 'tear' && o.zstate !== 'climb')) continue;
    if (o.zstate === 'climb') return false;
    const d = Math.hypot(o.x - w.ax, o.y - w.ay);
    if (d < de || (d === de && o.id < e.id)) return false;
  }
  return true;
}
const LURE_NEAR = 12;
function lureNear(world, e) {
  let best = null;
  let bd = LURE_NEAR;
  for (const g of world.throwables) {
    if (!g.landed || g.done || !THROWABLES[g.item]?.lure) continue;
    const d = Math.hypot(g.x - e.x, g.y - e.y);
    if (d < bd) {
      bd = d;
      best = g;
    }
  }
  const side = Math.sign(world.zm.windows[e.win]?.dy ?? 0);
  for (const L of world.zm.train?.lures ?? []) {
    if (L.sy && side !== L.sy) continue;
    const d = Math.hypot(L.x - e.x, L.y - e.y);
    if (d < TLURE.near && (!best || d < bd)) {
      bd = d;
      best = L;
    }
  }
  return best;
}
function updateLure(world, k, dt) {
  const T = world.zm.train;
  if (T.loot && !T.loot.horde) return;
  k.lureT = (k.lureT ?? TLURE.every - TLURE.first) + dt;
  const L = (T.lures ?? []).find((q) => q.id === k.id);
  if (L) {
    if (world.time >= (L.beep ?? 0)) {
      L.beep = world.time + 1;
      emitNoise(world, L.x, L.y, TLURE.noise, 'alarm', -1);
    }
    return;
  }
  if (k.lureT < TLURE.every) return;
  k.lureT = 0;
  const front = turretSpots(layOf(world))[k.slot ?? 0]?.front;
  const sides = front ? [[1, 0]] : [[0, -1], [0, 1]];
  let pick = null;
  let pn = -1;
  sides.forEach(([sx, sy], i) => {
    let at = null;
    for (let d = TLURE.dist; d >= 3 && !at; d--) {
      const x = k.x + sx * d;
      const y = k.y + sy * d;
      if (!world.map.isSolid(Math.floor(x), Math.floor(y))) at = { x, y };
    }
    if (!at) return;
    const n = world.entities.filter((e) => e.horde && !e.dead && !e.despawn && !e.zboss && (e.zstate === 'out' || e.zstate === 'tear') && (sy === 0 || Math.sign(world.zm.windows[e.win]?.dy ?? 0) === sy) && Math.hypot(e.x - at.x, e.y - at.y) < TLURE.near).length + (i === (k.lureSide ?? 0) ? 0.5 : 0);
    if (n > pn) {
      pn = n;
      pick = { ...at, side: i, sy };
    }
  });
  if (!pick) return;
  k.lureSide = sides.length > 1 ? 1 - pick.side : 0;
  (T.lures ??= []).push({ id: k.id, x: pick.x, y: pick.y, sy: pick.sy, until: world.time + TLURE.on, beep: world.time + 1 });
  emitNoise(world, pick.x, pick.y, TLURE.noise, 'alarm', -1);
  world.events.push({ type: 'tlure', x: pick.x, y: pick.y, t: TLURE.on, hx: k.x, hy: k.y });
}
function decoyNear(world, e) {
  let best = null;
  let bd = 25;
  for (const g of world.throwables) {
    if (g.kind !== 'decoy' || !g.landed || g.done) continue;
    const d = Math.hypot(g.x - e.x, g.y - e.y);
    if (d < bd) {
      bd = d;
      best = g;
    }
  }
  return best;
}
function nearestStanding(world, e) {
  let best = null;
  let bd = Infinity;
  const outside = e.hunt && !e.zboss && (world.zm.train?.loot || world.zm.train?.exit) && !inTrain(e, world);
  for (const q of world.players) {
    if (!standing(q) || (outside && inTrain(q, world))) continue;
    const d = Math.hypot(q.x - e.x, q.y - e.y);
    if (d < bd) {
      bd = d;
      best = q;
    }
  }
  return best;
}
export function walkTo(world, e, x, y, dt) {
  if (walkableLine(world.map, e.x, e.y, x, y, e.radius)) {
    const dx = x - e.x;
    const dy = y - e.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) return;
    turnToward(e, Math.atan2(dy, dx), e.turnRate * dt);
    const step = Math.min(len, e.speed * dt * FLOOR_INFO[world.map.getFloor(Math.floor(e.x), Math.floor(e.y))].speedMul);
    moveCircle(world.map, e, (dx / len) * step, (dy / len) * step, e.radius);
    e.path = null;
    e.goal = null;
    return;
  }
  if (!e.goal || Math.hypot(e.goal.x - x, e.goal.y - y) > 0.5) {
    e.goal = { x, y };
    e.path = null;
    e.repathT = 0;
  }
  followPath(world, e, e.speed, dt, true);
}
function groan(world, e, dt) {
  e.groanT -= dt;
  if (e.groanT > 0) return;
  e.groanT = world.zm.rng.range(4, 9);
  emitNoise(world, e.x, e.y, 10, 'groan', e.id);
}
function stuckCheck(world, e) {
  if (Math.hypot(e.x - e.prog.x, e.y - e.prog.y) > 2 || e.zstate === 'tear' || world.players.some((q) => standing(q) && Math.hypot(q.x - e.x, q.y - e.y) < 5)) {
    e.prog = { x: e.x, y: e.y, t: world.time };
    return;
  }
  if (world.time - e.prog.t < ZM.stuck) return;
  if (e.zboss || e.ot) {
    const w = world.zm.train && !inTrain(e, world) ? world.zm.windows[e.win] : null;
    const s = w ? standAt(w, e) : openSpot(world, 6);
    if (s) Object.assign(e, { x: s.x, y: s.y, px: s.x, py: s.y, path: null, goal: null, charge: null, spitW: null }, w ? { zstate: 'out', hunt: false, tearT: 0 } : {});
    e.prog = { x: e.x, y: e.y, t: world.time };
    return;
  }
  e.despawn = true;
  world.zm.toSpawn++;
}
function leap(world, e, def, t, dt) {
  const j = e.leapS;
  const L = j?.L ?? (e.ot ? otLeap(e, def) : def.leap);
  if (j) {
    j.t += dt;
    if (j.phase === 'windup') {
      const tgt = world.byId.get(j.id);
      if (standing(tgt) && j.t < L.windup * 0.7) turnToward(e, Math.atan2(tgt.y - e.y, tgt.x - e.x), e.turnRate * 2 * dt);
      e.moveSpeed = 0;
      if (j.t >= L.windup) Object.assign(j, { phase: 'air', t: 0, dx: Math.cos(e.angle), dy: Math.sin(e.angle) });
      return true;
    }
    if (j.phase === 'air') {
      const step = Math.min(j.left, L.speed * dt);
      const ox = e.x;
      const oy = e.y;
      moveCircle(world.map, e, j.dx * step, j.dy * step, e.radius);
      const moved = Math.hypot(e.x - ox, e.y - oy);
      j.left -= step;
      e.moveSpeed = moved / dt;
      const hit = world.players.find((q) => standing(q) && Math.hypot(q.x - e.x, q.y - e.y) <= e.radius + q.radius + L.reach * 0.5);
      if (hit || j.left <= 1e-3 || moved < step * 0.4) {
        world.events.push({ type: 'bite', id: e.id, beast: e.type, x: e.x, y: e.y, angle: e.angle, hit: Boolean(hit) });
        if (hit) dealDamage(world, hit, L.damage, e, (LEAP_DEFS[L.name] ??= { name: L.name, rarity: 'common' }), { melee: true, bleed: 0 });
        Object.assign(j, { phase: 'land', t: 0 });
        if (e.ot) otLanded(world, e);
      }
      return true;
    }
    e.moveSpeed = 0;
    if (j.t >= 0.6) {
      e.leapS = null;
      e.leapReady = world.time + L.cooldown;
    }
    return true;
  }
  if (!t || e.bite || e.tbite || world.time < (e.leapReady ?? 0)) return false;
  const d = Math.hypot(t.x - e.x, t.y - e.y);
  if (d < L.min || d > L.max || !walkableLine(world.map, e.x, e.y, t.x, t.y, e.radius)) return false;
  e.leapS = { phase: 'windup', t: 0, id: t.id, left: Math.min(L.max + 0.5, d + 0.6), L };
  e.path = null;
  e.goal = null;
  if (e.ot) otLeapStart(world, e);
  world.events.push({ type: 'zleap', id: e.id, x: e.x, y: e.y });
  return true;
}
function grab(world, e, def, t, dt) {
  const G = def.grab;
  if (e.grabW) {
    e.grabW.t += dt;
    const tgt = world.byId.get(e.grabW.id);
    if (standing(tgt) && e.grabW.t < G.windup * 0.6) turnToward(e, Math.atan2(tgt.y - e.y, tgt.x - e.x), e.turnRate * dt);
    e.moveSpeed = 0;
    if (e.grabW.t < G.windup) return true;
    e.grabW = null;
    const ok = standing(tgt) && !tgt.pinned && !tgt.hooked && helpers(world, tgt) && Math.hypot(tgt.x - e.x, tgt.y - e.y) <= e.radius + tgt.radius + G.reach + 0.2 && lineClear(world.map, REACH_BLOCK, e.x, e.y, tgt.x, tgt.y);
    if (!ok) {
      e.grabReady = world.time + 1.2;
      world.events.push({ type: 'bite', id: e.id, beast: e.type, x: e.x, y: e.y, angle: e.angle, hit: false });
      return true;
    }
    e.grab = { id: tgt.id };
    e.grabTick = 0;
    tgt.pinned = { by: e.id };
    tgt.sprinting = false;
    tgt.swing = null;
    tmCancel(tgt);
    tgt.reviving = null;
    world.events.push({ type: 'zgrab', id: tgt.id, by: e.id, x: tgt.x, y: tgt.y });
    return true;
  }
  if (!t || e.bite || e.tbite || t.pinned || t.hooked || world.time < (e.grabReady ?? 0) || !helpers(world, t)) return false;
  if (Math.hypot(t.x - e.x, t.y - e.y) > e.radius + t.radius + G.reach || !lineClear(world.map, REACH_BLOCK, e.x, e.y, t.x, t.y)) return false;
  e.grabW = { t: 0, id: t.id };
  e.path = null;
  e.goal = null;
  world.events.push({ type: 'lunge', id: e.id, beast: e.type, x: e.x, y: e.y, angle: e.angle });
  return true;
}
function cloaked(world, e, def) {
  if (e.bite || e.tbite || e.zstate === 'climb' || e.lampUntil > world.time) return false;
  return !((e.lastHitTime ?? -1) >= 0 && world.time - e.lastHitTime < def.cloak.reveal);
}
function hook(world, e, def, t, dt) {
  const H = def.hook;
  const k = e.hook;
  if (k) {
    k.t += dt;
    e.moveSpeed = 0;
    if (k.phase === 'windup') {
      const tgt = world.byId.get(k.id);
      if (standing(tgt) && k.t < H.windup * 0.7) turnToward(e, Math.atan2(tgt.y - e.y, tgt.x - e.x), e.turnRate * 2 * dt);
      if (k.t >= H.windup) {
        Object.assign(k, { phase: 'fly', t: 0, x: e.x, y: e.y, dx: Math.cos(e.angle), dy: Math.sin(e.angle), left: H.max + 0.5 });
        world.events.push({ type: 'zhookFly', id: e.id, x: e.x, y: e.y });
      }
      return true;
    }
    if (k.phase === 'fly') {
      const step = Math.min(k.left, H.speed * dt);
      const nx = k.x + k.dx * step;
      const ny = k.y + k.dy * step;
      const blocked = !lineClear(world.map, REACH_BLOCK, k.x, k.y, nx, ny);
      const hit = blocked ? null : world.players.find((q) => standing(q) && !q.hooked && !q.pinned && segDist(q.x, q.y, k.x, k.y, nx, ny) <= q.radius + 0.25);
      if (!blocked) {
        k.x = nx;
        k.y = ny;
      }
      k.left -= step;
      if (hit) {
        Object.assign(k, { phase: 'pull', t: 0, id: hit.id, hp0: e.hp, stuck: 0 });
        hit.hooked = { by: e.id };
        hit.sprinting = false;
        hit.zrepairT = 0;
        world.events.push({ type: 'zhook', id: hit.id, by: e.id, x: hit.x, y: hit.y });
      } else if (blocked || k.left <= 1e-3) {
        if (blocked) world.events.push({ type: 'bulletEnd', x: k.x, y: k.y, hit: 'wall' });
        e.hook = null;
        e.hookReady = world.time + H.cooldown * 0.5;
      }
      return true;
    }
    const tgt = world.byId.get(k.id);
    if (!standing(tgt) || tgt.hooked?.by !== e.id) {
      releaseHook(world, e, def);
      return true;
    }
    const d = Math.hypot(tgt.x - e.x, tgt.y - e.y);
    const reach = e.radius + tgt.radius + 0.25;
    if (e.hp <= k.hp0 - e.maxHp * H.breakHp || k.t > H.maxPull || (k.stuck ?? 0) > 0.4 || !lineClear(world.map, REACH_BLOCK, e.x, e.y, tgt.x, tgt.y)) {
      releaseHook(world, e, def);
      return true;
    }
    turnToward(e, Math.atan2(tgt.y - e.y, tgt.x - e.x), e.turnRate * 2 * dt);
    if (d <= reach + 0.05) {
      world.events.push({ type: 'bite', id: e.id, beast: e.type, x: e.x, y: e.y, angle: e.angle, hit: true });
      dealDamage(world, tgt, H.damage * armMul(world, tgt), e, (HOOK_DEFS[e.type] ??= { name: H.name, rarity: 'common' }), { melee: true, bleed: 0 });
      releaseHook(world, e, def);
      return true;
    }
    const step = Math.min(d - reach, H.pull * dt);
    const bx = tgt.x;
    const by = tgt.y;
    moveCircle(world.map, tgt, ((e.x - tgt.x) / d) * step, ((e.y - tgt.y) / d) * step, tgt.radius);
    k.stuck = Math.hypot(tgt.x - bx, tgt.y - by) < step * 0.3 ? (k.stuck ?? 0) + dt : 0;
    return true;
  }
  if (!t || e.bite || e.tbite || t.hooked || t.pinned || world.time < (e.hookReady ?? 0)) return false;
  const d = Math.hypot(t.x - e.x, t.y - e.y);
  if (d < H.min || d > H.max || !lineClear(world.map, REACH_BLOCK, e.x, e.y, t.x, t.y)) return false;
  e.hook = { phase: 'windup', t: 0, id: t.id };
  e.path = null;
  e.goal = null;
  world.events.push({ type: 'zhookW', id: e.id, x: e.x, y: e.y });
  return true;
}
export function releaseHook(world, e, def) {
  const k = e.hook;
  const t = k && k.phase === 'pull' ? world.byId.get(k.id) : null;
  if (t && t.hooked?.by === e.id) t.hooked = null;
  e.hook = null;
  e.hookReady = world.time + def.hook.cooldown;
}
export function hooking(world, p) {
  const g = p.hooked ? world.byId.get(p.hooked.by) : null;
  return g && !g.dead && !g.despawn && g.hook?.phase === 'pull' && g.hook.id === p.id ? g : null;
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const u = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  return Math.hypot(px - (ax + dx * u), py - (ay + dy * u));
}
function helpers(world, t) {
  return world.players.some((q) => q !== t && standing(q));
}
function grabbing(world, p) {
  const g = p.pinned ? world.byId.get(p.pinned.by) : null;
  return g && !g.dead && !g.despawn && g.grab?.id === p.id ? g : null;
}
function holdGrab(world, e, def, dt) {
  const G = def.grab;
  const t = world.byId.get(e.grab.id);
  e.moveSpeed = 0;
  if (!standing(t) || t.pinned?.by !== e.id || Math.hypot(t.x - e.x, t.y - e.y) > e.radius + t.radius + 1) return releaseGrab(world, e, def);
  turnToward(e, Math.atan2(t.y - e.y, t.x - e.x), e.turnRate * dt);
  e.grabTick += dt;
  if (e.grabTick < 0.5) return;
  e.grabTick -= 0.5;
  dealDamage(world, t, G.dps * 0.5 * armMul(world, t), e, (GRAB_DEFS[e.type] ??= { name: G.name, rarity: 'common' }), { melee: true, bleed: 0 });
}
export function releaseGrab(world, e, def) {
  const t = world.byId.get(e.grab.id);
  if (t && t.pinned?.by === e.id) t.pinned = null;
  e.grab = null;
  e.grabReady = world.time + def.grab.cooldown;
}
export function placeTurret(world, p) {
  const zm = world.zm;
  if (!zm || zm.over || !standing(p) || zm.train) return;
  if (!((p.zturret ?? 0) > 0)) {
    const mine = ownTurretNear(world, p);
    if (!mine) return notice(world, p, '沒有機槍塔（車庫院子的機槍塔箱、停屍間的火焰塔箱買）');
    const name = TNAME[mine.kind ?? 'mg'];
    if (mine.broken) return notice(world, p, `${name}壞了：按 E 修理（${mine.kind === 'flame' ? FLAME_FIX : TURRET_FIX} 分）`);
    removeTurret(world, mine);
    p.zturret = mine.kind === 'flame' ? 2 : 1;
    p.zturretHp = mine.hp;
    p.zturretFuel = mine.fuel ?? FLAME.fuel;
    p.zturretLv = turretLevel(mine);
    return notice(world, p, `收回${name}：按 B 放在面前`);
  }
  const kind = carried(p);
  const x = p.x + Math.cos(p.angle) * 0.9;
  const y = p.y + Math.sin(p.angle) * 0.9;
  if (world.map.isSolid(Math.floor(x), Math.floor(y)) || !lineClear(world.map, REACH_BLOCK, p.x, p.y, x, y)) return notice(world, p, '這裡放不下');
  if (zm.turrets.some((k) => (k.owner !== p.id || (k.kind ?? 'mg') !== kind) && Math.hypot(k.x - x, k.y - y) < 0.9)) return notice(world, p, '離別的塔太近了');
  for (const k of zm.turrets.filter((k) => k.owner === p.id && (k.kind ?? 'mg') === kind)) removeTurret(world, k);
  const max = kind === 'flame' ? FLAME.hp : TURRET.hp;
  const hp = Math.max(1, Math.min(max, p.zturretHp ?? max));
  const k = { id: zm.turretSeq++, owner: p.id, kind, x, y, angle: p.angle, hp, broken: false, cd: 0.6, hitT: -1, level: turretLevel({ level: p.zturretLv }) };
  if (kind === 'flame') Object.assign(k, { fuel: Math.max(0, Math.min(FLAME.fuel, p.zturretFuel ?? FLAME.fuel)), tickT: 0, firing: false });
  zm.turrets.push(k);
  p.zturret = 0;
  p.zturretHp = null;
  p.zturretFuel = null;
  p.zturretLv = null;
  world.events.push({ type: 'zturret', id: p.id, x, y, flame: kind === 'flame' });
}
function carried(p) {
  return p.zturret === 2 ? 'flame' : 'mg';
}
export function ownTurretNear(world, p) {
  let best = null;
  let bd = Infinity;
  for (const k of world.zm?.turrets ?? []) {
    if (k.owner !== p.id) continue;
    const d = Math.hypot(k.x - p.x, k.y - p.y) + (k.broken ? 100 : 0);
    if (d <= TURRET.pick + (k.broken ? 100 : 0) && d < bd) {
      bd = d;
      best = k;
    }
  }
  return best;
}
export function fuelPct(k) {
  return Math.round((Math.max(0, k.fuel ?? 0) / FLAME.fuel) * 100);
}
export const FUEL_ASK = 90;
function removeTurret(world, k) {
  const zm = world.zm;
  zm.turrets.splice(zm.turrets.indexOf(k), 1);
  world.events.push({ type: 'zturretEnd', x: k.x, y: k.y });
}
export function hurtTurret(world, k, dmg) {
  if (k.broken || !(dmg > 0)) return;
  if (k.train && turretLevel(k) >= TURRET_MAX_LV) dmg *= TSHIELD.mul;
  k.hp = Math.max(0, k.hp - dmg);
  if (world.time - (k.hitT ?? -1) > 0.2) {
    world.events.push({ type: 'zturretHit', x: k.x, y: k.y });
    k.hitT = world.time;
  }
  if (k.hp > 0) return;
  k.broken = true;
  k.cd = 0;
  k.firing = false;
  world.events.push({ type: 'zturretBreak', id: k.owner, x: k.x, y: k.y, flame: k.kind === 'flame', ...(k.train ? { train: true } : {}) });
}
function fixTurret(world, p, id) {
  const zm = world.zm;
  const k = zm.turrets.find((q) => q.id === id);
  if (!k || !k.broken) return;
  const price = k.kind === 'flame' ? FLAME_FIX : TURRET_FIX;
  if (p.pts < price) return notice(world, p, `分數不夠（要 ${price}）`);
  addPoints(world, p, -price);
  Object.assign(k, { broken: false, hp: turretMaxHp(k), cd: 0.6 });
  world.events.push({ type: 'zturretFix', id: p.id, x: k.x, y: k.y });
}
function refuel(world, p, id) {
  const k = world.zm.turrets.find((q) => q.id === id);
  if (!k || k.kind !== 'flame' || k.broken || fuelPct(k) > FUEL_ASK) return;
  if (p.pts < FLAME_FUEL) return notice(world, p, `分數不夠（要 ${FLAME_FUEL}）`);
  addPoints(world, p, -FLAME_FUEL);
  k.fuel = FLAME.fuel;
  world.events.push({ type: 'zturretFix', id: p.id, x: k.x, y: k.y, fuel: true });
}
function upgradeTurret(world, p, id) {
  const k = world.zm.turrets.find((q) => q.id === id);
  if (!k || k.broken || turretLevel(k) >= TURRET_MAX_LV) return;
  const price = upgradePrice(k);
  if (p.pts < price) return notice(world, p, `分數不夠（要 ${price}）`);
  addPoints(world, p, -price);
  k.level = turretLevel(k) + 1;
  world.events.push({ type: 'zturretUp', id: p.id, x: k.x, y: k.y, level: k.level, flame: k.kind === 'flame' });
}
function updateTurrets(world, dt) {
  const zm = world.zm;
  if (zm.train?.mortars?.length) tickMortars(world, dt);
  if (zm.train?.lures?.length) zm.train.lures = zm.train.lures.filter((L) => L.until > world.time && zm.turrets.some((k) => k.id === L.id && !k.broken && !k.off));
  for (const k of zm.turrets.slice()) {
    const owner = world.byId.get(k.owner);
    if (!k.train && (!owner || owner.kind !== 'player' || owner.result)) {
      removeTurret(world, k);
      continue;
    }
    if (k.broken) continue;
    if (k.train) trainTurretAuto(world, k);
    if (k.train && k.kind === 'manual') {
      manualTurret(world, k, dt);
      continue;
    }
    if (k.train && (TGUN_KINDS.includes(k.kind) || TSHELL_KINDS.includes(k.kind)) && !(k.ammo > 0)) continue;
    if (k.train && k.off) {
      k.firing = false;
      continue;
    }
    if (k.kind === 'lure') {
      updateLure(world, k, dt);
      continue;
    }
    if (k.kind === 'rack') continue;
    if (k.kind === 'lamp') {
      updateSearchlight(world, k, dt);
      continue;
    }
    if (k.kind === 'flame') {
      updateFlame(world, k, owner, dt);
      continue;
    }
    if (k.train && TSHELL_KINDS.includes(k.kind)) {
      updateShellTurret(world, k, dt);
      continue;
    }
    k.cd -= dt;
    const shot = k.kind === 'shot';
    const G = k.train ? TGUNS[k.kind] : null;
    let best = null;
    let bd = G ? G.range : shot ? TSHOT.range : TURRET.range;
    let bt = -1;
    const aim = k.train ? k.aim ?? 'auto' : 'auto';
    const tough = aim === 'tough' || (aim === 'auto' && G?.tough);
    const win = aim === 'window' && world.entities.some((e) => atWindowFoe(e) && Math.hypot(e.x - k.x, e.y - k.y) < bd && lineClear(world.map, BULLETPROOF, k.x, k.y, e.x, e.y));
    for (const e of world.entities) {
      if (!(e.horde || e.traid) || e.dead || e.despawn || (e.horde && unaware(e))) continue;
      if (win && !atWindowFoe(e)) continue;
      const d = Math.hypot(e.x - k.x, e.y - k.y);
      if (tough) {
        const hard = (e.zboss || e.ot ? 1e6 : 0) + (e.maxHp ?? e.hp ?? 0);
        if (d < (G?.range ?? (shot ? TSHOT.range : TURRET.range)) && (hard > bt || (hard === bt && d < bd)) && lineClear(world.map, BULLETPROOF, k.x, k.y, e.x, e.y)) {
          bt = hard;
          bd = d;
          best = e;
        }
        continue;
      }
      if (d < bd && lineClear(world.map, BULLETPROOF, k.x, k.y, e.x, e.y)) {
        bd = d;
        best = e;
      }
    }
    if (!best) continue;
    const L = turretLv(k);
    const want = Math.atan2(best.y - k.y, best.x - k.x);
    const diff = angleDiff(want, k.angle);
    const step = TURRET.turn * L.turn * (G?.turn ?? 1) * dt;
    k.angle += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
    if (k.cd > 0 || Math.abs(angleDiff(want, k.angle)) > (G ? Math.min(0.12, 0.5 / Math.max(1, bd)) : 0.12)) continue;
    k.cd = 60 / ((G ? G.rpm : shot ? TSHOT.rpm : TURRET.rpm) * L.rate * (tspecOf(world, k) === 'rapid' ? TSPEC.rapid.rate : 1));
    if (G) fireGunT(world, k, G);
    else if (shot) fireShot(world, k);
    else fireTurret(world, k, owner);
  }
}
function updateFlame(world, k, owner, dt) {
  const F = FLAME;
  const zm = world.zm;
  k.firing = false;
  if (!(k.fuel > 0)) return;
  const near = [null, null, null];
  const nd = [F.range, F.range, F.range];
  for (const e of world.entities) {
    if (!(e.horde || e.traid) || e.dead || e.despawn || (e.horde && unaware(e))) continue;
    const d = Math.hypot(e.x - k.x, e.y - k.y);
    const c = k.aim === 'window' && !atWindowFoe(e) ? 2 : k.aim === 'tough' && (e.zboss || e.ot) ? 0 : e.zboss || e.ot ? 2 : e.fireImmune ? 1 : 0;
    if (d >= nd[c] || !lineClear(world.map, BULLETPROOF, k.x, k.y, e.x, e.y)) continue;
    nd[c] = d;
    near[c] = e;
  }
  const best = near[0] ?? near[1] ?? near[2];
  if (!best) return;
  const L = turretLv(k);
  const want = Math.atan2(best.y - k.y, best.x - k.x);
  const diff = angleDiff(want, k.angle);
  const step = F.turn * L.turn * dt;
  k.angle += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
  if (Math.abs(angleDiff(want, k.angle)) > F.aim) return;
  k.firing = true;
  k.fuel = Math.max(0, k.fuel - dt * (k.mod === 'eco' ? TMOD.eco.fuel : 1));
  if (k.fuel <= 0) world.events.push({ type: 'zfuelOut', id: k.owner, x: k.x, y: k.y });
  if (world.time - (k.sndT ?? -1) > 0.3) {
    k.sndT = world.time;
    world.events.push({ type: 'zflame', x: k.x, y: k.y, angle: k.angle });
  }
  if (zm.sp === 'silent' && world.time - (k.noiseT ?? -1) > 0.5) {
    k.noiseT = world.time;
    emitNoise(world, k.x, k.y, 30, 'gun', owner?.id ?? -1).turret = true;
  }
  k.tickT = (k.tickT ?? 0) - dt;
  if (k.tickT > 0) return;
  k.tickT = F.tick / L.rate;
  const base = hordeHp(world);
  const src = { id: owner?.id ?? -1, kind: 'player', name: owner?.name ?? '火焰塔', x: k.x, y: k.y, turret: true };
  const half = (F.cone * Math.PI) / 180;
  for (const e of world.entities.slice()) {
    if (!(e.horde || e.traid) || e.dead || e.despawn) continue;
    const d = Math.hypot(e.x - k.x, e.y - k.y);
    if (d > F.range + (e.radius ?? 0.3)) continue;
    if (d > 0.5 && Math.abs(angleDiff(Math.atan2(e.y - k.y, e.x - k.x), k.angle)) > half) continue;
    if (!lineClear(world.map, BULLETPROOF, k.x, k.y, e.x, e.y)) continue;
    if (e.fireImmune) {
      dealDamage(world, e, F.immune, src, FLAME_DEF, { fire: true, chip: true, bleed: 0 });
      continue;
    }
    const boss = Boolean(e.zboss || e.ot);
    const mul = (boss ? F.bossMul : 1) * L.dmg;
    dealDamage(world, e, Math.max(F.minDmg, base * F.dmg) * mul, src, FLAME_DEF, { fire: true, bleed: 0 });
    if (e.dead) continue;
    e.burn = { t: F.burn.t, tick: e.burn?.tick ?? 0, item: null, src, dps: Math.max(F.burn.min, base * F.burn.dps) * mul, def: FLAME_DEF };
    e.zslowUntil = world.time + F.slow.t;
    e.zslowMul = boss ? F.slow.boss : F.slow.mul;
  }
}
function fireTurret(world, k, owner) {
  const zm = world.zm;
  const a = k.angle + zm.rng.range(-0.5, 0.5) * TURRET.spread * (Math.PI / 180);
  if (k.train) {
    useAmmo(world, k, 1);
  }
  world.bullets.push({
    x: k.x, y: k.y, px: k.x, py: k.y, dx: Math.cos(a), dy: Math.sin(a), speed: TURRET.speed, left: TURRET.range + 2, traveled: 0,
    shooter: owner?.id ?? -1, shooterName: owner?.name ?? '砲塔', shooterKind: 'player', weapon: TURRET.weapon, pen: TURRET.pen, dmgMul: 1, hs: 0.1, pellets: 1,
    dmg: (k.train ? TTURRET.dmg : turretDamage(zm.round)) * turretLv(k).dmg, shot: 0, quiet: false, ox: k.x, oy: k.y, aim: null, pierce: 0, turret: true, bossMul: TURRET.bossMul,
    ...specBullet(world, k),
  });
  world.events.push({ type: 'muzzle', id: -1, weapon: TURRET.weapon, angle: k.angle, sx: k.x, sy: k.y, bow: false, noise: 40, sup: false, x: k.x + Math.cos(k.angle) * 0.5, y: k.y + Math.sin(k.angle) * 0.5 });
  if (zm.sp === 'silent' && world.time - (k.noiseT ?? -1) > 0.5) {
    k.noiseT = world.time;
    emitNoise(world, k.x, k.y, 40, 'gun', owner?.id ?? -1).turret = true;
  }
}
function updateSearchlight(world, k, dt) {
  let best = null;
  const range = TLAMP.range + (layOf(world).cars.some((c) => c.type === 'power') ? CAR_TYPES.power.lamp : 0);
  let bd = range;
  for (const e of world.entities) {
    if (!(e.horde || e.traid) || e.dead || e.despawn || (e.horde && unaware(e))) continue;
    const d = Math.hypot(e.x - k.x, e.y - k.y);
    if (d < bd && lineClear(world.map, BULLETPROOF, k.x, k.y, e.x, e.y)) {
      bd = d;
      best = e;
    }
  }
  if (best) {
    const diff = angleDiff(Math.atan2(best.y - k.y, best.x - k.x), k.angle);
    const step = TLAMP.turn * dt;
    k.angle += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
  } else k.angle += TLAMP.sweep * dt;
  k.angle = Math.atan2(Math.sin(k.angle), Math.cos(k.angle));
  for (const e of world.entities) {
    if (!e.horde || e.dead || e.despawn) continue;
    const d = Math.hypot(e.x - k.x, e.y - k.y);
    if (d > range + (e.radius ?? 0.3)) continue;
    if (d > 0.5 && Math.abs(angleDiff(Math.atan2(e.y - k.y, e.x - k.x), k.angle)) > TLAMP.half) continue;
    if (!lineClear(world.map, BULLETPROOF, k.x, k.y, e.x, e.y)) continue;
    e.lampUntil = world.time + 0.25;
  }
}
function specBullet(world, k, base = null) {
  const sp = tspecOf(world, k);
  if (sp === 'ap') return { dmg: (base ?? TTURRET.dmg * turretLv(k).dmg) * TSPEC.ap.dmg, bossMul: 1, pen: TSPEC.ap.pen };
  if (sp === 'fire') return { ignite: { t: TSPEC.fire.t, dps: TSPEC.fire.dps, boss: TSPEC.fire.boss } };
  return {};
}
function updateShellTurret(world, k, dt) {
  const M = k.kind === 'mortar';
  const S = M ? TMORTAR : TGREN;
  const zm = world.zm;
  k.cd -= dt;
  k.scanT = (k.scanT ?? 0) - dt;
  if (k.scanT <= 0 || (k.tgt && (k.tgt.dead || k.tgt.despawn))) {
    k.scanT = 0.25;
    k.tgt = null;
    const foes = world.entities.filter((e) => (e.horde || e.traid) && !e.dead && !e.despawn && !(e.horde && unaware(e)));
    const aim = k.aim ?? 'auto';
    const ok = (e) => {
      const d = Math.hypot(e.x - k.x, e.y - k.y);
      return d >= (M ? S.min : S.arm) && d <= S.range && (M || lineClear(world.map, BULLETPROOF, k.x, k.y, e.x, e.y));
    };
    const win = aim === 'window' && foes.some((e) => atWindowFoe(e) && ok(e));
    let bn = 0;
    let bd = Infinity;
    for (const e of foes) {
      const d = Math.hypot(e.x - k.x, e.y - k.y);
      if ((win && !atWindowFoe(e)) || !ok(e)) continue;
      let n = 0;
      for (const o of foes) if (Math.hypot(o.x - e.x, o.y - e.y) <= S.radius) n += o.zboss || o.ot ? (aim === 'tough' ? 10 : 3) : aim === 'tough' ? Math.max(1, (o.maxHp ?? 160) / 160) : 1;
      if (n > bn || (n === bn && d < bd)) {
        bn = n;
        bd = d;
        k.tgt = e;
      }
    }
  }
  const best = k.tgt;
  if (!best) return;
  const L = turretLv(k);
  const want = Math.atan2(best.y - k.y, best.x - k.x);
  const diff = angleDiff(want, k.angle);
  const step = TURRET.turn * L.turn * (S.turn ?? 1) * dt;
  k.angle += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
  if (k.cd > 0 || Math.abs(angleDiff(want, k.angle)) > (M ? 0.3 : 0.08)) return;
  if (!M && world.throwables.length >= MAX_THROWABLES) return;
  k.cd = 60 / (S.rpm * L.rate);
  useAmmo(world, k, S.ammo);
  const blast = { radius: S.radius, damage: S.dmg * L.dmg, pen: S.pen, noise: S.noise, boss: S.boss };
  const name = TKIND_NAME[k.kind];
  world.events.push({ type: 'muzzle', id: -1, weapon: 'launcher_40', angle: k.angle, sx: k.x, sy: k.y, bow: false, noise: 45, sup: false, x: k.x + Math.cos(k.angle) * 0.6, y: k.y + Math.sin(k.angle) * 0.6 });
  if (M) {
    const a = zm.rng.range(0, Math.PI * 2);
    const r = zm.rng.range(0, S.spread);
    let x = best.x + Math.cos(a) * r;
    let y = best.y + Math.sin(a) * r;
    if (world.map.isSolid(Math.floor(x), Math.floor(y))) {
      x = best.x;
      y = best.y;
    }
    (zm.train.mortars ??= []).push({ x, y, t: S.fly, blast, name });
    world.events.push({ type: 'tmortar', x, y, t: S.fly, r: S.radius });
    return;
  }
  const d = Math.hypot(best.x - k.x, best.y - k.y);
  world.throwables.push({
    id: world.nextThrowId++, shell: true, kind: 'shell', item: 'ammo_40mm', weapon: 'launcher_40', turret: true,
    owner: -1, ownerName: name, ownerKind: 'player',
    x: k.x, y: k.y, px: k.x, py: k.y, dx: Math.cos(k.angle), dy: Math.sin(k.angle),
    left: d + 0.3, traveled: 0, speed: S.speed, arm: S.arm, direct: S.direct * L.dmg, t: 0, fuse: 10, landed: false, ox: k.x, oy: k.y, blast,
  });
}
function atWindowFoe(e) {
  return Boolean(e.horde) && !e.dead && !e.despawn && (e.zstate === 'tear' || e.zstate === 'climb');
}
function manualTurret(world, k, dt) {
  const G = TGUNS.manual;
  k.cd -= dt;
  const by = world.players.find((p) => p.man === k.id && !p.dead && !p.downed && !p.result);
  if (!by) {
    k.manFire = false;
    return;
  }
  if (Number.isFinite(k.aimTo)) {
    const diff = angleDiff(k.aimTo, k.angle);
    const step = TURRET.turn * 2 * G.turn * dt;
    k.angle += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
  }
  if (!k.manFire || k.cd > 0) return;
  if (!(k.ammo > 0)) {
    if (world.time - (k.dryT ?? -9) > 1) {
      k.dryT = world.time;
      world.events.push({ type: 'notice', id: by.id, text: '機槍座沒子彈了：下來（B）按 E 裝一箱砲塔彈藥' });
    }
    return;
  }
  k.cd = 60 / (G.rpm * turretLv(k).rate * (tspecOf(world, k) === 'rapid' ? TSPEC.rapid.rate : 1));
  fireGunT(world, k, G);
}
function tickMortars(world, dt) {
  const T = world.zm.train;
  for (const m of T.mortars) {
    m.t -= dt;
    if (m.t <= 0) turretBlast(world, m.x, m.y, m.blast, m.name);
  }
  T.mortars = T.mortars.filter((m) => m.t > 0);
}
function useAmmo(world, k, n) {
  if (k.mod === 'eco' && world.zm.rng.float() < TMOD.eco.save) return;
  k.ammo = Math.max(0, (k.ammo ?? 0) - n);
  if (k.ammo === 0) world.events.push({ type: 'tturretDry', x: k.x, y: k.y });
}
function fireGunT(world, k, G) {
  const zm = world.zm;
  useAmmo(world, k, G.ammo);
  const a = k.angle + zm.rng.range(-0.5, 0.5) * G.spread * (Math.PI / 180);
  const dmg = G.dmg * turretLv(k).dmg;
  const sp = specBullet(world, k, dmg);
  if (sp.pen) sp.pen = Math.max(sp.pen, G.pen);
  if (sp.bossMul) sp.bossMul = Math.max(sp.bossMul, G.boss);
  world.bullets.push({
    x: k.x, y: k.y, px: k.x, py: k.y, dx: Math.cos(a), dy: Math.sin(a), speed: G.speed, left: G.range + 2, traveled: 0,
    shooter: -1, shooterName: TKIND_NAME[k.kind] ?? '砲塔', shooterKind: 'player', weapon: G.weapon, pen: G.pen, dmgMul: 1, hs: 0.1, pellets: 1,
    dmg, shot: 0, quiet: Boolean(G.quiet), ox: k.x, oy: k.y, aim: null, pierce: G.pierce, turret: true, bossMul: G.boss,
    ...(G.bolt ? { tbolt: true } : {}),
    ...sp,
  });
  world.events.push({ type: 'muzzle', id: -1, weapon: G.weapon, angle: k.angle, sx: k.x, sy: k.y, bow: Boolean(G.bolt), noise: G.quiet ? 4 : 40, sup: Boolean(G.quiet && !G.bolt), x: k.x + Math.cos(k.angle) * 0.7, y: k.y + Math.sin(k.angle) * 0.7 });
}
function fireShot(world, k) {
  const zm = world.zm;
  useAmmo(world, k, TSHOT.ammo);
  const spread = (TSHOT.spread * Math.PI) / 180;
  const dmg = TSHOT.dmg * turretLv(k).dmg;
  for (let i = 0; i < TSHOT.pellets; i++) {
    const a = k.angle + ((i + 0.5) / TSHOT.pellets - 0.5) * spread + zm.rng.range(-0.5, 0.5) * (spread / TSHOT.pellets);
    world.bullets.push({
      x: k.x, y: k.y, px: k.x, py: k.y, dx: Math.cos(a), dy: Math.sin(a), speed: TURRET.speed, left: TSHOT.range + 1, traveled: 0,
      shooter: -1, shooterName: '霰彈塔', shooterKind: 'player', weapon: TSHOT.weapon, pen: TURRET.pen, dmgMul: 1, hs: 0.1, pellets: TSHOT.pellets,
      dmg, shot: 0, quiet: false, ox: k.x, oy: k.y, aim: null, pierce: 0, turret: true, bossMul: TURRET.bossMul,
      ...specBullet(world, k, dmg),
    });
  }
  world.events.push({ type: 'muzzle', id: -1, weapon: TSHOT.weapon, angle: k.angle, sx: k.x, sy: k.y, bow: false, noise: 40, sup: false, x: k.x + Math.cos(k.angle) * 0.5, y: k.y + Math.sin(k.angle) * 0.5 });
}
function hitTurret(world, e, def, t, dt) {
  const a = def.attack;
  const zm = world.zm;
  if (e.tbite) {
    const k = zm.turrets.find((q) => q.id === e.tbite.id);
    e.tbite.t += dt;
    e.moveSpeed = 0;
    if (k) turnToward(e, Math.atan2(k.y - e.y, k.x - e.x), e.turnRate * dt);
    if (!e.tbite.struck && e.tbite.t >= a.windup) {
      e.tbite.struck = true;
      const hit = k && !k.broken && Math.hypot(k.x - e.x, k.y - e.y) <= e.radius + TURRET.radius + a.reach + 0.15;
      world.events.push({ type: 'bite', id: e.id, beast: e.type, x: e.x, y: e.y, angle: e.angle, hit: false });
      if (hit) hurtTurret(world, k, e.dmg ?? a.damage);
    }
    if (e.tbite.t >= a.windup + a.recover) e.tbite = null;
    return true;
  }
  if (e.bite || e.charge || !zm.turrets.length) return false;
  const k = turretFor(world, e, t);
  if (!k) return false;
  const bx = e.x;
  const by = e.y;
  if (Math.hypot(k.x - e.x, k.y - e.y) > e.radius + TURRET.radius + a.reach * 0.8) {
    walkTo(world, e, k.x, k.y, dt);
    separate(world, e);
  } else {
    e.tbite = { t: 0, id: k.id, struck: false };
    e.path = null;
    e.goal = null;
    e.prog = { x: e.x, y: e.y, t: world.time };
    world.events.push({ type: 'lunge', id: e.id, beast: e.type, x: e.x, y: e.y, angle: e.angle });
  }
  e.moveSpeed = Math.hypot(e.x - bx, e.y - by) / dt;
  stuckCheck(world, e);
  return true;
}
export function onTrain(e, world) {
  return inTrain(e, world);
}
export function atBoiler(e, world = null) {
  const L = layOf(world);
  return e.x > L.stand - 0.6 && e.x < L.boiler && e.y > BOILER.y0 && e.y < BOILER.y1 + 1;
}
function hitBoiler(world, e, def, t, dt) {
  const T = world.zm.train;
  const a = def.attack;
  if (e.bbite) {
    e.bbite.t += dt;
    e.moveSpeed = 0;
    turnToward(e, 0, e.turnRate * dt);
    if (!e.bbite.struck && e.bbite.t >= a.windup) {
      e.bbite.struck = true;
      world.events.push({ type: 'bite', id: e.id, beast: e.type, x: e.x, y: e.y, angle: e.angle, hit: false });
      if (e.bbite.gate) {
        if (atCabDoor(world, e) && cabDoorShut(world)) hurtCabDoor(world, (e.dmg ?? a.damage) * BOILER.dmg);
      } else if (atBoiler(e, world)) hurtBoiler(world, (e.dmg ?? a.damage) * BOILER.dmg);
    }
    if (e.bbite.t >= a.windup + a.recover) e.bbite = null;
    return true;
  }
  if (!T || T.run.boiler === undefined || e.bite || e.charge || e.grab || !onTrain(e, world) || e.zstate !== 'in') return false;
  if (e.noBoilerUntil > world.time) return false;
  const rush = BOILER.rush.includes(e.type);
  if (e.zboss && bossTarget(world, e)) return false;
  if (!rush && t && Math.hypot(t.x - e.x, t.y - e.y) <= (e.zboss ? TBOSS.aggro : BOILER.aggro)) return false;
  const bx = e.x;
  const by = e.y;
  const L = layOf(world);
  const gate = cabDoorFront(world, e);
  if (gate) {
    if (!atCabDoor(world, e)) {
      const d = Math.hypot(gate.x - e.x, gate.y - e.y);
      if (!e.bprog || d < e.bprog.d - 0.5) e.bprog = { d, t: world.time };
      else if (world.time - e.bprog.t > 6) {
        e.noBoilerUntil = world.time + 12;
        e.bprog = null;
        return false;
      }
      walkTo(world, e, gate.x, gate.y, dt);
      separate(world, e);
    } else {
      e.bprog = null;
      e.bbite = { t: 0, struck: false, gate: true };
      e.path = null;
      e.goal = null;
      e.prog = { x: e.x, y: e.y, t: world.time };
      world.events.push({ type: 'lunge', id: e.id, beast: e.type, x: e.x, y: e.y, angle: e.angle });
    }
    e.moveSpeed = Math.hypot(e.x - bx, e.y - by) / dt;
    stuckCheck(world, e);
    return true;
  }
  if (!atBoiler(e, world)) {
    const d = Math.hypot(L.stand - e.x, (BOILER.y0 + BOILER.y1 + 1) / 2 - e.y);
    if (!e.bprog || d < e.bprog.d - 0.5) e.bprog = { d, t: world.time };
    else if (world.time - e.bprog.t > 6) {
      e.noBoilerUntil = world.time + 12;
      e.bprog = null;
      return false;
    }
    walkTo(world, e, L.stand, BOILER.y0 + 0.5 + (Math.abs(e.id) % (BOILER.y1 - BOILER.y0 + 1)), dt);
    separate(world, e);
  } else {
    e.bprog = null;
    e.bbite = { t: 0, struck: false };
    e.path = null;
    e.goal = null;
    e.prog = { x: e.x, y: e.y, t: world.time };
    world.events.push({ type: 'lunge', id: e.id, beast: e.type, x: e.x, y: e.y, angle: e.angle });
  }
  e.moveSpeed = Math.hypot(e.x - bx, e.y - by) / dt;
  stuckCheck(world, e);
  return true;
}
export function hurtBoiler(world, d) {
  const T = world.zm.train;
  if (!T || world.zm.over || !(d > 0)) return;
  d *= (locoOf(T.run).bdmg ?? 1) * (hasLup(T.run, 'armor') ? LOCO_UPS.armor.bdmg : 1);
  T.run.boiler = Math.max(0, (T.run.boiler ?? BOILER.hp) - d);
  if (world.time - (T.boilerWarn ?? -99) >= BOILER.warn || T.run.boiler <= 0) {
    T.boilerWarn = world.time;
    world.events.push({ type: 'tboiler', hp: T.run.boiler / boilerMax(T.run) });
  }
  if (T.run.boiler > 0) return;
  T.boom = true;
  world.events.push({ type: 'tboom', x: layOf(world).boiler, y: (BOILER.y0 + BOILER.y1 + 1) / 2 });
  gameOver(world, false);
}
function boilerRepair(world, p, dt) {
  const T = world.zm.train;
  const R = BOILER.repair;
  if (!T || T.run.boiler >= boilerMax(T.run)) {
    p.zrepairT = 0;
    return;
  }
  if ((T.run.parts ?? 0) < R.parts) {
    p.zrepairT = 0;
    if (world.time - (p.zwoodWarn ?? -9) > 2) {
      p.zwoodWarn = world.time;
      notice(world, p, '零件不夠：修不了鍋爐');
    }
    return;
  }
  p.zrepairT = (p.zrepairT ?? 0) + dt;
  if (p.zrepairT < R.every) return;
  p.zrepairT = 0;
  T.run.parts -= R.parts;
  T.run.boiler = Math.min(boilerMax(T.run), T.run.boiler + R.hp * (locoOf(T.run).fix ?? 1));
  world.events.push({ type: 'tfix', id: p.id, hp: T.run.boiler / boilerMax(T.run) });
}
function winxUp(world, p, wi) {
  const run = world.zm.train.run;
  if ((run.seg ?? 1) < WINX.seg) return notice(world, p, '這扇窗已經是鋼板了（第二段的機廠開始可以再升一級）');
  const br = cleanWinBr(run.winBr);
  if (run.winX?.[wi]) return notice(world, p, `這扇窗已經是${WINX.names[br] ?? '最後一級'}了`);
  if (!br) return notice(world, p, '先在機廠的面板（路線圖那一頁）選窗戶的最後一級要哪一種');
  if ((run.steel ?? 0) < WINX.steel) return notice(world, p, `鐵板不夠：要 ${WINX.steel} 片（全隊有 ${run.steel ?? 0} 片）`);
  if ((run.parts ?? 0) < WINX.cost) return notice(world, p, `零件不夠：要 ${WINX.cost} 個`);
  run.parts -= WINX.cost;
  run.steel -= WINX.steel;
  run.winX = [...(run.winX ?? [])];
  while (run.winX.length <= wi) run.winX.push(0);
  run.winX[wi] = 1;
  world.events.push({ type: 'twinx', id: p.id, wi });
}
function depotUse(world, p, t) {
  const T = world.zm.train;
  if (!T || !depotAt(T.station)) return;
  const run = T.run;
  if (t.kind === 'twinup') {
    const lv = run.winLv?.[t.wi] ?? 0;
    if (lv >= DEPOT.win.tear.length - 1) return winxUp(world, p, t.wi);
    const cost = DEPOT.win.cost[lv];
    const steel = DEPOT.win.steel[lv] ?? 0;
    if ((run.steel ?? 0) < steel) return notice(world, p, `鐵板不夠：要 ${steel} 片（全隊有 ${run.steel ?? 0} 片）`);
    if ((run.parts ?? 0) < cost) return notice(world, p, `零件不夠：要 ${cost} 個`);
    run.parts -= cost;
    run.steel = (run.steel ?? 0) - steel;
    run.winLv = [...(run.winLv ?? [])];
    while (run.winLv.length <= t.wi) run.winLv.push(0);
    run.winLv[t.wi] = lv + 1;
    world.events.push({ type: 'twinup', id: p.id, wi: t.wi, lv: lv + 1 });
    return;
  }
  const up = run.boilerUp ?? 0;
  if (up >= boilerUps(run)) return notice(world, p, up < DEPOT.boiler.max + DEPOT.boiler.more ? '鍋爐已經加固到最好了（第三段的機廠可以再加固兩次）' : '鍋爐已經加固到最好了');
  if ((run.parts ?? 0) < DEPOT.boiler.cost) return notice(world, p, `零件不夠：要 ${DEPOT.boiler.cost} 個`);
  run.parts -= DEPOT.boiler.cost;
  run.boilerUp = up + 1;
  run.boiler = Math.min(boilerMax(run), (run.boiler ?? 0) + DEPOT.boiler.hp);
  world.events.push({ type: 'tboilup', id: p.id, lv: run.boilerUp });
}
function turretFor(world, e, t) {
  const far = t ? Math.hypot(t.x - e.x, t.y - e.y) : Infinity;
  let best = null;
  let bd = TURRET.aggro;
  for (const k of world.zm.turrets) {
    if (k.broken) continue;
    const d = Math.hypot(k.x - e.x, k.y - e.y);
    if (d < bd && d < far && lineClear(world.map, REACH_BLOCK, e.x, e.y, k.x, k.y)) {
      bd = d;
      best = k;
    }
  }
  return best;
}
const RUSH = ENEMIES.screamer.scream.boost;
function spit(world, e, def, t, dt) {
  const S = def.spit;
  if (e.spitW) {
    e.spitW.t += dt;
    const tgt = world.byId.get(e.spitW.id);
    if (standing(tgt) && e.spitW.t < S.windup * 0.7) {
      turnToward(e, Math.atan2(tgt.y - e.y, tgt.x - e.x), e.turnRate * dt);
      e.spitW.at = { x: tgt.x, y: tgt.y };
    }
    if (e.spitW.t >= S.windup) {
      const at = e.spitW.at;
      const d = Math.hypot(at.x - e.x, at.y - e.y);
      const n = S.n ?? 1;
      const a0 = Math.atan2(at.y - e.y, at.x - e.x);
      for (let k = 0; k < n; k++) {
        const a = a0 + (n > 1 ? (k / (n - 1) - 0.5) * 2 * ((S.spread ?? 0) * Math.PI) / 180 : 0);
        world.zm.spits.push({ x: e.x, y: e.y, sx: e.x, sy: e.y, tx: e.x + Math.cos(a) * d, ty: e.y + Math.sin(a) * d, t: 0, dur: Math.max(0.15, d / S.speed), owner: e.id, type: e.type, fire: Boolean(S.fire) });
      }
      e.spitW = null;
      e.spitReady = world.time + S.cooldown;
    }
    return true;
  }
  if (!t || e.bite || e.tbite || world.time < (e.spitReady ?? 0)) return false;
  const d = Math.hypot(t.x - e.x, t.y - e.y);
  if (d < S.min || d > S.max || !lineClear(world.map, OPAQUE, e.x, e.y, t.x, t.y)) return false;
  e.spitW = { t: 0, id: t.id, at: { x: t.x, y: t.y } };
  e.path = null;
  world.events.push({ type: 'zspit', id: e.id, x: e.x, y: e.y });
  return true;
}
function updateSpits(world, dt) {
  const zm = world.zm;
  for (let i = zm.spits.length - 1; i >= 0; i--) {
    const s = zm.spits[i];
    s.t += dt;
    const k = Math.min(1, s.t / s.dur);
    s.x = s.sx + (s.tx - s.sx) * k;
    s.y = s.sy + (s.ty - s.sy) * k;
    if (k < 1) continue;
    zm.spits.splice(i, 1);
    const S = ENEMIES[s.type].spit;
    if (S.fire) {
      spawnFire(world, s.tx, s.ty, { radius: S.radius, dur: S.dur, owner: s.owner, ownerName: ENEMIES[s.type].name, loud: true });
      continue;
    }
    zm.acids.push({ x: s.tx, y: s.ty, t: 0, dur: S.dur, r: S.radius, dps: S.dps, owner: s.owner, type: s.type });
    emitNoise(world, s.tx, s.ty, 6, 'impact', s.owner);
    world.events.push({ type: 'zacid', x: s.tx, y: s.ty });
  }
}
function updateAcids(world, dt) {
  const zm = world.zm;
  for (let i = zm.acids.length - 1; i >= 0; i--) {
    zm.acids[i].t += dt;
    if (zm.acids[i].t >= zm.acids[i].dur) zm.acids.splice(i, 1);
  }
  for (const p of world.players) {
    if (!standing(p)) continue;
    const a = zm.acids.find((k) => Math.hypot(p.x - k.x, p.y - k.y) <= k.r);
    if (!a) {
      p.acidT = 0;
      continue;
    }
    if (!a.gas) p.zslow = world.time + 0.25;
    if (!(a.dps > 0)) continue;
    p.acidT = (p.acidT ?? 0) + dt;
    if (p.acidT < 0.5) continue;
    p.acidT -= 0.5;
    const def = a.gas ? GAS_DEF : (SPIT_DEFS[a.type] ??= { name: ENEMIES[a.type].spit.name, rarity: 'common' });
    dealDamage(world, p, a.dps * 0.5, { id: a.owner, kind: 'npc', name: ENEMIES[a.type].name, type: a.type, x: a.x, y: a.y }, def, { fire: true });
  }
}
function scream(world, e, def, t, dt) {
  const S = def.scream;
  e.screamT = (e.screamT ?? world.zm.rng.range(2, 5)) - dt;
  if (e.screamT > 0 || !t || Math.hypot(t.x - e.x, t.y - e.y) > 14) return;
  e.screamT = world.zm.rng.range(S.every[0], S.every[1]);
  emitNoise(world, e.x, e.y, 20, 'shriek', e.id);
  world.events.push({ type: 'zscream', id: e.id, x: e.x, y: e.y });
  for (const o of world.entities) if (o.horde && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= S.radius) o.rushUntil = world.time + S.dur;
}
function dropSpot(world, t) {
  const w = t.zstate !== 'in' ? world.zm.windows[t.win] : null;
  return w ? { x: w.ix, y: w.iy } : { x: t.x, y: t.y };
}
function maybeDrop(world, x, y) {
  const zm = world.zm;
  if (zm.dogs || zm.ot || zm.dropsRound >= ZM.dropsPerRound || zm.rng.float() >= ZM.drop) return;
  zm.dropsRound++;
  addDrop(world, dropKind(zm.rng), x, y);
}
function dropKind(rng) {
  const w = (k) => ZM.dropW[k] ?? 1;
  let x = rng.float() * DROP_KINDS.reduce((s, k) => s + w(k), 0);
  for (const k of DROP_KINDS) if ((x -= w(k)) < 0) return k;
  return DROP_KINDS[0];
}
export function addDrop(world, kind, x, y) {
  world.zm.drops.push({ kind, x, y, t: ZM.dropLife });
  world.events.push({ type: 'zdrop', kind, x, y });
}
function updateDrops(world, dt) {
  const zm = world.zm;
  for (let i = zm.drops.length - 1; i >= 0; i--) {
    const d = zm.drops[i];
    d.t -= dt;
    const by = world.players.find((p) => standing(p) && Math.hypot(p.x - d.x, p.y - d.y) <= 0.9);
    if (by && d.kind === 'tbolt' && !boltHome(world)) {
      if (d.t <= 0) zm.drops.splice(i, 1);
    } else if (by) {
      zm.drops.splice(i, 1);
      if (zm.train && TDROP_KINDS.includes(d.kind)) pickTrainDrop(world, d, by);
      else pickDrop(world, d.kind, by);
    } else if (d.t <= 0) zm.drops.splice(i, 1);
  }
}
function pickDrop(world, kind, by) {
  const zm = world.zm;
  const live = world.players.filter((p) => !p.dead && !p.result);
  if (kind === 'ammo') {
    for (const p of live) {
      for (const w of p.weapons) {
        if (!w) continue;
        w.mag = fullMag(w);
        fillAmmo(world, p, w.id);
      }
      while (p.inv.reduce((s, it) => s + (it.id === 'throw_frag' ? it.n : 0), 0) < ZM.grenadesMax) giveGrenade(world, p);
      if (p.hasDecoy) {
        const have = p.inv.reduce((s, it) => s + (it.id === 'throw_decoy' ? it.n : 0), 0);
        if (have < DECOYS) p.inv.push(...stacks(world, 'throw_decoy', DECOYS - have));
      }
    }
  } else if (kind === 'insta') zm.insta = ZM.powerTime;
  else if (kind === 'double') zm.double = ZM.powerTime;
  else if (kind === 'nuke') {
    for (const e of world.entities.slice()) {
      if (!e.horde || e.dead || e.despawn || e.zboss) continue;
      if (e.vest > 0) e.vest = 0;
      dealDamage(world, e, e.hp + 1, { ...NUKE, x: e.x, y: e.y }, NUKE_DEF);
    }
    for (const p of live) addPoints(world, p, ZM.nukePts);
  } else if (kind === 'carpenter') {
    for (const w of zm.windows) world.map.setBlock(w.x, w.y, B.BOARDS_6);
    for (const p of live) addPoints(world, p, ZM.carpenterPts);
  }
  world.events.push({ type: 'zpickup', kind, by: by.id });
}
export function zombieTargetAt(world, p, x, y, b) {
  const zm = world.zm;
  const lamp = zm?.ot?.lamp;
  if (lamp && lamp.cx === x && lamp.cy === y) return { kind: 'zlamp', x, y };
  const slot = zm?.train ? turretSpots(layOf(world)).findIndex((s) => s && (s.use ? x === s.use.x && y === s.use.y : x === Math.floor(s.x) && y === Math.floor(s.y))) : -1;
  if (slot >= 0) {
    const k = trainTurret(world, slot);
    return { kind: 'tturret', slot, x, y, ...turretAction(world, slot), built: Boolean(k), off: Boolean(k?.off), lv: k ? turretLevel(k) : 0, ammo: k?.ammo ?? (slot ? 0 : world.zm.train.turretAmmo ?? 0), parts: zm.train.run.parts ?? 0, tammo: zm.train.run.tammo ?? 0, shells: zm.train.run.shells ?? 0, took: Boolean(p && zm.train.run.racks?.includes(p.name)), mod: k?.mod ?? null, aim: k?.aim ?? 'auto', fuel: k?.fuel ?? 0, teamFuel: Math.round((zm.train.run.fuel ?? 0) * 10) / 10, spec: tspecOf(world, k) };
  }
  if (zm?.train && isBench(x, y, world)) return { kind: 'tbench', x, y };
  if (zm?.train && isMedBed(world, x, y)) return { kind: 'tbed', x, y, hp: p?.hp ?? 0, max: p?.maxHp ?? 100 };
  if (zm?.train && isAmmoRack(world, x, y)) return { kind: 'tammoRack', x, y, took: Boolean(p && zm.train.run.racks?.includes(p.name)) };
  const depot = Boolean(zm?.train && depotAt(zm.train.station) && zm.train.phase !== 'drive');
  if (zm?.train && x === layOf(world).boiler && y >= BOILER.y0 && y <= BOILER.y1 && zm.train.run.boiler !== undefined) {
    if (depot) return { kind: 'tboilup', x, y, lv: zm.train.run.boilerUp ?? 0, cap: boilerUps(zm.train.run), cost: DEPOT.boiler.cost, parts: zm.train.run.parts ?? 0, max: boilerMax(zm.train.run) };
    return { kind: 'tboiler', x, y, hp: zm.train.run.boiler, max: boilerMax(zm.train.run), parts: zm.train.run.parts ?? 0, add: BOILER.repair.hp * (locoOf(zm.train.run).fix ?? 1) };
  }
  if (depot && b >= B.BOARDS_0 && b <= B.BOARDS_6) {
    const w = zm.windows.find((q) => q.x === x && q.y === y);
    if (w && !w.steel) {
      const lv = zm.train.run.winLv?.[w.wi] ?? 0;
      const R = zm.train.run;
      const top = lv >= DEPOT.win.tear.length - 1;
      return { kind: 'twinup', x, y, wi: w.wi, lv, cost: top ? WINX.cost : DEPOT.win.cost[lv] ?? 0, parts: R.parts ?? 0, steel: top ? WINX.steel : DEPOT.win.steel[lv] ?? 0, has: R.steel ?? 0, fin: R.winX?.[w.wi] ? 1 : 0, ok: (R.seg ?? 1) >= WINX.seg, br: WINX.kinds.indexOf(cleanWinBr(R.winBr)) };
    }
  }
  if (zm?.train?.rwd) {
    const C = REWARD_CAR;
    if (x >= C.x && x < C.x + C.w && y >= C.y && y < C.y + C.h) return { kind: 'trwd', x, y, open: zm.train.rwd.open, k: zm.train.rwd.k };
  }
  if (zm?.train) {
    const C = cabTools(world);
    if (x === C.horn.x && y === C.horn.y && hasLup(zm.train.run, 'horn')) return { kind: 'thorn', x, y, wait: hornWait(world), calm: hornCalm(world) };
    if (x === C.vent.x && y === C.vent.y && hasLup(zm.train.run, 'vent')) return { kind: 'tvent', x, y, wait: ventWait(world), fuel: Math.round((zm.train.run.fuel ?? 0) * 10) / 10 };
  }
  if (zm?.train && x === layOf(world).gapC && AISLE.includes(y) && zm.train.run.boiler !== undefined) return { kind: 'tcabdoor', x, y, hp: Math.round(cabDoorHp(world)), max: CABDOOR.hp, cost: CABDOOR.cost, parts: zm.train.run.parts ?? 0 };
  if (zm?.train && x === LEVER.x && y === LEVER.y) return { kind: 'tlever', x, y, drive: zm.train.phase === 'drive', gear: zm.train.drive?.gear ?? 1, crawl: Boolean(zm.train.drive?.crawl), horde: Boolean(zm.train.drive?.horde) && !locoOf(zm.train.run).plow };
  if (b >= B.BOARDS_0 && b <= B.BOARDS_6) {
    const w = zm?.train ? zm.windows.find((q) => q.x === x && q.y === y) : null;
    const sp = w ? spikeInfo(world, w) : null;
    return { kind: 'zwindow', x, y, boards: b - B.BOARDS_0, steel: Boolean(w?.steel), ...(w ? { spike: sp.left, spikeAct: sp.act, parts: zm.train.run.parts ?? 0 } : {}) };
  }
  if (b === B.WALLBUY) {
    const i = WALL_BUYS.findIndex((g) => g.x === x && g.y === y);
    if (i < 0) return null;
    const wb = WALL_BUYS[i];
    const held = p.weapons.find((w) => w && w.id === wb.weapon);
    return { kind: 'zbuy', i, x, y, weapon: wb.weapon, price: wallPrice(wb, held), has: Boolean(held) };
  }
  if (b === B.TURRETBOX) return { kind: 'zturret', tkind: 'mg', x, y, price: TURRET_PRICE, has: (p.zturret ?? 0) > 0, placed: (zm?.turrets ?? []).some((k) => k.owner === p.id && (k.kind ?? 'mg') === 'mg') };
  if (b === B.FLAMEBOX) return { kind: 'zturret', tkind: 'flame', x, y, price: FLAME_PRICE, has: (p.zturret ?? 0) > 0, placed: (zm?.turrets ?? []).some((k) => k.owner === p.id && k.kind === 'flame') };
  if (b === B.TRAP) {
    const i = TRAPS.findIndex((k) => k.x === x && k.y === y);
    if (i < 0 || !zm) return null;
    const t = zm.traps?.[i] ?? { left: 0, coolLeft: 0 };
    const open = Boolean(zm.doors[BUY_DOORS.findIndex((d) => d.id === TRAPS[i].door)]);
    return { kind: 'ztrap', i, x, y, trap: TRAPS[i].kind, price: TRAP.price, open, power: Boolean(zm.power), left: t.left, cool: t.coolLeft };
  }
  if (b === B.PAP) {
    const cw = p.slot === 0 || p.slot === 1 ? p.weapons[p.slot] : null;
    const lv = cw ? papLevel(cw) : 0;
    return { kind: 'zpap', x, y, level: lv, price: PAP_PRICES[lv] ?? 0, weapon: cw ? cw.id : null, done: lv >= PAP.length, power: Boolean(zm?.power) };
  }
  if (b === B.BUYDOOR) {
    const d = BUY_DOORS.find((k) => k.cells.some((c) => c.x === x && c.y === y));
    if (!d) return null;
    const other = d.areas.find((a) => !zm?.areas[a]) ?? d.areas[1];
    return { kind: 'zdoor', door: d.id, x, y, price: d.price, area: AREAS[other].name };
  }
  if (b === B.PERK) {
    const k = PERK_SPOTS.find((s) => s.x === x && s.y === y);
    if (!k) return null;
    return { kind: 'zperk', x, y, perk: k.perk, price: perkPrice(world, k.perk), has: (p.perks ?? []).includes(k.perk), power: Boolean(zm?.power) || (k.perk === 'revive' && !(zm?.dark > 0)) };
  }
  if (b === B.GENERATOR) return { kind: 'zpower', x, y, on: Boolean(zm?.power), dark: zm?.dark ?? 0 };
  if (b === B.AMMOBOX) {
    const cw = p.slot === 0 || p.slot === 1 ? p.weapons[p.slot] : null;
    return { kind: 'zammo', x, y, weapon: cw ? cw.id : null, price: cw ? ammoBoxPrice(cw.id, cw.pap) : 0, used: (p.zammoRound ?? -1) === (zm?.round ?? 0) };
  }
  if (b === B.MYSTERYBOX) {
    const r = zm?.box.roll;
    return { kind: 'zbox', x, y, price: BOX_PRICE, rolling: Boolean(r), mine: Boolean(r) && r.owner === p.id, ready: Boolean(r) && r.t >= rollTime(r) && !r.teddy, weapon: r && r.t >= rollTime(r) ? r.weapon : null, signing: Boolean(r) && rollTime(r) > ZM.boxRoll };
  }
  return null;
}
export function zombiesLeft(world) {
  const zm = world.zm;
  if (!zm || zm.state !== 'active') return 0;
  if (world.mirror) return zm.left ?? 0;
  if (zm.sp === 'horde') return aliveCount(world);
  return zm.toSpawn + aliveCount(world) + (zm.bossPending ? 1 : 0);
}
export function testZombie(world, type, x, y) {
  const zm = world.zm;
  if (!zm || !Object.hasOwn(HP_MUL, type)) return null;
  const r = Math.max(1, zm.round);
  const e = addEntity(world, combatant(makeBeast(type, { x, y, angle: 0 }, zm.rng)));
  const hp = typeHp(world, type, r);
  Object.assign(e, { horde: true, hp, maxHp: hp, lastHp: hp, dmg: DMG[type], zstate: 'in', win: -1, groanT: zm.rng.range(1, 6), prog: { x, y, t: world.time } });
  traits(e, type);
  e.speed = e.baseSpeed = speedFor(type, zm.rng, r);
  return e;
}
export function testPap(world, p) {
  const cw = p.slot === 0 || p.slot === 1 ? p.weapons[p.slot] : null;
  if (!cw) return '手上要拿著槍';
  const lv = papLevel(cw);
  if (lv >= PAP.length) return '這把已經強化到最高了';
  cw.pap = lv + 1;
  cw.mag = fullMag(cw);
  if (p.reloadSlot === p.slot) p.reloadT = 0;
  fillAmmo(world, p, cw.id);
  world.events.push({ type: 'zpap', id: p.id, weapon: cw.id, level: lv + 1 });
  return null;
}
export function skipToRound(world, r) {
  const zm = world.zm;
  for (const e of world.entities) if (e.horde && !e.dead) e.despawn = true;
  zm.round = r - 1;
  zm.state = 'break';
  zm.timer = 0;
}
