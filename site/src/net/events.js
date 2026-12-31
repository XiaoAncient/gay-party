import { PASS_TYPES } from '../data/trainpass.js';
import { ITEMS, WEAPONS, MELEE, RARITY } from '../data/items.js';
import { ENEMIES } from '../data/enemies.js';
import { cleanName, cleanText } from './protocol.js';
import { PERKS, DROP_KINDS, PAP_PRICES } from '../data/asylum.js';
import { PING_KINDS } from '../sim/ping.js';
import { LINE_KEYS } from '../data/voices.js';
import { OT_SKILLS, OT_MARKS, OT_ENDS, OT_STAFF } from '../data/overtime.js';
import { SPECIAL_KINDS } from '../data/specials.js';
import { BAG_KINDS } from '../data/heist.js';
import { TM_KINDS, TM_CLASS_KEYS, TM_SOUNDS, TMAT_KEYS } from '../data/trainmelee.js';
import { TDROP_KINDS } from '../data/train.js';
const NOISE_KINDS = new Set([
  'step', 'gun', 'shout', 'door', 'impact', 'reload', 'search', 'swing', 'whistle', 'generator', 'meleeHit',
  'bark', 'groan', 'shriek', 'roar', 'explosion', 'smoke', 'thud', 'breaker', 'alarm',
]);
const EXTRACT_KINDS = new Set(['always', 'random', 'train', 'generator', 'key', 'timed', 'power']);
const THROW_KINDS = new Set(['frag', 'smoke', 'flash', 'molotov', 'shell', 'ray', 'decoy']);
const S = {
  muzzle: { id: 'id', weapon: 'gun', angle: 'ang', sx: 'pos', sy: 'pos', x: 'pos', y: 'pos', bow: 'bool', noise: 'noiseR', sup: 'bool' },
  slash: { id: 'id', weapon: 'melee', x: 'pos', y: 'pos', angle: 'ang', reach: 'reach', hit: 'bool' },
  swing: { id: 'id', weapon: 'melee', x: 'pos', y: 'pos', angle: 'ang' },
  hit: { id: 'id', by: 'id', damage: 'dmg', headshot: 'bool', bounced: 'bool', melee: 'bool', crit: 'bool', fire: 'bool', x: 'pos', y: 'pos', fromX: 'pos?', fromY: 'pos?', tur: 'bool', ar: 'ar', tm: 'bool' },
  tmswing: { id: 'id', aid: 'seq', x: 'pos', y: 'pos', a0: 'ang', heavy: 'bool', kind: 'tmKind', cls: 'tmCls' },
  tmend: { id: 'id', aid: 'seq', x: 'pos', y: 'pos', a0: 'ang', dir: 'sign', arc: 'arc', reach: 'len', kind: 'tmKind', heavy: 'bool', melee: 'melee' },
  tmhit: { id: 'id', by: 'id', aid: 'seq', x: 'pos', y: 'pos', ang: 'ang', bang: 'ang', heavy: 'bool', cls: 'tmCls', snd: 'tmSnd', kill: 'bool', gib: 'bool', hs: 'secs', fl: 'secs', side: 'sign' },
  tmwhiff: { id: 'id', aid: 'seq', x: 'pos', y: 'pos', a0: 'ang', cls: 'tmCls' },
  tmshove: { id: 'id', aid: 'seq', x: 'pos', y: 'pos', a0: 'ang', n: 'n', weak: 'bool' },
  tmpush: { x: 'pos', y: 'pos' },
  tmslam: { id: 'id', aid: 'seq', x: 'pos', y: 'pos', r: 'len' },
  tmburst: { id: 'id', aid: 'seq', x: 'pos', y: 'pos', a0: 'ang', arc: 'arc', r: 'len', pts: 'path?' },
  tmcharged: { id: 'id', hid: 'seq' },
  tvoteopen: { skip: 'bool' },
  tmile: { k: 'n', n: 'n' },
  tboiler: { hp: 'unit' },
  tboom: { x: 'pos', y: 'pos' },
  tfix: { id: 'id', hp: 'unit' },
  tdepot: {},
  twinup: { id: 'id', wi: 'n', lv: 'n' },
  twinbr: { id: 'id', k: 'n' },
  ttspec: { id: 'id', k: 'n' },
  twinx: { id: 'id', wi: 'n' },
  twinzap: { x: 'pos', y: 'pos' },
  tboilup: { id: 'id', lv: 'n' },
  tcar: { id: 'id', k: 'n' },
  tseg: { seg: 'n' },
  tswitch: { n: 'n' },
  tlup: { id: 'id', k: 'n' },
  trwd: { id: 'id', k: 'n' },
  tpay: { id: 'id', n: 'n', k: 'n', t: 'n' },
  tbed: { id: 'id', n: 'n' },
  tammoRack: { id: 'id', n: 'n', ammo: 'item' },
  tammoBoom: { x: 'pos', y: 'pos', oil: 'bool' },
  tpasscry: { id: 'id', x: 'pos', y: 'pos' },
  tpasshurt: { id: 'id', x: 'pos', y: 'pos' },
  tpassgo: { id: 'id', by: 'id', pt: 'ptype', n: 'n', first: 'bool' },
  tpasswait: { id: 'id', by: 'id', pt: 'ptype' },
  tpasson: { id: 'id', by: 'id', pt: 'ptype', n: 'n' },
  tpassoff: { pt: 'ptype', n: 'n', half: 'bool' },
  tquarrel: { a: 'ptype', b: 'ptype' },
  tquarrelEnd: { c: 'n', a: 'ptype', b: 'ptype', off: 'pts' },
  tallyhelp: { f: 'n' },
  tallybye: {},
  tcaralarm: { x: 'pos', y: 'pos', w: 'n', h: 'n' },
  tclimb: { id: 'id', x: 'pos', y: 'pos' },
  tcrane: { x: 'pos', y: 'pos', t: 'n', by: 'id' },
  tcranedrop: { x: 'pos', y: 'pos' },
  tman: { id: 'id', on: 'bool', x: 'pos', y: 'pos' },
  tlure: { x: 'pos', y: 'pos', t: 'n', hx: 'pos', hy: 'pos' },
  txtrap: { what: 'n', k: 'n', by: 'id', x: 'pos', y: 'pos' },
  tmortar: { x: 'pos', y: 'pos', t: 'n', r: 'n' },
  ttide: { up: 'bool' },
  tpsay: { id: 'id', pt: 'ptype', line: 'n', v: 'n', x: 'pos', y: 'pos' },
  tprank: { id: 'id', pt: 'ptype', k: 'n', x: 'pos', y: 'pos' },
  ttroubleoff: { pt: 'ptype' },
  tsteal: { pt: 'ptype', item: 'item' },
  tnurse: { id: 'id', n: 'n' },
  taff: { f: 'n', n: 'pts', v: 'pts', s: 'pts' },
  tgift: { f: 'n' },
  tpassdie: { id: 'id', pt: 'ptype', x: 'pos', y: 'pos' },
  tpasslost: { pt: 'ptype' },
  tpassheal: { n: 'n' },
  tmtired: { id: 'id' },
  tmlost: { id: 'id' },
  tintro: {},
  armorBreak: { id: 'id', head: 'bool', x: 'pos', y: 'pos' },
  death: { id: 'id', by: 'id', x: 'pos', y: 'pos', angle: 'ang', gibbed: 'bool', tur: 'bool' },
  bulletEnd: { x: 'pos', y: 'pos', hit: 'hitKind' },
  extractOpen: { extract: 'sid', kind: 'exKind', x: 'pos', y: 'pos' },
  extractClose: { extract: 'sid', kind: 'exKind', x: 'pos', y: 'pos' },
  extracted: { id: 'id', extract: 'sid' },
  join: { id: 'id', name: 'name' },
  leave: { id: 'id', x: 'pos?', y: 'pos?' },
  notice: { id: 'id', text: 'text' },
  reveal: { id: 'id', rarity: 'rarity' },
  pickup: { id: 'id' },
  equip: { id: 'id' },
  moved: { id: 'id' },
  bleedStart: { id: 'id' },
  bleedStop: { id: 'id', self: 'bool' },
  dryfire: { id: 'id' },
  downed: { id: 'id', by: 'id', x: 'pos', y: 'pos' },
  barrierBreak: { x: 'pos', y: 'pos' },
  revived: { id: 'id', by: 'id', x: 'pos', y: 'pos' },
  generatorStart: { id: 'id' },
  powerOn: { id: 'id' },
  useStart: { id: 'id', item: 'item' },
  healed: { id: 'id', item: 'item' },
  repaired: { id: 'id', item: 'item', dur: 'n', max: 'n' },
  lunge: { id: 'id', beast: 'beast', x: 'pos', y: 'pos', angle: 'ang' },
  bite: { id: 'id', beast: 'beast', x: 'pos', y: 'pos', angle: 'ang', hit: 'bool' },
  throw: { id: 'id', x: 'pos', y: 'pos', kind: 'throwKind' },
  land: { x: 'pos', y: 'pos', kind: 'throwKind' },
  smoke: { x: 'pos', y: 'pos' },
  flash: { x: 'pos', y: 'pos', radius: 'blast' },
  ignite: { x: 'pos', y: 'pos', radius: 'blast' },
  blinded: { id: 'id', k: 'unit' },
  fracture: { id: 'id', limb: 'limb' },
  boneFixed: { id: 'id' },
  burnStart: { id: 'id' },
  extinguish: { id: 'id' },
  explode: { x: 'pos', y: 'pos', radius: 'blast' },
  charge: { id: 'id', x: 'pos', y: 'pos', angle: 'ang' },
  stun: { id: 'id', x: 'pos', y: 'pos' },
  unlock: { id: 'id', x: 'pos', y: 'pos', key: 'item' },
  alerted: { id: 'id', by: 'id', beast: 'beast' },
  reloaded: { id: 'id' },
  zround: { round: 'n', dogs: 'bool', ot: 'bool', sp: 'spKind', train: 'bool', bless: 'bool', curse: 'bool' },
  zpowerOff: {},
  zretreat: { x: 'pos', y: 'pos' },
  zjump: { x: 'pos', y: 'pos' },
  zperk: { id: 'id', perk: 'perk' },
  zammo: { id: 'id', weapon: 'gun' },
  zpap: { id: 'id', weapon: 'gun', level: 'papLv' },
  zap: { x: 'pos', y: 'pos', radius: 'blast' },
  zblast: { id: 'id', x: 'pos', y: 'pos', angle: 'ang' },
  zchain: { id: 'id', pts: 'path', x: 'pos?', y: 'pos?' },
  zpower: { by: 'id', back: 'bool', on: 'bool' },
  zdrop: { kind: 'drop', x: 'pos', y: 'pos', quiet: 'bool' },
  zpickup: { kind: 'drop', by: 'id' },
  zspit: { id: 'id', x: 'pos', y: 'pos' },
  zacid: { x: 'pos', y: 'pos' },
  zacidw: { x: 'pos', y: 'pos', tx: 'pos', ty: 'pos' },
  zscream: { id: 'id', x: 'pos', y: 'pos' },
  zdog: { x: 'pos', y: 'pos' },
  zroundEnd: { round: 'n', sp: 'spKind', train: 'bool', last: 'bool' },
  tvoted: { c: 'n', u: 'bool', cost: 'n', crawl: 'bool', rest: 'bool', loot: 'bool' },
  treward: { fuel: 'n', wood: 'n', supply: 'bool', parts: 'n', tammo: 'n', shells: 'n', mats: 'n', noCard: 'bool' },
  tleg: { fight: 'bool' },
  tturretOff: { on: 'bool', by: 'id', x: 'pos', y: 'pos', a: 'n', k: 'n' },
  tmodpick: { m: 'n', by: 'id', x: 'pos', y: 'pos' },
  tloot: { id: 'id', k: 'n', n: 'n', x: 'pos', y: 'pos', m: 'tmat' },
  tpick: { ground: 'bool', auto: 'bool', id: 'id', k: 'n', n: 'n' },
  tkick: { id: 'id', x: 'pos', y: 'pos', hit: 'bool', heavy: 'bool' },
  tgear: { g: 'n', by: 'id' },
  tfuelOut: {},
  tdebris: { x: 'pos', y: 'pos' },
  tsmash: { x: 'pos', y: 'pos' },
  traid: { k: 'n', n: 'n', mix: 'bool' },
  traidGone: { k: 'n', n: 'n' },
  tswap: { a: 'n', b: 'n' },
  tcarNew: { b: 'n' },
  tpassGone: { t: 'n' },
  tdev: { e: 'n' },
  tdevc: { e: 'n', c: 'n' },
  tdevfx: { e: 'n', c: 'n', safe: 'bool', pass: 'bool' },
  troof: { x: 'pos', y: 'pos', tx: 'pos', ty: 'pos', t: 'n', k: 'n' },
  troofDrop: { x: 'pos', y: 'pos' },
  tsplash: { x: 'pos', y: 'pos', kill: 'bool' },
  thorde: {},
  twhistle: { go: 'bool' },
  tdeposit: { id: 'id', fuel: 'n', wood: 'n', parts: 'n', tammo: 'n', shells: 'n', mats: 'n', steel: 'n' },
  tevent: { e: 'n', c: 'n', r: 'n', u: 'bool' },
  tbuy: { id: 'id', k: 'n' },
  tsell: { id: 'id', k: 'n', n: 'n', parts: 'n' },
  tbuild: { what: 'n', lv: 'n', by: 'id', x: 'pos', y: 'pos', k: 'n', m: 'n' },
  tplan: { slot: 'n', k: 'n', by: 'id', x: 'pos', y: 'pos' },
  tspike: { by: 'id', wi: 'n', renew: 'bool', x: 'pos', y: 'pos' },
  tspikeBreak: { wi: 'n', x: 'pos', y: 'pos' },
  ttool: { what: 'n', by: 'id', x: 'pos', y: 'pos' },
  tcabdoor: { what: 'n', by: 'id', hp: 'n', x: 'pos', y: 'pos' },
  thorn: { by: 'id', n: 'n', x: 'pos', y: 'pos' },
  tvent: { by: 'id', n: 'n', x: 'pos', y: 'pos' },
  tturretDry: { x: 'pos', y: 'pos' },
  tcraft: { id: 'id', r: 'n' },
  taffix: { id: 'id', k: 'n', off: 'bool' },
  tbench: { id: 'id' },
  talarm: { go: 'bool', x: 'pos', y: 'pos' },
  tlootgo: { left: 'n' },
  tscavenge: { big: 'bool', left: 'n' },
  tleft: { id: 'id' },
  zover: { won: 'n', round: 'n', train: 'bool' },
  zpts: { id: 'id', n: 'pts' },
  zboard: { x: 'pos', y: 'pos', n: 'n', fix: 'bool' },
  zbuy: { id: 'id', x: 'pos', y: 'pos' },
  zgun: { id: 'id', weapon: 'item' },
  zdoor: { door: 'sid', x: 'pos', y: 'pos', area: 'text', by: 'id' },
  zbox: { x: 'pos', y: 'pos', open: 'bool', leave: 'bool', arrive: 'bool' },
  zrespawn: { id: 'id', x: 'pos', y: 'pos' },
  zleap: { id: 'id', x: 'pos', y: 'pos' },
  zgrab: { id: 'id', by: 'id', x: 'pos', y: 'pos' },
  zhookW: { id: 'id', x: 'pos', y: 'pos' },
  zhookFly: { id: 'id', x: 'pos', y: 'pos' },
  zhook: { id: 'id', by: 'id', x: 'pos', y: 'pos' },
  zturret: { id: 'id', x: 'pos', y: 'pos', flame: 'bool' },
  zturretEnd: { x: 'pos', y: 'pos' },
  zturretHit: { x: 'pos', y: 'pos' },
  zturretBreak: { train: 'bool', id: 'id', x: 'pos', y: 'pos', flame: 'bool' },
  zturretFix: { id: 'id', x: 'pos', y: 'pos', fuel: 'bool' },
  zturretUp: { id: 'id', x: 'pos', y: 'pos', level: 'n', flame: 'bool' },
  zvest: { x: 'pos', y: 'pos' },
  inject: { id: 'id', x: 'pos', y: 'pos' },
  stimEnd: { id: 'id', item: 'item' },
  zfuelOut: { id: 'id', x: 'pos', y: 'pos' },
  zflame: { x: 'pos', y: 'pos', angle: 'ang' },
  zboss: { kind: 'beast', x: 'pos', y: 'pos' },
  zbossDown: { kind: 'beast', by: 'id' },
  zsummon: { id: 'id', x: 'pos', y: 'pos' },
  zsplit: { id: 'id', x: 'pos', y: 'pos' },
  zslamW: { id: 'id', kind: 'beast', x: 'pos', y: 'pos' },
  zslam: { id: 'id', kind: 'beast', x: 'pos', y: 'pos', r: 'blast' },
  zvanish: { id: 'id', x: 'pos', y: 'pos', on: 'bool' },
  ztrap: { i: 'n', on: 'bool', x: 'pos', y: 'pos' },
  ping: { id: 'id', name: 'name', k: 'pingKind', x: 'pos', y: 'pos' },
  say: { id: 'id', kind: 'beast', line: 'sayKey', v: 'n', x: 'pos', y: 'pos' },
  zotCast: { id: 'id', k: 'otSkill', x: 'pos', y: 'pos', ff: 'bool' },
  zotHit: { k: 'otMark', x: 'pos', y: 'pos' },
  zotPie: { id: 'id', x: 'pos', y: 'pos' },
  zotLamp: { x: 'pos', y: 'pos', on: 'bool', by: 'id' },
  zotRehire: { id: 'id', x: 'pos', y: 'pos' },
  zotFine: { id: 'id', x: 'pos', y: 'pos' },
  zotCall: { kind: 'otStaff', x: 'pos', y: 'pos' },
  zotEnd: { how: 'otEnd', down: 'bool' },
  hsAlarm: { why: 'n' },
  hsPhase: { phase: 'n', wave: 'n' },
  hsSecure: { id: 'id', kind: 'bagKind', n: 'n', x: 'pos', y: 'pos' },
  hsOpen: { x: 'pos', y: 'pos', kind: 'n' },
  hsCard: { id: 'id', x: 'pos', y: 'pos' },
  hsCardDoor: { id: 'id', x: 'pos', y: 'pos' },
  hsBack: { id: 'id', x: 'pos', y: 'pos' },
  hsOver: { won: 'n', pay: 'money' },
  hsJam: { x: 'pos', y: 'pos' },
  hsDrill: { id: 'id', x: 'pos', y: 'pos' },
  hsFix: { id: 'id', x: 'pos', y: 'pos' },
  hsDep: { id: 'id', kind: 'n', x: 'pos', y: 'pos' },
  hsBag: { id: 'id', kind: 'bagKind' },
  hsUse: { id: 'id', kind: 'n', left: 'n' },
  hsAmmo: { id: 'id', kind: 'n' },
  hsSmash: { id: 'id', x: 'pos', y: 'pos' },
  hsGlass: { x: 'pos', y: 'pos' },
  hsSentry: { id: 'id', kind: 'n', x: 'pos', y: 'pos' },
  hsThrow: { id: 'id', x: 'pos', y: 'pos' },
  hsDodge: { id: 'id', x: 'pos', y: 'pos' },
  hsEcm: { x: 'pos', y: 'pos' },
  hsMask: { id: 'id' },
  hsPager: { x: 'pos', y: 'pos' },
  hsPagerOk: { id: 'id', n: 'n', max: 'n' },
  hsTie: { id: 'id', x: 'pos', y: 'pos' },
  hsScream: { id: 'id', x: 'pos', y: 'pos' },
  hsCamDead: { x: 'pos', y: 'pos' },
  hsLoop: { id: 'id' },
  hsCode: { id: 'id' },
  hsEscort: { id: 'id', by: 'id' },
  hsWarn: { id: 'id', by: 'id', t: 'n' },
  hsCamCall: { id: 'id', ok: 'n' },
  hsOpDown: {},
  hsPick: { id: 'id', x: 'pos', y: 'pos' },
  hsBody: { id: 'id', x: 'pos', y: 'pos', n: 'n' },
  hsDump: { id: 'id', x: 'pos', y: 'pos' },
  hsSubdue: { id: 'id', x: 'pos', y: 'pos' },
  hsTaseW: { id: 'id', x: 'pos', y: 'pos' },
  hsTase: { id: 'id', by: 'id', x: 'pos', y: 'pos' },
  hsCloak: { id: 'id', x: 'pos', y: 'pos' },
  hsKick: { id: 'id', by: 'id', x: 'pos', y: 'pos' },
  hsShield: { x: 'pos', y: 'pos' },
  hsTrade: { id: 'id', who: 'id', x: 'pos', y: 'pos' },
  hsLocker: { id: 'id', kind: 'n', x: 'pos', y: 'pos' },
  hsFile: { id: 'id' },
};
const CAP = { tmhit: 32, tmpush: 16, tmswing: 16, tmend: 16, tmburst: 4, tmslam: 4, hsBody: 4, hsDump: 4, hsSubdue: 4, hsEscort: 4, hsWarn: 4, hsCamCall: 4, hsOpDown: 1, hsPick: 4, hsLocker: 8, hsFile: 1, hsTaseW: 4, hsTase: 4, hsCloak: 4, hsKick: 4, hsShield: 32, hsTrade: 4, hsMask: 4, hsPager: 4, hsPagerOk: 4, hsTie: 8, hsScream: 8, hsCamDead: 4, hsLoop: 1, hsCode: 1, hsAlarm: 1, hsPhase: 2, hsOver: 1, hsOpen: 2, hsCard: 2, hsCardDoor: 2, hsDrill: 2, hsJam: 4, hsFix: 4, hsBack: 4, hsDep: 4, hsUse: 4, hsAmmo: 4, hsBag: 4, hsEcm: 4, hsSecure: 8, hsSmash: 8, hsGlass: 16, hsSentry: 8, hsThrow: 8, hsDodge: 8, zflame: 8, zretreat: 48, ping: 10, say: 16, zpts: 64, zboard: 32, zap: 16, twinzap: 8, zchain: 8, zblast: 8, explode: 4, smoke: 4, flash: 4, ignite: 4, blinded: 4, fracture: 4, charge: 4, stun: 4, throw: 8, land: 8, join: 8, leave: 8, muzzle: 64, hit: 64, bulletEnd: 64, noise: 96, death: 32 };
const DEFAULT_CAP = 24;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function field(kind, v, size) {
  switch (kind) {
    case 'id':
      return Number.isInteger(v) ? v : -1;
    case 'pos':
    case 'pos?':
      if (!isNum(v)) return kind === 'pos' ? undefined : null;
      return clamp(v, -8, size + 8);
    case 'ang':
      return isNum(v) ? v : 0;
    case 'bool':
      return v === true;
    case 'ar':
      return Number.isInteger(v) && v >= 0 && v <= 5 ? v : -1;
    case 'gun':
      return typeof v === 'string' && Object.hasOwn(WEAPONS, v) ? v : undefined;
    case 'melee':
      return typeof v === 'string' && Object.hasOwn(MELEE, v) ? v : undefined;
    case 'item':
      return typeof v === 'string' && Object.hasOwn(ITEMS, v) ? v : null;
    case 'rarity':
      return typeof v === 'string' && Object.hasOwn(RARITY, v) ? v : 'common';
    case 'beast':
      return typeof v === 'string' && Object.hasOwn(ENEMIES, v) ? v : undefined;
    case 'text':
      return cleanText(v);
    case 'name':
      return cleanName(v);
    case 'sid':
      return typeof v === 'string' ? v.slice(0, 8) : '';
    case 'exKind':
      return typeof v === 'string' && EXTRACT_KINDS.has(v) ? v : 'always';
    case 'limb':
      return v === 'arm' ? 'arm' : 'leg';
    case 'unit':
      return isNum(v) ? clamp(v, 0, 1) : 0;
    case 'throwKind':
      return typeof v === 'string' && THROW_KINDS.has(v) ? v : 'frag';
    case 'hitKind':
      return v === 'wall' ? 'wall' : 'body';
    case 'reach':
      return isNum(v) ? clamp(v, 0.1, 3) : 1;
    case 'blast':
      return isNum(v) ? clamp(v, 0.5, 12) : 6;
    case 'dmg':
      return isNum(v) ? clamp(v, 0, 1000) : 0;
    case 'noiseR':
      return isNum(v) ? clamp(v, 0, 200) : null;
    case 'n':
      return isNum(v) ? clamp(v, 0, 1000) : 0;
    case 'money':
      return Number.isInteger(v) ? clamp(v, 0, 1e8) : 0;
    case 'bagKind':
      return typeof v === 'string' && BAG_KINDS.includes(v) ? v : undefined;
    case 'pts':
      return Number.isInteger(v) ? clamp(v, -100000, 100000) : 0;
    case 'path':
    case 'path?': {
      if (!Array.isArray(v)) return kind === 'path' ? undefined : null;
      const pts = v.slice(0, 12).filter((q) => Array.isArray(q) && isNum(q[0]) && isNum(q[1])).map((q) => [clamp(q[0], -8, size + 8), clamp(q[1], -8, size + 8)]);
      return pts.length >= 2 ? pts : kind === 'path' ? undefined : null;
    }
    case 'tmKind':
      return typeof v === 'string' && TM_KINDS.includes(v) ? v : 'sweep';
    case 'tmCls':
      return typeof v === 'string' && TM_CLASS_KEYS.includes(v) ? v : 'medium';
    case 'tmSnd':
      return typeof v === 'string' && TM_SOUNDS.includes(v) ? v : 'blunt';
    case 'sign':
      return v === -1 ? -1 : 1;
    case 'ptype':
      return Number.isInteger(v) && v >= 0 && v < PASS_TYPES.length ? v : 0;
    case 'seq':
      return Number.isInteger(v) && v >= 0 && v < 2 ** 31 ? v : -1;
    case 'arc':
      return isNum(v) ? clamp(v, 0, Math.PI * 2) : Math.PI / 2;
    case 'len':
      return isNum(v) ? clamp(v, 0.1, 6) : 1;
    case 'secs':
      return isNum(v) ? clamp(v, 0, 5) : 0;
    case 'papLv':
      return Number.isInteger(v) ? clamp(v, 1, PAP_PRICES.length) : 1;
    case 'perk':
      return typeof v === 'string' && Object.hasOwn(PERKS, v) ? v : undefined;
    case 'drop':
      return typeof v === 'string' && (DROP_KINDS.includes(v) || TDROP_KINDS.includes(v)) ? v : undefined;
    case 'tmat':
      return typeof v === 'string' && TMAT_KEYS.includes(v) ? v : null;
    case 'sayKey':
      return typeof v === 'string' && LINE_KEYS.includes(v) ? v : undefined;
    case 'otStaff':
      return typeof v === 'string' && OT_STAFF.includes(v) ? v : undefined;
    case 'otSkill':
      return typeof v === 'string' && OT_SKILLS.includes(v) ? v : undefined;
    case 'otMark':
      return typeof v === 'string' && OT_MARKS.includes(v) ? v : undefined;
    case 'otEnd':
      return typeof v === 'string' && OT_ENDS.includes(v) ? v : undefined;
    case 'spKind':
      return typeof v === 'string' && SPECIAL_KINDS.includes(v) ? v : null;
    case 'pingKind':
      return typeof v === 'string' && PING_KINDS.includes(v) ? v : undefined;
    default:
      return undefined;
  }
}
function cleanNoise(n, w, h) {
  if (!n || typeof n !== 'object' || typeof n.kind !== 'string' || !NOISE_KINDS.has(n.kind)) return null;
  if (!isNum(n.x) || !isNum(n.y) || !isNum(n.radius)) return null;
  return {
    id: Number.isInteger(n.id) ? n.id : 0,
    x: clamp(n.x, -8, w + 8),
    y: clamp(n.y, -8, h + 8),
    radius: clamp(n.radius, 0, 200),
    kind: n.kind,
    sourceId: Number.isInteger(n.sourceId) ? n.sourceId : -1,
    time: isNum(n.time) ? n.time : 0,
  };
}
export function cleanEvents(list, w, h) {
  const out = [];
  const count = {};
  for (const ev of list.slice(0, 256)) {
    if (!ev || typeof ev !== 'object' || typeof ev.type !== 'string') continue;
    const type = ev.type;
    if (type !== 'noise' && !Object.hasOwn(S, type)) continue;
    count[type] = (count[type] ?? 0) + 1;
    if (count[type] > (CAP[type] ?? DEFAULT_CAP)) continue;
    if (type === 'noise') {
      const noise = cleanNoise(ev.noise, w, h);
      if (noise) out.push({ type, noise });
      continue;
    }
    const clean = { type };
    let ok = true;
    for (const [k, kind] of Object.entries(S[type])) {
      const size = k === 'y' || k === 'sy' || k === 'fromY' ? h : k === 'pts' ? Math.max(w, h) : w;
      const v = field(kind, ev[k], size);
      if (v === undefined) {
        ok = false;
        break;
      }
      if (v !== null) clean[k] = v;
    }
    if (ok) out.push(clean);
  }
  return out;
}
