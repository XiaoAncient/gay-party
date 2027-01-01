
import { flatRing, ring } from './fshape.js';
import { SPECIAL_OUTFITS, actStep } from './fspecial.js';
import { BOSS_OUTFITS } from './fboss.js';
import { OT_OUTFITS } from './fot.js';
const BLOOD = [0.42, 0.045, 0.035];
const mul = (c, k) => c.map((v) => v * k);
const Q = [-1, 1];
const strip = (g, a, b, r, flat = 0.4) => g.loft([0, 0.4, 0.8, 1].map((t, i) => ring(0, 0, 0, r * (1 - 0.75 * t * t), r * flat * (1 - 0.6 * t), 2.2, 8).map(([x, z]) => [a[0] + (b[0] - a[0]) * t + x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + z + Math.sin(i * 2.1) * r * 0.4])));
function runnerKit({ torso, head, thigh, shin, lower, open }, o) {
  torso.set('skin', BLOOD);
  torso.loft([[0.2, 0.4], [0.24, 0.95], [0.42, 1], [0.52, 0.5]].map(([y, k]) => ring(0, 0, 0, 0.085 * k, 0.006, 2.4, 12).map(([x, z]) => [x + 0.012 * Math.sin(y * 40), y, 0.121 - x * x * 1.7 + z])));
  for (const [x, l] of [[-0.05, 0.16], [0.01, 0.24], [0.055, 0.12]]) strip(torso, [x, 0.24, 0.121], [x + 0.006, 0.24 - l, 0.122], 0.014, 0.3);
  torso.set('skin', mul(o.skin, 0.7));
  for (const y of [0.17, 0.205, 0.24]) torso.loft([-1, -0.4, 0.3, 1].map((t) => ring(0, 0, 0, 0.007, 0.007, 2, 6).map(([a, b]) => [0.115 + t * 0.035, y + a + t * 0.012, 0.092 - t * 0.03 + b])));
  head.set('skin', [0.12, 0.02, 0.02]);
  head.box(-0.034, -0.082, 0.08, 0.034, -0.03, 0.112, 0.01);
  head.set('skin', mul(BLOOD, 1.25));
  head.loft([[-0.1, 0.5], [-0.09, 1], [-0.078, 1], [-0.07, 0.6]].map(([y, k]) => flatRing(0, y, 0.066, 0.05 * k, 0.046 * k, 2.3, 14)));
  for (const s of Q) strip(head, [s * 0.044, -0.03, 0.082], [s * 0.052, -0.125, 0.07], 0.013);
  head.set('plaster', [1.25, 1.12, 0.8]);
  for (let i = 0; i < 6; i++) for (const [y, h] of [[-0.044, -0.012], [-0.07, 0.011]]) head.box(-0.028 + i * 0.01, Math.min(y, y + h), 0.108, -0.021 + i * 0.01, Math.max(y, y + h), 0.115);
  thigh.set(...o.pants);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    strip(thigh, [Math.cos(a) * 0.07, -0.34, Math.sin(a) * 0.08], [Math.cos(a) * 0.085, -0.46 - 0.03 * (i % 3), Math.sin(a) * 0.09], 0.028, 0.3);
  }
  shin.set('skin', BLOOD);
  strip(shin, [0.02, -0.1, 0.05], [0.015, -0.3, 0.042], 0.022, 0.3);
  lower.set('skin', BLOOD);
  lower.loft([[0.13, 0.043], [0.135, 0.046], [0.2, 0.0425], [0.224, 0.036]].map(([z, r]) => ring(0, 0, z, r, r, 2.1, 12)), { cap: false });
  open.set('skin', mul(BLOOD, 0.9));
  open.loft([[0.02, 0.042, 0.02], [0.05, 0.0445, 0.0185], [0.085, 0.041, 0.0145]].map(([z, a, b]) => ring(0, 0, z, a, b, 2.5, 12)), { cap: false });
}
function crawlerKit({ torso, open }, o) {
  torso.set('skin', [0.32, 0.03, 0.028]);
  torso.loft([[0.02, 0.118, 0.092], [-0.02, 0.122, 0.096], [-0.06, 0.1, 0.08], [-0.075, 0.05, 0.04]].map(([y, a, b], k) => flatRing(0, y, 0, a, b, 2.2, 16).map(([x, h, z], i) => [x * (1 + 0.1 * Math.sin(i * 2.3 + k)), h + 0.015 * Math.sin(i * 3.1), z * (1 + 0.12 * Math.sin(i * 1.7 + k))])));
  torso.set('plaster', [1.1, 0.9, 0.68]);
  for (let i = 0; i < 6; i++) {
    const [y, z] = [-0.075 - i * 0.036, -0.03 + i * i * 0.0022];
    torso.loft([[-0.013, 0.6], [-0.008, 1], [0.008, 1], [0.013, 0.6]].map(([d, k]) => flatRing(0.006 * Math.sin(i), y + d, z, 0.024 * k * (1 - i * 0.07), 0.02 * k * (1 - i * 0.07), 2.2, 9)));
    torso.box(-0.04 + i * 0.003, y - 0.004, z - 0.007, 0.04 - i * 0.003, y + 0.004, z + 0.004, 0.002);
  }
  torso.set('skin', mul(BLOOD, 1.35));
  for (const [x, l, w] of [[-0.05, 0.3, 1], [0.045, 0.22, -1], [0.0, 0.38, 1.4]]) {
    torso.loft(Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return ring(0, 0, 0, 0.018 * (1 - t * 0.45), 0.018 * (1 - t * 0.45), 2, 7).map(([a, b]) => [x + Math.sin(t * 7) * 0.035 * w + a, -0.05 - t * l, 0.03 + Math.cos(t * 6) * 0.02 + b]);
    }));
  }
  torso.set(...o.coat);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    strip(torso, [Math.cos(a) * 0.128, 0.05, Math.sin(a) * 0.1], [Math.cos(a) * 0.14, -0.05 - 0.035 * (i % 3), Math.sin(a) * 0.112], 0.034, 0.25);
  }
  open.set('skin', mul(BLOOD, 0.8));
  for (let k = 0; k < 4; k++) open.loft([[0.135, 0.0098, -0.0085], [0.15, 0.009, -0.013], [0.16, 0.003, -0.018]].map(([z, r, y]) => ring((k - 1.5) * 0.02 * (1 + (z - 0.08) * 2.4), y, z, r, r, 2, 7)));
}
const cloth = (c) => ['cloth', c];
const dead = { head: 'dead', hat: [0.2, 0.2, 0.16], torn: true, noBand: true };
export const HORDE_OUTFITS = {
  runner: [
    { ...dead, coat: cloth([0.46, 0.2, 0.17]), pants: cloth([0.24, 0.17, 0.15]), skin: [0.74, 1.16, 1.24], hair: [0.1, 0.08, 0.06], kit: runnerKit },
    { ...dead, coat: cloth([0.38, 0.24, 0.2]), pants: cloth([0.2, 0.2, 0.22]), skin: [0.68, 1.12, 1.2], hair: [0.26, 0.18, 0.11], kit: runnerKit },
  ],
  crawler: [
    { ...dead, coat: cloth([0.34, 0.37, 0.31]), pants: cloth([0.24, 0.25, 0.22]), skin: [0.54, 1.26, 1.34], hair: [0.15, 0.15, 0.11], kit: crawlerKit },
    { ...dead, coat: cloth([0.42, 0.38, 0.32]), pants: cloth([0.24, 0.25, 0.22]), skin: [0.6, 1.2, 1.26], hair: [0.22, 0.2, 0.17], kit: crawlerKit },
  ],
  ...SPECIAL_OUTFITS,
  ...BOSS_OUTFITS,
  ...OT_OUTFITS,
};
export const NO_LEGS = ['thighL', 'thighR'];
const smooth = (v) => {
  const k = Math.max(0, Math.min(1, v));
  return k * k * (3 - 2 * k);
};
const arc = (a, b) => smooth(a) * smooth(b);
export const perched = (c) => arc(c / 0.3, (1 - c) / 0.3);
const PERCH = [0, 0.02, -58, 104, 14, 104, 14, 26, 24, 26, 24, 42, 0, -10, 10];
const HAUL = [0, 0, -34, 0, 0, 0, 0, 42, 16, 42, 16, 26, 0, 0, 0];
export function hordeStep(e, A, dt) {
  const to = (k, v, w) => (A[k] = (A[k] ?? v) + (v - (A[k] ?? v)) * (1 - Math.exp(-w * dt)));
  to('tear', e.zstate === 'tear' && !e.bite ? 1 : 0, 9);
  A.tearT = (A.tearT ?? (e.id * 1.7) % 6) + dt * (e.type === 'runner' ? 7.5 : 5);
  A.climb = e.climbK ?? null;
  actStep(e, A, dt);
}
export function hordePose(e, A, q, ph) {
  const go = Math.min(1, Math.hypot(A.fwd, A.lat) / 3.2);
  if (e.type === 'runner') {
    q[2] -= 13 * go;
    q[11] += 13 * go;
    const swing = Math.sin(ph) * 34 * go;
    q[7] += -30 * go + swing;
    q[9] += -24 * go - swing;
    q[8] += 12 * go;
    q[10] += 10 * go;
  }
  if (A.over) for (let i = 0; i < 15; i++) q[i] += A.over[i];
  if (A.tear > 0.01) {
    const k = A.tear;
    const s = Math.sin(A.tearT);
    const pull = Math.max(0, Math.sin(A.tearT * 2 + 0.6));
    const to = { 2: -13 + pull * 11, 7: 22 + s * 25 - pull * 10, 8: 10 + s * 6, 9: 20 - s * 25 - pull * 10, 10: 10 - s * 6, 11: 12 - pull * 14, 12: s * 5 };
    for (const [i, v] of Object.entries(to)) q[i] += (v - q[i]) * k;
  }
  if (A.climb !== null && A.climb !== undefined) {
    const c = A.climb;
    const w = { all: perched(c), R: arc(c / 0.24, (0.8 - c) / 0.26), L: arc((c - 0.12) / 0.26, (1 - c) / 0.24) };
    const to = e.type === 'crawler' ? HAUL : PERCH;
    to.forEach((v, i) => (q[i] += (v - q[i]) * (i === 3 || i === 4 || i === 13 ? w.L : i === 5 || i === 6 || i === 14 ? w.R : w.all)));
  }
}
export function crawlPose(e, A, q, ph, hit) {
  const go = Math.min(1, Math.hypot(A.fwd, A.lat) / 0.7);
  const s = Math.sin(ph * 1.9) * go;
  const rise = Math.max(0, hit);
  q[0] = 0.13;
  q[1] = -0.6;
  q[2] = -81 + Math.abs(s) * 4 + rise * 9;
  q[7] = 74 + s * 26 + rise * 14;
  q[9] = 74 - s * 26 + rise * 20;
  q[8] = 16 - s * 9;
  q[10] = 16 + s * 9;
  q[11] = 58 - rise * 12 + Math.sin(A.breath * 1.3) * 4;
  q[12] = s * 7;
}
