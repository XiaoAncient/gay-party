
import { Geo, SCALE, ring } from './fshape.js';
import { band, grip, rivet, slab, wrap } from './fblades.js';
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ramp = (list, u) => {
  let i = 1;
  while (i < list.length - 1 && u > list[i][0]) i++;
  const [[a, p], [b, q]] = [list[i - 1], list[i]];
  return mix(p, q, clamp((u - a) / (b - a || 1)));
};
const GOLD = [1.95, 1.45, 0.5];
const STEEL = [0.86, 0.87, 0.9];
const DARK = [0.2, 0.2, 0.23];
const BLACK = [0.13, 0.13, 0.15];
const BONE = [1.7, 1.6, 1.32];
function blade(g, n, at, col, { mat = 'gunmetal', edge = 'gunmetal', rows = 1, tip = 0.35 } = {}) {
  const P = Array.from({ length: n + 1 }, (_, i) => at(i / n));
  const V = (x, [z, y]) => [x, y, z];
  const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  for (let i = 0; i < n; i++) {
    const [a, b] = [P[i], P[i + 1]];
    const [ua, ub] = [i / n, (i + 1) / n];
    const ta = a.t * (i / n > 1 - tip ? 0.45 + (0.55 * (1 - i / n)) / tip : 1);
    const tb = b.t * ((i + 1) / n > 1 - tip ? 0.45 + (0.55 * (1 - (i + 1) / n)) / tip : 1);
    for (const s of [-1, 1]) {
      const put = (q, k, va, vb) => {
        const [A, B, C] = q;
        const d1 = B.map((v, j) => v - A[j]);
        const d2 = C.map((v, j) => v - A[j]);
        let m = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]];
        const l = Math.hypot(...m);
        if (l < 1e-12) m = [s, 0, 0];
        else m = m.map((v) => (v / l) * (m[0] * s < 0 ? -1 : 1));
        const uv = [[ua, va], [ub, va], [ub, vb], [ua, vb]];
        const scale = SCALE[g.mat];
        for (const j of [0, 1, 2, 0, 2, 3]) {
          g.col = col(uv[j][0], k, uv[j][1]);
          g.vert(q[j], m, q[j][2] * scale, -q[j][1] * scale);
        }
      };
      g.set(edge);
      put([V(0, a.e), V(0, b.e), V(s * tb, b.g), V(s * ta, a.g)], 0, 0, 1);
      for (let r = 0; r < rows; r++) {
        const [k, q] = [r / rows, (r + 1) / rows];
        g.set(mat);
        put([V(s * ta, lerp(a.g, a.s, k)), V(s * tb, lerp(b.g, b.s, k)), V(s * tb, lerp(b.g, b.s, q)), V(s * ta, lerp(a.g, a.s, q))], 1, k, q);
      }
    }
    g.set(mat, col(ua, 2, 1));
    const m = a.s[0] !== b.s[0] || a.s[1] !== b.s[1];
    if (m) {
      const d = [b.s[0] - a.s[0], b.s[1] - a.s[1]];
      const l = Math.hypot(...d);
      let nn = [0, d[0] / l, -d[1] / l];
      if (nn[1] * (a.s[1] - a.e[1]) + nn[2] * (a.s[0] - a.e[0]) < 0) nn = nn.map((v) => -v);
      g.quad(V(-ta, a.s), V(-tb, b.s), V(tb, b.s), V(ta, a.s), undefined, [nn, nn, nn, nn]);
    }
  }
  const [r] = P;
  g.set(mat, col(0, 2, 1));
  const q = [V(-r.t, r.s), V(r.t, r.s), V(r.t, r.g), V(-r.t, r.g)];
  const back = [0, 0, -1];
  g.quad(...q, undefined, [back, back, back, back]);
}
const line = (g, mat, col, [z0, y0], [z1, y1], w, x) => {
  const l = Math.hypot(z1 - z0, y1 - y0) || 1;
  const n = [(-(y1 - y0) / l) * w * 0.5, ((z1 - z0) / l) * w * 0.5];
  slab(g, mat, col, [[z0 - n[0], y0 - n[1]], [z1 - n[0], y1 - n[1]], [z1 + n[0], y1 + n[1]], [z0 + n[0], y0 + n[1]]], x, 0.0002);
};
const hoop = (g, mat, col, z, y, R, r, w = 1.15) => {
  g.set(mat, col).loft(Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return ring(0, 0, 0, r * w, r, 2.6, 10).map(([x, q]) => [x, y + Math.sin(a) * (R + q), z + Math.cos(a) * (R + q)]);
  }), { cap: false });
};
const screw = (g, col, x, y, z, r) => {
  rivet(g, col, x, y, z, r);
  for (const a of [0, 1.05, 2.1]) line(g, 'gunmetal', BLACK, [z - Math.cos(a) * r * 0.55, y - Math.sin(a) * r * 0.55], [z + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55], r * 0.26, x + 0.0017);
};
const FADE = [[0, [1.95, 1.5, 0.35]], [0.3, [1.95, 0.85, 0.3]], [0.55, [1.85, 0.42, 0.75]], [0.8, [0.95, 0.35, 1.7]], [1, [0.4, 0.5, 1.95]]];
const FLY = { z: 0.056, y: 0.0074, half: 0.0062, back: -0.074 };
function flyHalf(side) {
  const g = new Geo(6000);
  const [z0, z1] = [FLY.back - FLY.z, 0.0075];
  const { half: h } = FLY;
  for (const s of [-1, 1]) {
    const x = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    const plate = (pts, c, a = 0.0032, b = 0.0064, e = 0.0008, mat = 'gunmetal') => g.set(mat, c).extrude(pts, ...x(a, b), e);
    const cap = (z, k, r = h) => Array.from({ length: 9 }, (_, i) => {
      const a = (-Math.PI / 2 + (i / 8) * Math.PI) * 1;
      return [z + k * Math.cos(a) * r * 0.9, Math.sin(a) * r];
    });
    plate([...cap(z1 - h * 0.9, 1), [z1 - 0.022, h], [z1 - 0.022, -h]], STEEL);
    plate([...cap(z0 + h * 0.9, -1), [z0 + 0.015, h], [z0 + 0.015, -h]], STEEL);
    for (const q of [-1, 1]) plate([[z0 + 0.014, q * h], [z1 - 0.021, q * h], [z1 - 0.021, q * (h - 0.0026)], [z0 + 0.014, q * (h - 0.0026)]], STEEL);
    for (let i = 1; i < 5; i++) {
      const z = z0 + 0.0145 + ((z1 - 0.0215 - z0 - 0.0145) * i) / 5;
      plate([[z - 0.0042, -h + 0.002], [z + 0.0006, -h + 0.002], [z + 0.0042, h - 0.002], [z - 0.0006, h - 0.002]], STEEL);
    }
    for (let i = 0; i < 14; i++) {
      const [a, b] = [i / 14, (i + 1) / 14].map((k) => z0 + 0.008 + (z1 - 0.012 - z0) * k);
      plate([[a, side * h * 0.98], [b, side * h * 0.98], [b, side * (h - 0.0019)], [a, side * (h - 0.0019)]], ramp(FADE, 1 - i / 13), 0.0062, 0.0069, 0.0002, 'gilt');
    }
  }
  g.set('gunmetal', DARK).box(-0.0032, side > 0 ? h - 0.0022 : -h, z0 + 0.012, 0.0032, side > 0 ? h : -h + 0.0022, z1 - 0.03, 0.0004);
  rivet(g, GOLD, 0.0062, 0, z0 + 0.0075, 0.0026);
  screw(g, GOLD, 0.0062, 0, 0, 0.0043);
  if (side < 0) {
    g.set('gunmetal', GOLD).box(-0.0022, -h - 0.001, z0 - 0.006, 0.0022, h * 0.6, z0 + 0.001, 0.0007);
    g.set('gunmetal', GOLD).box(-0.0036, h * 0.35, z0 - 0.0065, 0.0036, h * 0.9, z0 - 0.0015, 0.0007);
  }
  return g;
}
function flyBlade() {
  const g = new Geo(6000);
  const Y = -FLY.y;
  const L = 0.128;
  slab(g, 'gunmetal', STEEL, [[-0.007, Y - 0.0125], [0.012, Y - 0.0125], [0.02, Y - 0.0118], [0.02, Y + 0.0118], [0.012, Y + 0.0125], [-0.007, Y + 0.0125]], 0.0026, 0.0006);
  for (const s of [-1, 1]) rivet(g, GOLD, 0.0024, Y + s * 0.0085, 0.0125, 0.0022);
  const at = (u) => {
    const z = 0.019 + u * L;
    const clip = clamp((u - 0.52) / 0.48);
    const belly = clamp((u - 0.6) / 0.4);
    const s = Y + 0.0112 - 0.0088 * clip ** 1.15 - 0.0016 * Math.sin(clip * Math.PI);
    const e = Y - 0.0122 + 0.0146 * belly ** 2.4;
    return { e: [z, Math.min(e, s)], g: [z, e + (s - e) * (0.42 - 0.1 * belly)], s: [z, s], t: 0.0021 };
  };
  blade(g, 34, at, (u, k, v) => (k === 0 ? mix(ramp(FADE, u), [2, 2, 2], 0.62) : ramp(FADE, clamp(u + (v - 0.5) * 0.12)).map((c) => c * (k === 2 ? 0.7 : 1))), { mat: 'gilt', rows: 2 });
  slab(g, 'gunmetal', [0.3, 0.16, 0.34], [[0.034, Y + 0.0058], [0.078, Y + 0.0056], [0.081, Y + 0.0044], [0.078, Y + 0.0032], [0.034, Y + 0.003]], 0.0024, 0.0002);
  for (const z of [0.0885, 0.0955]) rivet(g, [0.16, 0.1, 0.2], 0.0009, Y + 0.0042, z, 0.0019);
  return g;
}
function butterfly() {
  const g = new Geo(6000);
  g.M = { o: [0, FLY.y, FLY.z], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1] };
  const h = flyHalf(1);
  copy(g, h);
  g.M = null;
  return g;
}
function copy(g, h) {
  const save = [g.mat, g.col];
  for (let i = 0; i < h.n; i++) {
    const F = i * 8;
    const B = i * 32;
    g.mat = h.u8[B + 28];
    g.col = [0, 1, 2].map((c) => h.u8[B + 24 + c] / 128);
    g.vert([h.f[F], h.f[F + 1], h.f[F + 2]], [0, 1, 2].map((c) => h.i8[B + 12 + c] / 127), h.f[F + 4], h.f[F + 5]);
  }
  [g.mat, g.col] = save;
}
const CLAW = { z: -0.047, R: 0.092, turn: 1.5 };
function karambit() {
  const g = new Geo(12000);
  const spine = [[-0.05, 0.0135], [-0.03, 0.0155], [0, 0.0155], [0.03, 0.0135], [0.05, 0.011]];
  const wave = Array.from({ length: 27 }, (_, i) => {
    const z = 0.05 - (i / 26) * 0.1;
    return [z, -0.0135 - 0.0024 * Math.cos((z / 0.0245) * Math.PI)];
  });
  slab(g, 'gunmetal', DARK, [...spine, ...wave], 0.0046, 0.0012);
  const inset = (k) => [...spine, ...wave].map(([z, y]) => [z * 0.95, y * k]);
  slab(g, 'polymer', [0.3, 0.05, 0.06], inset(0.84), 0.0088, 0.0026);
  for (let i = 0; i < 9; i++) {
    const z = -0.04 + i * 0.0098;
    const pts = Array.from({ length: 6 }, (_, j) => [z + 0.005 * Math.sin(j * 1.25 + i * 1.9), -0.0098 + j * 0.0042]);
    for (let j = 0; j < 5; j++) line(g, 'gunmetal', i % 3 === 1 ? [1.9, 0.5, 0.2] : [1.35, 0.13, 0.12], pts[j], pts[j + 1], 0.0021 - 0.0005 * (i % 2), 0.0089);
  }
  for (const z of [-0.032, 0.03]) screw(g, GOLD, 0.0084, 0.001, z, 0.0036);
  hoop(g, 'gunmetal', DARK, 0.0665, 0.0005, 0.0162, 0.0042, 1.2);
  hoop(g, 'gilt', GOLD, 0.0665, 0.0005, 0.0124, 0.0012, 1.5);
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.3;
    g.set('gunmetal', STEEL).box(-0.0034, 0.0005 + Math.sin(a) * 0.0205 - 0.0008, 0.0665 + Math.cos(a) * 0.0205 - 0.0008, 0.0034, 0.0005 + Math.sin(a) * 0.0205 + 0.0008, 0.0665 + Math.cos(a) * 0.0205 + 0.0008, 0.0003);
  }
  const { z: Z, R, turn } = CLAW;
  const pt = (a, r) => [Z - Math.sin(a) * r, -R + Math.cos(a) * r];
  const at = (u) => {
    const a = u * turn;
    const w = 0.0145 * (1 - u ** 1.7) + 0.0004;
    const mid = R - 0.001 - u * 0.004;
    return { e: pt(a, mid - w), g: pt(a, mid - w * 0.12), s: pt(a, mid + w * 0.92), t: 0.0025 };
  };
  const marble = (u, v) => {
    const k = Math.sin(u * 17 + Math.sin(v * 5 + u * 9) * 2.1) + 0.55 * Math.sin(u * 41 + v * 8);
    return k > 0.75 ? [1.9, 0.62, 0.18] : k > -0.1 ? [1.55, 0.12, 0.12] : k > -0.8 ? [0.55, 0.05, 0.08] : [0.12, 0.1, 0.14];
  };
  blade(g, 64, at, (u, k, v) => (k === 0 ? [2, 1.86, 1.8] : k === 2 ? [0.16, 0.12, 0.15] : marble(u, v)), { mat: 'gilt', rows: 6, tip: 0.3 });
  for (let i = 0; i < 6; i++) {
    const a = 0.1 + i * 0.075;
    slab(g, 'gunmetal', DARK, [pt(a, R + 0.011), pt(a + 0.02, R + 0.0156), pt(a + 0.055, R + 0.0125), pt(a + 0.055, R + 0.0085), pt(a, R + 0.0085)], 0.0023, 0.0004);
  }
  return g;
}
const JADE = [[0, [0.1, 0.42, 0.34]], [0.35, [0.18, 1.35, 0.75]], [0.7, [0.5, 1.9, 0.72]], [1, [1.5, 1.95, 0.6]]];
function m9() {
  const g = new Geo(12000);
  grip(g, 'polymer', [0.26, 0.3, 0.24], 0.0156, [[-0.066, 0.9], [-0.06, 1.08], [-0.03, 1.02], [0, 1.05], [0.03, 1], [0.047, 1.04]], 0.82);
  for (let i = 0; i < 9; i++) band(g, i % 2 ? [0.16, 0.18, 0.15] : [0.36, 0.41, 0.32], 0.0172, -0.055 + i * 0.0108, -0.0488 + i * 0.0108, 0.82, 'polymer');
  g.set('gunmetal', DARK).loft([[-0.083, 0.86], [-0.08, 1], [-0.069, 1], [-0.066, 0.9]].map(([z, k]) => ring(0, 0, z, 0.0128 * k, 0.0165 * k, 4, 16)));
  g.set('gunmetal', GOLD).box(-0.0142, -0.004, -0.0785, 0.0142, 0.004, -0.0715, 0.001);
  line(g, 'gunmetal', BLACK, [-0.084, 0], [-0.066, 0], 0.0036, 0.0133);
  slab(g, 'gunmetal', DARK, [[0.048, 0.02], [0.057, 0.02], [0.0575, -0.018], [0.064, -0.0295], [0.06, -0.033], [0.05, -0.024], [0.047, -0.018]], 0.0092, 0.0016);
  hoop(g, 'gunmetal', DARK, 0.0525, 0.0315, 0.0112, 0.0036, 1.35);
  hoop(g, 'gilt', JADE[2][1], 0.0525, 0.0315, 0.0083, 0.0009, 2.2);
  for (const y of [-0.012, 0.012]) screw(g, GOLD, 0.0088, y, 0.0525, 0.0026);
  const L = 0.198;
  const at = (u) => {
    const z = 0.057 + u * L;
    const clip = clamp((u - 0.68) / 0.32);
    const belly = clamp((u - 0.72) / 0.28);
    const s = 0.0165 - 0.0125 * clip ** 0.8 - 0.004 * clip * (1 - clip);
    const e = -0.0172 + 0.0208 * belly ** 2.1;
    return { e: [z, Math.min(e, s)], g: [z, e + (s - e) * (0.36 - 0.06 * belly)], s: [z, s], t: 0.0028 };
  };
  blade(g, 40, at, (u, k, v) => (k === 0 ? mix(ramp(JADE, u), [2, 2, 1.9], 0.55) : ramp(JADE, clamp(u * 0.95 + (0.5 - v) * 0.2 + 0.03 * Math.sin(u * 30))).map((c) => c * (k === 2 ? 0.6 : 1))), { mat: 'gilt', rows: 3 });
  for (let i = 0; i < 13; i++) {
    const z = 0.072 + i * 0.0085;
    slab(g, 'gunmetal', i % 2 ? [0.5, 0.6, 0.52] : STEEL, [[z, 0.0162], [z + 0.0014, 0.0228], [z + 0.0036, 0.0222], [z + 0.0072, 0.0162]], 0.0026, 0.0006);
  }
  slab(g, 'gunmetal', [0.05, 0.16, 0.13], [[0.074, 0.0098], [0.17, 0.0098], [0.174, 0.0076], [0.17, 0.0052], [0.074, 0.0052]], 0.0031, 0.0003);
  slab(g, 'gunmetal', BLACK, [[0.187, 0.006], [0.205, 0.0058], [0.207, 0.0036], [0.205, 0.0014], [0.187, 0.0012], [0.185, 0.0036]], 0.0031, 0.0003);
  return g;
}
function skeleton() {
  const g = new Geo(14000);
  const steel = [0.24, 0.24, 0.28];
  for (const s of [-1, 1]) {
    slab(g, 'gunmetal', steel, [[-0.06, s * 0.0055], [-0.045, s * 0.0118], [-0.015, s * 0.0148], [0.02, s * 0.0138], [0.05, s * 0.0158], [0.05, s * 0.0098], [0.02, s * 0.0092], [-0.015, s * 0.0102], [-0.045, s * 0.0072], [-0.058, s * 0.0008]], 0.0038, 0.001);
  }
  for (let i = 0; i < 7; i++) {
    const z = -0.041 + i * 0.0145;
    const k = 1 - Math.abs(i - 3.5) * 0.05;
    slab(g, 'plaster', BONE, [[z - 0.0052, -0.0028 * k], [z - 0.0028, -0.0043 * k], [z + 0.0028, -0.0043 * k], [z + 0.0052, -0.0028 * k], [z + 0.0052, 0.0028 * k], [z + 0.0028, 0.0043 * k], [z - 0.0028, 0.0043 * k], [z - 0.0052, 0.0028 * k]], 0.0058, 0.0016);
    for (const s of [-1, 1]) line(g, 'plaster', BONE, [z, s * 0.0036], [z - 0.0052, s * 0.0112], 0.0031, 0.0047);
    rivet(g, [0.35, 0.3, 0.24], 0.0056, 0, z, 0.0014);
  }
  wrap(g, 'cloth', [0.16, 0.16, 0.18], 0.0148, -0.012, 0.012, 4, { slant: 0.4, thick: 0.0021, w: 0.42 });
  hoop(g, 'gunmetal', steel, -0.076, 0, 0.0158, 0.0042, 1.05);
  const Z = -0.0985;
  const skull = Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2;
    const jaw = Math.cos(a) < -0.35 ? 0.72 : 1;
    return [Z - Math.cos(a) * 0.0118 * (Math.cos(a) < 0 ? 1.05 : 1), Math.sin(a) * 0.0102 * jaw];
  });
  slab(g, 'plaster', BONE, skull, 0.0072, 0.0028);
  for (const s of [-1, 1]) {
    rivet(g, BLACK, 0.0066, s * 0.0043, Z - 0.0022, 0.0029);
    rivet(g, [1.9, 0.2, 0.12], 0.0072, s * 0.0043, Z - 0.0022, 0.0011);
  }
  slab(g, 'gunmetal', BLACK, [[Z + 0.0018, 0], [Z + 0.0046, -0.0014], [Z + 0.0046, 0.0014]], 0.0076, 0.0002);
  for (let i = -2; i <= 2; i++) line(g, 'gunmetal', BLACK, [Z + 0.0068, i * 0.0021], [Z + 0.0112, i * 0.0019], 0.0008, 0.0076);
  slab(g, 'gunmetal', BONE.map((v) => v * 0.8), [[0.049, 0.019], [0.056, 0.0225], [0.06, 0.018], [0.06, -0.018], [0.056, -0.0225], [0.049, -0.019]], 0.0062, 0.0014);
  const at = (u) => {
    const z = 0.059 + u * 0.168;
    const top = clamp((u - 0.45) / 0.55);
    const s = 0.0152 - 0.0142 * top ** 1.9;
    const e = -0.0152 - 0.0022 * Math.sin(u * 3.1) + 0.0168 * clamp((u - 0.5) / 0.5) ** 2;
    return { e: [z, Math.min(e, s)], g: [z, e + (s - e) * 0.34], s: [z, s], t: 0.0027 };
  };
  blade(g, 36, at, (u, k) => (k === 0 ? [1.9, 1.9, 1.86] : k === 2 ? [0.3, 0.3, 0.34] : [0.17, 0.17, 0.21]), { rows: 2 });
  for (let i = 0; i < 6; i++) {
    const z = 0.075 + i * 0.0172;
    const k = 1 - i * 0.09;
    line(g, 'plaster', BONE, [z, -0.0012], [z + 0.0112, 0.0002], 0.003 * k, 0.003);
    for (const s of [-1, 1]) line(g, 'plaster', BONE, [z + 0.004, 0], [z - 0.0028, (s > 0 ? 0.0104 : -0.0062) * k], 0.0019 * k, 0.003);
  }
  return g;
}
const FLIP = { z: 0.054, y: 0.001 };
function flipHandle() {
  const g = new Geo(9000);
  const top = [[0.066, 0.0085], [0.05, 0.0148], [0.02, 0.0152], [-0.03, 0.0142], [-0.074, 0.013], [-0.086, 0.0065]];
  const low = [[-0.088, -0.004], [-0.077, -0.0138], [-0.052, -0.013], [-0.026, -0.0154], [0, -0.0122], [0.02, -0.015], [0.04, -0.0124], [0.055, -0.0142], [0.066, -0.0075]];
  for (const s of [-1, 1]) {
    const x = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    g.set('gunmetal', STEEL).extrude([...top, ...low], ...x(0.0024, 0.0044), 0.0005);
    g.set('polymer', [0.15, 0.15, 0.17]).extrude([...top, ...low].map(([z, y]) => [z * 0.96, y * 0.9]), ...x(0.0042, 0.0082), 0.0018);
    for (let i = 0; i < 18; i++) {
      const z = -0.074 + i * 0.0072;
      g.set('polymer', i % 2 ? [0.3, 0.3, 0.34] : [0.22, 0.22, 0.25]).extrude([[z - 0.0042, -0.0098], [z - 0.0014, -0.0098], [z + 0.0062, 0.0102], [z + 0.0034, 0.0102]], ...x(0.0081, 0.0085), 0.0001);
    }
  }
  g.set('gunmetal', STEEL).box(-0.0024, 0.0085, -0.078, 0.0024, 0.0125, 0.03, 0.0006);
  for (const [z, y] of [[-0.07, 0.004], [0.022, 0.0065], [-0.024, 0.0055]]) screw(g, GOLD, 0.0078, y, z, 0.0025);
  g.set('gilt', GOLD).loft([[0.0074, 0.0072], [0.0096, 0.0068], [0.0098, 0.0044]].map(([x, r]) => ring(0, 0, 0, r, r, 2, 20).map(([a, b]) => [x, FLIP.y + a, FLIP.z + b])));
  g.set('gilt', GOLD).loft([[0.0074, 0.0072], [0.0096, 0.0068], [0.0098, 0.0044]].map(([x, r]) => ring(0, 0, 0, r, r, 2, 20).map(([a, b]) => [-x, FLIP.y + a, FLIP.z + b])));
  g.set('gunmetal', GOLD).box(0.0086, 0.001, -0.082, 0.0122, 0.0075, -0.074, 0.0008);
  g.set('gunmetal', GOLD).box(0.0112, 0.0016, -0.078, 0.0126, 0.0069, -0.02, 0.0006);
  return g;
}
function flipBlade() {
  const g = new Geo(9000);
  slab(g, 'gunmetal', STEEL, Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * Math.PI * 2) * 0.0098, Math.sin((i / 16) * Math.PI * 2) * 0.0098]), 0.0021, 0.0004);
  const at = (u) => {
    const z = 0.004 + u * 0.133;
    const clip = clamp((u - 0.42) / 0.58);
    const belly = clamp((u - 0.55) / 0.45);
    const s = 0.0108 + 0.0035 * Math.sin(clamp(u / 0.42) * Math.PI) * 0.6 - 0.0092 * clip ** 1.35;
    const e = -0.0118 - 0.0016 * Math.sin(u * 2.6) + 0.0152 * belly ** 2.2;
    return { e: [z, Math.min(e, s)], g: [z, e + (s - e) * 0.38], s: [z, s], t: 0.002 };
  };
  const tiger = (u, v) => {
    const k = Math.sin((u * 1.25 + v * 0.16 + 0.03 * Math.sin(v * 7 + u * 20)) * 44);
    return k > 0.45 ? [0.34, 0.15, 0.05] : k > 0.1 ? [1.25, 0.68, 0.16] : [1.95, 1.42, 0.42];
  };
  blade(g, 88, at, (u, k, v) => (k === 0 ? [2, 1.85, 1.3] : k === 2 ? [0.9, 0.6, 0.2] : tiger(u, v)), { mat: 'gilt', rows: 5 });
  for (const s of [-1, 1]) g.set('gunmetal', DARK).loft([[0.002, 0.0036], [0.0052, 0.0036], [0.0058, 0.0024]].map(([x, r]) => ring(0, 0, 0, r, r, 2, 12).map(([a, b]) => [s * x, 0.0068 + a, 0.0235 + b])));
  return g;
}
function kukri() {
  const g = new Geo(16000);
  grip(g, 'plank', [0.78, 0.42, 0.24], 0.0165, [[-0.07, 1.22], [-0.055, 1.1], [-0.03, 0.96], [-0.006, 1.02], [0, 1.12], [0.006, 1.02], [0.032, 0.96], [0.05, 1.02]], 0.76);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) line(g, 'plank', [0.44, 0.2, 0.11], [-0.055 + i * 0.004, s * (0.003 + i * 0.0032)], [0.045 - i * 0.003, s * (0.0022 + i * 0.0028)], 0.0008, 0.0126 - i * 0.0016);
  band(g, GOLD, 0.0198, -0.0035, 0.0035, 0.76, 'gilt');
  g.set('gilt', GOLD).loft([[-0.084, 0.55], [-0.081, 1.02], [-0.074, 1.26], [-0.068, 1.24]].map(([z, k]) => ring(0, 0, z, 0.0165 * 0.76 * k, 0.0165 * k, 2.4, 18)));
  g.set('gilt', GOLD).loft([[0.047, 1.02], [0.05, 1.12], [0.064, 1.05], [0.069, 0.9]].map(([z, k]) => ring(0, 0, z, 0.0165 * 0.66 * k, 0.0165 * k, 2.6, 18)));
  for (let i = 0; i < 3; i++) band(g, [1.1, 0.78, 0.26], 0.0186, 0.052 + i * 0.0045, 0.0535 + i * 0.0045, 0.66);
  const at = (u) => {
    const z = 0.067 + u * 0.268;
    const drop = -0.052 * clamp((u - 0.22) / 0.78) ** 1.35;
    const wide = 0.0152 + 0.0152 * Math.exp(-(((u - 0.7) / 0.21) ** 2)) - 0.0012;
    const end = clamp((u - 0.78) / 0.22);
    const s = 0.0135 + 0.006 * Math.sin(clamp(u / 0.45) * Math.PI) + drop - 0.006 * end ** 2;
    const e = s - (wide + 0.0135) * (1 - end ** 2.2) - 0.0002;
    return { e: [z, e], g: [z, e + (s - e) * 0.24], s: [z, s], t: 0.0034 };
  };
  const wave = (u, v) => {
    const r = Math.sin((v * 3.4 + 0.55 * Math.sin(u * 19) + 0.3 * Math.sin(u * 43 + v * 6)) * 4.2);
    return r > 0.35 ? [1.3, 1.34, 1.42] : r > -0.35 ? [0.78, 0.82, 0.92] : [0.38, 0.41, 0.5];
  };
  blade(g, 84, at, (u, k, v) => (k === 0 ? [1.9, 1.92, 1.96] : k === 2 ? [0.5, 0.52, 0.58] : wave(u, v)), { mat: 'gilt', rows: 10, tip: 0.2 });
  slab(g, 'gunmetal', BLACK, [[0.079, -0.0117], [0.0815, -0.0055], [0.085, -0.0082], [0.0885, -0.0055], [0.091, -0.0117]], 0.0036, 0.0002);
  for (let i = 0; i < 12; i++) {
    const [a, b] = [at(0.03 + i * 0.045), at(0.03 + (i + 1) * 0.045)];
    line(g, 'gilt', GOLD, [a.s[0], a.s[1] - 0.0034], [b.s[0], b.s[1] - 0.0034], 0.0012, 0.0037);
  }
  return g;
}
function bowie() {
  const g = new Geo(14000);
  grip(g, 'plaster', [1.45, 1.24, 0.92], 0.0162, [[-0.07, 1.1], [-0.05, 1.02], [-0.025, 1.1], [0, 1.0], [0.025, 1.07], [0.046, 1.0]], 0.78);
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2;
    const z0 = -0.064 + ((i * 37) % 11) * 0.0035;
    const z1 = 0.04 - ((i * 53) % 13) * 0.003;
    const c = [Math.cos(a) * 0.0131, Math.sin(a) * 0.0168];
    g.set('plank', [0.55, 0.34, 0.2]).loft([[z0, 0.0004], [z0 + 0.012, 0.0013], [(z0 + z1) / 2, 0.0011], [z1 - 0.01, 0.0014], [z1, 0.0004]].map(([z, r], j) => ring(c[0] + Math.sin(j * 2 + i) * 0.0008, c[1] + Math.cos(j * 2 + i) * 0.0008, z, r, r, 2, 5)));
  }
  g.set('gilt', GOLD).loft([[-0.086, 0.5], [-0.0835, 0.95], [-0.074, 1.2], [-0.068, 1.16]].map(([z, k]) => ring(0, 0, z, 0.0128 * k, 0.0165 * k, 2.3, 18)));
  slab(g, 'gilt', GOLD, [[0.046, 0.016], [0.044, 0.028], [0.038, 0.036], [0.044, 0.0395], [0.052, 0.034], [0.0565, 0.018], [0.0565, -0.018], [0.063, -0.031], [0.071, -0.0345], [0.067, -0.0405], [0.056, -0.036], [0.048, -0.024], [0.046, -0.014]], 0.0078, 0.002);
  band(g, [0.7, 0.09, 0.09], 0.0172, 0.043, 0.0462, 0.8);
  const L = 0.262;
  const at = (u) => {
    const z = 0.056 + u * L;
    const clip = clamp((u - 0.66) / 0.34);
    const belly = clamp((u - 0.68) / 0.32);
    const s = 0.0195 - 0.0255 * clip ** 0.75 + 0.0195 * clip ** 2.1 - 0.0005;
    const e = -0.0215 - 0.0018 * Math.sin(u * 3) + 0.0342 * belly ** 2.2;
    return { e: [z, Math.min(e, s)], g: [z, e + (s - e) * (0.34 - 0.05 * belly)], s: [z, s], t: 0.0032 };
  };
  const burnt = (u, v) => {
    const k = Math.sin(u * 13 + 1.2 * Math.sin(v * 4 + u * 7)) + Math.sin(v * 6 - u * 23 + 1);
    return k > 1.0 ? [0.3, 0.72, 1.9] : k > 0.3 ? [0.32, 0.38, 1.35] : k > -0.35 ? [0.98, 0.4, 0.95] : k > -1 ? [1.8, 0.98, 0.36] : [1.9, 1.55, 0.72];
  };
  blade(g, 72, at, (u, k, v) => (k === 0 ? [1.95, 1.95, 1.9] : k === 2 ? [0.6, 0.5, 0.5] : burnt(u, v)), { mat: 'gilt', rows: 8 });
  slab(g, 'gunmetal', [0.12, 0.14, 0.32], [[0.078, 0.0128], [0.205, 0.0128], [0.21, 0.0102], [0.205, 0.0078], [0.078, 0.0078]], 0.0035, 0.0003);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    line(g, 'gilt', GOLD, [0.067, -0.0005], [0.067 + Math.cos(a) * 0.0055, -0.0005 + Math.sin(a) * 0.0055], 0.002, 0.0036);
  }
  return g;
}
function shadow() {
  const g = new Geo(12000);
  grip(g, 'polymer', [0.17, 0.16, 0.2], 0.0145, [[-0.046, 0.8], [-0.043, 1.2], [-0.034, 1.18], [-0.024, 0.98], [0, 1.08], [0.024, 0.98], [0.034, 1.18], [0.043, 1.2], [0.046, 0.8]], 0.86);
  for (let i = 0; i < 6; i++) band(g, i % 2 ? [0.1, 0.1, 0.12] : [0.3, 0.26, 0.38], 0.0153, -0.0205 + i * 0.0072, -0.0165 + i * 0.0072, 0.86, 'polymer');
  for (const s of [-1, 1]) g.set('gilt', [1.0, 0.45, 1.9]).loft([[0.0445, 0.0098], [0.0475, 0.009], [0.0482, 0.004]].map(([z, r]) => ring(0, 0, s * z, r * 0.8, r, 2, 14)));
  g.set('gunmetal', DARK).box(-0.0042, -0.042, -0.0085, 0.0042, -0.01, 0.0085, 0.0012);
  slab(g, 'gunmetal', [0.3, 0.26, 0.38], [[-0.028, -0.034], [-0.0205, -0.0425], [0, -0.0465], [0.0205, -0.0425], [0.028, -0.034], [0.019, -0.0375], [0, -0.0395], [-0.019, -0.0375]], 0.0062, 0.0014);
  const tipY = -0.158;
  const half = (y) => 0.0002 + 0.0168 * (clamp((y - tipY) / 0.112) ** 0.72) * (1 + 0.1 * Math.sin(clamp((y - tipY) / 0.112) * 9));
  const N = 22;
  for (const s of [-1, 1]) {
    const at = (u) => {
      const y = -0.044 + u * (tipY + 0.044);
      const h = half(y);
      return { e: [s * h, y], g: [s * h * 0.62, y], s: [0, y], t: 0.0021 };
    };
    blade(g, N, at, (u, k, v) => (k === 0 ? [1.1, 0.5, 1.95] : v < 0.5 ? [0.2, 0.17, 0.28] : [0.32, 0.27, 0.45]), { mat: 'gunmetal', edge: 'gilt', rows: 2 });
  }
  for (const x of [-1, 1]) g.set('gunmetal', [0.48, 0.4, 0.66]).box(x * 0.0021 - 0.0006, -0.14, -0.0011, x * 0.0021 + 0.0006, -0.048, 0.0011, 0.0003);
  for (const y of [-0.06, -0.074, -0.087]) rivet(g, [0.06, 0.05, 0.09], 0.0011, y, 0, 0.0034 - (y + 0.06) * -0.03);
  return g;
}
function butter() {
  const g = new Geo(3000);
  const W = [1.75, 1.75, 1.7];
  slab(g, 'polymer', W, [[-0.075, -0.006], [-0.07, -0.0095], [-0.02, -0.0085], [0.03, -0.0062], [0.05, -0.0062], [0.05, 0.0062], [0.03, 0.0062], [-0.02, 0.0085], [-0.07, 0.0095], [-0.075, 0.006]], 0.0028, 0.0012);
  slab(g, 'polymer', [1.45, 1.45, 1.42], [[-0.066, -0.0046], [0.02, -0.0032], [0.02, 0.0032], [-0.066, 0.0046]], 0.0032, 0.0002);
  for (let i = 0; i < 5; i++) line(g, 'polymer', [1.2, 1.2, 1.18], [-0.05 + i * 0.01, -0.002], [-0.046 + i * 0.01, 0.002], 0.0014, 0.0034);
  const teeth = Array.from({ length: 17 }, (_, i) => [0.062 + i * 0.0045, -0.0098 + (i % 2 ? 0.0016 : 0)]);
  slab(g, 'polymer', W, [[0.046, -0.006], [0.055, -0.0092], ...teeth, [0.146, -0.0085], [0.155, -0.004], [0.158, 0.002], [0.153, 0.0072], [0.142, 0.0092], [0.07, 0.0092], [0.046, 0.006]], 0.0014, 0.0005);
  g.set('polymer', [1.1, 0.78, 0.2]).box(-0.0019, -0.0075, 0.128, 0.0019, 0.003, 0.149, 0.0007);
  return g;
}
function cutter() {
  const g = new Geo(4000);
  const Y = [1.75, 1.3, 0.16];
  for (const s of [-1, 1]) g.set('polymer', Y).extrude([[-0.078, -0.006], [-0.073, -0.0105], [0.05, -0.0118], [0.072, -0.0075], [0.076, -0.001], [0.074, 0.0085], [0.05, 0.0112], [-0.07, 0.0105], [-0.078, 0.006]], Math.min(s * 0.0014, s * 0.0068), Math.max(s * 0.0014, s * 0.0068), 0.0016);
  g.set('polymer', [0.9, 0.62, 0.08]).box(-0.0014, 0.007, -0.074, 0.0014, 0.0106, 0.06, 0.0002);
  slab(g, 'polymer', [0.14, 0.14, 0.15], [[-0.045, 0.002], [0.045, 0.002], [0.045, 0.006], [-0.045, 0.006]], 0.0071, 0.0002);
  for (let i = 0; i < 7; i++) line(g, 'polymer', [1.1, 0.78, 0.1], [-0.06 + i * 0.008, -0.0082], [-0.057 + i * 0.008, -0.001], 0.0022, 0.0073);
  slab(g, 'gunmetal', STEEL, [[-0.0795, -0.0085], [-0.068, -0.0095], [-0.068, 0.0095], [-0.0795, 0.0085]], 0.0074, 0.0008);
  return g;
}
function cutterBlade() {
  const g = new Geo(1500);
  slab(g, 'gunmetal', [1.05, 1.06, 1.08], [[0.0, -0.007], [0.036, -0.007], [0.0345, -0.0022], [0.0385, 0.0005], [0.0365, 0.004], [0.041, 0.007], [0.0, 0.007]], 0.0006, 0.0001);
  for (const z of [0.004, 0.02]) line(g, 'gunmetal', [0.4, 0.41, 0.44], [z, -0.0068], [z + 0.008, 0.0068], 0.0009, 0.0008);
  slab(g, 'rust', [1.05, 0.6, 0.34], [[0.022, 0.001], [0.03, -0.002], [0.034, 0.003], [0.028, 0.0062], [0.021, 0.0055]], 0.0009, 0.0001);
  g.set('gunmetal', [1.3, 1.3, 1.34]).box(-0.0006, -0.0074, 0.001, 0.0006, -0.0062, 0.0355, 0.0001);
  g.set('polymer', [0.16, 0.16, 0.18]).box(0.0072, -0.0005, -0.034, 0.0102, 0.0085, -0.018, 0.0012);
  for (let i = 0; i < 4; i++) g.set('polymer', [0.3, 0.3, 0.33]).box(0.0098, 0, -0.0325 + i * 0.0036, 0.0109, 0.008, -0.031 + i * 0.0036, 0.0002);
  return g;
}
function fruit() {
  const g = new Geo(4000);
  grip(g, 'polymer', [1.25, 0.2, 0.17], 0.0135, [[-0.066, 0.85], [-0.06, 1.1], [-0.03, 1.02], [0, 1.08], [0.03, 0.96], [0.05, 1.02]], 0.68);
  wrap(g, 'cloth', [1.25, 1.2, 1.05], 0.0138, 0.008, 0.036, 3, { slant: 0.22, thick: 0.0015, w: 0.7 });
  slab(g, 'polymer', [0.35, 0.05, 0.05], [[-0.052, 0.004], [-0.03, 0.0015], [-0.012, 0.0045], [-0.03, 0.0032]], 0.0099, 0.0002);
  const at = (u) => {
    const z = 0.049 + u * 0.106;
    const e = -0.0098 + 0.0088 * clamp((u - 0.35) / 0.65) ** 2;
    const s = 0.0078 - 0.0082 * clamp((u - 0.25) / 0.75) ** 1.7;
    return { e: [z, Math.min(e, s)], g: [z, e + (s - e) * 0.3], s: [z, s], t: 0.0011 };
  };
  const rusty = (u, v) => (Math.sin(u * 23 + v * 5) + Math.sin(u * 9 - v * 11 + 2) > 0.25 ? [1.12, 0.6, 0.32] : Math.sin(u * 31 + v * 9) > 0.3 ? [0.8, 0.42, 0.24] : [0.72, 0.7, 0.66]);
  blade(g, 40, at, (u, k, v) => (k === 0 ? (Math.sin(u * 40) > 0.4 ? [0.9, 0.52, 0.3] : [1.05, 1.0, 0.94]) : rusty(u, v)), { mat: 'gunmetal', rows: 5 });
  const C = 0.071;
  slab(g, 'polymer', [1.85, 1.85, 1.75], Array.from({ length: 16 }, (_, i) => [C + Math.cos((i / 16) * 6.283) * 0.0068, -0.0008 + Math.sin((i / 16) * 6.283) * 0.0062]), 0.0016, 0.0001);
  for (const o of [-0.0017, 0.0017]) slab(g, 'polymer', [1.6, 0.16, 0.14], Array.from({ length: 12 }, (_, i) => [C + Math.cos((i / 12) * 6.283) * 0.0034, -0.0012 + o + Math.sin((i / 12) * 6.283) * 0.0026]), 0.0018, 0.0001);
  line(g, 'polymer', [0.3, 0.9, 0.2], [C + 0.0026, -0.0012], [C + 0.0056, 0.0008], 0.0014, 0.0019);
  return g;
}
export const caseGeo = () => ({
  melee_butterfly: butterfly(), melee_karambit: karambit(), melee_m9: m9(), melee_skeleton: skeleton(), melee_flip: flipHandle(), melee_kukri: kukri(), melee_bowie: bowie(), melee_shadow: shadow(),
  melee_butter: butter(), melee_cutter: cutter(), melee_fruit: fruit(),
});
export const caseBits = () => ({ fly_blade: flyBlade(), fly_bite: flyHalf(-1), flip_blade: flipBlade(), cutter_blade: cutterBlade() });
export const BITS = {
  melee_butterfly: [{ name: 'fly_blade', at: [FLY.y, FLY.z] }, { name: 'fly_bite', at: [-FLY.y * 2, 0], on: 0 }],
  melee_flip: [{ name: 'flip_blade', at: [FLIP.y, FLIP.z] }],
  melee_cutter: [{ name: 'cutter_blade', at: [-0.001, 0.05], slide: true }],
};
