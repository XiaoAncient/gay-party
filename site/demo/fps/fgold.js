
import { Geo, ring, flatRing } from './fshape.js';
const GOLD = [1.75, 1.22, 0.36];
const PALE = [1.95, 1.62, 0.8];
const OLD = [1.15, 0.72, 0.2];
const INK = [0.07, 0.065, 0.07];
const Q = [-1, 1];
export const CHARM = {
  rifle_silenced: { y: 0.034 },
  shotgun_foreman: { from: [-0.0285, -0.008, 0.18], to: [-0.0215, -0.012, -0.33] },
  sniper_mist: { at: [0.022, 0.789] },
};
const TAU = Math.PI * 2;
function ribbon(g, q, x, pts, w, h = 0.0014) {
  const N = pts.length;
  g.loft(pts.map(([z, y], i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(N - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const k = (Array.isArray(w) ? w[0] + (w[1] - w[0]) * (i / (N - 1)) : w) / 2;
    const n = [(-(b[1] - a[1]) / l) * k, ((b[0] - a[0]) / l) * k];
    return [[q * (x - 0.0006), y + n[1], z + n[0]], [q * (x + h), y + n[1] * 0.7, z + n[0] * 0.7], [q * (x + h), y - n[1] * 0.7, z - n[0] * 0.7], [q * (x - 0.0006), y - n[1], z - n[0]]];
  }));
}
const plate = (g, q, x, poly, h = 0.0016) => g.extrude(poly, q > 0 ? x - 0.0006 : -x - h, q > 0 ? x + h : -x + 0.0006, 0.0006);
const line = (a, b) => [a, b];
function curl(z, y, r, start, turns, n = 16) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const a = start + turns * TAU * t;
    const k = r * (1 - 0.78 * t);
    return [z + Math.cos(a) * k, y + Math.sin(a) * k];
  });
}
const wave = (z0, z1, y, h, times, n = 24) => Array.from({ length: n + 1 }, (_, i) => [z0 + ((z1 - z0) * i) / n, y + Math.sin((i / n) * Math.PI * times) * h]);
function scroll(g, q, x, z0, z1, y, h, times, w = 0.0022) {
  ribbon(g, q, x, wave(z0, z1, y, h * 0.62, times, times * 8), w);
  const s = (z1 - z0) / times;
  for (let i = 0; i < times; i++) {
    const up = i % 2 ? 1 : -1;
    ribbon(g, q, x, curl(z0 + (i + 0.5) * s, y + up * h * 0.32, h * 0.66, up > 0 ? Math.PI : 0, 1.35 * (i % 2 ? 1 : -1)), [w * 0.9, w * 0.5]);
  }
}
const hoop = (g, y, z, r, w = 0.006, t = 0.0022, n = 22) => g.loft([[z, r], [z + 0.0008, r + t], [z + w - 0.0008, r + t], [z + w, r]].map(([a, k]) => ring(0, y, a, k, k, 2, n)));
const dome = (g, q, x, y, z, r, h = r * 0.6, n = 14) => g.loft([[0, 1], [h * 0.5, 0.86], [h * 0.85, 0.5], [h, 0.12]].map(([d, k]) => ring(0, 0, 0, r * k, r * k, 2, n).map(([a, b]) => [q * (x + d), y + a, z + b])));
function gem(g, q, x, y, z, r, col) {
  g.set('gilt', GOLD);
  dome(g, q, x - 0.001, y, z, r * 1.5, r * 0.5);
  g.set('gilt', PALE);
  for (let i = 0; i < 8; i++) dome(g, q, x + r * 0.3, y + Math.sin((i / 8) * TAU) * r * 1.22, z + Math.cos((i / 8) * TAU) * r * 1.22, r * 0.17, r * 0.25, 6);
  g.set('glow', col);
  dome(g, q, x + r * 0.3, y, z, r * 0.82, r * 0.62);
}
const cone = (g, a, b, r, n = 8, r1 = 0.0004) => tubeAlong(g, [a, b], [r, r1], n);
function tubeAlong(g, pts, rs, n = 8, flat = 1) {
  const N = pts.length;
  let up = [0, 1, 0];
  g.loft(pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(N - 1, i + 1)];
    const d = b.map((v, k) => v - a[k]);
    const l = Math.hypot(...d) || 1;
    const f = d.map((v) => v / l);
    if (Math.abs(f[1]) > 0.95) up = [0, 0, 1];
    const s = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
    const m = Math.hypot(...s) || 1;
    const r = s.map((v) => v / m);
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const k = Array.isArray(rs) ? rs[0] + ((rs[1] - rs[0]) * i) / (N - 1) : typeof rs === 'function' ? rs(i / (N - 1)) : rs;
    return Array.from({ length: n }, (_, j) => {
      const t = (j / n) * TAU;
      return p.map((v, c) => v + r[c] * Math.cos(t) * k + u[c] * Math.sin(t) * k * flat);
    });
  }));
}
function trim(g, s) {
  const [z0, z1, y0, y1, w] = s.rec;
  g.set('gilt', GOLD);
  for (const q of Q) {
    ribbon(g, q, w, [[z0 + 0.006, y1 - 0.006], [z1 - 0.004, y1 - 0.006]], 0.0032, 0.0018);
    ribbon(g, q, w, [[z0 + 0.012, y0 + 0.006], [z1 - 0.01, y0 + 0.006]], 0.0028, 0.0018);
    ribbon(g, q, w, [[z1 - 0.004, y0 + 0.005], [z1 - 0.004, y1 - 0.005]], 0.0034, 0.002);
  }
}
const bands = (g, s, list) => {
  const [, , , hw, hh, hy] = s.hg;
  g.set('gilt', GOLD);
  for (const z of list) g.loft([[z, 1.0], [z + 0.0008, 1.1], [z + 0.0062, 1.1], [z + 0.007, 1.0]].map(([a, k]) => ring(0, hy, a, hw * k, hh * k, 3.4, 20)));
};
function magTrim(m, s, col = GOLD) {
  if (!m || !['box', 'curve'].includes(s.mag.kind)) return;
  const { z, len, w, d, bend } = s.mag;
  const at = (t, k, e = 0) => flatRing(0, -0.015 - t * len - e, z + t * t * bend, w * k, d * k, 6, 20);
  m.set('gilt', col);
  for (const t of [0.3, 0.86]) m.loft([at(t, 1.06), at(t, 1.13, 0.001), at(t, 1.13, 0.006), at(t, 1.06, 0.007)]);
  m.loft([at(1, 1.1, -0.004), at(1, 1.14, -0.002), at(1, 1.14, 0.003), at(1, 0.9, 0.005)]);
}
function snake(p, s) {
  const g = p.body;
  trim(g, s);
  const [z0, z1, y0, y1, w] = s.rec;
  const R = s.fat[2];
  const y = s.by;
  g.set('gilt', GOLD);
  hoop(g, y, s.fat[0], R, 0.009, 0.003);
  hoop(g, y, s.fat[1] - 0.012, R, 0.011, 0.003);
  const c = p.charm;
  const turns = 3.29;
  const from = s.fat[0] + 0.018;
  const to = s.fat[1] - 0.056;
  const thick = (t) => 0.0016 + 0.0062 * Math.min(1, t * 2.6) * (1 - 0.12 * t);
  const over = (t) => Math.max(0, Math.sin(0.9 + t * turns * TAU)) ** 2;
  const body = (t) => thick(t) * (1 - 0.5 * over(t));
  const at = (t, lift = 0) => {
    const a = 0.9 + t * turns * TAU;
    const r = R + thick(t) * (0.55 - 0.5 * over(t)) + lift;
    return [Math.cos(a) * r, y + Math.sin(a) * r, from + (to - from) * t];
  };
  const N = 110;
  c.set('gilt', GOLD);
  tubeAlong(c, Array.from({ length: N + 1 }, (_, i) => at(i / N)), body, 8);
  c.set('gunmetal', [0.32, 0.17, 0.05]);
  for (let i = 9; i < N - 3; i += 3) {
    const [a, b] = [at(i / N, body(i / N) * 0.62), at((i + 1.5) / N, body(i / N) * 0.62)];
    tubeAlong(c, [a, a.map((v, k) => (v + b[k]) / 2), b], (t) => 0.0006 + 0.0026 * Math.sin(t * Math.PI), 5);
  }
  const neck = at(1);
  const a = 0.9 + turns * TAU;
  const out = [Math.cos(a), Math.sin(a)];
  const H = (k, d) => [neck[0] + out[0] * d, neck[1] + out[1] * d, neck[2] + k];
  c.set('gilt', PALE);
  tubeAlong(c, [neck, H(0.012, 0.008), H(0.022, 0.0135), H(0.034, 0.0145), H(0.048, 0.0125), H(0.058, 0.01)], (t) => 0.0066 + 0.0068 * Math.max(0, Math.sin(Math.min(1, t * 1.3) * Math.PI)) - 0.0026 * t, 12, 0.7);
  c.set('glow', [0.3, 2, 0.75]);
  const side = [-out[1], out[0]];
  for (const q of Q) {
    const e = H(0.04, 0.0185).map((v, k) => v + (k < 2 ? side[k] * q * 0.0085 : 0));
    c.loft([[-0.0036, 0.3], [-0.0018, 0.9], [0.0018, 0.9], [0.0036, 0.3]].map(([d, k]) => ring(e[0], e[1], e[2] + d, 0.0034 * k, 0.0034 * k, 2, 10)));
  }
  c.set('gunmetal', [1.3, 0.12, 0.1]);
  const tip = H(0.057, 0.009);
  for (const q of Q) tubeAlong(c, [tip, [tip[0], tip[1], tip[2] + 0.011], [tip[0] + side[0] * q * 0.005, tip[1] + side[1] * q * 0.005, tip[2] + 0.021]], [0.0013, 0.0007], 5);
  g.set('gilt', GOLD);
  scroll(g, -1, w + 0.0012, z0 + 0.03, 0.05, 0.037, 0.015, 4);
  scroll(g, 1, w + 0.0012, z0 + 0.03, 0.012, 0.037, 0.015, 3);
  gem(g, -1, w + 0.0012, 0.0365, 0.082, 0.0072, [0.3, 1.9, 0.75]);
  g.set('gilt', GOLD);
  scroll(g, -1, w + 0.0012, 0.1, z1 - 0.012, 0.037, 0.012, 2);
  const [, h0, h1, hw, hh, hy] = s.hg;
  g.set('glow', [0.2, 1.5, 0.6]);
  for (const q of Q) for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) {
    const z = h0 + 0.01 + i * 0.0108 + (k % 2) * 0.0054;
    if (z > h1 - 0.01) continue;
    ribbon(g, q, hw * (k === 1 ? 1 : 0.93), [[z - 0.0042, hy + (k - 1) * 0.0125 + 0.0045], [z, hy + (k - 1) * 0.0125 - 0.003], [z + 0.0042, hy + (k - 1) * 0.0125 + 0.0045]], 0.0014, 0.0014);
  }
  bands(g, s, [h0 + 0.001, h1 - 0.009]);
  for (const q of Q) {
    ribbon(g, q, 0.0146, [[z0 - 0.004, 0.036], [z0 - 0.22, 0.041]], 0.0024);
    ribbon(g, q, 0.0146, [[z0 - 0.012, 0.004], [z0 - 0.055, -0.004], [z0 - 0.21, -0.062]], 0.0024);
    ribbon(g, q, 0.0132, curl(-0.068, -0.052, 0.012, -1.2, 1.4), [0.0024, 0.0012]);
  }
  magTrim(p.mag, s);
}
function foreman(p, s) {
  const g = p.body;
  const [z0, z1, y0, y1, w] = s.rec;
  trim(g, s);
  const [, h0, h1, hw, hh, hy] = s.hg;
  for (const q of Q) {
    const a = q < 0 ? z0 + 0.02 : z0 + 0.02;
    const b = q < 0 ? 0.03 : 0.014;
    g.set('gunmetal', [0.5, 0.5, 0.52]);
    plate(g, q, w + 0.0008, [[a, 0.021], [b, 0.021], [b, 0.051], [a, 0.051]], 0.0012);
    g.set('gunmetal', [0.92, 0.92, 0.94]);
    for (let i = 0; i < Math.floor((b - a) / 0.0125); i++) for (let k = 0; k < 3; k++) {
      const [z, y] = [a + 0.008 + i * 0.0125, 0.0265 + k * 0.0095];
      const d = (i + k) % 2 ? 1 : -1;
      ribbon(g, q, w + 0.0018, [[z - 0.0036, y - 0.0028 * d], [z, y], [z + 0.0036, y + 0.0028 * d]], 0.0022, 0.0012);
    }
  }
  const [ez, ey] = [0.078, 0.034];
  g.set('gilt', GOLD);
  dome(g, -1, w, ey, ez, 0.0215, 0.003, 24);
  g.set('gunmetal', INK);
  dome(g, -1, w + 0.0021, ey, ez, 0.0168, 0.0016, 24);
  g.set('gilt', PALE);
  for (const d of Q) {
    ribbon(g, -1, w + 0.0032, [[ez - d * 0.011, ey - 0.0115], [ez + d * 0.0095, ey + 0.0095]], 0.0026, 0.002);
    ribbon(g, -1, w + 0.0044, [[ez + d * 0.0155, ey + 0.0005], [ez + d * 0.0125, ey + 0.0078], [ez + d * 0.0075, ey + 0.0118], [ez + d * 0.0005, ey + 0.0142]], 0.0034, 0.0018);
  }
  const Z = [h1 + 0.006, s.bz - 0.012];
  const r = s.br + 0.0085;
  g.set('gunmetal', [0.24, 0.24, 0.25]);
  g.tube([[Z[0], r * 0.92], [Z[0] + 0.003, r], [Z[1] - 0.003, r], [Z[1], r * 0.92]], 20, 0, s.by);
  g.set('gilt', GOLD);
  for (const z of [Z[0], (Z[0] + Z[1]) / 2 - 0.004, Z[1] - 0.008]) hoop(g, s.by, z, r - 0.0004, 0.008, 0.0028);
  for (let i = 0; i < 8; i++) {
    const z = Z[0] + 0.016 + i * 0.0245 + (i > 3 ? 0.008 : 0);
    if (z > Z[1] - 0.02) continue;
    for (const an of [-0.55, 0.35, 1.15, Math.PI - 1.15, Math.PI - 0.35, Math.PI + 0.55]) {
      const [c, q] = [Math.cos(an), Math.sin(an)];
      const slot = (k, l) => tubeAlong(g, [-l, 0, l].map((d) => [c * (r + 0.0002), s.by + q * (r + 0.0002), z + d]), (t) => k * (0.55 + 0.45 * Math.sin(t * Math.PI)), 6);
      g.set('gunmetal', INK);
      slot(0.0036, 0.0088);
      g.set('glow', [2, 0.62, 0.1]);
      slot(0.0041, 0.0056);
    }
  }
  g.set('gunmetal', [0.62, 0.62, 0.64]);
  for (let i = 0; i < 8; i++) {
    const an = ((i + 0.5) / 8) * TAU;
    const [c, q] = [Math.cos(an), Math.sin(an)];
    cone(g, [c * 0.0215, s.by + q * 0.0195, s.bz + 0.046], [c * 0.0255, s.by + q * 0.0235, s.bz + 0.078], 0.0052, 6);
  }
  g.set('gilt', GOLD);
  g.loft([[0.036, 1], [0.038, 1.12], [0.05, 1.12], [0.052, 1]].map(([z, k]) => ring(0, s.by, s.bz + z, 0.0245 * k, 0.0215 * k, 3.4, 24)));
  const L = [-hw - 0.021, hy + 0.002, h1 - 0.034];
  g.set('gunmetal', [0.3, 0.3, 0.31]);
  g.box(L[0] + 0.012, L[1] - 0.006, L[2] - 0.01, L[0] + 0.024, L[1] + 0.006, L[2] + 0.01, 0.002);
  const rr = (z, k) => ring(L[0], L[1], L[2] + z, 0.0165 * k, 0.0165 * k, 2, 18);
  g.set('gilt', GOLD);
  g.loft([rr(-0.03, 0.5), rr(-0.026, 0.8), rr(-0.018, 0.95), rr(-0.01, 1), rr(0.012, 1), rr(0.014, 1.16), rr(0.026, 1.16), rr(0.028, 1)]);
  g.set('glow', [2, 1.5, 0.55]);
  g.loft([rr(0.0275, 0.92), rr(0.031, 0.8), rr(0.0335, 0.4)]);
  g.set('gunmetal', [0.2, 0.2, 0.21]);
  for (const d of [0, Math.PI / 2]) tubeAlong(g, [-1, 0, 1].map((k) => [L[0] + Math.cos(d) * 0.0175 * k, L[1] + Math.sin(d) * 0.0175 * k, L[2] + (k ? 0.028 : 0.0365)]), 0.0011, 5);
  const chain = p.charm.set('gunmetal', [0.72, 0.72, 0.74]);
  const [c0, c1] = [CHARM.shotgun_foreman.from, CHARM.shotgun_foreman.to];
  const n = 26;
  const hang = (t) => [c0[0] + (c1[0] - c0[0]) * t - 0.004 * Math.sin(t * Math.PI), c0[1] + (c1[1] - c0[1]) * t - 0.062 * Math.sin(t * Math.PI), c0[2] + (c1[2] - c0[2]) * t];
  for (let i = 0; i < n; i++) {
    const [a, b] = [hang(i / n), hang((i + 1.25) / n)];
    const d = b.map((v, k) => v - a[k]);
    const side = i % 2 ? [0.0042, 0, 0] : [0, 0.0042 * Math.sign(d[2] || 1), -0.0042 * (d[1] / (Math.abs(d[2]) + 1e-6)) * 0.5];
    tubeAlong(chain, Array.from({ length: 11 }, (_, j) => {
      const t = (j / 10) * TAU;
      return a.map((v, k) => v + d[k] * (0.5 - Math.cos(t) * 0.5) + side[k] * Math.sin(t));
    }), 0.0013, 5);
  }
  for (const [x, y, z] of [c0, c1]) {
    g.set('gilt', GOLD);
    dome(g, -1, Math.abs(x) - 0.006, y, z, 0.0065, 0.007, 12);
  }
  const back = z0;
  for (const q of Q) for (let i = 0; i < 4; i++) {
    g.set('polymer', i % 2 ? [0.1, 0.1, 0.1] : [0.1, 0.1, 0.1]);
    const z = back - 0.09 - i * 0.036;
    plate(g, q, 0.0165, [[z, 0.04], [z - 0.017, 0.04], [z - 0.035, -0.012 - i * 0.011], [z - 0.018, -0.006 - i * 0.011]], 0.0008);
  }
  g.set('gilt', PALE);
  for (const q of Q) for (let i = 0; i < 6; i++) dome(g, q, 0.0165, 0.0435, back - 0.03 - i * 0.036, 0.0036, 0.0026, 8);
  bands(g, s, [h0 + 0.001, h1 - 0.008]);
  magTrim(p.mag, s);
}
function hex(z, y, r) {
  return Array.from({ length: 6 }, (_, i) => [z + Math.cos((i / 6) * TAU) * r, y + Math.sin((i / 6) * TAU) * r]);
}
function military(p, s) {
  const g = p.body;
  const [z0, z1, y0, y1, w] = s.rec;
  trim(g, s);
  const [, h0, h1, hw, hh, hy] = s.hg;
  const r = 0.0086;
  for (const q of Q) for (let i = 0; i < 22; i++) for (let k = 0; k < 3; k++) {
    const z = h0 + 0.018 + i * r * 1.62;
    const y = hy + (k - 1) * r * 1.86 + (i % 2 ? r * 0.93 : 0);
    if (z > h1 - 0.014 || Math.abs(y - hy) > hh - 0.004) continue;
    const e = Math.abs(y - hy) > hh * 0.62 ? 0.94 : 1;
    const f = (i * 7 + k * 5) % 6;
    const mid = Math.abs(y - hy) < r * 1.1;
    if (mid && f < 3) {
      g.set('gilt', GOLD);
      plate(g, q, hw * e + 0.0008, hex(z, y, r * 0.95), 0.0014);
      g.set('glow', [2, 1.05, 0.2]);
      plate(g, q, hw * e + 0.0016, hex(z, y, r * 0.62), 0.0012);
    } else {
      g.set(f === 4 ? 'gilt' : 'gunmetal', f === 4 ? OLD : f % 2 ? [0.5, 0.42, 0.29] : [0.92, 0.8, 0.58]);
      plate(g, q, hw * e + 0.0004, hex(z, y, r * 0.88), 0.0012);
    }
  }
  bands(g, s, [h0 + 0.002, h1 - 0.009]);
  g.set('gilt', GOLD);
  g.tube([[h1 - 0.004, s.br * 1.3], [h1 + 0.002, s.br * 1.38], [s.bz - 0.008, s.br * 1.3], [s.bz - 0.002, s.br * 1.2]], 16, 0, s.by);
  g.set('gunmetal', INK);
  for (let i = 0; i < 5; i++) hoop(g, s.by, h1 + 0.03 + i * 0.024, s.br * 1.3, 0.004, 0.0004, 16);
  p.muz.set('gilt', PALE);
  const m = s.br * 1.7;
  for (const z of [0.002, 0.052]) p.muz.box(-m - 0.0016, s.by - s.br * 1.45 - 0.0016, s.bz + z, m + 0.0016, s.by + s.br * 1.45 + 0.0016, s.bz + z + 0.007, 0.001);
  const [ez, ey] = [-0.03, 0.036];
  g.set('gilt', GOLD);
  for (const d of Q) for (let i = 0; i < 6; i++) {
    const a = 0.12 + i * 0.27;
    const l = 0.05 - i * 0.0052;
    ribbon(g, -1, w + 0.0012 + i * 0.0002, [[ez + d * 0.005, ey - 0.002 + i * 0.0006], [ez + d * (0.012 + l * 0.35 * Math.cos(a)), ey + 0.001 + l * 0.3 * Math.sin(a) * 0.5], [ez + d * (0.008 + l * Math.cos(a)), ey - 0.0015 + l * Math.sin(a) * 0.36 - 0.002 * i]], [0.0052, 0.0016], 0.0018);
  }
  g.set('gilt', PALE);
  plate(g, -1, w + 0.0018, [[ez - 0.0062, ey + 0.006], [ez + 0.0062, ey + 0.006], [ez + 0.0052, ey - 0.0075], [ez, ey - 0.0145], [ez - 0.0052, ey - 0.0075]], 0.0028);
  dome(g, -1, w + 0.001, ey + 0.0105, ez, 0.0052, 0.0052, 12);
  g.set('glow', [2, 1.05, 0.2]);
  dome(g, -1, w + 0.0044, ey - 0.001, ez, 0.0032, 0.0018, 10);
  g.set('gilt', GOLD);
  for (let i = 0; i < 3; i++) ribbon(g, 1, w + 0.0012, [[z0 + 0.03 + i * 0.013, 0.027], [z0 + 0.041 + i * 0.013, 0.036], [z0 + 0.03 + i * 0.013, 0.045]], 0.0042, 0.0016);
  for (const q of Q) {
    ribbon(g, q, 0.0175, [[z0 - 0.08, 0.046], [z0 - 0.232, 0.048]], 0.003);
    ribbon(g, q, 0.0175, [[z0 - 0.082, 0.014], [z0 - 0.122, 0.005], [z0 - 0.2, -0.048], [z0 - 0.232, -0.066]], 0.003);
  }
  magTrim(p.mag, s);
  p.mag.set('glow', [2, 1.05, 0.2]);
  const { z, len, w: mw, bend } = s.mag;
  for (const q of Q) ribbon(p.mag, q, mw * 1.05, [0.4, 0.5, 0.6, 0.7, 0.8].map((t) => [z + t * t * bend, -0.015 - t * len]), 0.0036, 0.0008);
}
const CYAN = [0.25, 1.75, 2];
function circuit(p, s) {
  const g = p.body;
  const [z0, z1, y0, y1, w] = s.rec;
  trim(g, s);
  const [, h0, h1, hw, hh, hy] = s.hg;
  const node = (q, x, z, y, r = 0.0026) => {
    g.set('gilt', GOLD);
    dome(g, q, x, y, z, r * 1.5, 0.0014, 10);
    g.set('glow', CYAN);
    dome(g, q, x + 0.0009, y, z, r, 0.0014, 10);
  };
  for (const q of Q) {
    const x = w + 0.0012;
    g.set('gunmetal', [0.1, 0.13, 0.15]);
    plate(g, q, w, [[z0 + 0.018, 0.0235], [q < 0 ? z1 - 0.012 : 0.014, 0.0235], [q < 0 ? z1 - 0.012 : 0.014, 0.0485], [z0 + 0.018, 0.0485]], 0.0015);
    const e = q < 0 ? z1 - 0.014 : 0.012;
    g.set('gilt', GOLD);
    const L = [
      [[z0 + 0.03, 0.045], [z0 + 0.06, 0.045], [z0 + 0.066, 0.041], [e, 0.041]],
      [[z0 + 0.024, 0.037], [z0 + 0.078, 0.037], [z0 + 0.084, 0.0335], [e, 0.0335]],
      [[z0 + 0.034, 0.028], [z0 + 0.05, 0.028], [z0 + 0.055, 0.0315], [z0 + 0.074, 0.0315], [z0 + 0.081, 0.027], [e, 0.027]],
    ];
    for (const l of L) ribbon(g, q, x, l, 0.0019, 0.0016);
    for (const l of L) node(q, x, l[0][0], l[0][1]);
    if (q < 0) {
      g.set('gilt', GOLD);
      for (let i = 0; i < 5; i++) for (const y of [0.0235, 0.0445]) plate(g, q, x, [[0.043 + i * 0.006, y - 0.001], [0.046 + i * 0.006, y - 0.001], [0.046 + i * 0.006, y + 0.005], [0.043 + i * 0.006, y + 0.005]], 0.0022);
      g.set('gunmetal', INK);
      plate(g, q, x, [[0.038, 0.0265], [0.074, 0.0265], [0.074, 0.0465], [0.038, 0.0465]], 0.0034);
      g.set('glow', CYAN);
      ribbon(g, q, x + 0.0032, [[0.043, 0.0305], [0.043, 0.0425], [0.069, 0.0425], [0.069, 0.0305], [0.0435, 0.0305]], 0.0015, 0.0008);
      plate(g, q, x + 0.0032, [[0.052, 0.0335], [0.06, 0.0335], [0.06, 0.0395], [0.052, 0.0395]], 0.001);
    }
    g.set('gilt', GOLD);
    for (const [k, y] of [[0, 0.006], [1, -0.002], [2, -0.01]]) {
      const pts = [[h0 + 0.004, hy + y], [h0 + 0.03 + k * 0.012, hy + y], [h0 + 0.036 + k * 0.012, hy + y + (k === 1 ? 0.004 : -0.004)], [h1 - 0.012 - k * 0.018, hy + y + (k === 1 ? 0.004 : -0.004)]];
      ribbon(g, q, hw + 0.0034, pts, 0.0018, 0.0014);
      const l = pts.at(-1);
      node(q, hw + 0.0034, l[0], l[1], 0.0022);
      g.set('gilt', GOLD);
    }
  }
  bands(g, s, [h0 + 0.001, h1 - 0.007]);
  const R = s.fat[2];
  const [a, b] = s.fat;
  g.set('gilt', GOLD);
  for (const z of [a + 0.002, a + 0.052, a + 0.106, a + 0.16, b - 0.012]) hoop(g, s.by, z, R - 0.0004, z === b - 0.012 ? 0.011 : 0.007, 0.0026);
  g.set('glow', CYAN);
  for (const z of [a + 0.026, a + 0.034, a + 0.079, a + 0.087, a + 0.133, a + 0.141]) hoop(g, s.by, z, R - 0.0006, 0.0034, 0.0013);
  g.set('gilt', PALE);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) {
    const an = (i / 6) * TAU + 0.4;
    const z = a + 0.0415 + k * 0.054;
    tubeAlong(g, [0, 0.4, 1].map((t) => [Math.cos(an + t * 0.35) * (R + 0.0005), s.by + Math.sin(an + t * 0.35) * (R + 0.0005), z + t * 0.0105]), 0.0013, 5);
  }
  for (const q of Q) {
    g.set('gilt', GOLD);
    ribbon(g, q, 0.0175, [[z0 - 0.08, 0.044], [z0 - 0.15, 0.044], [z0 - 0.16, 0.036], [z0 - 0.225, 0.036]], 0.0024);
    ribbon(g, q, 0.0175, [[z0 - 0.084, 0.02], [z0 - 0.14, 0.02], [z0 - 0.18, -0.012], [z0 - 0.225, -0.012]], 0.0024);
    node(q, 0.0175, z0 - 0.225, 0.036);
    node(q, 0.0175, z0 - 0.225, -0.012);
  }
  magTrim(p.mag, s);
  const { z, len, w: mw, bend } = s.mag;
  p.mag.set('glow', CYAN);
  for (const q of Q) for (let i = 0; i < 5; i++) {
    const t = 0.42 + i * 0.085;
    ribbon(p.mag, q, mw * 1.05, [[z + t * t * bend - 0.014, -0.015 - t * len], [z + t * t * bend + 0.014 - i * 0.003, -0.015 - t * len]], 0.0034, 0.0008);
  }
}
const RED = [2, 0.3, 0.12];
const BRONZE = [1.02, 0.66, 0.3];
function dragon(p, s) {
  const g = p.body;
  const [z0, z1, y0, y1, w] = s.rec;
  trim(g, s);
  const y = s.by;
  const z = s.bz - 0.052;
  const skull = [[0, 0.026, 0.021, 0.004], [0.012, 0.034, 0.029, 0.007], [0.034, 0.038, 0.031, 0.01], [0.056, 0.036, 0.026, 0.013], [0.076, 0.031, 0.019, 0.0165], [0.1, 0.028, 0.0145, 0.019], [0.122, 0.0265, 0.0135, 0.0195], [0.138, 0.022, 0.0125, 0.0195], [0.146, 0.012, 0.007, 0.019]];
  g.set('gilt', BRONZE);
  g.loft(skull.map(([d, a, b, u]) => ring(0, y + u, z + d, a, b, 2.6, 18)));
  g.loft([[0.02, 0.028, 0.012, -0.018], [0.045, 0.029, 0.009, -0.027], [0.08, 0.024, 0.0075, -0.034], [0.112, 0.02, 0.007, -0.038], [0.126, 0.011, 0.005, -0.0375]].map(([d, a, b, u]) => ring(0, y + u, z + d, a, b, 2.6, 14)));
  g.set('gunmetal', [0.85, 0.12, 0.08]);
  g.loft([[0.03, 0.022, 0.012, -0.006], [0.07, 0.021, 0.01, -0.013], [0.1, 0.016, 0.006, -0.026]].map(([d, a, b, u]) => ring(0, y + u, z + d, a, b, 2.4, 12)));
  g.set('gunmetal', [0.1, 0.1, 0.1]);
  g.tube([[z + 0.05, 0.0135], [z + 0.14, 0.0135], [z + 0.142, 0.012], [z + 0.142, 0.008], [z + 0.12, 0.008]], 16, 0, y);
  g.set('plaster', [2, 1.9, 1.6]);
  for (const q of Q) {
    for (let i = 0; i < 5; i++) {
      const d = 0.064 + i * 0.0165;
      const l = i === 4 ? 0.021 : 0.0115 + (i % 2) * 0.004;
      cone(g, [q * (0.0275 - i * 0.0016), y + 0.007, z + d], [q * (0.0265 - i * 0.0016), y + 0.007 - l, z + d + 0.003], 0.0034, 6);
      if (i < 4) cone(g, [q * (0.0235 - i * 0.0018), y - 0.027 - i * 0.0025, z + d + 0.006], [q * (0.0245 - i * 0.0018), y - 0.027 - i * 0.0025 + l * 0.9, z + d + 0.008], 0.003, 6);
    }
    g.set('gilt', PALE);
    tubeAlong(g, [[q * 0.02, y + 0.034, z + 0.036], [q * 0.031, y + 0.047, z + 0.016], [q * 0.041, y + 0.053, z - 0.014], [q * 0.046, y + 0.052, z - 0.046], [q * 0.045, y + 0.059, z - 0.078]], (t) => 0.0088 * (1 - t) ** 0.8 + 0.0008, 9);
    tubeAlong(g, [[q * 0.034, y + 0.012, z + 0.02], [q * 0.045, y + 0.012, z - 0.004], [q * 0.052, y + 0.017, z - 0.032]], (t) => 0.0062 * (1 - t) + 0.0006, 8);
    tubeAlong(g, [[q * 0.03, y - 0.012, z + 0.022], [q * 0.039, y - 0.018, z - 0.002], [q * 0.042, y - 0.018, z - 0.024]], (t) => 0.005 * (1 - t) + 0.0006, 8);
    tubeAlong(g, [[q * 0.026, y + 0.037, z + 0.034], [q * 0.032, y + 0.0355, z + 0.054], [q * 0.027, y + 0.031, z + 0.078]], (t) => 0.0022 + 0.0036 * Math.sin(t * Math.PI), 7);
    g.set('glow', RED);
    tubeAlong(g, [[q * 0.0335, y + 0.0265, z + 0.05], [q * 0.0345, y + 0.027, z + 0.058], [q * 0.0315, y + 0.0255, z + 0.067]], (t) => 0.0006 + 0.0043 * Math.sin(t * Math.PI), 8);
    g.set('gunmetal', INK);
    dome(g, q, 0.021, y + 0.026, z + 0.128, 0.0042, 0.002, 8);
    g.set('plaster', [2, 1.9, 1.6]);
  }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) {
    const an = -0.5 + (i / 8) * (Math.PI + 1);
    const [c, q] = [Math.cos(an), Math.sin(an)];
    g.set('gilt', r ? OLD : GOLD);
    cone(g, [c * 0.022, y + 0.004 + q * 0.021, z + 0.008 - r * 0.024], [c * (0.036 - r * 0.006), y + 0.004 + q * (0.034 - r * 0.006), z - 0.03 - r * 0.028], 0.0062 - r * 0.0008, 6);
  }
  g.set('gilt', BRONZE);
  const [, h0, h1, hw, hh, hy] = s.hg;
  const N = Math.floor((z - 0.05 - h1) / 0.034);
  for (let i = 0; i < N; i++) {
    g.set('gilt', i % 3 ? BRONZE : GOLD);
    const a = h1 + 0.008 + i * 0.034;
    g.loft([[a, s.br * 1.02], [a + 0.004, s.br * 1.42], [a + 0.026, s.br * 1.18], [a + 0.03, s.br * 1.02]].map(([k, r]) => ring(0, y, k, r, r, 2, 18)));
    g.set('gilt', GOLD);
    g.extrude([[a + 0.002, y + s.br * 1.05], [a + 0.026, y + s.br * 1.05], [a + 0.004, y + s.br * 1.25 + 0.011 + 0.006 * Math.sin((i / N) * Math.PI)]], -0.0019, 0.0019, 0.0006);
  }
  const scales = (x, a, b, lo, hi, r) => {
    for (const q of Q) for (let i = 0; a + i * r * 1.5 < b; i++) for (let k = 0; lo + k * r * 1.5 < hi; k++) {
      const [cz, cy] = [a + i * r * 1.5, lo + k * r * 1.5 + (i % 2 ? r * 0.75 : 0)];
      if (cy > hi) continue;
      g.set('gilt', (i + k) % 3 === 0 ? GOLD : (i * 3 + k) % 2 ? BRONZE : [0.78, 0.46, 0.2]);
      plate(g, q, x + 0.0004 + (i % 2) * 0.0005, [[cz + r * 0.85, cy + r * 0.7], [cz - r * 0.1, cy + r * 0.72], [cz - r * 1.05, cy], [cz - r * 0.1, cy - r * 0.72], [cz + r * 0.85, cy - r * 0.7]], 0.0016);
    }
  };
  scales(hw + 0.0028, h0 + 0.016, h1 - 0.012, hy - hh * 0.62, hy + hh * 0.66, 0.0094);
  bands(g, s, [h0 + 0.001, h1 - 0.008]);
  g.set('gilt', GOLD);
  scroll(g, -1, w + 0.0012, z0 + 0.034, 0.05, 0.04, 0.0185, 5, 0.0028);
  scroll(g, 1, w + 0.0012, z0 + 0.034, 0.012, 0.04, 0.0185, 4, 0.0028);
  gem(g, -1, w + 0.0012, 0.04, 0.084, 0.0095, RED);
  scroll(g, -1, w + 0.0012, 0.11, z1 - 0.016, 0.04, 0.0185, 3, 0.0028);
  for (const q of Q) {
    ribbon(g, q, 0.0166, [[z0 - 0.03, 0.036], [z0 - 0.225, 0.038]], 0.0034);
    ribbon(g, q, 0.0166, [[z0 - 0.06, 0.0], [z0 - 0.2, -0.041], [z0 - 0.228, -0.054]], 0.0034);
    scroll(g, q, 0.0166, z0 - 0.215, z0 - 0.075, 0.012, 0.022, 3, 0.003);
  }
  magTrim(p.mag, s);
}
const MIST = [0.6, 1.9, 2];
export function mistGun(g, hang) {
  const y = 0.022;
  const A = [[[0, -4], [0, 4]], [[-3, 0], [3, 2]], [[-2.4, -3], [2.6, -4]], [[-3, 3.4], [-1, 5]]];
  const B = [[[-3, 3], [3, 3]], [[0, 3], [-2.4, -4]], [[0.6, 0.5], [3.4, -3.6]], [[-3, -0.6], [-1.6, 0.4]]];
  g.set('plaster', [1.75, 1.75, 1.7]);
  g.tube([[0.405, 0.0145], [0.41, 0.0168], [0.765, 0.0158], [0.77, 0.0138]], 18, 0, y);
  g.set('gilt', GOLD);
  for (const z of [0.4, 0.52, 0.645, 0.762]) hoop(g, y, z, 0.0156, 0.01, 0.003);
  for (let i = 0; i < 9; i++) {
    const z = 0.43 + i * 0.0385 + (i > 2 ? 0.006 : 0) + (i > 5 ? 0.006 : 0);
    if (z > 0.75) break;
    g.set('glow', MIST);
    for (const q of Q) for (const [[a, b], [c, d]] of i % 2 ? A : B) ribbon(g, q, 0.0158, [[z + a * 0.0024, y + b * 0.0019], [z + c * 0.0024, y + d * 0.0019]], 0.0021, 0.0014);
  }
  g.set('plaster', [1.9, 1.92, 1.95]);
  g.tube([[0.8, 0.0195], [0.804, 0.0225], [0.996, 0.0225], [0.9995, 0.0195]], 24, 0, y);
  g.set('gilt', GOLD);
  hoop(g, y, 0.799, 0.0215, 0.011, 0.0034);
  hoop(g, y, 0.988, 0.0215, 0.011, 0.0034);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) {
    const [cz, ca] = [0.838 + k * 0.052 + (i % 2) * 0.012, (i / 5) * TAU + k * 0.6];
    const c = (list, r) => tubeAlong(g, list.map(([z, a]) => [Math.cos(ca + a / 0.0228) * 0.0229, y + Math.sin(ca + a / 0.0228) * 0.0229, cz + z]), r, 5);
    c(curl(0, 0, 0.0085, 0, 1.5), [0.0015, 0.0008]);
    c([[0.0085, 0], [0.016, -0.002], [0.024, 0.0015]], [0.0015, 0.0006]);
  }
  g.set('cloth', [1.0, 0.06, 0.08]);
  for (let i = 0; i < 4; i++) {
    const z = 0.7775 + i * 0.0054;
    tubeAlong(g, Array.from({ length: 21 }, (_, j) => [Math.cos((j / 20) * TAU) * 0.0162, y + Math.sin((j / 20) * TAU) * 0.0162, z + (j / 20) * 0.0054]), 0.0029, 6);
  }
  hang.set('cloth', [1.0, 0.06, 0.08]);
  for (const q of Q) {
    tubeAlong(hang, [[q * 0.012, y - 0.013, 0.788], [q * 0.02, y - 0.026, 0.79], [q * 0.019, y - 0.043, 0.788]], 0.0019, 6);
    tubeAlong(hang, Array.from({ length: 13 }, (_, j) => [q * (0.0205 + Math.sin((j / 12) * TAU) * 0.0055), y - 0.015 - Math.cos((j / 12) * TAU) * 0.0085, 0.789 + 0.003 * Math.cos((j / 12) * TAU)]), 0.0019, 6);
    hang.set('plaster', [2, 2, 1.95]);
    const [x, h] = [q * 0.019, y - 0.041];
    for (let i = 0; i < 4; i++) {
      const o = (i % 2 ? 0.0075 : -0.0015) + i * 0.0006;
      hang.box(x - 0.0006, h - 0.0125 * (i + 1) - 0.0018, 0.778 + o, x + 0.0006, h - 0.0125 * i, 0.791 + o, 0);
    }
    hang.set('cloth', [1.0, 0.06, 0.08]);
  }
  for (const q of Q) {
    const x = 0.0212;
    g.set('gilt', GOLD);
    ribbon(g, q, x, [[0.03, 0.033], [0.3, 0.033]], 0.003);
    ribbon(g, q, x, [[0.03, -0.021], [0.225, -0.021]], 0.003);
    scroll(g, q, x, 0.17, 0.235, 0.006, 0.017, 3, 0.0024);
    if (q < 0) scroll(g, q, x, 0.035, 0.108, 0.006, 0.017, 3, 0.0024);
    if (q < 0) gem(g, q, x, 0.006, 0.139, 0.0098, MIST);
    const B0 = [-0.175, -0.066];
    for (const [z, h, r, a, t] of [[0, 0, 0.019, 0, 1.5], [0.034, 0.012, 0.0145, 0.4, 1.4], [-0.037, -0.006, 0.0155, -0.4, 1.5], [0.062, 0.016, 0.0095, 0.8, 1.2]]) ribbon(g, q, 0.0182, curl(B0[0] + z, B0[1] + h, r, a, t, 20), [0.0036, 0.0016], 0.0016);
    ribbon(g, q, 0.0182, wave(-0.255, -0.095, -0.092, 0.003, 4), [0.0014, 0.003], 0.0016);
    g.set('glow', MIST);
    dome(g, q, 0.0184, B0[1], B0[0], 0.0036, 0.0022, 10);
  }
}
const VENOM = [0.75, 2, 0.15];
function scorpion(p, s) {
  const g = p.body;
  const z = s.len - 0.1;
  const limb = [[0.02, 0], [s.wing * 0.4, 0.016], [s.wing * 0.8, -0.012], [s.wing, -0.05]];
  const at = (t) => {
    const k = Math.min(2.999, t * 3);
    const i = Math.floor(k);
    return limb[i].map((v, j) => v + (limb[i + 1][j] - v) * (k - i));
  };
  for (const q of Q) {
    g.set('gilt', GOLD);
    for (const e of Q) tubeAlong(g, limb.map(([x, d], i) => [q * x, 0.022 + e * (0.0155 - i * 0.0022), z + d]), 0.0022, 6);
    for (let i = 0; i < 7; i++) {
      const [x, d] = at(0.1 + i * 0.125);
      const h = 0.0205 - i * 0.0016;
      g.set('gilt', i % 2 ? GOLD : OLD);
      g.loft([[-0.011, 0.72], [-0.003, 1], [0.009, 0.94], [0.011, 0.7]].map(([e, k]) => ring(0, 0, 0, h * k, 0.0098 * k, 2.6, 12).map(([a, b]) => [q * (x + e), 0.022 + a, z + d + b])));
      g.set('gunmetal', [0.72, 0.72, 0.74]);
      cone(g, [q * x, 0.022, z + d + 0.006], [q * (x + 0.007), 0.022, z + d + 0.034 - i * 0.0018], 0.0058 - i * 0.0004, 7);
    }
    g.set('gilt', GOLD);
    for (const e of [-0.0072, 0.0052]) g.loft([[e, 0.0175], [e, 0.0262], [e + 0.002, 0.0262], [e + 0.002, 0.0175]].map(([u, r]) => ring(0, 0, 0, r, r, 2, 20).map(([a, b]) => [q * s.wing + a, 0.022 + u, z - 0.055 + b])), { cap: false });
    g.set('glow', VENOM);
    g.loft([-0.0085, 0.0085].map((e) => ring(0, 0, 0, 0.0062, 0.0062, 2, 12).map(([a, b]) => [q * s.wing + a, 0.022 + e, z - 0.055 + b])));
    g.set('gilt', GOLD);
    tubeAlong(g, [[q * 0.028, 0.012, z + 0.012], [q * 0.05, 0.008, z + 0.04], [q * 0.052, 0.006, z + 0.075], [q * 0.034, 0.008, z + 0.108]], (t) => 0.0105 * (1 - t * 0.9) + 0.0006, 9, 0.7);
    g.set('gunmetal', [0.8, 0.8, 0.82]);
    for (let i = 0; i < 3; i++) cone(g, [q * (0.047 - i * 0.001), 0.007, z + 0.045 + i * 0.016], [q * (0.036 - i * 0.002), 0.007, z + 0.051 + i * 0.016], 0.0032, 6);
  }
  const X = s.w * 0.85 + 0.0035;
  const F = s.w * 0.85;
  for (const q of Q) {
    g.set('glow', VENOM);
    tubeAlong(g, [[q * X, 0.012, 0.115], [q * X, 0.012, 0.25]], 0.0068, 12);
    g.set('gilt', GOLD);
    for (const a of [0.108, 0.148, 0.184, 0.22, 0.25]) tubeAlong(g, [[q * X, 0.012, a], [q * X, 0.012, a + 0.006]], a === 0.108 || a === 0.25 ? 0.0094 : 0.0082, 12);
    g.set('glow', VENOM);
    tubeAlong(g, [[q * X, 0.012, 0.256], [q * 0.024, 0.004, 0.29], [q * 0.026, 0.002, 0.33], [q * 0.024, 0.01, z - 0.022]], 0.0024, 7);
    g.set('gilt', GOLD);
    ribbon(g, q, F, [[-0.1, 0.0275], [0.1, 0.0275]], 0.0028);
    scroll(g, q, F, -0.09, 0.09, 0.007, 0.0135, 5, 0.0022);
    for (let i = 0; i < 6; i++) {
      const c = [-0.145 - i * 0.031, -0.01 - i * 0.0075 + (i > 3 ? (i - 3) * 0.004 : 0)];
      const r = 0.0175 - i * 0.0013;
      g.set('gilt', i % 2 ? OLD : GOLD);
      plate(g, q, F + i * 0.0002, [[c[0] + r, c[1] + r * 0.75], [c[0] - r * 0.6, c[1] + r * 0.95], [c[0] - r * 0.95, c[1]], [c[0] - r * 0.6, c[1] - r * 0.95], [c[0] + r, c[1] - r * 0.75], [c[0] + r * 0.62, c[1]]], 0.0024);
    }
  }
  g.set('gilt', GOLD);
  g.extrude([[-0.336, 0.03], [-0.356, 0.036], [-0.382, 0.062], [-0.386, 0.086], [-0.372, 0.066], [-0.35, 0.05]], -0.0052, 0.0052, 0.002);
}
function topTrim(g, y, z0, z1) {
  g.set('gilt', GOLD);
  for (const q of Q) g.box(Math.min(q * 0.0102, q * 0.0122), y + 0.0005, z0, Math.max(q * 0.0102, q * 0.0122), y + 0.0066, z1, 0.0006);
  for (let z = z0 + 0.02; z < z1 - 0.006; z += 0.04) g.box(-0.0106, y + 0.003, z - 0.0002, 0.0106, y + 0.0093, z + 0.0057, 0.0012);
}
export function scopeTrim(g, y, z0) {
  g.set('gilt', GOLD);
  for (const [d, r, w] of [[0.008, 0.0222, 0.006], [0.036, 0.0222, 0.005], [0.103, 0.0192, 0.006], [0.128, 0.0192, 0.006], [0.222, 0.0272, 0.007], [0.266, 0.028, 0.008]]) hoop(g, y, z0 + d, r, w, 0.0016, 24);
}
const THEME = { rifle_silenced: snake, shotgun_foreman: foreman, rifle_mil: military, smg_sup556: circuit, sniper_amr: dragon, bow_steel: scorpion };
export function goldParts(p, s, id) {
  if (Geo.lod > 1 || !THEME[id]) return;
  THEME[id](p, s);
  if (!s.rec) return;
  if (s.scope) scopeTrim(p.glass, ...s.scope);
  else topTrim(p.body, s.rail - 0.006, s.rec[0] + 0.02, s.hg[0] === 'rail' ? s.hg[2] - 0.01 : s.rec[1] - 0.01);
}
