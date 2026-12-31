
import { Geo, ring, flatRing } from './fshape.js';
const INK = [0.05, 0.05, 0.055];
const DARK = [0.17, 0.17, 0.18];
const WEAR = [0.72, 0.71, 0.68];
const BRASS = [1.9, 1.4, 0.65];
const Q = [-1, 1];
function pin(g, x, y, z, r, h = 0.0016, col = [0.36, 0.36, 0.37], slot = true) {
  if (Geo.lod > 1) return;
  const s = Math.sign(x);
  g.set('gunmetal', col);
  g.loft([[-0.001, 1], [h * 0.6, 1], [h, 0.82]].map(([d, k]) => ring(0, 0, 0, r * k, r * k, 2, 10).map(([a, b]) => [x + s * d, y + a, z + b])));
  if (!slot) return;
  g.set('gunmetal', INK);
  g.box(x + s * h - 0.0003, y - r * 0.18, z - r * 0.7, x + s * h + 0.0003, y + r * 0.18, z + r * 0.7, 0);
}
const slab = (g, q, x, y0, z0, y1, z1, h = 0.0012, e = 0.0004) => g.box(q > 0 ? x - 0.0004 : -x - h, y0, z0, q > 0 ? x + h : -x + 0.0004, y1, z1, e);
function worn(g, x, y, z0, z1, seed, top = false) {
  if (Geo.lod > 1) return;
  g.set('gunmetal', WEAR);
  let z = z0;
  let i = seed;
  while (z < z1) {
    const l = 0.012 + 0.03 * Math.abs(Math.sin(i * 2.7));
    const e = Math.min(z1, z + l);
    if (top) g.box(x - 0.0016, y - 0.0003, z, x + 0.0016, y + 0.0004, e, 0);
    else g.box(x - 0.0005, y - 0.0014, z, x + 0.0005, y + 0.0014, e, 0);
    z = e + 0.01 + 0.05 * Math.abs(Math.sin(i * 1.9 + 1));
    i++;
  }
}
function serial(g, q, x, y, z, n, h = 0.0034, col = [0.6, 0.6, 0.58]) {
  if (Geo.lod > 1) return;
  g.set('gunmetal', col);
  for (let i = 0; i < n; i++) {
    if (i % 5 === 3) continue;
    const a = z + i * 0.0036;
    slab(g, q, x, y, a, y + h, a + 0.0011, 0.0004, 0);
    if (i % 3) slab(g, q, x, y + (i % 2 ? h - 0.001 : 0), a, y + (i % 2 ? h : 0.001), a + 0.0024, 0.0004, 0);
  }
}
function selector(g, x, y, z) {
  if (Geo.lod > 1) return;
  for (const q of Q) {
    pin(g, q * x, y, z, 0.0062, 0.0026, [0.3, 0.3, 0.31], false);
    g.set('gunmetal', [0.34, 0.34, 0.35]);
    slab(g, q, x + 0.0018, y - 0.0022, z - 0.002, y + 0.0022, z + 0.017, 0.0024, 0.0008);
    g.set('plaster', [1.7, 1.7, 1.6]);
    slab(g, q, x, y + 0.0092, z - 0.001, y + 0.0112, z + 0.001, 0.0005, 0);
    g.set('polymer', [1.5, 0.16, 0.1]);
    slab(g, q, x, y + 0.002, z + 0.021, y + 0.0042, z + 0.0232, 0.0005, 0);
  }
}
function strap(g, pts, w, h, col) {
  g.set('cloth', col);
  g.loft(pts.map(([x, y, z]) => [[x - h, y - w, z], [x + h, y - w, z], [x + h, y + w, z], [x - h, y + w, z]]));
}
export function longDetail(p, s) {
  if (Geo.lod > 1) return;
  const g = p.body;
  const [z0, z1, y0, y1, w, shape] = s.rec;
  const flat = shape !== 'round';
  const W = flat ? w : w * 0.97;
  if (flat) {
    g.set('gunmetal', INK);
    for (const q of Q) slab(g, q, w, 0.0185, z0 + 0.004, 0.0198, z1 - 0.004, 0.0005, 0);
    g.set('gunmetal', (s.recCol ?? s.col).map((c) => c * 1.14));
    slab(g, -1, w, 0.0245, z0 + 0.018, y1 - 0.01, z1 - 0.02, 0.0013, 0.0005);
    if (z1 > 0.14) slab(g, 1, w, 0.0245, 0.112, y1 - 0.01, z1 - 0.016, 0.0013, 0.0005);
    slab(g, 1, w, 0.0245, z0 + 0.018, y1 - 0.01, 0.012, 0.0013, 0.0005);
    g.set('gunmetal', INK);
    for (let i = 0; i < 3; i++) slab(g, -1, w + 0.0012, 0.029 + i * 0.0052, z0 + 0.03, 0.0305 + i * 0.0052, z0 + 0.075, 0.0004, 0);
    for (const q of Q) {
      if (!p.lid) worn(g, q * (w - 0.001), y1 - 0.0003, z0 + 0.02, z1 - 0.012, q + 3, true);
      worn(g, q * (w + 0.0002), y0 + 0.004, z0 + 0.04, z1 - 0.02, q + 6);
    }
  } else worn(g, 0.006, y1, z0 + 0.02, z1 - 0.02, 4, true);
  if (!s.hinge && s.mag.kind !== 'tube') {
    g.set('gunmetal', [0.24, 0.24, 0.25]);
    for (const [a, b, c, d] of [[0.022, 0.021, 0.0245, 0.104], [0.0445, 0.021, 0.047, 0.104], [0.022, 0.021, 0.047, 0.025], [0.022, 0.1, 0.047, 0.104]]) slab(g, 1, w, a, b, c, d, 0.0022, 0.0005);
    g.set('gunmetal', [0.62, 0.62, 0.63]);
    slab(g, 1, w, 0.028, 0.03, 0.041, 0.09, 0.0011, 0.0004);
    g.set('gunmetal', (s.recCol ?? s.col).map((c) => c * 1.05));
    g.extrude([[0.002, 0.026], [0.018, 0.026], [0.018, 0.046], [0.008, 0.046]], w - 0.001, w + 0.0065, 0.0015);
  }
  for (const q of Q) for (const z of [z0 + 0.03, 0.02, z1 - 0.03]) pin(g, q * W, z === 0.02 ? 0.0 : z < 0 ? 0.006 : 0.012, z, 0.0036);
  if (!s.hinge) selector(g, W, Math.max(y0 + 0.012, 0.003), -0.062);
  if (p.mag && s.mag.kind !== 'belt') {
    const z = s.mag.z - s.mag.d - 0.018;
    pin(g, W, 0.004, z, 0.0048, 0.0032, [0.3, 0.3, 0.31], false);
    g.set('gunmetal', [0.33, 0.33, 0.34]);
    slab(g, -1, W, 0.004, z + 0.004, 0.017, z + 0.012, 0.0036, 0.0012);
    slab(g, -1, W, 0.011, z + 0.002, 0.018, z + 0.015, 0.0042, 0.0012);
  }
  serial(g, -1, W, 0.007, -0.03, 14);
  serial(g, -1, W, 0.0015, -0.03, 9, 0.0026);
  const [kind, h0, h1, hw, hh, hy] = s.hg;
  const H = p.pump ?? p.barrel ?? g;
  const wood = s.woodHg || kind === 'wood';
  if (wood) {
    H.set('plank', (s.wood ?? [0.95, 0.6, 0.4]).map((c) => c * 0.62));
    for (const q of Q) for (let i = 0; i < 3; i++) slab(H, q, hw * (0.985 - Math.abs(i - 1) * 0.05), hy - hh * 0.4 + i * hh * 0.4, h0 + 0.02 + i * 0.03, hy - hh * 0.4 + i * hh * 0.4 + 0.0012, h1 - 0.05 - (2 - i) * 0.02, 0.0004, 0);
    H.set('gunmetal', [0.32, 0.32, 0.33]);
    H.loft([h1 - 0.024, h1 - 0.022, h1 - 0.008, h1 - 0.006].map((z, i) => ring(0, hy, z, hw * (i % 3 ? 0.99 : 0.93), hh * (i % 3 ? 0.99 : 0.93), 2.6, 18)));
    for (const q of Q) pin(H, q * hw * 0.98, hy, h1 - 0.015, 0.0034);
  } else if (kind === 'rail') {
    H.set('gunmetal', s.col.map((c) => c * 0.72));
    for (const q of Q) {
      slab(H, q, hw, hy - 0.0125, h0 + 0.012, hy - 0.0105, h1 - 0.01, 0.0009, 0.0003);
      slab(H, q, hw, hy + 0.0095, h0 + 0.012, hy + 0.0115, h1 - 0.01, 0.0009, 0.0003);
    }
    H.set('polymer', [0.13, 0.13, 0.14]);
    for (const q of Q) {
      slab(H, q, hw, hy - 0.0085, h0 + 0.1, hy + 0.0075, h0 + 0.2, 0.0032, 0.0012);
    }
    H.set('polymer', [0.3, 0.3, 0.31]);
    for (const q of Q) for (let i = 0; i < 8; i++) slab(H, q, hw + 0.003, hy - 0.006, h0 + 0.106 + i * 0.0115, hy + 0.005, h0 + 0.111 + i * 0.0115, 0.0008, 0.0003);
    for (const q of Q) for (const z of [h0 + 0.012, h1 - 0.014]) pin(H, q * hw, hy, z, 0.0034);
  } else if (kind === 'round') {
    H.set('gunmetal', INK);
    for (const q of Q) for (let z = h0 + 0.03; z < h1 - 0.03; z += 0.032) slab(H, q, hw * 0.955, hy + hh * 0.32, z, hy + hh * 0.56, z + 0.018, 0.0012, 0);
    H.set('gunmetal', [0.3, 0.3, 0.31]);
    H.loft([h1 - 0.012, h1 - 0.01, h1 - 0.002, h1].map((z, i) => ring(0, hy, z, hw * (i % 3 ? 1.03 : 0.96), hh * (i % 3 ? 1.03 : 0.96), 2.3, 18)));
  } else if (kind === 'box') {
    H.set('gunmetal', INK);
    for (const q of Q) for (let z = h0 + 0.016; z < h1 - 0.034; z += 0.024) H.extrude([[z, hy - hh * 0.35], [z + 0.005, hy - hh * 0.35], [z + 0.014, hy + hh * 0.4], [z + 0.009, hy + hh * 0.4]], q > 0 ? hw - 0.0004 : -hw - 0.0009, q > 0 ? hw + 0.0009 : -hw + 0.0004, 0);
    for (const q of Q) pin(H, q * hw, hy + hh * 0.1, h1 - 0.02, 0.0036);
  } else if (kind === 'jacket') {
    g.set('gunmetal', [0.32, 0.31, 0.3]);
    for (const z of [h0 + 0.004, h1 - 0.012]) g.loft([z, z + 0.001, z + 0.008, z + 0.009].map((v, i) => ring(0, hy, v, hw * (i % 3 ? 1.06 : 1), hh * (i % 3 ? 1.06 : 1), 2, 18)));
  }
  if (!s.fat && !s.jacket && s.bz - h1 > 0.12) {
    const z = h1 + (s.bz - h1) * 0.32;
    const B = p.barrel ?? g;
    B.set('gunmetal', [0.32, 0.32, 0.33]);
    if (!s.twin) B.tube([[z - 0.008, s.br * 1.1], [z - 0.006, s.br * 1.4], [z + 0.006, s.br * 1.4], [z + 0.008, s.br * 1.1]], 14, 0, s.by);
  } else if (s.fat) {
    g.set('gunmetal', [0.3, 0.3, 0.31]);
    for (const z of [s.fat[0] + 0.012, s.fat[1] - 0.02]) g.tube([[z, s.fat[2]], [z + 0.001, s.fat[2] * 1.035], [z + 0.009, s.fat[2] * 1.035], [z + 0.01, s.fat[2]]], 22, 0, s.by);
    g.set('gunmetal', INK);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = s.fat[2] * 1.036;
      g.box(Math.cos(a) * r - 0.0007, s.by + Math.sin(a) * r - 0.0007, s.fat[1] - 0.0185, Math.cos(a) * r + 0.0007, s.by + Math.sin(a) * r + 0.0007, s.fat[1] - 0.0125, 0);
    }
    worn(g, -s.fat[2] * 0.7, s.by + s.fat[2] * 0.715, s.fat[0] + 0.03, s.fat[1] - 0.03, 2, true);
  }
  if (s.grip) {
    g.set('polymer', INK);
    for (let i = 0; i < 9; i++) {
      const y = -0.045 - i * 0.0078;
      const z = -0.07 - i * 0.0021;
      for (const q of Q) slab(g, q, 0.0135, y, z - 0.012, y + 0.0022, z + 0.017 - Math.abs(i - 4) * 0.001, 0.0005, 0);
    }
    g.set('gunmetal', [0.34, 0.34, 0.35]);
    g.extrude([[-0.109, -0.1185], [-0.065, -0.1305], [-0.066, -0.134], [-0.11, -0.122]], -0.0125, 0.0125, 0.001);
  }
  stockDetail(g, s);
  magDetail(p.mag, s);
  if (s.scope) scopeDetail(p.glass, s.scope[0], s.scope[1]);
}
function stockDetail(g, s) {
  const back = s.rec[0];
  const k = s.stock;
  if (k === 'fixed' || k === 'tube') {
    const x = k === 'tube' ? 0.0175 : 0.0165;
    for (const q of Q) pin(g, q * x, 0.012, back - 0.215, 0.0056, 0.0012, [0.3, 0.3, 0.31], false);
    for (const q of Q) pin(g, q * x, 0.012, back - 0.215, 0.003, 0.0014, INK, false);
    g.set(s.wood ? 'plank' : 'polymer', (s.wood ?? s.stockCol ?? s.col).map((c) => c * 0.6));
    if (s.wood) for (const q of Q) for (let i = 0; i < 4; i++) slab(g, q, x, -0.018 + i * 0.013 - (3 - i) * 0.004, back - 0.19 - (i % 2) * 0.02, -0.0168 + i * 0.013 - (3 - i) * 0.004, back - 0.07 - i * 0.008, 0.0004, 0);
    else for (const q of Q) for (let i = 0; i < 3; i++) g.extrude([[back - 0.15 - i * 0.016, 0.036], [back - 0.157 - i * 0.016, 0.036], [back - 0.17 - i * 0.014, -0.012 - i * 0.006], [back - 0.163 - i * 0.014, -0.012 - i * 0.006]], q > 0 ? x - 0.0004 : -x - 0.0006, q > 0 ? x + 0.0006 : -x + 0.0004, 0);
    g.set('leather', INK);
    for (let i = 0; i < 6; i++) g.box(-0.0192, -0.062 + i * 0.018, back - 0.259, 0.0192, -0.0585 + i * 0.018, back - 0.246, 0);
    if (k === 'tube') {
      g.set('gunmetal', INK);
      for (let i = 0; i < 4; i++) for (const q of Q) g.box(q * 0.0138 - 0.0012, 0.027, back - 0.02 - i * 0.014, q * 0.0138 + 0.0012, 0.033, back - 0.015 - i * 0.014, 0);
      g.set('gunmetal', [0.34, 0.34, 0.35]);
      g.box(-0.006, -0.008, back - 0.125, 0.006, 0.002, back - 0.09, 0.002);
    }
    g.set('cloth', [0.5, 0.46, 0.32]);
    for (const z of [back - 0.118, back - 0.1]) if (!s.wood && k === 'fixed') g.extrude([[z, 0.0485], [z - 0.013, 0.0488], [z - 0.013, -0.031], [z, -0.026]], -0.0178, 0.0178, 0.003);
  } else if (k === 'sport') {
    g.set('plank', s.wood.map((c) => c * 0.6));
    for (const q of Q) for (let i = 0; i < 4; i++) slab(g, q, 0.0165, -0.062 + i * 0.015, -0.32 + i * 0.012, -0.0608 + i * 0.015, -0.19 - i * 0.012, 0.0006, 0);
    for (const q of Q) for (let i = 0; i < 6; i++) slab(g, q, 0.0165, -0.045 + (i % 2) * 0.004, -0.06 - i * 0.012, -0.018 + (i % 2) * 0.004, -0.058 - i * 0.012, 0.0006, 0);
  } else if (k === 'skel') {
    for (const q of Q) for (const [y, z] of [[0.041, back - 0.03], [0.041, back - 0.2]]) pin(g, q * 0.015, y, z, 0.0036);
  }
}
function magDetail(m, s) {
  if (!m) return;
  const { kind, z, len, d, bend, w } = s.mag;
  if (kind === 'curve' || kind === 'box') {
    for (const q of Q) {
      for (let i = 0; i < 4; i++) {
        const t = 0.32 + i * 0.16;
        const y = -0.015 - t * len;
        const c = z + t * t * bend;
        m.set('gunmetal', INK);
        slab(m, q, w * 1.05, y - 0.0026, c - 0.0026, y + 0.0026, c + 0.0026, 0.0006, 0);
        m.set('gunmetal', BRASS);
        slab(m, q, w * 1.05, y - 0.0014, c - 0.0014, y + 0.0014, c + 0.0014, 0.0009, 0);
      }
    }
    m.set('gunmetal', [0.4, 0.4, 0.41]);
    const y = -0.015 - len;
    m.box(-w * 0.5, y - 0.0016, z + bend - d * 0.5, w * 0.5, y + 0.001, z + bend + d * 0.5, 0.0004);
  } else if (kind === 'drum') {
    const cy = -0.03 - d * 0.75;
    for (const q of Q) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      pin(m, q * (w - 0.0002), cy + Math.sin(a) * d * 0.76, z + Math.cos(a) * d * 0.76, 0.0036, 0.0016, [0.36, 0.36, 0.37], false);
    }
    for (const q of Q) pin(m, q * (w + 0.0018), cy, z, 0.009, 0.003, [0.4, 0.4, 0.41]);
  } else if (kind === 'belt') {
    m.set('cloth', [0.3, 0.32, 0.2]);
    for (const q of [z - d * 0.5, z + d * 0.4]) m.box(-w - 0.0135, -0.018 - len, q, w - 0.0105, -0.022, q + 0.01, 0.002);
    m.set('plaster', [1.3, 1.25, 1]);
    for (let i = 0; i < 7; i++) if (i % 4 !== 3) m.box(-w - 0.0132, -0.075, z - 0.03 + i * 0.008, -w - 0.0118, -0.066, z - 0.0255 + i * 0.008, 0);
  }
}
function scopeDetail(g, y, z0) {
  const c = z0 + 0.118;
  g.set('gunmetal', INK);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const [u, v] = [Math.cos(a) * 0.0126, Math.sin(a) * 0.0126];
    g.box(u - 0.0007, y + 0.0185, c + v - 0.0007, u + 0.0007, y + 0.0295, c + v + 0.0007, 0);
    g.box(0.0185, y + u - 0.0007, c + v - 0.0007, 0.0295, y + u + 0.0007, c + v + 0.0007, 0);
  }
  g.set('plaster', [1.6, 1.6, 1.5]);
  g.box(-0.0008, y + 0.0318, c - 0.01, 0.0008, y + 0.0324, c - 0.002, 0);
  g.set('gunmetal', [0.15, 0.15, 0.16]);
  g.tube([[z0 + 0.05, 0.0205], [z0 + 0.052, 0.0232], [z0 + 0.062, 0.0232], [z0 + 0.064, 0.018]], 20, 0, y);
  for (const z of [z0 + 0.084, z0 + 0.164]) for (const q of Q) pin(g, q * 0.0182, y - 0.004, z, 0.003);
}
export function pistolDetail(p, s) {
  if (Geo.lod > 1) return;
  const g = p.body;
  const t = p.slide;
  const f = s.len - 0.045;
  const y1 = 0.012 + s.h;
  const w = s.w;
  t.set('gunmetal', INK);
  for (let i = 0; i < 4; i++) for (const q of Q) t.box(q * w - 0.0006, 0.018, f - 0.034 + i * 0.0055, q * w + 0.0006, y1 - 0.006, f - 0.0315 + i * 0.0055, 0);
  for (const q of Q) t.box(q * w - 0.0005, 0.0145, 0.0, q * w + 0.0005, 0.0157, f - 0.004, 0);
  serial(t, -1, w, 0.021, 0.018, 13, 0.0044);
  for (const q of Q) if (!s.round) worn(t, q * (w - 0.0028), y1 - 0.0002, -0.03, f - 0.01, q + 5, true);
  t.set('gunmetal', [0.62, 0.62, 0.63]);
  t.box(w - 0.004, y1 - 0.0115, 0.031, w + 0.001, y1 - 0.003, 0.055, 0.0004);
  g.set('gunmetal', [0.33, 0.33, 0.34]);
  slab(g, -1, w * 0.92, 0.004, 0.012, 0.011, 0.045, 0.003, 0.001);
  slab(g, -1, w * 0.92, 0.005, -0.03, 0.011, -0.012, 0.003, 0.001);
  pin(g, -w * 1.05, -0.016, 0.0, 0.0042, 0.0026, [0.36, 0.36, 0.37], false);
  pin(g, w * 0.95, 0.002, 0.02, 0.0028);
  g.set('gunmetal', INK);
  if (!s.worn) for (let i = 0; i < 4; i++) g.box(-w * 0.8, -0.0062, 0.07 + i * 0.01, w * 0.8, -0.0045, 0.0745 + i * 0.01, 0);
  g.set(s.worn ? 'plank' : 'polymer', s.gripCol.map((c) => c * 0.5));
  for (const q of Q) for (let i = 0; i < 9; i++) {
    const y = -0.026 - i * 0.0068;
    const z = -0.03 + y * 0.13;
    if (Math.abs(y + 0.036) < 0.005) continue;
    slab(g, q, w * 1.05, y, z - 0.017, y + 0.0022, z + 0.015, 0.0005, 0);
  }
  if (s.sup) {
    const by = 0.012 + s.h * 0.55;
    g.set('gunmetal', INK);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      for (const z of [f + 0.008, f + 0.112]) g.box(Math.cos(a) * 0.0156 - 0.0006, by + Math.sin(a) * 0.0156 - 0.0006, z, Math.cos(a) * 0.0156 + 0.0006, by + Math.sin(a) * 0.0156 + 0.0006, z + 0.012, 0);
    }
  }
}
export function revolverDetail(p, s) {
  if (Geo.lod > 1) return;
  const g = p.body;
  for (const [y, z] of [[-0.006, 0.0], [-0.004, 0.06], [0.03, -0.035]]) for (const q of Q) pin(g, q * 0.0098, y, z, 0.003);
  serial(g, -1, 0.0082, 0.024, 0.1, 14, 0.0046, [0.3, 0.3, 0.3]);
  worn(g, -0.0085, 0.034, 0.08, 0.2, 3);
  g.set('plank', s.gripCol.map((c) => c * 0.55));
  for (const q of Q) for (let i = 0; i < 6; i++) slab(g, q, 0.0135, -0.04 - i * 0.0085, -0.056 - i * 0.0025, -0.0378 - i * 0.0085, -0.034 - i * 0.004, 0.0005, 0);
  for (const q of Q) pin(g, q * 0.0135, -0.03, -0.042, 0.0042, 0.0018, [1.5, 1.2, 0.6]);
  p.drum.set('gunmetal', [0.85, 0.85, 0.84]);
  p.drum.tube([[0.044, 0.0209], [0.0445, 0.0214], [0.047, 0.0214], [0.0475, 0.0209]], 24, 0, 0.028);
}
export function crossDetail(p, s) {
  if (Geo.lod > 1) return;
  const g = p.body;
  const z = s.len - 0.1;
  for (const q of Q) for (const a of [-0.09, 0.03, 0.14]) pin(g, q * 0.0155, 0.014, a, 0.0036);
  for (const q of Q) for (const a of [-0.01, 0.01]) pin(g, q * 0.03, 0.021, z + a, 0.0042);
  g.set(s.steel ? 'gunmetal' : 'plank', s.wood.map((c) => c * 0.55));
  for (const q of Q) for (let i = 0; i < 7; i++) slab(g, q, 0.0155, -0.002, 0.16 + i * 0.012, 0.018, 0.163 + i * 0.012, 0.0006, 0);
  for (const q of Q) for (let i = 0; i < 9; i++) slab(g, q, 0.0135, -0.045 - i * 0.0078, -0.083 - i * 0.0021, -0.0428 - i * 0.0078, -0.054 - i * 0.0021, 0.0005, 0);
  g.set('cloth', s.steel ? [0.5, 0.12, 0.1] : [0.55, 0.48, 0.32]);
  for (const q of Q) for (let i = 0; i < 4; i++) g.loft([0, 0.005].map((e) => ring(0, 0, 0, 0.0155, 0.0078, 3, 10).map(([a, b]) => [q * (s.wing * 0.16 + i * 0.008 + e), 0.021 + a, z + 0.007 + b])));
}
export function baseDetail(p, kind) {
  if (Geo.lod > 1) return;
  const g = p.body;
  if (kind === 'rifle') {
    selector(g, 0.0167, 0.004, -0.058);
    g.set('gunmetal', [0.33, 0.33, 0.34]);
    slab(g, -1, 0.0167, 0.004, 0.06, 0.018, 0.07, 0.0036, 0.0012);
    serial(g, -1, 0.0167, 0.008, 0.078, 15);
    serial(g, -1, 0.0167, 0.001, 0.078, 10, 0.0028);
    g.set('gunmetal', INK);
    for (const q of Q) slab(g, q, 0.0186, 0.0205, -0.13, 0.0217, 0.17, 0.0004, 0);
    for (const q of Q) worn(g, q * 0.0165, 0.0577, -0.11, 0.14, q + 3, true);
    g.set('polymer', INK);
    for (let i = 0; i < 9; i++) for (const q of Q) slab(g, q, 0.0135, -0.045 - i * 0.0078, -0.083 - i * 0.0021, -0.0428 - i * 0.0078, -0.054 - i * 0.0021, 0.0005, 0);
    for (let i = 0; i < 6; i++) g.box(-0.0192, -0.062 + i * 0.018, -0.4295, 0.0192, -0.0585 + i * 0.018, -0.414, 0);
    strap(g, [[-0.022, 0.008, -0.35], [-0.03, -0.002, -0.3], [-0.03, -0.03, -0.2], [-0.026, -0.044, -0.12], [-0.02, -0.03, -0.09]], 0.011, 0.0012, [0.42, 0.4, 0.27]);
    magDetail(p.mag, { mag: { kind: 'curve', z: 0.108, len: 0.165, d: 0.0315, bend: 0.036, w: 0.0121 } });
  } else if (kind === 'smg') {
    selector(g, 0.0145, -0.001, -0.05);
    serial(g, -1, 0.0185, 0.03, 0.02, 15);
    worn(g, 0, 0.059, -0.11, 0.18, 3, true);
    g.set('gunmetal', INK);
    slab(g, 1, 0.0186, 0.026, 0.06, 0.044, 0.12, 0.0008, 0);
    for (let i = 0; i < 5; i++) for (const q of Q) slab(g, q, 0.0215, 0.012, 0.215 + i * 0.017, 0.03, 0.222 + i * 0.017, 0.0008, 0);
    magDetail(p.mag, { mag: { kind: 'curve', z: 0.125, len: 0.185, d: 0.02, bend: 0.02, w: 0.0105 } });
  } else {
    selector(g, 0.0205, 0.004, -0.06);
    serial(g, -1, 0.0205, 0.034, 0.06, 17);
    worn(g, -0.016, 0.0565, -0.09, 0.18, 2, true);
    for (const q of Q) for (const [y, z] of [[0.0, -0.02], [0.0, 0.18], [0.03, -0.1]]) pin(g, q * 0.0205, y, z, 0.0036);
    g.set('gunmetal', INK);
    for (let i = 0; i < 6; i++) g.box(-0.0186, -0.1 + i * 0.018, -0.426, 0.0186, -0.097 + i * 0.018, -0.405, 0);
  }
}
const mul = (c, k) => c.map((v) => v * k);
const plate = (g, x0, y0, x1, y1, z, h, e = 0.003) => g.box(x0, y0, Math.min(z, z + h), x1, y1, Math.max(z, z + h), e);
const rope = (g, pts, r, n = 6) => g.loft(pts.map(([x, y, z]) => flatRing(x, y, z, r, r, 2, n)));
export function torsoDetail(g, o, back) {
  if (o.torn || o.bare) return bareDetail(g, o);
  g.set(o.coat[0], mul(o.coat[1], 1.16));
  for (const s of Q) g.loft([[0.545, 0.04, 0.1], [0.575, 0.05, 0.095], [0.6, 0.056, 0.08]].map(([y, a, z]) => ring(0, 0, 0, 0.026, 0.008, 3, 10).map(([u, v]) => [s * a + u * 0.8, y + v * 1.4, z + v - Math.abs(u) * 0.4])));
  g.set('gunmetal', [1.1, 0.95, 0.6]);
  plate(g, -0.024, 0.006, 0.024, 0.042, 0.128, 0.008);
  g.set('leather', [0.1, 0.09, 0.08]);
  plate(g, -0.012, 0.014, 0.012, 0.034, 0.135, 0.003, 0.001);
  if (o.apron) {
    g.set('cloth', mul(o.apron, 1.5));
    for (const s of Q) for (let i = 0; i < 16; i++) plate(g, s * 0.085 - 0.0012, -0.1 + i * 0.03, s * 0.085 + 0.0012, -0.085 + i * 0.03, 0.141, 0.0022, 0);
    g.set('gunmetal', [1.7, 1.3, 0.5]);
    for (const s of Q) plate(g, s * 0.085 - 0.012, 0.44, s * 0.085 + 0.012, 0.464, 0.13, 0.007);
    g.set('polymer', [0.6, 0.12, 0.1]);
    g.box(-0.05, 0.14, 0.146, -0.042, 0.212, 0.153, 0.002);
    g.set('polymer', [0.14, 0.2, 0.36]);
    g.box(-0.034, 0.14, 0.146, -0.026, 0.2, 0.153, 0.002);
    g.set('cloth', [1, 0.94, 0.8]);
    g.extrude([[0.146, 0.14], [0.157, 0.14], [0.157, 0.2], [0.15, 0.206]], 0.018, 0.062, 0.003);
    return;
  }
  const v = o.vest;
  if (o.robe) {
    g.set('cloth', [1.25, 0.86, 0.3]);
    for (const s of Q) g.loft([[0.33, 0.022, 0.158], [0.4, 0.03, 0.156], [0.47, 0.046, 0.148], [0.545, 0.078, 0.112]].map(([y, x, z]) => ring(0, 0, 0, 0.009, 0.003, 3, 8).map(([a, b]) => [s * x + a, y, z + b])));
    for (let i = 0; i < 17; i++) {
      const a = Math.PI * (i / 16);
      const [x, y] = [Math.cos(a) * 0.098, 0.52 - Math.sin(a) * 0.2];
      g.set('polymer', i === 8 ? [1.3, 0.9, 0.3] : [0.24, 0.1, 0.06]);
      const r = i === 8 ? 0.017 : 0.0115;
      g.loft([-1, -0.6, 0, 0.6, 1].map((t) => flatRing(x, y + t * r, 0.172 - Math.abs(x) * 0.35, Math.sqrt(1.02 - t * t) * r, Math.sqrt(1.02 - t * t) * r, 2, 8)));
    }
    g.set('plaster', [1.5, 1.36, 0.85]);
    for (const [x, y] of [[-0.12, 0.12], [0.075, 0.1]]) plate(g, x, y, x + 0.045, y + 0.14, 0.196, 0.003, 0.0005);
    g.set('cloth', [1.1, 0.1, 0.08]);
    for (const [x, y] of [[-0.12, 0.12], [0.075, 0.1]]) for (let i = 0; i < 4; i++) plate(g, x + 0.012, y + 0.02 + i * 0.028, x + 0.033, y + 0.034 + i * 0.028, 0.198, 0.0025, 0);
    return;
  }
  g.set('cloth', mul(v, 0.68));
  for (let i = 0; i < 3; i++) for (const s of Q) g.loft([0, 0.012].map((e) => flatRing(0, 0.36 + i * 0.03 + e, 0, 0.1995, 0.1535, 3.4, 22)));
  for (const [i, x] of [-0.125, -0.04, 0.045].entries()) {
    const y = 0.325 + (i === 1 ? 0.004 : 0);
    g.set('polymer', [0.2, 0.2, 0.21]);
    g.box(x + 0.012, y - 0.02, 0.15, x + 0.066, y + 0.026, 0.178, 0.004);
    g.set('polymer', [0.36, 0.36, 0.37]);
    g.box(x + 0.01, y + 0.022, 0.148, x + 0.068, y + 0.031, 0.18, 0.002);
    g.set('cloth', mul(v, 0.6));
    plate(g, x + 0.031, 0.185, x + 0.047, y + 0.002, 0.193, 0.004, 0.001);
    g.set('polymer', [0.12, 0.12, 0.12]);
    plate(g, x + 0.027, 0.262, x + 0.051, 0.282, 0.195, 0.006);
  }
  for (const s of Q) {
    g.set('polymer', [0.11, 0.11, 0.11]);
    plate(g, s * 0.112 - 0.02, 0.485, s * 0.112 + 0.02, 0.51, 0.128, 0.012);
    g.set('cloth', mul(v, 0.62));
    plate(g, s * 0.112 - 0.011, 0.44, s * 0.112 + 0.011, 0.488, 0.138, 0.005, 0.001);
  }
  g.set('polymer', [0.13, 0.13, 0.13]);
  for (const x of [0.13, 0.15]) g.box(x - 0.006, 0.45, 0.135, x + 0.006, 0.466, 0.152, 0.002);
  rope(g, [[0.128, 0.46, 0.15], [0.15, 0.5, 0.155], [0.14, 0.55, 0.115], [0.11, 0.6, 0.06], [0.1, 0.64, 0.02]], 0.0045);
  g.set('cloth', [0.95, 0.85, 0.6]);
  plate(g, -0.128, 0.395, -0.072, 0.418, 0.156, 0.004, 0.001);
  g.set('cloth', [0.2, 0.18, 0.14]);
  for (let i = 0; i < 5; i++) plate(g, -0.122 + i * 0.0095, 0.401, -0.117 + i * 0.0095, 0.412, 0.158, 0.0032, 0);
  g.set('gunmetal', [0.36, 0.36, 0.38]);
  g.box(-0.165, 0.42, 0.115, -0.146, 0.5, 0.145, 0.005);
  g.set('plaster', [1.8, 1.7, 1.2]);
  g.box(-0.163, 0.498, 0.118, -0.148, 0.504, 0.142, 0.002);
  g.set('leather', [0.13, 0.12, 0.11]);
  g.box(0.182, -0.13, -0.03, 0.222, 0.03, 0.055, 0.01);
  g.set('gunmetal', [0.2, 0.2, 0.21]);
  g.box(0.192, 0.0, -0.045, 0.212, 0.062, 0.0, 0.005);
  g.set('leather', [0.3, 0.22, 0.14]);
  g.extrude([[0.075, 0.02], [0.105, 0.02], [0.1, -0.12], [0.088, -0.14], [0.078, -0.12]], -0.186, -0.17, 0.004);
  g.set('plank', [0.6, 0.4, 0.26]);
  g.box(-0.187, 0.02, 0.079, -0.17, 0.085, 0.101, 0.005);
  if (back) {
    const c = v.map((q) => q * 0.92 + 0.05);
    g.set('cloth', mul(c, 0.62));
    for (const y of [0.2, 0.42]) g.loft([0, 0.016].map((e) => flatRing(0, y + e, -0.232, 0.1735, 0.1015, 3.2, 20)));
    g.set('cloth', mul(c, 1.2));
    g.loft([[0.475, 1.02], [0.485, 1.07], [0.5, 1.05]].map(([y, k]) => flatRing(0, y, -0.232, 0.165 * k, 0.096 * k, 3.2, 20)));
    g.set('polymer', [0.12, 0.12, 0.12]);
    for (const x of [-0.101, 0.109]) g.box(x - 0.014, 0.4, -0.345, x + 0.014, 0.43, -0.328, 0.003);
    g.set('gunmetal', [0.3, 0.42, 0.5]);
    g.loft([[0.1, 0.03], [0.105, 0.036], [0.25, 0.036], [0.27, 0.02], [0.29, 0.02]].map(([y, r]) => flatRing(0.196, y, -0.225, r, r, 2, 12)));
  } else {
    g.set('cloth', mul(v, 0.55));
    for (let i = 0; i < 4; i++) plate(g, -0.112, 0.235 + i * 0.05, 0.112, 0.249 + i * 0.05, -0.184, -0.004, 0.001);
    g.set('cloth', mul(v, 0.7));
    g.box(-0.02, 0.45, -0.165, 0.02, 0.5, -0.15, 0.004);
  }
}
function bareDetail(g, o) {
  if (o.bare) {
    g.set('skin', mul(o.skin, 1.12));
    for (const s of Q) g.loft([0.015, 0.045, 0.08, 0.112].map((x, i) => ring(0, 0, 0, 0.0075 - i * 0.001, 0.008, 2, 8).map(([a, b]) => [s * x, 0.5 + x * 0.12 + a, 0.092 - x * x * 3.2 + b])));
    for (let i = 0; i < 9; i++) g.box(-0.012, 0.06 + i * 0.05, -0.128 + Math.abs(i - 5) * 0.003, 0.012, 0.085 + i * 0.05, -0.1, 0.008);
    return;
  }
  g.set(o.coat[0], mul(o.coat[1], 0.7));
  for (let i = 0; i < 9; i++) {
    const a = -1.2 + (i / 8) * 5.4;
    const [x, z] = [Math.cos(a) * 0.156, Math.sin(a) * 0.118];
    const l = 0.05 + 0.05 * Math.abs(Math.sin(i * 2.3));
    const [u, w] = [-Math.sin(a) * 0.022, Math.cos(a) * 0.022];
    g.quad([x - u, 0.0, z - w], [x + u, 0.0, z + w], [x * 1.05 + u * 0.3, -l, z * 1.08 + w * 0.3], [x * 1.05 - u * 0.4, -l * 0.8, z * 1.08 - w * 0.4]);
  }
  g.set(o.coat[0], mul(o.coat[1], 1.2));
  for (const s of Q) g.loft([[0.4, 0.016, 0.12], [0.48, 0.035, 0.116], [0.55, 0.07, 0.085]].map(([y, x, z]) => ring(0, 0, 0, 0.016, 0.006, 3, 8).map(([a, b]) => [s * x + a, y, z + b])));
  g.set('polymer', [0.8, 0.76, 0.66]);
  for (const y of [0.13, 0.22, 0.31]) plate(g, 0.006, y, 0.018, y + 0.012, 0.11, 0.006, 0.002);
  g.set('skin', [0.24, 0.035, 0.03]);
  for (const [x, y, l, r] of [[-0.05, 0.45, 0.1, 0.011], [-0.022, 0.44, 0.16, 0.008], [0.004, 0.47, 0.07, 0.01]]) g.loft([[0, 0.5], [0.15, 1], [0.5, 0.55], [0.85, 0.75], [1, 0.1]].map(([t, k]) => flatRing(x + Math.sin(t * 5 + x * 90) * 0.004, y - t * l, 0.113 + (0.45 - y) * 0.02, r * k, 0.0045 * k, 2, 8)));
}
export function headDetail(face, hat, o) {
  const dead = o.head === 'dead';
  const skin = o.skin ?? [1.05, 1, 0.98];
  if (o.head === 'mask' || o.head === 'hood') {
    if (o.head === 'mask') {
      face.set('plaster', [0.7, 0.62, 0.5]);
      for (const s of Q) face.loft([-0.024, 0, 0.024].map((x) => ring(0, 0, 0, 0.0035 - Math.abs(x) * 0.08, 0.004, 2, 6).map(([a, b]) => [s * 0.036 + x, 0.038 + a + Math.abs(x) * 0.2, 0.112 - Math.abs(s * 0.036 + x) * 0.22 + b])));
      face.set('polymer', [0.06, 0.05, 0.05]);
      for (const [x, y, l, k] of [[0.02, 0.09, 0.035, 0.4], [0.032, 0.058, 0.03, -0.5]]) face.quad([x, y, 0.106], [x + 0.003, y, 0.106], [x + k * l, y - l, 0.113], [x + k * l - 0.002, y - l, 0.113]);
      face.set('cloth', [1.1, 0.1, 0.08]);
      for (const s of Q) face.box(s * 0.056 - 0.0018, -0.045, 0.084, s * 0.056 + 0.0018, -0.02, 0.1015, 0);
    }
    return;
  }
  face.set('skin', mul(skin, 0.7));
  if (!dead) for (const y of [0.056, 0.066]) face.loft([-0.03, 0, 0.03].map((x) => ring(0, 0, 0, 0.0014, 0.0024, 2, 6).map(([a, b]) => [x, y + a + Math.abs(x) * 0.06, 0.1015 - x * x * 5 + b])));
  if (!dead) for (const s of Q) face.loft([[0.018, -0.03], [0.028, -0.052], [0.03, -0.068]].map(([x, y]) => ring(0, 0, 0, 0.002, 0.0035, 2, 6).map(([a, b]) => [s * x + a, y, 0.1 - x * 0.18 + b])));
  if (!dead) {
    face.set('skin', mul(skin, 0.82));
    for (const s of Q) face.loft([-0.0145, 0, 0.0145].map((x) => ring(0, 0, 0, 0.0032 - Math.abs(x) * 0.09, 0.0045, 2, 8).map(([a, b]) => [s * 0.034 + x, 0.0225 + a - Math.abs(x) * 0.2, 0.1045 - Math.abs(s * 0.034 + x) * 0.2 + b])));
  } else if (!o.bare) {
    face.set('skin', [0.3, 0.05, 0.05]);
    face.loft([-0.02, 0, 0.02].map((x) => ring(0, 0, 0, 0.006 - Math.abs(x) * 0.2, 0.004, 2, 8).map(([a, b]) => [0.05 + x * 0.5, -0.03 + x + a, 0.083 - x * 0.25 + b])));
  }
  if (o.head === 'hair') {
    face.set('cloth', mul(o.hair, 0.78));
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.0165;
      face.box(x - 0.0022, -0.15 + Math.abs(i - 3) * 0.012, 0.074 - Math.abs(x) * 0.5, x + 0.0022, -0.088 + Math.abs(x) * 0.25, 0.112 - Math.abs(x) * 0.42, 0.002);
    }
    face.set('gunmetal', [1.3, 1, 0.45]);
    for (const s of Q) face.loft([0.0155, 0.0175, 0.0175, 0.0155].map((r, i) => ring(0, 0, 0, r, r * 0.82, 2.4, 16).map(([a, b]) => [s * 0.034 + a, 0.012 + b, 0.1105 + (i > 1 ? 0.003 : 0) - Math.abs(s * 0.034 + a) * 0.12])), { cap: false });
    face.box(-0.0165, 0.011, 0.11, 0.0165, 0.0145, 0.1135, 0.0005);
    return;
  }
  if (dead || o.poor) return;
  if (!['boonie', 'hard', 'beret'].includes(o.head)) {
    face.set('cloth', mul(o.hat, 0.55));
    for (const [y, a, z] of [[-0.05, 0.05, 0.116], [-0.075, 0.056, 0.112], [-0.1, 0.044, 0.1]]) face.loft([-1, -0.4, 0.4, 1].map((t) => ring(0, 0, 0, 0.0016, 0.003, 2, 6).map(([u, w]) => [t * a, y + u - t * t * 0.008, z - t * t * a * 0.55 + w])));
  }
  if (o.makeHat) return;
  if (o.head === 'helmet') {
    hat.set('cloth', [0.16, 0.15, 0.13]);
    for (const s of Q) hat.loft([[0.03, 0.104, 0.045], [-0.05, 0.093, 0.04], [-0.105, 0.066, 0.04], [-0.13, 0.03, 0.045]].map(([y, x, z]) => ring(0, 0, 0, 0.004, 0.0085, 3, 8).map(([a, b]) => [s * (x + a), y, z + b])));
    hat.set('polymer', [0.1, 0.1, 0.1]);
    hat.box(0.078, -0.09, 0.03, 0.096, -0.068, 0.054, 0.003);
    hat.set('gunmetal', [0.5, 0.5, 0.5]);
    for (const s of Q) for (const z of [-0.07, 0.04]) hat.box(s * 0.121 - 0.003, 0.055, z - 0.004, s * 0.121 + 0.003, 0.064, z + 0.004, 0.0015);
    hat.set('cloth', mul(o.hat, 0.6));
    for (const s of Q) hat.box(s * 0.06 - 0.018, 0.127, -0.05, s * 0.06 + 0.018, 0.147, 0.02, 0.006);
    hat.set('gunmetal', [0.3, 0.3, 0.31]);
    hat.box(-0.012, 0.09, 0.122, 0.012, 0.124, 0.136, 0.003);
    hat.set('gunmetal', [0.5, 0.75, 0.95]);
    hat.quad([-0.05, 0.099, 0.1435 - 0.0175], [-0.03, 0.105, 0.1465 - 0.0063], [-0.02, 0.08, 0.15 - 0.0028], [-0.04, 0.078, 0.149 - 0.0112]);
  } else if (o.head === 'beanie') {
    hat.set('cloth', mul(o.hat, 0.66));
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const at = (r1, r2, y) => [Math.cos(a) * r1, y, -0.006 + Math.sin(a) * r2];
      const q = [-Math.sin(a) * 0.0025, 0, Math.cos(a) * 0.0025];
      const [u, v] = [at(0.1015, 0.1195, 0.028), at(0.1025, 0.1205, 0.061)];
      hat.quad([u[0] - q[0], u[1], u[2] - q[2]], [u[0] + q[0], u[1], u[2] + q[2]], [v[0] + q[0], v[1], v[2] + q[2]], [v[0] - q[0], v[1], v[2] - q[2]]);
    }
    hat.set('cloth', [0.9, 0.8, 0.55]);
    hat.box(0.02, 0.034, 0.1, 0.048, 0.054, 0.1195, 0.002);
  } else {
    hat.set('leather', [0.16, 0.14, 0.1]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      hat.box(Math.cos(a) * 0.099 - 0.005, 0.056, -0.006 + Math.sin(a) * 0.117 - 0.005, Math.cos(a) * 0.099 + 0.005, 0.084, -0.006 + Math.sin(a) * 0.117 + 0.005, 0.002);
    }
    hat.set('cloth', [0.42, 0.56, 0.24]);
    for (const [a, l] of [[2.2, 0.09], [2.5, 0.11], [2.8, 0.08], [0.6, 0.07]]) {
      const [x, z] = [Math.cos(a) * 0.1, -0.006 + Math.sin(a) * 0.118];
      hat.quad([x - 0.012, 0.062, z], [x + 0.012, 0.062, z], [x * 1.3 + 0.003, 0.062 + l, z * 1.05], [x * 1.3 - 0.01, 0.062 + l * 0.7, z * 1.02]);
    }
    hat.set('leather', [0.14, 0.12, 0.09]);
    for (const s of Q) hat.loft([[0.04, 0.095, 0.03], [-0.06, 0.088, 0.035], [-0.13, 0.03, 0.052]].map(([y, x, z]) => flatRing(s * x, y, z, 0.0035, 0.0035, 2, 6)));
  }
}
export function limbDetail(b, o) {
  const { thigh, shin, upper, lower } = b;
  if (o.robe || o.hem) return;
  const pants = o.pants;
  if (!o.bare && !o.torn) {
    thigh.set(pants[0], mul(pants[1], 1.18));
    for (const s of Q) thigh.box(s * 0.083 - 0.013, -0.31, -0.045, s * 0.083 + 0.007, -0.17, 0.045, 0.008);
    thigh.set(pants[0], mul(pants[1], 0.72));
    for (const s of Q) thigh.box(s * 0.085 - 0.013, -0.195, -0.048, s * 0.085 + 0.009, -0.165, 0.048, 0.005);
    if (o.vest) {
      thigh.set('cloth', mul(o.vest, 0.7));
      for (const y of [-0.13, -0.24]) thigh.loft([0, 0.018].map((e) => flatRing(0, y + e, 0.002, 0.0955 + y * 0.05, 0.108 + y * 0.06, 2.3, 16)));
      thigh.set('polymer', [0.12, 0.12, 0.12]);
      thigh.box(0.02, -0.135, 0.088, 0.046, -0.108, 0.106, 0.003);
    }
  }
  if (!o.bare && !o.barefoot) {
    if (o.vest) {
      shin.set('cloth', [0.13, 0.13, 0.12]);
      for (const y of [0.012, -0.066]) shin.loft([0, 0.014].map((e) => flatRing(0, y + e, -0.004, 0.073, 0.084, 2.2, 16)));
      shin.set('polymer', [0.34, 0.34, 0.33]);
      shin.loft([[0.02, 0.022], [-0.02, 0.03], [-0.055, 0.02]].map(([y, a]) => flatRing(0, y, 0.084, a, 0.012, 2.6, 12)));
    }
    shin.set('leather', [0.24, 0.18, 0.13]);
    shin.loft([[-0.262, 0.056], [-0.258, 0.062], [-0.24, 0.063], [-0.236, 0.057]].map(([y, r]) => flatRing(0, y, -0.003, r, r * 1.13, 2.2, 16)));
    shin.set('cloth', [0.78, 0.7, 0.5]);
    for (let i = 0; i < 5; i++) {
      const y = -0.272 - i * 0.017;
      const z = 0.057 + Math.max(0, i - 2) * 0.009;
      for (const s of Q) shin.quad([s * 0.022, y, z + 0.001], [s * 0.022, y + 0.005, z + 0.001], [-s * 0.022, y + 0.017, z - 0.001], [-s * 0.022, y + 0.012, z - 0.001]);
    }
    shin.set('leather', [0.06, 0.06, 0.055]);
    for (let i = 0; i < 7; i++) for (const s of Q) shin.box(s * 0.043 - 0.006, -0.4, -0.07 + i * 0.028, s * 0.043 + 0.006, -0.386, -0.055 + i * 0.028, 0.001);
  }
  if (o.torn || o.bare) {
    lower.set('skin', mul(o.skin, 0.7));
    for (const a of [0.4, 1.5, 2.4]) lower.loft([0.03, 0.1, 0.18].map((z) => ring(Math.cos(a) * (0.05 - z * 0.05), Math.sin(a) * (0.052 - z * 0.05), z, 0.003, 0.003, 2, 6)));
    if (o.torn) {
      upper.set(o.coat[0], mul(o.coat[1], 0.72));
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const [x, y] = [Math.cos(a) * 0.054, Math.sin(a) * 0.056];
        const [u, v] = [-Math.sin(a) * 0.018, Math.cos(a) * 0.018];
        upper.quad([x - u, y - v, 0.26], [x + u, y + v, 0.26], [x + u * 0.2, y + v * 0.2, 0.31 + (i % 3) * 0.015], [x - u * 0.3, y - v * 0.3, 0.3 + (i % 2) * 0.02]);
      }
    }
    return;
  }
  if (o.vest) {
    upper.set('cloth', mul(o.vest, 1.1));
    for (const s of Q) upper.box(s * 0.064 - 0.006, -0.024, 0.035, s * 0.064 + 0.006, 0.024, 0.09, 0.004);
    upper.set('cloth', [0.9, 0.78, 0.45]);
    for (const s of Q) upper.box(s * 0.071 - 0.0015, -0.012, 0.05, s * 0.071 + 0.0015, 0.012, 0.075, 0.001);
    lower.set('polymer', [0.17, 0.17, 0.16]);
    lower.loft([[-0.03, 0.03], [-0.015, 0.045], [0.04, 0.046], [0.06, 0.03]].map(([z, r]) => ring(0, -0.022, z, r, r * 0.95, 2.6, 12)));
    lower.set('cloth', [0.1, 0.1, 0.1]);
    for (const z of [0.0, 0.05]) lower.loft([z, z + 0.012].map((q) => ring(0, 0, q, 0.055, 0.057, 2.2, 14)));
  }
  lower.set(o.coat[0], mul(o.coat[1], 0.7));
  lower.loft([[0.176, 0.045], [0.178, 0.049], [0.194, 0.047], [0.196, 0.043]].map(([z, r]) => ring(0, 0, z, r, r, 2.2, 14)));
}
