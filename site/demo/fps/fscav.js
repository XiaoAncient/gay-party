
import { Geo, ring, flatRing } from './fshape.js';
const Q = [-1, 1];
const mul = (c, k) => c.map((v) => v * k);
const SKIN = [0.92, 0.84, 0.8];
const rnd = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const pt = (a, b, p, t, y, z = 0) => {
  const [c, s] = [Math.cos(t), Math.sin(t)];
  return [Math.sign(c) * Math.abs(c) ** (2 / p) * a, y, z + Math.sign(s) * Math.abs(s) ** (2 / p) * b];
};
function cord(g, pts, r = 0.006) {
  if (Geo.lod > 1 && r < 0.004) return;
  const N = r < 0.003 || Geo.lod > 1 ? 3 : 5;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const d = [0, 1, 2].map((k) => b[k] - a[k]);
    const l = Math.hypot(...d) || 1;
    const f = d.map((v) => v / l);
    const up = Math.abs(f[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
    let s = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
    const sl = Math.hypot(...s);
    s = s.map((v) => v / sl);
    const u = [f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0]];
    const at = (p) => Array.from({ length: N }, (_, j) => {
      const t = (j / N) * Math.PI * 2;
      return [0, 1, 2].map((k) => p[k] + (s[k] * Math.cos(t) + u[k] * Math.sin(t)) * r);
    });
    g.loft([at(a), at(b)]);
  }
}
const ON = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-5);
function flap(g, a, b, c, d, z = false) {
  const p = ON(a, d) ? [a, b, c] : [a, b, c, d];
  const [e, f] = [b.map((v, i) => v - a[i]), p.at(-1).map((v, i) => v - a[i])];
  let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const l = Math.hypot(...n);
  if (l < 1e-9) return;
  const out = p.reduce((t, q) => t + n[0] * q[0] + (z ? n[1] * q[1] : n[2] * q[2]), 0) < 0 ? -1 : 1;
  n = n.map((v) => (v / l) * out);
  if (out < 0) p.reverse();
  if (p.length === 3) g.tri(...p, [[0, 0], [0.1, 0], [0.1, -0.1]], n);
  else g.quad(...p, null, [n, n, n, n]);
}
function tatter(g, n, at, len, seed) {
  const R = rnd(seed);
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 1.12) / n].map((t) => t * Math.PI * 2);
    const [a, b] = [at(t0), at(t1)];
    const l = len * (0.35 + R() * 0.9);
    const m = 0.25 + R() * 0.5;
    const low = (k, d) => [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * k + (q === 1 ? -d : 0));
    flap(g, a, b, low(Math.min(0.95, m + 0.28), l * (0.6 + R() * 0.4)), low(Math.max(0.05, m - 0.28), l));
  }
}
function patch(g, at, col, thread = [0.85, 0.76, 0.56]) {
  const lift = (u, v, h) => { const [p, n] = at(u, v); return p.map((c, k) => c + n[k] * h); };
  g.set('cloth', col);
  const K = Geo.lod > 1 ? [0, 1] : [0, 0.34, 0.67, 1];
  const wob = (u, v) => [u + 0.05 * Math.sin(v * 7 + 1), v + 0.06 * Math.sin(u * 6)];
  for (let i = 0; i + 1 < K.length; i++) for (let j = 0; j + 1 < K.length; j++) flap(g, ...[[K[i], K[j]], [K[i + 1], K[j]], [K[i + 1], K[j + 1]], [K[i], K[j + 1]]].map(([u, v]) => lift(...wob(u, v), 0.005)));
  g.set('cloth', thread);
  for (let i = 0; i < 4; i++) {
    const k = 0.12 + i * 0.25;
    for (const [u0, v0, u1, v1] of [[k, -0.07, k + 0.03, 0.09], [k, 0.91, k + 0.03, 1.07], [-0.07, k, 0.09, k + 0.03], [0.91, k, 1.07, k + 0.03]]) cord(g, [lift(...wob(u0, v0), 0.006), lift(...wob(u1, v1), 0.006)], 0.0016);
  }
}
const COAT = [[-0.15, 0.205, 0.158], [-0.06, 0.196, 0.15], [0.05, 0.178, 0.133], [0.2, 0.18, 0.132], [0.38, 0.198, 0.138], [0.5, 0.203, 0.126], [0.555, 0.165, 0.104], [0.59, 0.11, 0.088]];
function coatAt(y) {
  let i = 1;
  while (i < COAT.length - 1 && y > COAT[i][0]) i++;
  const [a, b] = [COAT[i - 1], COAT[i]];
  const q = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
  const w = 1 + 0.025 * Math.sin(y * 48) + 0.018 * Math.sin(y * 83 + 1);
  return [a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q].map((v) => v * w);
}
const onCoat = (t, y) => {
  const [a, b] = coatAt(y);
  const p = pt(a, b, 2.5, t, y);
  const n = [p[0] / a / a, 0, p[2] / b / b];
  const l = Math.hypot(...n);
  return [p, n.map((v) => v / l)];
};
const coatPatch = (g, t, y, w, h, col) => patch(g, (u, v) => onCoat(t - (u - 0.5) * w, y + v * h), col);
export function scavTorso(o, back) {
  const g = new Geo(12000);
  g.M = { o: [0, 0, 0], r: [1.02, 0, 0], u: [0, 1.085, 0], f: [0, 0, 1] };
  g.set('cloth', o.shirt);
  g.loft([[-0.05, 0.15, 0.11], [0.1, 0.155, 0.116], [0.35, 0.165, 0.118], [0.5, 0.17, 0.106], [0.56, 0.1, 0.082]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.5, 20)));
  g.set('skin', SKIN);
  g.loft([[0.5, 0.075], [0.6, 0.062], [0.7, 0.056]].map(([y, r]) => flatRing(0, y, 0.0, r, r * 0.95, 2.1, 14)));
  g.set('polymer', [0.55, 0.5, 0.42]);
  for (const y of [0.16, 0.25, 0.34, 0.43]) g.box(-0.006, y, 0.11, 0.006, y + 0.011, 0.124, 0.003);
  g.set(...o.coat);
  const N = 26;
  const open = (y) => 0.2 + Math.max(0, y) * 0.55 + (y < 0 ? -y * 1.1 : 0);
  g.loft(Array.from({ length: 25 }, (_, i) => {
    const y = -0.15 + (0.74 * i) / 24;
    const [a, b] = coatAt(y);
    const gap = open(y);
    const arc = (k) => Array.from({ length: N }, (_, j) => pt(a * k, b * k, 2.5, Math.PI / 2 + gap + (j / (N - 1)) * (Math.PI * 2 - gap * 1.8), y));
    return [...arc(1), ...arc(0.93).reverse()];
  }));
  g.set(o.coat[0], mul(o.coat[1], 1.22));
  for (const s of Q) {
    const e = (y) => { const [a, b] = coatAt(y); return pt(a * 1.03, b * 1.04, 2.5, Math.PI / 2 - s * open(y), y); };
    const [p, q, r] = [e(0.3), e(0.46), e(0.565)];
    flap(g, p, [q[0] + s * 0.045, 0.43, q[2]], [r[0] + s * 0.05, 0.55, r[2] + 0.012], [r[0] - s * 0.01, 0.585, r[2] + 0.014]);
  }
  g.set('polymer', [0.16, 0.13, 0.1]);
  for (const y of [0.04, 0.2, 0.28]) { const [p] = onCoat(Math.PI / 2 + open(y) + 0.09, y); g.box(p[0] - 0.008, y - 0.008, p[2] - 0.004, p[0] + 0.008, y + 0.008, p[2] + 0.006, 0.003); }
  g.set(o.coat[0], mul(o.coat[1], 0.82));
  tatter(g, 17, (t) => { const [a, b] = coatAt(-0.145); return pt(a * 0.99, b * 0.99, 2.5, t + 1.9, -0.143); }, 0.085, o.seed);
  const [P1, P2, P3] = o.patch;
  coatPatch(g, 0.72, 0.29, 0.42, 0.1, P1);
  coatPatch(g, 2.55, 0.02, 0.4, 0.12, P2);
  coatPatch(g, 4.4, 0.27, 0.5, 0.13, P3);
  coatPatch(g, 5.4, -0.02, 0.4, 0.1, P1);
  const D = rnd(o.seed + 99);
  for (let i = 0; i < 9; i++) {
    const t = D() * Math.PI * 2;
    const y = -0.13 + D() ** 2 * 0.22;
    const [w, h] = [0.1 + D() * 0.22, 0.02 + D() * 0.04];
    g.set('cloth', mul(o.coat[1], 0.62));
    const rim = Array.from({ length: 9 }, (_, j) => { const a = (j / 9) * Math.PI * 2; const k = 0.65 + D() * 0.5; const [p, n] = onCoat(t + Math.cos(a) * w * k, y + Math.sin(a) * h * k); return p.map((c, q) => c + n[q] * 0.0025); });
    const [mp, mn] = onCoat(t, y);
    const mid = mp.map((c, q) => c + mn[q] * 0.003);
    for (let j = 0; j < 9; j += 1) flap(g, mid, rim[j], rim[(j + 1) % 9], mid);
  }
  g.set('sack', [1.0, 0.86, 0.6]);
  for (const [y, w] of [[0.045, 0.02], [0.062, -0.016]]) cord(g, Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * Math.PI * 2; const [p, n] = onCoat(t, y + Math.sin(t) * w); return p.map((c, k) => c + n[k] * 0.004); }), 0.0075);
  g.box(0.02, 0.03, 0.128, 0.05, 0.072, 0.158, 0.01);
  cord(g, [[0.03, 0.04, 0.15], [0.02, -0.04, 0.166], [0.028, -0.12, 0.168]], 0.0065);
  cord(g, [[0.042, 0.04, 0.15], [0.062, -0.02, 0.165], [0.066, -0.075, 0.168]], 0.0065);
  g.set('cloth', o.scarf);
  for (const [y, r, x] of [[0.555, 0.098, 0.004], [0.59, 0.09, -0.005]]) g.loft([[-0.022, 0.86], [-0.012, 1.04], [0.004, 1.1], [0.018, 1.02], [0.026, 0.84]].map(([d, k], i) => Array.from({ length: 18 }, (_, j) => { const t = (j / 18) * Math.PI * 2; const w = 1 + 0.05 * Math.sin(t * 5 + i + o.seed); return [x + Math.cos(t) * r * k * w, y + d + Math.sin(t) * -0.018, 0.012 + Math.sin(t) * r * 0.98 * k * w]; })));
  g.loft([[0.56, 0.026, 0.115], [0.48, 0.034, 0.143], [0.38, 0.038, 0.148], [0.3, 0.036, 0.145]].map(([y, a, z], i) => flatRing(-0.055 - i * 0.004, y, z, a, 0.008, 3, 10)));
  g.set('cloth', mul(o.scarf, 0.75));
  for (let i = 0; i < 5; i++) flap(g, [-0.1 + i * 0.015, 0.302, 0.146], [-0.09 + i * 0.015, 0.302, 0.146], [-0.092 + i * 0.015, 0.265 - (i % 3) * 0.012, 0.15], [-0.097 + i * 0.015, 0.27 - (i % 2) * 0.014, 0.15]);
  const strap = [[-0.13, 0.565, 0.05], [-0.1, 0.5, 0.122], [-0.03, 0.38, 0.146], [0.05, 0.25, 0.146], [0.12, 0.14, 0.125], [0.19, 0.03, 0.04]];
  g.set('leather', [0.36, 0.25, 0.16]);
  for (let i = 0; i + 1 < strap.length; i++) { const [a, b] = [strap[i], strap[i + 1]]; flap(g, [a[0] - 0.014, a[1] - 0.012, a[2] + 0.008], [a[0] + 0.014, a[1] + 0.012, a[2] + 0.008], [b[0] + 0.014, b[1] + 0.012, b[2] + 0.008], [b[0] - 0.014, b[1] - 0.012, b[2] + 0.008]); }
  cord(g, [[-0.13, 0.565, 0.05], [-0.09, 0.57, -0.09], [0.04, 0.35, -0.146], [0.16, 0.14, -0.1], [0.2, 0.04, -0.03]], 0.01);
  g.set('sack', o.bag);
  g.loft([[-0.15, 0.5], [-0.135, 0.85], [-0.07, 1.05], [0.0, 0.95], [0.03, 0.7], [0.045, 0.8]].map(([y, k], i) => flatRing(0.232 + 0.006 * Math.sin(i * 2), y, -0.01, 0.046 * k, 0.088 * k, 2.6, 14)));
  g.set('cloth', mul(P2, 1.1));
  g.box(0.272, -0.1, -0.045, 0.284, -0.04, 0.02, 0.004);
  if (o.plate) {
    g.set('rust', [0.95, 0.85, 0.75]);
    g.box(-0.115, 0.17, 0.146, 0.1, 0.4, 0.156, 0.004);
    g.set('gunmetal', [0.8, 0.76, 0.7]);
    for (const [x, y] of [[-0.1, 0.185], [0.085, 0.185], [-0.1, 0.385], [0.085, 0.385]]) g.box(x - 0.007, y - 0.007, 0.154, x + 0.007, y + 0.007, 0.161, 0.003);
    g.set('plaster', [0.95, 0.72, 0.16]);
    for (const [x0, y0, x1, y1] of [[-0.08, 0.27, 0.03, 0.29], [-0.08, 0.235, -0.01, 0.252]]) g.box(x0, y0, 0.154, x1, y1, 0.158, 0);
    g.set('sack', [1.0, 0.86, 0.6]);
    for (const s of Q) { cord(g, [[s * 0.09, 0.385, 0.158], [s * 0.12, 0.5, 0.13], [s * 0.125, 0.575, 0.02]], 0.006); cord(g, [[s * 0.092, 0.2, 0.158], [s * 0.165, 0.21, 0.1], [s * 0.19, 0.21, 0]], 0.006); }
  }
  if (back) {
    g.set('sack', mul(o.bag, 0.92));
    g.loft([[0.02, 0.45], [0.04, 0.85], [0.14, 1.08], [0.3, 1.0], [0.42, 0.86], [0.49, 0.5], [0.52, 0.32], [0.56, 0.5]].map(([y, k], i) => flatRing(0.012 * Math.sin(i * 1.7), y, -0.235, 0.165 * k * (1 + 0.04 * Math.sin(i * 3)), 0.105 * k, 2.3, 18)));
    g.set('sack', [1.1, 0.95, 0.66]);
    for (const y of [0.15, 0.33]) cord(g, Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return pt(0.178, 0.115, 2.3, t, y + 0.012 * Math.sin(t * 2), -0.235); }), 0.007);
    cord(g, Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * Math.PI * 2; return pt(0.058, 0.04, 2, t, 0.52, -0.235); }), 0.008);
    g.set('cloth', o.scarf);
    g.loft([-0.23, -0.225, -0.08, 0.08, 0.225, 0.23].map((x, i) => ring(0, 0, 0, i % 5 ? 0.056 : 0.036, i % 5 ? 0.052 : 0.034, 2, 14).map(([a, b]) => [x, 0.565 + a + Math.abs(x) * -0.08, -0.2 + b])));
    g.set('gunmetal', [0.42, 0.4, 0.38]);
    g.loft([[0.08, 0.045], [0.082, 0.062], [0.15, 0.066], [0.152, 0.058], [0.1, 0.052]].map(([y, r]) => flatRing(-0.19, y, -0.27, r, r, 2, 14)));
    cord(g, [[-0.19, 0.15, -0.21], [-0.185, 0.24, -0.23], [-0.17, 0.33, -0.23]], 0.005);
  } else {
    g.set('cloth', mul(o.scarf, 0.85));
    const at = (t, y, k) => { const [p, n] = onCoat(t, y); return p.map((c, q) => c + n[q] * k); };
    const T = Array.from({ length: 11 }, (_, i) => Math.PI * 0.98 + (i / 10) * Math.PI * 1.04);
    const Y = [0.565, 0.5, 0.4, 0.3, 0.2];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) flap(g, ...[[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => at(T[a], Y[b] - (b === 4 ? 0.05 * Math.abs(Math.sin(a * 2.1)) : 0), 0.014 + b * 0.008 + 0.01 * Math.sin(a * 2.4 + b))));
  }
  return g;
}
export function scavHat(face, o) {
  const R = rnd(o.seed * 7 + 5);
  const none = new Geo(1);
  const tufts = (g, n, y0, y1, len, from = 0, to = Math.PI * 2, r = 0.09) => {
    for (let i = 0; i < n; i++) {
      const t = from + ((i + R() * 0.7) / n) * (to - from);
      const y = y0 + R() * (y1 - y0);
      const k = r * Math.sqrt(Math.max(0.15, 1 - ((y - 0.03) / 0.13) ** 2));
      const p = [Math.cos(t) * k, y, -0.012 + Math.sin(t) * k * 1.12];
      const l = len * (0.6 + R() * 0.8);
      g.set('cloth', mul(o.hair, 0.8 + R() * 0.7));
      const [u, w] = [-Math.sin(t) * 0.019, Math.cos(t) * 0.019];
      const up = y > 0.115;
      const off = (k2, d) => [p[0] * k2 + (R() - 0.5) * 0.012, p[1] - d, -0.012 + (p[2] + 0.012) * k2];
      const m = off(up ? 1.22 : 1.12, up ? -l * 0.14 : l * 0.4);
      const e = off(up ? 1.42 : 1.16, up ? l * 0.22 : l);
      flap(g, [p[0] - u, y, p[2] - w], [p[0] + u, y, p[2] + w], [m[0] + u * 0.85, m[1], m[2] + w * 0.85], [m[0] - u * 0.85, m[1] - 0.004, m[2] - w * 0.85]);
      flap(g, [m[0] - u * 0.85, m[1] - 0.004, m[2] - w * 0.85], [m[0] + u * 0.85, m[1], m[2] + w * 0.85], [e[0] + u * 0.25, e[1], e[2] + w * 0.25], [e[0] - u * 0.25, e[1] - 0.008, e[2] - w * 0.25]);
    }
  };
  face.set('skin', [0.42, 0.35, 0.31]);
  for (const [x, y, a, b] of [[0.052, -0.02, 0.014, 0.01], [-0.045, 0.058, 0.02, 0.008], [-0.058, -0.03, 0.01, 0.014]]) face.loft([-1, -0.4, 0.5, 1].map((t) => ring(0, 0, 0, Math.sqrt(1.03 - t * t) * b, 0.004, 2.4, 8).map(([p, q]) => [x + t * a, y + p + t * 0.004, 0.1005 - (x + t * a) ** 2 * 6.5 + q])));
  if (o.head !== 'wrap') {
    for (let i = 0; i < 44; i++) {
      const t = ((i % 22) / 21 - 0.5) * 2;
      const x = t * 0.066;
      const y = (i < 22 ? -0.052 : -0.085) - (1 - Math.abs(t)) * R() * 0.03 + Math.abs(t) * 0.025;
      const z = 0.114 - Math.abs(t) ** 2 * 0.072;
      const l = o.beard * (0.6 + R() * 0.7) * (1.1 - Math.abs(t) * 0.5);
      face.set('cloth', mul(o.hair, 0.85 + R() * 0.6));
      flap(face, [x - 0.009, y, z], [x + 0.009, y, z], [x * 0.85 + 0.003, y - l, z + 0.004 + (1 - Math.abs(t)) * 0.02], [x * 0.85 - 0.003, y - l * 0.85, z - 0.004]);
    }
  }
  if (o.head === 'messy') {
    tufts(face, 24, 0.02, 0.12, 0.1, Math.PI * 0.9, Math.PI * 2.1, 0.096);
    tufts(face, 26, 0.1, 0.15, 0.085, 0, Math.PI * 2, 0.1);
    tufts(face, 9, 0.085, 0.1, 0.05, Math.PI * 0.2, Math.PI * 0.8, 0.105);
    tufts(face, 16, -0.08, 0.01, 0.13, Math.PI * 0.98, Math.PI * 2.02, 0.1);
    face.set('cloth', [0.95, 0.88, 0.72]);
    face.loft([[0.05, 0.094, 0.11], [0.056, 0.1, 0.116], [0.084, 0.096, 0.113], [0.09, 0.09, 0.106]].map(([y, a, b]) => flatRing(0, y, -0.005, a, b, 2.2, 20).map(([x, q, z]) => [x, q + x * 0.12, z])));
    face.set('cloth', [0.5, 0.12, 0.09]);
    face.box(0.03, 0.062, 0.09, 0.058, 0.084, 0.1105, 0.006);
    return [face, none];
  }
  if (o.head === 'hoodie') {
    tufts(face, 14, 0.06, 0.1, 0.03, Math.PI * 0.15, Math.PI * 0.85, 0.088);
    face.set(o.coat[0], mul(o.coat[1], 0.86));
    face.loft(Array.from({ length: 10 }, (_, i) => {
      const t = i / 9;
      const k = t < 0.15 ? 0.96 + t * 0.4 : Math.cos(Math.max(0, t - 0.35) * 1.72) ** 0.6;
      return ring(0, 0.0, 0.085 - t * 0.27, 0.113 * k, 0.15 * k, 2.2, 22).map(([x, y, z]) => [x * (1 + 0.03 * Math.sin(y * 60 + t * 5)), y + (y > 0 ? 0.02 + 0.03 * t : 0), z - (y < 0 ? 0.02 : 0)]);
    }), { cap: false });
    face.loft([[-0.08, 0.108, 0.11], [-0.13, 0.135, 0.12], [-0.17, 0.165, 0.12], [-0.185, 0.158, 0.115]].map(([y, a, b]) => flatRing(0, y, -0.03, a, b, 2.4, 20)), { cap: false });
    face.set(o.coat[0], mul(o.coat[1], 1.15));
    tatter(face, 13, (t) => [Math.cos(t) * 0.1085, Math.sin(t) * 0.144 + (Math.sin(t) > 0 ? 0.02 : 0), 0.086 - (Math.sin(t) < 0 ? 0.02 : 0)], 0.016, o.seed);
    return [face, none];
  }
  const g = new Geo(5000);
  if (o.head === 'holey') {
    g.set('cloth', o.hat);
    g.loft([[0.03, 0.094, 0.112, 0], [0.034, 0.104, 0.122, 0], [0.07, 0.106, 0.124, 0], [0.076, 0.096, 0.115, 0], [0.12, 0.099, 0.117, -0.004], [0.16, 0.084, 0.1, -0.02], [0.182, 0.055, 0.07, -0.04], [0.186, 0.025, 0.03, -0.055]].map(([y, a, b, z], i) => flatRing(0, y, -0.006 + z, a, b, 2.1, 20).map(([x, q, w], j) => [x + z * -0.6, q + x * 0.1 + 0.005 * Math.sin(j * 1.9 + i), w])));
    g.set('cloth', mul(o.hair, 0.55));
    for (const [t, y, r] of [[0.9, 0.105, 0.016], [2.5, 0.12, 0.011], [4.4, 0.11, 0.018]]) g.loft([-1, -0.5, 0.5, 1].map((d) => { const k = Math.sqrt(1.05 - d * d) * r; const [c, s] = [Math.cos(t), Math.sin(t)]; return ring(0, 0, 0, k, 0.004, 2, 8).map(([a, b]) => [c * (0.1005 + b) - s * a, y + d * r + c * 0.01, -0.008 + s * (0.1185 + b) + c * a]); }));
    g.set('cloth', mul(o.hat, 1.35));
    for (const [x, l] of [[0.06, 0.035], [-0.05, 0.025], [0.075, 0.05]]) cord(g, [[x, 0.04, 0.1], [x * 1.05, 0.02, 0.104], [x * 1.1, 0.035 - l, 0.1]], 0.0016);
    tufts(face, 22, -0.04, 0.03, 0.04, Math.PI * 0.95, Math.PI * 2.05);
    return [face, g];
  }
  if (o.head === 'flaps') {
    g.set('leather', mul(o.hat, 1.1));
    g.loft([[0.05, 0.1, 0.118], [0.1, 0.103, 0.12], [0.15, 0.09, 0.106], [0.172, 0.055, 0.068], [0.177, 0.01, 0.01]].map(([y, a, b]) => flatRing(0, y, -0.008, a, b, 2.2, 20)));
    const fur = (list, k) => { g.set('sack', mul(o.fur, k)); g.loft(list); };
    fur([[0.036, 0.6], [0.04, 1], [0.086, 1.02], [0.094, 0.6]].map(([y, k], i) => flatRing(0, y, 0, 0.1, 0.12, 2.2, 22).map(([x, q, z], j) => { const w = 1 + 0.14 * k + 0.03 * Math.sin(j * 4.1 + i * 2); return [x * w, q + 0.004 * Math.sin(j * 3.3), -0.008 + z * w]; })), 1);
    for (const s of Q) fur([[0.05, 0.05, 0.1], [0.0, 0.052, 0.108], [-0.06, 0.044, 0.112], [-0.105, 0.026, 0.108], [-0.112, 0.012, 0.106]].map(([y, r, x], i) => ring(0, 0, 0, r, 0.014, 2.4, 14).map(([a, b], j) => [s * (x + b + (s > 0 ? Math.max(0, 0.05 - y) * 0.75 : 0)), s > 0 ? 0.05 + (y - 0.05) * 0.72 : y, -0.015 + a * (1 + 0.06 * Math.sin(j * 3 + i))])), 0.9);
    g.set('sack', [1.0, 0.86, 0.6]);
    cord(g, [[-0.112, -0.105, -0.01], [-0.108, -0.16, 0.0], [-0.104, -0.2, 0.012]], 0.004);
    return [face, g];
  }
  g.set('cloth', o.hat);
  g.loft([[0.032, 0.094, 0.111], [0.04, 0.101, 0.118], [0.075, 0.1, 0.117], [0.082, 0.097, 0.114], [0.115, 0.096, 0.111], [0.145, 0.072, 0.086], [0.16, 0.03, 0.04]].map(([y, a, b], i) => flatRing(0, y, -0.006, a, b, 2.1, 20).map(([x, q, z], j) => [x, q - x * 0.16 + 0.004 * Math.sin(j * 1.7 + i), z])));
  g.set('cloth', mul(o.hat, 0.72));
  for (const d of [0.052, 0.066]) cord(g, Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * Math.PI * 2; const x = Math.cos(t) * 0.1015; return [x, d - x * 0.16 + 0.006 * Math.sin(t * 2 + d * 90), -0.006 + Math.sin(t) * 0.1185]; }), 0.0025);
  g.box(-0.118, 0.052, -0.045, -0.092, 0.085, -0.015, 0.01);
  for (const [l, z] of [[0.13, -0.05], [0.095, -0.025]]) flap(g, [-0.108, 0.07, z - 0.012], [-0.108, 0.07, z + 0.012], [-0.135, 0.07 - l, z + 0.01], [-0.13, 0.075 - l, z - 0.02]);
  face.set('cloth', o.scarf);
  face.loft([[-0.165, 0.05, 0.055, 0.0], [-0.13, 0.07, 0.084, 0.012], [-0.08, 0.085, 0.104, 0.014], [-0.04, 0.0905, 0.111, 0.009], [-0.026, 0.09, 0.112, 0.007], [-0.022, 0.085, 0.102, 0.007]].map(([y, a, b, z], i) => flatRing(0, y, z, a, b, 2.2, 20).map(([x, q, w], j) => [x, q + 0.005 * Math.sin(j * 1.4 + i * 1.3), w])));
  return [face, g];
}
const tube = (z, r) => ring(0, 0, z, r, r * 1.05, 2.2, 14);
export function scavLimbs(b, o) {
  const { thigh, shin, upper, lower } = b;
  const leg = (t, y, r) => [pt(r[0], r[1], 2.3, t, y), [Math.cos(t), 0, Math.sin(t)]];
  patch(thigh, (u, v) => leg(1.9 - u * 0.95, -0.4 + v * 0.13, [0.077, 0.088]), o.patch[0]);
  thigh.set('skin', [0.6, 0.45, 0.4]);
  thigh.loft([-1, -0.4, 0.4, 1].map((d) => ring(0, 0, 0, Math.sqrt(1.04 - d * d) * 0.024, 0.006, 2, 8).map(([p, q]) => [-0.045 + p, -0.2 + d * 0.03, 0.09 + q - Math.abs(p) * 0.3])));
  thigh.set(o.pants[0], mul(o.pants[1], 1.35));
  for (let i = 0; i < 4; i++) cord(thigh, [[-0.068, -0.178 - i * 0.014, 0.083], [-0.02, -0.181 - i * 0.014, 0.099]], 0.0014);
  for (let i = 0; i < 7; i++) {
    shin.set('cloth', mul(o.wrap, i % 2 ? 0.8 : 1));
    const y = -0.095 - i * 0.022;
    shin.loft([[0, 0.96], [0.004, 1.04], [0.022, 1.05], [0.026, 0.96]].map(([d, k]) => flatRing(0, y - d, -0.007, 0.071 * k * (1 - i * 0.02), 0.082 * k * (1 - i * 0.02), 2.2, 16).map(([x, q, z]) => [x, q + x * 0.18, z])));
  }
  shin.set('cloth', o.wrap);
  flap(shin, [0.068, -0.13, -0.02], [0.07, -0.13, 0.006], [0.088, -0.2, 0.004], [0.084, -0.21, -0.012]);
  shin.set('polymer', [0.62, 0.62, 0.6]);
  for (const z of [0.045, 0.066]) shin.loft([0, 0.016].map((e) => ring(0, -0.374, z + e, 0.053, 0.039, 2.8, 14)));
  shin.set('leather', [0.12, 0.1, 0.08]);
  shin.box(-0.034, -0.392, 0.128, 0.034, -0.384, 0.158, 0.003);
  patch(upper, (u, v) => { const t = 0.2 + u * 1.3; const z = 0.17 + v * 0.09; const r = 0.063 - v * 0.007; return [[Math.cos(t) * r, Math.sin(t) * r, z], [Math.cos(t), Math.sin(t), 0]]; }, o.patch[1]);
  upper.set('cloth', [0.85, 0.76, 0.56]);
  for (let i = 0; i < 8; i++) { const t = 0.1 + i * 0.35; cord(upper, [[Math.cos(t) * 0.069, Math.sin(t) * 0.071, 0.012], [Math.cos(t + 0.12) * 0.07, Math.sin(t + 0.12) * 0.072, 0.036]], 0.0018); }
  upper.set('cloth', mul([1.5, 0.1, 0.07], 0.8));
  upper.box(0.058, -0.012, 0.118, 0.084, 0.016, 0.15, 0.007);
  for (const [l, z] of [[0.09, 0.12], [0.065, 0.142]]) flap(upper, [0.075, 0.0, z], [0.075, 0.0, z + 0.016], [0.092, -l, z + 0.02], [0.09, -l * 0.9, z + 0.002], true);
  lower.set(o.coat[0], mul(o.coat[1], 1.18));
  for (let i = 0; i < 9; i++) { const [t, u] = [i, i + 1].map((k) => (k / 9) * Math.PI * 2); const r = 0.0465; const l = 0.02 + 0.022 * Math.abs(Math.sin(i * 2.6)); flap(lower, [Math.cos(t) * r, Math.sin(t) * r, 0.15], [Math.cos(u) * r, Math.sin(u) * r, 0.15], [Math.cos(u) * r * 0.94, Math.sin(u) * r * 0.94, 0.15 + l * 0.5], [Math.cos(t + 0.2) * r, Math.sin(t + 0.2) * r, 0.15 + l], true); }
  for (let i = 0; i < 4; i++) { lower.set('cloth', mul([0.86, 0.78, 0.6], i % 2 ? 0.78 : 1)); lower.loft([[0, 0.94], [0.003, 1.04], [0.014, 1.04], [0.017, 0.94]].map(([d, k]) => tube(0.175 + i * 0.015 + d, (0.0435 - i * 0.0012) * k).map(([x, y, z]) => [x, y, z + x * 0.12]))); }
}
export function mercKit(b, face, o) {
  const { upper, lower } = b;
  const dark = mul(o.vest, 1.05);
  upper.set('polymer', mul(dark, 1.15));
  upper.loft([[-0.03, 0.055], [-0.015, 0.079], [0.05, 0.082], [0.085, 0.077], [0.092, 0.068]].map(([z, r]) => ring(0, 0, z, r, r * 1.04, 2.7, 16)));
  upper.set('cloth', mul(dark, 0.6));
  for (const z of [0.0, 0.06]) upper.loft([0, 0.01].map((e) => ring(0, 0, z + e, 0.0835, 0.087, 2.7, 16)));
  lower.set('polymer', mul(dark, 1.2));
  lower.loft([[0.055, 0.048], [0.06, 0.0555], [0.15, 0.05], [0.156, 0.043]].map(([z, r]) => ring(0, 0, z, r, r * 1.05, 2.8, 14)));
  lower.set('cloth', mul(dark, 0.55));
  for (const z of [0.08, 0.125]) lower.loft([0, 0.011].map((e) => ring(0, 0, z + e, 0.0575 - z * 0.03, 0.0605 - z * 0.03, 2.8, 14)));
  face.set('polymer', [0.05, 0.05, 0.055]);
  face.loft([-0.072, -0.06, -0.012, 0, 0.012, 0.06, 0.072].map((x) => ring(0, 0, 0, 0.0165 - (Math.abs(x) < 0.01 ? 0.006 : 0) - Math.max(0, Math.abs(x) - 0.055) * 0.5, 0.005, 3.2, 12).map(([a, c]) => [x, 0.016 + a, 0.1135 - x * x * 6 + c])));
  face.set('gunmetal', [0.55, 0.85, 1.05]);
  for (const s of Q) face.quad([s * 0.034 - 0.012, 0.021, 0.1195 - (s * 0.034 - 0.012) ** 2 * 6], [s * 0.034 - 0.002, 0.021, 0.1195 - (s * 0.034 - 0.002) ** 2 * 6], [s * 0.034 + 0.004, 0.027, 0.1195 - (s * 0.034 + 0.004) ** 2 * 6], [s * 0.034 - 0.006, 0.027, 0.1195 - (s * 0.034 - 0.006) ** 2 * 6]);
}
