
import { blob, claws, fatten, random, spike, spines, stains } from './fcityfoe.js';
import { Geo, flatRing, ring } from './fshape.js';
import { addActs, cuffY, cuffZ, rags, scaleAll, strap, strip, tankKit, tankTorso } from './fspecial.js';
const Q = [-1, 1];
const mul = (c, k) => c.map((v) => v * k);
const BLOOD = [0.42, 0.045, 0.035];
const IRON = [0.75, 0.76, 0.78];
const cloth = (c) => ['cloth', c];
const PI2 = Math.PI * 2;
const BASIS = { o: [0, 0, 0], r: [1.02, 0, 0], u: [0, 1.085, 0], f: [0, 0, 1] };
const locks = (g, c, { n, len, r = 0.016, from = 2.0, spread = 1.35, seed = 3, out = 0.05 }) => {
  const R = random(seed);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * 2 * from;
    const l = len * (0.7 + R() * 0.4);
    const [x, z] = [Math.cos(a) * 0.082, -0.012 + Math.sin(a) * 0.096];
    g.set('cloth', mul(c, 0.82 + R() * 0.36));
    g.loft([[0, 0.055 + R() * 0.05, 0.9], [0.18, 0.02, 1.15], [0.55, -0.35, 1 + out * 4], [1, -1, spread]].map(([t, y, k], j) => ring(0, 0, 0, r * (1.15 - t * 0.9), r * 0.6 * (1.15 - t * 0.9), 2.2, 6).map(([u, v]) => [x * k + u, y * (j > 1 ? l : 1) + (j > 1 ? 0.01 : 0), z * k + v])));
  }
  g.set('cloth', c);
  g.loft(Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * (Math.PI / 2);
    return flatRing(0, 0.045 + Math.sin(a) * 0.105, -0.016, Math.max(0.004, 0.093 * Math.cos(a) ** 0.7), Math.max(0.004, 0.109 * Math.cos(a) ** 0.7), 2.2, 20);
  }), { cap: false });
};
const eyes = (head, col, r = 0.0085, x = 0.034, y = 0.0155, z = 0.104) => {
  head.set('glow', col);
  for (const s of Q) blob(head, s * x, y, z, r, r * 0.75, r * 0.6, 8);
};
const stitches = (g, pts, r = 0.0032, l = 0.016, step = 0.028) => {
  g.set('leather', [0.05, 0.04, 0.04]);
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const d = Math.hypot(...b.map((v, k) => v - a[k]));
    const n = Math.max(1, Math.round(d / step));
    strip(g, a, b, r * 0.9, 1);
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      const c = a.map((v, k) => v + (b[k] - v) * t);
      const s = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) ? [l, 0.004] : [0.004, l];
      g.box(c[0] - s[0], c[1] - s[1], c[2] - r * 1.3, c[0] + s[0], c[1] + s[1], c[2] + r * 1.5, 0.0012);
    }
  }
};
function butcherKit(parts, o) {
  const { torso, head, thigh, shin, lower, open } = parts;
  tankKit({ ...parts, head: new Geo(900) }, o);
  torso.set('skin', o.skin);
  blob(torso, 0, 0.14, 0.085, 0.2, 0.19, 0.15, 20);
  const apron = [1.08, 1.02, 0.86];
  const front = (x, y) => (y > 0.3 ? 0.214 - Math.max(0, y - 0.42) * 0.2 : 0.214 + 0.034 * Math.sin(((y + 0.1) / 0.4) * Math.PI)) - x * x * 1.35;
  torso.set('cloth', apron);
  const rows = [[-0.2, 0.185], [-0.08, 0.2], [0.06, 0.205], [0.2, 0.19], [0.34, 0.15], [0.46, 0.115], [0.5, 0.11]];
  torso.loft(rows.map(([y, a]) => [...Array.from({ length: 9 }, (_, i) => -a + (i / 8) * 2 * a).map((x) => [x, y, front(x, y) + 0.008]), ...Array.from({ length: 9 }, (_, i) => a - (i / 8) * 2 * a).map((x) => [x, y, front(x, y) - 0.008])]));
  torso.set('leather', [0.24, 0.16, 0.11]);
  strap(torso, 0.1, 0.222, 0.218, 0.03, 0.022, 26);
  for (const s of Q) torso.loft([[0.2, 0.48], [0.12, 0.62], [0.0, 0.655], [-0.1, 0.6], [-0.2, 0.4], [-0.17, 0.14]].map(([z, y], i) => ring(s * (0.1 + i * 0.008), y, z, 0.018, 0.008, 3, 8)));
  stains(torso, [[0.04, 0.36, 0.06, 0.16], [-0.09, 0.22, 0.075, 0.2], [0.11, 0.1, 0.06, 0.16], [-0.03, 0.0, 0.05, 0.1], [0.0, 0.46, 0.03, 0.06]], (x, y) => front(x, y) + 0.0105);
  torso.set('gunmetal', IRON);
  spike(torso, [-0.215, 0.11, 0.06], [-0.235, -0.16, 0.05], 0.011, 8);
  torso.set('plank', [0.34, 0.2, 0.12]);
  torso.loft([[0.1, 0.012], [0.11, 0.017], [0.19, 0.014], [0.2, 0.008]].map(([y, r]) => flatRing(-0.214, y, 0.06, r, r, 2, 8)));
  thigh.set('cloth', mul(apron, 0.94));
  thigh.loft([[0.03, 0.1], [-0.14, 0.11], [-0.33, 0.115], [-0.36, 0.11]].map(([y, a]) => [[-a, y, 0.085], [-a * 0.5, y, 0.139], [a * 0.5, y, 0.139], [a, y, 0.085], [a * 0.5, y, 0.126], [-a * 0.5, y, 0.126]]));
  stains(thigh, [[0.02, -0.1, 0.045, 0.14], [-0.04, -0.24, 0.03, 0.06]], (x) => 0.1405 - Math.max(0, Math.abs(x) - 0.055) * 1.0);
  shin.set('polymer', [0.16, 0.16, 0.14]);
  shin.loft([[-0.1, 0.085, 0.095], [-0.11, 0.092, 0.102], [-0.33, 0.082, 0.094], [-0.36, 0.08, 0.092]].map(([y, a, b]) => flatRing(0, y, -0.004, a, b, 2.3, 14)), { cap: false });
  lower.set('leather', [0.3, 0.2, 0.13]);
  cuffZ(lower, 0.1, 0.098, 0.075);
  lower.set('skin', BLOOD);
  for (const [z, x] of [[0.05, 0.08], [0.09, -0.07]]) blob(lower, x, 0.03, z, 0.022, 0.03, 0.04, 8);
  void open;
  head.set('leather', [0.5, 0.33, 0.2]);
  head.loft([[-0.145, 0.05, 0.062, 0.018], [-0.12, 0.074, 0.088, 0.016], [-0.05, 0.091, 0.108, 0.008], [0.03, 0.095, 0.1135, -0.004], [0.09, 0.09, 0.107, -0.01], [0.135, 0.062, 0.076, -0.014], [0.152, 0.016, 0.02, -0.016]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.25, 22)));
  head.set('skin', [0.04, 0.025, 0.02]);
  for (const s of Q) blob(head, s * 0.036, 0.016, 0.1, 0.019, 0.015, 0.012, 10);
  head.box(-0.036, -0.086, 0.088, 0.036, -0.056, 0.112, 0.006);
  eyes(head, [1.7, 0.5, 0.2], 0.0062, 0.036, 0.016, 0.1135);
  head.set('plaster', [1.0, 0.92, 0.62]);
  for (let i = 0; i < 6; i++) spike(head, [-0.027 + i * 0.011, i % 2 ? -0.058 : -0.084, 0.11], [-0.027 + i * 0.011, i % 2 ? -0.073 : -0.069, 0.114], 0.005, 5);
  stitches(head, [[0.002, 0.13, 0.08], [0.004, 0.085, 0.1005], [0.0, 0.035, 0.112]], 0.0026, 0.011, 0.02);
  stitches(head, [[-0.066, -0.03, 0.082], [-0.042, -0.07, 0.096]], 0.0026, 0.009, 0.018);
  stitches(head, [[0.066, -0.03, 0.082], [0.042, -0.07, 0.096]], 0.0026, 0.009, 0.018);
  head.set('leather', [0.16, 0.11, 0.08]);
  strap(head, 0.05, 0.0985, 0.1175, 0.013, -0.006, 22);
}
function cleaver() {
  const g = new Geo(1600);
  g.set('gunmetal', [0.92, 0.94, 0.97]);
  g.extrude([[0.16, 0.045], [0.5, 0.055], [0.515, 0.04], [0.52, -0.09], [0.5, -0.13], [0.2, -0.125], [0.165, -0.09]], -0.0055, 0.0055, 0.002);
  g.set('gunmetal', [1.35, 1.37, 1.4]);
  g.extrude([[0.195, -0.112], [0.507, -0.117], [0.5, -0.137], [0.2, -0.132]], -0.002, 0.002, 0.0005);
  g.set('skin', [0.05, 0.03, 0.03]);
  g.extrude([[0.463, 0.03], [0.485, 0.03], [0.485, 0.008], [0.463, 0.008]], -0.0062, 0.0062, 0.001);
  g.set('plank', [0.3, 0.17, 0.1]);
  g.extrude([[0.0, 0.022], [0.05, 0.03], [0.17, 0.026], [0.17, -0.02], [0.05, -0.024], [0.0, -0.016]], -0.016, 0.016, 0.006);
  g.set('gunmetal', [1.2, 1.0, 0.6]);
  for (const z of [0.045, 0.1, 0.145]) g.box(-0.0175, -0.002, z - 0.006, 0.0175, 0.01, z + 0.006, 0.003);
  g.set('skin', BLOOD);
  for (const s of Q) for (const [z, y, l, h] of [[0.22, -0.05, 0.14, 0.07], [0.36, -0.07, 0.12, 0.05], [0.44, -0.02, 0.05, 0.08]]) g.quad([s * 0.0062, y, z], [s * 0.0062, y + 0.012, z + l], [s * 0.0062, y - h * 0.75, z + l * 0.85], [s * 0.0062, y - h, z + 0.012], null, Array(4).fill([s, 0, 0]));
  return g;
}
const PUS = [0.95, 1.05, 0.14];
function plagueKit({ torso, head, thigh, shin, upper, lower, open }, o) {
  for (const [g, a, k] of [[thigh, 1, 1.12], [shin, 1, 0.96], [upper, 2, 1.12], [lower, 2, 1.1]]) fatten(g, k, a);
  const R = random(17);
  const sore = (g, x, y, z, r, out) => {
    const l = Math.hypot(...out) || 1;
    g.set('skin', mul(o.skin, 0.62));
    blob(g, x, y, z, r * 1.28, r * 1.28, r * 1.28, 8);
    g.set('glow', mul(PUS, 0.6 + R() * 0.5));
    blob(g, x + (out[0] / l) * r * 0.5, y + (out[1] / l) * r * 0.5, z + (out[2] / l) * r * 0.5, r * 0.9, r * 0.9, r * 0.9, 8);
  };
  for (let i = 0; i < 20; i++) {
    const a = R() * PI2;
    const y = 0.06 + R() * 0.46;
    const [x, z] = [Math.cos(a) * 0.158, Math.sin(a) * 0.12];
    sore(torso, x, y, z, 0.016 + R() * 0.026, [x, 0, z]);
  }
  sore(torso, 0.15, 0.56, -0.03, 0.055, [1, 0.6, 0]);
  sore(torso, -0.07, 0.6, -0.06, 0.05, [-0.5, 1, -0.5]);
  sore(torso, 0.05, 0.3, -0.13, 0.06, [0, 0, -1]);
  torso.set(...o.coat);
  torso.loft([[0.06, 0.142, 0.108], [0.0, 0.158, 0.126], [-0.12, 0.185, 0.165], [-0.3, 0.215, 0.2], [-0.302, 0.205, 0.19], [-0.1, 0.17, 0.15]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.2, 26)), { cap: false });
  rags(torso, o.coat, { y: -0.28, a: 0.21, b: 0.195, n: 17, l: 0.26, w: 0.045, flare: 1.08 });
  torso.set('cloth', mul(o.coat[1], 0.6));
  strap(torso, 0.05, 0.146, 0.112, 0.035);
  torso.set('glow', [0.35, 0.95, 0.12]);
  for (const [x, l] of [[-0.05, 0.16], [-0.012, 0.3], [0.03, 0.22], [0.062, 0.1]]) strip(torso, [x, 0.52, 0.118], [x * 1.15, 0.52 - l, 0.128], 0.012, 0.35);
  head.set('skin', mul(o.skin, 0.92));
  blob(head, 0.058, -0.045, 0.06, 0.042, 0.05, 0.044, 12);
  sore(head, 0.07, 0.05, 0.072, 0.022, [1, 0.3, 1]);
  sore(head, 0.084, -0.02, 0.066, 0.018, [1, 0, 1]);
  sore(head, -0.05, 0.085, 0.084, 0.014, [-0.4, 0.6, 1]);
  head.set('skin', [0.07, 0.05, 0.02]);
  blob(head, -0.002, -0.075, 0.094, 0.032, 0.026, 0.018, 12);
  head.set('glow', [0.55, 1.5, 0.22]);
  blob(head, 0, -0.088, 0.1, 0.026, 0.012, 0.016, 10);
  for (const [x, l] of [[-0.02, 0.09], [0.004, 0.17], [0.022, 0.12]]) strip(head, [x, -0.095, 0.11], [x + 0.004, -0.095 - l, 0.115], 0.0075, 0.8);
  locks(head, o.hair, { n: 26, len: 0.38, seed: 9 });
  eyes(head, [1.3, 1.5, 0.3], 0.0075);
  thigh.set(...o.coat);
  thigh.loft([[0.07, 0.11, 0.135], [-0.15, 0.118, 0.145], [-0.38, 0.122, 0.15], [-0.384, 0.112, 0.14]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.4, 18)), { cap: false });
  rags(thigh, o.coat, { y: -0.36, a: 0.116, b: 0.143, n: 9, l: 0.13, w: 0.036, flare: 1.05 });
  sore(upper, 0.07, 0.02, 0.1, 0.034, [1, 0, 0]);
  sore(upper, -0.05, 0.05, 0.2, 0.024, [-1, 1, 0]);
  sore(lower, 0.05, 0.02, 0.07, 0.024, [1, 0, 0]);
  sore(lower, -0.03, 0.045, 0.14, 0.018, [0, 1, 0]);
  sore(shin, 0.06, -0.12, 0.03, 0.026, [1, 0, 1]);
  claws(open, 0.05, 0.02);
}
const SPELL = [1.5, 0.75, 2.3];
function summonerKit({ torso, head, thigh, upper, lower, open }, o) {
  for (const [g, a] of [[upper, 2], [lower, 2], [thigh, 1]]) fatten(g, 0.92, a);
  const robe = o.coat;
  torso.set(...robe);
  torso.loft([[0.06, 0.15, 0.118], [-0.08, 0.175, 0.16], [-0.3, 0.205, 0.215], [-0.55, 0.235, 0.265], [-0.552, 0.222, 0.25], [-0.25, 0.185, 0.19]].map(([y, a, b], i) => flatRing(0, y, 0, a, b, 2.2, 28).map(([x, h, z], j) => [x * (1 + 0.05 * Math.sin(j * 2.1 + i)), h, z * (1 + 0.05 * Math.sin(j * 2.1 + i))])), { cap: false });
  rags(torso, robe, { y: -0.52, a: 0.23, b: 0.258, n: 19, l: 0.36, w: 0.05, flare: 1.05 });
  torso.set('cloth', mul(robe[1], 1.7));
  torso.loft([[0.3, 0.235, 0.172], [0.31, 0.245, 0.182], [0.45, 0.225, 0.165], [0.56, 0.16, 0.13], [0.64, 0.1, 0.1]].map(([y, a, b]) => flatRing(0, y, -0.006, a, b, 2.3, 24)));
  rags(torso, ['cloth', mul(robe[1], 1.7)], { y: 0.32, a: 0.238, b: 0.175, n: 14, l: 0.13, w: 0.045, flare: 1.02 });
  torso.set('leather', [0.3, 0.22, 0.14]);
  strap(torso, 0.04, 0.158, 0.124, 0.025);
  strip(torso, [0.04, 0.05, 0.13], [0.06, -0.36, 0.19], 0.012, 1);
  torso.set('plaster', [1.3, 1.22, 0.95]);
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.3;
    spike(torso, [Math.sin(a) * 0.14, 0.44 - Math.cos(a) * 0.07, 0.165 - Math.abs(a) * 0.045], [Math.sin(a) * 0.145, 0.4 - Math.cos(a) * 0.1, 0.178 - Math.abs(a) * 0.045], 0.0085, 6);
  }
  blob(torso, 0, 0.335, 0.186, 0.022, 0.026, 0.016, 10);
  torso.set('glow', SPELL);
  for (const s of Q) blob(torso, s * 0.0085, 0.338, 0.2, 0.005, 0.005, 0.003, 6);
  head.set('skin', [0.02, 0.015, 0.03]);
  head.loft([[-0.165, 0.06, 0.08], [-0.13, 0.082, 0.122], [-0.05, 0.096, 0.132], [0.03, 0.098, 0.128], [0.1, 0.084, 0.112], [0.14, 0.03, 0.04]].map(([y, a, b]) => flatRing(0, y, 0.006, a, b, 2.1, 18)));
  head.set(...robe);
  const hood = (k) => [[-0.18, 0.122, 0.125, -0.005], [-0.08, 0.136, 0.168, 0.002], [0.03, 0.132, 0.178, 0.0], [0.115, 0.106, 0.156, -0.018], [0.165, 0.055, 0.1, -0.05], [0.19, 0.012, 0.04, -0.085]].map(([y, a, b, z]) => {
    const gap = y > 0.13 ? 0.02 : 0.62 - Math.max(0, y - 0.05) * 2.5;
    return Array.from({ length: 19 }, (_, j) => {
      const t = Math.PI / 2 + gap + (j / 18) * (PI2 - gap * 2);
      return [Math.cos(t) * a * k, y * (k < 1 ? 0.97 : 1), z + Math.sin(t) * b * k];
    });
  });
  const [A, B] = [hood(1), hood(0.93)];
  head.loft(A.map((r, i) => [...r, ...B[i].slice().reverse()]));
  eyes(head, mul(SPELL, 1.3), 0.0125, 0.036, 0.004, 0.131);
  lower.set(...robe);
  lower.loft([[0.0, 0.06], [0.1, 0.08], [0.2, 0.108], [0.202, 0.098], [0.1, 0.066]].map(([z, r]) => ring(0, -0.02 - z * 0.12, z, r, r * 1.15, 2.2, 16)), { cap: false });
  claws(open, 0.1, 0.03);
  open.set('glow', mul(SPELL, 0.8));
  blob(open, 0, -0.045, 0.07, 0.022, 0.02, 0.026, 10);
}
function giantKit(parts, o) {
  const { torso, head, thigh, shin, upper, lower, open } = parts;
  tankKit(parts, o);
  for (const [g, a, k] of [[thigh, 1, 1.12], [shin, 1, 1.12], [upper, 2, 1.08]]) fatten(g, k, a);
  const bone = [1.28, 1.2, 0.94];
  torso.set('skin', [0.2, 0.03, 0.03]);
  torso.loft([-1, -0.7, -0.2, 0.3, 0.75, 1].map((t) => Array.from({ length: 16 }, (_, j) => {
    const a = (j / 16) * PI2;
    const k = Math.sqrt(1.02 - t * t) * (1 + 0.14 * Math.sin(j * 2.7 + t * 5));
    return [0.01 + Math.cos(a) * 0.135 * k, 0.29 + t * 0.165, 0.158 + Math.sin(a) * 0.062];
  })));
  torso.set('plaster', bone);
  for (let i = 0; i < 5; i++) for (const s of Q) torso.loft([0, 0.3, 0.65, 1].map((t) => ring(0, 0, 0, 0.011 * (1 - t * 0.35), 0.01, 2.2, 8).map(([u, v]) => [0.01 + s * (0.008 + t * 0.125), 0.19 + i * 0.05 - t * t * 0.03 + u, 0.225 - t * t * 0.045 + v])));
  torso.loft([[0.16, 0.008], [0.19, 0.014], [0.4, 0.017], [0.42, 0.01]].map(([y, a]) => flatRing(0.01, y, 0.221, a, 0.01, 2.6, 10)));
  torso.set('skin', BLOOD);
  for (const [x, l] of [[-0.07, 0.12], [-0.02, 0.19], [0.05, 0.15], [0.095, 0.08]]) strip(torso, [x, 0.14, 0.19], [x * 1.05, 0.14 - l, 0.168], 0.014, 0.35);
  for (const [g, list] of [[torso, [[-0.19, 0.46, 0.09, 0.045], [0.2, 0.2, 0.06, 0.04], [0.05, 0.36, -0.2, 0.06], [-0.1, 0.18, -0.165, 0.05]]], [upper, [[0.1, 0.02, 0.1, 0.035]]], [thigh, [[0.03, -0.18, 0.1, 0.04]]]]) for (const [x, y, z, r] of list) {
    g.set('skin', [0.16, 0.05, 0.05]);
    blob(g, x, y, z, r * 1.1, r * 1.25, r * 0.7, 9);
    g.set('skin', mul(BLOOD, 0.9));
    blob(g, x * 1.06, y, z * 1.08, r * 0.6, r * 0.8, r * 0.6, 8);
  }
  torso.set('gunmetal', [0.5, 0.42, 0.36]);
  torso.loft([[0.3, -0.16, 0.0], [0.4, -0.3, 0.06], [0.52, -0.42, 0.13]].map(([y, z, x]) => ring(x - 0.1, y, z, 0.012, 0.012, 2, 7)));
  strap(torso, 0.6, 0.145, 0.135, 0.045, -0.02, 22);
  for (let i = 0; i < 5; i++) torso.box(-0.014 + (i % 2) * 0.007, 0.545 - i * 0.045, 0.112 + Math.min(3, i) * 0.03, 0.014 - (i % 2) * 0.007, 0.59 - i * 0.045, 0.13 + Math.min(3, i) * 0.03, 0.005);
  head.set('skin', mul(o.skin, 0.95));
  blob(head, 0, -0.12, -0.02, 0.1, 0.07, 0.1, 16);
  eyes(head, [1.6, 0.7, 0.18], 0.008);
  head.set('skin', mul(BLOOD, 0.8));
  blob(head, -0.035, 0.018, 0.107, 0.021, 0.015, 0.009, 9);
  scaleAll(open, [1.08, 1.08, 1.06]);
}
const TONES = [[0.72, 1.0, 1.02], [0.5, 1.02, 0.86], [0.92, 1.04, 1.06]];
function stitchTorso(o) {
  const g = tankTorso({ ...o, coat: ['skin', TONES[1]], skin: TONES[0] });
  for (const [x, y, z, a, b, c, t] of [[0.13, 0.42, 0.11, 0.135, 0.12, 0.09, 2], [-0.1, 0.16, 0.1, 0.11, 0.12, 0.09, 1], [0.09, 0.02, 0.07, 0.115, 0.1, 0.1, 0], [-0.16, 0.5, 0.0, 0.14, 0.12, 0.14, 1], [0.12, 0.32, -0.11, 0.14, 0.17, 0.09, 2], [-0.12, 0.12, -0.08, 0.1, 0.13, 0.09, 0]]) {
    g.set('skin', TONES[t]);
    blob(g, x, y, z, a, b, c, 14);
  }
  stitches(g, [[-0.02, 0.56, 0.138], [0.015, 0.46, 0.2], [0.0, 0.36, 0.204], [0.03, 0.24, 0.188], [0.0, 0.1, 0.186], [0.02, -0.04, 0.17]]);
  stitches(g, [[-0.2, 0.33, 0.13], [-0.1, 0.3, 0.19], [0.03, 0.31, 0.2], [0.14, 0.27, 0.172], [0.21, 0.28, 0.1]]);
  stitches(g, [[-0.17, 0.05, 0.13], [-0.08, 0.035, 0.172]]);
  stitches(g, [[0.0, 0.54, -0.18], [0.02, 0.35, -0.196], [-0.03, 0.16, -0.17], [0.0, 0.0, -0.152]]);
  stitches(g, [[-0.14, 0.44, -0.16], [0.02, 0.42, -0.2], [0.2, 0.45, -0.15]]);
  return g;
}
function spareArm(g, skin, pts, r) {
  g.set('skin', skin);
  g.loft(pts.map(([x, y, z], i) => ring(x, y, z, r[i], r[i], 2.2, 10)));
  const [a, b] = pts.slice(-2);
  const d = b.map((v, k) => v - a[k]);
  const l = Math.hypot(...d);
  blob(g, ...b, 0.036, 0.034, 0.036, 9);
  for (let k = -1.5; k < 2; k++) spike(g, b, [b[0] + (d[0] / l) * 0.1 + k * 0.016, b[1] + (d[1] / l) * 0.1 - 0.03, b[2] + (d[2] / l) * 0.1], 0.012, 6);
}
function stitchKit(small) {
  return (parts, o) => {
    const { torso, head, thigh, shin, upper, lower, open } = parts;
    if (small) for (const [g, a, k] of [[thigh, 1, 1.05], [shin, 1, 1], [upper, 2, 1.15], [lower, 2, 1.25]]) fatten(g, k, a);
    else tankKit({ ...parts, head: new Geo(900) }, o);
    for (const [g, z, t, r] of [[upper, 0.1, 1, small ? 0.075 : 0.115], [lower, 0.02, 2, small ? 0.062 : 0.098]]) {
      g.set('skin', TONES[t]);
      cuffZ(g, z, r, 0.09);
      g.set('leather', [0.05, 0.04, 0.04]);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * PI2;
        for (const e of [z, z + 0.09]) g.box(Math.cos(a) * r * 1.02 - 0.0035, Math.sin(a) * r * 1.02 - 0.0035, e - 0.014, Math.cos(a) * r * 1.02 + 0.0035, Math.sin(a) * r * 1.02 + 0.0035, e + 0.014, 0.0012);
      }
    }
    thigh.set('skin', TONES[1]);
    cuffY(thigh, -0.2, small ? 0.08 : 0.1, small ? 0.088 : 0.11, 0.1);
    for (const y of [-0.2, -0.3]) stitches(thigh, [[-0.06, y, small ? 0.082 : 0.104], [0.06, y, small ? 0.082 : 0.104]], 0.003, 0.012, 0.03);
    head.set('skin', TONES[1]);
    for (const [x, y, z, a, b, c] of [[0.05, 0.05, 0.02, 0.056, 0.085, 0.088], [0.045, -0.075, 0.04, 0.045, 0.05, 0.06]]) blob(head, x, y, z, a, b, c, 14);
    stitches(head, [[0.004, 0.13, 0.066], [0.008, 0.07, 0.108], [0.004, 0.0, 0.122], [0.012, -0.05, 0.112], [0.006, -0.11, 0.092]], 0.0026, 0.011, 0.022);
    head.set('gunmetal', [0.7, 0.68, 0.64]);
    for (const s of Q) head.loft([[0.07, 0.013], [0.12, 0.013], [0.122, 0.021], [0.136, 0.021]].map(([x, r]) => ring(0, 0, 0, r, r, 2, 8).map(([u, v]) => [s * x, -0.11 + u, v])));
    eyes(head, [1.5, 1.2, 0.3], 0.008);
    if (small) {
      spareArm(torso, TONES[2], [[0.06, 0.42, -0.08], [0.11, 0.48, -0.19], [0.17, 0.34, -0.25]], [0.045, 0.04, 0.03]);
      stitches(torso, [[-0.03, 0.5, 0.128], [0.02, 0.34, 0.132], [-0.02, 0.1, 0.12]]);
      for (const [x, y, t] of [[0.08, 0.38, 2], [-0.07, 0.2, 1]]) {
        torso.set('skin', TONES[t]);
        blob(torso, x, y, 0.06, 0.085, 0.1, 0.072, 12);
      }
      claws(open, 0.05, 0.02);
      return;
    }
    torso.set('skin', TONES[2]);
    blob(torso, 0.235, 0.7, 0.03, 0.075, 0.098, 0.086, 16);
    blob(torso, 0.19, 0.62, 0.0, 0.08, 0.06, 0.08, 12);
    torso.set('cloth', [0.14, 0.11, 0.08]);
    blob(torso, 0.24, 0.755, 0.0, 0.074, 0.052, 0.082, 14);
    torso.set('skin', [0.07, 0.03, 0.03]);
    blob(torso, 0.24, 0.655, 0.104, 0.026, 0.026, 0.014, 10);
    for (const x of [0.206, 0.268]) blob(torso, x, 0.715, 0.1, 0.016, 0.013, 0.012, 9);
    torso.set('glow', [1.5, 1.2, 0.3]);
    for (const x of [0.206, 0.268]) blob(torso, x, 0.715, 0.111, 0.006, 0.005, 0.004, 7);
    stitches(torso, [[0.14, 0.6, 0.1], [0.22, 0.6, 0.098], [0.29, 0.62, 0.06]]);
    spareArm(torso, TONES[1], [[-0.12, 0.5, -0.12], [-0.3, 0.62, -0.24], [-0.34, 0.82, -0.08], [-0.3, 0.84, 0.06]], [0.062, 0.05, 0.042, 0.032]);
    spareArm(torso, TONES[2], [[-0.1, 0.2, -0.12], [-0.28, 0.14, -0.22], [-0.38, 0.0, -0.08]], [0.056, 0.046, 0.034]);
  };
}
const EMBER = [3.0, 0.95, 0.14];
function burnerKit(parts, o) {
  const { torso, head, thigh, shin, upper, lower, open } = parts;
  tankKit({ ...parts, head: new Geo(900) }, o);
  for (const [g, a, k] of [[upper, 2, 0.84], [lower, 2, 0.84], [thigh, 1, 0.92]]) fatten(g, k, a);
  const R = random(29);
  const crack = (g, at, a, d, n) => {
    g.set('glow', mul(EMBER, 0.6 + R() * 0.5));
    let p = a;
    for (let i = 0; i < n; i++) {
      const q = [p[0] + d[0] + (R() - 0.5) * 0.05, p[1] + d[1] + (R() - 0.5) * 0.05];
      const [A, B] = [at(...p), at(...q)];
      strip(g, A, B, 0.0125 * (1 - i / (n + 3)), 0.9);
      p = q;
    }
  };
  const front = (x, y) => [x, y, 0.176 + 0.03 * Math.sin(Math.max(0, Math.min(1, y / 0.5)) * Math.PI) - x * x * 1.7];
  const rear = (x, y) => [x, y, -0.158 - 0.04 * Math.sin(Math.max(0, Math.min(1, y / 0.55)) * Math.PI) + x * x * 1.6];
  for (const [a, d] of [[[0.0, 0.5], [0.0, -0.08]], [[-0.13, 0.46], [0.03, -0.06]], [[0.14, 0.4], [-0.03, -0.055]], [[-0.15, 0.2], [0.05, -0.02]], [[0.16, 0.16], [-0.05, -0.03]], [[-0.04, 0.3], [-0.05, 0.02]], [[0.03, 0.34], [0.045, 0.03]], [[-0.02, 0.44], [-0.05, -0.01]], [[0.04, 0.48], [0.05, -0.02]], [[0.1, 0.3], [0.01, -0.06]]]) crack(torso, front, a, d, 5);
  for (const [a, d] of [[[0.02, 0.52], [0, -0.09]], [[-0.14, 0.42], [0.04, -0.06]], [[0.15, 0.36], [-0.04, -0.05]]]) crack(torso, rear, a, d, 5);
  torso.set('glow', mul(EMBER, 1.25));
  blob(torso, 0, 0.12, 0.13, 0.066, 0.05, 0.066, 14);
  torso.set('gunmetal', [0.3, 0.24, 0.2]);
  torso.loft([[0.05, 0.1], [0.055, 0.115], [0.19, 0.115], [0.195, 0.1]].map(([y, a]) => [[-a, y, 0.17], [-a * 0.86, y, 0.212], [a * 0.86, y, 0.212], [a, y, 0.17], [a * 0.7, y, 0.19], [-a * 0.7, y, 0.19]]).filter((_, i) => i < 2));
  for (const y of [0.045, 0.19]) torso.box(-0.108, y - 0.009, 0.168, 0.108, y + 0.009, 0.216, 0.004);
  for (let i = 0; i < 6; i++) torso.box(-0.1 + i * 0.04 - 0.0055, 0.045, 0.2, -0.1 + i * 0.04 + 0.0055, 0.19, 0.212, 0.002);
  strap(torso, 0.1, 0.208, 0.176, 0.03, 0.008);
  strap(torso, 0.56, 0.2, 0.165, 0.05, -0.03, 24);
  for (const s of Q) spike(torso, [s * 0.17, 0.6, -0.03], [s * 0.25, 0.74, -0.06], 0.02, 6);
  const limbCracks = (g, r, axis, n) => {
    for (let i = 0; i < n; i++) {
      const a0 = R() * PI2;
      const from = axis === 1 ? -0.05 - R() * 0.18 : 0.02 + R() * 0.1;
      crack(g, (a, t) => (axis === 1 ? [Math.cos(a) * r, t, Math.sin(a) * r] : [Math.cos(a) * r, Math.sin(a) * r, t]), [a0, from], [0.3, axis === 1 ? -0.045 : 0.03], 3);
    }
  };
  limbCracks(upper, 0.096, 2, 8);
  limbCracks(lower, 0.083, 2, 8);
  limbCracks(thigh, 0.104, 1, 8);
  limbCracks(shin, 0.088, 1, 6);
  head.set('skin', mul(o.skin, 0.7));
  for (const s of Q) blob(head, s * 0.052, -0.03, 0.07, 0.028, 0.03, 0.03, 10);
  head.set('glow', mul(EMBER, 1.3));
  blob(head, 0, -0.078, 0.084, 0.034, 0.024, 0.026, 12);
  eyes(head, [3.4, 1.7, 0.4], 0.0125, 0.035, 0.014, 0.1);
  head.set('plaster', [0.5, 0.42, 0.34]);
  for (let i = 0; i < 7; i++) for (const s of Q) spike(head, [-0.03 + i * 0.01, -0.078 + s * 0.026, 0.108], [-0.03 + i * 0.01, -0.078 + s * 0.008, 0.11], 0.005, 5);
  head.set('glow', mul(EMBER, 0.8));
  for (const [x, y, x2, y2] of [[-0.05, 0.1, -0.02, 0.05], [0.03, 0.12, 0.055, 0.06], [0.0, 0.13, 0.008, 0.085]]) strip(head, [x, y, 0.1 - y * 0.25], [x2, y2, 0.108], 0.0055, 0.9);
  open.set('glow', mul(EMBER, 0.7));
  for (let k = 0; k < 4; k++) blob(open, (k - 1.5) * 0.036, -0.02, 0.205, 0.012, 0.012, 0.016, 7);
}
function wardenTorso(o) {
  const g = new Geo(7000);
  g.M = BASIS;
  g.set('cloth', [0.3, 0.3, 0.31]);
  g.loft([[-0.05, 0.146, 0.106], [0.1, 0.146, 0.106], [0.35, 0.158, 0.112], [0.5, 0.162, 0.1], [0.565, 0.088, 0.078]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.5, 20)));
  g.set('cloth', [1.0, 0.98, 0.9]);
  g.loft([[0.36, 0.006], [0.46, 0.036], [0.54, 0.052], [0.56, 0.04]].map(([y, a]) => ring(0, 0, 0, a, 0.006, 3, 8).map(([u, v]) => [u, y, 0.117 - Math.max(0, y - 0.42) * 0.25 + v])));
  g.set('cloth', [0.3, 0.04, 0.05]);
  g.loft([[0.545, 0.012], [0.525, 0.016], [0.51, 0.01], [0.4, 0.02], [0.365, 0.003]].map(([y, a]) => ring(0, 0, 0, a, 0.005, 3, 8).map(([u, v]) => [u, y, 0.126 - Math.max(0, y - 0.42) * 0.25 + v])));
  g.set('skin', o.skin);
  g.loft([[0.54, 0.066], [0.6, 0.056], [0.7, 0.05]].map(([y, r]) => flatRing(0, y, 0, r, r * 0.95, 2.1, 14)));
  g.set(...o.coat);
  const arc = (y, a, b, gap, k) => Array.from({ length: 24 }, (_, j) => {
    const t = Math.PI / 2 + gap + (j / 23) * (PI2 - gap * 2);
    return [Math.cos(t) * a * k, y, Math.sin(t) * b * k];
  });
  g.loft([[-0.14, 0.166, 0.14, 0.5], [0.05, 0.163, 0.126, 0.42], [0.2, 0.166, 0.123, 0.4], [0.38, 0.18, 0.126, 0.5], [0.5, 0.186, 0.114, 0.62], [0.575, 0.105, 0.092, 0.7]].map(([y, a, b, gap]) => [...arc(y, a, b, gap, 1), ...arc(y, a, b, gap, 0.94).reverse()]));
  for (const s of Q) g.loft([[0.3, 0.004], [0.36, 0.03], [0.48, 0.042], [0.56, 0.026]].map(([y, a], i) => ring(0, 0, 0, a, 0.006, 3, 8).map(([u, v]) => [s * (0.062 + a * 0.4 - i * 0.004) + u, y, 0.13 - Math.max(0, y - 0.44) * 0.3 + v])));
  for (const s of Q) g.box(s * 0.115 - 0.036, 0.02, 0.085, s * 0.115 + 0.036, 0.1, 0.118, 0.005);
  g.set('leather', [0.1, 0.1, 0.1]);
  g.loft([[-0.075, 0.5, 0.118], [-0.1, 0.58, 0.05], [0, 0.625, -0.07], [0.1, 0.58, 0.05], [0.078, 0.44, 0.136], [0.06, 0.33, 0.14]].map(([x, y, z]) => ring(x, y, z, 0.008, 0.008, 2, 7)));
  g.set('gunmetal', [1.2, 1.2, 1.24]);
  blob(g, 0.06, 0.31, 0.142, 0.022, 0.022, 0.009, 12);
  for (let i = 0; i < 3; i++) g.box(-0.145 + i * 0.018, 0.09, 0.105, -0.138 + i * 0.018, 0.135, 0.114, 0.002);
  stains(g, [[-0.095, 0.4, 0.05, 0.18], [0.1, 0.24, 0.06, 0.16], [-0.11, 0.18, 0.035, 0.1]], (x) => 0.1385 - Math.max(0, Math.abs(x) - 0.08) * 0.55);
  return g;
}
function wardenKit({ torso, head, thigh, shin, upper, lower, open }, o) {
  for (const [g, a] of [[upper, 2], [lower, 2], [shin, 1]]) fatten(g, 0.9, a);
  void torso;
  thigh.set(...o.coat);
  thigh.loft([[0.07, 0.108, 0.145], [-0.12, 0.118, 0.155], [-0.42, 0.13, 0.172], [-0.424, 0.12, 0.16]].map(([y, a, b]) => flatRing(0, y, -0.02, a, b, 2.5, 18)), { cap: false });
  stains(thigh, [[0.03, -0.14, 0.04, 0.16], [-0.04, -0.3, 0.03, 0.08]], (x) => 0.145 - x * x * 2);
  rags(thigh, o.coat, { y: -0.4, a: 0.122, b: 0.15, n: 9, l: 0.09, w: 0.036, flare: 1.05 });
  lower.set('leather', [0.62, 0.2, 0.17]);
  lower.loft([[0.08, 0.05], [0.085, 0.056], [0.222, 0.044], [0.228, 0.036]].map(([z, r]) => ring(0, 0, z, r, r * 1.05, 2.3, 14)));
  for (let i = 0; i < open.n; i++) open.f.set([open.f[i * 8] * 0.96], i * 8);
  const R = random(7);
  head.set('cloth', o.hair);
  for (const s of Q) for (let i = 0; i < 13; i++) {
    const a = s * (0.5 + R() * 1.5);
    const y = -0.03 + R() * 0.1;
    const [x, z] = [Math.sin(a) * 0.086, -Math.cos(a) * 0.1 * 0.4 - 0.02];
    spike(head, [x * 0.92, y, z], [x * 1.5, y + 0.02 - R() * 0.07, z - 0.02 - R() * 0.03], 0.018, 5);
  }
  for (let i = 0; i < 7; i++) spike(head, [-0.06 + i * 0.02, 0.03, -0.1], [-0.07 + i * 0.023, -0.07 - R() * 0.04, -0.125], 0.018, 5);
  head.set('gunmetal', [0.9, 0.86, 0.7]);
  for (const s of Q) {
    const c = [s * 0.037, 0.014];
    head.loft(Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * PI2;
      return ring(0, 0, 0, 0.0036, 0.0036, 2, 5).map(([u, v]) => [c[0] + Math.cos(a) * (0.027 + u), c[1] + Math.sin(a) * (0.027 + u), 0.1235 + v]);
    }));
    strip(head, [s * 0.064, 0.016, 0.12], [s * 0.094, 0.012, 0.01], 0.0042, 1);
  }
  head.box(-0.011, 0.012, 0.121, 0.011, 0.018, 0.126, 0.001);
  head.set('glow', [0.62, 0.95, 1.15]);
  for (const s of Q) head.loft([[0.122, 0.022], [0.1235, 0.0245]].map(([z, r]) => ring(s * 0.037, 0.014, z, r, r, 2, 14)));
  head.set('leather', [0.12, 0.1, 0.1]);
  strap(head, 0.07, 0.0945, 0.1125, 0.018, -0.006, 22);
  head.set('gunmetal', [1.35, 1.37, 1.42]);
  head.loft([[0.1, 0.02], [0.106, 0.04], [0.114, 0.042], [0.116, 0.036], [0.111, 0.01]].map(([z, r]) => ring(-0.03, 0.098, z, r, r, 2, 18)));
  head.set('cloth', [0.86, 0.9, 0.9]);
  head.loft([[-0.135, 0.045, 0.055, 0.032], [-0.12, 0.064, 0.082, 0.024], [-0.098, 0.074, 0.093, 0.018], [-0.094, 0.07, 0.088, 0.018]].map(([y, a, b, z]) => flatRing(0, y, z, a * 1.06, b * 1.05, 2.25, 18)), { cap: false });
  head.set('skin', [0.16, 0.02, 0.02]);
  for (const s of Q) strip(head, [0, -0.064, 0.113], [s * 0.066, -0.036, 0.078], 0.012, 0.5);
  head.set('plaster', [1.1, 1.04, 0.8]);
  for (let i = 0; i < 9; i++) { const x = -0.036 + i * 0.009; head.box(x - 0.0036, -0.068 + x * x * 7, 0.113 - x * x * 5, x + 0.0036, -0.055 + x * x * 7, 0.1195 - x * x * 5, 0.001); }
}
function scalpel() {
  const g = new Geo(900);
  g.set('gunmetal', [0.95, 0.97, 1.02]);
  g.extrude([[0.02, 0.008], [0.26, 0.011], [0.27, 0.0], [0.26, -0.011], [0.02, -0.008]], -0.0055, 0.0055, 0.002);
  g.set('gunmetal', [0.5, 0.5, 0.53]);
  for (let i = 0; i < 6; i++) g.box(-0.0064, -0.009, 0.06 + i * 0.022, 0.0064, 0.009, 0.066 + i * 0.022, 0.001);
  g.set('gunmetal', [1.5, 1.52, 1.56]);
  g.extrude([[0.25, 0.012], [0.38, 0.011], [0.43, 0.004], [0.4, -0.016], [0.33, -0.028], [0.27, -0.022], [0.25, -0.01]], -0.0022, 0.0022, 0.0008);
  g.set('skin', BLOOD);
  for (const s of Q) g.quad([s * 0.0026, 0.0, 0.3], [s * 0.0026, 0.004, 0.41], [s * 0.0026, -0.012, 0.4], [s * 0.0026, -0.022, 0.31], null, Array(4).fill([s, 0, 0]));
  return g;
}
function motherKit({ torso, head, thigh, shin, upper, lower, open }, o) {
  for (const [g, a, k] of [[thigh, 1, 0.9], [shin, 1, 0.8], [upper, 2, 0.84], [lower, 2, 0.82]]) fatten(g, k, a);
  const veil = [0.95, 0.98, 1.06];
  torso.set('cloth', veil);
  torso.loft([[0.1, 0.128, 0.102], [0.0, 0.15, 0.13], [-0.2, 0.19, 0.18], [-0.42, 0.225, 0.225], [-0.422, 0.212, 0.21], [-0.1, 0.16, 0.14]].map(([y, a, b], i) => flatRing(0, y, 0, a, b, 2.2, 26).map(([x, h, z], j) => [x * (1 + 0.06 * Math.sin(j * 1.9 + i)), h, z * (1 + 0.06 * Math.sin(j * 1.9 + i))])), { cap: false });
  rags(torso, cloth(mul(veil, 0.92)), { y: -0.38, a: 0.22, b: 0.215, n: 17, l: 0.42, w: 0.05, flare: 1.12 });
  rags(torso, cloth(mul(veil, 0.8)), { y: 0.5, a: 0.17, b: 0.1, n: 11, l: 0.24, w: 0.04, flare: 0.96 });
  spines(torso, Array.from({ length: 8 }, (_, i) => [0, 0.08 + i * 0.065, -0.1, 0, 0.05, -0.06 - 0.05 * Math.sin(i * 0.45), 0.013]), [0.9, 0.94, 1.0]);
  torso.set('glow', [0.5, 0.68, 0.9]);
  blob(torso, 0, 0.36, 0.085, 0.045, 0.06, 0.032, 14);
  torso.set('skin', mul(o.skin, 0.8));
  for (const s of Q) for (let i = 0; i < 4; i++) torso.loft([0, 0.5, 1].map((t) => ring(0, 0, 0, 0.0085 * (1 - t * 0.4), 0.008, 2, 7).map(([u, v]) => [s * (0.012 + t * 0.09), 0.44 - i * 0.045 - t * 0.016 + u, 0.124 - t * t * 0.03 + v])));
  head.set('skin', [0.06, 0.07, 0.09]);
  head.loft([[-0.145, 0.014], [-0.13, 0.03], [-0.085, 0.036], [-0.05, 0.026], [-0.042, 0.012]].map(([y, a]) => flatRing(0, y, 0.088, a, 0.03, 2.1, 14)));
  head.set('glow', [0.55, 0.75, 1.0]);
  blob(head, 0, -0.095, 0.1, 0.016, 0.03, 0.016, 10);
  head.set('plaster', [1.3, 1.3, 1.25]);
  for (let i = 0; i < 8; i++) {
    const x = -0.028 + i * 0.008;
    spike(head, [x, -0.05, 0.113], [x, -0.074 - 0.01 * (i % 2), 0.117], 0.0045, 5);
    spike(head, [x * 0.8, -0.135, 0.108], [x * 0.8, -0.116 + 0.008 * (i % 2), 0.115], 0.004, 5);
  }
  head.set('skin', [0.1, 0.11, 0.14]);
  for (const s of Q) blob(head, s * 0.035, 0.014, 0.096, 0.024, 0.02, 0.014, 10);
  eyes(head, [2.2, 2.5, 3.0], 0.0125, 0.035, 0.013, 0.108);
  locks(head, o.hair, { n: 40, len: 0.98, r: 0.021, spread: 1.9, from: 2.05, seed: 21, out: 0.07 });
  head.set('plaster', [0.86, 0.9, 0.94]);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.05 + (i / 8) * Math.PI * 1.1;
    const [x, z] = [Math.cos(a) * 0.08, 0.02 + Math.sin(a) * 0.066];
    const h = 0.11 + 0.07 * Math.sin((i / 8) * Math.PI);
    spike(head, [x, 0.1, z], [x * 1.6, 0.1 + h, z * 1.15], 0.011, 6, [0, 0.03, 0]);
  }
  scaleAll(open, [1.15, 1.1, 1.35]);
  claws(open, 0.24, 0.05);
}
const dead = { head: 'dead', hat: [0.2, 0.2, 0.16], torn: true, noBand: true };
const SK = { butcher: [0.66, 1.06, 0.96], plague: [0.76, 1.34, 0.98], summoner: [0.66, 1.04, 1.3], giant: [0.56, 1.14, 1.42], burner: [0.085, 0.13, 0.17], warden: [0.94, 1.1, 1.14], mistmother: [0.78, 1.5, 2.05] };
export const BOSS_OUTFITS = {
  butcher: [{ ...dead, coat: cloth([0.38, 0.31, 0.26]), pants: cloth([0.25, 0.21, 0.18]), skin: SK.butcher, hair: [0.16, 0.12, 0.09], body: tankTorso, tool: cleaver, kit: butcherKit }],
  plague: [{ ...dead, coat: cloth([0.37, 0.43, 0.2]), pants: ['skin', SK.plague], skin: SK.plague, hair: [0.2, 0.23, 0.1], barefoot: true, kit: plagueKit }],
  summoner: [{ ...dead, coat: cloth([0.2, 0.145, 0.26]), pants: cloth([0.13, 0.1, 0.17]), skin: SK.summoner, hair: [0.1, 0.08, 0.13], kit: summonerKit }],
  giant: [{ ...dead, coat: cloth([0.3, 0.31, 0.27]), pants: cloth([0.27, 0.28, 0.25]), skin: SK.giant, hair: [0.16, 0.17, 0.14], barefoot: true, body: tankTorso, kit: giantKit }],
  stitch: [{ ...dead, coat: ['skin', TONES[0]], pants: cloth([0.3, 0.25, 0.2]), skin: TONES[0], hair: [0.15, 0.12, 0.1], barefoot: true, body: stitchTorso, kit: stitchKit(false) }],
  stitchling: [{ ...dead, coat: ['skin', TONES[2]], pants: cloth([0.3, 0.25, 0.2]), skin: TONES[0], hair: [0.15, 0.12, 0.1], barefoot: true, kit: stitchKit(true) }, { ...dead, coat: ['skin', TONES[1]], pants: cloth([0.22, 0.24, 0.26]), skin: TONES[2], hair: [0.3, 0.24, 0.16], barefoot: true, kit: stitchKit(true) }],
  burner: [{ ...dead, coat: cloth([0.1, 0.085, 0.08]), pants: cloth([0.09, 0.075, 0.07]), skin: SK.burner, hair: [0.05, 0.04, 0.035], barefoot: true, body: tankTorso, kit: burnerKit }],
  warden: [{ ...dead, torn: false, coat: cloth([1.22, 1.2, 1.12]), pants: cloth([0.2, 0.2, 0.21]), skin: SK.warden, hat: [0.8, 0.8, 0.78], hair: [1.1, 1.1, 1.08], body: wardenTorso, tool: scalpel, kit: wardenKit }],
  mistmother: [{ ...dead, coat: ['skin', SK.mistmother], pants: ['skin', mul(SK.mistmother, 0.9)], skin: SK.mistmother, hair: [1.0, 1.04, 1.1], bare: true, kit: motherKit }],
};
export const BOSS_CLAW = {
  butcher: { calm: { 2: 7, 8: 8, 10: 12, 13: 4, 14: 4 }, hot: { 2: 0, 7: -30, 8: 8, 9: -2, 10: 6 }, sniff: 0, chop: 1, ram: 1 },
  plague: { calm: { 2: 4, 7: 8, 9: 6, 8: 6, 10: 6, 12: 5 }, hot: { 7: -24, 9: -20, 8: 6, 10: 4 }, sniff: 5 },
  summoner: { calm: { 2: 12, 7: 12, 9: 12, 8: 4, 10: 4, 11: -6 }, hot: { 2: 4, 7: -30, 9: -26, 8: 10, 10: 8 }, sniff: 0 },
  giant: { calm: { 2: 2, 8: 12, 10: 12, 11: 4, 13: 5, 14: 5 }, hot: { 2: -6, 7: -42, 9: -40, 8: 4, 10: 4, 11: 5 }, sniff: 0, heavy: 1, ram: 1 },
  stitch: { calm: { 2: 0, 8: 12, 10: 8, 12: -7, 13: 4, 14: 4 }, hot: { 2: -4, 7: -30, 9: -38, 8: 4, 10: 2 }, sniff: 3, heavy: 1 },
  stitchling: { calm: { 2: -7, 7: 12, 9: 16, 12: 6 }, hot: { 2: -5, 7: -6, 9: -12, 8: 8, 10: 8 }, sniff: 6 },
  burner: { calm: { 2: 5, 8: 12, 10: 12 }, hot: { 2: 0, 7: -26, 9: -26, 8: 12, 10: 12 }, sniff: 0 },
  warden: { calm: { 2: 7, 7: 6, 8: 2, 10: 2, 12: 4 }, hot: { 2: -2, 7: -44, 8: 2, 9: -8, 10: -4 }, sniff: 4, chop: 1 },
  mistmother: { calm: { 2: 9, 7: 14, 9: 14, 8: 16, 10: 16, 11: -4 }, hot: { 2: 2, 7: -24, 9: -24, 8: 16, 10: 14 }, sniff: 4 },
};
addActs({
  stomp: (t) => (t < 0.72 ? { 2: 14, 7: -30, 9: -30, 8: 34, 10: 34, 3: 66, 4: 0, 11: 8, 12: -5 } : { 2: -26, 7: 16, 9: 16, 8: 26, 10: 26, 3: 20, 4: -8, 5: -6, 11: 14 }),
  howl: (t, T) => (t < 0.6 ? { 2: -26, 7: 8, 9: 8, 8: -14, 10: -14, 11: -18, 3: 10, 4: -14, 5: 10, 6: -14 } : { 2: 24, 11: 30, 7: -34, 9: -34, 8: 54, 10: 54, 12: Math.sin(T * 43) * 2.5 }),
  cast: (t) => (t < 0.3 ? { 2: -14, 7: 18, 9: 18, 8: 14, 10: 14 } : { 2: 10, 7: -62, 9: -62, 8: 30, 10: 30, 11: 16 }),
});
