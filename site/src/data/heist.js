import { F } from '../sim/tiles.js';
export const HEIST_MAPS = ['heist_jewelry', 'heist_bank', 'heist_mall', 'heist_tower', 'heist_truck', 'heist_police'];
export const CLASSES = {
  mastermind: { name: '指揮官', dep: 'medbag', passive: '扶隊友快一倍', desc: '隊伍的醫生：醫療包補滿生命、倒地次數歸零。' },
  enforcer: { name: '執法者', dep: 'ammobag', passive: '護甲條多 20%', desc: '扛傷害：彈藥包把每個人的子彈補滿。' },
  technician: { name: '技術員', dep: 'sentry', passive: '自己裝的鑽頭快 20%', desc: '鑽頭和砲塔：哨戒砲塔自動打附近的警察。' },
  ghost: { name: '幽靈', dep: 'ecm', passive: '10% 機率閃過子彈、走路聲音小一半', desc: '靈活：干擾器讓附近的警察一陣一陣暈眩。' },
};
export const CLASS_IDS = Object.keys(CLASSES);
export const DEPLOYS = {
  medbag: { name: '醫療包', uses: 4 },
  ammobag: { name: '彈藥包', uses: 4 },
  sentry: { name: '哨戒砲塔', ammo: 180, range: 13, rpm: 420, dmg: 21, pen: 3, spread: 4, speed: 80, turn: 4, weapon: 'lmg_556', hp: 300, fix: 5, load: 1.2, shell: 3, back: 1.6 },
  ecm: { name: '干擾器', dur: 12, every: 2, radius: 10, stun: 1.6 },
};
export const HEIST = {
  armor: [0, 30, 45, 60, 80, 100, 125],
  regenDelay: 3,
  regenTime: 1.5,
  downs: 3,
  firstAid: 2,
  soloAid: 1,
  grenades: 2,
  enforcer: 1.2,
  revive: 0.5,
  drill: 1.2,
  dodge: 0.1,
  quiet: 0.5,
  copDmg: 0.4,
  copHp: 0.6,
  mags: 10,
  reserve: { primary: [60, 400], secondary: [30, 160] },
  ammoTier: 2,
  pickup: 0.5,
  pickupFrac: 0.3,
  pickupLife: 30,
  allOut: 0.1,
  escapeHold: 2,
  bodies: 20,
  maxBodies: 30,
};
export const BAGS = {
  money: { name: '錢袋', value: 6000, speed: 0.9, sprint: true, throw: 6 },
  jewel: { name: '珠寶袋', value: 3000, speed: 0.95, sprint: true, throw: 6.5 },
  gold: { name: '金條袋', value: 12000, speed: 0.65, sprint: false, throw: 3.5 },
  goods: { name: '名牌包', value: 2500, speed: 0.95, sprint: true, throw: 6.5 },
  data: { name: '硬碟', value: 7000, speed: 0.95, sprint: true, throw: 7 },
  evidence: { name: '證物', value: 4500, speed: 0.95, sprint: true, throw: 6.5 },
  file: { name: '關鍵證物', value: 20000, speed: 1, sprint: true, throw: 8 },
  guns: { name: '武器箱', value: 8000, speed: 0.75, sprint: false, throw: 4 },
  body: { name: '屍袋', value: 0, speed: 0.7, sprint: false, throw: 3.5 },
};
export const BAG_KINDS = Object.keys(BAGS);
export const ARMORY = {
  primary: {
    smg_worn: 0, shotgun_pump: 8000, rifle_carbine: 12000, smg_compact: 15000, smg_45: 15000, shotgun_police: 20000,
    rifle_ar: 25000, rifle_556: 30000, rifle_marksman: 35000, shotgun_auto: 45000, smg_rapid: 45000,
    rifle_battle: 60000, rifle_dmr: 60000, lmg_556: 80000, rifle_mil: 120000, smg_silenced: 32000, rifle_silenced: 70000,
  },
  secondary: { pistol_service: 0, pistol_revolver: 6000, pistol_45: 9000, pistol_silenced: 10000, shotgun_short: 12000, pistol_auto: 14000 },
  armor: [0, 0, 0, 15000, 35000, 60000, 100000],
  throw: { throw_smoke: 5000, throw_flash: 7000, throw_molotov: 9000 },
};
export const THROW_KIT = { throw_flash: 3, throw_smoke: 2, throw_molotov: 2 };
export const STARTER = { primary: 'smg_worn', secondary: 'pistol_service', armor: 2, cls: 'enforcer', throw: '' };
export const POLICE = {
  maxAlive: 20,
  cap: [8, 10, 13, 15, 16],
  every: [4, 3, 2.5, 2.1, 1.8],
  mix: [{ cop: 80, swat: 20 }, { cop: 50, swat: 40, heavy: 10 }, { cop: 30, swat: 50, heavy: 20 }, { cop: 20, swat: 50, heavy: 30 }],
  snipers: [0, 1, 1, 2],
  far: 12,
  hunt: 2.5,
};
export const POLICE_TYPES = ['cop', 'swat', 'heavy', 'hsniper', 'hshield', 'htaser', 'hcloaker', 'hdozer'];
export const PUSH = { stop: 8, cone: 0.45, react: [0.12, 0.25], taunt: [3, 5], wait: [8, 6, 5, 4], share: [1 / 3, 1 / 2, 1], commit: 25, drift: 4, flashWait: 1.9 };
export const SPECIALS = {
  hshield: { from: 2, max: 2, w: 14 },
  htaser: { from: 2, max: 1, w: 9 },
  hcloaker: { from: 3, max: 1, w: 7 },
  hdozer: { from: 3, max: 1, w: 5 },
};
export const SHIELD = { arc: 140, pen: 4 };
export const TASER = { range: 9, windup: 0.8, hold: 4, keep: 11, cooldown: 7, spread: 2.5 };
export const CLOAKER = { charge: 4, dash: 7.5, dashT: 0.9, flee: 4, cooldown: 8 };
export const HOSTAGE = { trade: 2, bonus: 5, max: 15 };
export const DIFFS = [
  { name: '普通', copDmg: HEIST.copDmg, hp: 1, cap: 1, every: 1, spec: 0, detect: 1, pay: 1, xp: 1, level: 0, alarm: 1 },
  { name: '困難', copDmg: 0.7, hp: 1.15, cap: 1.15, every: 0.9, spec: 1, detect: 1.15, pay: 1.6, xp: 1.4, level: 0, alarm: 0.8 },
  { name: '非常困難', copDmg: 0.9, hp: 1.3, cap: 1.3, every: 0.8, spec: 1, detect: 1.3, pay: 2.4, xp: 1.9, level: 12, alarm: 0.6 },
  { name: '超殺', copDmg: 1.1, hp: 1.5, cap: 1.45, every: 0.7, spec: 2, detect: 1.5, pay: 3.5, xp: 2.6, level: 24, alarm: 0.5 },
];
export const cleanDiff = (d) => (Number.isInteger(d) && d >= 0 && d < DIFFS.length ? d : 0);
export const STEALTH = {
  mask: 1, pager: 12, pagerHold: 2.5, pagers: 2, tie: 1.2, call: 8, civSee: 10,
  cam: { range: 11, cone: 70, sweep: 45, speed: 0.4, fill: 1.4 }, broken: 2,
  console: 3, code: 2, vault: 3, smash: 16, bonus: 0.3, civPenalty: 0.05, civMax: 0.5, xp: 1500,
  see: { near: 1, from: 1.5, per: 0.3 },
  dark: 1.6,
  torch: { range: 6, cone: 40 },
  pick: 4,
  escort: { reach: 1.4, grace: 10, camCool: 15 },
  wait: [2.5, 4.5],
  bodyBags: 2, bag: 2, dump: 1, subdue: 1.5, behind: 70,
};
export const HOLD_NAMES = { hsdrill: '鑽頭', hscase: '打破珠寶櫃', hsc4: '裝炸藥', hstie: '綁起來', hscode: '問密碼', hspager: '回呼叫器', hsconsole: '讓監視器重播畫面', hsshelf: '拿名牌包', hsvault: '輸入密碼', hstrade: '交換人質', hslocker: '打開證物櫃', hsrack: '拿武器箱', hsfile: '查檔案', hsload: '補砲塔的子彈', hsfix: '修砲塔', hspick: '撬鎖', hsbody: '裝屍袋', hsdump: '藏屍袋', hssubdue: '制伏' };
export const HOLD_KINDS = Object.keys(HOLD_NAMES);
export const DRILL = { place: 1.5, fix: 2, noise: 30 };
export const SMASH = 1.2;
export const CLIMB = { speed: 1.7, bag: 0.5, blast: 0.7 };
export const EVIDENCE = { locker: 1.5, rack: 1.5, records: 4, noise: 6 };
export const HEIST_LAYOUTS = {
  heist_jewelry: {
    name: '銀樓', w: 56, h: 44,
    open: [
      [13, 1, 32, 4, F.CONCRETE],
      [13, 1, 4, 15, F.CONCRETE],
      [39, 1, 6, 15, F.CONCRETE],
      [0, 16, 56, 2, F.CONCRETE],
      [0, 18, 56, 6, F.ASPHALT],
      [0, 24, 56, 2, F.CONCRETE],
      [18, 26, 20, 10, F.ASPHALT],
      [26, 36, 4, 8, F.ASPHALT],
    ],
    building: {
      x: 17, y: 5, floor: F.WOOD,
      rows: [
        '##########D########X##',
        '#....#..........#k...#',
        '#.Z..D..........D....#',
        '#....#..oo..oo..#..Q.#',
        '######..........######',
        '#..J...J......J...J..#',
        '#.....u........u.....D',
        'D......CC......CC....#',
        '#..J...J......J...J..#',
        '#...............u....#',
        '####WWW##DD##WWW######',
      ],
    },
    shops: [
      {
        name: '花店', x: 6, y: 26, floor: F.WOOD,
        rows: [
          '##WW#DD#WW##',
          '#..........#',
          '#.kk..ooo..#',
          '#.kk.......D',
          '#..........#',
          '#.kk...C...#',
          '#.kk...C...#',
          '############',
        ],
      },
      {
        name: '藥局', x: 38, y: 26, floor: F.CONCRETE,
        rows: [
          '##WW#DD#WW##',
          '#..........#',
          '#..kkkk.kk.#',
          'D..........#',
          '#..kkkk.kk.#',
          '#..........#',
          '#.CCC......#',
          '############',
        ],
      },
    ],
    covers: [[6, 19, 'v'], [33, 21, 'v'], [44, 18, 'v'], [21, 32, 'v'], [31, 28, 'v'], [10, 25, 'T'], [44, 24, 'T'], [2, 21, 'x'], [2, 22, 'x'], [53, 19, 'x'], [53, 20, 'x']],
    vans: [
      { x: 47, y: 21, zone: [45, 20, 53, 24] },
      { x: 20, y: 28, zone: [19, 27, 26, 31] },
    ],
    police: [[0.5, 20.5], [55.5, 20.5], [27.5, 43.5], [13.5, 2.5]],
    snipers: [[3.5, 25], [52.5, 25]],
    alarm: 18, assault: 80, rest: 25,
    minBags: 3,
    drill: { time: 45, jams: [1, 2] },
    safeBags: ['jewel', 'jewel', 'money'],
    safeAt: '後面房間',
    guards: 2,
    cameras: [[0, 6, 0], [21, 8, 180], [12, 0, 90]],
    restricted: [[1, 1, 4, 3], [17, 1, 4, 3]],
    operator: [19, 2, 90],
    patrols: [
      [[19, 11, 3], [36, 11, 3], [36, 14, 2], [19, 14, 2]],
      [[28, 7, 3], [27, 3, 2], [36, 3, 3], [42, 3, 2], [42, 11, 3], [30, 9, 2]],
      [[19, 13, 2], [15, 12, 2], [15, 3, 3], [24, 3, 2], [24, 8, 3]],
    ],
    dark: [[13, 1, 32, 4], [13, 5, 4, 11], [39, 5, 6, 11]],
    props: [[20, 1, 'U'], [41, 1, 'U']],
  },
  heist_bank: {
    name: '銀行', w: 70, h: 52,
    open: [
      [14, 2, 44, 4, F.CONCRETE],
      [14, 2, 4, 28, F.CONCRETE],
      [52, 2, 6, 28, F.CONCRETE],
      [0, 30, 70, 2, F.CONCRETE],
      [0, 32, 70, 6, F.ASPHALT],
      [0, 38, 70, 2, F.CONCRETE],
      [32, 40, 6, 12, F.ASPHALT],
    ],
    building: {
      x: 18, y: 6, floor: F.CONCRETE,
      rows: [
        '############################X#####',
        '#M.M.M.M.M.M###k......k#k........#',
        '#...........###...h....#....h....#',
        '#G.G.....G.G###..n.....#........Q#',
        '#...........###k.......#........k#',
        '#M.........M######D#########D#####',
        '#...........###..................#',
        '#M.........M###....u........u....#',
        '######VV#######..................D',
        '#.............#..................#',
        '#.............K..................#',
        '#.............#..................#',
        '###############CCDCCCCCCCCCCCDCCC#',
        '#................................#',
        '#..ooo.u.##......u.....##...ooo..#',
        '#........##............##........#',
        'D................................#',
        '#..ooo...................ooo.....#',
        '#................................D',
        '#........##............##........#',
        '#..ooo...##u...oooo..u.##...ooo..#',
        '#................................#',
        '#................................#',
        '####WWW###WWW##DDDD###WWW###WWW###',
      ],
    },
    shops: [
      {
        name: '咖啡店', x: 18, y: 40, floor: F.WOOD,
        rows: [
          '###WW#DD#WW###',
          '#............#',
          '#.kk..kk..C..#',
          '#.kk..kk..C..#',
          '#.........C..D',
          '#.kk..kk.....#',
          '#.kk..kk.....#',
          '##############',
        ],
      },
      {
        name: '便利商店', x: 38, y: 40, floor: F.CONCRETE,
        rows: [
          '###WW#DD#WW###',
          '#............#',
          '#.kkkk..kkkk.#',
          'D............#',
          '#.kkkk..kkkk.#',
          '#............#',
          '#.CC.........#',
          '##############',
        ],
      },
    ],
    props: [[21, 31, 'oo'], [47, 31, 'oo'], [6, 38, 'ooo'], [60, 38, 'ooo'], [24, 2, 'U'], [38, 2, 'U']],
    covers: [[12, 33, 'v'], [25, 35, 'v'], [41, 33, 'v'], [59, 35, 'v'], [19, 39, 'T'], [50, 39, 'T'], [12, 38, 'x'], [13, 38, 'x'], [55, 31, 'x'], [56, 31, 'x'], [2, 33, 'x'], [2, 34, 'x'], [67, 35, 'x'], [67, 36, 'x']],
    vans: [
      { x: 4, y: 34, zone: [3, 33, 10, 37] },
      { x: 44, y: 2, zone: [42, 2, 50, 6] },
    ],
    police: [[0.5, 34.5], [69.5, 34.5], [34.5, 51.5], [56.5, 2.5]],
    snipers: [[2.5, 39], [67.5, 39]],
    alarm: 35, assault: 110, rest: 30,
    minBags: 4,
    drill: { time: 90, jams: [1, 2] },
    money: [6, 8],
    gold: [2, 3],
    card: { at: '經理辦公室', to: '金庫走廊', open: '金庫在走廊裡面' },
    guards: 3,
    cameras: [[0, 14, 15], [33, 14, 165], [33, 10, 180], [7, 12, 270]],
    restricted: [[1, 1, 32, 11]],
    operator: [31, 3, 0],
    patrols: [
      [[21, 21, 3], [21, 28, 2], [33, 28, 2], [33, 21, 3]],
      [[38, 21, 3], [49, 21, 2], [49, 28, 3], [38, 28, 2]],
      [[36, 20, 2], [34, 14, 3], [37, 9, 3], [48, 15, 3], [47, 19, 2]],
      [[49, 14, 2], [55, 12, 2], [54, 4, 3], [47, 5, 3], [30, 3, 2], [16, 4, 3], [16, 22, 2], [22, 22, 2], [36, 16, 2]],
    ],
    dark: [[14, 2, 44, 4], [14, 6, 4, 24], [52, 6, 6, 24]],
  },
  heist_mall: {
    name: '百貨公司', w: 72, h: 52,
    open: [
      [28, 2, 30, 8, F.ASPHALT],
      [10, 2, 18, 4, F.CONCRETE],
      [10, 2, 6, 34, F.CONCRETE],
      [56, 2, 6, 34, F.CONCRETE],
      [0, 36, 72, 2, F.CONCRETE],
      [0, 38, 72, 6, F.ASPHALT],
      [0, 44, 72, 2, F.CONCRETE],
      [33, 46, 6, 6, F.ASPHALT],
    ],
    building: {
      x: 16, y: 10, floor: F.WOOD,
      rows: [
        '#############################D##########',
        '#.......k#k...Z...k#k.................k#',
        '#.......Q#.........#.....u.............#',
        'X........#.........#...................#',
        '#........#....u....#...................#',
        '####D#########D#############D###########',
        '#......................................#',
        '#......................................#',
        '###################D####################',
        '#......................................#',
        '#.S..S..S..............................#',
        '#..........u..................J...J....#',
        '#.............##.........##............#',
        '#.S..S..S.....##.........##............#',
        '#..........................u...........D',
        '#.................CCCC........J...J....#',
        '#.S..S..S..............................#',
        '#...................................u..#',
        '#......................................#',
        '#.S..S........##.........##...J...J....#',
        '#.............##.........##............#',
        'D...................u..................#',
        '#.....u.ooo.......oooo.........ooo.....#',
        '#......................................#',
        '#......................................#',
        '###WWW###WWW######DDDD######WWW###WWW###',
      ],
    },
    shops: [
      {
        name: '書店', x: 20, y: 46, floor: F.WOOD,
        rows: [
          '##WW#DD#WW###',
          '#...........#',
          '#.kkk..kkk..D',
          '#...........#',
          '#.kkk..kkk..#',
          '#############',
        ],
      },
      {
        name: '速食店', x: 39, y: 46, floor: F.CONCRETE,
        rows: [
          '###WW#DD#WW##',
          '#...........#',
          'D..kk..kk...#',
          '#...........#',
          '#..CCCC.....#',
          '#############',
        ],
      },
    ],
    props: [[30, 37, 'oo'], [42, 37, 'oo'], [20, 2, 'U'], [52, 2, 'U']],
    covers: [[8, 39, 'v'], [48, 40, 'v'], [60, 38, 'v'], [32, 5, 'x'], [33, 5, 'x'], [31, 45, 'T'], [50, 45, 'T'], [2, 40, 'x'], [2, 41, 'x'], [69, 40, 'x'], [69, 41, 'x']],
    vans: [
      { x: 40, y: 3, zone: [37, 2, 47, 9] },
      { x: 20, y: 39, zone: [18, 38, 26, 43] },
    ],
    police: [[0.5, 40.5], [71.5, 40.5], [35.5, 51.5], [12.5, 2.5]],
    snipers: [[3.5, 45], [68.5, 45]],
    alarm: 22, assault: 95, rest: 28,
    minBags: 5,
    drill: { time: 60, jams: [1, 2] },
    safeBags: ['money', 'money', 'money'],
    safeAt: '現金室',
    guards: 3,
    cameras: [[0, 12, 0], [39, 12, 180], [24, 25, 270], [39, 6, 180], [9, 3, 0]],
    restricted: [[1, 1, 38, 7]],
    operator: [7, 2, 0],
    patrols: [
      [[19, 20, 3], [27, 25, 2], [19, 33, 3], [28, 32, 2]],
      [[44, 20, 3], [53, 25, 2], [52, 33, 3], [40, 29, 2]],
      [[18, 16, 3], [53, 17, 2], [50, 13, 3], [45, 6, 3], [32, 4, 2], [35, 16, 2]],
      [[20, 30, 2], [13, 30, 2], [13, 13, 3], [14, 4, 2], [30, 7, 3], [45, 12, 2], [35, 20, 2]],
    ],
    dark: [[10, 2, 18, 4], [10, 6, 6, 30], [28, 2, 30, 8], [56, 10, 6, 26]],
  },
  heist_tower: {
    name: '公司大樓', w: 76, h: 52,
    open: [
      [8, 2, 60, 8, F.ASPHALT],
      [8, 2, 6, 34, F.CONCRETE],
      [62, 2, 6, 34, F.CONCRETE],
      [0, 36, 76, 2, F.CONCRETE],
      [0, 38, 76, 6, F.ASPHALT],
      [0, 44, 76, 2, F.CONCRETE],
      [35, 46, 6, 6, F.ASPHALT],
    ],
    building: {
      x: 14, y: 10, floor: F.CONCRETE,
      rows: [
        '########################X#####D#################',
        '#P.P.P..#...........#.....h#........#.......Z..#',
        '#.......#.kk.kk.kk..#......#........#..........#',
        '#P..P..P#...........#Q.....D........D....n.....#',
        '###VV####...........#......#........#..h.......#',
        '#.........kk.kk.kk..########........#####D######',
        '#...................#...............#..........#',
        '#.........k.k.k.k...#..k..u....k....D...h..u...#',
        '#...................#...............#..........#',
        '##############K###############D#################',
        '#..............................................#',
        '#..kk..kk..kk..kk....#......##.........##......#',
        '#..u.....u........u..#......##.........##......#',
        '#..kk..kk..kk..kk....#.........................#',
        'D..............................................#',
        '#..kk..kk..kk..kk.............CCCCCC...........#',
        '#.......u.........u.......u....................#',
        '#..kk..kk..kk..kk....#.........................#',
        '#....................#.ooo.....u.........u.ooo.D',
        '#..kk..kk..kk..kk....#.........................#',
        '#.........u..........#......##.........##......#',
        '#....................#......##.........##......#',
        '#....................#..oooo.............ooo...#',
        '#....................#.........................#',
        '#..............................................#',
        '###WWW###WWW######D#####DDDD#####WWW###WWW######',
      ],
    },
    shops: [
      {
        name: '便當店', x: 22, y: 46, floor: F.WOOD,
        rows: [
          '##WW#DD#WW###',
          '#...........#',
          '#.kkk..kkk..D',
          '#...........#',
          '#.kkk..CCC..#',
          '#############',
        ],
      },
      {
        name: '飲料店', x: 41, y: 46, floor: F.CONCRETE,
        rows: [
          '###WW#DD#WW##',
          '#...........#',
          'D..kk..kk...#',
          '#...........#',
          '#..CCCC.....#',
          '#############',
        ],
      },
    ],
    props: [[30, 37, 'oo'], [46, 37, 'oo'], [16, 2, 'U'], [60, 2, 'U']],
    covers: [[10, 39, 'v'], [46, 40, 'v'], [60, 38, 'v'], [30, 5, 'x'], [31, 5, 'x'], [33, 45, 'T'], [52, 45, 'T'], [2, 40, 'x'], [2, 41, 'x'], [73, 40, 'x'], [73, 41, 'x']],
    vans: [
      { x: 50, y: 4, zone: [47, 2, 58, 10] },
      { x: 22, y: 39, zone: [20, 38, 28, 43] },
    ],
    police: [[0.5, 40.5], [75.5, 40.5], [37.5, 51.5], [8.5, 2.5]],
    snipers: [[3.5, 45], [72.5, 45]],
    alarm: 35, assault: 100, rest: 30,
    minBags: 4,
    drill: { time: 90, safe: 45, jams: [2, 3] },
    hack: true,
    data: [4, 5],
    safeBags: ['money', 'money'],
    safeAt: ' CEO ',
    card: { at: '保全室、CEO、秘書', to: '機房', open: '伺服器在機房裡面' },
    guards: 3,
    cameras: [[0, 15, 0], [47, 15, 180], [30, 25, 270], [20, 7, 180], [36, 2, 180]],
    restricted: [[1, 1, 46, 8]],
    operator: [22, 3, 180],
    patrols: [
      [[16, 20, 2], [34, 20, 2], [34, 33, 3], [16, 33, 2]],
      [[40, 22, 2], [60, 22, 3], [60, 33, 2], [40, 33, 2]],
      [[44, 21, 2], [45, 16, 3], [46, 12, 2], [57, 12, 3], [58, 17, 3], [45, 18, 2]],
      [[44, 13, 2], [44, 6, 3], [38, 7, 3], [24, 5, 3], [10, 8, 2], [10, 24, 3], [18, 24, 2], [42, 20, 2]],
    ],
    dark: [[8, 2, 32, 8], [50, 2, 18, 8], [8, 10, 6, 26], [62, 10, 6, 26]],
  },
  heist_truck: {
    name: '運鈔車', w: 64, h: 44,
    open: [
      [4, 4, 23, 3, F.CONCRETE],
      [4, 4, 2, 13, F.CONCRETE],
      [0, 17, 64, 2, F.CONCRETE],
      [0, 19, 64, 8, F.ASPHALT],
      [0, 27, 64, 2, F.CONCRETE],
      [27, 0, 2, 44, F.CONCRETE],
      [29, 0, 8, 44, F.ASPHALT],
      [37, 0, 2, 44, F.CONCRETE],
      [46, 29, 4, 2, F.ASPHALT],
      [42, 31, 16, 9, F.ASPHALT],
    ],
    building: {
      x: 6, y: 7, floor: F.WOOD,
      rows: [
        '##X#############',
        '#.....#k.k.k.k.#',
        '#.....D........#',
        '#k.kQ.#.k.k.k..#',
        '#######........#',
        '#...u..........#',
        '#.CCC......u...#',
        '#..u...........#',
        '#.....u......kk#',
        '###WWW#DD#WWW###',
      ],
    },
    shops: [
      {
        name: '咖啡店', x: 39, y: 8, floor: F.WOOD,
        rows: [
          '##############',
          '#............#',
          '#.kk..kk..CC.#',
          'D............#',
          '#.kk..kk.....#',
          '#............#',
          '#.kk..kk..oo.#',
          '#............#',
          '##WW##DD#WW###',
        ],
      },
      {
        name: '加油站商店', x: 12, y: 29, floor: F.CONCRETE,
        rows: [
          '###WW#DD###WW##',
          '#.............#',
          '#.kkk..kkk..C.#',
          '#.............D',
          '#.kkk..kkk..C.#',
          '#.............#',
          '#..oo.....oo..#',
          '#.............#',
          '###############',
        ],
      },
    ],
    props: [[2, 18, 'oo'], [6, 4, 'U'], [22, 4, 'U'], [57, 39, 'U']],
    covers: [[24, 20, 'v'], [13, 23, 'v'], [47, 23, 'v'], [31, 9, 'v'], [32, 34, 'v'], [20, 28, 'T'], [10, 28, 'T'], [44, 17, 'T'], [2, 23, 'x'], [2, 24, 'x'], [61, 20, 'x'], [61, 21, 'x']],
    vans: [
      { x: 48, y: 35, zone: [44, 32, 56, 39] },
      { x: 14, y: 4, zone: [8, 4, 20, 7] },
    ],
    trucks: [
      { x: 8, y: 20, rear: -1, guards: [[7.5, 19.5], [13.5, 22.5]] },
      { x: 18, y: 23, rear: 1, guards: [[17.5, 25.5], [23.5, 22.5]] },
      { x: 42, y: 20, rear: -1, guards: [[41.5, 19.5], [47.5, 22.5]] },
      { x: 52, y: 23, rear: 1, guards: [[51.5, 25.5], [57.5, 22.5]] },
    ],
    truckN: [2, 3],
    truckBags: [['money', 'money'], ['money', 'money', 'money'], ['money', 'gold'], ['money', 'money', 'gold']],
    walkers: [[16.5, 17.5], [40.5, 28.5], [27.5, 12.5], [52.5, 17.5], [37.5, 35.5]],
    police: [[0.5, 22.5], [63.5, 22.5], [32.5, 0.5], [32.5, 43.5]],
    snipers: [[1.5, 28], [62.5, 17.5]],
    alarm: 20, assault: 80, rest: 25,
    minBags: 4,
    drill: { time: 40, jams: [1, 1] },
    guards: 0,
    cameras: [[10, 0, 90], [6, 9, 270], [14, 9, 90]],
    restricted: [[1, 1, 5, 3]],
    operator: [4, 2, 90],
    dark: [[4, 4, 23, 3], [4, 7, 2, 10], [42, 31, 16, 9], [46, 29, 4, 2]],
  },
  heist_police: {
    name: '警察局', w: 70, h: 54,
    open: [
      [8, 2, 54, 6, F.ASPHALT],
      [8, 2, 6, 36, F.CONCRETE],
      [56, 2, 6, 36, F.CONCRETE],
      [0, 38, 70, 2, F.CONCRETE],
      [0, 40, 70, 6, F.ASPHALT],
      [0, 46, 70, 2, F.CONCRETE],
      [33, 48, 6, 6, F.ASPHALT],
    ],
    building: {
      x: 14, y: 8, floor: F.CONCRETE,
      rows: [
        '###############################X##########',
        '#AAA#L.L.L.L.L.#k.k.k.k.k.#......k.#k...Z#',
        '#...#..........#..........#........#.....#',
        '#...#..........#...R......#Q.......#.h...#',
        '##D##..........#..........#........#..k..#',
        '#..............#k.k.......#........#.....#',
        '#....L.L.L.L...#####D######........#.....#',
        '#..............#.k.k...k.k#........#.....#',
        '#..............#.........h#........#.....#',
        '#.........L.L..#..........#........#.....#',
        '########K###########D########D#######D####',
        '#........................................D',
        '#........................................#',
        '######D###########################D#######',
        '#..kk..kk..kk..kk......kk..kk..kk..kk....#',
        '#........................................#',
        '#..kk..kk..kk..kk......kk..kk..kk..kk....#',
        'D........................................#',
        '#........................................#',
        '#..............h.........................#',
        '###########CCDCCCCCCCCCCCCCCDCC###########',
        '#........................................#',
        '#..u.......u..........u..............u...#',
        '#.....##.......##........##.......##.....D',
        '#.....##.......##........##.......##.....#',
        'D........................................#',
        '#..oooo..u.......oooooo.....u...oooo.....#',
        '#........................................#',
        '#........................................#',
        '###WWW###WWW######DDDD######WWW###WWW#####',
      ],
    },
    shops: [
      {
        name: '早餐店', x: 20, y: 48, floor: F.WOOD,
        rows: [
          '##WW#DD#WW###',
          '#...........#',
          '#.kkk..kkk..D',
          '#...........#',
          '#.kkk..CCC..#',
          '#############',
        ],
      },
      {
        name: '洗衣店', x: 39, y: 48, floor: F.CONCRETE,
        rows: [
          '###WW#DD#WW##',
          '#...........#',
          'D..kkkkkk...#',
          '#...........#',
          '#..kkkkkk...#',
          '#############',
        ],
      },
    ],
    props: [[22, 39, 'oo'], [48, 39, 'oo'], [14, 2, 'U'], [56, 2, 'U']],
    covers: [[20, 3, 'v'], [28, 3, 'v'], [36, 3, 'v'], [10, 41, 'v'], [52, 43, 'v'], [31, 47, 'T'], [50, 47, 'T'], [2, 41, 'x'], [2, 42, 'x'], [67, 41, 'x'], [67, 42, 'x']],
    vans: [
      { x: 46, y: 3, zone: [44, 2, 55, 8] },
      { x: 4, y: 42, zone: [2, 41, 10, 46] },
    ],
    police: [[0.5, 42.5], [69.5, 42.5], [35.5, 53.5], [10.5, 2.5], [59.5, 2.5]],
    snipers: [[3.5, 47], [66.5, 47]],
    alarm: 12, assault: 100, rest: 30,
    minBags: 4,
    drill: { time: 60, jams: [1, 2] },
    safeBags: ['money', 'money'],
    safeAt: '局長辦公室',
    card: { at: '局長辦公室、更衣室、值班台', to: '證物室', open: '證物室打開了：關鍵證物在其中一個證物櫃（檔案室的電腦查得到是哪一櫃）' },
    lockers: { file: 1, evidence: 6 },
    officers: true,
    guards: 4,
    cameras: [[0, 6, 0], [41, 12, 180], [0, 16, 0], [41, 16, 180], [24, 29, 270]],
    restricted: [[1, 1, 40, 20]],
    operator: [28, 3, 180],
    patrols: [
      [[16, 30, 2], [54, 30, 3], [54, 35, 2], [16, 35, 2]],
      [[16, 23, 2], [54, 23, 3], [54, 26, 2], [16, 26, 3]],
      [[16, 19, 2], [52, 13, 3], [54, 20, 2], [34, 16, 2], [34, 11, 3], [30, 20, 2]],
      [[53, 19, 2], [58, 17, 2], [58, 5, 3], [42, 6, 3], [12, 5, 2], [11, 25, 3], [18, 25, 2], [30, 19, 2]],
      [[19, 31, 2], [27, 26, 2], [42, 26, 3], [50, 31, 2]],
    ],
    dark: [[8, 2, 54, 6], [8, 8, 6, 30], [56, 8, 6, 30]],
  },
};
export function cleanPick(v) {
  const o = v && typeof v === 'object' ? v : {};
  return {
    primary: typeof o.primary === 'string' && Object.hasOwn(ARMORY.primary, o.primary) ? o.primary : STARTER.primary,
    secondary: typeof o.secondary === 'string' && Object.hasOwn(ARMORY.secondary, o.secondary) ? o.secondary : STARTER.secondary,
    armor: Number.isInteger(o.armor) && o.armor >= 0 && o.armor <= 6 ? o.armor : STARTER.armor,
    cls: typeof o.cls === 'string' && Object.hasOwn(CLASSES, o.cls) ? o.cls : STARTER.cls,
    throw: typeof o.throw === 'string' && Object.hasOwn(ARMORY.throw, o.throw) ? o.throw : '',
    skills: cleanSkills(o.skills),
  };
}
export function heistLoadout(save) {
  return { ...save.pick, skills: save.skills };
}
const RENAMED = { g_light: 'g_hide', g_evade: 'g_pager' };
const renameSkills = (s) => (s && typeof s === 'object' && !Array.isArray(s) ? Object.fromEntries(Object.entries(s).map(([k, v]) => [Object.hasOwn(RENAMED, k) ? RENAMED[k] : k, v])) : s);
export function cleanHeistSave(v) {
  const o = v && typeof v === 'object' ? v : {};
  const own = (list, ok) => [...new Set((Array.isArray(list) ? list : []).filter(ok))];
  const guns = own(o.guns, (id) => typeof id === 'string' && (Object.hasOwn(ARMORY.primary, id) || Object.hasOwn(ARMORY.secondary, id)));
  const armor = own(o.armor, (c) => Number.isInteger(c) && c >= 1 && c <= 6);
  const throws = own(o.throws, (id) => typeof id === 'string' && Object.hasOwn(ARMORY.throw, id));
  for (const [id, price] of [...Object.entries(ARMORY.primary), ...Object.entries(ARMORY.secondary)]) if (!price && !guns.includes(id)) guns.push(id);
  ARMORY.armor.forEach((price, c) => c >= 1 && !price && !armor.includes(c) && armor.push(c));
  const { skills: _drop, ...pick } = cleanPick(o.pick);
  if (!guns.includes(pick.primary)) pick.primary = STARTER.primary;
  if (!guns.includes(pick.secondary)) pick.secondary = STARTER.secondary;
  if (pick.armor && !armor.includes(pick.armor)) pick.armor = STARTER.armor;
  if (pick.throw && !throws.includes(pick.throw)) pick.throw = '';
  const n = (x) => (Number.isInteger(x) && x >= 0 ? Math.min(x, 1e9) : 0);
  const xp = n(o.xp);
  const lv = levelOf(xp).level;
  const diff = cleanDiff(o.diff);
  return { cash: n(o.cash), guns, armor: armor.sort((a, b) => a - b), throws, pick, runs: n(o.runs), wins: n(o.wins), best: n(o.best), xp, skills: cleanSkills(renameSkills(o.skills), lv), diff: lv >= DIFFS[diff].level ? diff : 0 };
}
export function heistBuy(save, kind, key) {
  const price = kind === 'armor' ? ARMORY.armor[key] : ARMORY[kind]?.[key];
  if (!Number.isInteger(price)) return '武器庫沒有這個';
  const owned = kind === 'armor' ? save.armor.includes(key) : kind === 'throw' ? (save.throws ?? []).includes(key) : save.guns.includes(key);
  if (owned) return '已經有了';
  const need = armoryLevel(kind, key);
  if (levelOf(save.xp).level < need) return `要 ${need} 級才買得到`;
  if (save.cash < price) return `贓款不夠（要 ${price.toLocaleString()} 元）`;
  save.cash -= price;
  if (kind === 'armor') save.armor = [...save.armor, key].sort((a, b) => a - b);
  else if (kind === 'throw') save.throws = [...(save.throws ?? []), key];
  else save.guns.push(key);
  heistEquip(save, kind, key);
  return null;
}
export function heistEquip(save, kind, key) {
  if (kind === 'cls') {
    if (!Object.hasOwn(CLASSES, key)) return '沒有這個職業';
    save.pick.cls = key;
    return null;
  }
  if (kind === 'throw') {
    if (key !== '' && !(save.throws ?? []).includes(key)) return '還沒有這種投擲物';
    save.pick.throw = key;
    return null;
  }
  if (kind === 'armor') {
    if (key !== 0 && !save.armor.includes(key)) return '還沒有這件防彈衣';
    save.pick.armor = key;
    return null;
  }
  if (!Object.hasOwn(ARMORY[kind] ?? {}, key) || !save.guns.includes(key)) return '還沒有這把槍';
  save.pick[kind] = key;
  return null;
}
export const MAX_LEVEL = 40;
export const XP = { bag: 300, wave: 250, win: { heist_jewelry: 1500, heist_bank: 3000, heist_mall: 2200, heist_tower: 3500, heist_truck: 1800, heist_police: 4000 } };
export function xpNeed(level) {
  return 1000 + 250 * (level - 1);
}
export function levelOf(xp) {
  let lv = 1;
  let left = Math.max(0, Math.floor(xp) || 0);
  while (lv < MAX_LEVEL && left >= xpNeed(lv)) {
    left -= xpNeed(lv);
    lv++;
  }
  return { level: lv, into: left, need: lv < MAX_LEVEL ? xpNeed(lv) : 0 };
}
export const ARMORY_LEVEL = {
  shotgun_pump: 1, rifle_carbine: 3, smg_compact: 5, smg_45: 5, shotgun_police: 8, rifle_ar: 10, rifle_556: 12, smg_silenced: 14, rifle_marksman: 15,
  shotgun_auto: 18, smg_rapid: 18, rifle_battle: 22, rifle_dmr: 22, lmg_556: 26, rifle_silenced: 28, rifle_mil: 32,
  pistol_revolver: 2, pistol_45: 4, pistol_silenced: 6, shotgun_short: 7, pistol_auto: 9,
  armor3: 4, armor4: 10, armor5: 18, armor6: 26,
  throw_smoke: 2, throw_flash: 4, throw_molotov: 6,
};
export function armoryLevel(kind, key) {
  return (kind === 'armor' ? ARMORY_LEVEL[`armor${key}`] : ARMORY_LEVEL[key]) ?? 1;
}
export const TIER_NEED = [0, 4, 10];
export const SKILL_COST = [[2000, 4000], [6000, 10000], [15000, 25000]];
export const SKILL_TREES = {
  mastermind: [
    { id: 'm_aid', tier: 1, name: '急救專家', text: ['急救包 +1', '急救包 +2'], mods: [{ firstAid: 1 }, { firstAid: 2 }] },
    { id: 'm_bag', tier: 1, name: '戰地醫療', text: ['醫療包多 2 次', '醫療包多 4 次'], mods: [{ medUses: 2 }, { medUses: 4 }] },
    { id: 'm_rev', tier: 1, name: '鼓舞', text: ['扶人的時間再少 25%', '扶人的時間再少 50%'], mods: [{ reviveFast: 0.25 }, { reviveFast: 0.5 }] },
    { id: 'm_hold', tier: 2, name: '堅定', text: ['倒地多撐 15 秒', '倒地多撐 30 秒'], mods: [{ downTime: 15 }, { downTime: 30 }] },
    { id: 'm_save', tier: 2, name: '搶救', text: ['被你扶起來的人 3 秒無敵', '5 秒無敵、護甲回滿'], mods: [{ saveInvuln: 3 }, { saveInvuln: 5, saveArmor: 1 }] },
    { id: 'm_cmd', tier: 2, name: '戰術指揮', text: ['身邊 8 格的隊友（和你）傷害 +5%', '傷害 +10%'], mods: [{ aura: 0.05 }, { aura: 0.1 }] },
    { id: 'm_up', tier: 3, name: '不屈', text: ['倒地 3 秒後按 H 自己爬起來（一局 1 次，不用急救包）', '一局 2 次'], mods: [{ selfRev: 1 }, { selfRev: 2 }] },
    { id: 'm_iron', tier: 3, name: '鐵人', text: ['生命 +20', '生命 +40'], mods: [{ hp: 20 }, { hp: 40 }] },
    { id: 'm_tough', tier: 3, name: '包紮', text: ['可以多倒地 1 次', '可以多倒地 2 次'], mods: [{ downs: 1 }, { downs: 2 }] },
  ],
  enforcer: [
    { id: 'e_sg', tier: 1, name: '霰彈槍專家', text: ['霰彈槍傷害 +15%', '霰彈槍傷害 +30%'], mods: [{ dmgShotgun: 0.15 }, { dmgShotgun: 0.3 }] },
    { id: 'e_mule', tier: 1, name: '搬運工', text: ['背袋子變慢的程度減半', '變慢的程度減半、背金條也能跑'], mods: [{ bagEase: 0.5 }, { bagEase: 0.5, bagSprint: 1 }] },
    { id: 'e_ammo', tier: 1, name: '彈藥充足', text: ['彈藥包多 2 次', '彈藥包多 4 次、任務給的子彈 +25%'], mods: [{ ammoUses: 2 }, { ammoUses: 4, reserve: 0.25 }] },
    { id: 'e_heavy', tier: 2, name: '重裝', text: ['重的防彈衣走路變慢的程度減半', '穿重的防彈衣走路不會變慢'], mods: [{ armorEase: 0.5 }, { armorEase: 1 }] },
    { id: 'e_throw', tier: 2, name: '臂力', text: ['袋子丟遠 50%', '袋子丟遠一倍'], mods: [{ throw: 0.5 }, { throw: 1 }] },
    { id: 'e_plate', tier: 2, name: '堅甲', text: ['護甲條 +15%', '護甲條 +30%'], mods: [{ armor: 0.15 }, { armor: 0.3 }] },
    { id: 'e_shove', tier: 3, name: '衝撞', text: ['跑步撞到警察把他撞暈 1.5 秒', '撞暈 3 秒、扣 30 生命'], mods: [{ shove: 1.5 }, { shove: 3, shoveDmg: 30 }] },
    { id: 'e_dozer', tier: 3, name: '破甲專家', text: ['打重裝特警傷害 +50%', '打重裝特警傷害 +100%'], mods: [{ vsHeavy: 0.5 }, { vsHeavy: 1 }] },
    { id: 'e_steel', tier: 3, name: '鋼鐵意志', text: ['護甲被打光的那一下，多出來的傷害減半', '護甲被打光的那一下不會扣血'], mods: [{ overflow: 0.5 }, { overflow: 1 }] },
  ],
  technician: [
    { id: 't_drill', tier: 1, name: '鑽頭改裝', text: ['鑽頭再快 10%', '鑽頭再快 25%'], mods: [{ drill: 0.1 }, { drill: 0.25 }] },
    { id: 't_rifle', tier: 1, name: '步槍專家', text: ['步槍、輕機槍、狙擊槍傷害 +10%', '傷害 +20%、散佈小 20%'], mods: [{ dmgRifle: 0.1 }, { dmgRifle: 0.2, spread: 0.2 }] },
    { id: 't_turret', tier: 1, name: '砲塔改裝', text: ['砲塔子彈 +50%', '砲塔子彈 +100%、傷害 +30%'], mods: [{ sentryAmmo: 0.5 }, { sentryAmmo: 1, sentryDmg: 0.3 }] },
    { id: 't_fix', tier: 2, name: '自動修復', text: ['鑽頭少卡住 1 次', '少卡住 1 次、卡住 10 秒後自己修好'], mods: [{ jamLess: 1 }, { jamLess: 1, autoFix: 10 }] },
    { id: 't_two', tier: 2, name: '多帶部署物', text: ['部署物多帶 1 個', '部署物多帶 2 個'], mods: [{ deps: 1 }, { deps: 2 }] },
    { id: 't_ap', tier: 2, name: '穿甲彈', text: ['步槍、輕機槍、狙擊槍穿甲 +1', '所有的槍穿甲 +1'], mods: [{ penRifle: 1 }, { penAll: 1 }] },
    { id: 't_c4', tier: 3, name: '炸藥專家', text: ['沒有門禁卡：按住 E 3 秒炸開門禁門（很大聲）', '1.5 秒炸開、手榴彈 +2'], mods: [{ c4: 3 }, { c4: 1.5, grenades: 2 }] },
    { id: 't_mags', tier: 3, name: '彈藥專家', text: ['任務給的子彈 +50%', '子彈 +50%、換彈的時間少 30%'], mods: [{ reserve: 0.5 }, { reserve: 0.5, reload: 0.3 }] },
    { id: 't_sentry', tier: 3, name: '哨戒大師', text: ['砲塔轉得快一倍、射程 +30%', '轉得快一倍、射程 +30%、傷害 +50%'], mods: [{ sentryTurn: 1, sentryRange: 0.3 }, { sentryTurn: 1, sentryRange: 0.3, sentryDmg: 0.5 }] },
  ],
  ghost: [
    { id: 'g_dodge', tier: 1, name: '靈巧', text: ['閃過子彈 +5%', '閃過子彈 +10%'], mods: [{ dodge: 0.05 }, { dodge: 0.1 }] },
    { id: 'g_hide', tier: 1, name: '躲藏', text: ['保全、平民、監視器發現你的速度慢 25%', '慢 50%'], mods: [{ detect: 0.25 }, { detect: 0.5 }] },
    { id: 'g_sil', tier: 1, name: '消音專家', text: ['消音的槍傷害 +20%', '消音的槍傷害 +40%'], mods: [{ dmgSup: 0.2 }, { dmgSup: 0.4 }] },
    { id: 'g_run', tier: 2, name: '衝刺', text: ['跑步快 10%', '跑步快 20%'], mods: [{ sprint: 0.1 }, { sprint: 0.2 }] },
    { id: 'g_knife', tier: 2, name: '刀鋒', text: ['近戰傷害 ×2', '近戰傷害 ×3'], mods: [{ melee: 1 }, { melee: 2 }] },
    { id: 'g_pager', tier: 2, name: '呼叫器', text: ['回呼叫器、綁平民的時間少一半', '時間少一半、呼叫器多回 2 次'], mods: [{ pagerFast: 0.5 }, { pagerFast: 0.5, pagers: 2 }] },
    { id: 'g_phantom', tier: 3, name: '幻影', text: ['護甲早 1 秒開始回', '早 1.5 秒開始回'], mods: [{ regen: 1 }, { regen: 1.5 }] },
    { id: 'g_ecm', tier: 3, name: '干擾大師', text: ['干擾器多撐 6 秒', '多撐 12 秒、範圍 +50%'], mods: [{ ecmTime: 6 }, { ecmTime: 12, ecmRadius: 0.5 }] },
    { id: 'g_crit', tier: 3, name: '致命', text: ['爆頭機率 +10%', '爆頭機率 +20%'], mods: [{ headshot: 0.1 }, { headshot: 0.2 }] },
  ],
};
export const SKILLS = Object.fromEntries(Object.entries(SKILL_TREES).flatMap(([tree, list]) => list.map((s) => [s.id, { ...s, tree }])));
export function cleanSkills(v, max = MAX_LEVEL) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const out = {};
  let total = 0;
  for (const tier of [1, 2, 3]) {
    for (const list of Object.values(SKILL_TREES)) {
      const spent = list.filter((s) => s.tier < tier).reduce((n, s) => n + (out[s.id] ?? 0), 0);
      if (spent < TIER_NEED[tier - 1]) continue;
      for (const s of list) {
        if (s.tier !== tier || !Object.hasOwn(o, s.id)) continue;
        const lv = o[s.id] === 2 ? 2 : o[s.id] === 1 ? 1 : 0;
        const ok = Math.min(lv, Math.max(0, max - total));
        if (ok > 0) {
          out[s.id] = ok;
          total += ok;
        }
      }
    }
  }
  return out;
}
export function skillPoints(skills) {
  return Object.values(skills ?? {}).reduce((n, lv) => n + lv, 0);
}
export function treePoints(skills, tree) {
  return SKILL_TREES[tree].reduce((n, s) => n + (skills?.[s.id] ?? 0), 0);
}
export function skillCost(id, level) {
  const s = SKILLS[id];
  return s ? SKILL_COST[s.tier - 1][level - 1] : 0;
}
export function heistLearn(save, id) {
  if (typeof id !== 'string' || !Object.hasOwn(SKILLS, id)) return '沒有這個技能';
  const s = SKILLS[id];
  const now = save.skills[id] ?? 0;
  if (now >= 2) return '已經精通了';
  const { level } = levelOf(save.xp);
  if (skillPoints(save.skills) >= level) return `技能點不夠（${level} 級有 ${level} 點）`;
  const spent = SKILL_TREES[s.tree].filter((q) => q.tier < s.tier).reduce((n, q) => n + (save.skills[q.id] ?? 0), 0);
  if (spent < TIER_NEED[s.tier - 1]) return `第 ${s.tier} 層要這棵樹先點 ${TIER_NEED[s.tier - 1]} 點`;
  const cost = skillCost(id, now + 1);
  if (save.cash < cost) return `贓款不夠（要 ${cost.toLocaleString()} 元）`;
  save.cash -= cost;
  save.skills = { ...save.skills, [id]: now + 1 };
  return null;
}
export function heistRespec(save) {
  let back = 0;
  for (const [id, lv] of Object.entries(save.skills)) for (let k = 1; k <= lv; k++) back += skillCost(id, k);
  save.cash = Math.min(1e9, save.cash + back);
  save.skills = {};
  return back;
}
