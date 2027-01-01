
import { OT_FACE } from '../../src/data/overtime.js';
import { PIXELS } from './ffaces.js';
import { blob } from './fcityfoe.js';
import { Geo, flatRing, ring } from './fshape.js';
import { addActs } from './fspecial.js';
const Q = [-1, 1];
const lin = (v) => (v / 15) ** 2.2;
const CLOTH = 0.349;
const rgb = (hex, k = 1) => [1, 3, 5].map((i) => Math.min(1.99, ((parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2 / CLOTH) * k));
const cloth = (hex, k) => ['cloth', rgb(hex, k)];
export function faceHead(id, gray = false) {
  const [w, h, s] = PIXELS[id];
  const raw = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '...' : s.substr((y * w + x) * 3, 3));
  const ext = (y) => {
    let [a, b] = [w, -1];
    for (let x = 0; x < w; x++) if (raw(x, y) !== '...') [a, b] = [Math.min(a, x), Math.max(b, x)];
    return b < a ? null : [a, b + 1];
  };
  const neck = Math.round(h * 0.78);
  const limit = ext(neck) ?? [0, w];
  const row = Array.from({ length: h }, (_, y) => {
    const e = ext(y);
    return !e || y <= neck ? e : [Math.max(e[0], limit[0] + (y > h * 0.9 ? 1 : 0)), Math.min(e[1], limit[1] - (y > h * 0.9 ? 1 : 0))];
  });
  const get = (x, y) => (row[y] && x >= row[y][0] && x < row[y][1] ? raw(x, y) : '...');
  const ys = row.flatMap((e, y) => (e ? [y] : []));
  const [y0, y1] = [ys[0], ys.at(-1) + 1];
  const k = 0.325 / (y1 - y0);
  const mid = (row[neck][0] + row[neck][1]) / 2;
  const wide = Math.max(...row.filter(Boolean).map((e) => Math.max(e[1] - mid, mid - e[0])));
  const X = (x) => (x - mid) * k;
  const Y = (y) => 0.16 - (y - y0) * k;
  const bulge = (x, y, d) => {
    const u = (x - mid) / (wide + 0.6);
    const v = ((y - y0) / (y1 - y0)) * 2 - 1;
    return 0.012 + d * Math.sqrt(Math.max(0, 1 - u * u)) * Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 3.2));
  };
  const F = (x, y) => [X(x), Y(y), bulge(x, y, 0.1) + 0.006];
  const R = (x, y) => [X(x), Y(y), -bulge(x, y, 0.105)];
  const tone = (c, m = 1) => {
    let v = [0, 1, 2].map((i) => lin(parseInt(c[i], 16)));
    if (gray) v = Array(3).fill((v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) * 0.55);
    return v.map((q) => Math.min(1.99, (q / CLOTH) * m * 1.12));
  };
  const tops = [];
  for (let y = y0; y < y0 + Math.max(2, h * 0.14); y++) for (let x = 0; x < w; x++) if (get(x, y) !== '...') tops.push(tone(get(x, y)));
  const hair = [0, 1, 2].map((i) => tops.reduce((a, c) => a + c[i], 0) / tops.length);
  const out = ([x, y]) => {
    const [u, v] = [(x - mid) / wide, 1 - ((y - y0) / (y1 - y0)) * 2];
    const l = Math.hypot(u, v) || 1;
    return [u / l, v / l, 0];
  };
  const g = new Geo(w * h * 14 + 600);
  const uv = [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = get(x, y);
    if (c === '...') continue;
    const low = (y - y0) / (y1 - y0) > 0.74;
    const skin = tone(get(Math.round(mid), Math.round(y0 + (y1 - y0) * 0.6)), 0.75);
    g.set('cloth', tone(c));
    g.quad(F(x, y + 1), F(x + 1, y + 1), F(x + 1, y), F(x, y), uv);
    const lum = (v) => v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11;
    g.set('cloth', lum(tone(c)) < (lum(hair) + lum(skin)) / 2 || (y - y0) / (y1 - y0) < 0.42 ? hair : skin);
    for (const [dx, dy, a, b] of [[-1, 0, [x, y], [x, y + 1]], [1, 0, [x + 1, y + 1], [x + 1, y]], [0, -1, [x + 1, y], [x, y]], [0, 1, [x, y + 1], [x + 1, y + 1]]]) {
      if (get(x + dx, y + dy) !== '...') continue;
      g.quad(R(...a), R(...b), F(...b), F(...a), uv, [a, b, b, a].map(out));
    }
    const u = Math.abs(x + 0.5 - mid) / wide;
    g.set('cloth', low ? skin : hair.map((v) => v * (0.85 + 0.125 * ((x * 7 + y * 3) % 3)) * (1 - u * 0.1)));
    g.quad(R(x + 1, y + 1), R(x, y + 1), R(x, y), R(x + 1, y), uv);
  }
  return g;
}
function officeTorso(o) {
  const g = new Geo(9000);
  g.M = { o: [0, 0, 0], r: [1.02 * (o.belly ? 1.1 : 1), 0, 0], u: [0, 1.085, 0], f: [0, 0, o.belly ? 1.16 : 1] };
  const rows = [[-0.1, 0.158, 0.116], [0.0, 0.15, 0.11], [0.12, 0.15, 0.111], [0.3, 0.166, 0.116], [0.44, 0.18, 0.112], [0.5, 0.186, 0.1], [0.54, 0.172, 0.09], [0.57, 0.128, 0.08], [0.595, 0.072, 0.068]];
  const front = (x, y) => {
    let i = 1;
    while (i < rows.length - 1 && y > rows[i][0]) i++;
    const [a, b] = [rows[i - 1], rows[i]];
    const t = (y - a[0]) / (b[0] - a[0]);
    const A = a[1] + (b[1] - a[1]) * t;
    const B = a[2] + (b[2] - a[2]) * t;
    return B * (1 - Math.min(1, Math.abs(x) / A) ** 2.5) ** (1 / 2.5);
  };
  const patch = (list, lift) => g.loft(list.map(([y, x, a]) => ring(0, 0, 0, a, 0.005, 3, 10).map(([u, v]) => [x + u, y, front(x + u, y) + lift + v])));
  g.set(...o.coat).loft(rows.map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.5, 26)));
  g.set('skin', o.skin).loft([[0.56, 0.062], [0.62, 0.055], [0.7, 0.05]].map(([y, r]) => flatRing(0, y, 0, r, r * 0.95, 2.1, 14)));
  if (o.hoodie) {
    g.set(...cloth('#6a6a66'));
    g.loft([[0.5, 0.13, 0.05], [0.56, 0.15, 0.09], [0.62, 0.125, 0.085], [0.64, 0.09, 0.06]].map(([y, a, b]) => flatRing(0, y, -0.05, a, b, 2.3, 18)));
    patch([[0.03, 0, 0.1], [0.05, 0, 0.115], [0.14, 0, 0.1], [0.165, 0, 0.075]], 0.008);
    g.set('cloth', [1.9, 1.9, 1.85]);
    for (const s of Q) g.loft([[0.54, 0.05], [0.46, 0.045], [0.37, 0.048]].map(([y, x]) => ring(0, 0, 0, 0.0045, 0.0045, 2, 6).map(([u, v]) => [s * x + u, y, front(x, y) + 0.01 + v])));
  } else if (o.tie) {
    g.set(...cloth('#e8e4dc'));
    patch([[0.24, 0, 0.004], [0.34, 0, 0.032], [0.46, 0, 0.056], [0.56, 0, 0.05]], 0.003);
    for (const s of Q) patch([[0.535, s * 0.02, 0.01], [0.56, s * 0.032, 0.024], [0.585, s * 0.036, 0.02]], 0.014);
    g.set(...cloth(o.tie, 1.3));
    patch([[0.57, 0, 0.014], [0.545, 0, 0.018], [0.53, 0, 0.011], [0.4, 0, 0.02], [0.27, 0, 0.026], [0.235, 0, 0.004]].reverse(), 0.011);
    g.set('cloth', o.coat[1].map((v) => Math.min(1.99, v * 1.45 + 0.012)));
    for (const s of Q) patch([[0.235, s * 0.01, 0.006], [0.32, s * 0.046, 0.018], [0.43, s * 0.076, 0.03], [0.47, s * 0.088, 0.022], [0.56, s * 0.072, 0.014]], 0.009);
    g.set('cloth', o.coat[1].map((v) => v * 0.55));
    patch([[-0.1, 0, 0.006], [0.21, 0, 0.003]], 0.003);
    g.set('gunmetal', [0.3, 0.3, 0.32]);
    for (const y of [0.1, 0.18]) blob(g, 0.016, y, front(0.016, y) + 0.005, 0.008, 0.008, 0.004, 9);
    for (const s of Q) {
      g.set('cloth', o.coat[1].map((v) => Math.min(1.99, v * 1.3 + 0.01)));
      patch([[0.03, s * 0.098, 0.034], [0.055, s * 0.098, 0.036]], 0.006);
    }
    if (o.rich) {
      g.set('gilt', [1.7, 1.3, 0.5]);
      g.box(-0.02, 0.372, front(0, 0.38) + 0.014, 0.02, 0.382, front(0, 0.38) + 0.022, 0.002);
      patch([[0.4, 0.105, 0.014], [0.425, 0.105, 0.016], [0.437, 0.1, 0.005]], 0.01);
    }
  } else {
    g.set(...cloth('#e8e4dc'));
    for (const s of Q) patch([[0.545, s * 0.02, 0.008], [0.57, s * 0.034, 0.024], [0.59, s * 0.036, 0.018]], 0.014);
    g.set('cloth', o.coat[1].map((v) => v * 0.72));
    for (let i = 0; i < 7; i++) patch([[0.0, (i - 3) * 0.038, 0.004], [0.48, (i - 3) * 0.038, 0.004]], 0.003);
  }
  const strap = o.rich ? null : o.ai ? '#d23a3a' : '#2f6ab0';
  if (strap) {
    g.set(...cloth(strap, 1.2));
    for (const s of Q) g.loft([[0.585, 0.07], [0.45, 0.048], [0.33, 0.014]].map(([y, x]) => ring(0, 0, 0, 0.0065, 0.003, 2.5, 6).map(([u, v]) => [s * x + u, y, front(x, y) + 0.018 + v])));
    const z = front(0, 0.28) + 0.018;
    g.set('cloth', [1.95, 1.95, 1.95]).box(-0.033, 0.235, z, 0.033, 0.325, z + 0.006, 0.003);
    g.set(...cloth('#c8a080', 1.1)).box(-0.022, 0.268, z + 0.0065, 0.002, 0.3, z + 0.008);
    g.set(...cloth('#303030')).box(0.007, 0.285, z + 0.0065, 0.026, 0.291, z + 0.008).box(0.007, 0.272, z + 0.0065, 0.022, 0.278, z + 0.008).box(-0.024, 0.245, z + 0.0065, 0.024, 0.252, z + 0.008);
  }
  return g;
}
function officeKit({ shin, lower, upper, thigh }, o) {
  void upper;
  void thigh;
  if (o.hoodie) {
    lower.set('cloth', o.coat[1].map((v) => v * 0.75)).loft([[0.185, 0.04], [0.19, 0.045], [0.225, 0.042], [0.23, 0.034]].map(([z, r]) => ring(0, 0, z, r, r, 2.2, 14)));
    shin.set('cloth', [1.9, 1.9, 1.9]).loft([[-0.05, 0.045], [0.05, 0.053], [0.12, 0.046], [0.148, 0.026]].map(([z, a]) => ring(0, -0.382, z, a, 0.013, 4, 14)));
    return;
  }
  lower.set(...cloth('#e8e4dc')).loft([[0.2, 0.034], [0.205, 0.0425], [0.235, 0.0405], [0.238, 0.034]].map(([z, r]) => ring(0, 0, z, r, r, 2.2, 14)));
  if (o.ai || o.rich) lower.set('gilt', [1.5, 1.2, 0.55]).loft([[0.236, 0.036], [0.238, 0.041], [0.252, 0.04], [0.254, 0.034]].map(([z, r]) => ring(0, 0, z, r, r * 0.82, 2.2, 14)));
  shin.set('leather', [0.1, 0.085, 0.08]).loft([[-0.06, 0.044], [0.05, 0.0495], [0.13, 0.04], [0.16, 0.018]].map(([z, a]) => ring(0, -0.358, z, a, 0.02, 3, 14)));
}
const SKIN = { base: [1.25, 1.6, 2.0], maran: [0.62, 0.72, 0.8] };
const person = (type, body, dark, more = {}) => [false, true].map((gray) => ({
  ot: true, head: 'own', face: () => faceHead(OT_FACE[type], gray), noBand: true, hem: true, hat: [0.2, 0.2, 0.2], hair: [0.1, 0.1, 0.1],
  coat: cloth(body, 1.25), pants: cloth(dark, 1.2), skin: SKIN.base, body: officeTorso, kit: officeKit, ...more,
}));
export const OT_OUTFITS = {
  aiwang: person('aiwang', '#23283a', '#191d2a', { tie: '#b02a2a', ai: true }),
  ot_ccw: person('ot_ccw', '#5a6670', '#434d55', { tie: '#2a4a8a' }),
  ot_cto: person('ot_cto', '#3a3c40', '#2a2c30', { tie: '#7a2a2a' }),
  ot_maran: person('ot_maran', '#8a8a86', '#3a4250', { hoodie: true, skin: SKIN.maran }),
  ot_sch: person('ot_sch', '#6a5440', '#4e3e2e', {}),
  ot_zhu: person('ot_zhu', '#2e3e5e', '#222e46', { tie: '#c0a040' }),
  ot_boss: person('ot_boss', '#1e1e22', '#141416', { tie: '#8a1a1a', rich: true, belly: true }),
};
export const OT_CLAW = {
  aiwang: { calm: { 2: 9, 7: 6, 9: 8, 8: 4, 10: 4, 11: 4, 13: 2, 14: 2 }, hot: { 2: 10, 7: -34, 9: -8, 8: 2, 10: -4, 11: -2 }, sniff: 0 },
  ...Object.fromEntries(['ot_ccw', 'ot_cto', 'ot_maran', 'ot_sch', 'ot_zhu', 'ot_boss'].map((t, i) => [t, { calm: { 2: 6, 7: 6, 9: 6, 12: (i % 3 - 1) * 3 }, hot: { 2: 4, 7: -6 - i * 2, 9: -8 + i * 2, 8: -8, 10: -8, 11: 2 }, sniff: 0 }])),
};
addActs({
  present: (t, T) => ({ 2: 10, 7: 10 + Math.sin(T * 9) * 6, 8: 20, 9: 8 + Math.min(1, t / 0.5) * 56 + Math.sin(T * 17) * 4, 10: 12, 11: 8, 12: Math.sin(T * 9) * 3 }),
});
