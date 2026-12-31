
import { B, isStructure } from '../../src/sim/tiles.js';
import { hash2 } from '../../src/sim/rng.js';
import { DOORS, DOOR_H } from './fdata.js';
import { Geo, ring } from './fshape.js';
import { mainDoor } from './fcity.js';
const DOORISH = new Set([B.DOOR, B.DOOR_OPEN, B.LOCKED]);
export const isDoor = (b) => DOORISH.has(b);
export function alongX(map, x, y) {
  return isStructure(map.getBlock(x - 1, y)) || isStructure(map.getBlock(x + 1, y)) ? !(isStructure(map.getBlock(x, y - 1)) && isStructure(map.getBlock(x, y + 1))) : false;
}
const KIND = {
  0: 'plank', 2: 'plank', 3: 'panel', 4: 'panel2', 5: 'steel', 6: 'plank', 7: 'rust', 8: 'steel', 9: 'steel',
  10: 'panel2', 11: 'flush', 12: 'panel', 13: 'steel', 14: 'flush', 15: 'panel2', 16: 'panel',
  20: 'flush', 21: 'flush', 22: 'flush', 23: 'flush2', 24: 'flush2', 25: 'flush', 26: 'steel', 27: 'rust',
};
export const KINDS = ['plank', 'panel', 'panel2', 'flush', 'flush2', 'steel', 'rust', 'glass', 'lock', 'green'];
export const DOOR_PROPS = KINDS.flatMap((k) => ['0', '1', '2', '3'].map((n) => `door_${k}_${n}`));
export function doorPlan(w, x, y) {
  const { map } = w;
  const ew = alongX(map, x, y);
  const [ax, ay] = ew ? [1, 0] : [0, 1];
  const same = (i) => isDoor(map.getBlock(x + ax * i, y + ay * i)) && alongX(map, x + ax * i, y + ay * i) === ew;
  let n = 0;
  while (same(-n - 1)) n++;
  const wide = n % 2 === 1 || same(1);
  const far = wide ? n % 2 === 1 : hash2(x, y, 81) < 0.5;
  const [X, Y] = [x - ax * (n % 2), y - ay * (n % 2)];
  const roofed = (k) => (map.inBounds(X + ay * k, Y + ax * k) && w.roof[(Y + ax * k) * map.w + X + ay * k] ? 1 : 0);
  const i = y * map.w + x;
  const kind = map.sites?.city && mainDoor(map, x, y) ? 'glass' : w.locks?.has(i) ? (map.getBlock(x, y) === B.LOCKED ? 'lock' : 'green') : KIND[w.roof[i] ? w.style?.[i] ?? 0 : map.sites?.mine ? 9 : 0] ?? 'plank';
  return { ew, wide, far, out: roofed(-1) && !roofed(1) ? 1 : -1, kind, street: roofed(-1) !== roofed(1) };
}
export function doorPose(w, x, y, plan = doorPlan(w, x, y)) {
  const { ew, wide, far, out, kind } = plan;
  const a = far ? 1 - DOORS.pin : DOORS.pin;
  const b = out < 0 ? DOORS.deep : 1 - DOORS.deep;
  const d = far ? -1 : 1;
  const [dir, into] = ew ? [[d, 0], [0, -out]] : [[0, d], [-out, 0]];
  const shut = Math.atan2(dir[1], dir[0]);
  const side = dir[0] * into[1] - dir[1] * into[0];
  return { name: `door_${kind}_${wide ? (side > 0 ? '2' : '3') : side > 0 ? '0' : '1'}`, x: x + (ew ? a : b), y: y + (ew ? b : a), shut, turn: side * DOORS.open };
}
const FRAME = {
  plank: ['plank', [0.62, 0.52, 0.44], 0.13], panel: ['fence', [1.05, 1, 0.92], 0.1], panel2: ['fence', [0.72, 0.6, 0.5], 0.1], flush: ['gunmetal', [0.95, 0.98, 1], 0.07], flush2: ['gunmetal', [0.95, 0.9, 0.8], 0.07],
  steel: ['gunmetal', [0.62, 0.66, 0.64], 0.09], rust: ['rust', [0.8, 0.74, 0.68], 0.08], glass: ['gunmetal', [0.8, 0.82, 0.8], 0.08], lock: ['gunmetal', [0.5, 0.54, 0.48], 0.1], green: ['gunmetal', [0.5, 0.54, 0.48], 0.1],
};
export function doorFrame(g, w, x, y, bar, lit) {
  const { ew, wide, far, out, kind } = doorPlan(w, x, y);
  const [mat, col, trim] = FRAME[kind];
  const J = DOORS.jamb;
  const top = DOOR_H - J;
  const put = (a0, z0, b0, a1, z1, b1, e = 0.008) => (out < 0 ? bar(a0, z0, b0, a1, z1, b1, e) : bar(a0, z0, 1 - b1, a1, z1, 1 - b0, e));
  const at = (k) => w.map.getBlock(ew ? x + k : x, ew ? y : y + k);
  const post = [!wide || !far, !wide || far];
  const [L, R] = [post[0] ? J : 0, post[1] ? 1 - J : 1];
  g.set(mat, col, lit * 0.8);
  if (post[0]) put(0, 0, 0, J, top, 1);
  if (post[1]) put(1 - J, 0, 0, 1, top, 1);
  put(0, top, 0, 1, DOOR_H, 1);
  const S = DOORS.stop;
  const [b0, b1] = [DOORS.deep - DOORS.thick / 2 - 0.04, DOORS.deep - DOORS.thick / 2 - 0.004];
  if (post[0]) put(J, 0, b0, J + S, top, b1, 0.004);
  if (post[1]) put(1 - J - S, 0, b0, 1 - J, top, b1, 0.004);
  put(L, top - S, b0, R, top, b1, 0.004);
  g.set(mat, col, lit);
  for (const f of [[-0.03, 0.012], [0.988, 1.03]]) {
    for (const k of [0, 1]) if (post[k]) {
      const over = isStructure(at(k ? 1 : -1)) && !isDoor(at(k ? 1 : -1)) ? trim : 0;
      if (k) put(1 - J + 0.01, 0, f[0], 1 + over, DOOR_H + 0.02, f[1], 0.008);
      else put(-over, 0, f[0], J - 0.01, DOOR_H + 0.02, f[1], 0.008);
    }
    const [a0, a1] = [post[0] ? -trim - 0.03 : 0, post[1] ? 1 + trim + 0.03 : 1];
    if (kind === 'plank') put(a0, DOOR_H - 0.02, f[0] - 0.02, a1, DOOR_H + 0.17, f[1] + 0.02, 0.015);
    else {
      put(a0 + 0.03, DOOR_H - J + 0.01, f[0], a1 - 0.03, DOOR_H + trim, f[1], 0.008);
      if (/panel/.test(kind)) put(a0, DOOR_H + trim, f[0] - 0.025, a1, DOOR_H + trim + 0.045, f[1] + 0.025, 0.008);
    }
  }
  if (/plank|panel/.test(kind)) g.set('plank', [0.6, 0.54, 0.48], lit * 0.9);
  else g.set('gunmetal', [0.75, 0.74, 0.7], lit * 0.9);
  put(L, 0, 0.02, R, 0.018, 0.3, 0.005);
}
const H0 = 0.02;
const H1 = DOOR_H - DOORS.jamb - 0.004;
const T = DOORS.thick / 2;
const LEAF = {
  plank(g, W, both, fine) {
    g.set('plank', [0.42, 0.36, 0.31], 0.9).box(-0.02, H0, -T + 0.012, W, H1, T - 0.012);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const [a, b] = [-0.02 + ((W + 0.02) * i) / n, -0.02 + ((W + 0.02) * (i + 1)) / n];
      const q = 0.84 + ((i * 7) % 5) * 0.07;
      g.set('plank', [q, q * 0.88, q * 0.76], 0.95).box(a + 0.003, H0, -T, b - 0.003, H1 - ((i * 3) % 4) * 0.003, T, 0.006);
    }
    g.set('plank', [0.7, 0.6, 0.5], 0.95);
    for (const h of [0.2, 0.96, 1.72]) g.box(0.03, h, T, W - 0.03, h + 0.14, T + 0.024, 0.006);
    for (const h of [0.34, 1.1]) {
      const [x0, x1, y0, y1, d] = [0.06, W - 0.06, h, h + 0.62, 0.13];
      const P = (z) => [[x0, y0, z], [x0 + d, y0, z], [x1, y1, z], [x1 - d, y1, z]];
      const [f, k] = [P(T + 0.02), P(T)];
      g.quad(...f);
      g.quad(k[0], f[0], f[3], k[3]);
      g.quad(k[1], f[1], f[2], k[2]);
    }
    g.set('gunmetal', [0.36, 0.35, 0.34]);
    for (const h of [0.27, 1.79]) {
      g.box(-0.02, h - 0.03, -T - 0.009, W * 0.72, h + 0.03, -T, 0.004);
      if (fine) for (const x of [0.06, 0.22, 0.38, 0.54]) stud(g, x, h, -T - 0.009, -1, 0.012);
    }
    both((s) => {
      g.set('gunmetal', [0.4, 0.39, 0.37]);
      side(g, s, W - 0.1, 0.86, T, W - 0.045, 1.16, T + 0.01, 0.003);
      grip(g, s, W - 0.072, 0.92, 1.1);
    });
  },
  panel: (...a) => panelled(...a, [0.52, 0.62, 0.55], [1.5, 1.25, 0.7]),
  panel2: (...a) => panelled(...a, [0.82, 0.55, 0.4], [1.5, 1.25, 0.7]),
  flush: (...a) => flush(...a, [0.5, 0.74, 0.92]),
  flush2: (...a) => flush(...a, [1.1, 0.8, 0.5]),
  steel: (...a) => steel(...a, 'gunmetal', [0.66, 0.74, 0.72]),
  rust: (...a) => steel(...a, 'rust', [0.95, 0.85, 0.78]),
  glass(g, W, both, fine) {
    g.set('gunmetal', [0.1, 0.12, 0.14], 0.95).box(0.03, H0 + 0.05, -T * 0.4, W - 0.03, H1 - 0.03, T * 0.4);
    g.set('gunmetal', [0.72, 0.74, 0.72], 0.95);
    g.box(-0.02, H0, -T, 0.055, H1, T, 0.004).box(W - 0.055, H0, -T, W, H1, T, 0.004);
    for (const [a, b] of [[H0, 0.24], [0.98, 1.05], [H1 - 0.09, H1]]) g.box(0.055, a, -T, W - 0.055, b, T, 0.004);
    hinges(g, [1, 1, 1]);
    both((s) => {
      g.set('gunmetal', [0.95, 0.95, 0.92]);
      side(g, s, 0.05, 0.05, T, W - 0.05, 0.21, T + 0.004, 0.002);
      if (fine) {
        g.set('gunmetal', [0.2, 0.24, 0.27]);
        for (const [h, w] of [[1.2, 0.08], [1.38, 0.03]]) g.quad(...[[0.07, h], [0.07, h + w * 2], [W - 0.07, h + 0.45 + w * 2], [W - 0.07, h + 0.45]].map(([x, y]) => [x, y, s * T * 0.45]));
      }
      g.set('gunmetal', [1.3, 1.2, 0.9]);
      grip(g, s, W - 0.12, 0.72, 1.42);
    });
  },
  green: (...a) => steel(...a, 'green', [0.95, 1, 0.82]),
  lock(g, W, both, fine) {
    LEAF.green(g, W, both, fine);
    g.set('gunmetal', [0.62, 0.62, 0.6]).box(W * 0.42, 1.27, -T - 0.05, W - 0.01, 1.35, -T - 0.018, 0.006);
    g.box(W * 0.5, 1.23, -T - 0.02, W * 0.58, 1.39, -T, 0.004).box(W - 0.09, 1.23, -T - 0.02, W - 0.02, 1.39, -T, 0.004);
    g.set('gunmetal', [1.5, 1.2, 0.6]).box(W * 0.7, 1.08, -T - 0.085, W * 0.7 + 0.1, 1.2, -T - 0.035, 0.01);
    g.set('gunmetal', [1.1, 1.1, 1.1]);
    for (const d of [0.012, 0.074]) g.box(W * 0.7 + d, 1.19, -T - 0.068, W * 0.7 + d + 0.014, 1.38, -T - 0.052, 0.004);
    g.box(W * 0.7 + 0.012, 1.366, -T - 0.068, W * 0.7 + 0.088, 1.38, -T - 0.052, 0.004);
    g.set('plaster', [1.5, 1.1, 0.25]).box(W * 0.24, 1.5, -T - 0.018, W * 0.76, 1.72, -T, 0.003);
    g.set('plaster', [0.12, 0.12, 0.12]);
    for (const h of [1.555, 1.6, 1.645]) g.box(W * 0.3, h, -T - 0.021, W * (h > 1.63 ? 0.7 : 0.62), h + 0.018, -T - 0.017);
  },
};
const side = (g, s, x0, y0, z0, x1, y1, z1, e = 0) => (s < 0 ? g.box(x0, y0, -z1, x1, y1, -z0, e) : g.box(x0, y0, z0, x1, y1, z1, e));
const tube = (g, s, x, y, list, n = 10) => g.loft(list.map(([z, r]) => ring(x, y, s * z, r, r, 2, n)));
const stud = (g, x, y, z, s, r) => g.loft([ring(x, y, z, r, r, 2, 6), ring(x, y, z + s * 0.007, r * 0.6, r * 0.6, 2, 6)]);
const grip = (g, s, x, y0, y1) => {
  for (const y of [y0, y1 - 0.02]) side(g, s, x - 0.009, y, T, x + 0.009, y + 0.02, T + 0.05, 0.003);
  side(g, s, x - 0.011, y0, T + 0.04, x + 0.011, y1, T + 0.06, 0.006);
};
const lever = (g, s, W) => {
  side(g, s, W - 0.105, 0.92, T, W - 0.06, 1.1, T + 0.008, 0.003);
  tube(g, s, W - 0.082, 1.05, [[T, 0.014], [T + 0.055, 0.011]], 8);
  side(g, s, W - 0.215, 1.04, T + 0.042, W - 0.07, 1.06, T + 0.058, 0.006);
  tube(g, s, W - 0.082, 0.96, [[T + 0.006, 0.011], [T + 0.014, 0.009]], 8);
};
const hinges = (g, col) => {
  g.set('gunmetal', col);
  for (const h of [0.22, 1.0, 1.78]) g.loft([h - 0.055, h - 0.05, h + 0.05, h + 0.055].map((y, i) => ring(-0.006, 0, 0, i % 3 ? 0.013 : 0.008, i % 3 ? 0.013 : 0.008, 2, 8).map(([a, b]) => [a, y, b + T])));
};
function panelled(g, W, both, fine, col, brass) {
  const dark = col.map((v) => v * 0.8);
  g.set('door', dark, 0.85).box(0.05, H0 + 0.05, -T * 0.42, W - 0.05, H1 - 0.05, T * 0.42);
  g.set('door', col, 0.95);
  const S = 0.105;
  g.box(-0.02, H0, -T, S, H1, T, 0.004).box(W - S, H0, -T, W, H1, T, 0.004);
  const rows = [[0.2, 0.78], [0.92, 1.42], [1.53, H1 - 0.12]];
  for (const [a, b] of [[H0, 0.2], [0.78, 0.92], [1.42, 1.53], [H1 - 0.12, H1]]) g.box(S, a, -T, W - S, b, T, 0.004);
  const mid = W / 2;
  g.box(mid - 0.045, 0.2, -T, mid + 0.045, H1 - 0.12, T, 0.004);
  if (fine) for (const [a, b] of rows) for (const [x0, x1] of [[S, mid - 0.045], [mid + 0.045, W - S]]) {
    g.box(x0 + 0.025, a + 0.025, -T * 0.8, x1 - 0.025, b - 0.025, T * 0.8, 0.012);
  }
  hinges(g, brass);
  both((s) => {
    g.set('gunmetal', brass);
    side(g, s, W - 0.085, 0.78, T, W - 0.025, 0.96, T + 0.006, 0.002);
    tube(g, s, W - 0.055, 0.9, [[T, 0.012], [T + 0.028, 0.012], [T + 0.036, 0.026], [T + 0.055, 0.03], [T + 0.066, 0.02]], 12);
    side(g, s, W - 0.06, 0.805, T + 0.004, W - 0.05, 0.835, T + 0.009);
  });
}
function flush(g, W, both, fine, col) {
  g.set('gunmetal', col, 0.95).box(-0.02, H0, -T, W, H1, T, 0.004);
  hinges(g, [1.1, 1.1, 1.1]);
  both((s) => {
    g.set('gunmetal', [0.95, 0.95, 0.95]);
    const [a, b] = [W - 0.27, W - 0.15];
    side(g, s, a, 1.22, T, b, 1.82, T + 0.008, 0.003);
    g.set('polymer', [0.34, 0.42, 0.44]);
    side(g, s, a + 0.022, 1.242, T + 0.006, b - 0.022, 1.798, T + 0.0095);
    g.set('gunmetal', [1.05, 1.06, 1.08]);
    side(g, s, 0.03, 0.05, T, W - 0.03, 0.3, T + 0.004, 0.002);
    lever(g, s, W);
    if (fine) for (const x of [0.055, W / 2, W - 0.055]) for (const y of [0.075, 0.275]) stud(g, x, y, s * (T + 0.004), s, 0.007);
  });
  g.set('gunmetal', [0.8, 0.82, 0.84]).box(0.08, H1 - 0.12, T, 0.34, H1 - 0.05, T + 0.05, 0.006);
}
function steel(g, W, both, fine, mat, col) {
  const low = col.map((v) => v * 0.82);
  g.set(mat, low, 0.9).box(-0.02, H0, -T + 0.008, W, H1, T - 0.008);
  g.set(mat, col, 0.95);
  const S = 0.075;
  g.box(-0.02, H0, -T, S, H1, T, 0.004).box(W - S, H0, -T, W, H1, T, 0.004);
  for (const [a, b] of [[H0, 0.12], [0.94, 1.1], [H1 - 0.1, H1]]) g.box(S, a, -T, W - S, b, T, 0.004);
  if (fine) for (const [a, b] of [[0.12, 0.94], [1.1, H1 - 0.1]]) {
    const n = 4;
    const w = (W - S * 2) / n;
    for (let i = 0; i < n; i++) g.box(S + w * (i + 0.28), a + 0.05, -T + 0.001, S + w * (i + 0.72), b - 0.05, T - 0.001, 0.006);
  }
  hinges(g, [0.6, 0.6, 0.58]);
  both((s) => {
    if (fine) {
      g.set('gunmetal', [0.75, 0.75, 0.72]);
      for (const x of [0.02, W - 0.035]) for (const y of [0.1, 0.42, 0.74, 1.36, 1.68, 1.94]) stud(g, x, y, s * T, s, 0.009);
    }
    g.set('gunmetal', [0.72, 0.7, 0.62]);
    if (s < 0) {
      side(g, s, W - 0.075, 0.84, T, W - 0.02, 1.18, T + 0.008, 0.003);
      grip(g, s, W - 0.05, 0.9, 1.14);
    } else {
      for (const x of [0.12, W - 0.1]) side(g, s, x - 0.025, 0.98, T, x + 0.025, 1.06, T + 0.05, 0.006);
      side(g, s, 0.1, 1.0, T + 0.04, W - 0.08, 1.04, T + 0.075, 0.01);
    }
  });
}
export function doorGeo() {
  const out = {};
  for (const kind of KINDS) for (const [tag, W, flip] of [['0', DOORS.single, 1], ['1', DOORS.single, -1], ['2', DOORS.pair, 1], ['3', DOORS.pair, -1]]) {
    const make = (fine) => {
      const was = Geo.lod;
      if (!fine) Geo.lod = 2;
      const g = new Geo(3000);
      g.M = flip < 0 ? { o: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, -1] } : null;
      LEAF[kind](g, W, (f) => [-1, 1].forEach(f), fine);
      Geo.lod = was;
      return g;
    };
    out[`door_${kind}_${tag}`] = { solid: make(true), farSolid: make(false), nearD: DOORS.near };
  }
  return out;
}
export class Swings {
  constructor() {
    this.on = new Map();
  }
  get(x, y, open) {
    const k = `${x},${y}`;
    let s = this.on.get(k);
    if (!s) this.on.set(k, (s = { a: open ? 1 : 0, v: 0, g: open ? 1 : 0, goal: open ? 1 : 0, rate: Infinity, held: false, wait: 0 }));
    return s;
  }
  change(x, y, was, b) {
    if (!isDoor(was) || !isDoor(b)) return void this.on.delete(`${x},${y}`);
    const open = b === B.DOOR_OPEN;
    if (open === (was === B.DOOR_OPEN)) return;
    const s = this.get(x, y, !open);
    Object.assign(s, { goal: open ? 1 : 0, rate: s.held ? DOORS.slow : Infinity, held: false, wait: 0 });
  }
  ease(x, y, on, open) {
    if (!on && !this.on.has(`${x},${y}`)) return;
    const s = this.get(x, y, open);
    const goal = on ? (open ? 1 - DOORS.ajar : DOORS.ajar) : open ? 1 : 0;
    Object.assign(s, { goal, held: on, wait: on ? DOORS.latch : 0, rate: on ? DOORS.ajar / (DOORS.hold - DOORS.latch) : DOORS.back });
  }
  step(dt) {
    for (const [k, s] of this.on) {
      for (let left = Math.min(dt, 0.25); left > 0; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120);
        if (s.wait > 0) s.wait -= h;
        else s.g += Math.max(-s.rate * h, Math.min(s.rate * h, s.goal - s.g));
        const f = DOORS.stiff;
        s.v += ((s.g - s.a) * f * f - s.v * f * 2 * DOORS.damp) * h;
        s.a += s.v * h;
      }
      if (!s.held && Math.abs(s.a - s.goal) < 0.002 && Math.abs(s.v) < 0.02) this.on.delete(k);
    }
  }
  at(x, y, open) {
    const s = this.on.size && this.on.get(`${x},${y}`);
    return s ? Math.max(0, s.a) : open ? 1 : 0;
  }
}
