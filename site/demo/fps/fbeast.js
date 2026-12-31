
import { Geo, ring } from './fshape.js';
import { buildBig } from './fcityfoe.js';
import { SHAPES } from './fdata.js';
import { facing, joint, key } from './fmodel.js';
const RAD = Math.PI / 180;
const FUR = [0.62, 0.47, 0.33];
const DARK = [0.4, 0.31, 0.24];
const LIGHT = [0.85, 0.66, 0.47];
const UP = 0.23;
const LOW = 0.24;
export function buildDog() {
  const S = SHAPES.dog;
  const z = (list, x = 0) => list.map(([d, y, a, b]) => ring(x, y, d, a, b, 2.2, 16));
  const body = new Geo(4000).set('cloth', FUR);
  body.loft(z([[-0.47, 0.05, 0.03, 0.04], [-0.44, 0.04, 0.085, 0.1], [-0.34, 0.02, 0.115, 0.15], [-0.18, 0.02, 0.1, 0.13], [0, 0.0, 0.115, 0.15], [0.17, -0.02, 0.13, 0.185], [0.29, 0.02, 0.115, 0.165], [0.39, 0.09, 0.085, 0.115], [0.47, 0.13, 0.07, 0.08]]));
  body.set('cloth', DARK);
  body.loft(z([[-0.42, 0.12, 0.03, 0.03], [-0.3, 0.145, 0.06, 0.035], [0, 0.13, 0.055, 0.035], [0.22, 0.14, 0.065, 0.04], [0.38, 0.185, 0.045, 0.03]]));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) body.set('cloth', FUR.map((c) => c * 0.8)).loft(z([[-0.02 + i * 0.05, -0.02, 0.006, 0.08], [0.005 + i * 0.05, -0.02, 0.008, 0.09]], s * 0.117));
  const head = new Geo(4000).set('cloth', FUR);
  head.loft(z([[-0.07, 0, 0.055, 0.06], [-0.02, 0.015, 0.082, 0.085], [0.05, 0.015, 0.078, 0.078], [0.1, 0, 0.055, 0.058]]));
  head.set('cloth', LIGHT);
  head.loft(z([[0.085, -0.008, 0.044, 0.043], [0.16, -0.018, 0.034, 0.032], [0.205, -0.02, 0.026, 0.024], [0.215, -0.02, 0.012, 0.012]]));
  head.set('leather', [0.1, 0.08, 0.08]);
  head.box(-0.014, -0.012, 0.2, 0.014, 0.008, 0.222, 0.005);
  head.box(-0.03, -0.038, 0.1, 0.03, -0.034, 0.2, 0);
  head.set('plaster', [1.1, 1.05, 0.9]);
  for (const s of [-1, 1]) for (const d of [0.13, 0.155, 0.19]) head.box(s * 0.022 - 0.003, -0.05, d, s * 0.022 + 0.003, -0.033, d + 0.007, 0.001);
  head.set('polymer', [2.4, 1.8, 0.6]);
  for (const s of [-1, 1]) head.box(s * 0.042 - 0.007, 0.028, 0.083, s * 0.042 + 0.007, 0.042, 0.096, 0.003);
  head.set('cloth', DARK);
  for (const s of [-1, 1]) head.loft([[0.05, 0.032, 0.012], [0.09, 0.03, 0.01], [0.135, 0.008, 0.004]].map(([y, a, b]) => ring(0, 0, 0, a, b, 2, 8).map(([p, q]) => [s * (0.052 + (y - 0.05) * 0.25) + p, y, -0.015 + q])));
  const jaw = new Geo(500).set('cloth', LIGHT.map((c) => c * 0.9));
  jaw.loft(z([[0, 0, 0.035, 0.014], [0.09, 0, 0.026, 0.011], [0.12, 0.002, 0.012, 0.007]]));
  const leg = (r0, r1, len, col) => {
    const g = new Geo(800).set('cloth', col);
    g.loft([[0.05, r0 * 0.8], [0, r0], [-len * 0.6, r1 * 1.1], [-len, r1]].map(([y, r]) => ring(0, 0, 0, r * 0.75, r, 2.2, 10).map(([a, b]) => [a, y, b])));
    return g;
  };
  const low = leg(0.034, 0.022, LOW - 0.03, FUR);
  low.set('cloth', DARK).loft([[-0.03, 0.02, 0.012], [0.01, 0.03, 0.018], [0.05, 0.028, 0.014], [0.065, 0.014, 0.008]].map(([d, a, b]) => ring(0, -LOW + b, d, a, b, 2.4, 10)));
  const tail = new Geo(600).set('cloth', FUR);
  tail.loft(z([[0, 0, 0.028, 0.028], [0.12, 0, 0.03, 0.032], [0.28, 0, 0.02, 0.022], [0.34, 0, 0.006, 0.006]]));
  return { body, head, jaw, thigh: leg(0.075, 0.036, UP, FUR), shin: low, tail };
}
export const newDog = () => ({ go: 0, breath: Math.random() * 6, pit: 0, pitV: 0, hitN: 0, last: null });
export function animateDog(A, e, dt, spring) {
  const v = Math.hypot(e.x - e.px, e.y - e.py) * 60;
  A.go += (v - A.go) * (1 - Math.exp(-9 * dt));
  A.breath += dt * (e.hot ? 7 : 2.4);
  if (A.hitN !== e.hitN) {
    A.hitN = e.hitN;
    A.pitV += 240 * e.hitPow;
  }
  spring(A, 'pit', 0, 14, 0.5, dt);
}
export function drawDog(out, e, t, A, strike) {
  const S = SHAPES.dog;
  const x = e.px + (e.x - e.px) * t;
  const y = e.py + (e.y - e.py) * t;
  const T = e.dead ? Math.max(0, e.deadT + (t - 1) / 60) : 0;
  const fall = e.dead ? key([[0, 0], [0.45, 1.06], [0.55, 0.98], [0.65, 1]], T) : 0;
  const side = e.death?.side ?? 1;
  const yaw = e.dead ? e.yaw : e.pyaw + Math.atan2(Math.sin(e.yaw - e.pyaw), Math.cos(e.yaw - e.pyaw)) * t;
  const run = Math.min(1, A.go / 4.5);
  const amp = Math.min(1, A.go / 1.2) * (1 - Math.min(1, fall * 2));
  const ph = (e.pwalk + (e.walk - e.pwalk) * t) * (4.4 - run * 1.6);
  const bite = strike === null || e.dead ? 0 : key([[0, 0], [0.18, -1], [0.34, 1], [0.7, 0]], strike);
  const bob = Math.sin(ph * 2) * 0.02 * amp;
  const M = facing(x, 0, y, yaw);
  const H = S.z + bob - Math.max(0, -bite) * 0.08 + Math.max(0, bite) * 0.12;
  const B = joint(M, side * 0.1 * fall, H + (0.13 - H) * Math.min(1, fall), Math.max(0, bite) * 0.25, (Math.sin(ph * 2 + 1) * 5 * run + A.pit * 0.4 + bite * 14) * RAD, 0, fall * 88 * RAD * side);
  const bones = { body: B };
  const put = (tag, name, J) => {
    bones[tag] = J;
    out.add(`dog.${name}`, J, 1, tag);
  };
  put('torso', 'body', B);
  const N = joint(B, 0, S.head[1] - S.z, S.head[0] - 0.03, (e.hot ? -4 : -14) * RAD * (1 - fall) + Math.sin(A.breath) * 0.02 + bite * 0.3, (e.dead ? 0 : Math.sin(A.breath * 0.23) * 0.25 * (1 - amp)), 0);
  put('head', 'head', N);
  put('jaw', 'jaw', joint(N, 0, -0.045, 0.085, -(0.12 + (e.hot ? 0.22 : 0) + Math.max(0, bite) * 0.5 + 0.06 * Math.sin(A.breath) + fall * 0.2)));
  put('tail', 'tail', joint(B, 0, 0.07, -0.45, Math.PI + (e.hot ? -0.1 : 0.7), Math.sin(ph) * 0.25 * amp));
  for (const [i, [sx, d, off]] of [[-1, 0.24, 0], [1, 0.24, Math.PI], [-1, -0.31, run > 0.6 ? 2.4 : Math.PI], [1, -0.31, run > 0.6 ? 2.9 : 0]].entries()) {
    const s = Math.sin(ph + off);
    const c = Math.cos(ph + off);
    const back = d < 0;
    const stiff = fall * (back ? -18 : 22);
    const a = s * (26 + 16 * run) * amp + (back ? 14 : 6) + stiff + bite * (back ? -18 : 34);
    const bend = -(back ? 34 : 14) - Math.max(0, c) * 48 * amp - Math.max(0, -bite) * 25;
    const L = joint(B, sx * 0.075, -0.03, d, a * RAD);
    put(`leg${i}`, 'thigh', L);
    put(`paw${i}`, 'shin', joint(L, 0, -UP, 0, (back ? -bend * 0.2 + bend : bend) * RAD));
  }
  return bones;
}
const BEAR = { fur: [0.3, 0.19, 0.125], dark: [0.17, 0.115, 0.085], light: [0.44, 0.3, 0.2], up: 0.34, low: 0.38 };
export function buildBear() {
  const z = (list, x = 0, p = 2.2, n = 20) => list.map(([d, y, a, b]) => ring(x, y, d, a, b, p, n));
  const body = new Geo(8000).set('cloth', BEAR.fur);
  body.loft(z([[-0.86, 0.06, 0.06, 0.08], [-0.82, 0.05, 0.2, 0.22], [-0.66, 0.03, 0.33, 0.35], [-0.42, 0, 0.38, 0.4], [-0.1, -0.01, 0.4, 0.42], [0.2, 0.02, 0.38, 0.43], [0.42, 0.09, 0.33, 0.41], [0.62, 0.17, 0.25, 0.31], [0.8, 0.22, 0.2, 0.23], [0.88, 0.23, 0.13, 0.15]]));
  body.set('cloth', BEAR.light);
  body.loft(z([[-0.5, 0.36, 0.08, 0.05], [-0.25, 0.375, 0.2, 0.06], [0.1, 0.4, 0.21, 0.065], [0.36, 0.46, 0.15, 0.065], [0.52, 0.42, 0.05, 0.04]]));
  body.set('cloth', BEAR.dark);
  body.loft(z([[-0.6, -0.27, 0.12, 0.05], [-0.1, -0.38, 0.24, 0.07], [0.3, -0.33, 0.2, 0.07], [0.5, -0.2, 0.08, 0.05]]));
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const d = -0.72 + rnd() * 1.32;
    const a = -0.5 + rnd() * (Math.PI + 1);
    const k = 1 - Math.max(0, Math.abs(d + 0.1) - 0.35) * 0.55;
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    const [X, Y] = [cx * 0.385 * k, cy * 0.42 * k + (d > 0.2 ? (d - 0.2) * 0.38 : 0)];
    const w = 0.022 + rnd() * 0.02;
    const l = 0.09 + rnd() * 0.08;
    const c = rnd() < 0.5 ? BEAR.dark : BEAR.fur.map((v) => v * (1.1 + rnd() * 0.35));
    body.set('cloth', c);
    const n = [cx, cy, 0];
    body.tri([X - cy * w, Y + cx * w, d], [X + cy * w, Y - cx * w, d], [X * 1.06, Y * 1.05 - 0.04, d - l], [[0, 0], [0.1, 0], [0.05, 0.2]], n);
  }
  const head = new Geo(6000).set('cloth', BEAR.fur);
  head.loft(z([[-0.16, 0.02, 0.13, 0.14], [-0.08, 0.03, 0.2, 0.2], [0.03, 0.035, 0.205, 0.195], [0.12, 0.015, 0.165, 0.155], [0.17, -0.01, 0.115, 0.115]]));
  head.set('cloth', BEAR.light);
  head.loft(z([[0.14, -0.025, 0.1, 0.095], [0.24, -0.04, 0.083, 0.07], [0.33, -0.045, 0.07, 0.056], [0.365, -0.045, 0.045, 0.04]]));
  head.set('leather', [0.09, 0.07, 0.07]);
  head.loft(z([[0.335, -0.012, 0.03, 0.02], [0.355, -0.014, 0.046, 0.032], [0.38, -0.018, 0.04, 0.028], [0.388, -0.02, 0.02, 0.014]], 0, 2.6, 14));
  head.set('skin', [0.2, 0.04, 0.04]);
  head.box(-0.062, -0.1, 0.16, 0.062, -0.088, 0.34, 0.004);
  head.set('plaster', [1.3, 1.2, 0.95]);
  const tooth = (g, x, y, d, len, r) => g.loft([[0, r], [0.6, r * 0.7], [1, r * 0.1]].map(([t, q]) => ring(0, 0, 0, q, q, 2, 6).map(([a, b]) => [x + a, y + len * t, d + b])));
  for (const s of [-1, 1]) {
    tooth(head, s * 0.05, -0.095, 0.325, -0.062, 0.012);
    for (const d of [0.2, 0.235, 0.27]) tooth(head, s * 0.057, -0.095, d, -0.025, 0.009);
    tooth(head, s * 0.018, -0.095, 0.342, -0.02, 0.008);
  }
  for (const s of [-1, 1]) {
    head.set('polymer', [2.2, 1.2, 0.35]);
    head.loft([-0.012, -0.007, 0.007, 0.012].map((x, i) => ring(0, 0, 0, i % 3 ? 0.013 : 0.004, 0.012, 2, 8).map(([a, b]) => [s * 0.1 + x, 0.072 + a, 0.158 + b])));
    head.set('cloth', BEAR.dark);
    head.loft([[0.045, 0.082, 0.17], [0.075, 0.09, 0.182], [0.13, 0.115, 0.165], [0.16, 0.125, 0.12]].map(([x, y, d]) => ring(0, 0, 0, 0.016, 0.02, 2.2, 8).map(([p, q]) => [s * x + p * 0.4, y + p, d + q])));
    head.loft([[0, 0.055, 0.022], [0.05, 0.066, 0.025], [0.1, 0.052, 0.018], [0.118, 0.02, 0.008]].map(([y, a, b]) => ring(0, 0, 0, a, b, 2, 12).map(([p, q]) => [s * 0.145 + p, 0.16 + y, -0.05 + q])));
    head.set('cloth', BEAR.fur.map((c) => c * 0.8));
    for (let i = 0; i < 6; i++) {
      const y = 0.06 - i * 0.035;
      head.tri([s * 0.2, y + 0.03, -0.03], [s * 0.2, y - 0.03, -0.03], [s * 0.245, y - 0.05, -0.14], [[0, 0], [0.1, 0], [0.05, 0.2]], [s, 0, 0.2]);
    }
  }
  const jaw = new Geo(1500).set('cloth', BEAR.light.map((c) => c * 0.85));
  jaw.loft(z([[-0.03, -0.01, 0.075, 0.04], [0.1, -0.01, 0.068, 0.032], [0.19, -0.008, 0.052, 0.026], [0.215, -0.004, 0.026, 0.016]], 0, 2.4, 14));
  jaw.set('skin', [0.5, 0.12, 0.11]);
  jaw.loft(z([[0, 0.02, 0.035, 0.01], [0.12, 0.022, 0.034, 0.011], [0.18, 0.024, 0.02, 0.008]], 0, 2.4, 10));
  jaw.set('plaster', [1.3, 1.2, 0.95]);
  for (const s of [-1, 1]) {
    tooth(jaw, s * 0.043, 0.012, 0.182, 0.052, 0.011);
    for (const d of [0.07, 0.105, 0.14]) tooth(jaw, s * 0.056, 0.012, d, 0.022, 0.008);
  }
  const leg = (prof, len, col) => {
    const g = new Geo(2500).set('cloth', col);
    g.loft(prof.map(([t, a, b, o = 0]) => ring(0, 0, 0, a, b, 2.3, 14).map(([p, q]) => [p, -len * t, q + o])));
    return g;
  };
  const thigh = leg([[-0.35, 0.05, 0.09], [-0.2, 0.12, 0.17], [0.1, 0.145, 0.19], [0.6, 0.12, 0.145], [1.05, 0.1, 0.115]], BEAR.up, BEAR.fur);
  const shin = leg([[-0.1, 0.095, 0.11], [0.3, 0.1, 0.112], [0.7, 0.085, 0.09], [0.92, 0.09, 0.095]], BEAR.low, BEAR.dark);
  for (const [g, len, a, b, n] of [[thigh, BEAR.up, 0.135, 0.18, 26], [shin, BEAR.low * 0.75, 0.095, 0.108, 18]]) for (let i = 0; i < n; i++) {
    const q = (i / n) * Math.PI * 2 + rnd() * 0.3;
    const [cx, cz] = [Math.cos(q), Math.sin(q)];
    const y = -len * (0.05 + rnd() * 0.75);
    const w = 0.02 + rnd() * 0.014;
    g.set('cloth', rnd() < 0.5 ? BEAR.dark : BEAR.fur.map((v) => v * 1.25));
    g.tri([cx * a - cz * w, y, cz * b + cx * w], [cx * a + cz * w, y, cz * b - cx * w], [cx * a * 1.12, y - 0.1, cz * b * 1.12], [[0, 0], [0.1, 0], [0.05, 0.2]], [cx, 0, cz]);
  }
  shin.loft([[-0.09, 0.07, 0.035], [-0.05, 0.1, 0.05], [0.08, 0.115, 0.055], [0.16, 0.1, 0.045], [0.19, 0.06, 0.028]].map(([d, a, b]) => ring(0, -BEAR.low + b, d, a, b, 2.6, 14)));
  shin.set('plaster', [0.42, 0.38, 0.32]);
  for (let i = -2; i <= 2; i++) shin.loft([[0.16, 0.013, 0.05], [0.21, 0.011, 0.045], [0.255, 0.006, 0.022], [0.27, 0.001, 0.008]].map(([d, r, y]) => ring(i * 0.04, -BEAR.low + y, d - Math.abs(i) * 0.012, r, r, 2, 6)));
  const tail = new Geo(300).set('cloth', BEAR.dark);
  tail.loft(z([[0, 0, 0.06, 0.05], [0.07, 0, 0.055, 0.05], [0.12, 0, 0.02, 0.02]], 0, 2, 10));
  return { body, head, jaw, thigh, shin, tail };
}
const PHASE = ['', 'windup', 'run', 'stun', 'recover'];
export const newBear = () => ({ ...newDog(), phase: '', phaseT: 0, low: 0, dizzy: 0 });
export function animateBear(A, e, dt, spring) {
  animateDog(A, e, dt, spring);
  const phase = PHASE.includes(e.charge?.phase) ? e.charge.phase : '';
  A.phaseT = phase === A.phase ? A.phaseT + dt : 0;
  A.phase = phase;
  const to = (k, v, r) => (A[k] += (v - A[k]) * (1 - Math.exp(-r * dt)));
  to('low', phase === 'windup' || phase === 'run' ? 1 : 0, phase === 'windup' ? 7 : 9);
  to('dizzy', phase === 'stun' ? 1 : 0, phase === 'stun' ? 14 : 5);
}
export function drawBear(out, e, t, A, strike) {
  const S = SHAPES.bear;
  const size = SHAPES[e.type].size ?? 1;
  const [, tuck, nod] = SHAPES[e.type].tuck;
  const back = (e.pback ?? 0) + ((e.back ?? 0) - (e.pback ?? 0)) * t;
  const x = e.px + (e.x - e.px) * t - Math.cos(e.yaw) * back;
  const y = e.py + (e.y - e.py) * t - Math.sin(e.yaw) * back;
  const T = e.dead ? Math.max(0, e.deadT + (t - 1) / 60) : 0;
  const fall = e.dead ? key([[0, 0], [0.25, 0.12], [0.85, 1.05], [0.98, 0.98], [1.1, 1]], T) : 0;
  const kneel = e.dead ? key([[0, 0], [0.35, 1], [0.9, 0]], T) : 0;
  const live = 1 - Math.min(1, fall * 2);
  const side = e.death?.side ?? 1;
  const yaw = e.dead ? e.yaw : e.pyaw + Math.atan2(Math.sin(e.yaw - e.pyaw), Math.cos(e.yaw - e.pyaw)) * t;
  const run = Math.min(1, A.go / 5);
  const amp = Math.min(1, A.go / 1) * live;
  const ph = (e.pwalk + (e.walk - e.pwalk) * t) * (2.7 - run * 1.1);
  const hit = strike === null || e.dead ? 0 : 1;
  const rear = hit ? key([[0, 0], [0.3, 1], [0.42, 0.9], [0.52, 0.1], [0.9, 0]], strike) : 0;
  const swipe = hit ? key([[0, 0], [0.32, 1], [0.41, 1], [0.5, -0.45], [0.75, -0.2], [1.1, 0]], strike) : 0;
  const paw = e.id % 2;
  const low = A.low * live;
  const shake = A.phase === 'windup' ? Math.sin(A.phaseT * 60) * 0.012 : 0;
  const sway = A.dizzy * live * Math.sin(A.phaseT * 4.2);
  const bounce = Math.sin(ph * (run > 0.6 ? 1 : 2)) * (0.02 + 0.05 * run) * amp;
  const M = facing(x, 0, y, yaw);
  for (const k of ['r', 'u', 'f']) M[k] = M[k].map((v) => v * size);
  const H = S.z + bounce - low * 0.1 - kneel * 0.16 - A.dizzy * live * 0.05 + (0.34 - S.z) * Math.min(1, Math.max(0, fall));
  const pitch = rear * 24 + Math.sin(ph + 0.8) * 7 * run * amp + A.pit * 0.12 - low * 5 - kneel * 14;
  const B = joint(M, side * 0.12 * fall + sway * 0.05 + shake, H + rear * 0.16, 0, pitch * RAD, sway * 0.04, (fall * 84 * side + sway * 5 + Math.sin(ph) * 2.5 * amp * (1 - run)) * RAD);
  const bones = { body: B };
  const put = (tag, name, J) => {
    bones[tag] = J;
    out.add(`${e.type}.${name}`, J, 1, tag);
  };
  put('torso', 'body', B);
  const alert = e.hot ? 1 : 0;
  const N = joint(B, 0, S.head[1] - S.z + (back / tuck) * (nod / size), S.head[0] - 0.12, ((alert ? 0 : -10) - low * 20 - rear * 16 + (back / tuck) * 14 * Math.sign(nod) + Math.sin(ph * 2 + 0.6) * 3 * amp) * RAD * live + Math.sin(A.breath * 0.6) * 0.02 + kneel * 0.2 - A.dizzy * live * 0.35, e.dead ? 0 : Math.sin(A.breath * 0.17) * 0.3 * (1 - amp) * (1 - alert) + Math.sin(A.phaseT * 9) * 0.3 * A.dizzy, sway * 0.25);
  put('head', 'head', N);
  const roar = A.phase === 'windup' ? 0.55 : A.phase === 'run' ? 0.35 : 0;
  put('jaw', 'jaw', joint(N, 0, -0.115, 0.13, -(0.06 + alert * 0.12 + roar + rear * 0.45 + 0.04 * Math.sin(A.breath) + fall * 0.18)));
  put('tail', 'tail', joint(B, 0, 0.12, -0.8, Math.PI + 0.35));
  for (const [i, [sx, d, off]] of [[-1, 0.42, 0], [1, 0.42, run > 0.6 ? 0.7 : Math.PI], [-1, -0.5, run > 0.6 ? 2.7 : Math.PI], [1, -0.5, run > 0.6 ? 3.3 : 0]].entries()) {
    const hind = d < 0;
    const s = Math.sin(ph + off);
    const c = Math.cos(ph + off);
    const dig = A.phase === 'windup' && i === paw ? Math.sin(A.phaseT * 13) * 0.5 + 0.5 : 0;
    const lift = i === paw ? swipe : 0;
    let a = s * (22 + 20 * run) * amp + (hind ? 10 : 4) + fall * (hind ? -16 : 20) + dig * 28 - pitch * live;
    let bend = -(hind ? 14 : 8) - Math.max(0, c) * (34 + 16 * run) * amp - low * 12 - dig * 30 - kneel * (hind ? 10 : 70);
    if (!hind && rear) {
      a += rear * 26 + (lift > 0 ? lift * 72 : lift * 10);
      bend -= rear * 24 - (lift < 0 ? 16 : 0);
    }
    const L = joint(B, sx * 0.21, -0.08, d, a * RAD, 0, (i === paw ? -sx * swipe * 16 : 0) * RAD);
    put(`leg${i}`, 'thigh', L);
    put(`paw${i}`, 'shin', joint(L, 0, -BEAR.up, 0, bend * RAD));
  }
  return bones;
}
export const BEASTS = { dog: [newDog, animateDog, drawDog, buildDog], bear: [newBear, animateBear, drawBear, buildBear] };
for (const k of ['mutant', 'sewerboss']) BEASTS[k] = [newBear, animateBear, drawBear, () => buildBig(k, BEAR)];
