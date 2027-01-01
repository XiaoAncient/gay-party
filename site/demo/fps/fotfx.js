
import { OT } from '../../src/data/overtime.js';
import { groundRing } from './fbossfx.js';
import { OFFICE } from './fdata.js';
import { facing, joint } from './fmodel.js';
import { Geo, flatRing, ring } from './fshape.js';
const mul = (a, k) => a.map((q) => q * k);
const rnd = () => (Math.random() - 0.5) * 2;
const CAR = { len: 7, high: 2.35 };
const GOLD = [1.5, 0.95, 0.28];
const GREEN = [0.25, 1.35, 0.5];
const ORANGE = [1.9, 0.7, 0.16];
const BLUE = [0.45, 0.75, 1.7];
export function officeGeo() {
  const pie = new Geo(1600);
  pie.set('cloth', [1.15, 0.5, 0.11]).loft([[-0.02, 0.3], [0.0, 0.335], [0.03, 0.335], [0.045, 0.3]].map(([y, r]) => flatRing(0, y, 0, r, r, 2, 26)));
  pie.set('cloth', [1.9, 1.1, 0.24]).loft([[0.03, 0.28], [0.052, 0.27], [0.062, 0.2], [0.066, 0.05]].map(([y, r]) => flatRing(0, y, 0, r, r, 2, 24)));
  pie.set('cloth', [1.1, 0.48, 0.09]);
  for (const o of [-0.13, 0, 0.13]) {
    const l = Math.sqrt(0.26 ** 2 - o * o);
    pie.box(o - 0.012, 0.05, -l, o + 0.012, 0.072, l, 0.003).box(-l, 0.05, o - 0.012, l, 0.072, o + 0.012, 0.003);
  }
  const candle = new Geo(300);
  candle.set('glow', GREEN).box(-0.2, 0.42, -0.2, 0.2, 1.45, 0.2, 0.01);
  candle.set('glow', mul(GREEN, 0.55)).box(-0.025, 0.25, -0.025, 0.025, 1.85, 0.025);
  candle.set('glow', mul(GREEN, 1.35));
  const T = [[-0.34, 0.42, -0.34], [0.34, 0.42, -0.34], [0.34, 0.42, 0.34], [-0.34, 0.42, 0.34]];
  const uv = [[0, 0], [1, 0], [0.5, 1]];
  for (let i = 0; i < 4; i++) candle.tri(T[i], T[(i + 1) % 4], [0, 0, 0], uv);
  candle.quad(T[0], T[1], T[2], T[3]);
  const lamp = new Geo(900);
  lamp.set('gunmetal', [0.4, 0.4, 0.42]).loft([[0, 0.17], [0.02, 0.17], [0.035, 0.05], [0.05, 0.016]].map(([y, r]) => flatRing(0, y, 0, r, r, 2, 18)));
  lamp.loft([[0.04, 0.014], [1.42, 0.014]].map(([y, r]) => flatRing(0, y, 0, r, r, 2, 8)));
  lamp.set('glow', [2.0, 1.7, 0.75]).loft([[1.36, 0.2], [1.37, 0.205], [1.64, 0.12], [1.645, 0.1]].map(([y, r]) => flatRing(0, y, 0, r, r, 2, 20)));
  const shape = (z, k, top) => Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const p = 2 / 3.6;
    return [Math.sign(c) * Math.abs(c) ** p * k, 0.12 + (top - 0.12) * (0.5 + 0.5 * Math.sign(s) * Math.abs(s) ** p), z];
  });
  const body = new Geo(900);
  body.set('cloth', [1.95, 1.95, 1.86]).loft([shape(-1.002, 1, CAR.high), shape(0.002, 1, CAR.high)], { cap: false });
  body.set('glow', ORANGE);
  for (const s of [-1, 1]) body.box(Math.min(s * 0.99, s * 1.012), 0.78, -1.002, Math.max(s * 0.99, s * 1.012), 0.92, 0.002);
  body.set('leather', [0.1, 0.13, 0.17]);
  for (const s of [-1, 1]) body.box(Math.min(s * 0.975, s * 1.008), 1.25, -0.84, Math.max(s * 0.975, s * 1.008), 1.72, -0.16, 0.03);
  const nose = new Geo(1600);
  nose.set('cloth', [1.95, 1.95, 1.86]).loft([[0, 1, CAR.high], [0.5, 0.97, 2.1], [1.1, 0.86, 1.6], [1.6, 0.66, 1.15], [1.95, 0.4, 0.82], [2.08, 0.14, 0.6]].map(([z, k, t]) => shape(z - 0.002, k, t)));
  nose.set('leather', [0.1, 0.13, 0.17]).loft([[0.28, 0.5, 2.2], [0.75, 0.52, 1.93], [1.02, 0.34, 1.7]].map(([z, a, y]) => ring(0, y, z, a, 0.05, 3, 12)));
  nose.set('glow', [2, 1.95, 1.6]);
  for (const s of [-1, 1]) nose.loft([[1.5, 0.11], [1.68, 0.09]].map(([z, r]) => ring(s * 0.42, 0.72, z, r, r * 0.7, 2, 12)));
  nose.set('glow', ORANGE).loft([[0, 1.012, 0.07], [0.9, 0.915, 0.06], [1.5, 0.72, 0.05]].map(([z, a, h]) => ring(0, 0.85, z, a, h, 4, 16)));
  return { pie, candle, lamp, body, nose };
}
export function trainAt(m) {
  if (m.t < m.w) return null;
  const len = Math.hypot(m.x2 - m.x, m.y2 - m.y);
  const front = Math.min(1, (m.t - m.w) / OT.train.run) * len;
  return { a: Math.atan2(m.y2 - m.y, m.x2 - m.x), front, back: Math.max(0, front - CAR.len) };
}
const ratio = (m) => Math.max(0, Math.min(1, m.t / Math.max(0.01, m.w)));
export const pieAt = (m) => {
  const f = ratio(m);
  return { x: m.x2 + (m.x - m.x2) * f, y: m.y2 + (m.y - m.y2) * f, z: 1.7 * (1 - f) + 0.06 * f + Math.sin(Math.PI * f) * 0.75 };
};
export function officeThings(w, time, add) {
  const { ot } = w.zm;
  if (!ot) return;
  for (const m of ot.marks) {
    if (m.k === 'pie') {
      const p = pieAt(m);
      add(p.x, p.y, (out) => out.add('office.pie', joint(facing(p.x, p.z, p.y, m.x * 7), 0, 0, 0, Math.sin(time * 7 + m.y) * 0.5, 0, time * 9)), 1);
    } else if (m.k === 'crash') {
      const f = ratio(m);
      if (f > 0.25) add(m.x, m.y, (out) => out.add('office.candle', facing(m.x, (1 - f) * 4.4, m.y, 0)), 1);
    } else if (m.k === 'train') {
      const T = trainAt(m);
      if (!T) continue;
      const at = (d) => [m.x + Math.cos(T.a) * d, m.y + Math.sin(T.a) * d];
      for (let d = T.front; d > T.back + 0.01; d -= 1) {
        const [x, y] = at(d);
        add(x, y, (out) => out.add('office.body', facing(x, 0, y, T.a)), 1);
      }
      const [x, y] = at(T.front);
      add(x, y, (out) => out.add('office.nose', facing(x, 0, y, T.a)), 1);
    }
  }
  for (const q of ot.pies) add(q.x, q.y, (out) => out.add('office.pie', joint(facing(q.x, 0.34 + Math.sin(time * 3 + q.x) * 0.05, q.y, time * 0.8), 0, 0, 0, 0.5)), 1);
  if (ot.lamp) add(ot.lamp.x, ot.lamp.y, (out) => out.add('office.lamp', facing(ot.lamp.x, 0, ot.lamp.y, 0)), 1);
}
export function officeFx(view, v, eye, B) {
  const { w, time } = view;
  const { ot } = w.zm;
  if (!ot) return;
  const far = (x, y, r = 0) => Math.hypot(x - eye[0], y - eye[2]) - r > v.far;
  const quad = (...a) => view.quad(...a);
  for (const m of ot.marks) {
    const f = ratio(m);
    if (m.k === 'pie' || m.k === 'crash') {
      if (far(m.x, m.y)) continue;
      groundRing(view, m.x, m.y, m.r, m.k === 'pie' ? GOLD : GREEN, 0.9, f, 28, 0.04);
    } else if (m.k === 'meeting') {
      if (far(m.x, m.y, m.r)) continue;
      const on = m.t >= m.w;
      const n = 40;
      for (let i = 0; i < n; i += 2) {
        const a = ((i + 0.5) / n) * Math.PI * 2 + (on ? -time * 0.8 : 0);
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const l = (Math.PI * m.r) / n;
        const k = on ? 1.1 : 0.45 + 0.35 * f;
        quad([m.x + c * m.r, 0.035, m.y + s * m.r], [-s * l, 0, c * l], [c * 0.07, 0, s * 0.07], 11, mul(BLUE, k), 0.9);
      }
      quad([m.x, 0.03, m.y], [m.r, 0, 0], [0, 0, m.r], 8, mul(BLUE, on ? 0.2 + 0.05 * Math.sin(time * 18) : 0.06 + 0.1 * f));
      if (on) for (let i = 0; i < 3; i++) {
        const u = 1 - ((time * 0.9 + i / 3) % 1);
        groundRing(view, m.x, m.y, m.r * u, BLUE, 0.5 * (1 - u), 0, 32, 0.035);
      }
    } else if (m.k === 'train') {
      const a = Math.atan2(m.y2 - m.y, m.x2 - m.x);
      const L = Math.hypot(m.x2 - m.x, m.y2 - m.y);
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      if (m.t < m.w) {
        const k = 0.55 + 0.45 * Math.sin(time * 30);
        for (let d = 0.5; d < L; d += 1) {
          const [x, y] = [m.x + dx * d, m.y + dy * d];
          if (far(x, y)) continue;
          for (const s of [-1, 1]) quad([x - dy * m.r * s, 0.035, y + dx * m.r * s], [dx * 0.52, 0, dy * 0.52], [-dy * 0.05, 0, dx * 0.05], 11, mul(ORANGE, 0.6 + 0.4 * k), 0.9);
          quad([x, 0.03, y], [dx * 0.52, 0, dy * 0.52], [-dy * m.r, 0, dx * m.r], 0, mul(ORANGE, 0.05 + 0.07 * k));
        }
        for (let d = (time * 7.5) % 1.5; d < L; d += 1.5) {
          const [x, y] = [m.x + dx * d, m.y + dy * d];
          if (far(x, y)) continue;
          for (const s of [-1, 1]) quad([x - dy * s * 0.17, 0.04, y + dx * s * 0.17], [(dx + dy * s) * 0.17, 0, (dy - dx * s) * 0.17], [(dy * s - dx) * 0.045, 0, (-dx * s - dy) * 0.045], 11, mul(ORANGE, 1.1), 1);
        }
      } else {
        const T = trainAt(m);
        const [x, y] = [m.x + dx * (T.front + 1.7), m.y + dy * (T.front + 1.7)];
        if (!far(x, y)) {
          quad([x, 0.8, y], mul(B.r, 1.3), mul(B.u, 1.3), 8, mul([0.9, 0.85, 0.6], Math.max(0, Math.min(1, (Math.hypot(x - eye[0], y - eye[2]) - 2) / 5))));
          for (let i = 0; i < 2 && v.dt > 0; i++) view.bits.push({ kind: 2, a: 0.4, x: x - dx * 3 + rnd(), y: y - dy * 3 + rnd(), z: 0.2, vx: rnd() * 2, vy: rnd() * 2, vz: 0.5, s: 0.35, t: 0.7, life: 0.7, g: 0, grow: 2, col: [0.34, 0.32, 0.28] });
        }
      }
    }
  }
  for (const q of ot.pies) {
    if (far(q.x, q.y)) continue;
    quad([q.x, 0.4, q.y], mul(B.r, 0.6), mul(B.u, 0.6), 8, [0.03, 0.16, 0.05]);
    quad([q.x, 0.03, q.y], [0.55, 0, 0], [0, 0, 0.55], 8, [0.05, 0.34, 0.1]);
  }
  if (ot.lamp && !far(ot.lamp.x, ot.lamp.y, 8)) {
    const r = (1.5 + ot.glare * 2.5 + 0.2 * Math.sin(time * 12)) * 0.75;
    const c = [ot.lamp.x, 1.5, ot.lamp.y];
    quad(c, mul(B.r, r), mul(B.u, r), 8, [0.3 + ot.glare * 0.3, 0.26 + ot.glare * 0.26, 0.12 + ot.glare * 0.1]);
    quad([c[0], 0.03, c[2]], [r * 1.3, 0, 0], [0, 0, r * 1.3], 8, [0.3, 0.26, 0.12]);
  }
}
const LCD = [[0.05, 0.5, 0.75], [0.5, 0.12, 0.7], [0.08, 0.6, 0.3], [0.7, 0.4, 0.08]];
export function lcdColor(time, seed) {
  const t = time * 0.6 + seed;
  const i = Math.floor(t);
  const u = t - i;
  const [a, b] = [LCD[((i % 4) + 4) % 4], LCD[(((i + 1) % 4) + 4) % 4]];
  return a.map((q, k) => q + (b[k] - q) * u);
}
export function officeEvent(view, e) {
  const bits = (n, z, sp, s, t, col) => {
    for (let i = 0; i < n; i++) view.bits.push({ kind: 3, a: 1, x: e.x, y: e.y, z, vx: rnd() * sp, vy: rnd() * sp, vz: Math.random() * sp * 0.9, s: s * (0.6 + Math.random() * 0.8), t: t * (0.6 + Math.random() * 0.6), life: t, g: 9, col });
  };
  const puffs = (n, z, sp, s, t, col, a = 0.5) => {
    for (let i = 0; i < n; i++) view.bits.push({ kind: 2, a, x: e.x + rnd() * 0.3, y: e.y + rnd() * 0.3, z: z + rnd() * 0.3, vx: rnd() * sp, vy: rnd() * sp, vz: Math.random() * sp * 0.4, s: s * (0.7 + Math.random() * 0.6), t, life: t, g: 0, grow: 1.6, col });
  };
  const wave = (r, col) => (view.waves ??= []).push({ t: 0, x: e.x, y: e.y, r, col });
  if (e.type === 'zotHit') {
    if (e.k === 'pie') bits(34, 0.15, 4.6, 0.035, 0.7, [0.62, 0.36, 0.1]), puffs(5, 0.2, 1.2, 0.25, 0.6, [0.5, 0.4, 0.22], 0.4), wave(OT.pie.r, GOLD);
    else if (e.k === 'crash') bits(34, 0.2, 5, 0.03, 0.7, [0.3, 2.2, 0.7]), wave(OT.crash.r, GREEN);
    else bits(40, 0.4, 7, 0.04, 0.8, [0.3, 0.28, 0.24]), puffs(14, 0.5, 2.4, 0.4, 0.9, [0.36, 0.33, 0.28], 0.55);
    return true;
  }
  if (e.type === 'zotCast') {
    if (e.k === 'turn') bits(70, 1.4, 5.5, 0.026, 1, [2.4, 1.7, 0.4]), wave(3, GOLD);
    return true;
  }
  if (e.type === 'zotFine') return bits(26, 1.2, 2.6, 0.022, 0.8, [0.4, 2.2, 0.7]), wave(1.2, GREEN), true;
  if (e.type === 'zotRehire') return puffs(16, 0.9, 1.5, 0.4, 1, [0.5, 0.52, 0.56], 0.55), true;
  return e.type.startsWith('zot');
}
export function officeLights(w) {
  const { ot } = w.zm;
  if (!ot) return [];
  const out = ot.lamp ? [[ot.lamp.x, 1.5, ot.lamp.y, 0.9 + ot.glare * 1.4]] : [];
  for (const m of ot.marks) {
    const T = m.k === 'train' && trainAt(m);
    if (T) out.push([m.x + Math.cos(T.a) * (T.front + 3), 1, m.y + Math.sin(T.a) * (T.front + 3), 1.6]);
  }
  return out;
}
export const quakeOfOffice = (e, p) => (e.type === 'zotHit' && e.k === 'train' ? Math.max(0, 1 - Math.hypot(e.x - p.x, e.y - p.y) / 10) : 0);
export const isOffice = (e) => OFFICE.includes(e?.type);
