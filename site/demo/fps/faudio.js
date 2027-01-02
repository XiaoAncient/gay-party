
import { SECOND, secondAct } from './flook.js';
import { ITEMS, WEAPONS } from '../../src/data/items.js';
import { F, SOUNDPROOF } from '../../src/sim/tiles.js';
import { lineClear } from '../../src/sim/visibility.js';
import { playerHearMul } from '../../src/sim/noise.js';
import { zoneOf } from '../../src/sim/zones.js';
import { streetPos } from './fstack.js';
import { isNeedle } from '../../src/sim/stims.js';
import { linesOf, lineText } from '../../src/data/voices.js';
import { ENEMIES } from '../../src/data/enemies.js';
import { BLADES, BOOM_FAR, CALLS, DOORS, DRAW, FX, HIT, MOTOR, OT_PITCH, PELLETS, RELOAD, SAY, STEP } from './fdata.js';
import { visitors } from './fcity.js';
import { pressPlan } from './fhold.js';
import { pressTime } from './fmodel.js';
import { showBeats, showParts } from './fshow.js';
import { trickBeats } from './ftricks.js';
import { GUNS } from './fspec.js';
import { PACK } from './fpack.js';
import { decoySong, hordeSound, zShot } from './fhordesound.js';
const DIR = '../../assets/fps-audio/';
export const SPEED = 343;
export const REC = {
  pistol_old: ['bersa', 0.97], pistol_service: ['ppq', 1], pistol_auto: ['ppq', 1.07], pistol_revolver: ['642', 0.9], pistol_45: ['1911', 1], pistol_silenced: ['ppqs', 1],
  smg_worn: ['m45', 0.96], smg_compact: ['m45', 1.06], smg_rapid: ['ppsh', 1.03], smg_45: ['1911', 0.93], smg_silenced: ['ppqs', 1.06], smg_sup556: ['savages', 1.1],
  rifle_ar: ['ak', 1], rifle_battle: ['savage', 0.9], rifle_556: ['ar15', 1], rifle_mil: ['ar15', 1.05], rifle_carbine: ['sks', 1.03], rifle_marksman: ['sks', 0.9], rifle_dmr: ['tikka', 1], rifle_silenced: ['savages', 1],
  lmg_556: ['ar15', 0.9],
  sniper_bolt: ['mosin', 1], sniper_single: ['arisaka', 1], sniper_mist: ['1917', 1.04], sniper_heavy: ['1917', 0.82], sniper_amr: ['1917', 0.73],
  zw_lever: ['mosin', 1.06], zw_drum: ['cd', 1.05], zw_belt: ['ak', 0.84], zw_dual: ['ppq', 1.03], zw_amr: ['1917', 0.78],
  shotgun_pump: ['m12', 1], shotgun_police: ['nova', 1], shotgun_auto: ['cd', 1], shotgun_double: ['mossberg', 1], shotgun_short: ['m12', 0.92], shotgun_foreman: ['nova', 0.9], shotgun_drum: ['cd', 0.97],
};
const TAKES = { ak: 4, savages: 2, ppqs: 2 };
const takes = (g) => TAKES[g] ?? 3;
const VOL = { bersa: 0.7, ppq: 0.72, 642: 0.78, 1911: 0.76, m45: 0.7, ppsh: 0.7, sks: 0.85, savage: 0.85, m12: 0.95, nova: 0.95, cd: 0.93, mossberg: 0.95, mosin: 1, arisaka: 1, 1917: 1, tikka: 0.92, ppqs: 0.3, savages: 0.34 };
const vol = (g) => VOL[g] ?? 0.8;
const quiet = (gun) => (WEAPONS[gun].type === 'pistol' || WEAPONS[gun].type === 'smg' ? ['ppqs', 1] : ['savages', 1]);
const MECH = {
  ppq: ['out', 'in', 'drop', 'pull'], ak: ['out', 'in', 'pull', 'rel'], m12: ['load', 'load2', 'open', 'close'], mosin: ['out', 'in', 'up', 'back', 'fwd', 'down'],
  bersa: ['out', 'in', 'rack', 'safe'], m45: ['out', 'in', 'rack', 'safe'], sks: ['out', 'in', 'rack', 'safe'], mossberg: ['out', 'in', 'rack', 'safe'],
};
const MINE = { pistol: 'ppq', smg: 'm45', rifle: 'ak', lmg: 'ak', sniper: 'mosin', shotgun: 'mossberg', launcher: 'mossberg', bow: 'sks' };
const FOES = { pistol: 'bersa', smg: 'm45', shotgun: 'mossberg' };
const foeMech = (gun) => FOES[WEAPONS[gun]?.type] ?? 'sks';
const SHARED = ['inv_bag_open', 'inv_cabinet', 'inv_click', 'inv_close', 'inv_corpse', 'inv_crate', 'inv_latch', 'inv_pile', 'ui_ok', 'ui_err', 'amb_crickets', 'amb_drips', 'amb_dungeon'];
export const sharedFiles = () => SHARED.map((n) => `${n}.mp3`);
const INV_OPEN = {
  bag: ['inv_bag_open', 0.55, 1], crate: ['inv_crate', 0.4, 1.05], cabinet: ['inv_cabinet', 0.4, 1.1], medbox: ['inv_latch', 0.35, 1.1], gunbox: ['inv_latch', 0.4, 0.92],
  stashbox: ['inv_crate', 0.35, 0.9], safe: ['inv_click', 0.4, 0.8], stash: ['inv_corpse', 0.45, 0.95], corpse: ['inv_corpse', 0.5, 1], pile: ['inv_pile', 0.45, 1],
};
const TALKERS = ['scav', 'merc', 'boss', 'sniper', 'foreman', 'elite', 'commander', 'sniperboss', 'director'];
const ONE = { boss: 4, foreman: 2, commander: 1, sniperboss: 3, director: 4 };
const LINES = ['spot', 'hear', 'lost', 'search', 'calm', 'flank', 'reload', 'frag', 'flash', 'molotov', 'smoke', 'nade', 'hurt', 'die', 'blind', 'burn', 'kill'];
export function voiceFile(id, kind, line, v) {
  const text = lineText(kind, line, v, false);
  const common = (linesOf('scav', line, false) ?? []).indexOf(text);
  const own = (linesOf(kind, line, false) ?? []).indexOf(text);
  if (common < 0 && own < 0) return null;
  const who = ONE[kind] ?? (id % SAY.voices) + 1;
  return `v${who}_${common >= 0 ? `${line}_${common}` : `${kind}_${line}_${own}`}`;
}
const PINGS = { spot: ['triangle', 880, 1175], ask: ['triangle', 660, 990], help: ['triangle', 784, 988, 1175], warn: ['square', 1400, 1400], loot: ['sine', 1319, 1760] };
const VOWEL = { a: [730, 1090, 2440], o: [570, 840, 2410], u: [300, 870, 2240], e: [530, 1840, 2480], i: [270, 2290, 3010], er: [490, 1350, 1690] };
export const BEASTS = {
  zombie: {
    idle: { f0: [70, 100], f1: 0.78, dur: [1.1, 1.6], v: 'o', v2: 'a', rat: 28, ratD: 0.6, vib: 5, br: 0.25, lp: 1600, vol: 0.36 },
    alert: { f0: [115, 135], f1: 1.3, dur: [0.4, 0.5], v: 'a', v2: 'e', rat: 34, ratD: 0.7, vib: 7, br: 0.3, lp: 2400, vol: 0.45 },
    death: { f0: [85, 100], f1: 0.55, dur: [0.7, 0.9], v: 'a', v2: 'u', rat: 22, ratD: 0.8, vib: 4, br: 0.4, lp: 1400, vol: 0.4 },
  },
  dog: {
    idle: { f0: [85, 95], f1: 1, dur: [0.6, 0.8], v: 'u', v2: 'u', rat: 30, ratD: 0.9, vib: 3, br: 0.3, lp: 900, vol: 0.32, fm: 1.4 },
    alert: { f0: [80, 90], f1: 1.1, dur: [0.55, 0.65], v: 'u', v2: 'o', rat: 32, ratD: 0.95, vib: 4, br: 0.4, lp: 1200, vol: 0.45, fm: 1.4 },
    death: { f0: [600, 700], f1: 0.6, dur: [0.3, 0.4], v: 'i', v2: 'u', rat: 0, vib: 9, vibD: 0.05, br: 0.3, lp: 4500, vol: 0.4, fm: 1.4 },
    bark: { f0: [380, 460], f1: 0.8, dur: [0.12, 0.13], v: 'a', v2: 'o', rat: 0, vib: 0, br: 0.5, lp: 3500, vol: 0.4, fm: 1.4 },
  },
  bear: {
    idle: { f0: [60, 70], f1: 0.85, dur: [1, 1.3], v: 'o', v2: 'u', rat: 22, ratD: 0.8, vib: 3, br: 0.4, lp: 900, vol: 0.4, fm: 0.8 },
    alert: { f0: [95, 110], f1: 0.6, dur: [0.9, 1.1], v: 'a', v2: 'o', rat: 26, ratD: 0.9, vib: 4, br: 0.5, lp: 1500, vol: 0.6, fm: 0.8 },
    death: { f0: [80, 90], f1: 0.5, dur: [1.1, 1.3], v: 'a', v2: 'u', rat: 18, ratD: 0.9, vib: 3, br: 0.5, lp: 1100, vol: 0.5, fm: 0.8 },
  },
  mistman: {
    idle: { f0: [180, 220], f1: 0.8, dur: [1, 1.3], v: 'u', v2: 'o', rat: 12, ratD: 0.3, vib: 5, vibD: 0.08, br: 0.7, lp: 2500, vol: 0.25, fm: 1.2 },
    alert: { f0: [500, 560], f1: 1.9, dur: [0.55, 0.65], v: 'a', v2: 'i', rat: 0, vib: 11, vibD: 0.07, br: 0.5, lp: 6500, vol: 0.35, fm: 1.2, harsh: 1.5 },
    death: { f0: [420, 480], f1: 0.3, dur: [0.9, 1.1], v: 'i', v2: 'u', rat: 10, ratD: 0.4, vib: 6, br: 0.6, lp: 6000, vol: 0.5, fm: 1.2 },
  },
  runner: {
    idle: { f0: [150, 190], f1: 1.2, dur: [0.45, 0.6], v: 'a', v2: 'e', rat: 40, ratD: 0.7, vib: 8, br: 0.45, lp: 3200, vol: 0.34 },
    alert: { f0: [260, 300], f1: 1.6, dur: [0.35, 0.45], v: 'e', v2: 'i', rat: 46, ratD: 0.5, vib: 9, br: 0.5, lp: 4000, vol: 0.36 },
    death: { f0: [180, 210], f1: 0.5, dur: [0.5, 0.6], v: 'a', v2: 'u', rat: 30, ratD: 0.7, vib: 6, br: 0.4, lp: 2400, vol: 0.4 },
  },
  jumper: {
    idle: { f0: [170, 210], f1: 1.15, dur: [0.35, 0.5], v: 'e', v2: 'i', rat: 44, ratD: 0.6, vib: 9, br: 0.55, lp: 3800, vol: 0.3, fm: 1.1 },
    alert: { f0: [320, 380], f1: 1.5, dur: [0.4, 0.5], v: 'a', v2: 'i', rat: 0, vib: 10, vibD: 0.05, br: 0.45, lp: 5200, vol: 0.34, fm: 1.1, harsh: 1.3 },
    death: { f0: [220, 250], f1: 0.45, dur: [0.45, 0.55], v: 'e', v2: 'u', rat: 30, ratD: 0.6, vib: 7, br: 0.5, lp: 3000, vol: 0.4, fm: 1.1 },
  },
  grabber: {
    idle: { f0: [75, 95], f1: 0.95, dur: [1, 1.3], v: 'er', v2: 'u', rat: 34, ratD: 0.75, vib: 4, br: 0.6, lp: 1500, vol: 0.34, bubbles: 5 },
    alert: { f0: [120, 140], f1: 1.35, dur: [0.5, 0.6], v: 'o', v2: 'a', rat: 36, ratD: 0.7, vib: 5, br: 0.6, lp: 2200, vol: 0.45, bubbles: 3 },
    death: { f0: [90, 100], f1: 0.55, dur: [0.7, 0.9], v: 'er', v2: 'u', rat: 24, ratD: 0.8, vib: 4, br: 0.6, lp: 1300, vol: 0.4, bubbles: 6 },
  },
  crawler: {
    idle: { f0: [55, 70], f1: 0.85, dur: [1.2, 1.5], v: 'u', v2: 'o', rat: 18, ratD: 0.85, vib: 3, br: 0.5, lp: 1100, vol: 0.32, bubbles: 4 },
    alert: { f0: [80, 95], f1: 1.25, dur: [0.45, 0.55], v: 'o', v2: 'a', rat: 24, ratD: 0.8, vib: 4, br: 0.5, lp: 1500, vol: 0.42 },
    death: { f0: [60, 70], f1: 0.6, dur: [0.8, 1], v: 'u', v2: 'u', rat: 15, ratD: 0.9, vib: 3, br: 0.5, lp: 1000, vol: 0.38, bubbles: 6 },
  },
  bloater: {
    idle: { f0: [48, 60], f1: 0.85, dur: [1.3, 1.7], v: 'o', v2: 'u', rat: 12, ratD: 0.7, vib: 2, br: 0.35, lp: 900, vol: 0.36, bubbles: 7 },
    alert: { f0: [70, 80], f1: 1.2, dur: [0.6, 0.7], v: 'o', v2: 'a', rat: 16, ratD: 0.8, vib: 3, br: 0.4, lp: 1200, vol: 0.45, bubbles: 4 },
    death: { f0: [55, 60], f1: 0.6, dur: [0.4, 0.5], v: 'u', v2: 'u', rat: 12, ratD: 0.8, vib: 2, br: 0.4, lp: 900, vol: 0.3, bubbles: 5 },
  },
  spitter: {
    idle: { f0: [85, 100], f1: 0.9, dur: [0.9, 1.2], v: 'er', v2: 'o', rat: 30, ratD: 0.7, vib: 5, br: 0.6, lp: 1800, vol: 0.34, bubbles: 3 },
    alert: { f0: [140, 160], f1: 1.6, dur: [0.3, 0.35], v: 'a', v2: 'i', rat: 38, ratD: 0.6, vib: 6, br: 0.7, lp: 3000, vol: 0.45 },
    death: { f0: [100, 110], f1: 0.55, dur: [0.6, 0.7], v: 'er', v2: 'u', rat: 26, ratD: 0.8, vib: 4, br: 0.6, lp: 1500, vol: 0.38, bubbles: 4 },
  },
  armored: {
    idle: { f0: [65, 85], f1: 0.8, dur: [1.2, 1.6], v: 'o', v2: 'u', rat: 26, ratD: 0.6, vib: 4, br: 0.2, lp: 700, vol: 0.38 },
    alert: { f0: [100, 115], f1: 1.25, dur: [0.45, 0.55], v: 'o', v2: 'a', rat: 30, ratD: 0.7, vib: 6, br: 0.25, lp: 900, vol: 0.48 },
    death: { f0: [80, 90], f1: 0.55, dur: [0.7, 0.9], v: 'o', v2: 'u', rat: 20, ratD: 0.8, vib: 4, br: 0.3, lp: 700, vol: 0.4 },
  },
  screamer: {
    idle: { f0: [120, 150], f1: 1.1, dur: [0.8, 1.1], v: 'e', v2: 'a', rat: 20, ratD: 0.4, vib: 6, br: 0.4, lp: 3500, vol: 0.3, fm: 1.15 },
    alert: { f0: [380, 430], f1: 1.6, dur: [1, 1.2], v: 'a', v2: 'i', rat: 0, vib: 7, vibD: 0.06, br: 0.35, lp: 5500, vol: 0.28, fm: 1.15, harsh: 1.5 },
    death: { f0: [300, 340], f1: 0.4, dur: [0.6, 0.7], v: 'a', v2: 'u', rat: 18, ratD: 0.5, vib: 6, br: 0.4, lp: 4000, vol: 0.45, fm: 1.15 },
  },
  tank: {
    idle: { f0: [45, 58], f1: 0.8, dur: [1.4, 1.9], v: 'o', v2: 'u', rat: 16, ratD: 0.85, vib: 2, br: 0.3, lp: 800, vol: 0.45, fm: 0.75 },
    alert: { f0: [70, 82], f1: 1.15, dur: [0.7, 0.9], v: 'a', v2: 'o', rat: 20, ratD: 0.9, vib: 3, br: 0.35, lp: 1100, vol: 0.6, fm: 0.75 },
    death: { f0: [55, 62], f1: 0.5, dur: [1.1, 1.4], v: 'o', v2: 'u', rat: 14, ratD: 0.9, vib: 2, br: 0.4, lp: 800, vol: 0.5, fm: 0.75 },
  },
};
const KIN = { patient: 'runner', mutant: 'bear', sewerhunter: 'runner', sewerpouncer: 'jumper', sewerlurker: 'grabber', sewerboss: 'bear', director: 'zombie', shade: 'jumper', snagger: 'grabber', butcher: 'tank', plague: 'bloater', summoner: 'screamer', giant: 'tank', stitch: 'bloater', stitchling: 'crawler', burner: 'armored', warden: 'runner', mistmother: 'mistman' };
for (const [kind, set] of Object.entries(KIN)) BEASTS[kind] = BEASTS[set];
const SPEAKS = new Set(['director']);
const HEAVY = new Set(['bear', 'mutant', 'sewerboss', 'tank', 'butcher', 'giant', 'stitch', 'burner']);
const HARD = new Set([F.WOOD, F.CONCRETE, F.PLANK, F.ASPHALT, F.GRAVEL, F.RAIL]);
export function soundFiles() {
  const recs = [...new Set([...Object.values(REC).map(([g]) => g), 'ppqs', 'savages'])];
  const talk = new Set();
  for (const kind of TALKERS) for (const line of LINES) (linesOf(kind, line, false) ?? []).forEach((_t, i) => {
    for (let v = 0; v < SAY.voices; v++) talk.add(voiceFile(v, kind, line, i));
  });
  return [
    ...recs.flatMap((g) => Array.from({ length: takes(g) }, (_, i) => `me_${g}_${i + 1}`)),
    ...recs.flatMap((g) => ['near', 'far'].flatMap((k) => [1, 2].map((i) => `${k}_${g}_${i}`))),
    ...Object.entries(MECH).flatMap(([g, list]) => list.map((m) => `m_${g}_${m}`)),
    ...Object.entries(FX).flatMap(([n, [k]]) => Array.from({ length: k }, (_, i) => `fx_${n}_${i + 1}`)),
    ...talk,
    'cloth_1', 'cloth_2',
    ...new Set(STEP.sound.flatMap(([g]) => Array.from({ length: STEP.takes }, (_, i) => `st_${g}_${i + 1}`))),
  ];
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
export function hearing(d, far, blocked) {
  return {
    vol: (Math.max(0, 1 - d / far) ** 1.5 / (1 + d / (far * 0.25))) * (blocked ? 0.5 : 1),
    lp: blocked ? Math.max(500, 1100 - d * 6) : Math.max(900, 19000 * Math.exp(-d / 55)),
    delay: d / SPEED,
    wet: Math.min(0.9, 0.12 + d / 70) + (blocked ? 0.15 : 0),
  };
}
export function footfall(d, r, blocked) {
  const far = r * playerHearMul('step') * (blocked ? 0.5 : 1);
  if (d >= far) return { vol: 0, lp: 0, delay: 0, wet: 0 };
  return {
    vol: (1 - d / far) ** 0.9 * clamp(r / 12, 0.5, 1.3),
    lp: (blocked ? 1400 : 9000) * (1 - (0.7 * d) / far) + 300,
    delay: d / SPEED,
    wet: 0.04 + 0.16 * (d / far) + (blocked ? 0.06 : 0),
  };
}
export function tail(sr, sec, indoor, rand = Math.random) {
  const d = new Float32Array(Math.floor(sr * sec));
  const hits = indoor ? [[0.007, 0.8], [0.013, 0.65], [0.021, 0.5], [0.034, 0.4]] : [];
  let lp = 0;
  let e = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    const k = 1 - i / d.length;
    lp += (rand() * 2 - 1 - lp) * (indoor ? 0.55 : 0.32 * k + 0.05);
    let v = lp * (indoor ? k ** 3 * 0.5 : Math.min(1, t / 0.015) * Math.exp(-t / 0.28) * k);
    for (const [at, a] of hits) if (t >= at && t < at + 0.09) v += lp * a * Math.exp(-(t - at) / 0.004);
    d[i] = v;
    e += v * v;
  }
  const g = 1 / Math.sqrt(e);
  for (let i = 0; i < d.length; i++) d[i] *= g;
  return d;
}
export function earshot(d, far, blocked) {
  const h = hearing(d, far, blocked);
  return h.vol >= HIT.ear ? h : { ...h, vol: HIT.ear, lp: Math.max(h.lp, 5000) };
}
export class Sfx {
  constructor() {
    this.ctx = null;
    this.raw = {};
    this.buf = {};
    this.turn = {};
    this.mine = [];
    this.busy = [];
    this.talk = new Map();
    this.said = {};
    this.me = null;
    this.deaf = 0;
    this.fireAt = 0;
    this.bagWas = false;
    this.steps = 1;
  }
  async fetchAll() {
    const list = [...(PACK ?? soundFiles()), ...SHARED];
    const next = async () => {
      for (let n; (n = list.shift()); ) {
        try {
          const r = await fetch(new URL(`${DIR}${SHARED.includes(n) ? 'shared/' : ''}${n.file ?? n}.mp3`, import.meta.url));
          if (!r.ok) continue;
          const data = await r.arrayBuffer();
          for (const [name, from, size] of n.items ?? [[n, 0, data.byteLength]]) {
            this.raw[name] = data.slice(from, from + size);
            if (this.ctx) this.decode(name);
          }
        } catch {
        }
      }
    };
    await Promise.all(Array.from({ length: 6 }, next));
  }
  decode(n) {
    const a = this.raw[n];
    if (!a) return;
    delete this.raw[n];
    this.ctx.decodeAudioData(a).then((b) => {
      const d = b.getChannelData(0);
      let top = 0;
      let at = 0;
      for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > top) top = Math.abs(d[(at = i)]);
      let s = 0;
      while (s < at && Math.abs(d[s]) < top * 0.02) s++;
      const from = Math.max(0, s / b.sampleRate - 0.001);
      this.buf[n] = { b, from, peak: at / b.sampleRate - from };
    }).catch(() => {});
  }
  unlock() {
    if (this.ctx) return void (this.ctx.state === 'suspended' && this.ctx.resume());
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    this.setup(new C());
  }
  setup(ctx) {
    this.ctx = ctx;
    const limit = ctx.createDynamicsCompressor();
    Object.assign(limit.threshold, { value: -5 });
    Object.assign(limit.knee, { value: 4 });
    Object.assign(limit.ratio, { value: 14 });
    Object.assign(limit.attack, { value: 0.002 });
    Object.assign(limit.release, { value: 0.14 });
    const main = ctx.createGain();
    main.gain.value = 0.85;
    main.connect(limit).connect(ctx.destination);
    this.main = main;
    this.world = ctx.createGain();
    this.world.connect(main);
    const n = ctx.sampleRate * 2;
    this.white = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = this.white.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.rooms = { out: this.room(2.4, false), in: this.room(0.55, true) };
    this.dread = ctx.createGain();
    this.dread.gain.value = 0;
    const hum = ctx.createOscillator();
    const hum2 = ctx.createOscillator();
    hum.frequency.value = 55;
    hum2.frequency.value = 58.3;
    const air = ctx.createBufferSource();
    air.buffer = this.white;
    air.loop = true;
    const band = ctx.createBiquadFilter();
    Object.assign(band, { type: 'bandpass' });
    band.frequency.value = 420;
    band.Q.value = 0.8;
    const ag = ctx.createGain();
    ag.gain.value = 0.35;
    air.connect(band).connect(ag).connect(this.dread);
    hum.connect(this.dread);
    hum2.connect(this.dread);
    this.dread.connect(main);
    for (const s of [hum, hum2, air]) s.start();
    this.dreadBand = band;
    for (const k of Object.keys(this.raw)) this.decode(k);
  }
  room(sec, indoor) {
    const { ctx } = this;
    const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * sec), ctx.sampleRate);
    for (let c = 0; c < 2; c++) ir.getChannelData(c).set(tail(ctx.sampleRate, sec, indoor));
    const input = ctx.createGain();
    const conv = ctx.createConvolver();
    conv.buffer = ir;
    const out = ctx.createGain();
    out.gain.value = indoor ? 0.8 : 0.7;
    input.connect(conv).connect(out).connect(this.main);
    return input;
  }
  listen(w, yaw, dread, dt, seat = null) {
    if (!this.ctx) return;
    const { ctx } = this;
    const l = ctx.listener;
    const p = seat ?? w.player;
    this.seat = seat;
    this.me = p;
    this.w = w;
    const now = ctx.currentTime;
    const f = [Math.cos(yaw), 0, Math.sin(yaw)];
    if (l.positionX) {
      l.positionX.setTargetAtTime(p.x, now, 0.01);
      l.positionY.setTargetAtTime(p.eye, now, 0.01);
      l.positionZ.setTargetAtTime(p.y, now, 0.01);
      l.forwardX.setTargetAtTime(f[0], now, 0.01);
      l.forwardY.setTargetAtTime(0, now, 0.01);
      l.forwardZ.setTargetAtTime(f[2], now, 0.01);
    } else {
      l.setPosition(p.x, p.eye, p.y);
      l.setOrientation(...f, 0, 1, 0);
    }
    this.paused = !(dt > 0);
    if (w.zoneGrid || this.motor) this.motors(w, now);
    if (dt > 0 && now > this.fireAt) {
      this.fireAt = now + rnd(0.04, 0.12);
      for (const f of w.fires ?? []) if (Math.hypot(f.x - p.x, f.y - p.y) < 22) this.noise(rnd(0.02, 0.05), rnd(0.05, 0.18), rnd(900, 4200), { at: { x: f.x, y: f.y, z: 0.2 }, far: 24, type: 'bandpass', q: 1.2 });
    }
    if (dt > 0) {
      this.dread.gain.setTargetAtTime(dread ** 2 * 0.1, now, 0.08);
      this.dreadBand.frequency.setTargetAtTime(300 + dread * 900, now, 0.08);
    } else this.dread.gain.setTargetAtTime(0, now, 0.05);
  }
  roofed(x, y) {
    const { map, roof } = this.w;
    return roof?.[Math.floor(y) * map.w + Math.floor(x)] === 1;
  }
  out(at, far, vol, wet, echo = 1, { law = hearing, lp: top, side } = {}) {
    const { ctx } = this;
    const g = ctx.createGain();
    const send = ctx.createGain();
    const room = this.rooms[this.w && this.roofed(this.me.x, this.me.y) ? 'in' : 'out'];
    if (!at) {
      g.gain.value = vol;
      send.gain.value = wet ?? 0.1;
      let tail = g;
      if (side) {
        tail = ctx.createStereoPanner();
        tail.pan.value = side;
        g.connect(tail);
      }
      tail.connect(this.main);
      g.connect(send).connect(room);
      if (!top) return { node: g, g, delay: 0 };
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = top;
      f.connect(g);
      return { node: f, g, delay: 0 };
    }
    if (this.w.zoneGrid && zoneOf(this.w, at.x, at.y) !== zoneOf(this.w, this.me.x, this.me.y)) return null;
    const d = Math.hypot(at.x - this.me.x, at.y - this.me.y);
    const h = law(d, far, d > 1 && !lineClear(this.w.map, SOUNDPROOF, at.x, at.y, this.me.x, this.me.y));
    if (h.vol * vol < 0.004) return null;
    g.gain.value = h.vol * vol;
    send.gain.value = ((wet ?? 0) + h.wet) * echo;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(h.lp, top ?? h.lp);
    lp.Q.value = 0.4;
    const pan = ctx.createPanner();
    pan.panningModel = 'HRTF';
    pan.rolloffFactor = 0;
    pan.positionX.value = at.x;
    pan.positionY.value = at.z ?? 1.5;
    pan.positionZ.value = at.y;
    lp.connect(g);
    g.connect(pan).connect(this.world);
    g.connect(send).connect(room);
    return { node: lp, g, delay: h.delay };
  }
  file(name, o = {}) {
    const f = this.buf[name];
    if (!f || !this.ctx) return null;
    const to = this.out(o.at, o.far ?? 40, o.vol ?? 1, o.wet, o.echo, o);
    if (!to) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = f.b;
    src.playbackRate.value = o.rate ?? 1;
    src.connect(to.node);
    const lead = o.hit ? f.peak / (o.rate ?? 1) : 0;
    const when = this.ctx.currentTime + to.delay + Math.max(0, (o.when ?? 0) - lead);
    src.start(when, f.from);
    return { src, g: to.g, when };
  }
  fx(name, o = {}) {
    const [n, vol] = FX[name];
    const f = `fx_${name}_${this.take(`fx${name}`, n)}`;
    if (!this.buf[f]) return false;
    this.file(f, { rate: rnd(0.96, 1.04), ...o, vol: vol * (o.vol ?? 1) });
    return true;
  }
  fade(s, sec, to = 0.0001) {
    const now = this.ctx.currentTime;
    s.g.gain.cancelScheduledValues(now);
    s.g.gain.setTargetAtTime(to, now, sec);
    s.src.stop(now + sec * 6);
  }
  take(key, n) {
    const last = this.turn[key] ?? 0;
    const k = n > 1 ? ((last + Math.floor(rnd(0, n - 1))) % n) + 1 : 1;
    return (this.turn[key] = k);
  }
  noise(dur, vol, freq, o = {}) {
    const to = this.out(o.at, o.far ?? 40, vol, o.wet, 1, o);
    if (!to) return;
    const { ctx } = this;
    const t = ctx.currentTime + to.delay + (o.when ?? 0);
    const s = ctx.createBufferSource();
    s.buffer = this.white;
    const f = ctx.createBiquadFilter();
    f.type = o.type ?? 'lowpass';
    f.frequency.setValueAtTime(freq, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    f.Q.value = o.q ?? 0.5;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(1, t + (o.rise ?? 0.002));
    e.gain.setTargetAtTime(0, t + (o.rise ?? 0.002), dur / 4);
    s.connect(f).connect(e).connect(to.node);
    s.start(t, Math.random());
    s.stop(t + dur * 1.6);
    return { g: to.g, src: s, when: t };
  }
  tone(f0, f1, dur, vol, o = {}) {
    const to = this.out(o.at, o.far ?? 40, vol, o.wet, 1, o);
    if (!to) return;
    const { ctx } = this;
    const t = ctx.currentTime + to.delay + (o.when ?? 0);
    const s = ctx.createOscillator();
    s.type = o.type ?? 'sine';
    s.frequency.setValueAtTime(f0, t);
    s.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(1, t + (o.rise ?? 0.002));
    e.gain.setTargetAtTime(0, t + (o.rise ?? 0.002), dur / 4);
    s.connect(e).connect(to.node);
    s.start(t);
    s.stop(t + dur * 1.6);
    return { g: to.g, src: s, when: t };
  }
  casing(type, when) {
    const p = this.me;
    const at = { x: p.x - Math.sin(p.yaw) * 0.9, y: p.y + Math.cos(p.yaw) * 0.9, z: 0 };
    const hard = HARD.has(this.w.map.getFloor(Math.floor(p.x), Math.floor(p.y)));
    if (!hard) return this.noise(0.05, 0.05, 1500, { at, when });
    const lands = this.ctx.currentTime + when;
    if (lands - (this.shellAt ?? -9) < 0.1) return;
    this.shellAt = lands;
    const rate = { pistol: 1.06, smg: 1.06, sniper: 0.9, lmg: 0.96 }[type] ?? 1;
    if (this.fx(type === 'shotgun' ? 'hull' : 'brass', { at, when, rate: rate * rnd(0.96, 1.04) })) return;
    let t = when;
    for (let i = 0, v = 0.09; i < 4; i++, v *= 0.55) {
      if (type === 'shotgun') {
        this.tone(900 * rnd(0.9, 1.1), 700, 0.05, v, { at, when: t, type: 'triangle' });
        this.noise(0.03, v, 2200, { at, when: t });
      } else {
        const f = (type === 'pistol' ? 5200 : 3700) * rnd(0.94, 1.06);
        for (const [k, a] of [[1, 1], [1.47, 0.6], [2.09, 0.35]]) this.tone(f * k, f * k * 0.995, 0.14, v * a, { at, when: t });
      }
      t += rnd(0.1, 0.16) * 0.72 ** i;
    }
  }
  myShot(e) {
    const { gun } = e;
    if (e.bow) return this.bow({ vol: 0.5 });
    if (zShot(this, gun, {})) return;
    if (!REC[gun]) return this.thump({});
    const [g, rate] = e.sup && !REC[gun][0].endsWith('s') ? quiet(gun) : REC[gun];
    const { type } = WEAPONS[gun];
    const now = this.ctx.currentTime;
    for (const s of this.mine.splice(0)) this.fade(s, 0.09);
    const inside = this.roofed(this.me.x, this.me.y);
    const s = this.file(`me_${g}_${this.take(g, takes(g))}`, { vol: vol(g) * rnd(0.94, 1.04), rate: rate * rnd(0.985, 1.015), wet: inside ? 0.55 : 0.3 });
    if (s) this.mine.push(s);
    if (vol(g) > 0.5) this.duck(0.4, 0.12, 0.16);
    if (!RELOAD.cycle.includes(gun) && !RELOAD.drum.includes(gun) && !RELOAD.hinge.includes(gun)) this.casing(type, rnd(0.42, 0.55));
  }
  duck(to, hold, back) {
    const now = this.ctx.currentTime;
    const v = this.world.gain;
    v.cancelScheduledValues(now);
    v.setTargetAtTime(to, now, 0.004);
    v.setTargetAtTime(1, now + hold, back);
  }
  bow(o) {
    this.tone(210, 90, 0.16, 0.5 * o.vol, { ...o, type: 'triangle' });
    this.noise(0.05, 0.6 * o.vol, 2600, o);
    this.noise(0.22, 0.25 * o.vol, 1800, { ...o, type: 'bandpass', q: 1.2, to: 700, rise: 0.02 });
  }
  thump(o) {
    this.tone(150, 45, 0.22, 0.8, o);
    this.noise(0.16, 0.6, 700, o);
  }
  foeShot(e) {
    const at = { x: e.x, y: e.y, z: e.z };
    if (e.bow) return this.bow({ at, far: 26, vol: 0.8 });
    if (zShot(this, e.gun, { at, far: 70 })) return;
    if (!REC[e.gun]) return this.thump({ at, far: 120 });
    const sup = e.sup || REC[e.gun][0].endsWith('s');
    const [g, rate] = e.sup && !REC[e.gun][0].endsWith('s') ? quiet(e.gun) : REC[e.gun];
    const d = Math.hypot(e.x - this.me.x, e.y - this.me.y);
    const k = clamp((d - 14) / 40, 0, 1);
    const n = this.take(`foe${g}`, 2);
    const o = { at, far: sup ? 45 : 190, rate: rate * rnd(0.98, 1.02) };
    if (k < 1) this.file(`near_${g}_${n}`, { ...o, vol: vol(g) * Math.sqrt(1 - k) });
    if (k > 0) this.file(`far_${g}_${n}`, { ...o, vol: vol(g) * Math.sqrt(k) });
  }
  reload(e) {
    const { type, reload: T0 } = WEAPONS[e.gun];
    const one = [...RELOAD.shell, ...RELOAD.drum, ...RELOAD.hinge, ...RELOAD.string].includes(e.gun);
    if (!e.me) {
      const g = foeMech(e.gun);
      for (const [m, t] of e.press ? [['out', 0.25 / T0]] : [['out', 0.2], ['in', 0.68], ['rack', 0.88]]) this.file(`m_${g}_${m}`, { at: e, far: 26, vol: 0.6, when: T0 * t, hit: true });
      return;
    }
    const p = this.me;
    const T = p.reloadDur;
    this.hush();
    const put = (name, when, v = 0.42, rate = 1) => {
      const s = this.file(name, { vol: v, wet: 0.05, when, rate, hit: true });
      if (s) this.busy.push(s);
    };
    if (one) {
      if (RELOAD.string.includes(e.gun)) {
        for (let i = 0; i < 5; i++) {
          const q = this.tone(150 + i * 26, 172 + i * 28, T * 0.05, 0.05, { type: 'sawtooth', rise: 0.01, when: T * (0.13 + i * 0.042) });
          if (q) this.busy.push(q);
        }
        put('m_m12_open', T * 0.36, 0.3);
        put('m_m12_load', T * 0.88, 0.16);
        return;
      }
      const lead = Math.min(0.35, T * 0.15);
      const n = Math.max(1, p.feedN);
      const per = (T - lead) / n;
      for (let i = 0; i < n; i++) put(this.take('shell', 2) > 1 ? 'm_m12_load2' : 'm_m12_load', lead + per * (i + (RELOAD.shell.includes(e.gun) ? 0.88 : 0.92)));
      if (RELOAD.hinge.includes(e.gun) || RELOAD.drum.includes(e.gun)) {
        put('m_mossberg_out', lead * 0.5);
        put('m_mossberg_in', T * 0.98);
      }
      return;
    }
    const g = MINE[type];
    const k = p.reloadEmpty ? 0.72 : 1;
    const plan = p.press ? pressPlan(e.gun, p.feedN) : null;
    const on = (t) => T * (plan ? pressTime(t, k, plan) - (e.back ? plan.to : 0) : t);
    if (RELOAD.pair.includes(e.gun)) {
      for (const d of [0, 0.035]) {
        put('m_ppq_out', T * 0.08 + d);
        put('m_ppq_in', T * 0.5 + d * 1.4);
        if (p.reloadEmpty) put('m_ppq_drop', T * 0.86 + d);
      }
      return;
    }
    if (!e.back) put(`m_${g}_out`, on(k * 0.24));
    if (!e.back) this.file(`cloth_${this.take('cloth', 2)}`, { vol: 0.16, wet: 0.03, when: plan ? T * plan.from * 0.7 : T * k * 0.36 });
    if (plan && !e.back) return;
    put(`m_${g}_in`, on(k * 0.8));
    if (p.reloadEmpty) for (const [m, t] of { ppq: [['drop', 0.88]], ak: [['pull', 0.81], ['rel', 0.89]], mosin: [['fwd', 0.85], ['down', 0.9]] }[g] ?? [['rack', 0.86]]) put(`m_${g}_${m}`, on(t));
  }
  round(e) {
    if (e.back && e.me) return this.reload(e);
    if (e.back) return this.file(`m_${foeMech(e.gun)}_in`, { at: e, far: 26, vol: 0.6, when: 0.4, hit: true });
    const at = e.me ? {} : { at: { x: e.x, y: e.y, z: 1 }, far: 14 };
    const r = 1 + (Math.random() - 0.5) * 0.12;
    this.file('m_m12_load', { ...at, vol: 0.24, wet: 0.04, rate: 1.55 * r, hit: true });
    this.file('m_ppq_drop', { ...at, vol: 0.12, wet: 0.04, rate: 1.9 * r, when: 0.05, hit: true });
  }
  hush() {
    this.unraise();
    for (const s of this.busy.splice(0)) if (s.when > this.ctx.currentTime) this.fade(s, 0.005);
  }
  babble(e) {
    if (e.line === 'hurt' && Math.random() < 0.6) return;
    const now = this.ctx.currentTime;
    this.chats = (this.chats ?? []).filter((t) => now - t < 1);
    if (this.chats.length >= 4 && e.line !== 'die') return;
    const to = this.out({ x: e.x, y: e.y, z: 1.6 }, 26, 0.75);
    if (!to) return;
    this.chats.push(now);
    const base = OT_PITCH[e.kind] * (0.95 + ((e.id * 7) % 10) / 100) * 1.25;
    const n = Math.max(1, Math.min(9, [...e.text.replace(/[！？…。，、—~（）\s]/gu, '')].length));
    const stutter = (e.text.match(/^(?:.、)+/u)?.[0].length ?? 0) / 2;
    const V = ['a', 'e', 'i', 'o', 'u', 'a', 'o', 'e'];
    const any = () => V[Math.floor(Math.random() * V.length)];
    let t = now + to.delay;
    for (let i = 0; i < n; i++) {
      const rep = i < stutter;
      const dur = rep ? 0.07 : rnd(0.065, 0.1);
      const f = base * (rep ? 1.05 : rnd(0.94, 1.08));
      this.cry({ f0: [f, f], f1: i === n - 1 ? 0.82 : rnd(0.95, 1.08), dur: [dur, dur], v: rep ? 'e' : any(), v2: rep ? 'e' : any(), rat: 0, ratD: 0, vib: 4, br: 0.1, lp: 3200, vol: 0.5, fm: 1 }, to.node, t);
      t += dur + (rep ? 0.12 : rnd(0.015, 0.04));
    }
  }
  say(e) {
    if (Object.hasOwn(OT_PITCH, e.kind)) return this.babble(e);
    if (e.beast && !SPEAKS.has(e.kind)) return e.line === 'hurt' ? this.beast(e.kind, 'idle', { x: e.x, y: e.y, z: 0.6 }, 22, 0.7) : undefined;
    const name = voiceFile(e.id, e.kind, e.line, e.v);
    if (!name) return;
    const now = this.ctx.currentTime;
    if (now - (this.said[name] ?? -9) < 1.5) return;
    this.said[name] = now;
    this.talk.get(e.id) && this.fade(this.talk.get(e.id), 0.015);
    const calm = SAY.calm.includes(e.line);
    const foe = this.w.byId.get(e.id);
    const s = this.file(name, { at: { x: e.x, y: e.y, z: foe?.dead ? 0.6 : 1.6 }, far: calm ? SAY.talk : SAY.shout, vol: calm ? 0.5 : 0.75, rate: 0.96 + ((e.id * 7) % 10) / 100, echo: 0.35 });
    if (s) {
      this.talk.set(e.id, s);
      s.src.onended = () => this.talk.get(e.id) === s && this.talk.delete(e.id);
    }
  }
  beast(kind, mood, at, far, vol = 1, when = 0) {
    const o = (BEASTS[kind] ?? BEASTS.zombie)[mood];
    if (!o) return;
    const now = this.ctx.currentTime;
    this.vocals = (this.vocals ?? []).filter((t) => now - t < 1);
    if (this.vocals.length >= 6 && mood !== 'death') return;
    const set = CALLS[BEASTS[kind] ? KIN[kind] ?? kind : 'zombie'];
    if (set?.[mood] && this.fx(set[mood], { at, far, vol, when, lp: set.lp })) return void this.vocals.push(now);
    const to = this.out(at, far, Math.min(1, o.vol * 2.2 * vol));
    if (!to) return;
    this.vocals.push(now);
    this.cry(o, to.node, now + to.delay + when);
  }
  cry(o, to, t) {
    const { ctx } = this;
    const f0 = rnd(...o.f0);
    const dur = rnd(...o.dur);
    const end = t + dur + 0.1;
    const lfo = (freq, depth, target, type = 'sine') => {
      const q = ctx.createOscillator();
      const g = ctx.createGain();
      q.type = type;
      q.frequency.value = freq * rnd(0.85, 1.15);
      g.gain.value = depth;
      q.connect(g).connect(target);
      q.start(t);
      q.stop(end);
    };
    const throat = ctx.createGain();
    const cord = (k, type, v) => {
      const q = ctx.createOscillator();
      const g = ctx.createGain();
      q.type = type;
      q.frequency.setValueAtTime(f0 * k, t);
      q.frequency.linearRampToValueAtTime(f0 * o.f1 * k, t + dur);
      if (o.vib) lfo(o.vib, f0 * k * (o.vibD ?? 0.035), q.frequency);
      g.gain.value = v;
      q.connect(g).connect(throat);
      q.start(t);
      q.stop(end);
    };
    cord(1, 'sawtooth', 1);
    if (o.harsh) cord(o.harsh, 'square', 0.35);
    if (o.rat) {
      throat.gain.value = 1 - o.ratD / 2;
      lfo(o.rat, o.ratD / 2, throat.gain, 'square');
    }
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = o.lp;
    const fm = o.fm ?? 1;
    [[6, 4], [8, 2.2], [10, 1]].forEach(([q, amp], i) => {
      const bp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      bp.type = 'bandpass';
      bp.Q.value = q;
      bp.frequency.setValueAtTime(VOWEL[o.v][i] * fm, t);
      bp.frequency.linearRampToValueAtTime(VOWEL[o.v2][i] * fm, t + dur);
      g.gain.value = amp;
      throat.connect(bp).connect(g).connect(lp);
    });
    for (let i = 0; i < (o.bubbles ?? 0); i++) {
      const q = ctx.createOscillator();
      const g = ctx.createGain();
      const at = t + rnd(0.05, dur);
      const f = rnd(180, 520);
      q.frequency.setValueAtTime(f, at);
      q.frequency.exponentialRampToValueAtTime(f * 1.6, at + 0.04);
      g.gain.setValueAtTime(0.5, at);
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
      q.connect(g).connect(to);
      q.start(at);
      q.stop(at + 0.06);
    }
    const air = ctx.createBufferSource();
    const bp = ctx.createBiquadFilter();
    const ag = ctx.createGain();
    air.buffer = this.white;
    air.loop = true;
    bp.type = 'bandpass';
    bp.frequency.value = VOWEL[o.v][1] * fm;
    bp.Q.value = 1.5;
    ag.gain.value = o.br;
    air.connect(bp).connect(ag).connect(lp);
    air.start(t, Math.random());
    air.stop(end);
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(1, t + Math.min(0.12, dur * 0.25));
    e.gain.exponentialRampToValueAtTime(0.7, t + dur * 0.6);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lp.connect(e).connect(to);
  }
  ui(bad) {
    if (this.ctx) this.file(bad ? 'ui_err' : 'ui_ok', { vol: 0.35 });
  }
  crate(what) {
    if (!this.ctx) return;
    if (what === 'key') {
      this.file('m_ak_in', { vol: 0.3, rate: 1.3 });
      this.file('m_ak_rel', { vol: 0.32, rate: 0.8, when: 0.22 });
    } else if (what === 'tick') this.tone(1500, 1150, 0.045, 0.07, { type: 'triangle' });
    else if (what === 'rare') {
      [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, i === 4 ? 1.6 : 0.5, 0.09, { type: 'triangle', when: i * 0.11, rise: 0.01 }));
      [2093, 3136].forEach((f, i) => this.tone(f, f * 0.998, 1.8, 0.025, { when: 0.5 + i * 0.08, rise: 0.02 }));
    } else if (what === 'junk') [392, 370, 349, 294].forEach((f, i) => this.tone(f, i === 3 ? f * 0.9 : f, i === 3 ? 0.7 : 0.24, 0.07, { type: 'triangle', when: i * 0.24, rise: 0.02 }));
  }
  bag(open, kind = 'bag') {
    if (!this.ctx) return;
    if (!open) return void this.file('inv_close', { vol: 0.35, rate: 1.1 });
    const [name, v, rate] = INV_OPEN[kind] ?? INV_OPEN.bag;
    this.file(name, { vol: v, rate: rate * rnd(0.97, 1.03) });
  }
  mineEvent(e) {
    const { type } = e;
    if (type === 'dryfire') this.noise(0.03, 0.25, 3500);
    else if (type === 'portal') this.pass(e.kind);
    else if (type === 'pickup' || type === 'equip' || type === 'moved') {
      this.noise(0.03, 0.12, 3200);
      this.file(`cloth_${this.take('cloth', 2)}`, { vol: 0.14, wet: 0.02 });
    } else if (type === 'reveal') {
      const notes = { uncommon: [880, 1175], rare: [880, 1175, 1480], epic: [784, 1047, 1319, 1568], legendary: [659, 880, 1109, 1319, 1760] }[e.rarity] ?? [880];
      notes.forEach((f, i) => this.tone(f, f, e.rarity === 'legendary' ? 0.5 : 0.18, notes.length > 1 ? 0.05 : 0.026, { when: i * 0.07 }));
    } else if (type === 'useStart') isNeedle(e.item) ? this.noise(0.04, 0.15, 5000) : this.file(`cloth_${this.take('cloth', 2)}`, { vol: 0.3, wet: 0.03 });
    else if (type === 'healed') this.tone(520, 780, 0.25, 0.08);
    else if (type === 'bleedStart') this.tone(70, 55, 0.3, 0.3);
    else if (type === 'fracture') {
      this.noise(0.04, 0.4, 3000);
      this.tone(300, 120, 0.06, 0.15, { type: 'square' });
    } else if (type === 'blinded') {
      const k = clamp(Number(e.k) || 0, 0.05, 1);
      this.tone(3800, 3700, 1 + 2 * k, 0.06 * k, { rise: 0.02 });
      this.duck(1 - 0.8 * k, 0.6 + 1.2 * k, 0.5);
    } else if (type === 'swing') this.fx(BLADES[e.weapon] ? `${BLADES[e.weapon]}sw` : 'swing', { vol: 0.44, when: 0.05 }) || this.noise(0.16, 0.22, 1800, { type: 'bandpass', q: 0.8, rise: 0.03, when: 0.05 });
    else if (type === 'throw') this.fx('toss') || this.noise(0.18, 0.18, 900, { type: 'bandpass', q: 0.7, rise: 0.05 });
    else if (type === 'lamp') {
      this.noise(0.012, 0.3, e.on ? 5200 : 3800, { type: 'bandpass', q: 1.4, wet: 0.02, rise: 0.0006 });
      this.tone(e.on ? 1900 : 1350, e.on ? 1700 : 1150, 0.02, 0.05, { type: 'triangle', wet: 0.02 });
    } else if (type === 'jump') this.cloth(0.26, 1.1);
    else if (type === 'dummy') this.cloth(0.4, 0.9);
    else if (type === 'vault') {
      this.noise(0.07, 0.42, 480, { wet: 0.06, when: 0.1 });
      this.cloth(0.36, 0.95);
      this.cloth(0.3, 1.2, 0.3);
    } else if (type === 'landed') {
      this.noise(0.1, 0.34, 320, { wet: 0.04 });
      this.cloth(0.2, 1.15);
    } else if (type === 'tired') this.breath();
    else if (type === 'ping') {
      const [wave, ...notes] = PINGS[e.k] ?? PINGS.spot;
      notes.forEach((f, i) => this.tone(f, f, 0.09, wave === 'square' ? 0.03 : 0.06, { type: wave, wet: 0.05, when: i * 0.09 }));
    } else return false;
    return true;
  }
  cloth(vol, rate = 1, when = 0) {
    this.file(`cloth_${this.take('cloth', 2)}`, { vol, rate, when, wet: 0.03 });
  }
  breath() {
    const now = this.ctx.currentTime;
    if (now - (this.panted ?? -9) < 1.2) return;
    this.panted = now;
    this.noise(0.5, 0.1, 1500, { type: 'bandpass', q: 1.1, rise: 0.2, to: 900, wet: 0.02 });
    this.noise(0.55, 0.08, 800, { type: 'bandpass', q: 0.9, rise: 0.12, to: 500, when: 0.5, wet: 0.02 });
  }
  armor(e, o, hide = false) {
    const k = e.head ? 1.3 : 1;
    if (!e.head) {
      const name = e.ar === 0 || (hide && (e.ar === 1 || e.ar === 2)) ? 'bare' : e.ar === 1 || e.ar === 2 ? 'vest' : e.ar === 3 ? 'plate' : e.ar >= 4 ? 'stop' : null;
      if (name && this.fx(name, o)) return true;
    }
    if (e.ar === 2) {
      this.noise(0.07, 0.45, 1400 * k, { ...o, type: 'bandpass', q: 2 });
      this.tone(420 * k, 170 * k, 0.08, 0.16, { ...o, type: 'square' });
    } else if (e.ar === 3) this.fx('plate', o) || this.tone(240 * k, 170 * k, 0.17, 0.42, { ...o, type: 'triangle' });
    else if (e.ar === 4) this.tone(950 * k, 760 * k, 0.07, 0.18, { ...o, type: 'square' });
    else if (e.ar >= 5) {
      this.tone(2700 * k, 1500 * k, 0.3, 0.26, { ...o, type: 'triangle' });
      this.tone(3500 * k, 3000 * k, 0.09, 0.1, o);
    }
    return false;
  }
  crowded(key, max = 1) {
    const now = this.ctx.currentTime;
    const q = ((this.lately ??= new Map()).get(key) ?? []).filter((t) => now - t < PELLETS.gap);
    const full = q.length >= max;
    if (!full) q.push(now);
    this.lately.set(key, q);
    if (this.lately.size > 64) this.lately.clear();
    return full;
  }
  onEvent(e, w) {
    if (!this.ctx || (e.echo && e.me)) return;
    this.w = w;
    const me = (this.me = this.seat ?? w.player);
    const at = e.x === undefined ? null : { x: e.x, y: e.y, z: (e.z ?? 1) + (e.dz ?? 0) };
    if (e.type === 'shot') {
      if (e.me) this.myShot(e);
      else this.foeShot(e);
    } else if (e.type === 'tshot') this.foeShot(e);
    else if (e.type === 'reload') this.reload(e);
    else if (e.type === 'round') this.round(e);
    else if (e.type === 'say') this.say(e);
    else if (e.me && this.mineEvent(e)) return;
    else if (e.type === 'stun') {
      this.tone(90, 35, 0.4, 1, { at, far: 30, lp: 500 });
      this.noise(0.25, 0.7, 1200, { at, far: 30, rise: 0.003 });
    } else if (e.type === 'spot') {
      if (e.beast) SPEAKS.has(e.kind) || this.beast(e.kind, e.kind === 'dog' ? 'bark' : 'alert', { ...at, z: 0.7 }, 60);
      else {
        this.file(`cloth_${this.take('cloth', 2)}`, { at, far: 30, vol: 0.8 });
        if (WEAPONS[e.gun]) this.file(`m_${foeMech(e.gun)}_safe`, { at, far: 30, vol: 0.7, when: 0.12 });
      }
      if (this.ctx.currentTime - (this.spotAt ?? -9) > 3) {
        this.spotAt = this.ctx.currentTime;
        this.tone(74, 36, 0.7, 0.42, { wet: 0.2 });
        this.noise(0.25, 0.1, 260, { wet: 0.3 });
      }
    } else if (e.type === 'whiz') {
      const o = { at, far: 60, wet: 0.05 };
      const fast = !['pistol', 'smg', 'shotgun'].includes(WEAPONS[e.gun]?.type ?? 'bow') && !WEAPONS[e.gun]?.bow && WEAPONS[e.gun]?.type !== 'bow';
      if (!this.fx(fast ? 'crackby' : 'flyby', o)) {
        if (fast) this.noise(0.022, 0.75, 1800, { ...o, type: 'highpass', rise: 0.0005 });
        this.noise(0.17, fast ? 0.28 : 0.42, 4200, { ...o, type: 'bandpass', q: 1.6, to: 850, rise: 0.012 });
      }
    } else if (e.type === 'cycle') {
      const { type, rpm } = WEAPONS[e.gun];
      const T = 60 / rpm;
      const o = { vol: 0.42, wet: 0.06, hit: true };
      if (RELOAD.shell.includes(e.gun) && type !== 'shotgun') {
        this.file('m_m12_open', { ...o, when: T * 0.24, rate: 1.15 });
        this.file('m_m12_close', { ...o, when: T * 0.52, rate: 1.1 });
        this.casing('sniper', T * 0.3 + 0.42);
      } else if (type === 'shotgun') {
        this.file('m_m12_open', { ...o, when: T * 0.14 });
        this.file('m_m12_close', { ...o, when: T * 0.36 });
        this.casing('shotgun', T * 0.16 + 0.42);
      } else {
        for (const [m, t] of [['up', 0.08], ['back', 0.22], ['fwd', 0.41], ['down', 0.51]]) this.file(`m_mosin_${m}`, { ...o, when: T * t });
        this.casing('sniper', T * 0.22 + 0.42);
      }
    } else if (e.type === 'switch') {
      this.hush();
      this.file(`cloth_${this.take('cloth', 2)}`, { vol: 0.3, wet: 0.03 });
    } else if (e.type === 'body') this.noise(0.22, 0.3, 500, { when: 0.25 });
    else if (e.type === 'kill') {
      this.talk.get(e.id) && this.fade(this.talk.get(e.id), 0.02);
      const o = { at: { ...at, z: 0.2 }, far: 40 };
      if (e.beast && !SPEAKS.has(e.kind)) this.beast(e.kind, 'death', o.at, 45);
      this.noise(0.18, 0.5, 420, { ...o, when: 0.65 });
      this.file(`cloth_${this.take('cloth', 2)}`, { ...o, vol: 0.7, when: 0.55 });
      if (e.gone?.length) {
        this.noise(0.16, 0.6, 900, o);
        this.noise(0.1, 0.35, 2400, { ...o, when: 0.03 });
        this.tone(140, 55, 0.14, 0.4, { ...o, type: 'triangle' });
        this.noise(0.03, 0.3, 3200, { ...o, when: 0.02 });
        this.noise(0.09, 0.25, 500, { ...o, when: 0.55 });
      }
    } else if (e.type === 'step') {
      this.step(e);
    } else if (e.type === 'impact') this.crowded('wall', PELLETS.wall) || this.fx('wall', { at, far: 45 }) || this.noise(0.08, 0.22, 3000, { at, far: 45 });
    else if (e.type === 'hit') {
      const o = e.me ? {} : { at, far: 60, ...(e.mine && { law: earshot }) };
      if (e.fire) return;
      if (e.melee) {
        const who = w.byId.get(e.by);
        const blade = BLADES[who?.melee?.id];
        if (ENEMIES[who?.type]?.beast || !this.fx(blade ? `${blade}hit` : 'stab', o)) {
          if (e.mine || e.me) {
            this.tone(150, 55, 0.12, 0.35);
            this.noise(0.08, 0.3, 700);
          }
          if (!e.me) this.noise(0.07, 0.5, 1200, o);
        }
        if (e.mine && e.crit) this.tone(1900, 900, 0.16, 0.22, { type: 'triangle' });
        return;
      }
      if (e.ar >= 0 && this.crowded(`hit${e.id}${e.head ? 'h' : e.ar}`)) return;
      const done = !(e.dummy && e.ar === 0) && this.armor(e, o, Boolean(ENEMIES[w.byId.get(e.id)?.type]?.beast));
      if (e.mine && e.crit && !e.head && !e.bounced) this.tone(1900, 900, 0.16, 0.22, { type: 'triangle' });
      if (done || e.me || e.bounced) return;
      if (e.dummy) return void this.noise(0.09, 0.5, 520, { ...o, type: 'bandpass', q: 1.6 });
      if (e.head && this.fx('head', o)) return;
      if (e.mine && e.head) this.tone(1900, 900, 0.16, 0.22, { type: 'triangle' });
      this.noise(0.07, 0.5, e.head ? 5000 : 1200, o);
    } else if (e.type === 'hurt') this.tone(150, 60, 0.18, e.fire ? 0.15 : 0.5);
    else if (e.type === 'armorBreak') {
      this.noise(0.35, 0.5, 1800, { ...(e.me ? {} : { at, far: 30 }), type: 'bandpass', q: 1.5 });
      this.tone(e.head ? 900 : 700, 120, 0.3, 0.15, { ...(e.me ? {} : { at, far: 30 }), type: 'square' });
    } else if (e.type === 'explode') this.boom({ ...at, z: 0.4 });
    else if (e.type === 'barrierBreak') {
      const o = { at: { ...at, z: 0.4 }, far: 40 };
      this.noise(0.09, 0.8, 900, { ...o, type: 'bandpass', q: 0.8 });
      this.noise(0.9, 0.5, 2600, { ...o, type: 'bandpass', q: 0.6, to: 1500, rise: 0.05, when: 0.05 });
      this.tone(110, 50, 0.2, 0.5, o);
    } else if (e.type === 'alerted') {
      this.tone(58, 30, 1.4, 0.5, { wet: 0.5, rise: 0.02 });
      this.tone(61, 32, 1.4, 0.35, { wet: 0.5, rise: 0.02 });
    }
    else if (e.type === 'flash') {
      const o = { at: { ...at, z: 0.5 }, far: 90 };
      this.noise(0.3, 1, 8000, { ...o, rise: 0.0006 });
      this.tone(160, 50, 0.2, 0.9, o);
    } else if (e.type === 'ignite') {
      this.noise(0.7, 0.8, 900, { at, far: 45, rise: 0.08 });
      this.tone(70, 40, 0.5, 0.5, { at, far: 45 });
    } else if (e.type === 'smoke') this.noise(1.6, 0.35, 2500, { at: { ...at, z: 0.2 }, far: 28, type: 'highpass', rise: 0.1 });
    else if (e.type === 'bonk') {
      const k = Math.min(1, e.v / 9);
      const o = { at, far: 12 + 14 * k, vol: 0.25 + 0.75 * k };
      if (!this.fx('bounce', o)) this.tone(1700, 1450, 0.06, 0.25 * o.vol, { at, far: o.far, type: 'triangle' });
    } else if (e.type === 'land') {
      const o = { at: { ...at, z: 0.1 }, far: 20 };
      if (e.kind === 'decoy') decoySong(this, { ...at, z: 0.1 });
      else if (e.kind === 'molotov') for (let i = 0; i < 5; i++) this.tone(rnd(2500, 5000), 2000, rnd(0.03, 0.07), 0.2, { ...o, far: 30, type: 'triangle', when: Math.random() * 0.06 });
      else if (!this.fx('bounce', o)) for (const [f, v, when] of [[1800, 0.25, 0], [1600, 0.15, 0.09]]) this.tone(f, f * 0.85, 0.06, v, { ...o, type: 'triangle', when });
    } else if (e.type === 'throw') this.fx('toss', { at, far: 14, vol: 1.6 }) || this.noise(0.18, 0.4, 900, { at, far: 14, type: 'bandpass', q: 0.7, rise: 0.05 });
    else if (e.type === 'swing') this.fx(BLADES[e.weapon] ? `${BLADES[e.weapon]}sw` : 'swing', { at, far: 14 }) || this.noise(0.16, 0.5, 1800, { at, far: 14, type: 'bandpass', q: 0.8, rise: 0.03 });
    else if (e.type === 'lunge') this.beast(w.byId.get(e.id)?.type, 'alert', { ...at, z: 0.7 }, 28);
    else if (e.type === 'bite') {
      const o = { at: { ...at, z: 0.8 }, far: 18 };
      this.noise(0.09, e.hit ? 0.9 : 0.25, e.hit ? 700 : 2200, { ...o, type: 'bandpass', q: 1.2 });
      if (e.hit) this.noise(0.12, 0.6, 1800, { ...o, type: 'bandpass', q: 3, when: 0.03 });
    } else if (e.type === 'inject') this.noise(0.05, 0.4, 5000, { at, far: 16 });
    else if (e.type === 'noise') this.animal(e, w);
    else if (e.type === 'extractOpen' && e.kind === 'train') this.horn(w);
    else if (e.type === 'powerOn') {
      if (!zoneOf(w, me.x, me.y) && !e.me) return;
      this.tone(40, 120, 2.4, 0.16, { type: 'sawtooth', rise: 0.4, wet: 0.3, lp: 600 });
      this.noise(2.4, 0.2, 500, { rise: 0.5, wet: 0.3 });
    } else if (e.type === 'unlock') {
      this.file('m_ak_rel', { at, far: 20, vol: 0.4, rate: 0.7 });
      this.scrape({ at: { ...at, z: 0.1 }, far: 30 }, 0.25);
    } else if (e.type === 'heard') this.through(e, w);
    else if (e.type === 'win') this.tone(440, 880, 0.6, 0.12);
    else if (e.type === 'door') {
      if (this.fx(e.shut ? 'shut' : 'open', { at, far: 30 })) return;
      this.file('m_ak_rel', { at, far: 30, vol: 0.35, rate: 0.6 });
      this.noise(0.2, 0.25, 600, { at, far: 30 });
      this.tone(210, 130, 0.22, 0.09, { at, far: 30, type: 'sawtooth' });
      this.noise(0.09, 0.3, 240, { at, far: 30, when: 0.24 });
    } else if (e.type === 'ease') {
      if (e.me && e.on) this.noise(DOORS.hold, 0.02, 420, {});
    } else if (e.type === 'lose') this.tone(120, 40, 0.9, 0.5);
    else if (w.horde) this.horde(e);
  }
  horde(e) {
    this.kindOf ??= (id) => this.w?.byId.get(id)?.type;
    if (hordeSound(this, e)) return;
    const at = { x: e.x, y: e.y, z: 1.2 };
    const ring = (list, vol, o = {}) => list.forEach(([f, when, dur = 0.25]) => this.tone(f, f * (o.bend ?? 1), dur, vol, { type: 'triangle', wet: 0.3, ...o, when }));
    if (e.type === 'zround') {
      for (const when of [0, 1.4]) for (const [k, v] of [[1, 0.5], [2.76, 0.17], [5.4, 0.08], [0.5, 0.22]]) this.tone(98 * k, 96 * k, 3.2, v * (when ? 0.6 : 1), { wet: 0.5, when });
      if (e.dogs) {
        this.noise(2.5, 0.35, 500, { rise: 0.02, wet: 0.4 });
        const to = this.out(null, 40, 0.35, 0.5);
        if (to) this.cry({ f0: [410, 430], f1: 1.3, dur: [2, 2], v: 'u', v2: 'o', rat: 0, vib: 5, vibD: 0.03, br: 0.3, lp: 3000, vol: 0.3, fm: 1.4 }, to.node, this.ctx.currentTime + 0.6);
      }
    } else if (e.type === 'zroundEnd') ring([[220, 0, 2.2], [261.6, 0.18, 2.2], [329.6, 0.36, 2.2], [415.3, 0.54, 2.2]], 0.15, { wet: 0.45 });
    else if (e.type === 'zboard') {
      const o = { at, far: e.fix ? 16 : 24 };
      if (e.fix) {
        for (const when of [0, 0.14]) {
          this.tone(560, 280, 0.05, 0.5, { ...o, when });
          this.noise(0.02, 0.5, 3000, { ...o, type: 'highpass', when });
        }
        return void this.tone(320, 190, 0.08, 0.35, { ...o, when: 0.2 });
      }
      this.noise(0.09, 0.95, 1800, { ...o, type: 'bandpass', q: 0.8 });
      this.noise(0.22, 0.7, 450, o);
      this.tone(170, 85, 0.14, 0.3, { ...o, type: 'sawtooth', lp: 1500 });
      this.tone(110, 55, 0.12, 0.5, o);
      for (let i = 0; i < 3; i++) this.tone(rnd(2800, 5000), 2500, 0.02, 0.16, { ...o, type: 'triangle', when: rnd(0.03, 0.12) });
    } else if (e.type === 'zbox') {
      const o = { at, far: 32 };
      if (e.open) ring([659, 784, 988, 784, 880, 1047, 988, 784, 659, 784, 988, 1319].map((f, i) => [f, i * 0.31, 0.32]), 0.2, o);
      else if (e.leave) {
        this.tone(600, 90, 1.4, 0.3, o);
        this.noise(1.2, 0.25, 800, { ...o, type: 'bandpass', q: 0.7, rise: 0.1 });
      } else if (e.arrive) this.tone(300, 900, 0.8, 0.2, o);
    } else if (e.type === 'zdoor') {
      const o = { at, far: 36 };
      this.noise(0.6, 0.6, 700, { ...o, rise: 0.02 });
      for (let i = 0; i < 4; i++) this.noise(0.06, 0.45, rnd(900, 2500), { ...o, type: 'bandpass', q: 1.2, when: rnd(0.05, 0.6) });
      this.tone(90, 40, 0.4, 0.6, { ...o, when: 0.5 });
    } else if (e.type === 'zdog') {
      const o = { at, far: 45, wet: 0.4 };
      this.noise(0.15, 0.7, 2000, { ...o, type: 'highpass' });
      this.noise(1.2, 0.6, 400, { ...o, rise: 0.02, when: 0.05 });
    } else if (e.type === 'zdrop') ring([[1319, 0], [1760, 0.08], [2093, 0.16]], 0.14, { at, far: 28, type: 'sine' });
    else if (e.type === 'zpickup') {
      if (e.kind === 'nuke') {
        this.noise(1.6, 0.8, 1500, { rise: 0.01, wet: 0.4 });
        return void this.tone(60, 22, 1.6, 0.9, { wet: 0.3 });
      }
      const tune = { ammo: [523, 659, 784], insta: [392, 523, 392, 523], double: [659, 988, 1319], carpenter: [440, 554, 659] }[e.kind] ?? [880, 1320];
      ring(tune.map((f, i) => [f, i * 0.1]), 0.18);
    } else if (e.type === 'zbuy' && e.me) this.noise(0.12, 0.2, 3000, { type: 'bandpass', q: 1, rise: 0.02 });
    else if ((e.type === 'zgun' || e.type === 'zammo') && e.me) this.file(`cloth_${this.take('cloth', 2)}`, { vol: 0.35, wet: 0.03 });
    else if (e.type === 'zover') this.tone(110, 55, 2.5, 0.4, { wet: 0.4 });
  }
  step(e) {
    const [g, rate, loud] = STEP.sound[e.floor] ?? STEP.sound[0];
    const file = (set, o) => this.file(`st_${set}_${this.take(`st${set}`, STEP.takes)}`, o);
    const creak = Math.random() < (STEP.creak[e.floor] ?? 0);
    if (e.me) {
      const [v, lp] = STEP.mine[e.how];
      this.foot = -(this.foot ?? 1);
      const o = { lp, side: this.foot * 0.16, wet: this.roofed(e.x, e.y) ? 0.14 : 0.03 };
      const vol = v * loud;
      if (e.how === 'prone') {
        this.file(`cloth_${this.take('cloth', 2)}`, { ...o, vol: v * 1.6 });
        file(g, { ...o, vol, rate: rate * 0.8 });
        return;
      }
      file(g, { ...o, vol, rate: rate * (e.how === 'run' ? 0.93 : 1) * rnd(0.95, 1.05) });
      if (e.how === 'run') {
        this.tone(72, 44, 0.09, 0.14);
        this.file(`cloth_${this.take('cloth', 2)}`, { vol: 0.1, wet: 0.02, rate: rnd(1.05, 1.25) });
      }
      if (e.bush) file('grass', { ...o, vol: Math.max(0.16, v) * 0.9, rate: rnd(1.2, 1.4), when: 0.03 });
      if (creak && e.how !== 'crouch') this.creak({ wet: 0.08 }, 0.05);
      return;
    }
    const at = { x: e.x, y: e.y, z: 0.05 + (e.dz ?? 0) };
    const o = { at, far: e.r, law: footfall, vol: STEP.other * loud ** 0.4 * this.steps };
    if (HEAVY.has(e.beast)) {
      this.tone(58, 34, 0.16, o.vol * 0.9, { at, far: e.r * 1.4 });
      file(g, { ...o, rate: rate * rnd(0.6, 0.68) });
      file(g, { ...o, vol: o.vol * 0.7, rate: rate * rnd(0.68, 0.76), when: rnd(0.09, 0.13) });
      if (e.bush) file('grass', { ...o, rate: 0.9 });
      return;
    }
    if (e.beast === 'dog') {
      file(g, { ...o, vol: o.vol * 0.55, rate: rate * rnd(1.35, 1.5) });
      file(g, { ...o, vol: o.vol * 0.4, rate: rate * rnd(1.5, 1.7), when: rnd(0.1, 0.13) });
      return;
    }
    if (e.beast?.startsWith('sewer')) {
      file(g, { ...o, vol: o.vol * 0.8, rate: rate * rnd(1.05, 1.15) });
      this.noise(0.035, o.vol * 0.22, 4200, { at, far: e.r * 1.6, type: 'bandpass', q: 2.5, when: rnd(0.02, 0.05) });
      return;
    }
    const heavy = e.beast ? 0.86 : 0.94 + ((e.id * 5) % 9) / 100;
    file(g, { ...o, rate: rate * heavy * rnd(0.97, 1.03) });
    if (e.beast === 'zombie') file('dirt', { ...o, vol: o.vol * 0.5, rate: 0.6, when: 0.2 });
    if (e.bush) file('grass', { ...o, vol: o.vol * 0.8, rate: rnd(1.2, 1.4), when: 0.03 });
    if (creak) this.creak({ at, far: e.r * 2 }, 0.16);
  }
  creak(o, vol) {
    const f = rnd(260, 420);
    this.tone(f, f * rnd(1.15, 1.4), rnd(0.12, 0.2), vol, { ...o, type: 'sawtooth', rise: 0.04, when: 0.05 });
  }
  raise(item, { kind, act, wait, len, look = false, more = false }) {
    if (!this.ctx) return;
    if (!more) this.hush();
    if (!more) this.drawn = [];
    const T = item.kind === 'gun' ? DRAW.time[WEAPONS[item.id].type] : DRAW.time.melee;
    const put = (name, vol, when, rate = 1) => {
      const s = this.file(name, { vol, wet: 0.04, when, rate, hit: true });
      if (s) this.drawn.push(s);
    };
    const cloth = (vol, when, rate) => put(`cloth_${this.take('cloth', 2)}`, vol, when, rate);
    const slow = ['back', 'port', 'haul'].includes(kind);
    if (!look) cloth(slow ? 0.36 : 0.26, T * 0.15, kind === 'haul' ? 0.76 : slow ? 0.88 : 1.1);
    if (item.kind !== 'gun') {
      const keep = (s) => s && this.drawn.push(s);
      if (kind === 'blade' && !look) keep(this.noise(0.14, 0.05, 5200, { type: 'bandpass', q: 3, rise: 0.04, when: T * 0.25 }));
      const big = kind === 'heavy';
      const fine = item.id === 'melee_ritual';
      for (const [t, what] of trickBeats(item.id, act)) {
        const when = wait + len * t;
        if (what === 'whirl') keep(this.noise(big ? 0.26 : 0.16, big ? 0.2 : 0.14, big ? 900 : fine ? 3000 : 2100, { type: 'bandpass', q: 1.1, rise: big ? 0.09 : 0.05, when: Math.max(0, when - 0.05) }));
        else if (what === 'catch') {
          put('m_ppq_drop', big ? 0.3 : 0.2, when, big ? 0.6 : 1.15);
          cloth(0.2, when, big ? 0.8 : 1.3);
        } else if (what === 'tap') {
          cloth(0.5, when, 0.62);
          put('m_ak_in', 0.2, when, 0.5);
        } else if (what === 'click') {
          put('m_ppq_drop', 0.17, when, 1.55);
          keep(this.tone(3900, 3500, 0.07, 0.035, { when, type: 'triangle' }));
        } else if (what === 'flick') {
          keep(this.noise(0.2, 0.24, 3600, { type: 'bandpass', q: 1.4, rise: 0.03, when: when - 0.03 }));
          for (const [f, v] of [[2090, 0.03], [3340, 0.02], [5170, 0.012]]) keep(this.tone(f, f * 0.995, 1.1, v, { when }));
        }
      }
      return;
    }
    if (!look) cloth(0.2, T * 0.78, 1.25);
    if (act === 'show') {
      const one = DRAW.show[item.id];
      const { act: next } = showParts(item.id, item.it?.mag > 0, 1);
      this.show(item.id, wait, one, put, cloth);
      return this.raise(item, { kind, act: next, wait: wait + one - DRAW.show.join, len: len - one + DRAW.show.join, look: true, more: true });
    }
    const { type } = WEAPONS[item.id];
    const g = MINE[type];
    let [a0, a1] = [0, 1];
    const at = (u) => wait + len * (a0 + (a1 - a0) * u);
    const pull = (u, vol = 0.32, rate = 1) => (g === 'ak' ? put('m_ak_pull', vol, at(u - 0.12), rate) : put(`m_${g === 'mosin' || g === 'mossberg' ? 'm45' : g}_${g === 'ppq' ? 'pull' : 'rack'}`, vol, at(u - 0.04), rate));
    const shut = (u, vol = 0.34, rate = 1) => put('m_ak_rel', vol, at(u), rate);
    const parts = {
      press: () => pull(0.52),
      press2: () => (pull(0.36, 0.28, 0.92), pull(0.62, 0.34)),
      bolt: () => (pull(0.56), g === 'ak' && shut(0.72)),
      bolt2: () => (pull(0.32, 0.28, 0.94), pull(0.62, 0.34)),
      slap: () => (pull(0.36, 0.32, 0.95), shut(0.68, 0.42)),
      pump: () => (put('m_m12_open', 0.26, at(0.3)), put('m_m12_close', 0.3, at(0.5))),
      lever: () => (put('m_m12_open', 0.3, at(0.42), 1.15), put('m_m12_close', 0.34, at(0.7), 1.1)),
      twirl: () => (this.drawn.push(...[this.noise(0.22, 0.12, 2100, { type: 'bandpass', q: 1.1, rise: 0.07, when: at(0.3) })].filter(Boolean)), put('m_ppq_drop', 0.24, at(0.8), 1.1)),
      turn: () => [['up', 0.26], ['back', 0.42], ['fwd', 0.64], ['down', 0.76]].forEach(([m, u]) => put(`m_mosin_${m}`, 0.3, at(u))),
      tap: () => (put(`m_${g}_in`, 0.34, at(0.4), g === 'ak' ? 0.94 : 1.06), cloth(0.14, at(0.44), 1.4)),
      cover: () => put('m_ak_in', 0.4, at(0.42), 0.78),
      drum: () => (put('m_ppq_drop', 0.24, at(0.2), 1.25), put('m_ak_rel', 0.34, at(0.71), 1.3)),
      break: () => (put('m_m12_open', 0.26, at(0.14), 0.86), put('m_m12_close', 0.38, at(0.68), 0.84)),
      string: () => (cloth(0.12, at(0.4), 1.5), put('m_ppq_drop', 0.14, at(0.56), 1.5)),
    };
    const see = {
      mag: () => (put(`m_${g}_out`, 0.36, at(0.14)), cloth(0.12, at(0.3), 1.4), put(`m_${g}_in`, 0.42, at(0.62))),
      drum2: () => {
        put('m_ppq_drop', 0.24, at(0.13), 1.25);
        for (let i = 0; i < 12; i++) put('m_ppq_drop', 0.11 - i * 0.006, at(0.28 + 0.34 * (1 - (1 - i / 12) ** 0.42)), 2.1);
        put('m_ak_rel', 0.36, at(0.82), 1.3);
      },
      twin: () => {
        for (const u of [0.54, 0.68]) this.drawn.push(...[this.noise(0.2, 0.13, 2100, { type: 'bandpass', q: 1.1, rise: 0.06, when: at(u) })].filter(Boolean));
        cloth(0.12, at(0.1), 1.4);
        put('m_ppq_drop', 0.26, at(0.84), 1.1);
      },
      tube: () => put('m_m12_load2', 0.22, at(0.26)),
      auto: () => put('m_m12_load2', 0.22, at(0.26)),
      belt: () => (put('m_ak_rel', 0.26, at(0.14), 0.8), put('m_ak_in', 0.46, at(0.54), 0.74)),
      shell: () => (put('m_m12_open', 0.28, at(0.12), 0.86), cloth(0.08, at(0.4), 1.6), put('m_m12_load', 0.24, at(0.62)), put('m_m12_close', 0.4, at(0.81), 0.84)),
      break2: () => (put('m_m12_open', 0.28, at(0.12), 0.86), put('m_m12_close', 0.4, at(0.81), 0.84)),
      arrow: () => (cloth(0.12, at(0.2), 1.5), put('m_ppq_drop', 0.16, at(0.76), 1.5)),
    };
    (parts[act] ?? see[act])?.();
    if (SECOND[act]) {
      [a0, a1] = [SECOND[act], 1];
      parts[secondAct(act, item.id, item.it?.mag > 0)]?.();
    }
  }
  show(id, wait, len, put, cloth) {
    const keep = (s) => s && this.drawn.push(s);
    const big = id === 'shotgun_foreman' || id === 'sniper_amr';
    const NOTE = [880, 1174.7, 1318.5, 1760];
    const make = {
      whirl: (t) => keep(this.noise(0.24, 0.16, big ? 900 : 1500, { type: 'bandpass', q: 1.1, rise: 0.08, when: Math.max(0, t - 0.06) })),
      catch: (t) => (put('m_ppq_drop', 0.28, t, big ? 0.6 : 0.85), cloth(0.3, t, 0.9)),
      hiss: (t) => keep(this.noise(0.7, 0.09, 6200, { type: 'bandpass', q: 0.9, rise: 0.16, when: t })),
      clank: (t) => (put('m_ak_in', 0.34, t, 0.55), put('m_ppq_drop', 0.24, t + 0.03, 1.5), put('m_ppq_drop', 0.16, t + 0.11, 1.8)),
      heat: (t) => keep(this.noise(0.9, 0.08, 700, { to: 240, rise: 0.1, when: t })),
      bell: (t, n) => [[1, 0.06], [2.76, 0.02], [5.4, 0.008]].forEach(([m, v]) => keep(this.tone(NOTE[n] * m, NOTE[n] * m * 0.998, 1.6, v, { when: t, wet: 0.3 }))),
      snap: (t) => (cloth(0.5, t, 0.8), put('m_ak_rel', 0.24, t + 0.01, 0.9)),
      beep: (t, n) => keep(this.tone(NOTE[n], NOTE[n], 0.09, 0.045, { type: 'square', when: t })),
      drip: (t) => (keep(this.tone(150, 420, 0.13, 0.12, { when: t, rise: 0.01 })), keep(this.tone(62, 44, 0.16, 0.2, { when: t }))),
      growl: (t) => keep(this.tone(52, 74, 0.9, 0.1, { type: 'sawtooth', rise: 0.3, when: t })),
      roar: (t) => (keep(this.tone(96, 48, 0.8, 0.2, { type: 'sawtooth', rise: 0.05, when: t })), keep(this.noise(0.9, 0.26, 1500, { to: 320, rise: 0.05, when: t }))),
    };
    for (const [u, what, n] of showBeats(id)) make[what](wait + len * u, n);
  }
  unraise() {
    for (const s of (this.drawn ?? []).splice(0)) if (s.when > this.ctx.currentTime) this.fade(s, 0.005);
  }
  animal(e, w) {
    const at = { x: e.x, y: e.y, z: 0.7 };
    const kind = w.byId.get(e.id)?.type;
    if (e.kind === 'bark') for (const when of this.buf.fx_bark_1 ? [0] : [0, rnd(0.15, 0.22)]) this.beast('dog', 'bark', at, 60, 1, when);
    else if (e.kind === 'groan') this.beast(ENEMIES[kind]?.beast ? kind : 'zombie', 'idle', at, 32);
    else if (e.kind === 'roar') {
      this.beast(BEASTS[kind] ? kind : 'bear', 'alert', at, e.r ?? 34, 1.2);
      this.noise(0.7, 0.5, 900, { at, far: e.r ?? 34, rise: 0.05 });
    } else if (e.kind === 'shriek') this.beast(BEASTS[kind] ? kind : 'mistman', 'alert', at, 90);
    else if (e.kind === 'breaker') {
      const big = (e.r ?? 0) >= 40;
      const o = { at: { ...at, z: 1.3 }, far: Math.max(20, e.r ?? 26) };
      this.tone(big ? 130 : 280, big ? 55 : 210, big ? 0.3 : 0.07, big ? 0.7 : 0.35, { ...o, type: 'square' });
      this.noise(big ? 0.35 : 0.08, big ? 0.9 : 0.45, 2400, o);
      if (big) this.tone(48, 62, 2.6, 0.25, { ...o, type: 'sawtooth', when: 0.2, rise: 0.1 });
    }
    else if (e.kind === 'generator') this.tone(58, 56, 1.9, 0.3, { at, far: 60, type: 'sawtooth' });
    else if (e.kind === 'search' && e.me) this.noise(0.15, 0.07, 1800, { rise: 0.02 });
  }
  through(e, w) {
    if (!e.echo) return;
    const at = { x: e.x, y: e.y, z: 1.4 + (e.dz ?? 0) };
    const o = { at, far: Math.max(20, e.r * 1.6) };
    if (e.kind === 'explosion') {
      this.tone(64, 28, 1, 0.9, o);
      this.noise(1.1, 0.8, 240, o);
    } else if (e.kind === 'gun') {
      if (e.r < 8) return;
      const [g, rate] = REC[w.byId.get(e.id)?.gun?.id] ?? REC.rifle_ar;
      this.file(`far_${g}_${this.take(`foe${g}`, 2)}`, { ...o, vol: vol(g) * 0.7, rate: rate * 0.94 });
    }
  }
  scrape(o, when = 0, k = 1) {
    this.noise(0.5, 0.5 * k, 1300, { ...o, type: 'bandpass', q: 1.8, to: 700, rise: 0.08, when });
    this.tone(190, 150, 0.45, 0.12 * k, { ...o, type: 'sawtooth', rise: 0.08, when });
    this.tone(120, 60, 0.18, 0.5 * k, { ...o, when: when + 0.5 });
    this.noise(0.09, 0.45 * k, 2600, { ...o, when: when + 0.5 });
  }
  pass(kind) {
    if (kind === 'manhole') {
      this.scrape({ wet: 0.2 }, 0, 0.5);
      for (let i = 0; i < 3; i++) this.tone(420 - i * 40, 380 - i * 40, 0.09, 0.07, { type: 'triangle', when: 0.35 + i * 0.17, wet: 0.3 });
      return;
    }
    if (kind !== 'door') for (let i = 0; i < 3; i++) this.file(`st_hard_${this.take('sthard', STEP.takes)}`, { vol: 0.24, wet: 0.2, when: i * 0.17, rate: rnd(0.93, 1.03) });
  }
  horn(w) {
    const boat = w.mapDef?.id === 'city';
    const deep = zoneOf(w, this.me.x, this.me.y) > 0;
    if (this.fx(boat ? 'shiphorn' : 'horn', { vol: deep ? 0.5 : 1, wet: 0.35, lp: deep ? 700 : undefined })) return;
    for (const f of boat ? [147, 185] : [620, 780]) this.tone(f, f * 0.97, boat ? 2.6 : 1.6, (boat ? 0.2 : 0.12) * (deep ? 0.5 : 1), { rise: 0.08, type: boat ? 'sawtooth' : 'triangle', wet: 0.6, lp: deep ? 260 : boat ? 700 : undefined });
  }
  motors(w, now) {
    if (now < (this.motorAt ?? 0)) return;
    this.motorAt = now + 0.1;
    const seen = w.mapDef?.id === 'city' && !w.safehouse ? visitors(w, w.time) : [];
    const zone = zoneOf(w, this.me.x, this.me.y);
    const me = streetPos(w, this.me.x, this.me.y);
    for (const [name, rate, freq] of [['heli', 11, 420], ['boat', 7, 170]]) {
      const v = seen.find((q) => Boolean(q.heli) === (name === 'heli'));
      if (!v && !this.motor?.[name]) continue;
      const m = ((this.motor ??= {})[name] ??= this.engine(rate, freq, name));
      const from = v && v.zone !== zone ? streetPos(w, v.x, v.y) : v;
      const d = !v ? 999 : v.zone === zone ? Math.hypot(v.x - me.x, v.y - me.y, v.z ?? 0) : Math.hypot(from.x - me.x, from.y - me.y) + 25;
      const loud = (m.rec ? MOTOR.rec : MOTOR)[name] * Math.max(0, 1 - d / MOTOR.far) ** 1.6 * (v && v.zone !== zone && zone ? 0.35 : 1);
      m.g.gain.setTargetAtTime(this.paused ? 0 : loud, now, 0.15);
      m.f.frequency.setTargetAtTime(v && v.zone === zone ? (m.rec ? 9000 - d * 60 : freq * 3) : freq, now, 0.2);
      if (v) for (const [k, q] of [['positionX', from.x], ['positionY', v.zone === zone ? (v.z ?? 1) : 12], ['positionZ', from.y]]) m.pan[k].setTargetAtTime(q, now, 0.05);
    }
  }
  engine(rate, freq, name) {
    const { ctx } = this;
    const rec = this.buf[`fx_${name}_1`];
    const src = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const chop = ctx.createGain();
    const lfo = ctx.createOscillator();
    const deep = ctx.createGain();
    const g = ctx.createGain();
    const pan = ctx.createPanner();
    src.loop = true;
    f.type = 'lowpass';
    f.frequency.value = freq;
    if (rec) {
      Object.assign(src, { buffer: rec.b, loopStart: MOTOR.loop[0], loopEnd: MOTOR.loop[0] + MOTOR.loop[1] });
      Object.assign(pan, { panningModel: 'HRTF', rolloffFactor: 0 });
      g.gain.value = 0;
      src.connect(f).connect(g).connect(pan).connect(this.world);
      src.start(0, MOTOR.loop[0]);
      return { g, f, pan, rec: true };
    }
    src.buffer = this.white;
    chop.gain.value = 0.55;
    lfo.type = 'sawtooth';
    lfo.frequency.value = rate;
    deep.gain.value = 0.45;
    g.gain.value = 0;
    pan.panningModel = 'HRTF';
    pan.rolloffFactor = 0;
    lfo.connect(deep).connect(chop.gain);
    src.connect(f).connect(chop).connect(g).connect(pan).connect(this.world);
    src.start();
    lfo.start();
    return { g, f, pan };
  }
  boom(at) {
    const o = { at, far: 160 };
    if (Math.hypot(at.x - this.me.x, at.y - this.me.y) >= BOOM_FAR && this.fx('boomfar', o)) return;
    if (!this.fx('boom', o)) {
      this.noise(0.05, 1, 2500, { ...o, type: 'highpass', rise: 0.0008 });
      this.noise(1, 1, 2500, { ...o, to: 200 });
      this.noise(1.8, 0.7, 260, { ...o, rise: 0.04 });
      this.tone(70, 24, 1.1, 1, o);
      this.tone(110, 40, 0.4, 0.3, { ...o, type: 'sawtooth' });
    }
    for (let i = 0; i < 6; i++) this.noise(0.03, 0.3, rnd(1500, 4000), { at, far: 40, type: 'bandpass', q: 2, when: rnd(0.25, 0.9) });
    const d = Math.hypot(at.x - this.me.x, at.y - this.me.y);
    if (d < 14) this.duck(0.15 + d / 20, 0.5, 0.5);
  }
}
