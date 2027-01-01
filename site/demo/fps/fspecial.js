
import { blob, claws, fatten, random, spike, spines, stains } from './fcityfoe.js';
import { Geo, flatRing, ring } from './fshape.js';
const Q = [-1, 1];
const mul = (c, k) => c.map((v) => v * k);
const BLOOD = [0.42, 0.045, 0.035];
const ACID = [0.55, 1.5, 0.22];
const cloth = (c) => ['cloth', c];
const BASIS = { o: [0, 0, 0], r: [1.02, 0, 0], u: [0, 1.085, 0], f: [0, 0, 1] };
export const strip = (g, a, b, r, flat = 0.4) => g.loft([0, 0.35, 0.75, 1].map((t) => ring(0, 0, 0, r * (1 - 0.75 * t * t), r * flat * (1 - 0.6 * t), 2.2, 7).map(([x, z]) => [a[0] + (b[0] - a[0]) * t + x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + z])));
export const strap = (g, y, a, b, h, z = 0, n = 20) => g.loft([[0, 0.985], [h * 0.12, 1.02], [h * 0.88, 1.02], [h, 0.985]].map(([d, k]) => flatRing(0, y + d, z, a * k, b * k, 2.5, n)));
export const cuffZ = (g, z, r, h) => g.loft([[0, 0.96], [h * 0.1, 1.06], [h * 0.9, 1.05], [h, 0.94]].map(([d, k]) => ring(0, 0, z + d, r * k, r * k, 2.2, 14)));
export const cuffY = (g, y, a, b, h) => g.loft([[0, 0.96], [-h * 0.1, 1.06], [-h * 0.9, 1.05], [-h, 0.94]].map(([d, k]) => flatRing(0, y + d, -0.004, a * k, b * k, 2.3, 14)));
export const rags = (g, c, { y, a, b, n = 9, l = 0.09, w = 0.03, flare = 1.06 }) => {
  g.set(...c);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    strip(g, [Math.cos(t) * a, y, Math.sin(t) * b], [Math.cos(t) * a * flare, y - l * (0.6 + 0.25 * (i % 3)), Math.sin(t) * b * flare], w, 0.25);
  }
};
export const scaleAll = (g, k) => {
  for (let i = 0; i < g.n; i++) for (let a = 0; a < 3; a++) g.f[i * 8 + a] *= k[a];
};
function bloaterTorso(o) {
  const g = new Geo(9000);
  g.M = BASIS;
  g.set('skin', o.skin);
  g.loft([[-0.15, 0.1, 0.09, 0], [-0.1, 0.19, 0.17, 0.03], [0, 0.272, 0.262, 0.07], [0.12, 0.302, 0.298, 0.085], [0.24, 0.29, 0.268, 0.062], [0.36, 0.262, 0.204, 0.022], [0.48, 0.24, 0.158, -0.01], [0.56, 0.17, 0.126, -0.016], [0.6, 0.11, 0.1, -0.01]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.15, 24)));
  g.loft([[0.54, 0.128], [0.6, 0.118], [0.7, 0.085]].map(([y, r]) => flatRing(0, y, 0.004, r, r * 0.95, 2.1, 16)));
  g.set(...o.coat);
  const arc = (y, a, b, z, k) => Array.from({ length: 20 }, (_, j) => {
    const gap = 0.55 + Math.max(0, 0.42 - y) * 1.5;
    const t = Math.PI / 2 + gap + (j / 19) * (Math.PI * 2 - gap * 2);
    return [Math.cos(t) * a * k, y, z + Math.sin(t) * b * k];
  });
  g.loft([[0.02, 0.28, 0.265, 0.07], [0.14, 0.31, 0.3, 0.085], [0.26, 0.297, 0.27, 0.062], [0.38, 0.268, 0.208, 0.022], [0.49, 0.246, 0.164, -0.01], [0.565, 0.176, 0.132, -0.016]].map(([y, a, b, z]) => [...arc(y, a, b, z, 1.025), ...arc(y, a, b, z, 0.985).reverse()]));
  g.set('skin', mul(BLOOD, 0.8));
  for (const [x, y, l, s] of [[0.03, 0.2, 0.16, 0.25], [-0.13, 0.16, 0.12, -0.3], [0.17, 0.1, 0.1, 0.4]]) g.loft([-1, -0.5, 0, 0.5, 1].map((t) => ring(0, 0, 0, 0.013 * (1.15 - t * t), 0.012, 2, 6).map(([u, v]) => [x + u + t * l * s * 0.5, y + t * l * 0.5, 0.085 + Math.sqrt(Math.max(0, 1 - ((x + t * l * s * 0.5) / 0.302) ** 2)) * 0.296 - Math.abs(y + t * l * 0.5 - 0.12) * 0.12 + v])));
  const R = random(91);
  for (let i = 0; i < 17; i++) {
    const a = -0.5 + R() * (Math.PI + 1);
    const y = -0.02 + R() * 0.42;
    const k = Math.sqrt(Math.max(0.2, 1 - ((y - 0.13) / 0.42) ** 2));
    const r = 0.02 + R() * 0.03;
    const [x, z] = [Math.cos(a) * 0.298 * k, 0.07 + Math.sin(a) * 0.28 * k];
    g.set('skin', [0.72, 0.62, 0.5]);
    blob(g, x, y, z, r * 1.25, r * 1.25, r * 1.1, 8);
    g.set('glow', [0.85, 0.95, 0.16]);
    blob(g, x * 1.045, y, 0.07 + (z - 0.07) * 1.05, r * 0.82, r * 0.82, r * 0.8, 8);
  }
  return g;
}
function bloaterKit({ torso, head, thigh, shin, upper, lower, open }, o) {
  for (const [g, a, k] of [[thigh, 1, 1.4], [shin, 1, 1.28], [upper, 2, 1.45], [lower, 2, 1.38]]) fatten(g, k, a);
  rags(torso, o.coat, { y: 0.03, a: 0.285, b: 0.27, n: 7, l: 0.11, w: 0.035, flare: 1.02 });
  head.set('skin', mul(o.skin, 1.05));
  for (const s of Q) blob(head, s * 0.07, -0.05, 0.045, 0.045, 0.05, 0.05, 10);
  blob(head, 0, -0.125, 0.03, 0.085, 0.04, 0.07, 14);
  head.set('glow', [0.85, 0.95, 0.16]);
  for (const [x, y, z, r] of [[0.085, 0.03, 0.05, 0.016], [-0.07, 0.08, 0.06, 0.013], [0.06, -0.12, 0.085, 0.015]]) blob(head, x, y, z, r, r, r, 7);
  upper.set('glow', [0.85, 0.95, 0.16]);
  blob(upper, 0.08, 0.02, 0.12, 0.022, 0.022, 0.022, 7);
  scaleAll(open, [1.25, 1.25, 1.05]);
}
function spitterKit({ torso, head, lower, thigh, shin, upper }, o) {
  for (const [g, a] of [[thigh, 1], [shin, 1], [upper, 2], [lower, 2]]) fatten(g, 0.92, a);
  torso.set('skin', mul(o.skin, 0.9));
  blob(torso, 0, 0.62, 0.05, 0.098, 0.105, 0.1, 16);
  torso.set('glow', mul(ACID, 0.75));
  blob(torso, 0, 0.615, 0.08, 0.074, 0.078, 0.084, 14);
  torso.set('skin', mul(o.skin, 0.6));
  for (const x of [-0.045, 0, 0.045]) torso.loft([-1, -0.4, 0.3, 1].map((t) => ring(0, 0, 0, 0.005, 0.005, 2, 6).map(([a, b]) => [x + a + Math.sin(t * 4 + x * 50) * 0.008, 0.615 + t * 0.066, 0.08 + Math.sqrt(Math.max(0, 1 - t * t * 0.8 - (x / 0.08) ** 2)) * 0.085 + b])));
  for (const [x, y, r] of [[-0.09, 0.42, 0.042], [0.08, 0.46, 0.05], [0.02, 0.32, 0.036], [-0.06, 0.24, 0.028]]) {
    torso.set('skin', mul(o.skin, 0.8));
    blob(torso, x, y, -0.108, r * 1.2, r * 1.2, r * 0.8, 10);
    torso.set('glow', mul(ACID, 0.6));
    blob(torso, x, y, -0.122, r * 0.85, r * 0.85, r * 0.9, 10);
  }
  torso.set('glow', mul(ACID, 0.4));
  for (const [x, l] of [[-0.05, 0.2], [0.0, 0.3], [0.045, 0.16], [0.08, 0.1]]) strip(torso, [x, 0.5, 0.12], [x * 1.1, 0.5 - l, 0.126], 0.013, 0.35);
  head.set('skin', [0.1, 0.05, 0.02]);
  head.box(-0.038, -0.128, 0.07, 0.038, -0.035, 0.11, 0.012);
  head.set('skin', mul(o.skin, 0.8));
  head.loft([[-0.155, 0.5], [-0.145, 1], [-0.128, 1], [-0.12, 0.6]].map(([y, k]) => flatRing(0, y, 0.06, 0.05 * k, 0.05 * k, 2.3, 14)));
  for (const s of Q) strip(head, [s * 0.045, -0.02, 0.085], [s * 0.05, -0.15, 0.07], 0.012);
  head.set('plaster', [1.2, 1.15, 0.7]);
  for (let i = 0; i < 7; i++) {
    const x = -0.03 + i * 0.01;
    spike(head, [x, -0.038, 0.108], [x, -0.062 - 0.008 * (i % 2), 0.108], 0.005, 5);
    spike(head, [x, -0.126, 0.104], [x, -0.1, 0.106], 0.0045, 5);
  }
  head.set('glow', ACID);
  blob(head, 0, -0.118, 0.088, 0.03, 0.012, 0.022, 10);
  for (const [x, l] of [[-0.02, 0.11], [0.012, 0.16], [0.03, 0.07]]) strip(head, [x, -0.125, 0.112], [x + 0.004, -0.125 - l, 0.116], 0.0075, 0.8);
  lower.set('skin', mul(o.skin, 0.55));
  for (const [z, x] of [[0.05, 0.045], [0.11, -0.04]]) blob(lower, x, 0.01, z, 0.014, 0.016, 0.03, 8);
}
function riotHelmet(g, o) {
  g.set('polymer', o.hat);
  g.loft(Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * (Math.PI / 2);
    return flatRing(0, 0.02 + Math.sin(a) * 0.155, -0.012, Math.max(0.004, 0.117 * Math.cos(a) ** 0.7), Math.max(0.004, 0.142 * Math.cos(a) ** 0.7), 2.2, 24);
  }), { cap: false });
  for (const s of Q) g.loft([[0.03, 1], [-0.02, 1.03], [-0.07, 0.95], [-0.085, 0.7]].map(([y, k]) => ring(0, 0, 0, 0.06 * k, 0.011, 3, 12).map(([a, b]) => [s * (0.11 + b), y, -0.025 + a])));
  g.set('polymer', mul(o.hat, 0.7));
  g.loft([[0.02, 0.12, 0.146], [0.026, 0.124, 0.151], [0.046, 0.122, 0.149], [0.05, 0.116, 0.143]].map(([y, a, b]) => flatRing(0, y, -0.012, a, b, 2.2, 24)), { cap: false });
  g.set('gunmetal', [0.3, 0.38, 0.42]);
  const P = (t, d) => [Math.sin(t) * 0.136, 0.075 + d * 0.9, Math.cos(t) * 0.16 - 0.005 - d * 0.18 + 0.012];
  for (let i = 0; i < 10; i++) {
    const [a, b] = [-1.15 + i * 0.23, -0.92 + i * 0.23];
    const top = (t) => 0.105 - (t > 0.25 ? 0.045 * Math.abs(Math.sin(t * 9)) + 0.02 : 0);
    const [p, q, r, s] = [P(a, 0), P(b, 0), P(b, top(b)), P(a, top(a))];
    g.quad(p, q, r, s);
    g.quad(s, r, q, p);
  }
  g.set('polymer', [0.1, 0.1, 0.11]);
  for (const s of Q) g.box(s * 0.126 - 0.008, 0.045, -0.02, s * 0.126 + 0.008, 0.095, 0.035, 0.004);
  g.set('plaster', [1.3, 1.28, 1.15]);
  g.box(-0.05, 0.105, 0.108, 0.05, 0.125, 0.117, 0.002);
}
function armoredKit({ torso, upper, lower, thigh, shin }, o) {
  const plate = [0.13, 0.145, 0.175];
  torso.set('polymer', plate);
  torso.loft([[0.2, 0.1, 0.155], [0.215, 0.125, 0.172], [0.34, 0.135, 0.18], [0.44, 0.115, 0.17], [0.47, 0.08, 0.158]].map(([y, a, z]) => ring(0, 0, 0, a, 0.018, 3.6, 16).map(([u, v]) => [u, y, z + v - Math.abs(u) * 0.28])));
  torso.loft([[-0.14, 0.08, 0.125], [-0.125, 0.105, 0.145], [0.02, 0.12, 0.152], [0.04, 0.1, 0.142]].map(([y, a, z]) => ring(0, 0, 0, a, 0.016, 3.4, 16).map(([u, v]) => [u, y, z + v - Math.abs(u) * 0.25])));
  torso.loft([[0.535, 0.125, 0.115], [0.55, 0.13, 0.122], [0.625, 0.108, 0.108], [0.632, 0.098, 0.098]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.4, 20)), { cap: false });
  torso.set('plaster', [1.25, 1.25, 1.1]);
  torso.box(-0.075, 0.38, 0.17, 0.075, 0.42, 0.186, 0.002);
  torso.set('cloth', BLOOD);
  for (const [x, l] of [[-0.06, 0.09], [0.03, 0.14]]) strip(torso, [x, 0.38, 0.19], [x + 0.01, 0.38 - l, 0.192], 0.014, 0.25);
  upper.set('polymer', plate);
  upper.loft([[-0.05, 0.062], [-0.032, 0.096], [0.03, 0.101], [0.12, 0.088], [0.128, 0.074]].map(([z, r]) => ring(0, 0.005, z, r, r, 2.9, 16)));
  lower.set('polymer', plate);
  lower.loft([[0.01, 0.05], [0.02, 0.064], [0.17, 0.055], [0.18, 0.044]].map(([z, r]) => ring(0, 0.006, z, r, r, 2.8, 14)));
  thigh.set('polymer', plate);
  thigh.loft([[-0.06, 0.05], [-0.08, 0.066], [-0.28, 0.058], [-0.3, 0.04]].map(([y, a]) => flatRing(0, y, 0.066, a, 0.028, 2.8, 14)));
  shin.set('polymer', plate);
  shin.loft([[-0.02, 0.046, 0.026], [-0.04, 0.06, 0.038], [-0.21, 0.052, 0.036], [-0.23, 0.036, 0.024]].map(([y, a, b]) => flatRing(0, y, 0.046, a, b, 2.8, 14)));
}
function bareKit({ torso, lower }, o) {
  torso.set('leather', [0.18, 0.18, 0.2]);
  strap(torso, 0.1, 0.152, 0.116, 0.035);
  strip(torso, [0.12, 0.56, 0.1], [0.14, 0.3, 0.14], 0.022, 0.2);
  strip(torso, [-0.14, 0.13, 0.09], [-0.17, -0.06, 0.12], 0.02, 0.2);
  stains(torso, [[0.04, 0.34, 0.05, 0.16], [-0.09, 0.27, 0.04, 0.12]], (x) => 0.13 - x * x * 1.5);
  lower.set('skin', BLOOD);
  cuffZ(lower, 0.15, 0.041, 0.05);
}
function screamerKit({ torso, head, thigh, shin, upper, lower, open }, o) {
  for (const [g, a] of [[thigh, 1], [shin, 1], [upper, 2], [lower, 2]]) fatten(g, 0.74, a);
  fatten(torso, 0.88, 1);
  thigh.set(...o.coat);
  thigh.loft([[0.08, 0.1, 0.125], [-0.1, 0.108, 0.13], [-0.36, 0.122, 0.148], [-0.364, 0.112, 0.138]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.4, 16)), { cap: false });
  rags(thigh, o.coat, { y: -0.35, a: 0.118, b: 0.144, n: 8, l: 0.08, w: 0.03, flare: 1.02 });
  head.set('skin', [0.06, 0.01, 0.015]);
  head.loft([[-0.2, 0.014, 0.05], [-0.185, 0.034, 0.066], [-0.11, 0.05, 0.088], [-0.05, 0.044, 0.097], [-0.032, 0.022, 0.098]].map(([y, a, z]) => ring(0, 0, 0, a, 0.016, 2.2, 14).map(([u, v]) => [u, y, z + v - u * u * 4])));
  head.set('skin', mul(o.skin, 0.9));
  head.loft([[-0.235, 0.022, 0.03], [-0.225, 0.045, 0.05], [-0.2, 0.05, 0.056], [-0.19, 0.036, 0.046]].map(([y, a, b]) => flatRing(0, y, 0.03, a, b, 2.2, 14)));
  for (const s of Q) for (const k of [0, 1]) strip(head, [s * (0.05 + k * 0.016), -0.03 - k * 0.01, 0.084 - k * 0.022], [s * (0.046 + k * 0.01), -0.2, 0.05 - k * 0.02], 0.012, 0.7);
  head.set('plaster', [1.35, 1.3, 1.05]);
  for (let i = 0; i < 9; i++) {
    const x = -0.036 + i * 0.009;
    spike(head, [x, -0.034, 0.108 - x * x * 5], [x, -0.07 - 0.012 * (i % 2), 0.108 - x * x * 5], 0.0045, 5);
    spike(head, [x * 0.85, -0.19, 0.078 - x * x * 5], [x * 0.85, -0.158 + 0.008 * (i % 2), 0.084 - x * x * 5], 0.004, 5);
  }
  head.set('skin', [0.35, 0.03, 0.03]);
  for (const s of Q) strip(head, [s * 0.034, 0.008, 0.106], [s * 0.042, -0.075, 0.1], 0.006, 0.6);
  head.set('cloth', o.hair);
  const R = random(17);
  for (let i = 0; i < 30; i++) {
    const t = Math.PI * (0.02 + (i / 29) * 0.96) + Math.PI;
    const [x, z] = [Math.cos(t) * 0.092, Math.sin(t) * 0.1 + 0.012];
    strip(head, [x * 0.7, 0.13 - Math.abs(x) * 0.3, z * 0.7], [x * (1.2 + R() * 0.35), -0.16 - R() * 0.2, z * (1.15 + R() * 0.3)], 0.026 + R() * 0.008, 0.45);
  }
  for (const s of Q) strip(head, [s * 0.03, 0.135, 0.06], [s * 0.084, -0.13, 0.085], 0.02, 0.5);
  scaleAll(open, [0.86, 0.86, 1.25]);
  claws(open, 0.05, 0.02);
}
export function tankTorso(o) {
  const g = new Geo(8000);
  g.M = BASIS;
  g.set('skin', o.skin);
  g.loft([[-0.14, 0.1, 0.09, 0], [-0.08, 0.17, 0.14, 0], [0.04, 0.19, 0.156, 0.012], [0.18, 0.205, 0.168, 0.016], [0.34, 0.262, 0.196, 0.006], [0.47, 0.3, 0.2, -0.016], [0.56, 0.262, 0.172, -0.036], [0.62, 0.15, 0.13, -0.03], [0.66, 0.1, 0.1, -0.01]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.4, 24)));
  for (const s of Q) {
    blob(g, s * 0.13, 0.585, -0.03, 0.12, 0.085, 0.1, 14);
    blob(g, s * 0.115, 0.42, 0.13, 0.12, 0.085, 0.075, 14);
  }
  g.set('skin', mul(o.skin, 0.66));
  for (const s of Q) for (let i = 0; i < 3; i++) g.loft([0.02, 0.06, 0.1].map((x) => ring(0, 0, 0, 0.006, 0.006, 2, 6).map(([a, b]) => [s * x, 0.1 + i * 0.075 + a, 0.183 - x * x * 1.4 - Math.abs(i - 1) * 0.006 + b])));
  g.set(...o.coat);
  const arc = (y, a, b, z, gap, k) => Array.from({ length: 18 }, (_, j) => {
    const t = Math.PI / 2 + gap + (j / 17) * (Math.PI * 2 - gap * 2);
    return [Math.cos(t) * a * k, y, z + Math.sin(t) * b * k];
  });
  g.loft([[0.02, 0.19, 0.155, 0.012, 0.2], [0.18, 0.206, 0.168, 0.016, 0.75], [0.34, 0.264, 0.197, 0.006, 1.05], [0.47, 0.302, 0.202, -0.016, 1.2], [0.56, 0.266, 0.176, -0.036, 1.3]].map(([y, a, b, z, gap]) => [...arc(y, a, b, z, gap, 1.03), ...arc(y, a, b, z, gap, 0.98).reverse()]));
  rags(g, o.coat, { y: 0.04, a: 0.192, b: 0.158, n: 8, l: 0.12, w: 0.04, flare: 1.05 });
  g.set('leather', [0.26, 0.2, 0.15]);
  strap(g, -0.03, 0.182, 0.15, 0.05);
  g.set('skin', BLOOD);
  g.loft([-1, -0.5, 0, 0.5, 1].map((t) => ring(0, 0, 0, 0.016 * (1.1 - t * t), 0.01, 2, 7).map(([u, v]) => [0.07 + t * 0.07 + u, 0.3 + t * 0.15, 0.198 + 0.012 * (1 - t * t) + v])));
  return g;
}
export function tankKit({ torso, head, thigh, shin, upper, lower, open }, o) {
  for (const [g, a, k] of [[thigh, 1, 1.32], [shin, 1, 1.28], [upper, 2, 1.7], [lower, 2, 1.85]]) fatten(g, k, a);
  for (const g of [upper]) {
    g.set('skin', mul(o.skin, 1.04));
    blob(g, 0, 0.01, 0.0, 0.118, 0.112, 0.11, 14);
    blob(g, 0, 0.055, 0.16, 0.075, 0.06, 0.1, 12);
  }
  lower.set('skin', mul(o.skin, 1.04));
  blob(lower, 0, 0.0, 0.07, 0.1, 0.095, 0.09, 12);
  lower.set('gunmetal', [0.6, 0.58, 0.55]);
  cuffZ(lower, 0.17, 0.075, 0.035);
  for (let i = 0; i < 4; i++) lower.box(-0.012 + (i % 2) * 0.006, -0.1 - i * 0.032, 0.178, 0.012 - (i % 2) * 0.006, -0.072 - i * 0.032, 0.192, 0.004);
  scaleAll(open, [1.75, 1.9, 1.35]);
  head.set('skin', mul(o.skin, 0.92));
  head.loft([-0.07, -0.05, 0.05, 0.07].map((x, i) => ring(0, 0, 0, i % 3 ? 0.016 : 0.008, 0.02, 2.2, 8).map(([a, b]) => [x, 0.042 + a, 0.098 - x * x * 5 + b])));
  blob(head, 0, -0.11, 0.045, 0.075, 0.035, 0.06, 14);
  head.set('gunmetal', [0.7, 0.7, 0.7]);
  for (let i = 0; i < 5; i++) head.box(-0.05 + i * 0.022, 0.085, 0.09, -0.046 + i * 0.022, 0.105, 0.1005, 0.001);
  torso.set('skin', mul(o.skin, 0.8));
}
function jumperKit({ torso, head, thigh, shin, upper, lower, open }, o) {
  for (const [g, a, k] of [[thigh, 1, 0.96], [shin, 1, 0.8], [upper, 2, 0.84], [lower, 2, 0.84]]) fatten(g, k, a);
  fatten(torso, 0.94, 1);
  rags(torso, o.rag, { y: 0.0, a: 0.13, b: 0.1, n: 10, l: 0.15, w: 0.036, flare: 1.08 });
  torso.set(...o.rag);
  strap(torso, -0.02, 0.134, 0.104, 0.045);
  strip(torso, [0.15, 0.56, 0.02], [-0.1, 0.06, 0.1], 0.03, 0.15);
  spines(torso, Array.from({ length: 7 }, (_, i) => [0, 0.1 + i * 0.07, -0.108, 0, 0.03, -0.045 - 0.025 * Math.sin(i * 0.5), 0.011]), [0.85, 0.92, 0.8]);
  spines(lower, [[0, 0.03, 0.01, 0, 0.06, -0.07, 0.01]], [0.85, 0.92, 0.8]);
  thigh.set(...o.rag);
  cuffY(thigh, -0.02, 0.084, 0.094, 0.14);
  rags(thigh, o.rag, { y: -0.15, a: 0.078, b: 0.088, n: 7, l: 0.08, w: 0.026 });
  head.set('skin', mul(BLOOD, 1.1));
  for (const s of Q) for (const y of [-0.055, -0.07, -0.085]) strip(head, [s * 0.03, y, 0.1], [s * 0.078, y + 0.03, 0.055], 0.006, 0.8);
  head.set('glow', [1.4, 1.2, 0.3]);
  for (const s of Q) blob(head, s * 0.034, 0.0155, 0.104, 0.0085, 0.006, 0.005, 7);
  claws(open, 0.13, 0.05);
}
function grabberKit({ torso, head, thigh, shin, upper, lower, open }, o) {
  for (const [g, a] of [[thigh, 1], [shin, 1]]) fatten(g, 0.92, a);
  fatten(upper, 0.84, 2);
  fatten(lower, 0.86, 2);
  const belt = [0.34, 0.24, 0.17];
  torso.set('leather', belt);
  for (const [y, a, b] of [[0.06, 0.152, 0.116], [0.2, 0.15, 0.112], [0.35, 0.168, 0.124]]) strap(torso, y, a, b, 0.03);
  torso.box(-0.014, 0.03, 0.1, 0.014, 0.5, 0.133, 0.004);
  torso.set('gunmetal', [1.3, 1.05, 0.55]);
  for (const y of [0.075, 0.215, 0.365]) for (const x of [-0.06, 0.06]) torso.box(x - 0.014, y - 0.02, 0.112, x + 0.014, y + 0.02, 0.134, 0.004);
  torso.set(...o.coat);
  torso.loft([[0.54, 0.1, 0.095], [0.56, 0.106, 0.102], [0.64, 0.078, 0.078], [0.645, 0.07, 0.07]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.3, 18)), { cap: false });
  upper.set(...o.coat);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    upper.loft([0, 0.4, 1].map((t) => ring(0, 0, 0, 0.026 * (1 - 0.8 * t), 0.006, 2.2, 6).map(([u, v]) => [Math.cos(a) * (0.05 + t * 0.022) + u * -Math.sin(a) + v * Math.cos(a), Math.sin(a) * (0.05 + t * 0.022) + u * Math.cos(a) + v * Math.sin(a), 0.22 + t * 0.14])));
  }
  lower.set('leather', belt);
  cuffZ(lower, 0.155, 0.04, 0.03);
  strip(lower, [0.02, -0.04, 0.17], [0.05, -0.24, 0.18], 0.016, 0.25);
  scaleAll(open, [1.45, 1.3, 1.75]);
  open.set('skin', mul(BLOOD, 0.8));
  for (let k = 0; k < 4; k++) spike(open, [(k - 1.5) * 0.041, -0.018, 0.255], [(k - 1.5) * 0.045, -0.045, 0.3], 0.008, 6);
  head.set('leather', belt);
  head.loft([[-0.1, 0.055, 0.075, 0.022], [-0.09, 0.07, 0.09, 0.02], [-0.045, 0.082, 0.1, 0.014], [-0.036, 0.08, 0.096, 0.012]].map(([y, a, b, z]) => flatRing(0, y, z, a * 1.04, b * 1.0, 2.25, 18)), { cap: false });
  head.set('gunmetal', [0.7, 0.68, 0.62]);
  for (const x of [-0.03, -0.01, 0.01, 0.03]) head.box(x - 0.003, -0.115, 0.094, x + 0.003, -0.03, 0.118, 0.001);
}
function shadeKit({ torso, head, thigh, shin, upper, lower, open }, o) {
  for (const [g, a] of [[thigh, 1], [shin, 1], [upper, 2], [lower, 2]]) fatten(g, 0.84, a);
  head.set('skin', mul(o.skin, 0.96));
  for (const s of Q) blob(head, s * 0.034, 0.014, 0.096, 0.024, 0.02, 0.014, 10);
  head.set('skin', mul(o.skin, 0.62));
  for (const s of Q) strip(head, [s * 0.05, 0.014, 0.096], [s * 0.016, 0.01, 0.113], 0.004, 0.8);
  for (let i = 0; i < 5; i++) strip(torso, [-0.09 + i * 0.045, 0.5, 0.108], [-0.07 + i * 0.035, 0.1, 0.1], 0.005, 0.7);
  torso.set('glow', [0.35, 0.55, 0.75]);
  for (const s of Q) for (let i = 0; i < 4; i++) strip(torso, [s * 0.012, 0.46 - i * 0.06, 0.121], [s * 0.09, 0.42 - i * 0.07, 0.108], 0.0035, 0.8);
  claws(open, 0.09, 0.02);
}
const IRON = [0.75, 0.76, 0.78];
export function hookGeo() {
  const chain = new Geo(1600).set('gunmetal', IRON);
  for (let i = 0; i < 7; i++) {
    const z = i * 0.0715;
    const P = (a) => (i % 2 ? [Math.cos(a) * 0.016, 0, z + 0.036 + Math.sin(a) * 0.046] : [0, Math.cos(a) * 0.016, z + 0.036 + Math.sin(a) * 0.046]);
    chain.loft(Array.from({ length: 11 }, (_, k) => {
      const a = (k / 10) * Math.PI * 2;
      const [x, y, zz] = P(a);
      const d = i % 2 ? [Math.cos(a), 0] : [0, Math.cos(a)];
      const n = i % 2 ? [0, 1] : [1, 0];
      return ring(0, 0, 0, 0.0055, 0.0055, 2, 5).map(([u, v]) => [x + d[0] * u + n[0] * v, y + d[1] * u + n[1] * v, zz + Math.sin(a) * u]);
    }));
  }
  const hook = new Geo(1200).set('gunmetal', mul(IRON, 1.25));
  const path = [[0, 0.0], [0, 0.07], [-0.004, 0.13], [0.004, 0.18], [0.03, 0.216], [0.068, 0.222], [0.1, 0.2], [0.112, 0.16], [0.108, 0.12]];
  hook.loft(path.map(([x, z], i) => {
    const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const r = 0.011 * (i > 5 ? 1 - (i - 5) * 0.3 : 1);
    return ring(0, 0, 0, r, r, 2, 7).map(([u, v]) => [v, -x + u * t[1], z + u * t[0]]);
  }));
  hook.loft([[-0.02, 0.008], [-0.012, 0.022], [0.008, 0.022], [0.016, 0.01]].map(([z, r]) => ring(0, 0, z, r, r, 2, 9)));
  hook.set('skin', BLOOD);
  hook.loft([[0.15, 0.0125], [0.165, 0.0135], [0.18, 0.012]].map(([z, r]) => ring(0, 0.002, z, r, r, 2, 7)));
  return { chain, hook };
}
function hookTool() {
  const g = new Geo(3200);
  const { chain, hook } = hookGeo();
  const put = (src, M) => {
    for (let i = 0; i < src.n; i += 3) {
      const v = [0, 1, 2].map((k) => {
        const j = (i + k) * 8;
        const p = [src.f[j], src.f[j + 1], src.f[j + 2]];
        return [0, 1, 2].map((c) => M.o[c] + M.r[c] * p[0] + M.u[c] * p[1] + M.f[c] * p[2]);
      });
      g.tri(...v, [0, 1, 2].map((k) => [src.f[(i + k) * 8 + 4], src.f[(i + k) * 8 + 5]]));
    }
  };
  g.set('gunmetal', IRON);
  put(chain, { o: [0, -0.03, 0.06], r: [1, 0, 0], u: [0, 0, 1], f: [0, -0.7, 0] });
  g.set('gunmetal', mul(IRON, 1.25));
  put(hook, { o: [0, -0.38, 0.06], r: [1, 0, 0], u: [0, 0, 1], f: [0, -1, 0] });
  return g;
}
function snaggerKit({ torso, head, lower, thigh, shin }, o) {
  torso.set('leather', o.apron);
  torso.loft([[-0.16, 0.14], [0.05, 0.155], [0.28, 0.14], [0.47, 0.095]].map(([y, a]) => [[-a, y, 0.09], [-a * 0.6, y, 0.142], [a * 0.6, y, 0.142], [a, y, 0.09], [a * 0.6, y, 0.126], [-a * 0.6, y, 0.126]]));
  strap(torso, 0.08, 0.155, 0.118, 0.022);
  for (const s of Q) torso.box(s * 0.075 - 0.01, 0.45, 0.095, s * 0.075 + 0.01, 0.58, 0.128, 0.003);
  stains(torso, [[0.03, 0.33, 0.06, 0.2], [-0.07, 0.2, 0.05, 0.18], [0.1, 0.12, 0.035, 0.12]], (x) => 0.1435 - Math.max(0, Math.abs(x) - 0.08) * 0.5);
  torso.set('gunmetal', IRON);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const [x, z] = [Math.cos(a) * 0.19, Math.sin(a) * 0.152];
    const y = 0.3 + Math.cos(a) * 0.24;
    torso.box(x - 0.014, y - (i % 2 ? 0.02 : 0.009), z - 0.011, x + 0.014, y + (i % 2 ? 0.02 : 0.009), z + 0.011, 0.005);
  }
  thigh.set('leather', mul(o.apron, 0.9));
  thigh.loft([[0.02, 0.085], [-0.14, 0.095], [-0.34, 0.1]].map(([y, a]) => [[-a, y, 0.07], [-a * 0.5, y, 0.108], [a * 0.5, y, 0.108], [a, y, 0.07], [a * 0.5, y, 0.096], [-a * 0.5, y, 0.096]]));
  shin.set('polymer', [0.34, 0.33, 0.26]);
  shin.loft([[-0.14, 0.064, 0.072], [-0.15, 0.069, 0.078], [-0.33, 0.06, 0.07]].map(([y, a, b]) => flatRing(0, y, -0.004, a, b, 2.3, 14)), { cap: false });
  lower.set('gunmetal', IRON);
  for (let i = 0; i < 30; i++) {
    const a = i * 0.72;
    const [x, y, z] = [Math.cos(a) * 0.054, Math.sin(a) * 0.054, 0.03 + i * 0.0052];
    lower.box(x - 0.01, y - 0.01, z - 0.006, x + 0.01, y + 0.01, z + 0.006, 0.003);
  }
  head.set('cloth', [0.62, 0.56, 0.46]);
  head.loft([[-0.02, 0.09, 0.105], [0.03, 0.0935, 0.11], [0.09, 0.088, 0.105], [0.135, 0.058, 0.07], [0.152, 0.014, 0.018]].map(([y, a, b]) => flatRing(0, y, -0.004, a * 1.04, b * 1.03, 2.2, 20)));
  for (const [x, y] of [[-0.034, 0.018], [0.036, 0.016]]) {
    head.set('skin', [0.05, 0.03, 0.03]);
    blob(head, x, y, 0.108, 0.017, 0.013, 0.008, 9);
    head.set('glow', [1.5, 0.5, 0.15]);
    blob(head, x, y, 0.1145, 0.006, 0.005, 0.004, 7);
  }
  head.set('leather', [0.2, 0.15, 0.1]);
  strap(head, 0.068, 0.0975, 0.1135, 0.014, -0.004);
}
function fireHelmet(g, o) {
  g.set('polymer', o.hat);
  g.loft(Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * (Math.PI / 2);
    return flatRing(0, 0.05 + Math.sin(a) * 0.135, -0.012, Math.max(0.004, 0.11 * Math.cos(a) ** 0.7), Math.max(0.004, 0.136 * Math.cos(a) ** 0.7), 2.2, 24);
  }), { cap: false });
  g.loft([[0.052, 0.109, 0.134, 0], [0.046, 0.142, 0.178, -0.02], [0.05, 0.148, 0.188, -0.026], [0.06, 0.112, 0.138, 0]].map(([y, a, b, z]) => flatRing(0, y, -0.01 + z, a, b, 2.1, 24)), { cap: false });
  g.set('polymer', mul(o.hat, 0.72));
  for (const x of [-0.04, 0, 0.04]) g.loft(Array.from({ length: 9 }, (_, i) => {
    const a = 0.25 + (i / 8) * (Math.PI - 0.5);
    return ring(0, 0, 0, 0.007, 0.008, 2.4, 6).map(([u, v]) => [x + u, 0.05 + Math.sin(a) * (0.136 + v - Math.abs(x) * 0.35), -0.012 - Math.cos(a) * (0.134 + v)]);
  }));
  g.set('rust', [1.3, 0.3, 0.22]);
  g.loft([[0.07, 0.01], [0.085, 0.034], [0.135, 0.04], [0.15, 0.03]].map(([y, a]) => ring(0, 0, 0, a, 0.006, 3, 10).map(([u, v]) => [u, y, 0.137 - (y - 0.07) * 0.25 + v - u * u * 3])));
  g.set('gunmetal', [1.6, 1.3, 0.6]);
  g.box(-0.014, 0.1, 0.128, 0.014, 0.13, 0.142, 0.003);
  g.set('cloth', mul(o.coat[1], 0.8));
  g.loft([[0.05, 0.1, 0.1], [-0.04, 0.112, 0.112], [-0.12, 0.13, 0.12]].map(([y, a, b]) => Array.from({ length: 14 }, (_, i) => {
    const t = Math.PI * (0.95 + (i / 13) * 1.1);
    return [Math.cos(t) * a, y, Math.sin(t) * b - 0.005];
  })), { cap: false, closed: false });
}
const SHINE = [1.25, 1.35, 0.5];
function firemanTorso(o) {
  const g = new Geo(5000);
  g.M = BASIS;
  g.set(...o.coat);
  g.loft([[-0.05, 0.16, 0.122], [0.1, 0.166, 0.122], [0.3, 0.168, 0.12], [0.44, 0.19, 0.13], [0.52, 0.196, 0.12], [0.565, 0.16, 0.1], [0.6, 0.1, 0.085]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.5, 22)));
  g.set(...cloth(mul(o.coat[1], 0.75)));
  g.loft([[0.54, 0.102, 0.098], [0.56, 0.116, 0.112], [0.66, 0.1, 0.1], [0.665, 0.088, 0.088]].map(([y, a, b]) => flatRing(0, y, -0.004, a, b, 2.2, 18)), { cap: false });
  g.set('skin', o.skin);
  g.loft([[0.54, 0.075], [0.6, 0.065], [0.7, 0.052]].map(([y, r]) => flatRing(0, y, 0, r, r * 0.95, 2.1, 14)));
  return g;
}
function firemanKit({ torso, head, upper, lower, thigh, shin }, o) {
  torso.set(...o.coat);
  torso.loft([[-0.2, 0.19, 0.158], [-0.19, 0.196, 0.164], [-0.02, 0.18, 0.136], [0.0, 0.17, 0.126]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.5, 20)), { cap: false });
  torso.set('cloth', SHINE);
  strap(torso, 0.13, 0.168, 0.124, 0.035);
  strap(torso, -0.15, 0.191, 0.158, 0.035);
  strap(torso, 0.36, 0.192, 0.133, 0.035);
  torso.set('gunmetal', [0.9, 0.9, 0.92]);
  for (const y of [0.08, 0.24, 0.3, 0.45]) torso.box(-0.018, y, 0.11, 0.018, y + 0.016, 0.138, 0.002);
  torso.set('leather', [0.14, 0.14, 0.15]);
  for (const s of Q) torso.loft([[-0.14, 0.48], [-0.08, 0.59], [0, 0.61], [0.07, 0.585], [0.13, 0.45], [0.135, 0.2]].map(([z, y]) => ring(s * 0.105, y, z, 0.02, 0.009, 3, 8)));
  torso.set('polymer', [0.95, 0.24, 0.17]);
  torso.loft([[0.03, 0.03], [0.045, 0.062], [0.08, 0.072], [0.42, 0.072], [0.46, 0.056], [0.48, 0.022], [0.53, 0.02]].map(([y, r]) => flatRing(0, y, -0.205, r, r, 2, 16)));
  torso.set('gunmetal', [0.7, 0.7, 0.72]);
  torso.box(-0.035, 0.5, -0.225, 0.035, 0.53, -0.185, 0.006);
  strap(torso, 0.16, 0.076, 0.076, 0.02, -0.205, 14);
  strap(torso, 0.34, 0.076, 0.076, 0.02, -0.205, 14);
  torso.set('polymer', [0.1, 0.1, 0.1]);
  torso.loft([[0.02, 0.52, -0.2], [0.12, 0.6, -0.14], [0.17, 0.58, 0.0], [0.15, 0.48, 0.12], [0.12, 0.34, 0.16], [0.13, 0.2, 0.165]].map(([x, y, z]) => ring(x, y, z, 0.012, 0.012, 2, 8)));
  upper.set('cloth', SHINE);
  cuffZ(upper, 0.16, 0.067, 0.03);
  lower.set('cloth', SHINE);
  cuffZ(lower, 0.12, 0.049, 0.028);
  lower.set('leather', [0.2, 0.19, 0.17]);
  cuffZ(lower, 0.17, 0.047, 0.05);
  shin.set('cloth', SHINE);
  cuffY(shin, -0.16, 0.063, 0.07, 0.035);
  head.set('polymer', [0.11, 0.11, 0.12]);
  head.loft([[-0.11, 0.036, 0.05, 0.058], [-0.1, 0.05, 0.066, 0.056], [-0.05, 0.052, 0.062, 0.068], [-0.04, 0.04, 0.05, 0.07]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.3, 16)));
  head.loft([[0.1, 0.03], [0.112, 0.034], [0.146, 0.033], [0.15, 0.026]].map(([z, r]) => ring(0, -0.078, z + 0.012, r, r, 2, 14)));
  for (const s of Q) strip(head, [s * 0.05, -0.06, 0.1], [s * 0.095, 0.045, 0.045], 0.012, 0.7);
  strip(head, [-0.07, 0.056, 0.1], [0.07, 0.056, 0.1], 0.012, 0.7);
}
const dead = { head: 'dead', hat: [0.2, 0.2, 0.16], torn: true, noBand: true };
const SK = { bloater: [0.72, 1.2, 1.16], spitter: [0.6, 1.3, 0.95], armored: [0.54, 1.22, 1.34], screamer: [0.98, 1.5, 1.95], tank: [0.56, 1.06, 1.02], jumper: [0.66, 1.42, 1.66], grabber: [0.62, 1.08, 1.34], shade: [0.74, 1.42, 1.95], snagger: [0.62, 1.1, 1.16], fireman: [0.6, 1.14, 1.16] };
export const SPECIAL_OUTFITS = {
  bloater: [{ ...dead, coat: cloth([0.42, 0.45, 0.28]), pants: cloth([0.27, 0.28, 0.21]), skin: SK.bloater, hair: [0.14, 0.12, 0.08], body: bloaterTorso, kit: bloaterKit }],
  spitter: [{ ...dead, coat: cloth([0.31, 0.36, 0.18]), pants: cloth([0.22, 0.24, 0.17]), skin: SK.spitter, hair: [0.12, 0.13, 0.08], kit: spitterKit }],
  armored: [
    { ...dead, torn: false, coat: cloth([0.17, 0.21, 0.29]), pants: cloth([0.13, 0.155, 0.21]), vest: [0.11, 0.13, 0.17], skin: SK.armored, hat: [0.2, 0.235, 0.3], hair: [0.1, 0.1, 0.1], makeHat: riotHelmet, kit: armoredKit },
    { ...dead, coat: cloth([0.37, 0.39, 0.32]), pants: cloth([0.13, 0.155, 0.21]), skin: SK.armored, hair: [0.1, 0.1, 0.1], kit: bareKit },
  ],
  screamer: [{ ...dead, coat: cloth([0.86, 0.84, 0.76]), pants: ['skin', SK.screamer], skin: SK.screamer, hair: [0.09, 0.085, 0.09], barefoot: true, kit: screamerKit }],
  tank: [{ ...dead, coat: cloth([0.33, 0.27, 0.23]), pants: cloth([0.25, 0.22, 0.2]), skin: SK.tank, hair: [0.1, 0.09, 0.08], body: tankTorso, kit: tankKit }],
  jumper: [{ ...dead, coat: ['skin', SK.jumper], pants: ['skin', mul(SK.jumper, 0.9)], skin: SK.jumper, hair: [0.2, 0.22, 0.22], bare: true, rag: cloth([0.24, 0.4, 0.38]), kit: jumperKit }],
  grabber: [{ ...dead, coat: cloth([0.45, 0.36, 0.5]), pants: cloth([0.25, 0.2, 0.28]), skin: SK.grabber, hair: [0.12, 0.1, 0.13], barefoot: true, kit: grabberKit }],
  shade: [{ ...dead, coat: ['skin', SK.shade], pants: ['skin', mul(SK.shade, 0.92)], skin: SK.shade, hair: [0.8, 0.84, 0.9], bare: true, kit: shadeKit }],
  snagger: [{ ...dead, coat: cloth([0.4, 0.3, 0.22]), pants: cloth([0.27, 0.22, 0.18]), skin: SK.snagger, hair: [0.1, 0.08, 0.06], apron: [0.52, 0.33, 0.2], tool: hookTool, kit: snaggerKit }],
  fireman: [{ ...dead, torn: false, coat: cloth([0.78, 0.58, 0.24]), pants: cloth([0.62, 0.46, 0.2]), skin: SK.fireman, hat: [1.1, 0.86, 0.2], hair: [0.1, 0.09, 0.08], makeHat: fireHelmet, body: firemanTorso, kit: firemanKit }],
};
export const SPECIAL_CLAW = {
  bloater: { calm: { 2: 15, 8: 12, 10: 12, 11: -12, 13: 5, 14: 5 }, hot: { 2: -2, 7: -4, 9: -6 }, sniff: 0 },
  spitter: { calm: { 2: -4, 7: 8, 9: 8 }, hot: { 7: -26, 9: -26, 8: -2, 10: -4, 11: 4 }, sniff: 4 },
  armored: { calm: { 2: 4, 8: 2, 10: 2 }, hot: { 2: 3, 7: -4, 9: -4, 8: -6, 10: -10 }, sniff: 0 },
  screamer: { calm: { 2: 8, 11: -4, 12: 5 }, hot: { 2: 4, 7: -28, 9: -20, 8: 4, 10: 2 }, sniff: 9 },
  tank: { calm: { 2: 2, 8: 10, 10: 10, 11: 4, 13: 4, 14: 4 }, hot: { 2: -6, 7: -36, 9: -34, 8: 2, 10: 2, 11: 6 }, sniff: 0, heavy: 1 },
  jumper: { calm: { 2: -17, 3: 27, 4: -28, 5: 27, 6: -28, 7: 26, 9: 26, 11: 12 }, hot: { 2: -7, 7: -24, 9: -24, 8: 2, 10: 0 }, sniff: 9 },
  grabber: { calm: { 2: -6, 7: 10, 9: 12 }, hot: { 2: 2, 7: 8, 9: 10, 8: -4, 10: -8 }, sniff: 5 },
  shade: { calm: { 2: 4, 7: 6, 9: 6 }, hot: { 2: -6, 7: -14, 9: -20, 8: -4, 10: -6 }, sniff: 7 },
  snagger: { calm: { 2: 2, 9: 6, 10: 8 }, hot: { 7: -30, 8: -2, 9: -12, 10: -4 }, sniff: 0 },
  fireman: { calm: { 2: 4, 8: 2, 10: 2 }, hot: { 2: 2, 7: -2, 9: -6, 8: -6, 10: -10 }, sniff: 0 },
};
export function actOf(w, e) {
  const { spitW, hook, grabW, leapS } = e;
  if (e.otSkill) return ['present', e.otSkill.t];
  if (e.slamW) return [e.type === 'mistmother' ? 'howl' : 'stomp', e.slamW.t];
  if (w.time - (e.castAt ?? -9) < 1.1) return ['cast', w.time - e.castAt];
  if (spitW) return ['spit', spitW.t];
  if (hook) return [{ windup: 'aim', fly: 'throw', pull: 'pull' }[hook.phase], hook.t];
  if (grabW) return ['reach', grabW.t];
  if (e.grab) return ['hug', 0];
  if (leapS) return [{ windup: 'coil', air: 'leap', land: 'land' }[leapS.phase], leapS.t];
  if (w.time - (e.screamAt ?? -9) < 1.15) return ['scream', w.time - e.screamAt];
  return null;
}
const ACT = {
  spit: (t) => (t < 0.42 ? { 2: 26, 11: 22, 7: -34, 9: -34, 8: 22, 10: 22 } : { 2: -6, 11: -6, 7: -44, 9: -44, 8: 20, 10: 20 }),
  spat: () => ({ 2: -24, 11: 8, 7: -56, 9: -56, 8: 24, 10: 24 }),
  aim: (t, T) => ({ 2: 10, 7: 30, 8: -8, 9: 112 + Math.sin(T * 17) * 8, 10: 12 + Math.cos(T * 17) * 10, 12: -6 }),
  throw: () => ({ 2: -20, 7: -30, 9: 16, 10: -6, 12: 6 }),
  pull: (t, T) => ({ 2: 13 + Math.sin(T * 7) * 7, 7: 22, 9: 6 - Math.sin(T * 7) * 14, 8: -12, 10: -6, 3: 12, 4: -6 }),
  reach: () => ({ 2: 9, 7: 26, 9: 26, 8: 30, 10: 30 }),
  hug: (t, T) => ({ 2: -12, 7: 12, 9: 8, 8: -20, 10: -20, 11: Math.sin(T * 9) * 11 }),
  scream: (t, T) => ({ 2: 20, 11: 26, 7: -36, 9: -38, 8: 52, 10: 52, 12: Math.sin(T * 47) * 2.5 }),
};
export const addActs = (more) => Object.assign(ACT, more);
export function actStep(e, A, dt) {
  const [k, t] = e.act ?? [];
  if (A.was === 'spit' && k !== 'spit') A.spat = 0.28;
  A.was = k;
  A.spat = Math.max(0, (A.spat ?? 0) - dt);
  A.actT = (A.actT ?? 0) + dt;
  const to = (ACT[k] ?? (A.spat > 0 ? ACT.spat : null))?.(t, A.actT, e) ?? {};
  A.over ??= new Array(15).fill(0);
  const f = 1 - Math.exp(-(k === 'throw' || A.spat > 0 ? 30 : 13) * dt);
  for (let i = 0; i < 15; i++) A.over[i] += ((to[i] ?? 0) - A.over[i]) * f;
}
