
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
