
import { B } from '../../src/sim/tiles.js';
import { LIGHT, VISION } from '../../src/config.js';
import { AID } from '../../src/sim/trader.js';
import './fitems.js';
import { WEAPONS } from '../../src/data/items.js';
export const DT = 1 / 60;
export const WALL_H = 2.8;
export const SEWER_H = 4.2;
export const DOOR_H = 2.1;
export const DOORS = {
  jamb: 0.06, pin: 0.085, deep: 0.1, thick: 0.05, stop: 0.035, single: 0.853, pair: 0.914, near: 16,
  open: (88 * Math.PI) / 180, stiff: 13, damp: 0.85, tap: 0.22, hold: 1.1, latch: 0.3, ajar: 0.3, slow: 0.85, back: 1.2,
};
export const TREE_H = 7;
export const STACKS = {
  tower: {
    floor: 4.2, door: [[14, 23], [15, 23]], x: 26, edge: 5, dir: -1, run: 3,
    fix: [
      { move: [[28, 1, 24, 1], [26, 3, 22, 1], [24, 5, 28, 5]], fill: [[25, 1, 25, 4, '#']] },
      { fill: [[23, 3, 23, 3, '#'], [24, 1, 25, 4, '#']] },
      { fill: [[24, 1, 25, 4, '#']] },
      { move: [[25, 3, 21, 3], [26, 3, 22, 3], [25, 4, 21, 4], [26, 4, 22, 4]], fill: [[25, 1, 25, 4, '#']] },
    ],
  },
  police: {
    floor: 3.6, door: [[9, 14], [10, 14]], x: 16, edge: 6, dir: -1, run: 4,
    fix: [{ move: [[17, 1, 13, 1], [15, 4, 13, 4]], fill: [[14, 3, 14, 3, '#'], [15, 1, 15, 4, '#']] }, { fill: [[14, 3, 14, 3, '#'], [15, 1, 15, 4, '#']] }],
  },
  mall: {
    floor: 4.4, door: [[14, 21], [15, 21]], x: 16, edge: 5, dir: -1, run: 3,
    fix: [{ fill: [[15, 1, 15, 3, '#'], [19, 1, 20, 3, '#']] }, { fill: [[15, 1, 15, 3, '#'], [19, 1, 20, 3, '#']] }],
  },
  hospital: {
    floor: 3.7, door: [[0, 10], [0, 11]], x: 26, edge: 5, dir: -1, run: 3, shut: [[0, 0, 5, 6]],
    fix: [{ move: [[25, 1, 23, 1], [27, 5, 28, 5]], fill: [[25, 1, 25, 4, '#']] }, { move: [[27, 4, 23, 1]], fill: [[25, 1, 25, 5, '#'], [24, 5, 24, 5, 'D'], [26, 5, 26, 5, '.'], [28, 5, 28, 5, '.']] }],
  },
  teaching: {
    floor: 3.7, door: [[12, 15], [13, 15]], x: 22, edge: 6, dir: -1, run: 4,
    fix: [0, 1].map(() => ({ move: [[23, 1, 20, 1], [21, 3, 20, 3]], fill: [[21, 1, 21, 5, '#'], [19, 5, 19, 5, 'D']] })),
  },
  psych: { floor: 3.7, door: [[11, 0], [12, 0]], x: 20, edge: 4, dir: 1, run: 4, fix: [{}, { fill: [[19, 4, 19, 8, '#']] }] },
};
export const CLIMB = { cross: 1.7, faint: 3, trail: 12, near: 7, soon: 16, inner: 20 };
const TABLE = (z0, z1) => [[z0, z1, true, true, [0, 0.02, 1, 0.98]], ...[[0.02, 0.08], [0.86, 0.08], [0.02, 0.8], [0.86, 0.8]].map(([a, b]) => [0, z0, true, true, [a, b, a + 0.12, b + 0.12]])];
export const ZOMB = { sill: 0.92, head: 2.12, climb: { zombie: 1.2, runner: 0.7, crawler: 1.6, bloater: 1.5, spitter: 1.2, armored: 1.4, screamer: 0.9, tank: 1.8, jumper: 0.6, grabber: 1, shade: 0.8, snagger: 1.1, fireman: 1.3 }, perch: [0.5, 1.0], short: 0.75, hang: 0.3, drop: 0.35,
  watch: 2.5,
  near: 9, marks: 6,
  bear: 2.2,
  vanish: 0.14,
  ghost: [[6, 0.1], [2.5, 0.36]],
  mist: 0.62,
  mistCol: [0.05, 0.056, 0.062], gloom: 0.3,
};
const box = (h, bullet = true, sight = true, q) => ({ parts: [[0, h, bullet, sight, q]] });
export const TOWER = { muzzle: 0.93, flame: 0.85, slump: 0.6 };
export const SOLIDS = {
  [B.WALL]: box(WALL_H),
  [B.WINDOW]: { parts: [[0, 1, true, true], [2, WALL_H, true, true]] },
  [B.DOOR]: { parts: [[0, DOOR_H, false, true], [DOOR_H, WALL_H, true, true]] },
  [B.DOOR_OPEN]: { parts: [[DOOR_H, WALL_H, true, true]] },
  [B.LOCKED]: box(WALL_H),
  [B.TREE]: box(TREE_H),
  [B.BUSH]: box(1.85, false, true),
  [B.ROCK]: box(1.87),
  [B.FENCE]: box(1.2, false, false),
  [B.CRATE]: box(1),
  [B.CABINET]: box(1.42, false, false, [0.05, 0.09, 0.95, 0.91]),
  [B.MEDBOX]: box(1.4, false, false, [0.08, 0.12, 0.92, 0.88]),
  [B.GUNBOX]: box(0.69, true, true, [0.02, 0.14, 0.98, 0.86]),
  [B.SAFE]: box(0.95, true, true, [0.1, 0.09, 0.9, 0.88]),
  [B.GENERATOR]: { parts: [[0, 0.12, true, true, [0, 0.08, 1, 0.92]], [0.12, 1.1, true, true, [0.05, 0.11, 0.95, 0.88]], [1.1, 1.32, true, true, [0.72, 0.4, 0.8, 0.48]]] },
  [B.STASH]: box(0.28, false, false, [0.28, 0.2, 0.72, 0.8]),
  [B.BARRIER]: box(0.94),
  [B.BARRIER_DMG]: box(0.94),
  [B.WRECK]: box(1.88),
  [B.RELOADER]: { parts: TABLE(0.6, 0.92) },
  [B.CAVE]: box(WALL_H),
  [B.ROOF]: box(20), [B.VOID]: box(20), [B.ENTRANCE]: box(20),
  [B.STAIRS]: box(2, false, false),
  [B.BREAKER]: box(1.8, true, true, [0.08, 0.08, 0.92, 0.92]), [B.BREAKER_ON]: box(1.8, true, true, [0.08, 0.08, 0.92, 0.92]),
  [B.STASHBOX]: box(0.7, true, true, [0, 0.07, 1, 0.93]),
  [B.COUNTER]: { parts: [[0, 0.98, true, true, [0, 0.16, 1, 0.87]], [0.98, 1.05, true, true, [0, 0.06, 1, 0.96]]] },
  [B.BENCH]: { parts: TABLE(0.6, 0.92) },
  [B.MAPTABLE]: { parts: TABLE(0.8, 0.86) },
  [B.BOARD]: box(WALL_H),
  [B.EXIT]: box(WALL_H),
  ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((n) => [B.BOARDS_0 + n, { parts: [[0, ZOMB.sill, true, true], [ZOMB.head, WALL_H, true, true]] }])),
  [B.BUYDOOR]: box(WALL_H), [B.WALLBUY]: box(WALL_H), [B.TRAP]: box(WALL_H),
  [B.MYSTERYBOX]: box(0.78, true, false, [0, 0.12, 1, 0.88]),
  [B.BED]: box(0.62, false, false),
  [B.PERK]: box(1.95, true, false, [0.06, 0.06, 0.94, 0.94]),
  [B.AMMOBOX]: box(0.72, true, false, [0.03, 0.12, 0.97, 0.88]),
  [B.PAP]: box(1.35, true, false, [0, 0.05, 1, 0.95]),
  [B.TURRETBOX]: box(0.8, true, false, [0, 0.08, 1, 0.92]),
  [B.FLAMEBOX]: box(0.8, true, false, [0, 0.08, 1, 0.92]),
};
export const BODY = {
  r: 0.27,
  stand: { eye: 1.62, top: 1.46, head: 1.62 },
  crouch: { eye: 1.05, top: 0.92, head: 1.06 },
  prone: { eye: 0.35, top: 0.32, head: 0.35 },
  headR: 0.16,
  lying: [0.35, 0.7, 1.05, 1.4], lyingR: 0.2, lyingZ: 0.18,
};
export const SHAPES = {
  dog: { four: true, head: [0.52, 0.62], headR: 0.15, half: 0.36, r: 0.19, z: 0.46, eye: 0.62 },
  bear: { four: true, head: [0.98, 1.02], headR: 0.25, half: 0.5, r: 0.47, z: 0.76, eye: 1.05, tuck: [1.85, 0.9, 0.24] },
  zombie: { scale: 1, hunch: [[0.16, 1.6], [0.26, 1.58], [0.31, 1.49]] },
  mistman: { scale: 1.32, hunch: [[0.3, 2.09], [0.43, 2.05], [0.5, 1.92]] },
  director: { scale: 1.04, hunch: [[0.17, 1.66], [0.32, 1.63], [0.38, 1.52]] },
  runner: { scale: 0.96, hunch: [[0.3, 1.5], [0.42, 1.46], [0.5, 1.34]] },
  bloater: { scale: 1.06, girth: 1.5, hunch: [[-0.04, 1.7], [0.1, 1.72], [0.17, 1.66]] },
  spitter: { scale: 1, hunch: [[0.21, 1.59], [0.29, 1.57], [0.35, 1.51]], acts: { spit: [-0.12, 1.56] } },
  armored: { scale: 1.05, hunch: [[0.09, 1.69], [0.16, 1.69], [0.22, 1.63]] },
  screamer: { scale: 1.03, hunch: [[0.05, 1.65], [0.09, 1.66], [0.16, 1.61]], acts: { scream: [-0.25, 1.58] } },
  tank: { scale: 1.3, girth: 1.2, hunch: [[0.13, 2.08], [0.35, 2.05], [0.42, 1.96]] },
  jumper: { scale: 1, hunch: [[0.35, 1.52], [0.52, 1.36], [0.57, 1.27]], acts: { coil: [0.59, 0.84], leap: [0.69, 1.33], land: [0.71, 1.12] } },
  grabber: { scale: 1.06, hunch: [[0.24, 1.68], [0.32, 1.67], [0.38, 1.6]], acts: { reach: [0.19, 1.7], hug: [0.48, 1.59] } },
  shade: { scale: 1.02, hunch: [[0.09, 1.64], [0.28, 1.61], [0.34, 1.55]] },
  snagger: { scale: 1.07, hunch: [[0.13, 1.72], [0.24, 1.71], [0.3, 1.64]], acts: { aim: [0.08, 1.73], throw: [0.51, 1.59], pull: [0.03, 1.73] } },
  fireman: { scale: 1.05, hunch: [[0.09, 1.69], [0.17, 1.69], [0.24, 1.63]] },
  butcher: { scale: 1.3, girth: 1.25, hunch: [[0.05, 2.09], [0.18, 2.09], [0.26, 2.02]] },
  plague: { scale: 1.16, girth: 1.1, hunch: [[0.1, 1.86], [0.22, 1.85], [0.29, 1.78]], acts: { spit: [-0.26, 1.79] } },
  summoner: { scale: 1.14, girth: 1.1, hunch: [[-0.01, 1.83], [0.04, 1.85], [0.11, 1.79]], acts: { cast: [-0.16, 1.81] } },
  giant: { scale: 1.5, girth: 1.3, hunch: [[0.14, 2.41], [0.39, 2.36], [0.48, 2.26]], acts: { stomp: [0.07, 2.4] } },
  stitch: { scale: 1.38, girth: 1.3, hunch: [[0.19, 2.21], [0.4, 2.17], [0.48, 2.08]] },
  stitchling: { scale: 1.02, girth: 1.1, hunch: [[0.25, 1.61], [0.42, 1.56], [0.47, 1.48]] },
  burner: { scale: 1.34, girth: 1.2, hunch: [[0.09, 2.15], [0.23, 2.15], [0.31, 2.07]], acts: { spit: [-0.32, 2.07] } },
  warden: { scale: 1.12, hunch: [[0.05, 1.8], [0.2, 1.79], [0.26, 1.73]], acts: { cast: [-0.01, 1.79] } },
  mistmother: { scale: 1.48, girth: 1.1, hunch: [[0.02, 2.38], [0.14, 2.4], [0.23, 2.32]], acts: { howl: [-0.44, 2.24], cast: [-0.13, 2.36] } },
  aiwang: { scale: 1.34, girth: 1.15, hunch: [[0, 2.15], [-0.05, 2.16], [0.04, 2.1]], acts: { present: [-0.26, 2.11] } },
  ot_ccw: { scale: 1, hunch: [[0.06, 1.61], [0.11, 1.61], [0.17, 1.56]], acts: { coil: [0.25, 1.4], leap: [0.68, 1.33], land: [0.35, 1.56] } },
  ot_cto: { scale: 1.02, hunch: [[0.06, 1.64], [0.11, 1.64], [0.17, 1.59]], acts: { coil: [0.26, 1.42], leap: [0.7, 1.36], land: [0.36, 1.59] } },
  ot_maran: { scale: 1, hunch: [[0.06, 1.6], [0.11, 1.61], [0.17, 1.56]], acts: { coil: [0.25, 1.39], leap: [0.68, 1.33], land: [0.35, 1.55] } },
  ot_sch: { scale: 0.98, hunch: [[0.06, 1.57], [0.1, 1.58], [0.16, 1.53]], acts: { coil: [0.25, 1.37], leap: [0.67, 1.31], land: [0.35, 1.52] } },
  ot_zhu: { scale: 1, hunch: [[0.06, 1.61], [0.11, 1.61], [0.17, 1.56]], acts: { coil: [0.25, 1.4], leap: [0.68, 1.33], land: [0.35, 1.56] } },
  ot_boss: { scale: 1.06, girth: 1.1, hunch: [[0.07, 1.7], [0.11, 1.71], [0.17, 1.65]], acts: { coil: [0.26, 1.48], leap: [0.72, 1.42], land: [0.37, 1.65] } },
  patient: { scale: 0.97, hunch: [[0.23, 1.54], [0.32, 1.51], [0.36, 1.42]] },
  sewerhunter: { scale: 0.96, hunch: [[0.33, 1.49], [0.52, 1.3], [0.55, 1.21]], tuck: [1.15, 0.3, 0] },
  sewerpouncer: { scale: 1, hunch: [[0.42, 1.43], [0.55, 1.22], [0.6, 1.12]], coil: [0.6, 0.6], tuck: [1.2, 0.36, 0] },
  sewerlurker: { scale: 1.12, hunch: [[0.11, 1.81], [0.35, 1.76], [0.4, 1.65]] },
  mutant: null,
  sewerboss: null,
};
const bigger = (S, k) => ({ four: true, size: k, head: S.head.map((v) => v * k), headR: S.headR * k, half: S.half * k, r: S.r * k, z: S.z * k, eye: S.eye * k, tuck: S.tuck.map((v) => v * k) });
SHAPES.mutant = bigger(SHAPES.bear, 1);
SHAPES.sewerboss = { ...bigger(SHAPES.bear, 2.1), tuck: [3.9, 1.9, -0.3], wide: 0.3 };
export const PLACES = ['forest', 'mine', 'city'];
export const SHOVE = 9;
export const FREE_KIT = {
  weapons: [{ id: AID.gun, mag: Math.min(WEAPONS[AID.gun].mag, AID.rounds), ammoId: AID.ammo }, null],
  melee: { id: 'melee_knife' }, armor: null, helmet: null, backpack: null, secure: [],
  inv: [{ id: AID.ammo, n: AID.rounds - WEAPONS[AID.gun].mag }, { id: AID.med, n: AID.meds }, { id: AID.splint, n: AID.splints }],
};
export const MATE = { blade: [0.56, 0.05], med: [0.52, -0.1], arm: 1.75, idle: [0.13, 0.4, 0.27], rest: [0.3, 0.76, 0.16], mouth: [0.27, 0.02], fore: 0.26, swap: { put: 0.34, grab: 0.24, left: 0.45, hurry: 1.7, drop: 0.3 }, elbow: 9 };
export const MED = { slow: [0.16, 0.2, 0.16], fast: [0.07, 0.07, 0.14], drop: 0.36, turns: 5 };
export const HURL = { ready: 0.46, leave: 0.11, end: 0.34, cue: { pin: 0.19, light: 0.01 }, hand: [0.09, 0.11, 0.14], fly: [1.9, 1.5], trail: 3.2, hop: [[0.3, 0.2], [0.48, 0.06]], foe: [0.3, 0.3] };
export const BALL = { speed: 18.5, g: 16, up: 0.21, low: 0.1, out: 0.35, r: 0.05, floor: [0.4, 0.6], wall: [0.5, 0.8], settle: 0.9, drag: 7, stop: 0.3, slide: 4, soft: 1.2, most: 12, lay: 0.15 };
export const SHELL = { big: 2.1, out: 0.9, side: 0.16, low: 0.16, lob: 0.04, arc: [0.1, 4], top: 2.6, puff: [0.2, 0.06, 1.9, 1.5, 0.3], clear: 11, tail: 2.2 };
export const DOWN = { stow: 0.14, hands: 0.5, up: 0.28, kneel: 0.34, dip: 0.55, jolt: 2.6, roll: 0.13, stride: 0.95, look: [0.7, 1.15, 2.1, 2.6], press: [0.62, 0.74], pair: 2, shot: 0.7 };
export const NIGHT = {
  range: VISION.range, cone: VISION.coneDeg, aimRange: VISION.aimRange, aimCone: VISION.aimConeDeg,
  keep: [0.92, LIGHT.edgeKeep],
  fade: 1.45,
  soft: 14, edge: 0.12,
  flash: 0.05,
  core: { cone: [40, 24], soft: 6, bright: 2.1 }, spill: 0.32,
  mates: { most: 3, bright: 2.2, far: 45, lens: [0.07, 7] },
};
export const FOES = ['scav', 'merc', 'boss', 'sniper', 'dog', 'zombie', 'mistman', 'foreman', 'bear',
  'elite', 'commander', 'sniperboss', 'director', 'patient', 'mutant', 'sewerhunter', 'sewerpouncer', 'sewerlurker', 'sewerboss'];
