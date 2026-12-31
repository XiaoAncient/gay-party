import { locoOf, FOG, cleanBps, BLUEPRINTS } from './trainmeta.js';
export const TRAIN_MAP_W = 64;
export const TRAIN_MAP_H = 44;
export const TOP = 19;
export const TRACK_Y = TOP + 3;
export const CARS = {
  living: { x0: 10, x1: 23 },
  gapA: { x: 24 },
  flat: { x0: 25, x1: 35 },
  gapB: { x: 36 },
  tender: { x0: 37, x1: 41 },
  gapC: { x: 42 },
  loco: { x0: 43, x1: 52 },
};
export const AISLE = [TOP + 2, TOP + 3];
export const TRAIN_WINDOWS = [
  { car: 'living', side: 'n', x: 13, y: TOP },
  { car: 'living', side: 'n', x: 19, y: TOP },
  { car: 'living', side: 's', x: 13, y: TOP + 5 },
  { car: 'living', side: 's', x: 19, y: TOP + 5 },
  { car: 'living', side: 'w', x: 10, y: TOP + 2 },
  { car: 'flat', side: 'n', x: 29, y: TOP },
  { car: 'flat', side: 's', x: 31, y: TOP + 5 },
];
export const TRAIN_PROPS = [
  { kind: 'bed', x: 11, y: TOP + 1, w: 2, h: 1 },
  { kind: 'stove', x: 16, y: TOP + 1, w: 1, h: 1 },
  { kind: 'crates', x: 21, y: TOP + 1, w: 2, h: 1 },
  { kind: 'bench', x: 16, y: TOP + 4, w: 2, h: 1 },
  { kind: 'barrel', x: 22, y: TOP + 4, w: 1, h: 1 },
];
export const LEVER = { x: 34, y: TOP + 1 };
export const TRAIN_SPAWNS = [
  { x: 15, y: TOP + 2 }, { x: 18, y: TOP + 3 }, { x: 15, y: TOP + 3 }, { x: 18, y: TOP + 2 }, { x: 20, y: TOP + 2 },
];
export const STATION = {
  roof: { x0: 6, x1: 46, y0: 0, y1: 5 },
  platform: { x0: 0, x1: 50, y0: 6, y1: TOP - 2 },
  tower: { x: 54, y: 3, r: 2 },
  lamps: [{ x: 8, y: 15 }, { x: 22, y: 15 }, { x: 36, y: 15 }],
  benches: [{ x: 12, y: 9, w: 3 }, { x: 30, y: 9, w: 3 }],
  crates: [{ x: 44, y: 8 }, { x: 45, y: 8 }, { x: 44, y: 9 }],
  sign: { x: 18, y: 7, w: 5 },
  name: '林場站',
};
export const FIELD = {
  fenceY: 34,
  fenceGaps: [8, 9, 21, 22, 23, 38, 39, 52, 53],
  trees: [{ x: 58, y: 39 }, { x: 4, y: 30 }],
};
export const ZOMBIE_SOURCES = {
  north: [
    ...Array.from({ length: 10 }, (_, i) => ({ x: 1, y: 7 + i })),
    ...Array.from({ length: 10 }, (_, i) => ({ x: 61, y: 6 + i })),
  ],
  south: [
    ...Array.from({ length: 20 }, (_, i) => ({ x: 2 + i * 3, y: 42 })),
    ...[28, 30, 32, 36, 38, 40, 42].map((y) => ({ x: 1, y })),
    ...[28, 30, 32, 36, 38, 40, 42].map((y) => ({ x: 62, y })),
  ],
};
export const TM = {
  waves: 3,
  diff: [2, 3, 4],
  count: [8, 10, 12],
  start: 30,
  crouch: 2.8,
  bleed: { secs: 5, rate: 1 },
  arrive: 16,
  per: 0.25,
  first: 10,
  break: 15,
  reviveHp: 0.2,
  wood: 10,
  bleedFloor: 10,
  zombieDmg: 0.2,
  minPlayers: 2,
  maxPlayers: 5,
};
export const TRAIN_DESC = {
  loot_cloth: '洗過、曬乾的棉布。車上的工作台用兩塊做一個簡易繃帶（掛了醫療車廂只要一塊）。櫃子、木箱有，商人也有賣，打死殭屍偶爾掉。',
};
export const TRAIN_KIT = { gun: 'pistol_old', ammo: 45, melee: 'melee_knife', backpack: null, items: [['med_bandage', 2]] };
export const ROUTE = {
  cols: 10,
  startGap: 2,
  fuel: 6,
  fuelCap: 12,
  crawlMist: 2,
  sleepMist: 1,
  win: { fuel: 1, wood: 3 },
  supply: { fuel: 3, wood: 4 },
  rest: { heal: 0.5 },
  depart: 6,
  misty: { count: 1.3, diff: 1 },
};
export const DRIVE = {
  gears: [
    { name: '慢', kmh: 8, speed: 3, fuel: 0.5, chase: null, desc: '走路的殭屍也追得上，省燃料' },
    { name: '中', kmh: 18, speed: 5, fuel: 1, chase: ['runner', 'dog', 'jumper'], desc: '只有跑屍、野狗追得上' },
    { name: '快', kmh: 30, speed: 8, fuel: 2, chase: [], desc: '都追不上，燃料兩倍，樹枝會打掉木板' },
  ],
  crawl: { name: '沒燃料', kmh: 5, speed: 2, fuel: 0, chase: null, desc: '燃料燒完了：慢慢開，走路的殭屍也追得上' },
  start: 1,
  perCost: 220,
  gap: 11,
  gapCol: 0.03,
  per: 0.25,
  cap: 12,
  first: 4,
  mix: [['zombie', 0.6], ['runner', 0.25], ['dog', 0.1], ['crawler', 0.05], ['jumper', 0.06]],
  never: ['crawler'],
  kick: { range: 2.2, damage: 15, down: 2.5, cd: 0.7, heavy: ['tank', 'bloater', 'armored'] },
  debris: { every: 8, chance: 0.3 },
  horde: { dist: 1.4, gap: 0.45, cap: 18, diff: 1, mix: [['zombie', 0.5], ['runner', 0.35], ['dog', 0.15]] },
};
export const DRIVE_SECS = {
  chance: { tunnel: [0.3, 0.25, 0.2], bridge: [0.25, 0.3, 0.4] },
  len: { tunnel: [0.22, 0.36], bridge: [0.18, 0.28] },
  tunnel: { view: 0.45, gap: 0.65, band: 2.4 },
  bridge: { slow: 1.6, mix: [['zombie', 0.55], ['runner', 0.3], ['jumper', 0.15]] },
};
export const SEC_NAMES = { tunnel: '隧道', bridge: '長橋' };
export const ROOF = { jump: 2.6, walk: [3, 5], max: 6 };
export const NODE_NAMES = { start: '起點', fight: '戰鬥', rest: '休息', supply: '補給', end: '終點站', horde: '屍潮', loot: '搜刮', trade: '商人', event: '事件', elite: '精英', depot: '機廠', mystery: '未知', fogzone: '霧區', reward: '獎勵關卡', wreck: '殘骸' };
export const MYSTERY = [['event', 42], ['fight', 20], ['trade', 10], ['loot', 10], ['elite', 10], ['reward', 8]];
export const REWARD_STAGE = [['camp', 15], ['bag', 12], ['ammo', 15], ['med', 10], ['parts', 12], ['coal', 10], ['wood', 8], ['tammo', 8], ['steel', 8]];
export const REWARD_STAGE_INFO = {
  camp: { name: '倖存者營地', text: '兩個人在車廂旁邊等，按 E 帶他們上車（車上坐滿了：換成零件）' },
  bag: { name: '背包寶箱', text: '一個軍用背包（一成的機會是金色戰術背包），放在車廂旁邊' },
  ammo: { name: '軍火車廂', text: '每個人一大盒子彈（照拿著的槍）' },
  med: { name: '醫療列車', text: '每個人一個急救包，打開的人多一個軍用醫療包（一成的機會再多一個手術包）' },
  parts: { name: '零件堆', text: '全隊零件 +50', n: 50 },
  coal: { name: '煤車', text: '燃料補滿，每個人兩袋煤' },
  wood: { name: '木材車', text: '全隊木板 +15', n: 15 },
  tammo: { name: '砲塔彈藥車', text: '砲塔彈藥箱 ×3', n: 3 },
  steel: { name: '鐵板車', text: '全隊鐵板 +6', n: 6 },
};
export const REWARD_CAR = { x: 17, y: 27, w: 6, h: 3 };
export const REWARD_AMMO = 90;
export const FOGZONE = { parts: 2, mats: 2 };
export const SWITCH = { parts: 15, cost: 2 };
export const NIGHT = { every: 3, at: 2, view: 0.6, count: 1.2, torch: 0.95 };
export function isNight(col, type, fog = 0) {
  if (fog >= 9) return col % FOG.nightEvery === 1 && type !== 'end';
  return col % NIGHT.every === NIGHT.at && type !== 'end';
}
export const ELITE = { types: ['butcher', 'plague', 'summoner'], hpMul: 6, perMate: 0.5, parts: [20, 30], tammo: 1, shells: 1, endTypes: ['giant', 'stitch', 'burner', 'warden'], endHpMul: 10, summonCap: 8 };
export const END_FIGHT = { diff: [1, 3], count: [16, 22] };
export const TRADE = {
  cart: { x: 25, y: 11, w: 4, h: 2 },
  show: 0.6,
  goods: [
    { name: '9mm 子彈 ×30', item: 'ammo_9mm', n: 30, price: 6, stock: [2, 4], always: true },
    { name: '12 號鹿彈 ×12', item: 'ammo_12g', n: 12, price: 8, stock: [1, 2] },
    { name: '5.56 子彈 ×15', item: 'ammo_556', n: 15, price: 10, stock: [1, 2] },
    { name: '繃帶', item: 'med_bandage', n: 1, price: 8, stock: [1, 3], always: true },
    { name: '急救包', item: 'med_firstaid', n: 1, price: 25, stock: [1, 1] },
    { name: '乾淨的布 ×2', item: 'loot_cloth', n: 2, price: 4, stock: [1, 3] },
    { name: '砲塔彈藥箱', team: 'tammo', n: 1, price: 25, stock: [1, 2], always: true },
    { name: '全隊燃料 +2', team: 'fuel', n: 2, price: 12, stock: [1, 2], always: true },
    { name: '全隊木板 +4', team: 'wood', n: 4, price: 8, stock: [1, 2] },
    { name: '消防斧', item: 'melee_axe', n: 1, price: 20, stock: [1, 1] },
    { name: '破片手榴彈', item: 'throw_frag', n: 1, price: 12, stock: [1, 2], always: true },
    { name: '材料包（隨機 3 個）', team: 'mats', n: 3, price: 10, stock: [1, 2] },
    { name: '泵動霰彈槍', item: 'shotgun_pump', n: 1, price: 60, stock: [1, 1] },
    { name: '槓桿步槍（5.56）', item: 'train_lever', n: 1, price: 80, stock: [1, 1] },
    { name: '弩箭 ×6', item: 'ammo_bolt', n: 6, price: 6, stock: [1, 2] },
    { name: '登山背包（+10 格）', item: 'bag_hiking', n: 1, price: 30, stock: [1, 1], show: 0.12 },
    { name: '軍用背包（+14 格）', item: 'bag_military', n: 1, price: 60, stock: [1, 1], show: 0.04 },
    { name: '工作背心（+3 格）', item: 'vest_work', n: 1, price: 15, stock: [1, 1], show: 0.3 },
    { name: '全隊鐵板 +2', team: 'steel', n: 2, price: 18, stock: [1, 2], show: 0.6 },
    { name: '砲彈箱', team: 'shells', n: 1, price: 25, stock: [1, 2], always: true, shells: true },
  ],
};
export const STEEL = { more: { factory: 2, yard: 2, shipyard: 3, docks: 2 } };
export const TVAL = {
  loot_coins: [2, 25], loot_cigs: [3, 25], loot_lighter: [4, 18], loot_liquor: [8, 10], loot_spoon: [9, 9], loot_pocketwatch: [14, 7], loot_ring: [24, 4], loot_goldbar: [40, 2],
};
export const TVAL_IDS = Object.keys(TVAL);
export const LOOT_DOOR = { x: 21, y: TOP + 5 };
const SMALL = { w: 84, h: 60, time: 120 };
const BIG = { w: 120, h: 90, time: 180, big: true };
export const STATION_SITES = [
  { id: 'halt', name: '鄉間小站', ...SMALL, seg: [1], mats: { tape: 30, nail: 20, oil: 15, pipe: 10, battery: 10, chain: 5, blade: 5, spike: 5 } },
  { id: 'signal', name: '號誌站', ...SMALL, seg: [1], mats: { pipe: 30, spike: 30, nail: 15, tape: 10, chain: 10, oil: 5 } },
  { id: 'lumber', name: '貯木站', ...SMALL, seg: [1], mats: { blade: 30, nail: 20, chain: 15, oil: 15, tape: 10, pipe: 10 } },
  { id: 'mining', name: '礦工村站', ...SMALL, seg: [1], mats: { battery: 30, chain: 25, pipe: 15, oil: 15, spike: 10, nail: 5 } },
  { id: 'town', name: '縣城車站', ...BIG, seg: [1, 2], mats: { nail: 15, tape: 15, pipe: 15, chain: 10, blade: 10, battery: 15, oil: 10, spike: 10 } },
  { id: 'yard', name: '調車場', ...BIG, seg: [1, 2, 3], mats: { pipe: 30, spike: 25, oil: 20, chain: 10, nail: 10, blade: 5 } },
  { id: 'street', name: '街角小站', ...SMALL, seg: [2], mats: { tape: 25, battery: 25, nail: 15, pipe: 10, oil: 10, chain: 5, blade: 5, spike: 5 } },
  { id: 'market', name: '市場站', ...SMALL, seg: [2], mats: { tape: 25, nail: 20, blade: 15, oil: 15, battery: 10, pipe: 10, chain: 5 } },
  { id: 'central', name: '中央車站', ...BIG, seg: [2], mats: { battery: 20, tape: 20, nail: 15, pipe: 15, chain: 10, oil: 10, blade: 5, spike: 5 } },
  { id: 'fishery', name: '漁港站', ...SMALL, seg: [3], mats: { oil: 25, chain: 20, tape: 15, nail: 15, blade: 10, pipe: 10, spike: 5 } },
  { id: 'ferry', name: '渡輪站', ...SMALL, seg: [3], mats: { tape: 20, battery: 20, chain: 15, oil: 15, pipe: 15, nail: 10, spike: 5 } },
  { id: 'docks', name: '貨櫃碼頭', ...BIG, seg: [3], mats: { chain: 25, pipe: 20, oil: 20, spike: 15, nail: 10, blade: 5, battery: 5 } },
];
export const STATION_LOOT = {
  crate: { count: [1, 2], empty: 0.2, table: [['mat', 55], ['train_parts', 12], ['train_planks', 12], ['ammo', 4], ['loot_cloth', 9], ['frag', 2], ['bag_hiking', 0.15]] },
  cabinet: { count: [1, 2], empty: 0.25, table: [['mat', 50], ['ammo', 6], ['loot_cloth', 18], ['train_parts', 10], ['train_planks', 6], ['bag_hiking', 0.15], ['vest_work', 1.2], ['val', 6]] },
  toolbox: { count: [1, 3], empty: 0.1, table: [['mat', 60], ['train_parts', 30], ['melee', 5], ['train_tammo', 5], ['train_steel', 12], ['train_shell', 4]] },
  gunbox: { count: [1, 1], empty: 0, table: [['melee', 25], ['mat', 75]] },
  medbox: { count: [1, 1], empty: 1, table: [['med_bandage', 1]] },
  coalpile: { count: [1, 1], empty: 1, table: [['train_coal', 1]] },
};
export const BLIND = {
  roam: { small: [8, 12], big: [16, 22] }, alarm: { small: 1, big: 2 }, gunCap: { small: 30, big: 40 },
  close: 2.5, touch: 0.25, chase: 4, look: [2, 4], wander: [4, 9], wanderDist: [2, 5], wanderSpeed: 0.45, giveUp: 8,
  extra: { per: 2, cd: 3, cap: 12 }, scream: 1.5, alarmLeft: 20, alarmHear: 6, stream: { gap: [22, 12], cap: 30 }, hordeMore: 18, loudGun: 25,
};
export const LOOT_STATION = { skip: 15, time: 180, whistle: 30, depart: 3, gap: [8, 3], cap: 10, first: 12, horde: { gap: 0.45, cap: 34, diff: 2 } };
export const LOOT_MAP = { w: 120, h: 90 };
export const LOOT_SITES = [
  { id: 'village', name: '村子', seg: [1] },
  { id: 'factory', name: '工廠', seg: [1, 2, 3] },
  { id: 'coal', name: '煤場', seg: [1] },
  { id: 'depot', name: '倉庫區', seg: [1, 2, 3] },
  { id: 'mall', name: '商店街', seg: [2] },
  { id: 'apartment', name: '公寓社區', seg: [2] },
  { id: 'warehouse', name: '碼頭倉庫', seg: [3] },
  { id: 'shipyard', name: '造船廠', seg: [3] },
];
export const LOOT_PLATFORM = [[44, 8, 'crate'], [45, 8, 'crate'], [44, 9, 'crate'], [3, 10, 'cabinet'], [48, 13, 'crate']];
export const TRAIN_LOOT = {
  crate: { count: [1, 3], empty: 0.15, table: [['train_coal', 28], ['train_planks', 28], ['ammo', 11], ['loot_cloth', 8], ['train_parts', 13], ['mat', 14], ['train_tammo', 4], ['melee', 4], ['frag', 3], ['gun', 1], ['bag_hiking', 0.25], ['val', 3], ['train_shell', 3]] },
  cabinet: { count: [1, 2], empty: 0.2, table: [['loot_cloth', 15], ['ammo', 15], ['train_coal', 10], ['train_planks', 8], ['train_parts', 10], ['mat', 10], ['frag', 1.5], ['bag_hiking', 0.2], ['vest_work', 0.8], ['val', 6]] },
  medbox: { count: [1, 1], empty: 0.3, table: [['med_bandage', 60], ['med_firstaid', 20], ['med_adrenaline', 7]] },
  coalpile: { count: [1, 2], empty: 0.1, table: [['train_coal', 85], ['train_planks', 10], ['train_parts', 6]] },
  toolbox: { count: [1, 3], empty: 0.1, table: [['train_parts', 60], ['mat', 25], ['train_tammo', 10], ['train_planks', 15], ['loot_cloth', 6], ['melee', 10], ['frag', 3], ['train_steel', 12], ['train_shell', 7]] },
  gunbox: { count: [1, 3], empty: 0.05, table: [['ammo', 22], ['train_tammo', 20], ['gun', 8], ['train_parts', 19], ['mat', 6], ['melee', 7], ['frag', 10], ['bag_military', 0.45], ['vest_tactical', 0.6], ['train_shell', 14]] },
  cargo: { count: [2, 3], empty: 0.05, table: [['train_parts', 30], ['train_steel', 14], ['train_tammo', 12], ['ammo', 12], ['mat', 10], ['med_bandage', 7], ['med_firstaid', 4], ['val', 6], ['gun', 3], ['frag', 4], ['bag_hiking', 0.3], ['train_shell', 8]] },
};
export const WRECK = { cars: [5, 6], trap: 0.35, trapN: [3, 4] };
export const WRECK_SITE = { id: 'wreck', name: '出軌的列車' };
const AMMO_N = { ammo_9mm: [12, 20], ammo_12g: [5, 8], ammo_556: [6, 12], ammo_bolt: [3, 6] };
const ammoTable = (w) => Object.entries(w).map(([id, p]) => [id, p, AMMO_N[id]]);
export const TRAIN_AMMO_BY = {
  village: ammoTable({ ammo_9mm: 55, ammo_12g: 35, ammo_556: 5, ammo_bolt: 5 }),
  factory: ammoTable({ ammo_9mm: 75, ammo_12g: 15, ammo_556: 10 }),
  coal: ammoTable({ ammo_9mm: 70, ammo_12g: 25, ammo_556: 5 }),
  depot: ammoTable({ ammo_9mm: 55, ammo_12g: 10, ammo_556: 25, ammo_bolt: 10 }),
  default: ammoTable({ ammo_9mm: 75, ammo_12g: 15, ammo_556: 10 }),
};
export const TRAIN_AMMO = TRAIN_AMMO_BY.default;
export const FOUND_GUNS = {
  village: [['shotgun_double', 35], ['shotgun_pump', 30], ['pistol_service', 20], ['crossbow', 15]],
  factory: [['pistol_service', 35], ['smg_worn', 30], ['shotgun_pump', 20], ['crossbow', 15]],
  coal: [['pistol_service', 40], ['shotgun_pump', 30], ['smg_worn', 30]],
  depot: [['pistol_service', 20], ['smg_worn', 20], ['crossbow', 20], ['pistol_silenced', 15], ['train_lever', 15], ['rifle_556', 10]],
  default: [['pistol_service', 30], ['smg_worn', 25], ['shotgun_pump', 25], ['shotgun_double', 20]],
};
export const TRAIN_GUNS = FOUND_GUNS.default.map(([id]) => id);
export const AMMO_CARD = { by: { train_lever: 0.23 }, cal: { '12g': 0.27, bolt: 0.23, nail: 0.67 } };
export const PARTS = { start: 30, win: [10, 14], bag: 8 };
export const TKINDS = ['mg', 'shot', 'flame', 'lamp', 'hmg', 'sniper', 'gren', 'mortar', 'ballista', 'nail', 'manual', 'lure', 'rack'];
export const TKIND_NAME = { mg: '機槍塔', shot: '霰彈塔', flame: '火焰塔', lamp: '探照燈', hmg: '重機槍塔', sniper: '狙擊塔', gren: '榴彈塔', mortar: '迫擊砲', ballista: '弩砲', nail: '釘槍塔', manual: '手動機槍座', lure: '誘餌喇叭', rack: '彈藥架' };
export const TBUILD = { mg: 30, shot: 35, flame: 40, lamp: 25, hmg: 45, sniper: 45, gren: 50, mortar: 60, ballista: 40, nail: 35, manual: 30, lure: 30, rack: 25 };
export const TSUPPORT = ['lamp', 'lure', 'rack'];
export const TLURE = { every: 20, on: 6, first: 3, dist: 6, near: 14, noise: 40 };
export const TRACK = { near: 8 };
export const TRAP_KINDS = ['wire', 'cheval', 'mine', 'barrel'];
export const TTRAP = {
  wire: { name: '通電鐵網', zap: 1.5, dmg: 30, stun: 0.6, boss: 0.5, uses: 24 },
  cheval: { name: '拒馬', max: 6, n: 40, r: 0.9, slowMul: 0.3, bossSlow: 0.7, dps: 14, every: 0.5, boss: 0.5 },
  mine: { name: '詭雷', max: 6, n: 1, r: 0.9, delay: 0.35, radius: 3, dmg: 220, boss: 0.5 },
  barrel: { name: '油桶', max: 4, n: 1, r: 0.8, radius: 3, dur: 16 },
};
export const TSHELL = { box: 12, cap: 24, win: 0.3, elite: 1 };
export const TSHELL_KINDS = ['gren', 'mortar'];
export function shellsOn(run) {
  return cleanBps(run?.bps).some((k) => TSHELL_KINDS.includes(k));
}
export const TGREN = { range: 15, arm: 3, rpm: 30, speed: 24, radius: 2.8, dmg: 150, direct: 40, ammo: 1, turn: 0.7, boss: 0.5, pen: 3, noise: 70 };
export const TMORTAR = { min: 4, range: 32, rpm: 15, fly: 1.6, spread: 0.8, radius: 3.6, dmg: 240, ammo: 1, boss: 0.5, pen: 3, noise: 90 };
export const TGUN_KINDS = ['mg', 'shot', 'hmg', 'sniper', 'ballista', 'nail', 'manual'];
export function buildKinds(run) {
  const bps = cleanBps(run?.bps);
  return TKINDS.filter((k) => !Object.hasOwn(BLUEPRINTS, k) || bps.includes(k));
}
export const TU_KINDS = ['mg', 'flame', 'shot', 'lamp', 'hmg', 'sniper', 'gren', 'mortar', 'ballista', 'nail', 'manual', 'lure', 'rack'];
export const TGUNS = {
  hmg: { range: 17, rpm: 180, dmg: 85, ammo: 2, pierce: 2, pen: 8, spread: 2, turn: 0.6, boss: 0.75, speed: 90, weapon: 'rifle_battle' },
  sniper: { range: 26, rpm: 40, dmg: 260, ammo: 3, pierce: 1, pen: 6, spread: 0.4, turn: 0.8, boss: 1, speed: 130, weapon: 'sniper_bolt', tough: true },
  ballista: { range: 18, rpm: 40, dmg: 170, ammo: 1, pierce: 3, pen: 4, spread: 0.6, turn: 0.8, boss: 0.5, speed: 50, weapon: 'train_xbow', bolt: true, quiet: true },
  nail: { range: 10, rpm: 200, dmg: 24, ammo: 1, pierce: 0, pen: 1, spread: 7, turn: 1.2, boss: 0.5, speed: 60, weapon: 'smg_silenced', quiet: true },
  manual: { range: 22, rpm: 600, dmg: 32, ammo: 1, pierce: 0, pen: 3, spread: 2.5, turn: 1, boss: 0.5, speed: 85, weapon: 'lmg_556', manual: true },
};
export const TMOD = {
  kinds: ['eco', 'power'], names: { eco: '省彈改裝', power: '強化改裝' },
  desc: { eco: '四發有一發不花子彈（火焰塔：燃料省兩成五）', power: '傷害 1.2 倍' },
  eco: { save: 0.25, fuel: 0.75 }, power: { dmg: 1.2 },
};
export const TSHIELD = { mul: 0.5 };
export const TAIM = { kinds: ['auto', 'tough', 'window'], names: { auto: '自動', tough: '先打硬的', window: '先打窗邊的' } };
export function cleanAim(v) {
  return TAIM.kinds.includes(v) ? v : 'auto';
}
export function cleanMod(v) {
  return TMOD.kinds.includes(v) ? v : null;
}
export const TBOLT = { box: 15, cap: 30, life: 300, max: 30 };
export const TNAIL = { per: 5, parts: 1, cap: 16, keep: 10 };
export const TSHOT = { range: 9, rpm: 100, pellets: 6, spread: 26, dmg: 14, ammo: 2, weapon: 'shotgun_pump' };
export const TFLAME = { fuel: 1, low: 0.5, keep: 2 };
export const TLAMP = { range: 16, half: 0.32, turn: 1.6, sweep: 0.5, slow: 0.75, boss: 0.9 };
export const TSPIKE = { cost: 12, dps: 20, hp: 600, boss: 0.5, tick: 0.5, low: 0.5, reach: 1.6 };
export const TTURRET = { spot: { x: 30.5, y: TOP + 3 }, build: 30, up: [25, 35, 45, 60], fix: 10, box: 60, cap: 120, winBox: 0.3, switchRange: 2.2, dmg: 36 };
export const TDROP = {
  life: 40,
  max: 24,
  table: [['parts', 0.25, [1, 2]], ['tammo', 0.02, [1, 1]], ['wood', 0.1, [1, 1]], ['cloth', 0.05, [1, 1]], ['mat', 0.04, [1, 1]], ['band', 0.01, [1, 1]], ['shell', 0.015, [1, 1]]],
};
export const TDROP_KINDS = ['tparts', 'ttammo', 'twood', 'tcloth', 'tmat', 'tband', 'tshell', 'tbolt'];
export const TDROP_NAMES = { tparts: '零件', ttammo: '砲塔彈藥箱', twood: '木板', tcloth: '乾淨的布', tmat: '材料', tband: '繃帶', tshell: '砲彈箱', tbolt: '弩砲的箭' };
export const TBOSS = { hold: 2.5, forget: 10, aggro: 14, see: 14 };
export const TZ = { hp: 160, alarm: 20 };
export const TGUN = {
  oneShot: { pistol_old: [0.12, 0.2], pistol_service: [0.15, 0.25], pistol_silenced: [0.2, 0.3], smg_worn: [0.05, 0.08], zw_nail: [0.05, 0.08], rifle_556: [0.08, 0.12], train_lever: [0.4, 0.6], crossbow: [0.35, 0.5], train_xbow: [0.35, 0.5] },
  shotgun: { near: 3, chance: [0.3, 0.08] },
  other: [0.1, 0.15],
  tough: ['armored', 'tank'],
  toughMul: 3,
};
export const THUMAN = {
  dmg: 0.5, per: 1, max: 6, far: 14, hunt: 2, give: 150,
  groups: {
    bandit: { type: 'tbandit', n: 4, name: '搶匪' },
    caravan: { type: 'tmerc', n: 3, name: '商隊護衛' },
    cult: { type: 'tcult', n: 4, name: '霧之教徒' },
    crew: { type: 'tcrew', n: 4, name: '別的車隊' },
  },
  loot: {
    tbandit: { ammo: [10, 20], count: [1, 2], table: [['train_coal', 25], ['train_parts', 25], ['med_bandage', 20], ['loot_cloth', 15], ['throw_frag', 10], ['med_firstaid', 5]] },
    tmerc: { ammo: [15, 30], count: [2, 3], table: [['train_parts', 25], ['med_bandage', 20], ['med_firstaid', 15], ['train_tammo', 15], ['throw_frag', 15], ['train_coal', 10]] },
    tcult: { ammo: [8, 16], count: [1, 2], table: [['med_bandage', 30], ['loot_cloth', 25], ['train_coal', 20], ['throw_frag', 15], ['med_firstaid', 10]] },
    tcrew: { ammo: [12, 24], count: [1, 3], table: [['train_coal', 30], ['train_parts', 25], ['train_tammo', 15], ['med_bandage', 15], ['throw_frag', 10], ['med_firstaid', 5]] },
  },
};
export const CULT = { bless: 0.6, after: 2 };
export const CURSE = { count: 1.2, parts: 1.3 };
export const RAID_KINDS = Object.keys(THUMAN.groups);
export const RAID_TYPES = new Set(Object.values(THUMAN.groups).map((g) => g.type));
export const isRaider = (e) => e?.kind === 'npc' && RAID_TYPES.has(e.type);
export const TBOX = { slots: 10 };
export const SEGS = 3;
export const SEG = [
  { count: 1, diff: 0, parts: 1, drive: 1, ammo: 1 },
  { count: 1.4, diff: 2, parts: 1.2, drive: 1.2, ammo: 1.2 },
  { count: 1.8, diff: 4, parts: 1.4, drive: 1.4, ammo: 1.4 },
];
export function segOf(run) {
  return SEG[Math.max(1, Math.min(SEGS, Number.isInteger(run?.seg) ? run.seg : 1)) - 1];
}
export const SEG_NAMES = ['第一段', '第二段', '第三段'];
export const LINE_Z = { 2: { chance: 0.14, types: ['zacid', 'zriot'] }, 3: { chance: 0.14, types: ['zwater', 'zsoak'] } };
export const LINES = [
  { name: '林場線', start: '林場站', end: '舊礦場站', names: ['北溪站', '黑沼站', '伐木場', '吊橋站', '山腳站', '白石鎮', '紅葉站', '霧谷站', '松嶺站', '石橋站', '老街站', '礦工村', '水壩站', '舊驛站', '竹林站', '鷹嘴站', '雲杉站', '炭窯站', '十字站', '溫泉站', '野薑站', '鐵橋站', '茶園站', '風口站', '梅林站', '杉林站', '磚窯站', '鹽田站', '水車站', '沙洲站', '蘆葦站', '楓橋站'] },
  { name: '市區線', start: '舊礦場站', end: '中央車站', names: ['紡織廠站', '舊城站', '鐘樓站', '市場站', '學院站', '醫院站', '公園站', '河堤站', '電廠站', '貨運站', '倉庫街', '紅磚站', '戲院站', '郵局站', '水塔站', '天橋站', '新村站', '工業區', '菸廠站', '糖廠站', '高架站', '地下道', '市政站', '報社站', '銀行站', '教堂站', '城門站', '環河站', '自來水站', '舊監獄站', '體育場站', '火葬場站'] },
  { name: '海港線', start: '中央車站', end: '海港站', names: ['鹽場站', '燈塔站', '漁村站', '防波堤', '船塢站', '冷凍廠', '貨櫃站', '海關站', '沙灘站', '海堤站', '礁岩站', '風車站', '蚵寮站', '魚市站', '造船廠', '海軍站', '砲台站', '要塞站', '岬角站', '海蝕洞', '潮間站', '紅樹林', '鹹水站', '貝殼站', '浪花站', '港口街', '舊碼頭', '漁港站', '海風站', '岸巡站', '鯨骨站', '霧笛站'] },
];
export const REWARD = {
  ammo: [12, 16],
  second: [['bandage', 0.4], ['wood', 0.3], ['fuel', 0.3], ['frag', 0.15]],
  wood: 3,
  fuel: 1,
  third: 0.3,
  thirdPool: [['bigammo', 0.22], ['firstaid', 0.22], ['adrenaline', 0.12], ['frag', 0.14], ['hike', 0.02]],
  elitePool: [['rifle', 0.25], ['bigammo', 0.25], ['firstaid', 0.25], ['frag', 0.25], ['milbag', 0.07], ['tvest', 0.15]],
  bigAmmo: [30, 40],
  deadBandage: 0.5,
};
export const REWARD_INFO = {
  ammo: { name: '子彈', unit: '發', desc: '手上那把槍的子彈' },
  bandage: { name: '繃帶', unit: '個', desc: '止血，慢慢回 15 生命' },
  wood: { name: '全隊木板', unit: '塊', desc: '釘窗戶用（大家共用）', team: true },
  fuel: { name: '全隊燃料', unit: '', desc: '開車用（大家共用）', team: true },
  splint: { name: '夾板', unit: '個', desc: '治好骨折' },
  bigammo: { name: '大盒子彈', unit: '發', desc: '手上那把槍的子彈（很多）' },
  firstaid: { name: '急救包', unit: '個', desc: '止血，馬上回 35 生命' },
  adrenaline: { name: '腎上腺素', unit: '個', desc: '回 20 生命、體力回滿，20 秒內跑不累' },
  rifle: { name: '5.56 突擊步槍', unit: '把', desc: '全自動 30 發（用 5.56，子彈很少）' },
  frag: { name: '破片手榴彈', unit: '顆', desc: 'G 丟出去，3 秒後爆炸（炸不到隊友，會炸到自己）' },
  hike: { name: '登山背包', unit: '個', desc: '背包 +10 格：放進背包，Tab 打開背包換上' },
  milbag: { name: '軍用背包', unit: '個', desc: '背包 +14 格：放進背包，Tab 打開背包換上' },
  tvest: { name: '戰術背心', unit: '件', desc: '背包 +5 格（穿在背心那一格，不擋子彈）：Tab 打開背包換上' },
};
export const MILES = { station: 1, elite: 3, boss: 10, pass: 2, clear: 20 };
export const MILE_KINDS = ['station', 'elite', 'boss', 'pass', 'clear'];
export const MILE_NAMES = ['到站', '守住精英的站', '打倒 Boss', '乘客平安下車', '通關'];
export const BOILER = { hp: 600, x: 45, y0: TOP + 1, y1: TOP + 4, stand: 44.3, aggro: 4, rush: ['tank'], dmg: 1, repair: { every: 0.5, parts: 1, hp: 15 }, rest: 0.35, warn: 3 };
export const CABDOOR = { cost: 20, hp: 300, repair: { every: 0.5, parts: 1, hp: 15 }, near: 1.6, warn: 3 };
export const DEPOT = { win: { cost: [15, 10], steel: [0, 2], tear: [1, 1.6, 2.5], names: ['木板', '鐵網', '鋼板'] }, boiler: { cost: 30, hp: 100, max: 3, more: 2, moreSeg: 3 } };
export function boilerUps(run) {
  return DEPOT.boiler.max + ((Number.isInteger(run?.seg) ? run.seg : 1) >= DEPOT.boiler.moreSeg ? DEPOT.boiler.more : 0);
}
export const WINX = {
  seg: 2, cost: 30, steel: 3,
  kinds: ['elec', 'spike', 'thick'],
  names: { elec: '電網', spike: '尖刺窗', thick: '厚鋼板' },
  desc: { elec: '拆窗戶的殭屍每 2.5 秒被電一下（35 傷害，停一下）', spike: '拆窗戶的殭屍一直被刺（每秒 15）；不會磨損', thick: '拆一片的時間 4 倍（鋼板 2.5 倍）' },
  elec: { every: 2.5, dmg: 35, boss: 0.5, stun: 0.6 },
  spike: { dps: 15, boss: 0.5, tick: 0.5 },
  thick: { tear: 4 },
};
export function cleanWinBr(v) {
  return WINX.kinds.includes(v) ? v : null;
}
export function winTear(run, wi) {
  if (run?.winX?.[wi] && run.winBr === 'thick') return WINX.thick.tear;
  return DEPOT.win.tear[run?.winLv?.[wi] ?? 0] ?? 1;
}
export function depotAt(st) {
  return Boolean(st) && (st.type === 'depot' || st.depot === true);
}
export function boilerMax(run) {
  return Math.round(BOILER.hp * locoOf(run).boiler) + Math.max(0, Math.min(DEPOT.boiler.max + DEPOT.boiler.more, run?.boilerUp ?? 0)) * DEPOT.boiler.hp;
}
export const XCAR = { w: 13, max: 4, fuel: 0.1, win: [{ side: 'n', dx: 3 }, { side: 's', dx: 7 }] };
export function maxCars(run) {
  return Math.min(XCAR.max, locoOf(run).cars);
}
export const CAR_TYPES = {
  store: { name: '倉庫車廂', cost: 30, slots: 24, desc: '全隊共用的置物櫃（24 格：槍、藥、材料都放得下），換站不會丟' },
  med: { name: '醫療車廂', cost: 35, heal: 0.2, cloth: 1, desc: '兩張醫療床：每一站每個人可以躺一次，回兩成生命；工作台的簡易繃帶少用一塊布' },
  look: { name: '瞭望車廂', cost: 25, night: 0.25,
    desc: '車頂的瞭望台：路線圖上看得到前面兩欄哪一站有人躲著、精英是哪一種 Boss、搜刮站是哪一種；晚上看得遠一點' },
  armor: { name: '裝甲車廂', cost: 45, desc: '鐵皮車廂：兩扇窗直接是鋼板；車廂中間多一個砲塔座（蓋砲塔、升級跟平車的一樣）' },
  ammo: { name: '彈藥車廂', cost: 35, seg: 2, box: 1, rack: 10, boom: { radius: 3.5, dmg: 60, cd: 20 },
    desc: '彈藥架：每一站每個人拿一次子彈（手上那把槍的）；到站全隊多一箱砲塔彈藥；每一座砲塔打完一箱都自己裝下一箱。會爆：炸到車廂裡面會連環爆' },
  work: { name: '工作車廂', cost: 30, seg: 2, desc: '第二張工作台（兩個人可以同時做東西）；工作台的土製炸彈、鐵皮護臂、砲塔彈藥箱、乘客的防咬護具要它' },
  oil: { name: '油罐車廂', cost: 30, seg: 2, fuel: 6, boom: { radius: 4, dmg: 40, cd: 20, burn: 4, dps: 15 },
    desc: '燃料上限 +6；火焰塔加燃料從油罐抽（不用全隊的燃料）。會爆：炸到車廂裡面會燒起來' },
  power: { name: '發電車廂', cost: 35, seg: 2, elec: 1.5, lamp: 6, night: 0.1, desc: '電網電得更痛（1.5 倍）；探照燈照得遠 6 格；車廂的燈：晚上、隧道裡看得遠一點' },
};
export const TSPEC = {
  seg: 2, cost: 40,
  kinds: ['ap', 'rapid', 'fire'],
  names: { ap: '穿甲彈', rapid: '速射', fire: '燃燒彈' },
  desc: { ap: '傷害 1.3 倍，打 Boss 不再減半', rapid: '射速 1.6 倍（子彈用得快）', fire: '打到的殭屍著火（3 秒、每秒 20）' },
  ap: { dmg: 1.3, pen: 6 }, rapid: { rate: 1.6 }, fire: { t: 3, dps: 20, boss: 0.5 },
};
export function cleanTspec(v) {
  return TSPEC.kinds.includes(v) ? v : null;
}
export function carOpen(run, id) {
  return Object.hasOwn(CAR_TYPES, id) && (Number.isInteger(run?.seg) ? run.seg : 1) >= (CAR_TYPES[id].seg ?? 1);
}
export const CAR_IDS = Object.keys(CAR_TYPES);
export const START_CAR = { add: 50, up: 30, upCars: { living: '生活車廂', flat: '平車' } };
export function cleanStart(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  if (v.k === 'add' && typeof v.id === 'string' && Object.hasOwn(CAR_TYPES, v.id) && !((CAR_TYPES[v.id].seg ?? 1) > 1)) return { k: 'add', id: v.id };
  if (v.k === 'up' && typeof v.id === 'string' && Object.hasOwn(START_CAR.upCars, v.id)) return { k: 'up', id: v.id };
  return null;
}
export function startCost(opt) {
  return !opt ? 0 : opt.k === 'add' ? START_CAR.add : START_CAR.up;
}
export function startPayment(sent, run, paidSeed) {
  const o = cleanStart(sent);
  if (!o || !run || (run.station ?? 0) !== 0 || run.seed === paidSeed) return 0;
  return startCost(o);
}
export function startMatches(opt, ev) {
  const o = cleanStart(opt);
  if (!o || !ev) return false;
  return o.k === 'add' ? ev.k === 0 && ev.t === CAR_IDS.indexOf(o.id) : ev.k === 1 && ev.t === Object.keys(START_CAR.upCars).indexOf(o.id);
}
export function startText(opt) {
  if (!opt) return '不加';
  return opt.k === 'add' ? `加掛${CAR_TYPES[opt.id].name}` : `升級${START_CAR.upCars[opt.id]}（窗戶都變鐵網）`;
}
export function trainLay(cars = [], flatX = false) {
  const ids = [...new Set(Array.isArray(cars) ? cars : [])].filter((t) => Object.hasOwn(CAR_TYPES, t)).slice(0, XCAR.max);
  const at = CARS.gapB.x + 1;
  const list = ids.map((type, i) => ({ type, x0: at + i * XCAR.w, x1: at + i * XCAR.w + XCAR.w - 2, gap: at + i * XCAR.w + XCAR.w - 1 }));
  const fx = list.length * XCAR.w;
  return {
    flatX: Boolean(flatX), fx, cars: list, w: TRAIN_MAP_W + fx,
    tender: { x0: CARS.tender.x0 + fx, x1: CARS.tender.x1 + fx }, gapC: CARS.gapC.x + fx, loco: { x0: CARS.loco.x0 + fx, x1: CARS.loco.x1 + fx },
    boiler: BOILER.x + fx, stand: BOILER.stand + fx,
  };
}
export const LAY0 = trainLay([]);
export function layOf(world) {
  return world?.zm?.train?.lay ?? LAY0;
}
export function layWindows(lay = LAY0) {
  const base = TRAIN_WINDOWS.map((w) => (w.car === 'loco' ? { ...w, x: w.x + lay.fx } : w));
  const extra = lay.cars.flatMap((c, i) => XCAR.win.map((q) => ({ car: c.type, xcar: i, side: q.side, x: c.x0 + q.dx, y: q.side === 'n' ? TOP : TOP + 5 })));
  return [...base, ...extra];
}
export function trainDoors(lay = LAY0) {
  const F = CARS.flat;
  return [
    { car: 'living', side: 'n', x: 17, y: TOP },
    { car: 'living', side: 's', x: LOOT_DOOR.x, y: TOP + 5 },
    ...lay.cars.flatMap((c) => [{ car: c.type, side: 'n', x: c.x0 + 5, y: TOP }, { car: c.type, side: 's', x: c.x0 + 5, y: TOP + 5 }]),
    { car: 'flat', side: 'n', x: F.x0 + 1, y: TOP },
    { car: 'flat', side: 's', x: F.x1 - 1, y: TOP + 5 },
  ];
}
export const shiftX = (lay) => (x) => (x >= CARS.tender.x0 ? x + lay.fx : x);
export function fieldOf(lay = LAY0) {
  const sx = shiftX(lay);
  const mid = lay.cars.flatMap((c) => [c.x0 + 5, c.x0 + 6]);
  return { gaps: [...FIELD.fenceGaps.map(sx), ...mid], trees: FIELD.trees.map((t) => ({ x: sx(t.x), y: t.y })) };
}
export function xcarProps(c) {
  const x = c.x0;
  if (c.type === 'store') {
    return [
      { kind: 'shelf', x: x + 1, y: TOP + 1, w: 2, h: 1 },
      { kind: 'locker', x: x + 6, y: TOP + 1, w: 4, h: 1 },
      { kind: 'shelf', x: x + 1, y: TOP + 4, w: 4, h: 1 },
      { kind: 'crate', x: x + 10, y: TOP + 4, w: 1, h: 1 },
    ];
  }
  if (c.type === 'med') {
    return [
      { kind: 'medbed', x: x + 6, y: TOP + 1, w: 2, h: 1 },
      { kind: 'medcab', x: x + 9, y: TOP + 1, w: 1, h: 1 },
      { kind: 'medbed', x: x + 2, y: TOP + 4, w: 2, h: 1 },
      { kind: 'medcab', x: x + 10, y: TOP + 4, w: 1, h: 1 },
    ];
  }
  if (c.type === 'look') {
    return [
      { kind: 'ladder', x: x + 6, y: TOP + 1, w: 1, h: 1 },
      { kind: 'maptable', x: x + 1, y: TOP + 4, w: 2, h: 1 },
      { kind: 'crate', x: x + 10, y: TOP + 4, w: 1, h: 1 },
    ];
  }
  if (c.type === 'work') {
    return [
      { kind: 'bench', x: x + 8, y: TOP + 1, w: 2, h: 1 },
      { kind: 'shelf', x: x + 1, y: TOP + 4, w: 3, h: 1 },
      { kind: 'crate', x: x + 10, y: TOP + 4, w: 1, h: 1 },
    ];
  }
  if (c.type === 'oil') {
    return [
      { kind: 'tank', x: x + 1, y: TOP + 1, w: 2, h: 1 },
      { kind: 'tank', x: x + 8, y: TOP + 1, w: 3, h: 1 },
      { kind: 'barrel', x: x + 1, y: TOP + 4, w: 1, h: 1 },
      { kind: 'barrel', x: x + 10, y: TOP + 4, w: 1, h: 1 },
    ];
  }
  if (c.type === 'power') {
    return [
      { kind: 'gen', x: x + 8, y: TOP + 1, w: 3, h: 1 },
      { kind: 'fusebox', x: x + 1, y: TOP + 1, w: 1, h: 1 },
      { kind: 'gen', x: x + 1, y: TOP + 4, w: 2, h: 1 },
    ];
  }
  if (c.type === 'ammo') {
    return [
      { kind: 'ammo', x: x + 1, y: TOP + 1, w: 2, h: 1 },
      { kind: 'ammo', x: x + 9, y: TOP + 1, w: 2, h: 1 },
      { kind: 'ammo', x: x + 1, y: TOP + 4, w: 2, h: 1 },
      { kind: 'crate', x: x + 10, y: TOP + 4, w: 1, h: 1 },
    ];
  }
  if (c.type === 'armor') {
    return [
      { kind: 'ammo', x: x + 1, y: TOP + 1, w: 2, h: 1 },
      { kind: 'ammo', x: x + 9, y: TOP + 1, w: 2, h: 1 },
      { kind: 'ammo', x: x + 1, y: TOP + 4, w: 2, h: 1 },
      { kind: 'crate', x: x + 10, y: TOP + 4, w: 1, h: 1 },
    ];
  }
  return [];
}
export function turretSpots(lay = LAY0) {
  const armor = lay.cars.find((c) => c.type === 'armor');
  return [TTURRET.spot, armor ? { x: armor.x0 + 6.5, y: TOP + 3 } : null, lay.flatX ? FLATX.spots[0] : null, lay.flatX ? FLATX.spots[1] : null, { x: lay.loco.x1 + 1.5, y: TOP + 3, use: { x: lay.boiler - 2, y: TOP }, front: true }];
}
export function tunnelView(world, torch = false) {
  const look = (layOf(world).cars.some((c) => c.type === 'look') ? CAR_TYPES.look.night : 0) + (layOf(world).cars.some((c) => c.type === 'power') ? CAR_TYPES.power.night : 0);
  const lamp = hasLup(world?.zm?.train?.run, 'lamp') ? LOCO_UPS.lamp.night : 0;
  return Math.min(1, DRIVE_SECS.tunnel.view + (torch ? NIGHT.torch - NIGHT.view : 0) + look + lamp);
}
export function nightView(world, torch = false) {
  const look = (layOf(world).cars.some((c) => c.type === 'look') ? CAR_TYPES.look.night : 0) + (layOf(world).cars.some((c) => c.type === 'power') ? CAR_TYPES.power.night : 0);
  const lamp = hasLup(world?.zm?.train?.run, 'lamp') ? LOCO_UPS.lamp.night : 0;
  return Math.min(1, (torch ? NIGHT.torch : NIGHT.view) + look + lamp);
}
export const LOCO_UPS = {
  eco: { name: '省煤器', cost: 30, desc: '燃料少燒 15%', fuel: 0.85 },
  tender: { name: '煤水車擴充', cost: 25, desc: '燃料上限 +4（12 → 16）', cap: 4 },
  armor: { name: '車頭裝甲', cost: 30, desc: '鍋爐被殭屍打少兩成五', bdmg: 0.75 },
  catcher: { name: '排障器', cost: 20, desc: '快檔的時候樹枝打不掉木板' },
  lamp: { name: '探照大燈', cost: 20, desc: '晚上看得遠一點（多一成五）', night: 0.15 },
  horn: { name: '驅屍汽笛', cost: 30, desc: '駕駛室拉汽笛（E）：窗外的殭屍嚇跑 6 秒，冷卻 60 秒；但會引來更多殭屍' },
  vent: { name: '蒸汽噴口', cost: 30, desc: '駕駛室開蒸汽閥（E）：燙傷煤水車、駕駛室、車頭附近的殭屍；每噴一次燃料 -0.5' },
  flatx: { name: '平車擴充', cost: 40, seg: 3, desc: '平車多兩個砲塔座（下一段路開始；蓋、升級跟原本的一樣）' },
  blr1: { name: '鍋爐 Lv1', cost: 25, seg: 3, speed: 0.08, desc: '開車快 8%（追上來的殭屍少一點、早一點到站）' },
  blr2: { name: '鍋爐 Lv2', cost: 35, seg: 3, need: 'blr1', speed: 0.08, desc: '再快 8%（要先裝 Lv1）' },
  blr3: { name: '鍋爐 Lv3', cost: 45, seg: 3, need: 'blr2', speed: 0.08, desc: '再快 8%（要先裝 Lv2）' },
};
export function lupOpen(run, id) {
  const u = LOCO_UPS[id];
  if (!u) return false;
  if ((Number.isInteger(run?.seg) ? run.seg : 1) < (u.seg ?? 1)) return false;
  return !u.need || hasLup(run, u.need);
}
export function locoSpeedMul(run) {
  return 1 + ['blr1', 'blr2', 'blr3'].reduce((s, id) => s + (hasLup(run, id) ? LOCO_UPS[id].speed : 0), 0);
}
export const FLATX = { spots: [{ x: 27.5, y: TOP + 3 }, { x: 33.5, y: TOP + 3 }] };
export const THORN = { t: 6, away: 7, cd: 60, more: 6, noise: 80, near: 12 };
export const TVENT = { dmg: 80, boss: 0.5, fuel: 0.5, cd: 8, slow: 3 };
export const LOCO_UP_IDS = Object.keys(LOCO_UPS);
export function hasLup(run, id) {
  return Array.isArray(run?.lups) && run.lups.includes(id);
}
export function cleanLups(v) {
  return Array.isArray(v) ? [...new Set(v.filter((id) => typeof id === 'string' && Object.hasOwn(LOCO_UPS, id)))] : [];
}
export function fuelCap(run) {
  return ROUTE.fuelCap + (hasLup(run, 'tender') ? LOCO_UPS.tender.cap : 0) + ((run?.cars ?? []).includes('oil') ? CAR_TYPES.oil.fuel : 0);
}
