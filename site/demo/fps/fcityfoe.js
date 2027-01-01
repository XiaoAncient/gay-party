
import { Geo, ring, flatRing } from './fshape.js';
const Q = [-1, 1];
const mul = (c, k) => c.map((v) => v * k);
export const random = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const BLOOD = [0.42, 0.045, 0.035];
export function spike(g, a, b, r, n = 6, bend = null) {
  const d = b.map((v, i) => v - a[i]);
  const l = Math.hypot(...d);
  const f = d.map((v) => v / l);
  const up = Math.abs(f[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
  let s = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
  const k = Math.hypot(...s);
  s = s.map((v) => v / k);
  const u = [f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0]];
  g.loft([[0, 1], [0.35, 0.78], [0.7, 0.42], [1, 0.05]].map(([t, w]) => Array.from({ length: n }, (_, j) => {
    const q = (j / n) * Math.PI * 2;
    const off = bend ? bend.map((v) => v * Math.sin(t * Math.PI * 0.5) * t) : [0, 0, 0];
    return [0, 1, 2].map((c) => a[c] + d[c] * t + off[c] + (s[c] * Math.cos(q) + u[c] * Math.sin(q)) * r * w);
  })));
}
export const blob = (g, x, y, z, a, b, c, n = 10) => g.loft([-1, -0.75, -0.3, 0.3, 0.75, 1].map((t) => flatRing(x, y + t * b, z, Math.sqrt(1.02 - t * t) * a, Math.sqrt(1.02 - t * t) * c, 2, n)));
export function shroom(g, x, y, z, r, lean = [0, 1, 0]) {
  const at = (h, k) => ring(0, 0, 0, r * k, r * k, 2, 8).map(([a, b]) => [x + lean[0] * h + a, y + lean[1] * h, z + lean[2] * h + b]);
  g.set('plaster', [0.7, 0.85, 0.7]);
  g.loft([at(-r * 0.4, 0.32), at(r * 0.9, 0.24)]);
  g.set('glow', [0.35, 1.1, 0.75]);
  g.loft([at(r * 0.8, 0.95), at(r * 1.05, 1), at(r * 1.45, 0.72), at(r * 1.7, 0.2)]);
}
export function fatten(g, k, axis) {
  for (let i = 0; i < g.n; i++) for (let a = 0; a < 3; a++) if (a !== axis) g.f[i * 8 + a] *= k;
}
export function stains(g, spots, zAt) {
  g.set('skin', BLOOD);
  for (const [x, y, r, l] of spots) {
    const pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; const k = r * (0.7 + 0.35 * Math.abs(Math.sin(i * 2.3 + x * 40))); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });
    for (let i = 0; i < 9; i++) {
      const [p, q] = [pts[i], pts[(i + 1) % 9]];
      g.tri([x, y, zAt(x, y)], [...p, zAt(...p)], [...q, zAt(...q)], [[0, 0], [0.1, 0], [0, 0.1]], [0, 0, 1]);
    }
    for (const [dx, k] of [[-0.4, 0.7], [0.15, 1], [0.55, 0.5]]) {
      const w = r * 0.13;
      const X = x + dx * r;
      g.quad([X - w, y, zAt(X, y)], [X + w, y, zAt(X, y)], [X + w * 0.5, y - l * k, zAt(X, y - l * k)], [X - w * 0.5, y - l * k, zAt(X, y - l * k)], null, Array(4).fill([0, 0, 1]));
    }
  }
}
function eliteKit({ torso, hat, upper, shin }) {
  hat.set('polymer', [0.07, 0.07, 0.08]);
  hat.box(-0.022, 0.1, 0.118, 0.022, 0.15, 0.142, 0.004);
  for (const [i, x] of [-0.066, -0.023, 0.023, 0.066].entries()) {
    const out = i === 0 || i === 3;
    const [y, z] = [out ? 0.135 : 0.142, out ? 0.118 : 0.135];
    hat.set('polymer', [0.09, 0.095, 0.1]);
    hat.loft([[0, 0.019], [0.012, 0.022], [0.055, 0.021], [0.062, 0.017]].map(([d, r]) => ring(x + (out ? Math.sign(x) * d * 0.35 : 0), y + d * 0.55, z + d * 0.85, r, r, 2, 10)));
    hat.set('glow', [0.25, 1.1, 0.4]);
    hat.loft([[0.0625, 0.0135], [0.064, 0.012]].map(([d, r]) => ring(x + (out ? Math.sign(x) * d * 0.35 : 0), y + d * 0.55, z + d * 0.85, r, r, 2, 10)));
  }
  torso.set('polymer', [0.1, 0.105, 0.12]);
  torso.loft([[0.535, 0.12, 0.11], [0.56, 0.122, 0.118], [0.63, 0.1, 0.1], [0.636, 0.09, 0.09]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.4, 20)), { cap: false });
  torso.loft([[-0.12, 0.07, 0.125], [-0.105, 0.09, 0.14], [0.02, 0.105, 0.145], [0.035, 0.09, 0.138]].map(([y, a, z]) => ring(0, 0, 0, a, 0.013, 3.4, 14).map(([u, v]) => [u, y, z + v - Math.abs(u) * 0.25])));
  torso.set('cloth', [0.3, 0.32, 0.36]);
  for (let i = 0; i < 3; i++) torso.loft([0, 0.008].map((e) => ring(0, 0, 0, 0.094, 0.004, 3.4, 12).map(([u, v]) => [u, -0.08 + i * 0.035 + e, 0.157 + v - Math.abs(u) * 0.25])));
  upper.set('polymer', [0.12, 0.125, 0.14]);
  upper.loft([[-0.045, 0.06], [-0.03, 0.092], [0.02, 0.098], [0.1, 0.088], [0.108, 0.075]].map(([z, r]) => ring(0, 0.006, z, r, r, 2.9, 16)));
  upper.set('glow', [1.2, 0.1, 0.08]);
  upper.box(0.086, -0.006, 0.0, 0.1, 0.006, 0.03, 0.002);
  shin.set('polymer', [0.11, 0.115, 0.13]);
  shin.loft([[-0.075, 0.05, 0.03], [-0.1, 0.056, 0.04], [-0.2, 0.05, 0.036], [-0.225, 0.036, 0.024]].map(([y, a, b]) => flatRing(0, y, 0.044, a, b, 2.8, 14)));
}
function beret(g, o) {
  g.set('leather', [0.1, 0.09, 0.09]);
  g.loft([[0.05, 0.094, 0.112], [0.054, 0.098, 0.117], [0.078, 0.098, 0.117], [0.082, 0.094, 0.112]].map(([y, a, b]) => flatRing(0, y, -0.006, a, b, 2.1, 22)), { cap: false });
  g.set('cloth', o.hat);
  g.loft([[0.075, 0.096, 0.114, 0, 0], [0.098, 0.12, 0.134, 0.014, -0.006], [0.13, 0.126, 0.137, 0.026, -0.022], [0.152, 0.1, 0.11, 0.03, -0.034], [0.16, 0.02, 0.02, 0.03, -0.036]].map(([y, a, b, x, dy]) => flatRing(x, 0, -0.012, a, b, 2.1, 22).map((p) => [p[0], y + (p[0] / 0.13) * dy, p[2]])));
  g.set('gunmetal', [2, 1.45, 0.5]);
  g.loft([[0.112, 0.02], [0.119, 0.018]].map(([z, r]) => ring(-0.045, 0.1, z - 0.004, r, r * 1.2, 2, 10)));
  spike(g, [-0.045, 0.1, 0.112], [-0.045, 0.142, 0.112], 0.007);
}
function commanderKit({ torso, head, upper, thigh }) {
  torso.set('polymer', [0.15, 0.14, 0.12]);
  torso.loft([[0.2, 0.09, 0.15], [0.215, 0.105, 0.164], [0.4, 0.108, 0.166], [0.455, 0.075, 0.156]].map(([y, a, z]) => ring(0, 0, 0, a, 0.016, 3.6, 16).map(([u, v]) => [u, y, z + v - Math.abs(u) * 0.22])));
  torso.loft([[-0.13, 0.08, 0.128], [-0.115, 0.105, 0.145], [0.02, 0.12, 0.15], [0.04, 0.105, 0.142]].map(([y, a, z]) => ring(0, 0, 0, a, 0.016, 3.4, 16).map(([u, v]) => [u, y, z + v - Math.abs(u) * 0.25])));
  for (const s of Q) {
    torso.set('cloth', [0.52, 0.45, 0.3]);
    torso.loft([[0.5, 0.03], [0.56, 0.045], [0.63, 0.034], [0.645, 0.015]].map(([y, r]) => flatRing(s * 0.098, y, 0.025, r * 0.7, r * 2, 2.4, 12)));
    torso.set('cloth', [0.42, 0.06, 0.06]);
    torso.box(s * 0.165 - 0.036, 0.598, -0.045, s * 0.165 + 0.036, 0.612, 0.045, 0.004);
    torso.set('gunmetal', [2, 1.45, 0.5]);
    for (const z of [-0.025, 0, 0.025]) torso.box(s * 0.165 - 0.008, 0.61, z - 0.008, s * 0.165 + 0.008, 0.617, z + 0.008, 0.002);
    for (let i = 0; i < 7; i++) torso.box(s * 0.203 - 0.003, 0.575, -0.042 + i * 0.013, s * 0.203 + 0.003, 0.605, -0.034 + i * 0.013, 0.001);
  }
  for (const [i, c] of [[0.8, 0.1, 0.1], [0.15, 0.25, 0.7], [0.9, 0.7, 0.2], [0.2, 0.5, 0.2]].entries()) {
    torso.set('cloth', c);
    torso.box(-0.092 + i * 0.02, 0.392, 0.17, -0.074 + i * 0.02, 0.406, 0.182, 0.001);
  }
  torso.set('gunmetal', [2, 1.45, 0.5]);
  for (const x of [-0.08, -0.05]) torso.loft([[0.176, 0.013], [0.183, 0.011]].map(([z, r]) => ring(x, 0.365, z, r, r, 2, 8)));
  torso.set('polymer', [0.08, 0.08, 0.08]);
  torso.box(0.03, 0.2, -0.26, 0.13, 0.42, -0.17, 0.01);
  torso.box(0.108, 0.42, -0.24, 0.115, 0.82, -0.233, 0.002);
  head.set('skin', [0.62, 0.28, 0.26]);
  head.loft([[0.07, 0.05], [0.03, 0.058], [-0.03, 0.062], [-0.06, 0.056]].map(([y, x]) => ring(0, 0, 0, 0.0028, 0.006, 2, 6).map(([a, b]) => [x + a, y, 0.093 - x * 0.2 + (0.03 - Math.abs(y)) * 0.12 + b])));
  upper.set('polymer', [0.17, 0.155, 0.13]);
  upper.loft([[-0.05, 0.06], [-0.03, 0.094], [0.03, 0.1], [0.115, 0.088], [0.122, 0.075]].map(([z, r]) => ring(0, 0.004, z, r, r, 2.9, 16)));
  thigh.set('cloth', [0.27, 0.25, 0.18]);
  thigh.loft([[0.06, 0.11, 0.135], [-0.1, 0.118, 0.142], [-0.34, 0.128, 0.155], [-0.345, 0.118, 0.145]].map(([y, a, b]) => flatRing(0, y, -0.014, a, b, 2.5, 18)), { cap: false });
}
function aceKit({ torso, head }) {
  head.set('polymer', [0.07, 0.07, 0.08]);
  head.box(0.012, -0.012, 0.1, 0.062, 0.042, 0.126, 0.006);
  head.loft([[0.12, 0.02], [0.128, 0.022], [0.165, 0.02], [0.17, 0.016]].map(([z, r]) => ring(0.037, 0.016, z, r, r, 2, 12)));
  head.set('glow', [1.6, 0.12, 0.08]);
  head.loft([[0.1705, 0.0135], [0.172, 0.011]].map(([z, r]) => ring(0.037, 0.016, z, r, r, 2, 12)));
  torso.set('leather', [0.26, 0.2, 0.13]);
  const bar = (t) => [-0.15 + t * 0.27, 0.5 - t * 0.4, 0.165 - Math.abs(t - 0.5) * 0.06];
  for (let i = 0; i < 11; i++) {
    const [x, y, z] = bar(i / 10);
    torso.set('leather', [0.26, 0.2, 0.13]);
    torso.box(x - 0.018, y - 0.024, z - 0.012, x + 0.018, y + 0.018, z + 0.006, 0.003);
    torso.set('gunmetal', [1.8, 1.3, 0.55]);
    torso.loft([[-0.02, 0.0062], [0.018, 0.0062], [0.026, 0.0035]].map(([d, r]) => flatRing(x, y + d, z + 0.012, r, r, 2, 7)));
    torso.set('gunmetal', [1.3, 0.55, 0.3]);
    torso.loft([[0.026, 0.0036], [0.04, 0.0028], [0.048, 0.0006]].map(([d, r]) => flatRing(x, y + d, z + 0.012, r, r, 2, 7)));
  }
}
const COAT = [[-0.13, 0.215, 0.17], [-0.02, 0.198, 0.152], [0.14, 0.184, 0.136], [0.36, 0.2, 0.139], [0.5, 0.204, 0.126], [0.555, 0.165, 0.104], [0.59, 0.11, 0.088]];
function directorTorso(o) {
  const g = new Geo(6000);
  g.M = { o: [0, 0, 0], r: [1.02, 0, 0], u: [0, 1.085, 0], f: [0, 0, 1] };
  g.set('cloth', [0.62, 0.66, 0.7]);
  g.loft([[-0.05, 0.15, 0.11], [0.1, 0.152, 0.112], [0.35, 0.165, 0.118], [0.5, 0.17, 0.106], [0.565, 0.09, 0.08]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.5, 20)));
  g.set('skin', o.skin);
  g.loft([[0.54, 0.072], [0.6, 0.06], [0.7, 0.054]].map(([y, r]) => flatRing(0, y, 0, r, r * 0.95, 2.1, 14)));
  g.set('leather', [0.12, 0.1, 0.09]);
  g.loft([[0.0, 0.158], [0.004, 0.163], [0.036, 0.163], [0.04, 0.158]].map(([y, r]) => flatRing(0, y, 0, r, r * 0.74, 2.5, 20)));
  g.set('cloth', [0.36, 0.06, 0.07]);
  g.loft([[0.53, 0.016, 0], [0.5, 0.022, 0.004], [0.48, 0.013, 0.006], [0.3, 0.027, 0.022], [0.2, 0.033, 0.034], [0.165, 0.004, 0.036]].map(([y, a, x]) => ring(0, 0, 0, a, 0.005, 3, 8).map(([u, v]) => [x + u, y, 0.122 - Math.max(0, y - 0.42) * 0.25 + v])));
  g.set(...o.coat);
  const at = (y) => {
    let i = 1;
    while (i < COAT.length - 1 && y > COAT[i][0]) i++;
    const [a, b] = [COAT[i - 1], COAT[i]];
    const q = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
    return [a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q].map((v) => v * (1 + 0.018 * Math.sin(y * 52)));
  };
  const on = (a, b, t, y) => { const [c, s] = [Math.cos(t), Math.sin(t)]; return [Math.sign(c) * Math.abs(c) ** 0.8 * a, y, Math.sign(s) * Math.abs(s) ** 0.8 * b]; };
  const gap = (y) => 0.34 + Math.max(0, y) * 0.5;
  g.loft(Array.from({ length: 20 }, (_, i) => {
    const y = -0.13 + (0.72 * i) / 19;
    const [a, b] = at(y);
    const arc = (k) => Array.from({ length: 24 }, (_, j) => on(a * k, b * k, Math.PI / 2 + gap(y) + (j / 23) * (Math.PI * 2 - gap(y) * 2), y));
    return [...arc(1), ...arc(0.94).reverse()];
  }));
  g.set('cloth', mul(o.coat[1], 1.06));
  for (const s of Q) {
    const e = (y, k) => { const [a, b] = at(y); return on(a * 1.03, b * 1.05, Math.PI / 2 - s * (gap(y) + k), y); };
    const [p, q, r, t] = [e(0.26, 0), e(0.45, 0.3), e(0.565, 0.24), e(0.58, 0)];
    g.quad(...(s > 0 ? [p, q, r, t] : [t, r, q, p]), null, Array(4).fill([0, 0.2, 1]));
    g.quad(...(s > 0 ? [t, r, q, p] : [p, q, r, t]), null, Array(4).fill([0, 0.2, 1]));
    g.box(s * 0.12 - 0.045, 0.02, 0.1, s * 0.12 + 0.045, 0.12, 0.148, 0.006);
  }
  g.box(-0.145, 0.36, 0.1, -0.08, 0.42, 0.134, 0.005);
  g.set('polymer', [0.12, 0.2, 0.6]);
  g.box(-0.13, 0.4, 0.13, -0.122, 0.445, 0.138, 0.002);
  g.set('gunmetal', [0.9, 0.9, 0.92]);
  g.box(-0.108, 0.4, 0.13, -0.1, 0.46, 0.138, 0.002);
  stains(g, [[0.1, 0.25, 0.045, 0.12], [-0.12, 0.2, 0.038, 0.14], [-0.02, 0.33, 0.03, 0.1], [0.14, 0.42, 0.026, 0.07]], (x) => 0.158 - x * x * 1.4);
  return g;
}
function directorKit({ head, thigh, lower }, o) {
  thigh.set(...o.coat);
  thigh.loft([[0.07, 0.112, 0.15], [-0.1, 0.12, 0.156], [-0.36, 0.13, 0.168], [-0.365, 0.12, 0.158]].map(([y, a, b]) => flatRing(0, y, -0.016, a, b, 2.5, 18)), { cap: false });
  stains(thigh, [[0.02, -0.16, 0.035, 0.12], [-0.05, -0.26, 0.025, 0.06]], (x) => 0.146 - x * x * 2);
  head.set('cloth', o.hair);
  const R = random(5);
  for (let i = 0; i < 34; i++) {
    const a = -0.35 + R() * (Math.PI + 0.7) + Math.PI;
    const y = -0.02 + R() * 0.15;
    const [x, z] = [Math.cos(a) * 0.086, -0.015 + Math.sin(a) * 0.1];
    const l = 0.05 + R() * 0.06;
    spike(head, [x * 0.9, y, z * 0.9], [x * (1 + l * 7), y + l * (R() - 0.1), z * (1 + l * 6)], 0.016, 5);
  }
  for (let i = 0; i < 9; i++) { const x = -0.07 + i * 0.0175; spike(head, [x, 0.12, 0.03], [x * 1.6, 0.19 + 0.025 * Math.sin(i * 2.1), 0.01 - R() * 0.06], 0.017, 5); }
  head.set('cloth', [0.72, 0.86, 0.88]);
  head.loft([[-0.112, 0.05, 0.062, 0.036], [-0.1, 0.066, 0.084, 0.028], [-0.06, 0.082, 0.099, 0.017], [-0.028, 0.0875, 0.106, 0.011], [-0.024, 0.085, 0.102, 0.011]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.25, 18)));
  stains(head, [[0.02, -0.065, 0.02, 0.03], [-0.025, -0.05, 0.012, 0.02]], (x) => 0.1195 - x * x * 5);
  lower.set('leather', [0.7, 0.68, 0.6]);
  lower.loft([[0.14, 0.049], [0.145, 0.054], [0.222, 0.044], [0.228, 0.036]].map(([z, r]) => ring(0, 0, z, r, r * 1.05, 2.3, 14)));
}
function boneSaw() {
  const g = new Geo(1500);
  g.set('gunmetal', [0.95, 0.96, 1]);
  const teeth = Array.from({ length: 27 }, (_, i) => [0.1 + i * 0.0135, i % 2 ? -0.052 : -0.036]);
  g.extrude([[0.09, 0.028], [0.46, 0.012], [0.468, -0.03], ...teeth.reverse(), [0.09, -0.03]], -0.0022, 0.0022, 0.0004);
  g.set('gunmetal', [0.6, 0.6, 0.63]);
  g.box(-0.006, 0.018, 0.09, 0.006, 0.034, 0.44, 0.002);
  g.set('plank', [0.42, 0.25, 0.15]);
  g.extrude([[0.02, 0.02], [0.095, 0.036], [0.11, 0.0], [0.1, -0.04], [0.045, -0.058], [0.02, -0.04]], -0.013, 0.013, 0.004);
  stains(g, [], () => 0);
  g.set('skin', BLOOD);
  for (const s of Q) for (const [z, l] of [[0.17, 0.05], [0.26, 0.08], [0.36, 0.04]]) g.quad([s * 0.0026, 0.0, z], [s * 0.0026, 0.004, z + l], [s * 0.0026, -0.042, z + l * 0.8], [s * 0.0026, -0.044, z + 0.01], null, Array(4).fill([s, 0, 0]));
  return g;
}
function patientKit({ torso, head, thigh, lower }, o) {
  thigh.set(...o.coat);
  thigh.loft([[0.08, 0.1, 0.125], [-0.05, 0.108, 0.13], [-0.26, 0.116, 0.142], [-0.262, 0.108, 0.134]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.4, 16)), { cap: false });
  thigh.set('cloth', mul(o.coat[1], 0.7));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const [x, z] = [Math.cos(a) * 0.115, Math.sin(a) * 0.14];
    const [u, w] = [-Math.sin(a) * 0.03, Math.cos(a) * 0.03];
    thigh.quad([x - u, -0.255, z - w], [x + u, -0.255, z + w], [x * 1.04 + u * 0.2, -0.3 - 0.03 * (i % 3), z * 1.04 + w * 0.2], [x * 1.04 - u * 0.5, -0.285, z * 1.04 - w * 0.5]);
  }
  torso.set('cloth', mul(o.coat[1], 1.25));
  for (const x of [-0.12, -0.08, 0.08, 0.12]) torso.quad([x - 0.004, 0.05, 0.119 - x * x * 1.6], [x + 0.004, 0.05, 0.119 - x * x * 1.6], [x + 0.004, 0.36, 0.125 - x * x * 1.6], [x - 0.004, 0.36, 0.125 - x * x * 1.6], null, Array(4).fill([0, 0, 1]));
  head.set('cloth', [1.05, 1, 0.88]);
  for (const [y, t] of [[0.075, 0.05], [0.095, -0.03], [0.058, 0.02]]) head.loft([[-0.012, 1.045], [-0.008, 1.075], [0.01, 1.075], [0.014, 1.045]].map(([d, k]) => flatRing(0, 0, -0.006, 0.088 * k, 0.105 * k, 2.2, 18).map((p) => [p[0], y + d + p[0] * t * 6, p[2]])), { cap: false });
  if (o.eye) head.loft([[-0.02, 0.92], [-0.014, 1.06], [0.045, 1.07], [0.05, 0.95]].map(([y, k]) => ring(0, 0, 0, 0.026 * k, 0.005, 2.6, 10).map(([a, b]) => [0.036 + a, y, 0.1035 + b - (0.036 + a) * 0.2 - Math.abs(y) * 0.05])));
  head.set('skin', BLOOD);
  head.loft([[0.05, 0.4], [0.06, 1], [0.085, 0.8], [0.095, 0.2]].map(([y, k]) => ring(0, 0, 0, 0.018 * k, 0.004, 2, 8).map(([a, b]) => [-0.03 + a, y, 0.108 + b])));
  lower.set('polymer', [1.1, 1.1, 1.15]);
  lower.loft([[0.19, 0.041], [0.192, 0.044], [0.206, 0.043], [0.208, 0.04]].map(([z, r]) => ring(0, 0, z, r, r, 2, 12)));
  lower.set('cloth', [1.05, 1, 0.88]);
  lower.loft([[0.06, 0.052], [0.064, 0.056], [0.1, 0.053], [0.104, 0.048]].map(([z, r]) => ring(0, 0, z, r, r, 2.1, 12)));
}
function blindHead(o) {
  const g = new Geo(5000);
  const { snout, ear, wide, jaw } = o.skull;
  const C = o.skin;
  g.set('skin', C);
  g.loft([[-0.105, 0.04, 0.05, 0.0], [-0.06, 0.07 * wide, 0.085 + snout * 0.5, snout * 0.5], [-0.02, 0.082 * wide, 0.098 + snout * 0.5, snout * 0.5], [0.03, 0.088 * wide, 0.106 + snout * 0.2, snout * 0.2], [0.08, 0.084 * wide, 0.104, -0.008], [0.12, 0.062 * wide, 0.08, -0.014], [0.14, 0.02, 0.028, -0.014]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.2, 18)));
  g.set('skin', mul(C, 0.55));
  for (const s of Q) g.loft([-0.024, -0.01, 0.01, 0.024].map((x, i) => ring(0, 0, 0, i % 3 ? 0.013 : 0.004, 0.006, 2, 8).map(([a, b]) => [s * 0.038 * wide + x, 0.03 + a, 0.099 + snout * 0.4 - Math.abs(s * 0.038 + x) * 0.28 + b])));
  g.set('skin', mul(C, 1.2));
  for (const y of [0.052, 0.068, 0.084]) g.loft([-0.05, 0, 0.05].map((x) => ring(0, 0, 0, 0.0042 - Math.abs(x) * 0.05, 0.006, 2, 6).map(([a, b]) => [x, y + a - x * x * 4, 0.1 + snout * 0.2 - (y - 0.05) * 0.35 - x * x * 5 + b])));
  g.set('skin', [0.1, 0.025, 0.03]);
  g.box(-0.062 * wide, -0.088 - jaw * 0.4, 0.03, 0.062 * wide, -0.044, 0.088 + snout, 0.012);
  g.set('skin', mul(C, 0.86));
  g.loft([[-0.02, 0.055 * wide, 0.018], [0.05, 0.062 * wide, 0.02], [0.08 + snout, 0.046 * wide, 0.016], [0.1 + snout, 0.018, 0.008]].map(([z, a, b]) => ring(0, -0.1 - jaw, z, a, b, 2.3, 14)));
  g.set('plaster', [1.3, 1.22, 0.95]);
  const N = Math.round(9 * wide);
  for (let i = 0; i < N; i++) {
    const t = (i / (N - 1)) * 2 - 1;
    const x = t * 0.054 * wide;
    const z = 0.093 + snout - t * t * (0.03 + snout * 0.7);
    const l = 0.02 + 0.016 * Math.abs(Math.sin(i * 1.9 + 1)) + jaw * 0.35;
    spike(g, [x, -0.045, z], [x * 0.96, -0.045 - l, z + 0.004], 0.0052, 5);
    spike(g, [x * 0.94, -0.094 - jaw, z - 0.006], [x * 0.92, -0.094 - jaw + l * 0.9, z], 0.0048, 5);
  }
  if (ear) for (const s of Q) {
    for (const [k, c] of [[1, mul(C, 0.95)], [0.68, [C[0] * 0.95, C[1] * 0.45, C[2] * 0.4]]]) {
      g.set('skin', c);
      const P = [[0, -0.045, 0], [0.4, -0.06, -0.01], [1, 0.02, -0.05], [0.85, 0.085, -0.045], [0.35, 0.075, -0.012], [0, 0.05, 0]].map(([x, y, z]) => [s * (0.078 * wide + x * ear * k), 0.02 + y * k * (0.6 + ear * 5), z * 1.2 + (k < 1 ? 0.004 : 0)]);
      const mid = [s * (0.078 * wide + 0.4 * ear * k), 0.02, k < 1 ? -0.006 : -0.012];
      for (let i = 0; i < P.length; i++) {
        const [a, b] = [P[i], P[(i + 1) % P.length]];
        g.tri(mid, a, b, [[0, 0], [0.1, 0], [0, 0.1]], [0, 0, 1]);
        if (k === 1) g.tri(mid, b, a, [[0, 0], [0.1, 0], [0, 0.1]], [0, 0, -1]);
      }
    }
  }
  return g;
}
export function spines(g, list, col = [1, 0.95, 0.78]) {
  g.set('plaster', col);
  for (const [x, y, z, dx, dy, dz, r] of list) spike(g, [x, y, z], [x + dx, y + dy, z + dz], r, 6);
}
export function claws(g, len, hook = 0) {
  g.set('plaster', [0.62, 0.56, 0.42]);
  for (let k = 0; k < 4; k++) spike(g, [(k - 1.5) * 0.026, -0.012, 0.145], [(k - 1.5) * 0.034, -0.02 - hook, 0.15 + len], 0.0085, 6, [0, -hook * 0.4, 0]);
  spike(g, [0.056, -0.004, 0.08], [0.074, -0.012 - hook * 0.5, 0.08 + len * 0.6], 0.008, 6);
}
function hunterKit({ torso, thigh, shin, upper, lower, open }) {
  for (const [g, a] of [[thigh, 1], [shin, 1], [upper, 2], [lower, 2]]) fatten(g, 0.86, a);
  spines(torso, Array.from({ length: 6 }, (_, i) => [0, 0.12 + i * 0.075, -0.108, 0, 0.02, -0.05 - 0.02 * Math.sin(i * 0.6), 0.011]));
  spines(lower, [[0, 0.03, 0.01, 0, 0.05, -0.06, 0.011]]);
  claws(open, 0.09, 0.03);
}
function pouncerKit({ torso, thigh, shin, upper, lower, open }, o) {
  fatten(thigh, 1.22, 1);
  fatten(shin, 1.05, 1);
  fatten(upper, 1.08, 2);
  torso.set('skin', mul(o.skin, 0.8));
  blob(torso, 0, 0.46, -0.075, 0.15, 0.13, 0.09, 14);
  for (const s of Q) blob(torso, s * 0.14, 0.52, -0.04, 0.07, 0.07, 0.075, 12);
  spines(torso, [...Array.from({ length: 8 }, (_, i) => [0, 0.1 + i * 0.066, -0.12 - 0.04 * Math.sin(i * 0.5), 0, 0.045, -0.09 - 0.05 * Math.sin(i * 0.45), 0.015]), ...Q.flatMap((s) => [0.4, 0.52].map((y) => [s * 0.11, y, -0.12, s * 0.05, 0.05, -0.08, 0.012]))]);
  spines(lower, [[0, 0.035, 0.005, 0, 0.07, -0.1, 0.014], [0, 0.045, 0.06, 0, 0.05, -0.03, 0.01]]);
  spines(shin, [[0, -0.02, -0.06, 0, 0.03, -0.07, 0.012]]);
  claws(open, 0.12, 0.045);
}
function lurkerTorso(o) {
  const g = new Geo(6000);
  g.M = { o: [0, 0, 0], r: [1.02, 0, 0], u: [0, 1.085, 0], f: [0, 0, 1] };
  g.set('skin', o.skin);
  g.loft([[-0.14, 0.09, 0.07, 0], [-0.1, 0.16, 0.13, 0.02], [0.0, 0.215, 0.195, 0.045], [0.12, 0.225, 0.21, 0.045], [0.26, 0.215, 0.175, 0.015], [0.4, 0.228, 0.155, -0.012], [0.5, 0.215, 0.145, -0.03], [0.565, 0.15, 0.115, -0.03], [0.6, 0.09, 0.08, -0.015], [0.7, 0.06, 0.06, 0]].map(([y, a, b, z]) => flatRing(0, y, z, a * (1 + 0.012 * Math.sin(y * 60)), b, 2.3, 22)));
  g.set('skin', mul(o.skin, 0.62));
  for (const [y, a, z] of [[0.035, 0.16, 0.235], [0.19, 0.15, 0.225]]) g.loft([-1, -0.5, 0, 0.5, 1].map((t) => ring(0, 0, 0, 0.007 * (1.2 - t * t), 0.008, 2, 6).map(([u, v]) => [t * a, y + u - t * t * 0.02, z - t * t * 0.055 + v])));
  g.set('skin', [0.5, 0.09, 0.08]);
  g.loft([[0.3, 0.004], [0.315, 0.02], [0.38, 0.026], [0.43, 0.01], [0.44, 0.002]].map(([y, a]) => ring(0, 0, 0, a, 0.006, 2, 8).map(([u, v]) => [0.08 + u + (y - 0.36) * 0.4, y, 0.152 + v])));
  return g;
}
function lurkerKit({ torso, thigh, shin, upper, lower, open }) {
  for (const [g, a, k] of [[thigh, 1, 1.35], [shin, 1, 1.25], [upper, 2, 1.32], [lower, 2, 1.3]]) fatten(g, k, a);
  for (const [x, y, z, r, l] of [[-0.12, 0.6, -0.08, 0.034, [-0.3, 0.9, -0.3]], [-0.17, 0.55, -0.03, 0.024, [-0.7, 0.7, 0]], [0.13, 0.57, -0.1, 0.028, [0.4, 0.85, -0.4]], [0.02, 0.5, -0.185, 0.036, [0, 0.6, -0.8]], [0.1, 0.4, -0.18, 0.026, [0.2, 0.4, -0.9]], [-0.09, 0.34, -0.185, 0.03, [-0.1, 0.4, -0.9]], [-0.03, 0.22, -0.19, 0.022, [0, 0.3, -0.95]]]) shroom(torso, x, y, z, r, l);
  open.set('plaster', [0.7, 0.62, 0.45]);
  for (const x of [-0.022, 0.022]) spike(open, [x, 0, 0.08], [x * 1.5, -0.13, 0.27], 0.017, 7, [0, 0.03, 0.05]);
}
const cloth = (c) => ['cloth', c];
const SK = { hunter: [0.5, 1.12, 1.42], pouncer: [0.58, 0.98, 1.0], lurker: [0.34, 0.82, 1.06], patient: [0.9, 1.12, 1.25] };
const sewer = (skin, more) => ({ coat: ['skin', skin], pants: ['skin', mul(skin, 0.86)], skin, hat: [0.2, 0.2, 0.16], hair: [0.2, 0.2, 0.16], bare: true, noBand: true, head: 'own', ...more });
export const CITY_OUTFITS = {
  elite: [{ coat: cloth([0.17, 0.19, 0.22]), pants: cloth([0.12, 0.13, 0.155]), vest: [0.085, 0.09, 0.1], head: 'helmet', hat: [0.1, 0.105, 0.12], hair: [0.06, 0.06, 0.06], elite: true, kit: eliteKit }],
  commander: [{ coat: cloth([0.34, 0.31, 0.22]), pants: cloth([0.22, 0.2, 0.15]), vest: [0.17, 0.15, 0.12], head: 'beret', makeHat: beret, hat: [0.72, 0.08, 0.09], hair: [0.2, 0.17, 0.15], noBand: true, kit: commanderKit }],
  sniperboss: [{ coat: cloth([0.32, 0.35, 0.4]), pants: cloth([0.22, 0.24, 0.27]), vest: [0.15, 0.165, 0.18], head: 'hood', hat: [0.5, 0.58, 0.36], hair: [0.1, 0.1, 0.1], cape: true, noBand: true, kit: aceKit }],
  director: [{ coat: cloth([1.25, 1.22, 1.12]), pants: cloth([0.24, 0.23, 0.22]), skin: [0.98, 1.02, 1.04], head: 'mad', hat: [0.8, 0.8, 0.78], hair: [1.15, 1.15, 1.12], noBand: true, hem: true, body: directorTorso, tool: boneSaw, kit: directorKit }],
  patient: [0, 1].map((n) => ({ coat: cloth([0.62, 0.78, 0.9]), pants: ['skin', SK.patient], skin: SK.patient, head: 'dead', hat: [0.2, 0.2, 0.16], hair: [0.2, 0.2, 0.18], torn: true, barefoot: true, noBand: true, eye: n === 0, kit: patientKit })),
  sewerhunter: [sewer(SK.hunter, { skull: { snout: 0.015, ear: 0.13, wide: 0.92, jaw: 0.02 }, kit: hunterKit })],
  sewerpouncer: [sewer(SK.pouncer, { skull: { snout: 0.085, ear: 0, wide: 1, jaw: 0.03 }, kit: pouncerKit })],
  sewerlurker: [sewer(SK.lurker, { skull: { snout: 0.02, ear: 0, wide: 1.3, jaw: 0.012 }, body: lurkerTorso, kit: lurkerKit })],
};
export const ownHead = (o) => [blindHead(o), new Geo(1)];
const BIG = {
  mutant: { skin: [0.46, 1.02, 0.86], dark: [0.24, 0.55, 0.45], raw: [0.62, 0.2, 0.17], plate: [0.42, 0.44, 0.34], eye: [1.7, 0.2, 0.12], fang: 0.05, plates: true },
  sewerboss: { skin: [0.36, 0.9, 0.98], dark: [0.17, 0.44, 0.46], raw: [0.42, 0.16, 0.2], plate: [0.26, 0.33, 0.3], eye: [1.2, 1.5, 0.35], fang: 0.075, slime: true },
};
export const buildBig = (kind, { up, low }) => {
  const C = BIG[kind];
  const R = random(kind.length * 31);
  const z = (list, x = 0, p = 2.2, n = 20) => list.map(([d, y, a, b]) => ring(x, y, d, a, b, p, n));
  const body = new Geo(9000).set('skin', C.skin);
  body.loft(z([[-0.86, 0.04, 0.05, 0.06], [-0.8, 0.03, 0.17, 0.18], [-0.62, 0.01, 0.28, 0.29], [-0.4, -0.01, 0.31, 0.32], [-0.12, 0, 0.36, 0.37], [0.18, 0.04, 0.44, 0.42], [0.42, 0.1, 0.43, 0.42], [0.62, 0.16, 0.3, 0.32], [0.8, 0.2, 0.2, 0.22], [0.9, 0.2, 0.15, 0.17]]));
  body.set('skin', C.dark);
  for (const s of Q) {
    for (let i = 0; i < 6; i++) body.loft(z([[-0.02, 0, 0.007, 0.16], [0.012, 0, 0.012, 0.18]].map(([d, y, a, b]) => [d - 0.42 + i * 0.09, y - 0.02, a, b]), s * (0.305 + i * 0.012), 2, 10));
  }
  body.set('skin', C.skin.map((c) => c * 1.12));
  for (const s of Q) blob(body, s * 0.32, 0.22, 0.36, 0.17, 0.2, 0.2, 14);
  body.set('skin', C.raw);
  for (const [x, y, d, r] of [[0.33, 0.12, -0.1, 0.07], [-0.3, 0.2, -0.3, 0.06], [-0.42, 0.05, 0.3, 0.06]]) blob(body, x, y, d, r * 0.5, r, r * 1.4, 10);
  if (C.plates) {
    for (let i = 0; i < 8; i++) {
      const d = -0.72 + i * 0.17;
      const h = 0.33 + 0.16 * Math.sin(Math.min(1, (i + 1) / 6) * 1.6) - Math.max(0, i - 6) * 0.04;
      body.set('plaster', mul(C.plate, 1 + (i % 2) * 0.2));
      body.loft([[-0.02, 0.1, 0.03], [0.02, 0.19, 0.05], [0.13, 0.17, 0.045], [0.2, 0.06, 0.02]].map(([q, a, b]) => ring(0, h - q * 0.15, d + q, a, b, 2.6, 12)));
      if (i > 0) spike(body, [0, h + 0.02, d + 0.1], [0, h + 0.15 + 0.05 * Math.sin(i), d - 0.02], 0.03, 6);
      for (const s of Q) if (i > 2 && i < 7) spike(body, [s * 0.2, h - 0.03, d + 0.08], [s * 0.3, h + 0.07, d - 0.02], 0.022, 6);
    }
    body.set('skin', [0.6, 0.62, 0.42]);
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; const r = 0.03 + R() * 0.03; blob(body, s * (0.33 + R() * 0.05), -0.1 + R() * 0.3, -0.5 + R() * 0.8, r, r, r, 8); }
  }
  if (C.slime) {
    for (let i = 0; i < 16; i++) {
      const d = -0.6 + R() * 1.1;
      const a = Math.PI / 2 + (R() - 0.5) * 1.7;
      const [rx, ry] = [0.34 + Math.max(0, d) * 0.12, 0.35 + Math.max(0, d) * 0.22];
      shroom(body, Math.cos(a) * rx, Math.sin(a) * ry, d, 0.03 + R() * 0.045, [Math.cos(a) * 0.9, Math.sin(a), -0.2]);
    }
    for (let i = 0; i < 46; i++) {
      const d = -0.7 + R() * 1.25;
      const a = -0.35 + R() * (Math.PI + 0.7);
      const [rx, ry] = [0.36 + Math.max(0, d) * 0.12, 0.37 + Math.max(0, d) * 0.15];
      const p = [Math.cos(a) * rx, Math.sin(a) * ry + 0.02, d];
      const l = 0.12 + R() * 0.22;
      const w = 0.012 + R() * 0.012;
      body.set('cloth', mul([0.16, 0.3, 0.15], 0.6 + R() * 0.9));
      const s = Math.sign(p[0]) || 1;
      const low1 = [p[0] + s * 0.05, p[1] - l, d];
      body.quad([p[0], p[1], d - w], [p[0], p[1], d + w], [low1[0], low1[1], d + w * 0.4], [low1[0], low1[1], d - w * 0.4], null, Array(4).fill([s, 0.2, 0]));
      body.quad([low1[0], low1[1], d - w * 0.4], [low1[0], low1[1], d + w * 0.4], [p[0], p[1], d + w], [p[0], p[1], d - w], null, Array(4).fill([s, 0.2, 0]));
    }
    body.set('rust', [0.7, 0.5, 0.4]);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const [x, y] = [Math.cos(a) * 0.33, Math.sin(a) * 0.35 - 0.01];
      body.box(x - 0.022, y - 0.022, -0.36 + (i % 2) * 0.02, x + 0.022, y + 0.022, -0.33 + (i % 2) * 0.02, 0.006);
    }
  }
  const head = new Geo(6000).set('skin', C.skin);
  head.loft(z([[-0.16, 0.02, 0.14, 0.15], [-0.08, 0.04, 0.2, 0.19], [0.03, 0.045, 0.2, 0.18], [0.12, 0.02, 0.17, 0.135], [0.22, -0.01, 0.135, 0.09], [0.31, -0.03, 0.105, 0.062], [0.35, -0.035, 0.06, 0.035]]));
  head.set('plaster', C.plate);
  head.loft(z([[-0.14, 0.15, 0.08, 0.03], [-0.06, 0.2, 0.15, 0.04], [0.06, 0.19, 0.15, 0.042], [0.14, 0.13, 0.09, 0.028]], 0, 2.5, 14));
  head.set('skin', mul(C.dark, 0.9));
  for (const s of Q) head.loft([[0.03, 0.115, 0.17], [0.07, 0.135, 0.172], [0.13, 0.13, 0.14], [0.165, 0.1, 0.1]].map(([x, y, d]) => ring(0, 0, 0, 0.02, 0.026, 2.2, 8).map(([p, q]) => [s * x + p * 0.4, y + p, d + q])));
  head.set('glow', C.eye);
  for (const s of Q) for (const [x, y, d, r] of C.slime ? [[0.07, 0.095, 0.195, 0.017], [0.108, 0.082, 0.18, 0.013], [0.137, 0.055, 0.165, 0.01]] : [[0.083, 0.092, 0.192, 0.019]]) blob(head, s * x, y, d, r, r * 0.8, r, 8);
  head.set('skin', [0.06, 0.02, 0.02]);
  for (const s of Q) head.box(s * 0.025 - 0.01, -0.012, 0.335, s * 0.025 + 0.01, 0.004, 0.352, 0.003);
  head.set('skin', C.raw);
  head.box(-0.1, -0.095, 0.12, 0.1, -0.08, 0.32, 0.006);
  head.set('plaster', [1.25, 1.12, 0.82]);
  for (let i = 0; i < 11; i++) {
    const t = i / 5 - 1;
    const p = [t * 0.098, -0.088, 0.315 - t * t * 0.13];
    const l = C.fang * (0.55 + 0.6 * Math.abs(Math.sin(i * 1.7 + 0.5)));
    spike(head, p, [p[0] * 1.05, p[1] - l, p[2] + 0.012], 0.0125, 6);
  }
  head.set('skin', C.dark);
  for (const s of Q) for (let i = 0; i < 4; i++) spike(head, [s * 0.15, 0.08 - i * 0.05, -0.05], [s * (0.24 + 0.02 * (i % 2)), 0.1 - i * 0.055, -0.15], 0.018, 5);
  const jaw = new Geo(2500).set('skin', mul(C.skin, 0.85));
  jaw.loft(z([[-0.05, 0, 0.12, 0.045], [0.06, -0.012, 0.115, 0.045], [0.17, -0.014, 0.09, 0.036], [0.215, -0.008, 0.045, 0.02]], 0, 2.4, 16));
  jaw.set('skin', C.raw);
  jaw.loft(z([[0, 0.03, 0.06, 0.012], [0.12, 0.034, 0.055, 0.013], [0.19, 0.036, 0.03, 0.008]], 0, 2.4, 10));
  jaw.set('plaster', [1.25, 1.12, 0.82]);
  for (let i = 0; i < 9; i++) {
    const t = i / 4 - 1;
    const p = [t * 0.088, 0.02, 0.19 - t * t * 0.11];
    spike(jaw, p, [p[0] * 1.08, 0.02 + C.fang * (0.7 + 0.5 * Math.abs(Math.sin(i * 2.1))), p[2] + 0.015], 0.0125, 6);
  }
  const leg = (prof, len, col) => {
    const g = new Geo(2500).set('skin', col);
    g.loft(prof.map(([t, a, b, o = 0]) => ring(0, 0, 0, a, b, 2.3, 14).map(([p, q]) => [p, -len * t, q + o])));
    return g;
  };
  const thigh = leg([[-0.35, 0.05, 0.09], [-0.2, 0.12, 0.17], [0.1, 0.15, 0.185], [0.6, 0.11, 0.13], [1.05, 0.085, 0.1]], up, C.skin);
  const shin = leg([[-0.1, 0.085, 0.1], [0.25, 0.105, 0.115], [0.65, 0.085, 0.09], [0.92, 0.085, 0.09]], low, mul(C.skin, 0.85));
  thigh.set('skin', C.dark);
  for (const a of [0.3, 1.3, 2.4, 3.8]) thigh.loft([0.1, 0.5, 0.95].map((t) => flatRing(Math.cos(a) * (0.15 - t * 0.06), -up * t, Math.sin(a) * (0.18 - t * 0.075), 0.008, 0.008, 2, 6)));
  shin.set('plaster', C.plate);
  shin.loft([[0.03, 0.05, 0.02], [0, 0.085, 0.035], [-0.14, 0.075, 0.034], [-0.2, 0.03, 0.014]].map(([y, a, b]) => flatRing(0, y, 0.085, a, b, 2.6, 12)));
  spike(shin, [0, -0.02, -0.09], [0, 0.05, -0.21], 0.026, 6);
  shin.set('skin', C.dark);
  shin.loft([[-0.09, 0.07, 0.035], [-0.05, 0.1, 0.05], [0.08, 0.125, 0.055], [0.16, 0.11, 0.045], [0.19, 0.07, 0.028]].map(([d, a, b]) => ring(0, -low + b, d, a, b, 2.6, 14)));
  shin.set('plaster', [0.5, 0.44, 0.32]);
  for (let i = -2; i <= 2; i++) spike(shin, [i * 0.046, -low + 0.05, 0.15 - Math.abs(i) * 0.012], [i * 0.056, -low + 0.004, 0.33 - Math.abs(i) * 0.02], 0.02, 6, [0, 0.03, 0]);
  const tail = new Geo(900).set('skin', C.dark);
  tail.loft(z([[0, 0, 0.09, 0.08], [0.16, 0, 0.06, 0.055], [0.34, 0.01, 0.03, 0.03], [0.46, 0.02, 0.008, 0.008]], 0, 2, 10));
  if (C.plates) spines(tail, [[0, 0.02, 0.3, 0, 0.07, 0.06, 0.014], [0, 0.02, 0.4, 0, 0.05, 0.07, 0.012]], C.plate);
  return { body, head, jaw, thigh, shin, tail };
};