export const HORDE = ['runner', 'crawler', 'bloater', 'spitter', 'armored', 'screamer', 'tank', 'jumper', 'grabber', 'shade', 'snagger', 'fireman'];
export const OT_PITCH = { aiwang: 92, ot_ccw: 130, ot_cto: 108, ot_maran: 104, ot_sch: 126, ot_zhu: 114, ot_boss: 98 };
export const OFFICE = ['aiwang', 'ot_ccw', 'ot_cto', 'ot_maran', 'ot_sch', 'ot_zhu', 'ot_boss'];
export const BOSSES = ['butcher', 'plague', 'summoner', 'giant', 'stitch', 'stitchling', 'burner', 'warden', 'mistmother'];
export const TEST = { pass: 0x72a6b987, hall: { x: 3, y: 3, w: 24, h: 16 }, range: { x0: 27, y0: 1, x1: 54, y1: 17 }, dummy: [50.5, 7], day: 0.8, again: 1.5 };
export const SCHOOL = {
  lock: 'school', targets: [[13.5, 4.5], [17.5, 9.5], [21, 6.5]], hits: 3, ammo: 48, low: 12, cut: 70, floor: 20, day: 0.3, again: 1.5,
  brief: [['calm', 5, 0, 0], ['white', 7, 0.06, 0.32], ['yellow', 7, 0.4, 0.92], ['red', 6, 1, 1]], keep: 2.2,
  foe: { gun: 'pistol_old', hp: 60 },
  loot: { crate: [['loot_can', 1], ['loot_lighter', 1], ['ammo_9mm', 20]], cabinet: [['loot_spoon', 1], ['loot_cigs', 2]], medbox: [['med_bandage', 3]] },
};
export const RANGE = { at: [23.5, 12.5], marks: [5, 10, 15, 20] };
export const HOME = {
  lamps: [[3.5, 3.5], [10.5, 4.2], [14.5, 4.2], [21.5, 3.5], [4.5, 8], [11.5, 8], [18.5, 8], [23.5, 8], [4.5, 13], [10, 13], [15.5, 13], [22.2, 12.5]],
  fade: 0.055, dark: 0.5, torch: 0.22, lampH: 2.35,
  view: 45,
  exitAt: -0.25,
  bed: [5, 1],
  start: { bed: [4.4, 1.9, 0.9], door: [22.4, 8, Math.PI] },
};
export const STEP = {
  takes: 6,
  sound: [['grass', 1, 0.75], ['dirt', 1, 0.85], ['gravel', 1, 1.1], ['wood', 1, 1], ['hard', 1, 1], ['water', 1, 1.15], ['gravel', 1.08, 1.1], ['wood', 0.86, 1.3], ['hard', 0.94, 0.95]],
  mine: { prone: [0.07, 1100], crouch: [0.13, 2400], walk: [0.34, 7000], run: [0.62, 14000] },
  other: 0.95,
  creak: { [7]: 0.45, [3]: 0.12 },
};
export const FX = {
  boomfar: [2, 3.4], head: [3, 0.88], plate: [2, 0.66], open: [2, 0.4], shut: [2, 0.29], swing: [3, 0.6],
  moan: [3, 0.95], growl: [3, 0.87], whine: [2, 1.5],
  boom: [2, 2.5], wall: [3, 0.33], zfound: [3, 0.78], zdead: [3, 1.55],
  bare: [3, 0.42], vest: [3, 0.4], stop: [3, 0.62], stab: [3, 0.32], bark: [3, 0.52],
  bigsw: [3, 0.6], bighit: [3, 0.58], axesw: [3, 0.46], axehit: [3, 0.58], wrenchsw: [3, 0.55], wrenchhit: [3, 1.15],
  ritualsw: [3, 0.6], ritualhit: [3, 0.32], fastsw: [3, 0.67], fasthit: [3, 0.46], plasticsw: [3, 0.5], plastichit: [3, 0.85],
  bearidle: [2, 0.93], bearalert: [2, 0.84], beardeath: [1, 1.7], mistidle: [2, 0.37], mistalert: [2, 0.59], mistdeath: [1, 0.96],
  runneridle: [2, 1], runneralert: [2, 0.68], runnerdeath: [1, 1.2], jumpidle: [2, 0.88], jumpalert: [2, 0.89], jumpdeath: [1, 0.93],
  grabidle: [2, 0.95], grabalert: [2, 1.6], grabdeath: [1, 1.4], crawlidle: [2, 1.2], crawlalert: [2, 1.4], crawldeath: [1, 0.95],
  bloatidle: [2, 0.46], bloatalert: [2, 0.73], bloatdeath: [1, 0.66], spitidle: [2, 0.49], spitalert: [2, 0.93], spitdeath: [1, 0.62],
  screamidle: [2, 0.51], screamalert: [2, 0.55], screamdeath: [1, 0.85],
  tankidle: [2, 1.3], tankalert: [2, 1.4], tankdeath: [1, 1.6],
  pin: [3, 0.25], light: [1, 0.3], toss: [3, 0.38], bounce: [3, 0.4],
  brass: [3, 0.29], hull: [3, 0.32], crackby: [3, 0.34], flyby: [3, 0.37],
  horn: [1, 0.38], shiphorn: [1, 0.55], heli: [1, 1], boat: [1, 1],
};
export const BLADES = {
  melee_machete: 'big', melee_kukri: 'big', melee_bowie: 'big', melee_axe: 'axe', melee_wrench: 'wrench', melee_ritual: 'ritual',
  melee_butterfly: 'fast', melee_karambit: 'fast', melee_shadow: 'fast', melee_butter: 'plastic',
};
export const PELLETS = { gap: 0.04, wall: 3 };
export const BOOM_FAR = 30;
const call = (g) => ({ idle: `${g}idle`, alert: `${g}alert`, death: `${g}death` });
const MOAN = { idle: 'moan', alert: 'zfound', death: 'zdead' };
export const CALLS = {
  zombie: MOAN, armored: { ...MOAN, lp: 900 }, dog: { bark: 'bark', alert: 'growl', death: 'whine' },
  bear: call('bear'), mistman: call('mist'), runner: call('runner'), jumper: call('jump'), grabber: call('grab'), crawler: call('crawl'), bloater: call('bloat'), spitter: call('spit'), screamer: call('scream'), tank: call('tank'),
};
export const RIPPLE = {
  max: 24, fuzz: 0.1, step: 0.7, life: 1.2, height: 0.9, edge: 34,
  loud: ['gun', 'shout', 'shriek', 'bark', 'explosion', 'roar'],
  color: {
    step: '#cfc8b8', gun: '#f0a040', shout: '#e05a4a', door: '#c9a870', impact: '#f0d080', reload: '#aaaaaa', search: '#beaa82', swing: '#c8c8c8', whistle: '#f0f0c8', generator: '#f0c850',
    meleeHit: '#e06e5a', explosion: '#ff963c', smoke: '#c8c8c8',
  },
};
export const TUNE = {
  sens: 1,
  fov: 80,
  view: 130,
  headMul: 1,
  recoil: 1,
  enemyAim: 1,
  bright: 1,
  steps: 1,
  volume: 70,
  ambience: 60,
  music: 30,
  ripples: 1,
  numbers: 1,
  shake: 1,
  gore: 1,
  raw: 1,
  guide: 1,
  spot: 1,
};
export const TUNE_INFO = {
  sens: [0.2, 3, 0.1, '滑鼠靈敏度'],
  fov: [60, 110, 5, '視角（度）'],
  view: [60, 200, 10, '看多遠（公尺）'],
  headMul: [0.5, 3, 0.25, '爆頭傷害倍率'],
  recoil: [0, 2, 0.1, '後座力'],
  enemyAim: [0.5, 3, 0.1, '敵人的誤差'],
  bright: [0.5, 2.5, 0.1, '亮度'],
  steps: [0.5, 2, 0.1, '敵人的腳步聲'],
  volume: [0, 100, 5, '音量'],
  ambience: [0, 100, 5, '背景音'],
  music: [0, 100, 5, '配樂'],
  ripples: [0, 1, 1, '聲音提示'],
  numbers: [0, 1, 1, '傷害數字'],
  shake: [0, 1, 1, '鏡頭晃動'],
  gore: [0, 1, 1, '血和斷肢'],
  raw: [0, 1, 1, '滑鼠原始訊號'],
  guide: [0, 1, 1, '新手指引'],
  spot: [0, 1, 1, '新手的聚光燈'],
};
export const TIP = { show: 7, read: 2.5, rest: 1.5, scan: 0.25, look: 35, hot: 4 };
export const SPOT = { dim: 0.62, hold: 3.2, fade: 0.7, zoom: 0.45, look: 14, reach: 2.4, min: 64, most: 0.7, edge: 64, pad: 9, scan: 0.25, calm: 4, near: 40, heed: 0.2, brief: 15, back: 40 };
export const HIT = { mark: { block: 0.22, hit: 0.28, head: 0.4, kill: 0.6 }, pop: 0.7, ear: 0.42, flinch: [0.55, 1 / 45, 1.7, 0.45], lean: [290, 230], snap: 620, cap: 520 };
export const MOUSE = { most: 0.5, big: 60, moving: 0.6, burst: 3, agree: 0.3, wait: 250, memory: 40, edge: 0.04, turn: [2.4, 1.1] };
export const QUALITY = {
  high: { name: '高', scale: 1, msaa: 4, near: 42, grass: 46 },
  medium: { name: '中', scale: 0.85, msaa: 2, near: 28, grass: 32 },
  low: { name: '低（內建顯示）', scale: 0.7, msaa: 0, near: 16, grass: 18 },
};
export const GUNPLAY = {
  aimPush: 0.9,
  hip: 0.55, aim: 0.2, pellet: 0.6, bloom: 0.25, move: 0.6,
  speedMul: 4,
  rangeMul: 1.8,
  sniperReach: 130,
  loose: { hip: 1.7, aim: 2.5, pellet: 1.5 },
  share: { hip: { laser: 0.5, grip: 0.25, muzzle: 0.25 }, aim: { sight: 0.5, grip: 0.25, muzzle: 0.25 } }, dotShare: 0.7,
  raritySpread: { common: 1, uncommon: 0.93, rare: 0.86, epic: 0.79, legendary: 0.72 },
  rarityKick: { common: 1, uncommon: 0.92, rare: 0.84, epic: 0.76, legendary: 0.68 },
  proneSpread: 0.67,
  deadeye: 5,
  foeSide: 0.77, foeUp: 0.2,
  zoom: { pistol: 1.25, smg: 1.3, shotgun: 1.2, rifle: 1.5, lmg: 1.4, sniper: 4, bow: 1.6, launcher: 1.2, scope: 4, dot: 1.6 },
  aimTime: 0.18,
};
export const IMPULSE = { cell: 1.6, gas: 24, tesla: 9, nail: 1.3, '9mm': 3.3, 45: 4.6, '556': 5.8, '762': 7.8, 308: 11.6, '12g': 15, bolt: 0.6, '40mm': 17 };
export const GUN_KG = {
  pistol_old: 0.75, pistol_service: 0.85, pistol_revolver: 1, pistol_auto: 0.9, pistol_silenced: 1.15, pistol_45: 1,
  smg_worn: 3.4, smg_compact: 2.4, smg_45: 3.6, smg_silenced: 3.4, smg_rapid: 2.7, smg_sup556: 3.2,
  rifle_ar: 3.8, rifle_556: 3.4, rifle_mil: 3.6, rifle_battle: 4.5, rifle_carbine: 3.9, rifle_silenced: 4.2, rifle_dmr: 5.2, rifle_marksman: 4.6,
  shotgun_pump: 3.3, shotgun_auto: 3.8, shotgun_double: 3.1, shotgun_short: 2.6, shotgun_foreman: 4.2, shotgun_police: 3.4, shotgun_drum: 5.2,
  sniper_bolt: 4.3, sniper_single: 3.2, sniper_mist: 4.6, sniper_heavy: 6.5, sniper_amr: 12.5,
  zw_raygun: 1.2, zw_thunder: 6.5, zw_tesla: 4.6, zw_nail: 2.6, zw_lever: 3.3, zw_drum: 5.4, zw_belt: 9.5, zw_dual: 1.1, zw_amr: 12,
};
export const RECOIL = {
  pistol: { kg: 0.85, flip: 0.6, side: 0.3, drift: 0.05, stay: 0.2, w: 15, push: 0.03 },
  smg: { kg: 3, flip: 0.5, side: 0.55, drift: 0.1, stay: 0.4, w: 22, push: 0.012 },
  rifle: { kg: 3.8, flip: 0.52, side: 0.35, drift: 0.22, stay: 0.45, w: 16, push: 0.03 },
  lmg: { kg: 7.5, flip: 0.6, side: 0.4, drift: 0.12, stay: 0.4, w: 16, push: 0.025 },
  shotgun: { kg: 3.3, flip: 0.95, side: 0.2, drift: 0.08, stay: 0.3, w: 9, push: 0.075 },
  sniper: { kg: 4.3, flip: 1.2, side: 0.15, drift: 0.1, stay: 0.25, w: 8, push: 0.085 },
  bow: { kg: 3.5, flip: 0.5, side: 0.2, drift: 0, stay: 0.2, w: 14, push: 0.01 },
  launcher: { kg: 2.7, flip: 0.75, side: 0.15, drift: 0.05, stay: 0.25, w: 9, push: 0.07 },
  stance: [1, 0.85, 0.5],
  hip: 1.25,
};
export const RELOAD = {
  shell: ['shotgun_pump', 'shotgun_auto', 'shotgun_short', 'shotgun_police', 'zw_lever'], drum: ['pistol_revolver'], hinge: ['shotgun_double', 'sniper_single', 'launcher_40'], string: ['crossbow', 'bow_steel'], belt: ['lmg_556', 'zw_belt'],
  pair: ['zw_dual'],
  cell: ['zw_raygun', 'zw_thunder', 'zw_tesla', 'zw_nail'],
  cycle: ['shotgun_pump', 'shotgun_short', 'shotgun_police', 'sniper_bolt', 'sniper_mist', 'sniper_heavy', 'sniper_amr', 'zw_amr', 'zw_lever'],
};
export const PRESS = { each: { '9mm': 0.6, 45: 0.62, 556: 0.68, 762: 0.72, 308: 0.78, '12g': 0.8 }, out: 0.4, back: 0.5, seat: 0.66 };
export const DRAW = {
  away: 0.17,
  time: { pistol: 0.45, smg: 0.58, rifle: 0.64, lmg: 0.78, shotgun: 0.64, sniper: 0.72, bow: 0.64, launcher: 0.68, melee: 0.42 },
  act: { press: 0.62, press2: 0.8, bolt: 0.62, bolt2: 0.86, slap: 0.72, pump: 0.6, turn: 0.72, tap: 0.56, cover: 0.68, drum: 0.84, break: 0.84, string: 0.72, lever: 0.7, twirl: 0.66 },
  melee: { melee_knife: [0.62, 2.3], melee_machete: [0.95, 3.2], melee_axe: [0.95, 3.8], melee_wrench: [1.3, 4.4], melee_ritual: [1.75, 5.6],
    melee_butterfly: [2, 6.4], melee_karambit: [1.7, 5.4], melee_m9: [1.8, 5.4], melee_skeleton: [1.7, 5.6], melee_flip: [1.7, 5.4], melee_kukri: [1.8, 5.6], melee_bowie: [1.8, 5.6], melee_shadow: [1.7, 5.2],
    melee_butter: [0.8, 2.8], melee_cutter: [0.9, 3], melee_fruit: [0.75, 2.6] },
  look: { mag: 3, drum2: 2.8, tube: 2.4, auto: 2.5, shell: 2.7, break2: 2, belt: 3.4, arrow: 2.6, twin: 3, other: 1.6 },
  show: { rifle_silenced: 3.3, shotgun_foreman: 3.4, sniper_mist: 4.4, rifle_mil: 3.7, smg_sup556: 3.2, bow_steel: 3.7, sniper_amr: 3.8, join: 0.2 },
  mist: { every: 0.09, size: 0.014, a: 0.07, life: 0.7 },
  again: 0.82,
  join: 0.86,
  whip: ['melee_ritual', 'melee_butterfly', 'melee_karambit', 'melee_m9', 'melee_skeleton', 'melee_flip', 'melee_kukri', 'melee_bowie', 'melee_shadow'],
  hurry: 4,
  drop: 0.12,
  hand: { pistol: [0.3, 0.72], other: [-1, 0] },
  guns: {
    pistol_service: ['hip', 'press'], pistol_old: ['hip', 'press2'], pistol_45: ['chest', 'press'], pistol_auto: ['hip', 'tap'], pistol_silenced: ['chest', 'tap'], pistol_revolver: ['hip', 'drum'],
    smg_compact: ['under', 'slap'], smg_worn: ['under', 'bolt2'], smg_45: ['sling', 'tap'], smg_silenced: ['sling', 'slap'], smg_rapid: ['port', 'slap'], smg_sup556: ['under', 'tap'],
    rifle_ar: ['back', 'bolt'], rifle_556: ['sling', 'bolt'], rifle_mil: ['port', 'tap'], rifle_battle: ['back', 'slap'], rifle_silenced: ['back', 'bolt2'], rifle_carbine: ['port', 'bolt2'], rifle_marksman: ['port', 'bolt'], rifle_dmr: ['back', 'tap'],
    lmg_556: ['haul', 'cover'],
    shotgun_pump: ['back', 'pump'], shotgun_police: ['port', 'pump'], shotgun_short: ['under', 'pump'], shotgun_auto: ['under', 'bolt'], shotgun_foreman: ['haul', 'tap'], shotgun_drum: ['haul', 'bolt'], shotgun_double: ['sling', 'break'],
    sniper_bolt: ['back', 'turn'], sniper_mist: ['port', 'turn'], sniper_single: ['back', 'break'], sniper_heavy: ['haul', 'turn'], sniper_amr: ['haul', 'bolt2'],
    crossbow: ['under', 'string'], bow_steel: ['back', 'string'], launcher_40: ['haul', 'break'],
    zw_raygun: ['chest', 'press2'], zw_thunder: ['back', 'cover'], zw_tesla: ['sling', 'bolt2'], zw_nail: ['hip', 'bolt2'], zw_lever: ['port', 'lever'], zw_drum: ['haul', 'slap'], zw_belt: ['sling', 'cover'], zw_dual: ['hip', 'twirl'], zw_amr: ['sling', 'turn'],
  },
};
export const SMOKE = {
  puffs: { pistol: 1, smg: 1, rifle: 1, lmg: 1, shotgun: 3, sniper: 2, bow: 0, launcher: 2 },
  size: 0.02, grow: 2.2, a: 0.06, life: 0.28,
  side: 1.5, up: 0.9,
  aim: 0.45,
};
export const FLASH = { size: { pistol: 0.055, shotgun: 0.11, sniper: 0.11 }, other: 0.075, sup: 0.3, aim: 0.9, glow: 0.7 };
export const GORE = {
  cut: { shotgun: [0.95, 0.45, 0.9], sniper: [0.85, 0, 0.9], rifle: [0.35, 0, 0.12], lmg: [0.4, 0, 0.2], smg: [0.08, 0, 0], pistol: [0.05, 0, 0], bow: [0.1, 0, 0], launcher: [0.6, 0.3, 0.3] },
  near: 9,
  second: 0.3,
  arm: 0.14, elbow: 1.12, hip: 0.82, knee: 0.5,
  hat: 0.7,
  spurt: 1.8,
  pool: [0.62, 7],
  stains: 170,
  gibs: 40,
};
export const MOVES = {
  lean: 0.42, leanRoll: 13, leanTime: 0.16, leanDrop: 0.07, leanProne: 0.55,
  proneSpeed: 0.75, proneTime: 0.75,
  proneSeen: 0.55, proneNotice: 0.65,
};
export const JUMP = { up: 0.5, g: 12, cost: 0.6, spread: 5, vault: { reach: 0.7, high: 1.25, far: 2.7, time: 0.7, cost: 1, lift: 0.62 } };
export const LAMP_OFF = { range: 6, light: 0.24, seen: 0.6 };
export const FOE_POSE = {
  lie: { merc: 0.4, elite: 0.4, boss: 0.25, foreman: 0.25, commander: 0.25 }, far: 13.5, near: 12, lost: 1.2, cd: [5, 9],
  peek: { scav: 0.2, merc: 0.7, elite: 0.7, boss: 0.7, foreman: 0.7, commander: 0.7 }, out: [1.2, 2.2], hide: [0.5, 0.9], times: [1, 2], close: 4, speed: 1.6,
  snipe: { clear: 14, open: 0.65, up: 0.95 },
};
export const SEEK = {
  time: { scav: [18, 22] }, other: [30, 45], miss: [2.5, 6], reach: 18, range: 11, apart: 3.5, stay: [1.6, 3], heed: 0.4,
  sweep: [1.4, 2.6], glass: [9, 14], hike: 60, nodes: 700,
};
export const AWARE = { look: 0.35 };
export const SAY = { voices: 4, cd: 3.5, hurtCd: 2, gap: 0.7, shout: 55, talk: 22, text: 26, calm: ['hear', 'search', 'calm', 'kill'] };
export const WHIZ = 1.8;
export const SPAWN_FIGHT = { id: 'V', name: '村莊外圍（馬上有敵人）', x: 148, y: 130 };
export const AMBIENT = {
  main: 1.21, base: 0.417, music: 0.67, fade: 2.5, combat: 14, near: 30,
  skip: { combat: 8 },
  scene: {
    woods: { crickets: 0.28, wind: 0.35, leaves: 0.04, room: 0 },
    indoor: { crickets: 0.12, wind: 0.105, leaves: 0, room: 0 },
    home: { crickets: 0.05, wind: 0, leaves: 0, room: 0.12 },
    asylum: { wind: 0.16, deep: 0.3, rumble: 0.25, room: 0.06 },
  },
  mine: {
    out: { drips: 0.45, deep: 0.25, rumble: 0.3, gust: 0.18 },
    indoor: { drips: 0.45, deep: 0.25, rumble: 0.3, gust: 0.054 },
    cave: { drips: 0.6, deep: 0.35, rumble: 0.4, gust: 0 },
  },
  city: {
    out: { wind: 0.4, rumble: 0.2 },
    indoor: { wind: 0.1, rumble: 0.12, room: 0.08 },
    subway: { rumble: 0.4, deep: 0.22, drips: 0.12 },
    sewer: { drips: 0.6, deep: 0.35, rumble: 0.3 },
  },
  siren: { first: [10, 30], every: [40, 80] },
  howl: { first: [15, 30], every: [25, 50] },
  clank: { first: [10, 40], every: [30, 60] },
  drip: { first: [2, 2], every: [1.5, 5] },
  settle: { first: [10, 30], every: [25, 55] },
  crow: { first: [8, 20], every: [20, 45] },
  creak: { first: [10, 25], every: [25, 50], home: [20, 40] },
};
export const LOW = { beat: 0.3, half: 0.5, quarter: 0.25 };
export const VISIT = { boat: 26, heli: 14 };
export const MOTOR = { heli: 0.9, boat: 0.5, far: 95, loop: [0.15, 3.45], rec: { heli: 0.45, boat: 0.28 } };
export const PING_UI = { far: 60, hold: 0.22, dead: 24, max: 3 };
export const NUMBERS = { max: 24, join: 0.12, life: 0.9, crit: 1.3, up: 34 };
export const TRACER = { bright: 1.15, long: 4.2, bolt: [0.4, 0.27, 0.13] };
export const ownKeys = (s) => s.replace(/按 Z/g, '按 V');
export const NET = {
  ver: 20,
  port: 8789,
  back: 12,
  delay: 4,
  delayMax: 10,
  smooth: 12,
  fly: 70,
  pings: 64,
  pingEvery: 15,
  hordeEvery: 3,
};
export const ROOM = {
  broker: 'wss://0.peerjs.com/peerjs',
  key: 'peerjs',
  prefix: 'mistforestfps-',
  ice: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
  ],
  letters: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
  size: 6,
  beat: 2,
  dead: 14,
  dial: 20,
  probe: 10,
  peers: 12,
  links: 3,
  chunk: 12000,
  maxIn: 16384,
  maxOut: 4 << 20,
  backlog: 1 << 20,
};
