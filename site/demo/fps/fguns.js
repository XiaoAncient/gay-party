
import { Geo, GUNTEX, MAT, ring, flatRing } from './fshape.js';
import { copy } from './fplants.js';
import { baseDetail, crossDetail, longDetail, pistolDetail, revolverDetail } from './fdetail.js';
import { decoyDoll, rayGun, zDetail } from './fzguns.js';
import { goldParts, mistGun, scopeTrim } from './fgold.js';
import { DRUM, GUNS, SPECS } from './fspec.js';
import { WEAPONS } from '../../src/data/items.js';
const BLACK = [0.3, 0.3, 0.32];
const DARK = [0.2, 0.2, 0.22];
const TAN = [0.98, 0.84, 0.62];
function rail(g, y, z0, z1, x = 0) {
  g.set('gunmetal', BLACK);
  g.box(x - 0.0085, y, z0, x + 0.0085, y + 0.004, z1, 0.001);
  for (let z = z0; z < z1 - 0.004; z += 0.01) g.box(x - 0.0105, y + 0.003, z, x + 0.0105, y + 0.0088, z + 0.0055, 0.0012);
}
const screw = (g, x, y, z, r = 0.003) => g.loft([[0, 1], [0.0012, 0.9]].map(([d, k]) => ring(0, 0, 0, r * k, r * k, 2, 8).map(([a, b]) => [x + Math.sign(x) * d, y + a, z + b])));
const SIGHT = 0.03;
const NOTCH = 0.0022;
const POST = 0.0009;
function irons(g, y, z0, z1, ghost = false, p = {}) {
  g.set('gunmetal', DARK);
  const wing = ghost ? 0 : Math.max(0.0085, (NOTCH * 1.6 * (0.27 + z1)) / (0.27 + z0));
  g.box(-0.0085, y - 0.004, z0 - 0.01, 0.0085, y + 0.007, z0 + 0.012, 0.002);
  g.box(-0.0055, y - 0.006, z1 - 0.007, 0.0055, y + 0.007, z1 + 0.007, 0.0015);
  if (!p.iron) return void (rear(g, y, z0, ghost), front(g, y, z1, wing));
  for (const k of ['iron', 'fold']) p[k].set('gunmetal', DARK);
  rear(p.iron, y, z0, ghost);
  front(p.iron, y, z1, wing);
  folded(p.fold, y + 0.009, z0, 1, () => rear(p.fold, y, z0, ghost));
  folded(p.fold, y + 0.007, z1, -1, () => front(p.fold, y, z1, wing));
}
function folded(g, y, z, dir, draw) {
  g.M = { o: [0, y + dir * z, z - dir * y], r: [1, 0, 0], u: [0, 0, dir], f: [0, -dir, 0] };
  draw();
  g.M = null;
}
function rear(g, y, z0, ghost) {
  g.box(-0.0028, y + 0.005, z0 - 0.002, 0.0028, y + (ghost ? 0.0248 : 0.024), z0 + 0.002, 0.0006);
  if (ghost) g.loft([[z0 - 0.002, 0.0046], [z0 - 0.002, 0.0062], [z0 + 0.002, 0.0062], [z0 + 0.002, 0.0046]].map(([z, r]) => ring(0, y + SIGHT, z, r, r, 2, 18)), { cap: false });
  else {
    g.loft([z0 - 0.002, z0 + 0.002].map((z) => [[-0.0028, 0.0205], [0.0028, 0.0205], [0.0058, 0.0236], [0.0058, 0.0256], [-0.0058, 0.0256], [-0.0058, 0.0236]].map(([a, b]) => [a, y + b, z])));
    const w = (0.0058 - NOTCH) / 2;
    for (const s of [-1, 1]) g.box(s * (NOTCH + w) - w, y + 0.0245, z0 - 0.0024, s * (NOTCH + w) + w, y + SIGHT, z0 + 0.0024, 0.0005);
  }
}
function front(g, y, z1, wing) {
  g.box(-0.0022, y + 0.005, z1 - 0.003, 0.0022, y + 0.018, z1 + 0.003, 0.0006);
  g.box(-POST, y + 0.017, z1 - 0.002, POST, y + SIGHT, z1 + 0.002, 0.0002);
  if (!wing) return;
  g.box(-wing, y + 0.004, z1 - 0.004, wing, y + 0.0075, z1 + 0.004, 0.0006);
  for (const s of [-1, 1]) g.extrude([[z1 - 0.004, y + 0.005], [z1 + 0.004, y + 0.005], [z1 + 0.0025, y + 0.0285], [z1 - 0.0025, y + 0.0285]], s * wing - 0.0009, s * wing + 0.0009, 0.0003);
}
function rifle() {
  const p = { body: new Geo(9000), mag: new Geo(), bolt: new Geo(), iron: new Geo(), fold: new Geo(), muz: new Geo(), stub: new Geo() };
  const g = p.body;
  g.set('gunmetal', BLACK);
  g.extrude([[-0.135, 0.02], [0.175, 0.02], [0.178, 0.052], [0.15, 0.058], [-0.12, 0.058], [-0.138, 0.05]], -0.0185, 0.0185, 0.004);
  g.extrude([[-0.138, 0.021], [-0.138, -0.004], [-0.12, -0.016], [0.0, -0.018], [0.062, -0.014], [0.068, -0.05], [0.152, -0.044], [0.158, 0.021]], -0.0165, 0.0165, 0.003);
  g.set('gunmetal', DARK);
  g.box(0.0175, 0.03, 0.02, 0.0205, 0.048, 0.1, 0.0015);
  g.box(0.018, 0.022, -0.02, 0.026, 0.045, 0.0, 0.004);
  screw(g, 0.0165, 0.008, -0.1);
  screw(g, 0.0165, 0.01, 0.13);
  g.box(-0.02, 0.0, -0.095, -0.016, 0.006, -0.07, 0.001);
  screw(g, -0.0165, 0.002, -0.095, 0.005);
  screw(g, -0.0165, 0.0, 0.045, 0.004);
  g.set('gunmetal', [0.34, 0.34, 0.35]);
  g.loft([0.172, 0.176, 0.455, 0.46].map((z, i) => ring(0, 0.03, z, i % 3 ? 0.0235 : 0.0225, i % 3 ? 0.0265 : 0.0255, 5, 16, Math.PI / 16)));
  g.set('gunmetal', [0.07, 0.07, 0.08]);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) g.box(s * 0.0238 - 0.0007, 0.0245, 0.195 + i * 0.044, s * 0.0238 + 0.0007, 0.0355, 0.226 + i * 0.044, 0);
  for (let i = 0; i < 6; i++) g.box(-0.005, 0.0028, 0.195 + i * 0.044, 0.005, 0.0038, 0.226 + i * 0.044, 0);
  rail(g, 0.056, -0.125, 0.45);
  g.set('gunmetal', DARK);
  g.tube([[0.44, 0.0085], [0.62, 0.0085], [0.622, 0.0075], [0.655, 0.0075]], 14, 0, 0.034);
  p.muz.set('gunmetal', DARK).tube([[0.652, 0.0112], [0.655, 0.0118], [0.672, 0.0118], [0.674, 0.0105], [0.678, 0.0105], [0.68, 0.0118], [0.722, 0.0118], [0.725, 0.0105], [0.725, 0.005], [0.7, 0.005]], 14, 0, 0.034);
  p.muz.set('gunmetal', [0.05, 0.05, 0.05]);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) p.muz.box(s * 0.0117 - 0.0006, 0.03, 0.684 + i * 0.012, s * 0.0117 + 0.0006, 0.038, 0.691 + i * 0.012, 0);
  g.set('polymer', BLACK);
  g.extrude([[-0.022, -0.012], [-0.078, -0.012], [-0.088, -0.03], [-0.082, -0.05], [-0.108, -0.118], [-0.066, -0.13], [-0.045, -0.075], [-0.03, -0.04]], -0.0135, 0.0135, 0.006);
  g.extrude([[-0.025, -0.017], [-0.02, -0.045], [0.0, -0.052], [0.055, -0.052], [0.066, -0.046], [0.066, -0.05], [0.055, -0.0555], [-0.002, -0.0555], [-0.025, -0.048], [-0.031, -0.02]], -0.005, 0.005, 0.0012);
  g.set('gunmetal', DARK);
  g.extrude([[0.018, -0.016], [0.016, -0.03], [0.024, -0.043], [0.02, -0.044], [0.01, -0.031], [0.01, -0.016]], -0.0035, 0.0035, 0.001);
  g.tube([[-0.135, 0.0155], [-0.36, 0.0155]], 14, 0, 0.034);
  g.set('polymer', BLACK);
  g.extrude([[-0.235, 0.054], [-0.225, 0.045], [-0.228, 0.012], [-0.25, 0.006], [-0.3, -0.005], [-0.37, -0.066], [-0.4, -0.082], [-0.412, -0.08], [-0.412, 0.056], [-0.395, 0.06], [-0.28, 0.06]], -0.018, 0.018, 0.006);
  g.set('leather', [0.24, 0.24, 0.25]);
  g.extrude([[-0.411, -0.082], [-0.411, 0.058], [-0.426, 0.052], [-0.428, -0.076]], -0.0185, 0.0185, 0.005);
  g.set('polymer', DARK);
  p.stub.set('polymer', DARK).loft([[0.0, 0.013], [-0.02, 0.0125], [-0.055, 0.0135], [-0.07, 0.012]].map(([y, r]) => flatRing(0, y + 0.002, 0.405 + y * 0.12, r, r * 1.1, 2.4, 14)));
  g.box(-0.05, 0.02, 0.36, -0.0255, 0.046, 0.43, 0.004);
  irons(g, 0.064, -0.1, 0.43, false, p);
  g.set('cloth', [0.5, 0.45, 0.33]);
  g.box(-0.021, -0.01, -0.35, -0.018, 0.02, -0.33, 0.001);
  const m = p.mag.set('polymer', DARK);
  const arc = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    arc.push(flatRing(0, -0.02 - t * 0.165, 0.108 + t * t * 0.036, 0.0118 + (i === 8 ? 0.0012 : 0), 0.0315 + (i >= 7 ? 0.002 : 0), 6, 20));
  }
  m.loft(arc);
  m.set('polymer', [0.26, 0.26, 0.28]);
  for (let i = 1; i < 7; i++) {
    const t = i / 8;
    m.loft([0, 1].map((k) => flatRing(0, -0.02 - t * 0.165 - k * 0.006, 0.108 + t * t * 0.036, 0.0128, 0.0325, 6, 20)));
  }
  lips(m, -0.0198, 0.108, 0.0118, 0.0315);
  p.bolt.set('gunmetal', [0.42, 0.42, 0.42]);
  p.bolt.box(0.018, 0.036, 0.05, 0.044, 0.045, 0.06, 0.003);
  p.bolt.tube([[0.047, 0.004], [0.049, 0.0055], [0.061, 0.0055], [0.063, 0.004]], 10, 0.046, 0.0405);
  baseDetail(p, 'rifle');
  return p;
}
function smg() {
  const p = { body: new Geo(6000), mag: new Geo(), bolt: new Geo(), iron: new Geo(), fold: new Geo(), muz: new Geo() };
  const g = p.body;
  g.set('gunmetal', BLACK);
  g.loft([[-0.135, 0.8], [-0.13, 1], [0.2, 1], [0.205, 0.9]].map(([z, k]) => ring(0, 0.032, z, 0.019 * k, 0.027 * k, 3, 14)));
  g.extrude([[-0.12, 0.01], [-0.12, -0.012], [0.09, -0.014], [0.095, -0.045], [0.155, -0.045], [0.16, 0.01]], -0.014, 0.014, 0.003);
  g.set('polymer', DARK);
  g.loft([[0.2, 0.9], [0.205, 1], [0.3, 1], [0.31, 0.85]].map(([z, k]) => ring(0, 0.022, z, 0.022 * k, 0.027 * k, 3.4, 14)));
  g.extrude([[-0.012, -0.01], [-0.062, -0.01], [-0.095, -0.115], [-0.055, -0.125]], -0.0135, 0.0135, 0.006);
  g.extrude([[-0.012, -0.012], [-0.006, -0.05], [0.055, -0.05], [0.06, -0.012], [0.066, -0.012], [0.06, -0.055], [-0.01, -0.055], [-0.018, -0.012]], -0.004, 0.004, 0.001);
  g.set('gunmetal', DARK);
  g.tube([[0.3, 0.008], [0.4, 0.008]], 12, 0, 0.034);
  p.muz.set('gunmetal', DARK).tube([[0.4, 0.008], [0.4, 0.0125], [0.425, 0.0125]], 12, 0, 0.034);
  for (const s of [-1, 1]) g.box(s * 0.017 - 0.003, 0.028, -0.33, s * 0.017 + 0.003, 0.038, -0.12, 0.002);
  g.extrude([[-0.325, 0.05], [-0.325, -0.06], [-0.34, -0.065], [-0.342, 0.055]], -0.02, 0.02, 0.004);
  g.box(-0.005, 0.046, 0.285, 0.005, 0.06, 0.3, 0.002);
  irons(g, 0.062, -0.06, 0.2925, false, p);
  p.mag.set('gunmetal', DARK);
  p.mag.loft([0, 0.5, 1].map((t) => flatRing(0, -0.03 - t * 0.17, 0.125 + t * t * 0.02, 0.0105, 0.02, 6, 16)));
  lips(p.mag, -0.0298, 0.125, 0.0105, 0.02);
  p.bolt.set('gunmetal', [0.5, 0.5, 0.5]);
  p.bolt.box(-0.042, 0.038, 0.165, -0.016, 0.047, 0.175, 0.003);
  baseDetail(p, 'smg');
  return p;
}
function shotgun() {
  const p = { body: new Geo(9000), pump: new Geo() };
  const g = p.body;
  g.set('gunmetal', BLACK);
  g.extrude([[-0.12, 0.052], [-0.13, 0.02], [-0.118, -0.018], [0.0, -0.022], [0.19, -0.02], [0.205, -0.01], [0.205, 0.048], [0.19, 0.056], [-0.1, 0.057]], -0.0205, 0.0205, 0.005);
  g.set('gunmetal', [0.1, 0.1, 0.1]);
  g.box(0.0195, 0.012, 0.06, 0.0212, 0.04, 0.14, 0.001);
  g.box(-0.012, -0.0225, 0.055, 0.012, -0.0195, 0.15, 0);
  g.set('gunmetal', DARK);
  g.tube([[0.2, 0.0125], [0.21, 0.0115], [0.76, 0.0112], [0.763, 0.0122], [0.782, 0.0122], [0.782, 0.0092], [0.74, 0.0092]], 18, 0, 0.036);
  g.tube([[0.2, 0.0132], [0.655, 0.0132], [0.658, 0.0148], [0.682, 0.0148], [0.688, 0.011]], 16, 0, 0.004);
  g.set('gunmetal', [0.26, 0.26, 0.27]);
  g.loft([0.21, 0.5].map((z) => ring(0, 0.036, z, 0.0165, 0.0165, 2, 20).slice(0, 11)), { cap: false, closed: false });
  g.set('gunmetal', [0.05, 0.05, 0.05]);
  for (let i = 0; i < 8; i++) for (const a of [0.45, 1.57, 2.69]) {
    const [x, y] = [Math.cos(a) * 0.0168, 0.036 + Math.sin(a) * 0.0168];
    g.box(x - 0.0035, y - 0.001, 0.225 + i * 0.033, x + 0.0035, y + 0.001, 0.245 + i * 0.033, 0);
  }
  g.set('gunmetal', DARK);
  g.box(-0.017, -0.012, 0.6, 0.017, 0.052, 0.612, 0.003);
  rail(g, 0.056, -0.09, 0.19);
  g.box(-0.0085, 0.06, -0.07, 0.0085, 0.067, -0.045, 0.002);
  rear(g, 0.053, -0.058);
  g.box(-0.004, 0.046, 0.754, 0.004, 0.06, 0.771, 0.0015);
  front(g, 0.053, 0.762, 0);
  g.set('polymer', BLACK);
  g.extrude([[-0.012, -0.018], [-0.118, -0.014], [-0.13, 0.02], [-0.16, 0.026], [-0.3, 0.012], [-0.4, 0.006], [-0.405, -0.12], [-0.38, -0.125], [-0.26, -0.058], [-0.155, -0.032], [-0.128, -0.044], [-0.112, -0.118], [-0.07, -0.128], [-0.05, -0.08], [-0.035, -0.04]], -0.0165, 0.0165, 0.007);
  g.set('leather', [0.2, 0.2, 0.2]);
  g.extrude([[-0.402, 0.009], [-0.405, -0.123], [-0.425, -0.116], [-0.421, 0.002]], -0.018, 0.018, 0.006);
  g.set('polymer', DARK);
  g.extrude([[-0.03, -0.02], [-0.024, -0.05], [-0.004, -0.058], [0.045, -0.057], [0.058, -0.045], [0.06, -0.02], [0.066, -0.02], [0.064, -0.048], [0.048, -0.062], [-0.006, -0.063], [-0.03, -0.053], [-0.037, -0.02]], -0.005, 0.005, 0.0012);
  g.set('gunmetal', DARK);
  g.extrude([[0.016, -0.02], [0.014, -0.034], [0.022, -0.048], [0.017, -0.049], [0.007, -0.034], [0.007, -0.02]], -0.0035, 0.0035, 0.001);
  g.set('polymer', DARK);
  g.box(-0.026, 0.0, 0.0, -0.0205, 0.024, 0.17, 0.002);
  for (let i = 0; i < 6; i++) shellAt(g, -0.0325, 0.004, 0.014 + i * 0.0275, true);
  const list = [];
  for (let i = 0; i <= 14; i++) {
    const z = 0.325 + i * 0.014;
    const k = i === 0 || i === 14 ? 0.86 : 1;
    list.push([z, k], [z + 0.009, k], [z + 0.0105, k * 0.93], [z + 0.0125, k * 0.93]);
  }
  p.pump.set('polymer', [0.34, 0.34, 0.36]);
  p.pump.loft(list.map(([z, k]) => ring(0, 0.0, z, 0.0245 * k, 0.0245 * k, 2.8, 18)));
  p.pump.set('gunmetal', DARK);
  for (const s of [-1, 1]) p.pump.box(s * 0.016 - 0.0015, 0.004, 0.18, s * 0.016 + 0.0015, 0.012, 0.33, 0.0006);
  baseDetail(p, 'shotgun');
  return p;
}
function shellAt(g, x, y, z, up) {
  const put = (list) => g.loft(list.map(([d, r]) => (up ? flatRing(x, y + d, z, r, r, 2, 12) : ring(x, y, z + d, r, r, 2, 12))));
  g.set('gunmetal', [2.1, 1.55, 0.7]);
  put([[-0.02, 0.0108], [-0.018, 0.0112], [-0.0175, 0.0102], [-0.002, 0.0102]]);
  g.set('polymer', [1.5, 0.16, 0.12]);
  put([[-0.002, 0.0101], [0.034, 0.0101], [0.039, 0.0085]]);
}
export function shellGeo() {
  const g = new Geo(800);
  shellAt(g, 0, 0, 0.02, false);
  return g;
}
function scope(g, y, z0) {
  g.set('gunmetal', [0.25, 0.25, 0.26]);
  g.tube([[z0, 0.0215], [z0 + 0.004, 0.0225], [z0 + 0.045, 0.0225], [z0 + 0.06, 0.0155], [z0 + 0.1, 0.0152], [z0 + 0.102, 0.0195], [z0 + 0.135, 0.0195], [z0 + 0.137, 0.0152], [z0 + 0.18, 0.0155], [z0 + 0.215, 0.0275], [z0 + 0.275, 0.0285], [z0 + 0.278, 0.026]], 22, 0, y);
  g.set('gunmetal', [0.06, 0.09, 0.16]);
  g.tube([[z0 - 0.0005, 0.0195], [z0 + 0.002, 0.0195]], 20, 0, y);
  g.tube([[z0 + 0.276, 0.0255], [z0 + 0.2785, 0.0255]], 20, 0, y);
  g.set('gunmetal', [0.3, 0.3, 0.3]);
  g.loft([[0.018, 0.0125], [0.03, 0.0125], [0.032, 0.011]].map(([d, r]) => flatRing(0, y + d, z0 + 0.118, r, r, 2, 14)));
  g.loft([[0.018, 0.0125], [0.03, 0.0125], [0.032, 0.011]].map(([d, r]) => ring(0, 0, 0, r, r, 2, 14).map(([a, b]) => [d, y + a, z0 + 0.118 + b])));
  for (const z of [z0 + 0.075, z0 + 0.155]) {
    g.tube([[z, 0.0185], [z + 0.018, 0.0185]], 14, 0, y);
    g.box(-0.011, y - 0.045, z, 0.011, y - 0.012, z + 0.018, 0.002);
  }
}
const SNIPER_MAG = [[-0.0095, -0.042, -0.2425], [0.0095, 0.012, -0.16]];
export function split(from, [lo, hi]) {
  const out = [new Geo(from.n), new Geo(from.n)];
  for (let i = 0; i < from.n; i += 3) {
    const inside = [0, 1, 2].every((k) => [0, 1, 2].every((a) => from.f[(i + k) * 8 + a] >= lo[a] && from.f[(i + k) * 8 + a] <= hi[a]));
    const to = out[inside ? 0 : 1];
    to.mat = from.mat;
    to.f.set(from.f.subarray(i * 8, (i + 3) * 8), to.n * 8);
    to.n += 3;
  }
  return out;
}
const moved = (from, o, col = [1, 1, 1]) => {
  const g = new Geo(from.n);
  g.col = col;
  g.M = { o, r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1] };
  copy(g, from);
  return g;
};
const repaint = (g, mat) => {
  for (let i = 0; i < g.n; i++) g.u8[i * 32 + 28] = MAT[mat];
  return g;
};
const STEEL = [0.5, 0.5, 0.51];
const bar = (g, x, y, z0, z1, r, n = 14) => g.tube([[z0, r * 0.9], [z0 + 0.003, r], [z1 - 0.003, r], [z1, r * 0.9]], n, x, y);
function muzzle(g, s) {
  const z = s.bz;
  const y = s.by;
  const r = s.br;
  g.set('gunmetal', DARK);
  if (s.muzzle === 'dragon' && Geo.lod <= 1) return;
  if (s.muzzle === 'flash') {
    g.tube([[z - 0.004, r * 1.25], [z, r * 1.35], [z + 0.058, r * 1.35], [z + 0.06, r * 1.2], [z + 0.06, r * 0.6], [z + 0.035, r * 0.6]], 14, 0, y);
    g.set('gunmetal', [0.05, 0.05, 0.05]);
    for (let i = 0; i < 3; i++) for (const q of [-1, 1]) g.box(q * r * 1.35 - 0.0006, y - 0.003, z + 0.012 + i * 0.015, q * r * 1.35 + 0.0006, y + 0.004, z + 0.021 + i * 0.015, 0);
  } else if (['brake', 'bigbrake', 'dragon'].includes(s.muzzle)) {
    const big = s.muzzle !== 'brake';
    const l = big ? 0.09 : 0.06;
    const w = r * (big ? 2 : 1.7);
    const h = r * (big ? 1.5 : 1.45);
    g.box(-w, y - h, z, w, y + h, z + l, 0.003);
    g.set('gunmetal', [0.04, 0.04, 0.04]);
    for (let i = 0; i < 3; i++) for (const q of [-1, 1]) g.box(q * w - 0.0007, y - h * 0.62, z + l * (0.14 + i * 0.29), q * w + 0.0007, y + h * 0.62, z + l * (0.3 + i * 0.29), 0);
    g.box(-r * 0.6, y - r * 0.6, z + l - 0.0005, r * 0.6, y + r * 0.6, z + l + 0.0006, 0);
  }
}
function stock(g, s) {
  const back = s.rec[0];
  const col = s.stockCol ?? s.col;
  const wood = () => (s.wood ? g.set('plank', s.wood) : g.set('polymer', col));
  const pad = (y0, y1, z) => {
    g.set('leather', [0.18, 0.18, 0.18]);
    g.extrude([[z, y0], [z, y1], [z - 0.016, y1 - 0.004], [z - 0.018, y0 + 0.004]], -0.0185, 0.0185, 0.005);
  };
  if (s.stock === 'fixed') {
    wood();
    g.extrude([[back + 0.01, 0.045], [back + 0.01, 0.004], [back - 0.05, -0.008], [back - 0.2, -0.05], [back - 0.245, -0.075], [back - 0.245, 0.046], [back - 0.21, 0.05], [back - 0.06, 0.047]], -0.0165, 0.0165, 0.007);
    if (s.cheek) g.extrude([[back - 0.06, 0.045], [back - 0.07, 0.066], [back - 0.19, 0.066], [back - 0.2, 0.045]], -0.013, 0.013, 0.005);
    pad(-0.077, 0.048, back - 0.244);
  } else if (s.stock === 'tube') {
    g.set('gunmetal', DARK);
    bar(g, 0, 0.03, back - 0.2, back + 0.01, 0.0145);
    g.set('polymer', col);
    g.extrude([[back - 0.075, 0.05], [back - 0.075, 0.012], [back - 0.12, 0.0], [back - 0.2, -0.055], [back - 0.24, -0.075], [back - 0.24, 0.052], [back - 0.2, 0.055]], -0.0175, 0.0175, 0.006);
    pad(-0.077, 0.05, back - 0.239);
  } else if (s.stock === 'skel') {
    wood();
    const a = back + 0.01;
    g.extrude([[a, 0.046], [a, 0.026], [back - 0.22, 0.03], [back - 0.25, 0.034], [back - 0.25, 0.052], [back - 0.05, 0.05]], -0.015, 0.015, 0.006);
    g.extrude([[a, 0.02], [a - 0.02, -0.006], [back - 0.21, -0.075], [back - 0.25, -0.082], [back - 0.25, -0.06], [back - 0.2, -0.05], [back - 0.05, 0.012]], -0.015, 0.015, 0.006);
    g.extrude([[back - 0.22, 0.05], [back - 0.22, -0.075], [back - 0.25, -0.08], [back - 0.25, 0.05]], -0.0155, 0.0155, 0.005);
    pad(-0.082, 0.052, back - 0.249);
  } else if (s.stock === 'wire' || s.stock === 'fold') {
    g.set('gunmetal', DARK);
    const w = s.rec[4] - 0.003;
    for (const q of [-1, 1]) g.box(q * w - 0.003, 0.03, back - 0.2, q * w + 0.003, 0.038, back + 0.02, 0.002);
    if (s.stock === 'wire') g.extrude([[back - 0.192, 0.045], [back - 0.19, -0.07], [back - 0.198, -0.072], [back - 0.202, 0.047]], -w - 0.003, w + 0.003, 0.002);
    else {
      g.set('polymer', col);
      g.extrude([[back - 0.185, 0.05], [back - 0.185, -0.062], [back - 0.21, -0.07], [back - 0.212, 0.056]], -0.0205, 0.0205, 0.006);
    }
  } else if (s.stock === 'sport') {
    wood();
    const f = s.rec[1];
    g.extrude([[f, -0.006], [f - 0.01, -0.024], [-0.02, -0.024], [-0.06, -0.05], [-0.1, -0.055], [-0.16, -0.05], [-0.36, -0.1], [-0.366, 0.012], [-0.17, 0.014], [-0.1, 0.004], [back - 0.01, 0.034], [back + 0.02, 0.03], [back + 0.03, 0.008]], -0.0175, 0.0175, 0.008);
    pad(-0.101, 0.012, -0.365);
    g.set('gunmetal', DARK);
  }
}
function handguard(g, s, only) {
  const [kind, z0, z1, w, h, y] = s.hg;
  const wood = s.woodHg || kind === 'wood';
  if (wood) g.set('plank', s.wood ?? [0.95, 0.6, 0.4]);
  else g.set(kind === 'rail' ? 'gunmetal' : 'polymer', s.col);
  const loft = (n, p = 2.6, k = (z) => 1) => g.loft(Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const e = i === 0 || i === n ? 0.9 : 1;
    return ring(0, y, z0 + (z1 - z0) * t, w * e * k(t), h * e * k(t), p, 18);
  }));
  if (kind === 'pump' || kind === 'ribs') {
    const list = [];
    for (let i = 0, n = Math.round((z1 - z0) / 0.014); i <= n; i++) {
      const z = z0 + ((z1 - z0) * i) / n;
      const k = i === 0 || i === n ? 0.87 : 1;
      list.push([z, k], [z + 0.009, k], [z + 0.0105, k * 0.94], [z + 0.0125, k * 0.94]);
    }
    g.loft(list.map(([z, k]) => ring(0, y, z, w * k, h * k, 2.6, 18)));
    if (kind === 'pump') {
      g.set('gunmetal', DARK);
      for (const q of [-1, 1]) g.box(q * 0.016 - 0.0015, 0.004, 0.18, q * 0.016 + 0.0015, 0.012, z0 + 0.01, 0.0006);
    }
    return;
  }
  if (kind === 'jacket') {
    g.set('gunmetal', s.col);
    loft(2, 2);
    g.set('gunmetal', [0.05, 0.05, 0.05]);
    for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + (i % 2) * 0.5;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const z = z0 + 0.014 + i * ((z1 - z0 - 0.028) / 4);
      g.loft([[-0.0015, 1], [0.0004, 1], [0.0005, 0.9]].map(([e, k]) => ring(0, 0, 0, 0.0042 * k, 0.0052 * k, 2, 10).map(([u, v]) => [c * (w + e) - d * u, y + d * (h + e) + c * u, z + v])));
    }
    return;
  }
  if (kind === 'box') g.extrude([[z0, y - h], [z0, y + h], [z1 - 0.01, y + h], [z1, y + h * 0.7], [z1, y - h * 0.6], [z1 - 0.02, y - h]], -w, w, 0.005);
  else if (kind === 'rail') {
    g.loft([z0, z0 + 0.004, z1 - 0.004, z1].map((z, i) => ring(0, y, z, i % 3 ? w : w * 0.95, i % 3 ? h : h * 0.95, 5, 16, Math.PI / 16)));
    g.set('gunmetal', [0.07, 0.07, 0.08]);
    for (let z = z0 + 0.02; z < z1 - 0.04; z += 0.044) for (const q of [-1, 1]) g.box(q * w - 0.0007, y - 0.006, z, q * w + 0.0007, y + 0.005, z + 0.031, 0);
  } else loft(6, kind === 'wood' ? 2.8 : 2.3, (t) => (kind === 'wood' ? 1 - t * 0.1 : 1 - 0.05 * Math.cos(t * Math.PI * 6)));
}
function longGun(s, id) {
  const p = Object.fromEntries(GUNS[id].parts.filter((n) => n !== 'ext').map((n) => [n, new Geo(n === 'body' ? 9000 : 3000)]));
  const g = p.body;
  const [z0, z1, y0, y1, w, shape] = s.rec;
  const steel = () => g.set('gunmetal', s.recCol ?? (s.own && s.wood && !s.woodHg ? [0.34, 0.34, 0.35] : s.col));
  steel();
  if (shape === 'round') {
    const [cy, h] = [(y0 + y1) / 2, (y1 - y0) / 2];
    g.loft([[z0, 0.85], [z0 + 0.005, 1], [z1 - 0.005, 1], [z1, 0.92]].map(([z, k]) => ring(0, cy, z, w * k, h * k, 2.4, 18)));
    g.extrude([[z0 + 0.02, 0.014], [z0 + 0.02, -0.012], [z1 - 0.08, -0.014], [z1 - 0.07, -0.04], [z1 - 0.015, -0.04], [z1 - 0.01, 0.014]], -0.0145, 0.0145, 0.003);
  } else {
    const cut = p.lid ? [[LID_AT[0], y1], [LID_AT[0], y1 - 0.012], [LID_AT[1], y1 - 0.012], [LID_AT[1], y1]] : [];
    g.extrude([[z0, y0 + 0.012], [z0, y1 - 0.008], [z0 + 0.012, y1], ...cut, [z1 - 0.012, y1], [z1, y1 - 0.006], [z1, y0 + 0.006], [z1 - 0.01, y0], [z0 + 0.03, y0]], -w, w, 0.004);
    if (s.mag.kind === 'curve' || s.mag.kind === 'box') {
      const [a, b] = [s.mag.z - s.mag.d - 0.006, s.mag.z + s.mag.d + 0.006];
      g.extrude([[a, y0 + 0.004], [a + 0.002, y0 - 0.03], [b - 0.002, y0 - 0.027], [b, y0 + 0.004]], -s.mag.w - 0.0045, s.mag.w + 0.0045, 0.0025);
    }
  }
  if (!s.hinge) {
    g.set('gunmetal', [0.09, 0.09, 0.1]);
    g.box(w - 0.0008, 0.024, 0.025, w + 0.0009, 0.045, 0.1, 0.0005);
  }
  g.set('gunmetal', DARK);
  for (const [a, b] of [[z0 + 0.03, 0.006], [0.02, 0.0], [z1 - 0.03, 0.012]]) for (const q of [-1, 1]) screw(g, q * w, b, a, 0.0032);
  g.box(-w - 0.003, 0.002, -0.05, -w, 0.008, -0.025, 0.001);
  if (s.worn) {
    g.set('rust', [0.9, 0.8, 0.75]);
    for (const [a, b, c, d] of [[z0 + 0.05, 0.02, 0.05, 0.008], [0.11, 0.03, 0.03, 0.01]]) for (const q of [-1, 1]) g.box(q * w - 0.0006, b, a, q * w + 0.0006, b + d, a + c, 0);
  }
  const B = p.barrel ?? g;
  B.set('gunmetal', s.recCol && !s.recCol.every((c, i) => c === s.col[i]) ? DARK : [0.24, 0.24, 0.25]);
  const from = s.hinge ? 0.07 : z1 - 0.02;
  for (const x of s.twin ? [-s.twin, s.twin] : [0]) {
    B.set('gunmetal', [0.24, 0.24, 0.25]);
    B.tube([[from, s.br * 1.25], [from + 0.1, s.br * 1.15], [s.bz - 0.004, s.br], [s.bz, s.br * 0.95], [s.bz, s.bore ?? s.br * 0.72], [s.bz - 0.05, s.bore ?? s.br * 0.72]], 18, x, s.by);
    B.set('gunmetal', [0.03, 0.03, 0.03]);
    if (s.hinge) B.box(x - s.br * 0.7, s.by - s.br * 0.7, from - 0.0008, x + s.br * 0.7, s.by + s.br * 0.7, from, 0);
  }
  if (s.twin) {
    B.set('gunmetal', [0.24, 0.24, 0.25]);
    B.box(-0.004, s.by - 0.003, 0.1, 0.004, s.by + s.br, s.bz, 0.001);
  }
  if (s.flute) {
    g.set('gunmetal', [0.1, 0.1, 0.1]);
    for (let k = 0; k < 6; k++) g.box(Math.cos(k) * s.br - 0.001, s.by + Math.sin(k) * s.br - 0.001, 0.55, Math.cos(k) * s.br + 0.001, s.by + Math.sin(k) * s.br + 0.001, s.bz - 0.05, 0);
  }
  if (s.fat) {
    g.set('gunmetal', [0.18, 0.18, 0.19]);
    bar(g, 0, s.by, s.fat[0], s.fat[1], s.fat[2], 22);
    g.set('gunmetal', [0.03, 0.03, 0.03]);
    g.tube([[s.fat[1] - 0.001, 0.0055], [s.fat[1] + 0.0006, 0.0055]], 12, 0, s.by);
  }
  if (s.gas) {
    g.set('gunmetal', [0.24, 0.24, 0.25]);
    bar(g, 0, s.by + (s.carry ? -0.018 : 0.018), z1 - 0.01, s.hg[2] + 0.05, 0.0075);
    g.box(-0.008, s.by - 0.02, s.hg[2] + 0.04, 0.008, s.by + 0.026, s.hg[2] + 0.06, 0.002);
  }
  if (s.cock) {
    g.set('gunmetal', DARK);
    bar(g, -w * 0.55, s.cock[1], z1 - 0.06, s.cock[0] + 0.03, 0.0085, 12);
  }
  muzzle(p.muz ?? g, s);
  handguard(p.pump ?? p.barrel ?? g, s);
  if (s.jacket) handguard(g, { ...s, woodHg: false, hg: ['jacket', ...s.jacket] });
  if (s.mag.kind === 'tube') {
    g.set('gunmetal', [0.22, 0.22, 0.23]);
    g.tube([[z1 - 0.01, 0.0132], [s.mag.len - 0.02, 0.0132], [s.mag.len - 0.018, 0.0148], [s.mag.len - 0.002, 0.0148], [s.mag.len, 0.011]], 16, 0, 0.004);
    g.box(-0.015, -0.01, s.mag.len - 0.04, 0.015, s.by + s.br + 0.003, s.mag.len - 0.028, 0.003);
    g.set('gunmetal', [0.1, 0.1, 0.1]);
    g.box(-0.012, y0 - 0.0008, 0.055, 0.012, y0 + 0.001, 0.15, 0);
  }
  stock(g, s);
  if (s.grip) {
    if (s.stock === 'none' && s.wood) g.set('plank', s.wood);
    else g.set('polymer', s.recCol ? DARK : s.col.map((c) => c * 0.9));
    g.extrude([[-0.022, y0 + 0.006], [-0.078, y0 + 0.006], [-0.088, -0.03], [-0.082, -0.05], [-0.108, -0.118], [-0.066, -0.13], [-0.045, -0.075], [-0.03, -0.04]], -0.0135, 0.0135, 0.006);
  }
  g.set('gunmetal', DARK);
  const ty = Math.min(-0.012, y0);
  g.extrude([[-0.025, ty], [-0.02, ty - 0.028], [0.0, ty - 0.035], [0.05, ty - 0.035], [0.062, ty - 0.028], [0.064, ty], [0.069, ty], [0.066, ty - 0.032], [0.052, ty - 0.0395], [-0.002, ty - 0.0395], [-0.025, ty - 0.032], [-0.031, ty]], -0.0045, 0.0045, 0.001);
  g.extrude([[0.018, ty + 0.002], [0.016, ty - 0.014], [0.024, ty - 0.027], [0.02, ty - 0.028], [0.01, ty - 0.015], [0.01, ty + 0.002]], -0.0035, 0.0035, 0.001);
  const m = p.mag;
  if (m) {
    const { kind, z, len, d, bend } = s.mag;
    m.set(kind === 'box' && s.wood ? 'gunmetal' : 'polymer', s.magCol ?? DARK);
    if (kind === 'curve' || kind === 'box') {
      const at = (t, k = 1, e = 0) => flatRing(0, -0.015 - t * len - e, z + t * t * bend, s.mag.w * k, d * k, 6, 20);
      m.loft([0, 0.2, 0.4, 0.6, 0.8, 0.94, 0.95, 1].map((t, i) => at(t, i >= 6 ? 1.08 : 1)));
      for (let i = 1; i < 6; i++) m.loft([at(i / 7, 1.05), at(i / 7, 1.05, 0.006)]);
      lips(m, -0.0148, z, s.mag.w, d);
    } else if (kind === 'drum') {
      m.loft([[-0.0, 1], [-0.03, 1]].map(([y]) => flatRing(0, y, z, 0.017, 0.033, 5, 16)));
      lips(m, 0.0002, z, 0.016, 0.032);
      const cy = -0.03 - d * 0.75;
      const disc = (list) => m.loft(list.map(([x, r]) => ring(0, 0, 0, r, r, 2, 28).map(([a, b]) => [x, cy + a, z + b])));
      disc([[-s.mag.w, d * 0.9], [-s.mag.w + 0.004, d], [s.mag.w - 0.004, d], [s.mag.w, d * 0.9]]);
      m.set('polymer', [0.28, 0.28, 0.29]);
      for (const q of [-1, 1]) disc([[q * s.mag.w, d * 0.55], [q * (s.mag.w + 0.002), d * 0.5]].sort((a, b) => a[0] - b[0]));
    } else if (kind === 'belt') {
      m.set('cloth', [0.4, 0.42, 0.28]);
      m.box(-s.mag.w - 0.012, -0.02 - len, z - d, s.mag.w - 0.012, -0.02, z + d, 0.008);
      m.set('gunmetal', [1.9, 1.4, 0.65]);
      for (let i = 0; i < 6; i++) m.loft([[-0.02, 0.0035], [0.018, 0.0035], [0.028, 0.0015]].map(([e, r]) => ring(-0.022 - i * 0.004, 0.02 - i * 0.0075, z + e, r, r, 2, 8)));
    }
  }
  if (p.bolt) {
    const b = p.bolt.set('gunmetal', STEEL);
    if (s.bolt === 'turn') {
      b.tube([[-0.1, 0.0085], [0.1, 0.0085]], 14, 0, 0.034);
      b.loft([[0.004, 0.0055], [0.03, 0.005], [0.036, 0.0095], [0.05, 0.0105], [0.056, 0.006]].map(([x, r]) => ring(0, 0, 0, r, r, 2, 12).map(([a, c]) => [w * 0.4 + x, 0.034 - x * 0.35 + a, 0.02 + c])));
    } else if (s.cock) {
      const [cz, cy] = s.cock;
      b.box(-w - 0.022, cy - 0.0045, cz - 0.005, -w + 0.004, cy + 0.0045, cz + 0.005, 0.003);
      b.tube([[cz - 0.008, 0.004], [cz - 0.006, 0.0058], [cz + 0.007, 0.0058], [cz + 0.009, 0.004]], 10, -w - 0.022, cy);
    } else {
      b.box(w - 0.001, 0.036, s.rack - 0.005, w + 0.02, 0.045, s.rack + 0.006, 0.003);
      b.tube([[s.rack - 0.008, 0.004], [s.rack - 0.006, 0.0055], [s.rack + 0.007, 0.0055], [s.rack + 0.009, 0.004]], 10, w + 0.02, 0.0405);
    }
  }
  const top = p.barrel ?? g;
  if (s.scope) {
    scope(p.glass, s.scope[0], s.scope[1]);
    const end = s.hinge ? z1 : s.scope[1] + 0.195;
    p.glass.set('gunmetal', BLACK).box(-0.012, s.rail - 0.004, s.scope[1] + 0.06, 0.012, s.scope[0] - 0.035, end - 0.01, 0.003);
    g.set('gunmetal', BLACK).box(-0.012, y1 - 0.004, s.scope[1] + 0.05, 0.012, s.rail - 0.004, end, 0.0015);
    rail(g, s.rail - 0.006, s.scope[1] + 0.05, end);
  } else {
    if (p.lid) {
      topCover(p.lid, g, s);
      rail(g, s.rail - 0.006, z0 + 0.02, LID_AT[0] - 0.004);
    } else if (!s.hinge && !p.lever && s.rec[5] === 'box') rail(g, s.rail - 0.006, z0 + 0.02, s.hg[0] === 'rail' ? s.hg[2] - 0.01 : z1 - 0.01);
    const [a, b] = s.iron;
    const long = b > s.hg[2];
    if (long) {
      top.set('gunmetal', DARK);
      top.box(-0.006, s.by, b - 0.009, 0.006, s.rail + 0.004, b + 0.009, 0.002);
    }
    irons(top, s.rail, top === g ? a : a + 0.06, b, s.ghost, p);
  }
  if (s.handle) {
    g.set('gunmetal', s.col);
    for (const z of [-0.105, 0.045]) g.box(-0.006, 0.055, z, 0.006, 0.075, z + 0.022, 0.002);
    for (const q of [-1, 1]) g.box(q * 0.0105 - 0.003, 0.064, -0.105, q * 0.0105 + 0.003, 0.074, 0.067, 0.002);
  }
  if (s.carry) {
    g.set('polymer', DARK);
    g.extrude([[0.2, 0.066], [0.21, 0.075], [0.22, 0.066]], -0.004, 0.03, 0.001);
    g.box(0.028, 0.03, 0.12, 0.045, 0.045, 0.24, 0.005);
  }
  if (s.foreGrip) grip(p.stub ?? g, s.hg[5] - s.hg[4], Math.min(s.hg[2] - 0.05, 0.4));
  if (s.shield) for (let i = 0; i < 5; i++) shellAt(g, -0.0325, 0.004, 0.014 + i * 0.0275, true);
  if (s.stripes) {
    g.set('polymer', [0.08, 0.08, 0.08]);
    for (const q of [-1, 1]) for (let i = 0; i < 5; i++) g.box(q * s.hg[3] - 0.0008, s.hg[5] - 0.02, 0.22 + i * 0.045, q * s.hg[3] + 0.0008, s.hg[5] + 0.022, 0.24 + i * 0.045, 0);
  }
  if (s.bipod) {
    g.set('gunmetal', DARK);
    const y = s.hg[5] - s.hg[4];
    g.box(-0.016, y - 0.012, s.bipod - 0.012, 0.016, y + 0.002, s.bipod + 0.012, 0.003);
    for (const q of [-1, 1]) bar(g, q * 0.018, y - 0.012, s.bipod, s.bipod + 0.2, 0.005, 8);
  }
  longDetail(p, s);
  goldParts(p, s, id);
  if (Geo.lod <= 2) zDetail(p, s, id);
  return p;
}
function lips(m, y, z, w, d) {
  m.set('gunmetal', [0.05, 0.05, 0.05]).box(-w * 0.78, y - 0.001, z - d * 0.88, w * 0.78, y + 0.0009, z + d * 0.88, 0);
  m.set('gunmetal', [0.42, 0.42, 0.44]);
  for (const q of [-1, 1]) m.extrude([[z - d * 0.92, y - 0.001], [z - d * 0.92, y + 0.0055], [z + d * 0.12, y + 0.0055], [z + d * 0.34, y - 0.001]], q * w * 0.86 - w * 0.12, q * w * 0.86 + w * 0.12, 0.0004);
}
const LID_AT = [-0.062, 0.178];
function topCover(m, g, s) {
  const [a, b] = LID_AT;
  const [, , , y1, w] = s.rec;
  const y = y1 - 0.012;
  m.set('gunmetal', s.col.map((c) => c * 1.12));
  m.extrude([[a + 0.001, y + 0.0002], [a + 0.001, y1 - 0.003], [a + 0.006, y1 + 0.0003], [b - 0.006, y1 + 0.0003], [b - 0.001, y1 - 0.004], [b - 0.001, y + 0.0002]], -w + 0.0004, w - 0.0004, 0.002);
  m.set('gunmetal', DARK);
  for (const q of [-1, 1]) m.box(q * (w + 0.002) - 0.003, y + 0.002, a + 0.004, q * (w + 0.002) + 0.003, y1 - 0.002, a + 0.022, 0.001);
  m.box(-0.006, y - 0.0012, a + 0.03, 0.006, y + 0.0006, b - 0.03, 0);
  rail(m, s.rail - 0.006, a + 0.004, b - 0.006);
  g.set('gunmetal', [0.1, 0.1, 0.1]).box(-w + 0.004, y - 0.001, a + 0.02, w - 0.004, y + 0.0006, b - 0.02, 0);
  for (let i = 0; i < 5; i++) {
    const x = -w + 0.007 + i * 0.0085;
    const tube = (list, col) => g.set('gunmetal', col).loft(list.map(([z, r]) => ring(x, y + 0.0042, z, r, r, 2, 8)));
    tube([[0.02, 0.0036], [0.056, 0.0036], [0.062, 0.0024]], [1.9, 1.4, 0.65]);
    tube([[0.062, 0.0023], [0.072, 0.0018], [0.079, 0.0006]], [1.5, 0.75, 0.45]);
    if (i) g.set('gunmetal', [0.3, 0.3, 0.31]).box(x - 0.0075, y + 0.0035, 0.034, x - 0.001, y + 0.0072, 0.044, 0.0008);
  }
}
function grip(g, y, z) {
  g.set('polymer', DARK);
  g.loft([[0.0, 0.013], [-0.02, 0.0125], [-0.055, 0.0135], [-0.07, 0.012]].map(([d, r]) => flatRing(0, y + d, z + d * 0.12, r, r * 1.1, 2.4, 14)));
}
function pistolGun(s) {
  const p = { body: new Geo(4000), slide: new Geo(3000), mag: new Geo(1500) };
  const g = p.body;
  const f = s.len - 0.045;
  const b = -0.045;
  const y0 = 0.012;
  const y1 = y0 + s.h;
  g.set(s.worn ? 'gunmetal' : 'polymer', s.col);
  g.extrude([[b + 0.004, y0], [f - 0.006, y0], [f - 0.008, -0.004], [0.052, -0.007], [0.0, -0.008], [-0.018, -0.02], [b - 0.008, 0.0]], -s.w * 0.92, s.w * 0.92, 0.003);
  g.extrude([[0.0, -0.006], [0.006, -0.03], [0.02, -0.036], [0.044, -0.034], [0.053, -0.02], [0.054, -0.005], [0.059, -0.005], [0.057, -0.026], [0.045, -0.0385], [0.018, -0.0405], [0.001, -0.033], [-0.006, -0.008]], -0.0045, 0.0045, 0.001);
  g.set('gunmetal', DARK);
  g.extrude([[0.03, -0.006], [0.027, -0.018], [0.033, -0.029], [0.029, -0.03], [0.022, -0.018], [0.023, -0.006]], -0.003, 0.003, 0.001);
  g.set(s.worn ? 'plank' : 'polymer', s.gripCol);
  g.extrude([[0.0, -0.004], [-0.046, -0.004], [-0.054, -0.02], [-0.06 - s.gl * 0.13, -s.gl], [-0.014 - s.gl * 0.13, -s.gl - 0.002], [-0.004, -0.03]], -s.w * 1.05, s.w * 1.05, 0.006);
  for (const q of [-1, 1]) screw(g, q * s.w * 1.05, -0.05, -0.036, 0.0035);
  const t = p.slide.set('gunmetal', s.col.map((c) => c * 1.15));
  if (s.round) t.loft([[b, 0.9], [b + 0.004, 1], [f - 0.02, 1], [f, 0.86]].map(([z, k]) => ring(0, (y0 + y1) / 2, z, s.w * k, (s.h / 2) * k, 3.2, 18)));
  else t.extrude([[b, y0], [b, y1 - 0.004], [b + 0.004, y1], [f - 0.004, y1], [f, y1 - 0.005], [f, y0]], -s.w, s.w, 0.0035);
  t.set('gunmetal', [0.08, 0.08, 0.08]);
  for (let i = 0; i < 6; i++) for (const q of [-1, 1]) t.box(q * s.w - 0.0006, y0 + 0.005, b + 0.007 + i * 0.0055, q * s.w + 0.0006, y1 - 0.005, b + 0.0095 + i * 0.0055, 0);
  t.box(s.w - 0.006, y1 - 0.013, 0.028, s.w + 0.0006, y1 + 0.0004, 0.058, 0.0005);
  if (s.worn) t.set('rust', [0.8, 0.7, 0.66]).box(-s.w - 0.0005, y0 + 0.006, 0.06, s.w + 0.0005, y0 + 0.013, 0.09, 0);
  t.set('gunmetal', DARK);
  for (const q of [-1, 1]) t.box(q * 0.005 - 0.0028, y1 - 0.001, b + 0.004, q * 0.005 + 0.0028, y1 + 0.008, b + 0.012, 0.0006);
  t.box(-0.0012, y1 - 0.001, f - 0.014, 0.0012, y1 + 0.008, f - 0.006, 0.0003);
  t.set('plaster', [2, 2, 1.9]);
  t.box(-0.0007, y1 + 0.004, f - 0.0143, 0.0007, y1 + 0.0062, f - 0.0139, 0);
  g.set('gunmetal', [0.2, 0.2, 0.2]);
  const by = y0 + s.h * 0.55;
  g.tube([[f - 0.02, 0.0068], [f + 0.0015, 0.0068], [f + 0.0015, 0.0045], [f - 0.01, 0.0045]], 12, 0, by);
  if (s.sup) {
    g.set('gunmetal', [0.17, 0.17, 0.18]);
    bar(g, 0, by, f + 0.002, f + 0.13, 0.0155, 20);
    g.set('gunmetal', [0.03, 0.03, 0.03]).tube([[f + 0.129, 0.005], [f + 0.1306, 0.005]], 10, 0, by);
  }
  if (s.comp) {
    g.set('gunmetal', DARK).box(-s.w * 0.9, y0 + 0.002, f + 0.001, s.w * 0.9, y1 - 0.002, f + 0.03, 0.003);
    g.set('gunmetal', [0.04, 0.04, 0.04]).box(-0.006, y1 - 0.0025, f + 0.008, 0.006, y1 - 0.0012, f + 0.022, 0);
  }
  const m = p.mag.set('gunmetal', DARK);
  const ext = s.ext ?? 0;
  const L = s.gl + ext;
  m.extrude([[-0.0165, 0.004], [-0.0415, 0.004], [-0.0415 - L * 0.13, -L], [-0.0165 - L * 0.13, -L]], -s.w * 0.72, s.w * 0.72, 0.0015);
  m.set('gunmetal', [0.06, 0.06, 0.06]);
  for (let i = 1; i < 6; i++) for (const q of [-1, 1]) m.box(q * s.w * 0.72 - 0.0004, -L * i * 0.15 - 0.002, -0.031 - L * i * 0.0195, q * s.w * 0.72 + 0.0004, -L * i * 0.15 + 0.002, -0.026 - L * i * 0.0195, 0);
  m.set('gunmetal', DARK);
  m.extrude([[-0.011 - L * 0.13, -L + 0.002], [-0.055 - L * 0.13, -L + 0.004], [-0.057 - L * 0.13, -L - 0.007], [-0.011 - L * 0.13, -L - 0.009]], -s.w * 0.85, s.w * 0.85, 0.002);
  lips(m, 0.0042, -0.029, s.w * 0.72, 0.0125);
  pistolDetail(p, s);
  return p;
}
function revolver(s) {
  const p = { body: new Geo(5000), drum: new Geo(2000) };
  const g = p.body.set('gunmetal', s.col);
  g.extrude([[-0.04, 0.052], [0.068, 0.052], [0.068, 0.06], [-0.032, 0.06]], -0.0095, 0.0095, 0.002);
  g.extrude([[-0.045, 0.05], [-0.022, 0.055], [-0.018, -0.006], [-0.05, 0.002]], -0.011, 0.011, 0.003);
  g.extrude([[-0.03, 0.0], [0.075, 0.0], [0.072, -0.012], [0.0, -0.014], [-0.03, -0.014]], -0.0095, 0.0095, 0.002);
  g.extrude([[0.055, 0.058], [0.075, 0.058], [0.078, -0.01], [0.055, -0.006]], -0.0105, 0.0105, 0.002);
  g.tube([[0.07, 0.0115], [0.21, 0.0105], [0.215, 0.0095], [0.215, 0.006], [0.18, 0.006]], 18, 0, 0.042);
  g.extrude([[0.075, 0.034], [0.21, 0.034], [0.205, 0.02], [0.08, 0.016]], -0.008, 0.008, 0.003);
  g.box(-0.005, 0.051, 0.07, 0.005, 0.0565, 0.212, 0.001);
  g.set('gunmetal', DARK);
  for (const q of [-1, 1]) g.box(q * 0.0046 - 0.0024, 0.058, -0.034, q * 0.0046 + 0.0024, 0.063, -0.024, 0.0006);
  g.extrude([[0.195, 0.056], [0.21, 0.056], [0.209, 0.0625], [0.204, 0.0625]], -0.0011, 0.0011, 0.0003);
  g.extrude([[-0.044, 0.045], [-0.055, 0.0575], [-0.066, 0.059], [-0.06, 0.053], [-0.052, 0.036]], -0.004, 0.004, 0.0015);
  g.extrude([[0.0, -0.013], [0.006, -0.034], [0.02, -0.04], [0.042, -0.037], [0.052, -0.022], [0.053, -0.01], [0.058, -0.01], [0.056, -0.027], [0.044, -0.042], [0.018, -0.0445], [0.001, -0.036], [-0.006, -0.013]], -0.0045, 0.0045, 0.001);
  g.extrude([[0.03, -0.012], [0.026, -0.022], [0.031, -0.033], [0.027, -0.033], [0.02, -0.022], [0.021, -0.012]], -0.003, 0.003, 0.001);
  g.set('plank', s.gripCol);
  g.extrude([[-0.012, -0.012], [-0.045, 0.0], [-0.058, -0.02], [-0.072, -0.085], [-0.066, -0.108], [-0.028, -0.104], [-0.026, -0.07], [-0.014, -0.035]], -0.0135, 0.0135, 0.007);
  const d = p.drum.set('gunmetal', s.col.map((c) => c * 0.92));
  d.tube([[-0.015, 0.0195], [-0.013, 0.021], [0.05, 0.021], [0.052, 0.0195]], 24, 0, 0.028);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    d.set('gunmetal', [0.03, 0.03, 0.03]).tube([[-0.0156, 0.0062], [-0.0148, 0.0062]], 10, DRUM[i][0], DRUM[i][1]);
    d.set('gunmetal', [0.12, 0.12, 0.12]).box(Math.cos(a + 0.52) * 0.0205 - 0.002, 0.026 + Math.sin(a + 0.52) * 0.0205, 0.005, Math.cos(a + 0.52) * 0.0205 + 0.002, 0.03 + Math.sin(a + 0.52) * 0.0205, 0.048, 0.001);
  }
  revolverDetail(p, s);
  return p;
}
function crossbow(s, id) {
  const p = { body: new Geo(6000), string: new Geo(400), arrow: new Geo(800), iron: new Geo(), fold: new Geo() };
  const g = p.body;
  const wood = () => (s.steel ? g.set('gunmetal', s.wood) : g.set('plank', s.wood));
  wood();
  g.extrude([[-0.12, 0.034], [s.len - 0.09, 0.034], [s.len - 0.07, 0.02], [s.len - 0.12, -0.004], [0.1, -0.014], [-0.03, -0.018], [-0.12, -0.012], [-0.3, -0.07], [-0.36, -0.078], [-0.36, 0.034], [-0.2, 0.032]], -s.w * 0.85, s.w * 0.85, 0.007);
  g.extrude([[-0.022, -0.01], [-0.078, -0.01], [-0.088, -0.03], [-0.108, -0.118], [-0.066, -0.13], [-0.045, -0.075]], -0.0135, 0.0135, 0.006);
  g.set('leather', [0.18, 0.18, 0.18]).extrude([[-0.358, -0.08], [-0.358, 0.036], [-0.374, 0.032], [-0.376, -0.076]], -0.0185, 0.0185, 0.005);
  g.set('gunmetal', s.col);
  for (const q of [-1, 1]) g.box(q * 0.008 - 0.004, 0.034, -0.06, q * 0.008 + 0.004, 0.042, s.len - 0.09, 0.0015);
  g.box(-0.018, 0.03, -0.1, 0.018, 0.052, -0.02, 0.004);
  g.extrude([[-0.02, -0.014], [-0.01, -0.048], [0.05, -0.048], [0.062, -0.014], [0.067, -0.014], [0.053, -0.053], [-0.012, -0.053], [-0.026, -0.014]], -0.0045, 0.0045, 0.001);
  g.extrude([[0.018, -0.014], [0.015, -0.028], [0.022, -0.04], [0.018, -0.041], [0.009, -0.028], [0.009, -0.014]], -0.003, 0.003, 0.001);
  const z = s.len - 0.1;
  g.box(-0.03, 0.006, z - 0.02, 0.03, 0.036, z + 0.02, 0.005);
  g.set(s.steel ? 'gunmetal' : 'polymer', s.steel ? STEEL : [0.16, 0.16, 0.17]);
  for (const q of [-1, 1]) g.loft([[0.02, 0], [s.wing * 0.4, 0.016], [s.wing * 0.8, -0.012], [s.wing, -0.05]].map(([x, d], i) => ring(0, 0, 0, 0.015 - i * 0.0022, 0.006 - i * 0.0007, 3, 10).map(([a, b]) => [q * x, 0.022 + a, z + d + b])));
  if (s.steel) for (const q of [-1, 1]) g.loft([-0.005, 0.005].map((e) => ring(0, 0, 0, 0.024, 0.024, 2, 18).map(([a, b]) => [q * s.wing + a, 0.022 + e, z - 0.055 + b])));
  g.tube([[z + 0.03, 0.004], [z + 0.07, 0.004]], 8, -0.018, 0.0);
  g.tube([[z + 0.03, 0.004], [z + 0.07, 0.004]], 8, 0.018, 0.0);
  rail(g, 0.052, -0.095, -0.025);
  irons(g, 0.058, -0.07, z - 0.03, false, p);
  for (const q of [-1, 1]) g.box(q * 0.0085 - 0.002, 0.034, z - 0.036, q * 0.0085 + 0.002, 0.064, z - 0.024, 0.0008);
  p.string.set('cloth', [0.7, 0.68, 0.6]).tube([[0, 0.0016], [1, 0.0016]], 6, 0, 0);
  arrow(p.arrow, 0.042, 0.06, z + 0.09, s.steel);
  crossDetail(p, s);
  goldParts(p, s, id);
  return p;
}
function arrow(g, y, z0, z1, steel) {
  g.set(steel ? 'gunmetal' : 'plank', steel ? [0.3, 0.3, 0.32] : [1, 0.75, 0.5]).tube([[z0, 0.0038], [z1 - 0.03, 0.0038]], 8, 0, y);
  g.set('gunmetal', STEEL).tube([[z1 - 0.032, 0.0055], [z1 - 0.02, 0.0065], [z1, 0.0006]], 8, 0, y);
  g.set('polymer', [1.2, 0.2, 0.15]);
  for (const [a, b] of [[0, 1], [0.87, -0.5], [-0.87, -0.5]]) g.box(Math.min(0, a * 0.012) - 0.0006, y + Math.min(0, b * 0.012) - 0.0006, z0 + 0.008, Math.max(0, a * 0.012) + 0.0006, y + Math.max(0, b * 0.012) + 0.0006, z0 + 0.05, 0);
}
export const ROUNDS = { '9mm': [0.005, 0.019, 0, 0.0045, 0.0297], 45: [0.006, 0.0228, 0, 0.0057, 0.0324], 556: [0.0048, 0.0447, 0.0032, 0.0028, 0.0574], 762: [0.0057, 0.0387, 0.0043, 0.0039, 0.056], 308: [0.006, 0.0512, 0.0043, 0.0039, 0.0711] };
export function loadGeo() {
  const out = { shell: shellGeo(), round: new Geo(300), grenade: new Geo(500), arrow: new Geo(500) };
  out.round.set('gunmetal', [2, 1.5, 0.7]).tube([[-0.002, 0.0062], [0.0, 0.0066], [0.003, 0.0058], [0.028, 0.0056]], 10, 0, 0);
  out.round.set('gunmetal', [1.4, 0.75, 0.45]).tube([[0.028, 0.0054], [0.038, 0.0045], [0.043, 0.0015]], 10, 0, 0);
  out.grenade.set('gunmetal', [1.6, 1.3, 0.7]).tube([[-0.01, 0.0195], [-0.006, 0.0205], [0.03, 0.0195]], 16, 0, 0);
  out.grenade.set('polymer', [0.45, 0.5, 0.3]).tube([[0.03, 0.019], [0.06, 0.019], [0.082, 0.013], [0.09, 0.004]], 16, 0, 0);
  arrow(out.arrow, 0, -0.06, 0.3, false);
  for (const [cal, [r, l, neck, b, all]] of Object.entries(ROUNDS)) {
    const g = (out[cal] = new Geo(500)).set('gunmetal', [1.9, 1.42, 0.66]);
    g.tube([[0, r * 0.92], [0.0008, r], [0.002, r], [0.0026, r * 0.86], [0.0036, r * 0.97], ...(neck ? [[l * 0.76, r * 0.93], [l * 0.87, neck]] : []), [l, neck || r * 0.96]], 12, 0, 0);
    g.set('gunmetal', [1.35, 0.74, 0.44]).tube([[l - 0.0005, b], [l + (all - l) * 0.45, b * 0.86], [all - 0.001, b * (neck ? 0.3 : 0.55)], [all, b * 0.12]], 12, 0, 0);
  }
  return out;
}
export const DOT_Y = 0.036;
export const SCOPE_Y = 0.04;
export function attGeo() {
  const o = Object.fromEntries(['att_reddot', 'att_scope', 'att_laser', 'att_suppressor', 'att_brake', 'att_grip', 'att_magext', 'att_light'].map((k) => [k, new Geo(3000)]));
  {
    const g = o.att_reddot.set('gunmetal', [0.24, 0.24, 0.25]);
    const Y = DOT_Y;
    const tube = (list, flip) => g.loft(list.map(([z, r]) => ring(0, Y, z - 0.03, r, r, 2, 24)), { cap: false, flip });
    tube([[-0.005, 0.0192], [-0.005, 0.0212], [-0.003, 0.0222], [0.008, 0.0222], [0.01, 0.0208], [0.05, 0.0208], [0.052, 0.0225], [0.066, 0.0225], [0.068, 0.021], [0.068, 0.0192]]);
    g.set('gunmetal', [0.1, 0.1, 0.1]);
    tube([[-0.005, 0.0192], [0.068, 0.0192]], true);
    g.set('gunmetal', [0.24, 0.24, 0.25]);
    g.box(-0.013, 0, -0.025, 0.013, Y - 0.018, 0.028, 0.003);
    g.box(0.0185, Y - 0.009, -0.012, 0.03, Y + 0.009, 0.006, 0.004);
    g.box(-0.007, Y + 0.018, -0.01, 0.007, Y + 0.029, 0.006, 0.004);
  }
  scope(o.att_scope, SCOPE_Y, -0.13);
  o.att_scope.set('gunmetal', BLACK).box(-0.012, 0, -0.07, 0.012, 0.012, 0.05, 0.002);
  o.att_laser.set('polymer', DARK).box(-0.011, -0.022, -0.03, 0.011, 0, 0.03, 0.004);
  o.att_laser.set('polymer', [2.4, 0.15, 0.1]).tube([[0.03, 0.004], [0.032, 0.004]], 10, 0, -0.011);
  bar(o.att_suppressor.set('gunmetal', [0.17, 0.17, 0.18]), 0, 0, -0.01, 0.16, 0.0185, 22);
  o.att_suppressor.set('gunmetal', [0.03, 0.03, 0.03]).tube([[0.159, 0.006], [0.1606, 0.006]], 12, 0, 0);
  muzzle(o.att_brake, { bz: -0.005, by: 0, br: 0.0105, muzzle: 'brake' });
  grip(o.att_grip, 0, 0);
  o.att_magext.set('polymer', [0.26, 0.26, 0.28]).loft([[0, 1], [-0.035, 1], [-0.037, 1.08], [-0.044, 1.08]].map(([y, k]) => flatRing(0, y, 0, 0.0135 * k, 0.032 * k, 5, 18)));
  o.att_light.set('gunmetal', [0.2, 0.2, 0.2]).tube([[-0.05, 0.0105], [0.015, 0.0105], [0.025, 0.0145], [0.045, 0.0145]], 16, 0, 0);
  o.att_light.set('plaster', [2.4, 2.4, 2.1]).tube([[0.044, 0.012], [0.0455, 0.012]], 14, 0, 0);
  return o;
}
export function throwGeo() {
  const o = Object.fromEntries(['frag', 'smoke', 'flash', 'molotov', 'grenade', 'decoy'].map((k) => [k, new Geo(1200)]));
  const pin = (g, y) => {
    g.set('gunmetal', STEEL).box(-0.008, y, -0.008, 0.008, y + 0.016, 0.008, 0.002);
    g.extrude([[0.006, y + 0.016], [0.02, y + 0.012], [0.03, y - 0.05], [0.026, y - 0.05], [0.015, y + 0.006], [0.006, y + 0.008]], -0.006, 0.006, 0.001);
  };
  o.frag.set('polymer', [0.42, 0.48, 0.28]).loft([[-0.045, 0.3], [-0.035, 0.75], [-0.01, 1], [0.015, 0.95], [0.035, 0.6], [0.042, 0.35]].map(([y, k]) => flatRing(0, y, 0, 0.032 * k, 0.032 * k, 2, 16)));
  pin(o.frag, 0.04);
  const tin = (g, col, r, h, band) => {
    g.set('gunmetal', col).loft([[-h, 0.93], [-h + 0.003, 1], [h - 0.003, 1], [h, 0.93]].map(([y, k]) => flatRing(0, y, 0, r * k, r * k, 2, 18)));
    if (band) g.set('polymer', band).loft([[-0.008, 1.02], [0.012, 1.02]].map(([y, k]) => flatRing(0, y, 0, r * k, r * k, 2, 18)), { cap: false });
  };
  tin(o.smoke, [0.42, 0.45, 0.4], 0.029, 0.062, [1.6, 1.6, 1.6]);
  pin(o.smoke, 0.06);
  tin(o.flash, [0.24, 0.25, 0.26], 0.024, 0.06, [0.5, 1, 1.8]);
  pin(o.flash, 0.058);
  o.molotov.set('gunmetal', [0.35, 0.55, 0.3]).loft([[-0.09, 0.95], [-0.085, 1], [0.02, 1], [0.05, 0.6], [0.07, 0.36], [0.12, 0.34]].map(([y, k]) => flatRing(0, y, 0, 0.034 * k, 0.034 * k, 2, 16)));
  o.molotov.set('cloth', [1.4, 1.3, 1.1]).loft([[0.11, 0.013], [0.14, 0.016], [0.17, 0.006]].map(([y, r]) => flatRing(0.004, y, 0, r, r * 0.7, 2, 8)));
  o.grenade = loadGeo().grenade;
  decoyDoll(o.decoy);
  return o;
}
const MAKE = { long: longGun, pistol: pistolGun, dual: pistolGun, ray: rayGun, revolver, cross: crossbow };
export function buildGun(id, models) {
  const out = bareGun(id, models);
  if (GUNS[id].parts.includes('ext')) out.ext = [{ tex: 'mats', geo: extGeo(id, out.mag) }];
  return out;
}
function extGeo(id, mag) {
  const g = new Geo(800).set('polymer', [0.26, 0.26, 0.28]);
  const s = SPECS[id];
  if (!mag) {
    const z = (s.mag?.len ?? 0.688) - 0.004;
    const end = Math.min(z + 0.09, GUNS[id].tip[2] - 0.01);
    return g.tube([[z - 0.004, 0.0135], [z - 0.004, 0.0164], [z + 0.008, 0.0164], [z + 0.009, 0.0138], [end - 0.012, 0.0138], [end - 0.011, 0.0152], [end - 0.002, 0.0152], [end, 0.012]], 16, 0, 0.004), g;
  }
  if (s.mag?.kind === 'drum') {
    const [y, r] = [-0.03 - s.mag.d * 0.75, s.mag.d];
    g.loft([[-0.0165, 1.1], [-0.014, 1.15], [0.014, 1.15], [0.0165, 1.1]].map(([x, k]) => ring(0, 0, 0, r * k, r * k, 2, 28).map(([a, b]) => [x, y + a, s.mag.z + b])));
    return g;
  }
  const V = mag.flatMap(({ geo }) => Array.from({ length: geo.n }, (_, i) => geo.f.subarray(i * 8, i * 8 + 3)));
  const low = Math.min(...V.map((v) => v[1]));
  const cut = (y) => {
    const L = V.filter((v) => Math.abs(v[1] - y) < 0.0065);
    const z = L.map((v) => v[2]);
    return { z: (Math.min(...z) + Math.max(...z)) / 2, d: (Math.max(...z) - Math.min(...z)) / 2, w: Math.max(...L.map((v) => Math.abs(v[0]))) };
  };
  const a = cut(low + 0.003);
  const lean = s.mag?.bend ? (2 * s.mag.bend) / s.mag.len : WEAPONS[id].type === 'pistol' ? -0.13 : 0;
  g.loft([[0.004, 1.05], [-0.004, 1.05], [-0.006, 0.98], [-0.034, 0.98], [-0.036, 1.08], [-0.044, 1.08]].map(([d, k]) => flatRing(0, low + d, a.z - d * lean, a.w * k, a.d * k, 5, 18)));
  return g;
}
function bareGun(id, models) {
  const s = SPECS[id];
  const own = (p) => Object.fromEntries(Object.entries(p).map(([k, g]) => [k, [{ tex: 'mats', geo: g }]]));
  if (s.own !== 'model') return own(MAKE[s.own](s, id));
  if (s.family === 'rifle') return own(rifle());
  if (s.family === 'smg') return own(smg());
  if (s.family === 'shotgun') return own(shotgun());
  if (s.family === 'pistol') {
    if (!models) {
      const p = { body: new Geo(), slide: new Geo(), mag: new Geo() };
      p.body.set('polymer', DARK).extrude([[-0.02, 0.012], [0.1, 0.012], [0.1, 0.0], [0.02, -0.02], [0.0, -0.08], [-0.05, -0.08], [-0.035, 0.0]], -0.014, 0.014);
      p.slide.set('gunmetal', [0.4, 0.4, 0.42]).box(-0.013, 0.012, -0.05, 0.013, 0.042, 0.16);
      p.mag.set('gunmetal', DARK).box(-0.01, -0.085, -0.045, 0.01, -0.075, -0.01);
      return own(p);
    }
    const P = [0, -0.03, -0.015];
    return {
      body: [{ tex: 'guns', geo: moved(models.pistol, P) }],
      slide: [{ tex: 'guns', geo: moved(models['pistol.slide'], P) }],
      mag: [{ tex: 'guns', geo: moved(models['pistol.mag'], [0, -0.03, 0.083]) }],
    };
  }
  const extra = new Geo(4000);
  const glass = new Geo(4000);
  const gold = s.sup && Geo.lod <= 1;
  const hang = new Geo(2000);
  if (gold) mistGun(extra, hang);
  else if (s.sup) {
    bar(extra.set('gunmetal', [0.5, 0.52, 0.55]), 0, 0.022, 0.8, 1.0, 0.021, 22);
    extra.set('gunmetal', [0.03, 0.03, 0.03]).tube([[0.999, 0.006], [1.0006, 0.006]], 12, 0, 0.022);
  }
  if (!models) {
    const p = { body: new Geo(), bolt: new Geo(), mag: new Geo() };
    p.body.set('plank', [0.9, 0.6, 0.42]).extrude([[-0.31, 0.0], [-0.31, -0.14], [-0.08, -0.05], [0.4, -0.02], [0.8, 0.0], [0.8, 0.03], [0.0, 0.03]], -0.02, 0.02);
    p.body.set('gunmetal', DARK).tube([[0.4, 0.012], [0.92, 0.01]], 8, 0, 0.022);
    scope(glass, 0.088, -0.02);
    p.bolt.set('gunmetal', [0.6, 0.6, 0.6]).box(0.01, 0.0, 0.085, 0.045, 0.02, 0.1);
    p.mag.set('gunmetal', DARK).box(-0.0135, -0.082, 0.082, 0.0135, -0.03, 0.16);
    const out = own({ ...p, glass });
    if (s.sup) {
      out.body.push({ tex: 'mats', geo: extra });
      out.charm = [{ tex: 'mats', geo: hang }];
    }
    return out;
  }
  const S = [0, -0.03, 0.32];
  scope(glass, 0.088, -0.02);
  if (gold) scopeTrim(glass, 0.088, -0.02);
  extra.set('gunmetal', BLACK);
  extra.box(-0.012, 0.03, 0.045, 0.012, 0.047, 0.165, 0.003);
  const [mag, rest] = split(models.sniper, SNIPER_MAG);
  if (gold) {
    const paint = (from, mat, col) => ({ tex: 'mats', geo: repaint(moved(from, S, col), mat) });
    extra.set('gunmetal', [0.05, 0.05, 0.05]).box(-0.008, -0.034, 0.084, 0.008, -0.028, 0.154);
    return {
      body: [paint(rest, 'plaster', [1.62, 1.62, 1.58]), paint(models['sniper.wrap'], 'cloth', [0.95, 0.07, 0.09]), { tex: 'mats', geo: extra }],
      bolt: [paint(models['sniper.bolt'], 'gilt', [1.75, 1.22, 0.36])],
      mag: [paint(mag, 'gilt', [1.15, 0.72, 0.2])],
      charm: [{ tex: 'mats', geo: hang }],
      glass: [{ tex: 'mats', geo: glass }],
    };
  }
  extra.set('gunmetal', [0.05, 0.05, 0.05]);
  extra.box(-0.008, -0.034, 0.084, 0.008, -0.028, 0.154);
  return {
    body: [{ tex: 'guns', geo: moved(rest, S) }, { tex: 'guns', geo: moved(models['sniper.wrap'], S) }, { tex: 'mats', geo: extra }],
    bolt: [{ tex: 'guns', geo: moved(models['sniper.bolt'], S) }],
    mag: [{ tex: 'guns', geo: moved(mag, S) }],
    glass: [{ tex: 'mats', geo: glass }],
  };
}
export const GUN_IDS = Object.keys(GUNS);
export function fist(g, r = 0.021, trigger = false, col = [0.21, 0.2, 0.17], palm = [0.17, 0.165, 0.155]) {
  const R = r + 0.0095;
  const arc = (y, a0, a1, n, rad, k = 1, drop = 0) => {
    const rings = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = a0 + (a1 - a0) * t;
      const knuckle = 1 + 0.1 * Math.cos(t * Math.PI * 4.2);
      const q = rad * knuckle * (1 - 0.22 * t) * (i === n ? 0.55 : 1);
      const d = [Math.sin(a), -Math.cos(a)];
      rings.push(ring(0, 0, 0, q, q * 1.02, 2.3, 9).map(([u, v]) => [d[0] * (R * k + u), y + v - drop * t, d[1] * (R * k + u)]));
    }
    g.loft(rings);
  };
  for (let i = 0; i < 4; i++) {
    const y = 0.031 - i * 0.0205;
    g.set('cloth', col);
    if (i === 0 && trigger) {
      const rings = [];
      for (let j = 0; j <= 7; j++) {
        const t = j / 7;
        rings.push(ring(0, 0, 0, 0.0092 * (1 - 0.25 * t) * (j === 7 ? 0.5 : 1), 0.0096 * (1 - 0.2 * t) * (j === 7 ? 0.5 : 1), 2.3, 9).map(([u, v]) => [0.0 + t * 0.074 - 0.004, y + 0.006 + v + t * 0.012, -R * 0.98 + u - 0.001 + t * 0.011]));
      }
      g.loft(rings);
    } else arc(y, 0.75, 3.75 - i * 0.12, 11, 0.0098 - (i === 3 ? 0.0012 : 0));
    g.set('polymer', [0.2, 0.2, 0.2]);
    const a = 0.62;
    g.loft([-1, 0, 1].map((k) => ring(0, 0, 0, 0.0065 * (1 - Math.abs(k) * 0.4), 0.0088, 2.6, 8).map(([u, v]) => [Math.sin(a + k * 0.22) * (R + 0.0085 + u * 0.6), y + v, -Math.cos(a + k * 0.22) * (R + 0.0085 + u * 0.6)])));
  }
  g.set('leather', palm);
  g.loft([[-0.05, 0.62], [-0.04, 0.95], [-0.01, 1.05], [0.024, 1.02], [0.04, 0.85], [0.046, 0.5]].map(([y, k]) => ring(0, 0, 0, 0.03 * k, 0.0165 * k, 2.7, 16).map(([a, b]) => {
    const c = Math.cos(0.42);
    const s = Math.sin(0.42);
    return [0.01 + a * c - b * s, y, -R - 0.007 + a * s + b * c];
  })));
  g.set('cloth', col);
  arc(0.024, -0.3, -2.55, 9, 0.0112, 1.0, 0.002);
}
export function sleeve(g, mat, col, len = 0.42) {
  const rings = [];
  const n = 18;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const fold = 1 + 0.045 * Math.sin(t * 34) + 0.03 * Math.sin(t * 57 + 1);
    const r = (0.031 + 0.021 * Math.min(1, t * 1.5)) * fold;
    rings.push(ring(0, -0.012 * t, -0.052 - t * len, r, r * 0.94, 2.1, 16, 0).map(([x, y, z], j) => [x * (1 + 0.03 * Math.sin(j * 2.1 + t * 21)), y, z]));
  }
  g.set(mat, col);
  g.loft(rings);
  g.loft([[-0.046, 0.032], [-0.048, 0.0345], [-0.062, 0.0345], [-0.066, 0.033]].map(([z, r]) => ring(0, 0, z, r, r * 0.95, 2.1, 16)));
  g.set('cloth', [0.19, 0.18, 0.155]);
  g.loft([[0.035, 0.014], [0.022, 0.021], [-0.004, 0.0245], [-0.014, 0.0255], [-0.034, 0.027], [-0.05, 0.029]].map(([z, r]) => ring(0, 0, z, r * 1.08, r * 0.9, 2.4, 14)));
  g.set('leather', [0.16, 0.16, 0.16]);
  g.loft([[-0.022, 0.0275], [-0.024, 0.029], [-0.036, 0.0298], [-0.038, 0.0285]].map(([z, r]) => ring(0, 0, z, r * 1.07, r * 0.92, 2.4, 14)));
}
export { GUNTEX, TAN };
