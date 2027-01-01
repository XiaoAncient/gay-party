
import { headDetail, limbDetail, torsoDetail } from './fdetail.js';
import { CITY_OUTFITS, ownHead } from './fcityfoe.js';
import { HORDE_OUTFITS } from './fhorde.js';
import { mercKit, scavHat, scavLimbs, scavTorso } from './fscav.js';
import { Geo, ring, flatRing } from './fshape.js';
import { fist } from './fguns.js';
import { PLAYER_COLORS, colorOf } from '../../src/data/players.js';
export const OUTFITS = [
  { poor: true, band: [1.05, 0.12, 0.09], seed: 11, coat: ['cloth', [0.5, 0.35, 0.25]], pants: ['cloth', [0.4, 0.38, 0.35]], shirt: [0.72, 0.66, 0.54], scarf: [0.44, 0.3, 0.22], bag: [0.9, 0.8, 0.62], wrap: [0.6, 0.54, 0.42], patch: [[0.38, 0.42, 0.46], [0.7, 0.58, 0.36], [0.34, 0.26, 0.2]], beard: 0.03, head: 'holey', hat: [0.4, 0.36, 0.33], hair: [0.3, 0.26, 0.23] },
  { poor: true, band: [1.05, 0.12, 0.09], seed: 23, coat: ['cloth', [0.4, 0.34, 0.27]], pants: ['cloth', [0.44, 0.33, 0.24]], shirt: [0.6, 0.56, 0.48], scarf: [0.5, 0.42, 0.28], bag: [0.74, 0.68, 0.56], wrap: [0.52, 0.46, 0.38], patch: [[0.62, 0.4, 0.26], [0.36, 0.4, 0.34], [0.6, 0.54, 0.42]], beard: 0.1, head: 'messy', hat: [0.4, 0.36, 0.33], hair: [0.42, 0.39, 0.36] },
  { poor: true, band: [1.05, 0.12, 0.09], seed: 37, coat: ['cloth', [0.36, 0.25, 0.19]], pants: ['cloth', [0.36, 0.36, 0.38]], shirt: [0.56, 0.5, 0.42], scarf: [0.36, 0.34, 0.3], bag: [0.84, 0.72, 0.54], wrap: [0.56, 0.5, 0.4], patch: [[0.58, 0.48, 0.32], [0.44, 0.3, 0.24], [0.4, 0.42, 0.44]], beard: 0.045, plate: true, head: 'hoodie', hat: [0.4, 0.36, 0.33], hair: [0.2, 0.16, 0.13] },
  { poor: true, band: [1.05, 0.12, 0.09], seed: 53, coat: ['cloth', [0.53, 0.36, 0.22]], pants: ['cloth', [0.37, 0.31, 0.26]], shirt: [0.64, 0.6, 0.52], scarf: [0.4, 0.4, 0.36], bag: [0.78, 0.7, 0.56], wrap: [0.48, 0.42, 0.34], patch: [[0.42, 0.34, 0.28], [0.52, 0.5, 0.42], [0.72, 0.56, 0.34]], beard: 0.06, head: 'flaps', hat: [0.34, 0.25, 0.18], fur: [0.95, 0.82, 0.62], hair: [0.36, 0.25, 0.17] },
  { poor: true, band: [1.05, 0.12, 0.09], seed: 71, coat: ['cloth', [0.44, 0.3, 0.22]], pants: ['cloth', [0.42, 0.4, 0.33]], shirt: [0.68, 0.62, 0.5], scarf: [0.62, 0.53, 0.38], bag: [0.7, 0.64, 0.5], wrap: [0.6, 0.52, 0.4], patch: [[0.36, 0.38, 0.42], [0.6, 0.44, 0.28], [0.56, 0.52, 0.44]], beard: 0, plate: true, head: 'wrap', hat: [0.54, 0.44, 0.32], hair: [0.2, 0.15, 0.12] },
  { coat: ['cloth', [0.3, 0.34, 0.27]], pants: ['cloth', [0.21, 0.24, 0.19]], vest: [0.13, 0.14, 0.12], head: 'helmet', hat: [0.17, 0.18, 0.15], hair: [0.1, 0.1, 0.1], elite: true },
  { coat: ['cloth', [0.27, 0.3, 0.25]], pants: ['cloth', [0.19, 0.2, 0.17]], vest: [0.16, 0.16, 0.14], head: 'beanie', hat: [0.1, 0.1, 0.1], hair: [0.1, 0.1, 0.1], elite: true },
  { coat: ['cloth', [0.52, 0.1, 0.11]], pants: ['cloth', [0.4, 0.075, 0.085]], vest: [0.2, 0.1, 0.075], head: 'mask', hat: [0.38, 0.07, 0.08], hair: [0.1, 0.1, 0.1], robe: true, noBand: true },
  { coat: ['cloth', [0.42, 0.5, 0.27]], pants: ['cloth', [0.32, 0.38, 0.2]], vest: [0.22, 0.26, 0.15], head: 'hood', hat: [0.44, 0.52, 0.28], hair: [0.1, 0.1, 0.1], ghillie: true, noBand: true },
  { coat: ['cloth', [0.36, 0.39, 0.32]], pants: ['cloth', [0.25, 0.26, 0.23]], skin: [0.54, 1.3, 1.4], head: 'dead', hat: [0.2, 0.2, 0.16], hair: [0.12, 0.12, 0.09], torn: true, noBand: true },
  { coat: ['cloth', [0.42, 0.36, 0.28]], pants: ['cloth', [0.22, 0.25, 0.28]], skin: [0.6, 1.24, 1.3], head: 'dead', hat: [0.2, 0.2, 0.16], hair: [0.2, 0.18, 0.14], torn: true, noBand: true },
  { coat: ['skin', [0.56, 1.24, 1.9]], pants: ['skin', [0.48, 1.06, 1.62]], skin: [0.56, 1.24, 1.9], head: 'dead', hat: [0.2, 0.2, 0.16], hair: [0.7, 0.75, 0.72], bare: true, noBand: true },
  { coat: ['cloth', [0.54, 0.42, 0.24]], pants: ['cloth', [0.3, 0.26, 0.2]], vest: [0.36, 0.28, 0.18], apron: [0.36, 0.28, 0.19], skin: [0.82, 1.08, 1.3], head: 'hair', hat: [0.42, 0.33, 0.2], hair: [0.95, 0.9, 0.82], noBand: true },
];
const rgb = (hex, k) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) * k);
const PALS = OUTFITS.length;
for (const c of PLAYER_COLORS) OUTFITS.push({ coat: ['cloth', rgb(c.body, 1.25)], pants: ['cloth', rgb(c.bodyDark, 0.95)], vest: [0.3, 0.29, 0.22], head: 'helmet', hat: rgb(c.body, 1.05), hair: [0.12, 0.1, 0.08], band: rgb(c.css, 1.3) });
const FOREMAN = OUTFITS.length;
OUTFITS.push({ coat: ['cloth', [0.86, 0.6, 0.2]], pants: ['cloth', [0.6, 0.42, 0.16]], vest: [0.2, 0.17, 0.13], head: 'hard', hat: [1.25, 0.98, 0.26], hair: [0.16, 0.12, 0.09], beard: true, noBand: true, boss: true });
const WHO = { scav: [0, 1, 2, 3, 4], merc: [5, 6], boss: [7], sniper: [8], zombie: [9, 10], mistman: [11], merchant: [12], foreman: [FOREMAN] };
for (const [k, list] of Object.entries({ ...CITY_OUTFITS, ...HORDE_OUTFITS })) WHO[k] = list.map((o) => OUTFITS.push(o) - 1);
export const outfitOf = (e) => {
  if (e.kind === 'player') return PALS + colorOf(e.color);
  const list = WHO[e.type] ?? WHO.scav;
  if (e.type === 'armored') return list[e.vestOff || e.vest === 0 ? 1 : 0];
  if (OUTFITS[list[0]].ot) return list[e.dead ? 1 : 0];
  return list[e.id % list.length];
};
export const hasHat = (e) => Boolean(OUTFITS[outfitOf(e)].makeHat) || !['dead', 'mask', 'hood', 'hair', 'messy', 'hoodie', 'mad', 'own'].includes(OUTFITS[outfitOf(e)].head);
export const BAND = [1.5, 0.1, 0.07];
const wave = (t, a, b) => 1 + 0.03 * Math.sin(t * a) + 0.022 * Math.sin(t * b + 1);
function limb(g, y0, y1, prof, { p = 2.3, n = 14, folds = 0 } = {}) {
  const at = (t) => {
    let i = 1;
    while (i < prof.length - 1 && t > prof[i][0]) i++;
    const [a, b] = [prof[i - 1], prof[i]];
    const q = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
    const s = q * q * (3 - 2 * q);
    return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * s);
  };
  const m = Math.max(prof.length * 2, folds ? 16 : 8);
  g.loft(Array.from({ length: m + 1 }, (_, i) => {
    const t = i / m;
    const [a, b, z] = at(t);
    const f = folds ? wave(t, folds, folds * 1.7) : 1;
    return flatRing(0, y0 + (y1 - y0) * t, z, a * f, b * f, p, n);
  }));
}
function pouch(g, x0, y0, z0, x1, y1, z1, col) {
  g.set('cloth', col);
  g.box(x0, y0, z0, x1, y1, z1, 0.012);
  g.set('cloth', col.map((c) => c * 0.8));
  g.box(x0 - 0.003, y1 - 0.045, Math.min(z0, z1) + (z1 > 0 ? 0.004 : -0.006), x1 + 0.003, y1 + 0.004, Math.max(z0, z1) + (z1 > 0 ? 0.006 : -0.004), 0.008);
}
function bareTorso(o) {
  const g = new Geo(5000);
  g.M = { o: [0, 0, 0], r: [1.02, 0, 0], u: [0, 1.085, 0], f: [0, 0, 1] };
  g.set(...o.coat);
  const k = o.bare ? 0.84 : 1;
  limb(g, -0.05, 0.6, [[0, 0.142 * k, 0.108 * k, 0], [0.2, 0.135 * k, 0.095 * k, -0.01], [0.45, 0.15 * k, 0.112, 0], [0.8, 0.19 * k, 0.118, -0.012], [0.93, 0.165 * k, 0.095, -0.016], [1, 0.08, 0.07, -0.01]], { n: 20, p: 2.4, folds: o.bare ? 0 : 31 });
  g.set('skin', o.skin);
  g.loft([[0.54, 0.09], [0.58, 0.07], [0.7, 0.05]].map(([y, r]) => flatRing(0, y, 0.0, r, r * 0.95, 2.1, 14)));
  {
    const b = o.bare ? 1 : 1.13;
    g.set(...o.pants);
    limb(g, -0.14, -0.02, [[0, 0.03 * b, 0.035 * b, 0], [0.45, 0.095 * b, 0.08 * b, 0], [1, 0.123 * b, 0.094 * b, 0]], { n: 20 });
    g.set(...o.coat);
  }
  if (o.bare) {
    g.set('skin', o.skin.map((c) => c * 0.72));
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.loft([0.03, 0.06, 0.1, 0.13].map((x, j) => ring(0, 0, 0, 0.006, 0.004, 2, 6).map(([a, b]) => [s * x, 0.3 + i * 0.042 + a - j * 0.008, 0.118 - x * x * 3.4 + b])));
  } else {
    for (const [x, y, z, a, b] of [[-0.09, 0.42, 0.112, 0.05, 0.06], [0.1, 0.2, 0.09, 0.04, 0.05], [0.05, 0.4, -0.12, 0.06, 0.05]]) {
      const hole = (k, dz) => g.loft(Array.from({ length: 11 }, (_, i) => {
        const q = i / 5 - 1;
        const n = Math.sin(i * 2.7 + x * 60) * 0.16;
        return ring(0, 0, 0, a * k * (Math.sqrt(1 - q * q) * (0.85 + n) + 0.02), 0.012, 2.4, 10).map(([u, v]) => [x + u + a * k * n * 0.8, y + q * b * k, z + v + dz]);
      }));
      g.set('skin', o.skin);
      hole(1, 0);
      g.set('skin', [0.3, 0.05, 0.045]);
      hole(0.55, Math.sign(z) * 0.004);
    }
  }
  return g;
}
function rags(g, n, area, seed = 3, col = [0.42, 0.5, 0.24]) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const [p, out] = area(rnd(), rnd());
    const k = 0.6 + rnd() * 0.8;
    g.set('cloth', col.map((c) => c * k));
    const w = 0.008 + rnd() * 0.01;
    const l = 0.05 + rnd() * 0.07;
    const side = [-out[2], 0, out[0]];
    const at3 = (a, b, c) => [p[0] + side[0] * a + out[0] * c, p[1] - b, p[2] + side[2] * a + out[2] * c];
    g.quad(at3(-w, 0, 0), at3(w, 0, 0), at3(w * 0.6, l, 0.03), at3(-w * 0.6, l, 0.03));
  }
}
function torso(o, back) {
  if (o.body) return o.body(o);
  if (o.poor) return scavTorso(o, back);
  if (o.torn || o.bare) return bareTorso(o);
  const g = new Geo(6000);
  g.M = { o: [0, 0, 0], r: [1.02, 0, 0], u: [0, 1.085, 0], f: [0, 0, 1] };
  g.set(...o.coat);
  limb(g, -0.05, 0.6, [[0, 0.155, 0.118, 0], [0.12, 0.168, 0.122, 0], [0.32, 0.158, 0.112, 0], [0.62, 0.19, 0.126, 0], [0.86, 0.2, 0.115, -0.005], [0.95, 0.165, 0.095, -0.008], [1, 0.09, 0.075, -0.01]], { n: 20, p: 2.5, folds: 26 });
  g.set('cloth', o.hat.map((c) => c * 0.85));
  g.loft([[0.54, 0.088], [0.56, 0.102], [0.575, 0.098], [0.585, 0.082], [0.6, 0.086], [0.612, 0.08], [0.622, 0.068], [0.7, 0.058]].map(([y, r]) => flatRing(0, y, 0.004, r, r * 0.95, 2.1, 16)));
  g.set('leather', [0.2, 0.19, 0.17]);
  g.loft([[0.0, 0.171], [0.004, 0.176], [0.044, 0.176], [0.048, 0.171]].map(([y, r]) => flatRing(0, y, 0, r, r * 0.735, 2.5, 20)));
  if (o.apron) {
    g.set('cloth', o.apron);
    g.loft([[-0.12, 0.13], [0.05, 0.15], [0.3, 0.135], [0.45, 0.1]].map(([y, a]) => [[-a, y, 0.1], [-a * 0.6, y, 0.142], [a * 0.6, y, 0.142], [a, y, 0.1], [a * 0.6, y, 0.128], [-a * 0.6, y, 0.128]]));
    pouch(g, -0.075, 0.05, 0.138, 0.075, 0.17, 0.158, o.apron.map((c) => c * 0.9));
    g.set('leather', [0.24, 0.2, 0.15]);
    g.loft([[0.09, 0.169], [0.1, 0.174], [0.12, 0.174], [0.13, 0.169]].map(([y, r]) => flatRing(0, y, 0, r, r * 0.8, 2.5, 20)));
    for (const s of [-1, 1]) g.box(s * 0.085 - 0.01, 0.44, 0.1, s * 0.085 + 0.01, 0.585, 0.132, 0.003);
    return g;
  }
  const v = o.vest;
  g.set('cloth', v);
  g.loft([[0.16, 0.9], [0.175, 1.0], [0.3, 1.02], [0.44, 1.0], [0.47, 0.9]].map(([y, k]) => flatRing(0, y, 0, 0.196 * k + (y > 0.4 ? -0.004 : 0), 0.15 * k, 3.4, 22)));
  g.loft([[0.44, 0.158], [0.52, 0.142], [0.545, 0.12]].map(([y, a]) => flatRing(0, y, 0.0, a, y > 0.54 ? 0.115 : 0.14, 3.6, 20)));
  for (const s of [-1, 1]) {
    g.set('cloth', v.map((c) => c * 0.9));
    g.loft([[-0.12, 0.5], [-0.07, 0.585], [0, 0.6], [0.07, 0.58], [0.125, 0.5]].map(([z, y]) => ring(s * 0.112, y, z, 0.03, 0.011, 3, 10)));
  }
  for (const [i, x] of [-0.125, -0.04, 0.045].entries()) pouch(g, x, 0.175 + (i === 1 ? 0.004 : 0), 0.14, x + 0.078, 0.325, 0.192, v);
  pouch(g, 0.115, 0.31, 0.12, 0.165, 0.45, 0.165, v.map((c) => c * 0.75));
  g.set('polymer', [0.15, 0.15, 0.15]);
  g.tube([[0, 0.004], [0.001, 0.004]], 6);
  g.box(0.148, 0.44, 0.14, 0.154, 0.6, 0.146, 0.002);
  pouch(g, -0.14, 0.36, 0.135, 0.02, 0.45, 0.158, v.map((c) => c * 1.12));
  pouch(g, -0.235, 0.0, -0.04, -0.17, 0.13, 0.07, v.map((c) => c * 0.85));
  pouch(g, 0.17, 0.0, -0.05, 0.235, 0.12, 0.05, v.map((c) => c * 0.95));
  if (o.ghillie || o.cape) rags(g, o.cape ? 110 : 170, (a, b) => {
    const t = o.cape ? Math.PI * (0.95 + a * 1.1) : a * Math.PI * 2;
    return [[Math.cos(t) * 0.2, 0.05 + b * 0.56, Math.sin(t) * 0.155], [Math.cos(t), 0, Math.sin(t)]];
  }, 3, o.cape && o.hat);
  if (back) {
    const c = v.map((q) => q * 0.92 + 0.05);
    g.set('cloth', c);
    g.loft([[0.08, 0.82], [0.1, 0.97], [0.3, 1.04], [0.5, 1], [0.56, 0.85], [0.58, 0.6]].map(([y, k]) => flatRing(0, y, -0.232, 0.165 * k, 0.095 * k, 3.2, 20)));
    pouch(g, -0.11, 0.13, -0.315, 0.11, 0.34, -0.35, c);
    g.set('camo', [1, 1, 0.9]);
    g.loft([-0.2, -0.19, 0.19, 0.2].map((x, i) => ring(0, 0, 0, i % 3 ? 0.055 : 0.04, i % 3 ? 0.055 : 0.04, 2, 14).map(([a, b]) => [x, 0.6 + a, -0.24 + b])));
    g.set('leather', [0.16, 0.15, 0.13]);
    for (const x of [-0.11, 0.1]) g.box(x, 0.12, -0.334, x + 0.018, 0.57, -0.13, 0.003);
  } else {
    g.set('cloth', v.map((q) => q * 0.85));
    g.box(-0.12, 0.2, -0.185, 0.12, 0.44, -0.145, 0.018);
    pouch(g, -0.06, 0.2, -0.18, 0.06, 0.34, -0.215, v);
  }
  return g;
}
function hooded(o) {
  const g = new Geo(6000);
  const white = o.head === 'mask';
  const C = white ? ['plaster', [1.45, 1.38, 1.22]] : ['cloth', o.hat.map((c) => c * 0.55)];
  g.set(...C);
  g.loft([[-0.135, 0.03, 0.04, 0.03], [-0.115, 0.055, 0.075, 0.028], [-0.075, 0.075, 0.098, 0.018], [-0.02, 0.085, 0.11, 0.01], [0.04, 0.087, 0.11, 0.004], [0.09, 0.08, 0.1, -0.004], [0.13, 0.05, 0.065, -0.01]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.25, 18)));
  g.set('polymer', [0.03, 0.03, 0.035]);
  for (const s of [-1, 1]) g.loft([-0.02, -0.01, 0.01, 0.02].map((x, i) => ring(0, 0, 0, i % 3 ? (white ? 0.011 : 0.008) : 0.002, 0.004, 2, 8).map(([a, b]) => [s * 0.035 + x, 0.016 + a + s * x * 0.25, 0.114 - Math.abs(s * 0.035 + x) * 0.22 + b])));
  if (white) {
    g.box(-0.022, -0.078, 0.108, 0.022, -0.073, 0.1165, 0);
    g.set('cloth', [1.1, 0.1, 0.08]);
    g.box(-0.004, 0.055, 0.108, 0.004, 0.09, 0.1155, 0);
    for (const s of [-1, 1]) g.box(s * 0.045 - 0.003, -0.05, 0.095, s * 0.045 + 0.003, -0.01, 0.108, 0);
  }
  g.set('cloth', o.hat);
  const n = 9;
  g.loft(Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const z = 0.1 - t * 0.27;
    const k = t < 0.15 ? 0.94 + t * 0.4 : Math.cos(Math.max(0, t - 0.35) * 1.75) ** 0.6;
    return ring(0, 0.004 + 0.012 * t, z, 0.112 * k, 0.158 * k, 2.2, 22);
  }), { cap: false });
  g.loft([[-0.09, 0.105, 0.115], [-0.14, 0.13, 0.12], [-0.185, 0.17, 0.125], [-0.2, 0.165, 0.12]].map(([y, a, b]) => flatRing(0, y, -0.035, a, b, 2.4, 20)), { cap: false });
  if (o.ghillie || o.cape) rags(g, 90, (a, b) => {
    const t = a * Math.PI * 1.3 - Math.PI * 0.15 + Math.PI;
    const z = 0.08 - b * 0.22;
    return [[Math.cos(t) * 0.113, -Math.sin(t) * 0.15, z], [Math.cos(t), 0, -0.3]];
  }, 11, o.cape && o.hat);
  return [g, new Geo(1)];
}
function hardHat(g, o) {
  const dome = (k = 0) => Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * (Math.PI / 2);
    return flatRing(0, 0.052 + Math.sin(a) * (0.128 + k), -0.01, Math.max(0.004, (0.108 + k) * Math.cos(a) ** 0.7), Math.max(0.004, (0.132 + k) * Math.cos(a) ** 0.7), 2.2, 24);
  });
  g.set('polymer', o.hat);
  g.loft(dome(), { cap: false });
  g.loft([[0.05, 0.107, 0.13], [0.042, 0.134, 0.162], [0.05, 0.138, 0.168], [0.058, 0.11, 0.134]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.1, 24)), { cap: false });
  g.set('polymer', o.hat.map((c) => c * 0.8));
  for (const x of [-0.034, 0, 0.034]) g.loft(Array.from({ length: 9 }, (_, i) => {
    const a = 0.25 + (i / 8) * (Math.PI - 0.5);
    return ring(0, 0, 0, 0.009, 0.008, 2.4, 6).map(([u, v]) => [x + u, 0.055 + Math.sin(a) * (0.128 + v + 0.003 - Math.abs(x) * 0.35), -0.01 - Math.cos(a) * (0.13 + v)]);
  }));
  g.set('polymer', [0.16, 0.16, 0.16]);
  g.box(-0.028, 0.078, 0.108, 0.028, 0.122, 0.15, 0.008);
  g.set('plaster', [1.5, 1.45, 1.2]);
  g.loft([[0.149, 0.018], [0.155, 0.017]].map(([z, r]) => ring(0, 0.1, z, r, r, 2, 12)));
  g.set('gunmetal', [0.5, 0.52, 0.5]);
  const arc = (y, z, k, w) => Array.from({ length: 11 }, (_, i) => {
    const a = ((i / 10) * 2 - 1) * 1.2;
    return [Math.sin(a) * 0.118 * k, y, Math.cos(a) * 0.14 * k + z, w];
  });
  const band = (y0, y1, z0, z1, k) => {
    const [A, B] = [arc(y0, z0, k), arc(y1, z1, k)];
    for (let i = 0; i < 10; i++) {
      const [a, b, c, d] = [A[i], A[i + 1], B[i + 1], B[i]].map((p) => p.slice(0, 3));
      g.quad(a, b, c, d);
      g.quad(d, c, b, a);
    }
  };
  band(0.03, 0.052, 0.016, 0.012, 1.05);
  band(-0.062, -0.054, 0.024, 0.024, 1.05);
  g.set('gunmetal', [0.16, 0.2, 0.22]);
  band(-0.056, 0.032, 0.023, 0.016, 1.045);
  g.set('gunmetal', [0.4, 0.42, 0.42]);
  for (const s of [-1, 1]) g.box(s * 0.118 - 0.008, 0.02, -0.02, s * 0.118 + 0.008, 0.062, 0.05, 0.004);
}
function foremanKit(body, { upper, shin }) {
  const shine = [1.5, 1.5, 1.25];
  body.set('cloth', [0.16, 0.14, 0.11]);
  body.loft([[-0.1, 0.075, 0.13], [-0.09, 0.09, 0.145], [0.03, 0.115, 0.15], [0.05, 0.1, 0.142]].map(([y, a, z]) => ring(0, 0, 0, a, 0.016, 3.4, 16).map(([u, v]) => [u, y, z + v - Math.abs(u) * 0.25])));
  for (const s of [-1, 1]) body.loft([[0.42, 0.05, 0.075], [0.47, 0.062, 0.095], [0.54, 0.058, 0.09], [0.575, 0.03, 0.06]].map(([y, a, b]) => flatRing(s * 0.2, y, 0, a, b, 2.8, 14)));
  body.set('cloth', shine);
  body.loft([[0.335, 1.005], [0.34, 1.035], [0.372, 1.035], [0.377, 1.005]].map(([y, k]) => flatRing(0, y, 0, 0.2 * k, 0.153 * k, 3.4, 22)));
  body.set('gunmetal', [1.3, 1.05, 0.5]);
  body.loft(Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return ring(0, 0, 0, 0.003, 0.003, 2, 5).map(([u, v]) => [0.135 + Math.cos(a) * (0.022 + u), -0.02 + Math.sin(a) * (0.022 + u), 0.145 + v]);
  }));
  for (let i = 0; i < 4; i++) body.box(0.112 + i * 0.013, -0.095 + (i % 2) * 0.012, 0.142 + i * 0.002, 0.12 + i * 0.013, -0.04, 0.145 + i * 0.002, 0.001);
  upper.set('cloth', shine);
  upper.loft([[0.13, 0.066], [0.134, 0.0705], [0.168, 0.069], [0.172, 0.064]].map(([z, r]) => ring(0, 0, z, r, r * 1.05, 2.2, 16)));
  shin.set('cloth', shine);
  shin.loft([[-0.13, 0.064, 0.072], [-0.134, 0.069, 0.077], [-0.164, 0.067, 0.075], [-0.168, 0.062, 0.07]].map(([y, a, b]) => flatRing(0, y, -0.006, a, b, 2.3, 16)));
}
function head(o) {
  let g = new Geo(6000);
  const face = [[-0.13, 0.034, 0.045, 0.03], [-0.112, 0.056, 0.07, 0.026], [-0.075, 0.074, 0.088, 0.016], [-0.03, 0.084, 0.1, 0.008], [0.03, 0.087, 0.104, 0.0], [0.08, 0.082, 0.1, -0.006], [0.12, 0.058, 0.074, -0.01], [0.138, 0.02, 0.028, -0.01]];
  if (o.face) return [o.face(o), new Geo(1)];
  if (o.head === 'own') return ownHead(o);
  if (o.head === 'mask' || o.head === 'hood') return hooded(o);
  const dead = o.head === 'dead';
  const mask = !dead && !o.poor && !['boonie', 'hair', 'hard', 'beret', 'mad'].includes(o.head);
  const skin = o.skin ?? [1.05, 1, 0.98];
  g.set('skin', skin);
  g.loft(face.map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.25, 18)));
  g.set('skin', skin.map((c, i) => c * [0.93, 0.9, 0.88][i]));
  g.loft([[0.018, 0.006, 0.096], [-0.01, 0.0085, 0.104], [-0.026, 0.0125, 0.108], [-0.036, 0.008, 0.1]].map(([y, a, z]) => flatRing(0, y, z, a, 0.013, 2, 10)));
  if (!o.bare) {
  g.set('cloth', o.hair);
  g.loft([[0.03, 0.07, 0.07, -0.042], [0.045, 0.0905, 0.092, -0.02], [0.085, 0.087, 0.1, -0.012], [0.122, 0.064, 0.08, -0.014], [0.146, 0.022, 0.03, -0.014]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.2, 18)));
  g.loft([[-0.08, 0.05, 0.03, -0.062], [-0.03, 0.078, 0.05, -0.052], [0.04, 0.088, 0.062, -0.045]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.4, 16)));
  }
  g.set('skin', dead ? [0.07, 0.06, 0.06] : [0.5, 0.42, 0.4]);
  for (const s of [-1, 1]) g.loft([-0.017, 0, 0.017].map((x) => ring(0, 0, 0, 0.0085 - Math.abs(x) * 0.2, 0.004, 2, 8).map(([a, b]) => [s * 0.034 + x, 0.016 + a, 0.1032 - Math.abs(s * 0.034 + x) * 0.2 + b])));
  for (const s of [-1, 1]) {
    g.set('polymer', o.bare ? [0.05, 0.05, 0.06] : dead ? [1.5, 1.5, 1.2] : [0.85, 0.78, 0.72]);
    g.loft([-0.0115, -0.006, 0.006, 0.0115].map((x, i) => ring(0, 0, 0, i % 3 ? 0.0052 : 0.001, 0.003, 2, 8).map(([a, b]) => [s * 0.034 + x, 0.0155 + a, 0.1055 - Math.abs(s * 0.034 + x) * 0.2 + b])));
    if (dead) continue;
    g.set('polymer', [0.12, 0.09, 0.07]);
    g.box(s * 0.034 - 0.0042, 0.0113, 0.09, s * 0.034 + 0.0042, 0.0197, 0.1032, 0.001);
  }
  if (!dead) g.set('cloth', o.hair.map((c) => c * 0.8));
  if (!dead) for (const s of [-1, 1]) g.box(s * 0.034 - 0.019, 0.03, 0.09, s * 0.034 + 0.019, 0.037, 0.1035, 0.003);
  for (const s of [-1, 1]) {
    g.set('skin', skin.map((c) => c * 0.92));
    g.loft([0, 1].map((k) => ring(0, 0, 0, 0.018, 0.028, 2, 10).map(([a, b]) => [s * (0.084 + k * 0.012), -0.01 + b, -0.005 + a])));
  }
  if (dead) {
    g.set('skin', [0.12, 0.02, 0.02]);
    g.box(-0.028, -0.1, 0.088, 0.028, -0.062, 0.106, 0.008);
    g.set('plaster', [0.9, 0.82, 0.6]);
    for (let i = 0; i < 6; i++) for (const y of [-0.068, -0.1]) g.box(-0.024 + i * 0.0082, y, 0.1, -0.018 + i * 0.0082, y + 0.008, 0.109, 0.001);
    if (!o.bare) {
      g.set('skin', [0.34, 0.04, 0.035]);
      g.loft([[-0.132, 0.03, 0.05, 0.034], [-0.112, 0.05, 0.068, 0.031], [-0.104, 0.045, 0.06, 0.032]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.2, 14)));
    }
    const hat = new Geo(3000);
    o.makeHat?.(hat, o);
    return [g, hat];
  }
  if (mask) {
    g.set('cloth', o.hat.map((c) => c * 0.75));
    g.loft([[-0.17, 0.062, 0.062, -0.012], [-0.135, 0.058, 0.066, 0.006], [-0.115, 0.064, 0.08, 0.02], [-0.075, 0.08, 0.097, 0.016], [-0.04, 0.0875, 0.107, 0.011], [-0.022, 0.0885, 0.111, 0.007], [-0.018, 0.086, 0.104, 0.007]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.2, 18)), { cap: false });
  } else {
    g.set('cloth', o.head === 'hair' || o.poor ? o.hair : [0.2, 0.14, 0.1]);
    g.loft([[-0.135, 0.035, 0.05, 0.03], [-0.115, 0.061, 0.077, 0.027], [-0.078, 0.078, 0.094, 0.0165], [-0.056, 0.083, 0.1, 0.012]].map(([y, a, b, z]) => flatRing(0, y, z, a, b, 2.2, 16)));
    g.set('skin', [0.8, 0.52, 0.48]);
    g.box(-0.02, -0.075, 0.1, 0.02, -0.066, 0.114, 0.003);
  }
  if (o.head === 'hair' || o.head === 'mad') return [g, new Geo(1)];
  if (o.poor) return scavHat(g, o);
  const face0 = g;
  g = new Geo(4000);
  if (o.makeHat) o.makeHat(g, o);
  else if (o.head === 'hard') hardHat(g, o);
  else if (o.head === 'helmet') {
    const dome = (k, y0) => Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      const a = (t * Math.PI) / 2;
      return flatRing(0, y0 + Math.sin(a) * (0.168 - y0 + k * 0.004), -0.012, Math.max(0.004, 0.113 * Math.cos(a) ** 0.72 + k * 0.003), Math.max(0.004, 0.138 * Math.cos(a) ** 0.72 + k * 0.003), 2.2, 24);
    });
    g.set('cloth', o.hat);
    g.loft(dome(0, 0.036), { cap: false });
    g.loft([[0.036, 0.113, 0.138], [0.03, 0.116, 0.141], [0.034, 0.106, 0.13]].map(([y, a, b]) => flatRing(0, y, -0.012, a, b, 2.2, 24)), { cap: false });
    for (const s of [-1, 1]) g.loft([[0.045, 1], [0.0, 1.02], [-0.035, 0.95], [-0.045, 0.7]].map(([y, k]) => ring(0, 0, 0, 0.05 * k, 0.009, 3, 12).map(([a, b]) => [s * (0.107 + b), y, -0.02 + a])));
    g.set('polymer', [0.16, 0.16, 0.16]);
    for (const s of [-1, 1]) {
      g.box(s * 0.117 - 0.005, 0.05, -0.08, s * 0.117 + 0.005, 0.07, 0.05, 0.003);
      g.loft([0, 1, 2].map((k) => ring(0, 0, 0, 0.032 - (k === 2 ? 0.006 : 0), 0.04 - (k === 2 ? 0.008 : 0), 2.6, 12).map(([a, b]) => [s * (0.098 + k * 0.012), -0.022 + b, -0.008 + a])));
    }
    g.box(-0.02, 0.085, 0.112, 0.02, 0.13, 0.126, 0.004);
    g.set('leather', [0.12, 0.12, 0.12]);
    g.loft([[0.074, 0.112, 0.139], [0.076, 0.118, 0.146], [0.102, 0.113, 0.139], [0.104, 0.108, 0.133]].map(([y, a, b]) => flatRing(0, y, -0.01, a, b, 2.3, 24)), { cap: false });
    g.set('gunmetal', [0.12, 0.13, 0.16]);
    g.loft([-0.075, -0.06, 0, 0.06, 0.075].map((x) => ring(0, 0, 0, 0.022, 0.012, 3, 12).map(([a, b]) => [x, 0.09 + a, 0.137 - x * x * 7 + b])));
    g.set('cloth', o.hat.map((c) => c * 0.8));
    g.loft([[0.12, 0.09], [0.135, 0.075]].map(([y, r]) => flatRing(0, y, -0.075, r * 0.5, 0.045, 3, 10)));
  } else if (o.head === 'beanie') {
    g.set('cloth', o.hat);
    g.loft([[0.022, 0.094, 0.112], [0.026, 0.1, 0.118], [0.062, 0.101, 0.119], [0.066, 0.096, 0.114], [0.1, 0.093, 0.111], [0.135, 0.075, 0.09], [0.158, 0.044, 0.054], [0.166, 0.012, 0.015]].map(([y, a, b]) => flatRing(0, y, -0.006, a, b, 2.1, 20)));
    g.set('polymer', [0.14, 0.14, 0.14]);
    for (const s of [-1, 1]) g.loft([0, 1, 2].map((k) => ring(0, 0, 0, 0.03 - (k === 2 ? 0.007 : 0), 0.038 - (k === 2 ? 0.008 : 0), 2.6, 12).map(([a, b]) => [s * (0.093 + k * 0.012), -0.012 + b, -0.006 + a])));
    g.loft(Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI;
      return ring(0, 0, 0, 0.004, 0.011, 2, 6).map(([u, v]) => [Math.cos(a) * (0.108 + u), 0.01 + Math.sin(a) * (0.158 + u), -0.006 + v]);
    }));
  } else {
    g.set('camo', [1, 1, 0.95]);
    g.loft([[0.05, 0.098, 0.116], [0.1, 0.095, 0.112], [0.148, 0.088, 0.104], [0.16, 0.07, 0.085], [0.163, 0.01, 0.01]].map(([y, a, b]) => flatRing(0, y, -0.006, a, b, 2.2, 20)));
    g.loft([[0.058, 0.096, 0.114], [0.05, 0.13, 0.15], [0.034, 0.155, 0.176], [0.03, 0.154, 0.175], [0.044, 0.13, 0.15], [0.05, 0.096, 0.114]].map(([y, a, b]) => flatRing(0, y, -0.006, a, b, 2.1, 24)), { cap: false });
    g.set('leather', [0.3, 0.26, 0.2]);
    g.loft([[0.06, 0.0985, 0.1165], [0.078, 0.0975, 0.1155]].map(([y, a, b]) => flatRing(0, y, -0.006, a, b, 2.2, 20)), { cap: false });
  }
  return [face0, g];
}
export function buildOutfit(i) {
  const o = OUTFITS[i % OUTFITS.length];
  const thigh = new Geo(1500).set(...o.pants);
  if (o.bare || o.torn) limb(thigh, 0.07, -0.45, [[0, 0.02, 0.03, 0], [0.09, 0.055, 0.07, 0], [0.24, 0.078, 0.092, 0], [0.7, 0.064, 0.074, 0.004], [1, 0.058, 0.066, 0.004]], { folds: 9, n: 18 });
  else limb(thigh, 0.05, -0.45, [[0, 0.088, 0.108, 0], [0.2, 0.093, 0.107, 0], [0.75, 0.071, 0.081, 0.004], [1, 0.066, 0.074, 0.004]], { folds: 22 });
  if (o.vest) thigh.set('cloth', o.vest);
  if (o.vest && !o.robe) thigh.box(0.062, -0.27, -0.05, 0.1, -0.09, 0.05, 0.014);
  if (o.robe) {
    thigh.set(...o.coat);
    limb(thigh, 0.09, -0.46, [[0, 0.115, 0.15, 0], [0.5, 0.118, 0.155, -0.01], [1, 0.125, 0.17, -0.015]], { folds: 18, n: 18 });
  }
  if (o.ghillie) rags(thigh, 50, (a, b) => [[Math.cos(a * 6.28) * 0.09, 0.02 - b * 0.4, Math.sin(a * 6.28) * 0.1], [Math.cos(a * 6.28), 0, Math.sin(a * 6.28)]], 5);
  const shin = new Geo(3000).set(...o.pants);
  if (o.robe) {
    shin.set(...o.coat);
    limb(shin, 0.05, -0.2, [[0, 0.12, 0.165, -0.01], [1, 0.135, 0.18, -0.02]], { folds: 20, n: 18 });
    shin.set(...o.pants);
  }
  limb(shin, 0.03, -0.31, [[0, 0.066, 0.074, 0.002], [0.3, 0.069, 0.081, -0.008], [0.8, 0.057, 0.064, -0.006], [1, 0.06, 0.066, -0.004]], { folds: 25 });
  shin.set('polymer', [0.2, 0.2, 0.19]);
  if (o.vest && !o.robe) shin.loft([[0.05, 0.028, 0.012], [0.035, 0.05, 0.03], [-0.03, 0.054, 0.036], [-0.075, 0.042, 0.026], [-0.09, 0.02, 0.01]].map(([y, a, b]) => flatRing(0, y, 0.056, a, b, 2.6, 14)));
  shin.set(o.bare || o.barefoot ? 'skin' : 'leather', o.bare || o.barefoot ? o.skin.map((c) => c * 0.9) : o.poor ? [0.42, 0.31, 0.22] : [0.34, 0.27, 0.2]);
  limb(shin, -0.255, -0.36, [[0, 0.054, 0.062, -0.002], [0.4, 0.05, 0.056, -0.004], [1, 0.049, 0.062, 0]], { n: 14 });
  shin.loft([[-0.088, 0.028, 0.03], [-0.078, 0.041, 0.045], [-0.02, 0.043, 0.052], [0.045, 0.045, 0.042], [0.1, 0.048, 0.033], [0.135, 0.04, 0.027], [0.15, 0.022, 0.016]].map(([z, a, b]) => ring(0, -0.382 + b, z, a, b, 2.6, 14)));
  shin.set(...(o.barefoot ? ['skin', o.skin.map((c) => c * 0.8)] : ['leather', [0.12, 0.11, 0.1]]));
  shin.loft([[-0.089, 0.03], [-0.08, 0.044], [0.0, 0.043], [0.1, 0.051], [0.137, 0.042], [0.15, 0.024]].map(([z, a]) => ring(0, -0.389, z, a, 0.011, 4, 14)));
  const along = (g, list, k = 26) => g.loft(Array.from({ length: 13 }, (_, j) => {
    const t = j / 12;
    let n = 1;
    while (n < list.length - 1 && t > list[n][0]) n++;
    const [a, b] = [list[n - 1], list[n]];
    const q = (t - a[0]) / (b[0] - a[0]);
    const r = (a[2] + (b[2] - a[2]) * q) * wave(t, k, k * 1.6);
    return ring(0, 0, a[1] + (b[1] - a[1]) * q, r, r * 1.05, 2.2, 14);
  }));
  const upper = new Geo(2000).set(...o.coat);
  along(upper, [[0, -0.055, 0.045], [0.12, -0.035, 0.069], [0.35, 0.05, 0.068], [1, 0.285, 0.052]]);
  upper.set('cloth', o.band ?? BAND);
  if (!o.noBand) upper.loft([[0.105, 0.064], [0.11, 0.0685], [0.165, 0.066], [0.17, 0.061]].map(([z, r]) => ring(0, 0, z, r, r * 1.05, 2.2, 16)));
  if (o.ghillie) rags(upper, 40, (a, b) => [[Math.cos(a * 6.28) * 0.065, Math.sin(a * 6.28) * 0.065, b * 0.24], [Math.cos(a * 6.28), 0, 0.2]], 7);
  const lower = new Geo(2000).set(...(o.torn ? ['skin', o.skin] : o.coat));
  along(lower, [[0, -0.03, 0.05], [0.3, 0.05, 0.053], [1, 0.225, 0.037]], 30);
  lower.set('cloth', [0.22, 0.21, 0.2]);
  if (o.vest) lower.loft([[0.2, 0.034], [0.215, 0.04], [0.245, 0.036]].map(([z, r]) => ring(0, 0, z, r, r, 2.3, 12)));
  const hand = new Geo(6000);
  hand.M = { o: [0, 0, 0.055], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1] };
  fist(hand, 0.018, false, ...(o.poor ? [[0.5, 0.36, 0.28], [0.4, 0.33, 0.25]] : [[0.3, 0.28, 0.25], [0.2, 0.19, 0.18]]));
  const bare = o.poor ? ['skin', [0.85, 0.76, 0.72]] : o.skin && !o.vest ? ['skin', o.skin] : null;
  const open = new Geo(3000).set(...(bare ?? ['leather', [0.24, 0.23, 0.21]]));
  open.loft([[0, 0.03, 0.02], [0.03, 0.041, 0.018], [0.07, 0.043, 0.015], [0.09, 0.038, 0.012]].map(([z, a, b]) => ring(0, 0, z, a, b, 2.5, 12)));
  open.set(...(bare ?? ['cloth', [0.3, 0.28, 0.25]]));
  for (let k = 0; k < 4; k++) open.loft([[0.08, 0.0095, 0], [0.12, 0.009, -0.004], [0.15, 0.008, -0.013], [0.158, 0.004, -0.017]].map(([z, r, y]) => ring((k - 1.5) * 0.02 * (1 + (z - 0.08) * 2), y, z - (k === 3 ? 0.018 : 0), r, r, 2, 8)));
  open.loft([[0.02, 0.012, 0.035], [0.06, 0.011, 0.052], [0.085, 0.006, 0.058]].map(([z, r, x]) => ring(x, -0.004, z, r, r, 2, 8)));
  if (o.bare && !o.kit) {
    open.set('plaster', [1.5, 1.5, 1.4]);
    for (let k = 0; k < 4; k++) open.loft([[0.15, 0.009, -0.012], [0.21, 0.006, -0.02], [0.27, 0.001, -0.045]].map(([z, r, y]) => ring((k - 1.5) * 0.025 * (1 + (z - 0.08)), y, z, r * 0.6, r, 2, 6)));
  }
  const [face, hat] = head(o);
  const body = torso(o, i % 2 === 0);
  if (!o.poor && !o.body) torsoDetail(body, o, i % 2 === 0);
  if (o.head !== 'own' && o.head !== 'mad') headDetail(face, hat, o);
  limbDetail({ thigh, shin, upper, lower }, o);
  if (o.poor) scavLimbs({ thigh, shin, upper, lower }, o);
  if (o.boss) foremanKit(body, { upper, shin });
  if (o.elite) mercKit({ upper, lower }, face, o);
  o.kit?.({ torso: body, head: face, hat, thigh, shin, upper, lower, open }, o);
  return { torso: body, head: face, hat, thigh, shin, upper, lower, hand, open, ...(o.tool ? { tool: o.tool() } : {}) };
}
export function buildGore() {
  const cut = new Geo(1500);
  const rough = (i, k) => 1 + 0.16 * Math.sin(i * 2.4 + k * 1.7) + 0.09 * Math.sin(i * 4.1 + k);
  const lump = (z, r, n = 16, k = 0) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const q = r * rough(i, k);
    return [Math.cos(a) * q, Math.sin(a) * q, z + 0.12 * r * Math.sin(i * 3.3 + k * 2)];
  });
  cut.set('skin', [0.3, 0.03, 0.028]);
  cut.loft([lump(-0.35, 1.0), lump(-0.05, 1.04, 16, 1), lump(0.12, 0.86, 16, 2), lump(0.02, 0.5, 16, 3), lump(0.1, 0.2, 16, 4)]);
  cut.set('skin', [0.5, 0.085, 0.07]);
  for (const [x, y, r, l] of [[0.45, 0.3, 0.26, 0.3], [-0.5, 0.15, 0.23, 0.24], [0.05, -0.55, 0.25, 0.34], [-0.2, 0.52, 0.18, 0.2]]) cut.loft([[-0.1, 1], [l * 0.6, 0.95], [l, 0.5]].map(([z, k]) => ring(x, y, z, r * k, r * k * 0.85, 2, 8)));
  cut.set('plaster', [0.85, 0.66, 0.5]);
  cut.loft([[-0.2, 0.24], [0.42, 0.22], [0.62, 0.17], [0.5, 0.11], [0.2, 0.1]].map(([z, r], k) => ring(0.02, -0.02, z, r, r * 0.9, 2, 9).map(([x, y, d], i) => [x, y, d + (k === 2 ? 0.16 * Math.sin(i * 2.6) : 0)])));
  const chunk = new Geo(300);
  chunk.set('skin', [0.27, 0.028, 0.026]);
  chunk.loft([lump(-0.9, 0.35, 9, 5), lump(-0.45, 0.85, 9, 6), lump(0.2, 0.95, 9, 7), lump(0.8, 0.4, 9, 8)]);
  const bone = new Geo(200);
  bone.set('plaster', [0.75, 0.42, 0.34]);
  bone.loft([[-1.1, 0.2], [-0.5, 0.75], [0.3, 0.85], [1.1, 0.25]].map(([z, r], k) => lump(z, r, 7, k).map(([x, y, d]) => [x, y * 0.3 + 0.2 * x * x, d])));
  return { cut, chunk, bone };
}
