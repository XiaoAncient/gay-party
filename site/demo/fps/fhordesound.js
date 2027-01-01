
import { OT_PITCH as OTP } from './fdata.js';
const rnd = (a, b) => a + Math.random() * (b - a);
export function hordeSound(A, e) {
  const at = { x: e.x, y: e.y, z: 1.2 };
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const o = (far, more = {}) => ({ at, far, ...more });
  switch (e.type) {
    case 'zspit':
      A.beast('spitter', 'alert', at, 24);
      A.noise(0.4, 0.5, 1300, o(18, { type: 'bandpass', q: 1.2, rise: 0.12 }));
      return true;
    case 'zap':
      A.noise(0.08, 0.6, 2000, o(40, { type: 'bandpass' }));
      A.tone(900, 200, 0.12, 0.5, o(40));
      return true;
    case 'zblast':
    case 'zchain': return true;
    case 'zacid':
      A.noise(0.25, 0.7, 800, o(16));
      A.noise(2.5, 0.3, 4000, o(16, { type: 'highpass', rise: 0.05 }));
      many(5, (i) => A.tone(rnd(140, 320), rnd(60, 120), 0.06, 0.3, o(14, { when: i * 0.05 })));
      return true;
    case 'zleap':
      A.beast('jumper', 'alert', at, 24);
      A.noise(0.25, 0.4, 900, o(20, { type: 'bandpass', rise: 0.05 }));
      return true;
    case 'zgrab':
      A.noise(0.2, 0.8, 600, o(30));
      A.beast('grabber', 'alert', at, 30);
      if (e.me) [740, 554, 740].forEach((f, i) => A.tone(f, f, 0.14, 0.16, { type: 'square', when: i * 0.16 }));
      return true;
    case 'zhookW':
      A.beast('grabber', 'alert', at, 26);
      many(5, (i) => A.tone(2400 + i * 300, 1700, 0.05, 0.3, o(22, { type: 'triangle', when: i * 0.12 })));
      return true;
    case 'zhookFly':
      A.noise(0.35, 0.6, 1800, o(22, { type: 'bandpass', q: 0.8, rise: 0.04 }));
      many(8, (i) => A.tone(rnd(2000, 3400), 1800, 0.03, 0.2, o(22, { type: 'triangle', when: i * 0.04 })));
      return true;
    case 'zhook':
      A.noise(0.08, 0.9, 3000, o(30, { type: 'bandpass', q: 1 }));
      A.tone(220, 160, 0.2, 0.5, o(30));
      many(6, (i) => A.tone(2200, 1500, 0.04, 0.24, o(30, { type: 'triangle', when: 0.08 + i * 0.09 })));
      return true;
    case 'zscream':
      A.beast('screamer', 'alert', at, 60, 1.8);
      return true;
    case 'zjump':
      A.noise(0.3, 0.8, 300, o(30));
      many(5, () => A.noise(0.05, 0.4, rnd(900, 2400), o(30, { type: 'bandpass', when: rnd(0, 0.3) })));
      A.beast('jumper', 'alert', at, 30);
      return true;
    case 'zretreat':
      A.noise(1, 0.3, 500, o(26, { rise: 0.1 }));
      return true;
    case 'zvest':
      A.noise(0.12, 0.8, 3200, o(20, { type: 'bandpass', q: 4 }));
      many(4, () => A.tone(rnd(1200, 2200), 900, 0.05, 0.3, o(20, { type: 'triangle', when: rnd(0, 0.2) })));
      return true;
    case 'zturretHit':
      A.noise(0.06, 0.6, 3200, o(14, { type: 'bandpass', q: 4 }));
      A.tone(1400, 1000, 0.06, 0.25, o(14, { type: 'triangle' }));
      return true;
    case 'ztrap':
      if (!e.on) return A.tone(160, 60, 0.5, 0.25, o(35, { type: 'square', lp: 900 })), true;
      A.tone(60, 120, 0.9, 0.4, o(35, { type: 'sawtooth', lp: 1400, rise: 0.05 }));
      many(6, () => A.noise(0.05, 0.6, 3500, o(35, { type: 'highpass', when: rnd(0, 0.7) })));
      A.noise(0.9, 0.4, 1200, o(35, { rise: 0.1 }));
      return true;
    case 'zpower':
      A.tone(40, 120, 2, 0.5, { type: 'sawtooth', lp: 700, rise: 0.4, wet: 0.3 });
      A.noise(1.8, 0.35, 500, { rise: 0.3, wet: 0.3 });
      [0.5, 0.9, 1.2].forEach((when) => A.noise(0.04, 0.3, 3000, { type: 'highpass', when }));
      return true;
    case 'zpowerOff':
      A.tone(120, 30, 1.6, 0.5, { type: 'sawtooth', lp: 700, wet: 0.3 });
      A.noise(0.12, 0.7, 2400, { type: 'bandpass', when: 1.3, wet: 0.4 });
      return true;
    case 'zperk':
      if (!e.me) return true;
      for (const when of [0.1, 0.35]) A.tone(300, 180, 0.14, 0.4, { when });
      A.tone(520, 880, 0.35, 0.22, { type: 'triangle', when: 0.7 });
      return true;
    case 'zboss':
      A.tone(55, 52, 1.6, 0.5, { type: 'sawtooth', lp: 700, wet: 0.45 });
      A.tone(82, 78, 1.6, 0.35, { type: 'sawtooth', lp: 900, wet: 0.45, when: 0.05 });
      A.noise(1.4, 0.4, 300, { rise: 0.3, wet: 0.45 });
      if (!OTP[e.kind]) A.beast(e.kind, 'alert', at, 80, 1.6, 0.9);
      return true;
    case 'zbossDown':
      [523, 659, 784, 1047].forEach((f, i) => A.tone(f, f, 0.6, 0.25, { type: 'triangle', when: i * 0.12, wet: 0.3 }));
      return true;
    case 'zsummon':
      if (A.kindOf(e.id) === 'aiwang') return true;
      A.beast(A.kindOf(e.id) ?? 'summoner', 'idle', at, 40);
      A.noise(0.8, 0.5, 400, o(40, { rise: 0.2, when: 0.2, wet: 0.5 }));
      A.tone(220, 110, 1, 0.35, o(40, { lp: 1500, when: 0.1 }));
      return true;
    case 'zslamW':
      if (e.kind === 'mistmother') A.noise(1, 0.5, 900, o(40, { type: 'bandpass', q: 0.8, rise: 0.8 }));
      else A.beast(e.kind, 'alert', at, 40, 1.3);
      return true;
    case 'zslam':
      if (e.kind === 'mistmother') {
        A.beast('mistman', 'alert', at, 60, 1.8);
        A.noise(1.2, 0.6, 2500, o(60, { type: 'highpass', rise: 0.02, wet: 0.5 }));
      } else {
        A.noise(0.8, 1, 500, o(60, { wet: 0.4 }));
        A.tone(60, 25, 0.8, 1, o(60, { lp: 300 }));
      }
      return true;
    case 'zvanish':
      A.noise(0.6, 0.5, e.on ? 1800 : 900, o(25, { type: 'bandpass', q: 0.7, rise: e.on ? 0.05 : 0.4 }));
      return true;
    case 'zsplit':
      A.noise(0.4, 0.9, 500, o(40, { type: 'bandpass', q: 0.8 }));
      A.beast('stitch', 'death', at, 40);
      return true;
    case 'zround':
      if (!e.ot) return false;
      for (const s of [0, 0.5]) many(8, (i) => A.tone(i % 2 ? 1320 : 1480, i % 2 ? 1320 : 1480, 0.045, 0.14, { type: 'square', lp: 5000, when: s + i * 0.045 }));
      return true;
    case 'zotCast':
      if (e.k === 'train') {
        for (const when of [0, 0.45]) for (const f of [330, 415]) A.tone(f, f, 0.35, 0.18, { type: 'sawtooth', lp: 2200, when, wet: 0.3 });
        A.noise(1.2, 0.6, 500, { rise: 0.5, when: 1.2, wet: 0.3 });
      } else if (e.k === 'crash') {
        A.tone(1400, 120, 1.2, 0.25, { lp: 4000, wet: 0.3 });
        A.tone(700, 60, 1.2, 0.18, { type: 'triangle', lp: 3000, when: 0.05, wet: 0.3 });
      } else if (e.k === 'pie') A.noise(0.35, 0.5, 1400, o(40, { type: 'bandpass', q: 1.2, rise: 0.05 }));
      else if (e.k === 'harmony') for (const f of [220, 233, 311, 330]) A.tone(f, f * 0.98, 1, 0.1, { type: 'sawtooth', lp: 2000, wet: 0.3 });
      else if (e.k === 'meeting') [[988, 0], [784, 0.25]].forEach(([f, when]) => A.tone(f, f, 0.5, 0.3, { when, wet: 0.3 }));
      else if (e.k === 'turn') [1568, 2093, 2637].forEach((f, i) => A.tone(f, f, 0.3, 0.2, { type: 'triangle', when: i * 0.08, wet: 0.3 }));
      return true;
    case 'zotHit':
      if (e.k === 'train') A.noise(0.4, 1, 900, o(30));
      else if (e.k === 'pie') A.noise(0.18, 0.6, 700, o(30));
      else A.tone(260, 90, 0.18, 0.25, o(30, { type: 'square', lp: 1500 }));
      return true;
    case 'zotPie':
      if (e.me) [[660, 640, 0.15, 0], [440, 420, 0.3, 0.16]].forEach(([a, b, t, when]) => A.tone(a, b, t, 0.25, { type: 'triangle', when }));
      return true;
    case 'zotLamp':
      A.noise(0.03, 0.5, 2500, { type: 'highpass' });
      if (e.on) A.tone(120, 120, 0.5, 0.06, { type: 'sawtooth', lp: 600, when: 0.03 });
      return true;
    case 'zotRehire':
    case 'zotFine':
      A.tone(880, 1320, 0.2, 0.2, o(30, { type: 'triangle' }));
      return true;
    case 'zotEnd':
      if (e.how === 'pay') {
        const to = A.out(undefined, 1, 0.5);
        let t = 0;
        for (const [f, d] of [[392, 0.35], [370, 0.35], [349, 0.35], [330, 1.1]]) {
          A.cry({ f0: [f / 2, f / 2], f1: d > 1 ? 0.92 : 0.98, dur: [d, d], v: 'o', v2: 'u', rat: 0, ratD: 0, vib: d > 1 ? 6 : 0.1, br: 0.1, lp: 1800, vol: 0.5, fm: 1 }, to.node, A.ctx.currentTime + t);
          t += d + 0.05;
        }
      } else [[659, 655, 1.2, 0], [523, 520, 1.6, 0.5]].forEach(([a, b, d, when]) => A.tone(a, b, d, 0.25, { when, wet: 0.5 }));
      return true;
    case 'zpap':
      A.tone(60, e.level > 1 ? 260 : 180, 1.8, 0.35, { type: 'sawtooth', lp: 1000, rise: 0.2 });
      many(7, (i) => A.noise(0.05, 0.4, rnd(1500, 3500), { type: 'bandpass', q: 2, when: 0.2 + i * 0.22 }));
      (e.level > 1 ? [1047, 1319, 1568, 2093] : [1047, 1319, 1568]).forEach((f, i) => A.tone(f, f, 0.5, 0.2, { type: 'triangle', when: 1.8 + i * 0.09, wet: 0.3 }));
      return true;
    case 'zturret':
      many(3, (i) => A.noise(0.05, 0.7, 2200 + i * 500, o(18, { type: 'bandpass', q: 2, when: i * 0.12 })));
      A.tone(300, 180, 0.12, 0.25, o(18, { type: 'square', lp: 1200 }));
      A.tone(880, 1320, 0.2, 0.2, o(18, { when: 0.4 }));
      return true;
    case 'zturretEnd':
      A.noise(0.06, 0.5, 2000, o(18, { type: 'bandpass', q: 2 }));
      A.tone(990, 440, 0.25, 0.22, o(18));
      return true;
    case 'zturretBreak':
      A.noise(0.3, 0.9, 1800, o(30));
      A.tone(660, 220, 0.25, 0.25, o(30, { type: 'square', lp: 2000 }));
      A.tone(440, 110, 0.4, 0.25, o(30, { type: 'square', lp: 1600, when: 0.22 }));
      return true;
    case 'zturretFix':
    case 'zturretUp':
      many(4, (i) => A.tone(2600, 2000, 0.04, 0.35, o(18, { type: 'triangle', when: i * 0.13 })));
      A.tone(660, 990, 0.25, 0.25, o(18, { when: 0.55 }));
      return true;
    case 'zflame':
      A.noise(0.4, 0.55, 700, o(20, { rise: 0.05 }));
      A.noise(0.35, 0.25, 1800, o(20, { type: 'bandpass', rise: 0.05 }));
      return true;
    case 'zfuelOut':
      for (const when of [0, 0.2]) A.tone(400, 380, 0.12, 0.25, o(20, { type: 'square', lp: 1400, when }));
      A.noise(0.5, 0.25, 3000, o(20, { type: 'highpass', when: 0.1 }));
      return true;
    default: return false;
  }
}
export function zShot(A, gun, o) {
  if (gun === 'zw_raygun') {
    A.tone(1500, 280, 0.14, 0.2, { ...o, type: 'square', lp: 4200 });
    A.tone(700, 180, 0.18, 0.5, o);
    A.noise(0.05, 0.4, 3000, { ...o, type: 'bandpass' });
  } else if (gun === 'zw_thunder') {
    A.noise(0.9, 1, 1200, { ...o, wet: 0.5 });
    A.noise(0.5, 0.7, 400, { ...o, type: 'bandpass' });
    A.tone(70, 22, 0.9, 1, o);
  } else if (gun === 'zw_tesla') {
    for (let i = 0; i < 7; i++) A.noise(0.03, 0.6, 3000, { ...o, type: 'highpass', when: i * 0.035 + Math.random() * 0.02 });
    A.tone(110, 90, 0.35, 0.3, { ...o, type: 'square', lp: 1600 });
    A.tone(2400, 900, 0.2, 0.2, { ...o, type: 'sawtooth', lp: 4000 });
  } else if (gun === 'zw_nail') {
    A.noise(0.06, 0.6, 2600, { ...o, type: 'bandpass' });
    A.tone(240, 90, 0.05, 0.4, { ...o, type: 'square', lp: 1800 });
    A.noise(0.12, 0.2, 5000, { ...o, type: 'highpass' });
  } else return false;
  return true;
}
const SONG = [784, 988, 1175, 988, 784, 659, 784, 988];
export function decoySong(A, at) {
  for (let i = 0; i < 15; i++) A.tone(SONG[i % 8], SONG[i % 8], 0.28, 0.3, { at, far: 40, type: 'triangle', when: 0.1 + i * 0.32 });
}
