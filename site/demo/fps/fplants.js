
import { Geo, LEAF, WHITE, norm, ring } from './fshape.js';
import { ROCK } from './fsolid.js';
import { DOOR_PROPS, doorGeo } from './fdoor.js';
import { MATS } from './fshape.js';
function rand(seed) {
  let s = seed * 7919 + 13;
  return (a = 0, b = 1) => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return a + (s / 0x7fffffff) * (b - a);
  };
}
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
function card(g, layer, a, up, side, { n = [0, 1, 0], wind = 0, k0 = 0.6, k1 = 1, bend = 0, steps = 1, u0 = 0, u1 = 1 } = {}) {
  g.mat = layer;
  let p = a;
  let v = 1;
  for (let i = 0; i < steps; i++) {
    const d = [up[0] / steps, up[1] / steps - bend * (i + 0.5) / steps, up[2] / steps];
    const q = add(p, d);
    const w = 1 - (i + 1) / steps;
    const P = [[add(p, side, -1), u0, v], [add(p, side), u1, v], [add(q, side), u1, w], [add(q, side, -1), u0, w]];
    for (const j of [0, 1, 2, 0, 2, 3]) {
      const [pt, u, vv] = P[j];
      g.wind = wind * (1 - vv);
      g.vert(pt, norm(add(n, add(pt, a, -1), 0.25)), u, vv, k0 + (k1 - k0) * (1 - vv));
    }
    p = q;
    v = w;
  }
  g.wind = 0;
}
function planes(g, layer, w, h, y0, n, r, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI + r(-0.15, 0.15);
    const s = [Math.cos(a), 0, Math.sin(a)];
    const off = o.off ? [s[2] * r(-o.off, o.off), 0, -s[0] * r(-o.off, o.off)] : [0, 0, 0];
    card(g, Array.isArray(layer) ? layer[i % layer.length] : layer, [off[0], y0, off[2]], [off[0] * 0.6, h * r(1 - (o.vary ?? 0), 1), off[2] * 0.6], s.map((v) => (v * w) / 2), { n: o.n ?? [0, 0.8, 0], ...o });
  }
}
function trunk(g, mat, list, sides, r) {
  g.set(mat);
  const phase = r(0, 6);
  g.loft(list.map(([x, y, z, rad]) => ring(0, 0, 0, rad, rad, 2, sides, phase).map(([a, b], i) => [x + a * (1 + 0.1 * Math.sin(i * 2.4 + y)), y, z + b])), { cap: false });
}
function conifer(seed, { h, low, len, layers, step, droop, bark, far, farY }) {
  const r = rand(seed);
  const o = { solid: new Geo(), leaf: new Geo(4000), farSolid: new Geo(), farLeaf: new Geo() };
  const bx = r(-0.12, 0.12);
  const at = (y) => [bx * Math.sin((y / h) * 3), y, bx * Math.sin((y / h) * 2.2)];
  trunk(o.solid, bark, [[0, -0.05, 0, 0.36], [0, 0.25, 0, 0.27], [...at(h * 0.3), 0.22], [...at(h * 0.65), 0.13], [...at(h * 0.98), 0.02]], 10, r);
  trunk(o.farSolid, bark, [[0, -0.05, 0, 0.27], [...at(h * 0.85), 0.05]], 5, r);
  o.solid.set(bark, [0.75, 0.72, 0.7]);
  for (let i = 0; i < 7; i++) {
    const a = r(0, 6.28);
    const y = r(1.5, low + 0.6);
    const l = r(0.3, 0.9);
    const d = [Math.cos(a), r(-0.25, 0.2), Math.sin(a)];
    const p = add(at(y), d, 0.15);
    o.solid.loft([0, 1].map((t) => ring(0, 0, 0, 0.025 * (1.1 - t), 0.025 * (1.1 - t), 2, 4).map(([u, v]) => add(add(p, d, l * t), [-d[2] * u, v, d[0] * u]))), { cap: false });
  }
  let turn = r(0, 6);
  for (let y = low; y < h - 0.35; y += step * (1.15 - 0.55 * (y / h))) {
    const t = (y - low) / (h - low);
    const L = (len * (1 - t) ** 0.8 + 0.28) * r(0.82, 1.12);
    const n = t > 0.8 ? 4 : 6;
    turn += 1.1;
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2 + r(-0.25, 0.25);
      const d = [Math.cos(a), 0, Math.sin(a)];
      const up = 0.5 * t * L + (droop < 0 ? -droop * L : 0.1 * L);
      const l = L * r(0.8, 1.1);
      if (l > 1.25) {
        const nd = [-d[2], 0, d[0]];
        const from = add(at(y), d, 0.1);
        for (const [f, sd, k] of [[0.22, 1, 0.55], [0.34, -1, 0.55], [0.5, 1, 0.5], [0.62, -1, 0.46], [0.7, 0, 0.42]]) {
          const q = [from[0] + d[0] * l * f, from[1] + up * f - Math.max(0, droop) * l * f * f * 0.5, from[2] + d[2] * l * f];
          const e = norm([d[0] + nd[0] * sd * 0.85, 0, d[2] + nd[2] * sd * 0.85]);
          const m = l * k * r(0.85, 1.15);
          card(o.leaf, layers[Math.floor(r(0, layers.length))], q, [e[0] * m, up * 0.3 - droop * m * 0.25, e[2] * m], [-e[2] * m * 0.34, r(-0.12, 0.12) * m, e[0] * m * 0.34], { n: [d[0] * 0.5 + r(-0.3, 0.3), 0.8, d[2] * 0.5 + r(-0.3, 0.3)], wind: 0.5, k0: 0.5 + f * 0.45, k1: 0.75 + f * 0.45 });
        }
        continue;
      }
      card(o.leaf, layers[Math.floor(r(0, layers.length))], add(at(y), d, 0.05), [d[0] * l, up, d[2] * l], [-d[2] * l * 0.36, r(-0.1, 0.1) * l, d[0] * l * 0.36], { n: [d[0] * 0.5, 0.75, d[2] * 0.5], wind: 0.5, k0: 0.5, k1: 1.08, bend: Math.max(0, droop) * l * (1 - t * 0.6), steps: 2 });
    }
  }
  card(o.leaf, layers[0], [...at(h - 1.1)], [0, 1.25, 0], [0.3, 0, 0], { n: [0, 0.5, 0.4], wind: 0.4, k0: 0.8 });
  card(o.leaf, layers[0], [...at(h - 1.1)], [0, 1.25, 0], [0, 0, 0.3], { n: [0.4, 0.5, 0], wind: 0.4, k0: 0.8 });
  planes(o.farLeaf, far, len * 2.05, h - farY + 0.1, farY, 3, r, { n: [0, 0.7, 0], k0: 0.62, k1: 1.05 });
  return o;
}
function broadleaf(seed, h, wide) {
  const r = rand(seed);
  const o = { solid: new Geo(), leaf: new Geo(4000), farSolid: new Geo(), farLeaf: new Geo() };
  const lean = [r(-0.3, 0.3), r(-0.3, 0.3)];
  const fork = h * 0.42;
  trunk(o.solid, 'bark2', [[0, -0.05, 0, 0.4], [0, 0.3, 0, 0.27], [lean[0] * 0.4, fork * 0.55, lean[1] * 0.4, 0.23], [lean[0], fork, lean[1], 0.19]], 10, r);
  trunk(o.farSolid, 'bark2', [[0, -0.05, 0, 0.28], [lean[0], fork * 1.3, lean[1], 0.12]], 5, r);
  const c = [lean[0], h * 0.68, lean[1]];
  const R = [wide, h * 0.32, wide];
  const N = 44;
  const lobes = Array.from({ length: 6 }, (_, i) => {
    const a = i * 1.05 + r(-0.3, 0.3);
    const k = i === 5 ? 0.1 : r(0.4, 0.75);
    return [Math.cos(a) * wide * k, r(-0.18, 0.12) * h + (i === 5 ? h * 0.17 : 0), Math.sin(a) * wide * k, r(0.5, 0.72)];
  });
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + 0.5) / N * 1.75;
    const a = i * 2.39996 + r(-0.3, 0.3);
    const s = Math.sqrt(Math.max(0, 1 - y * y));
    const d = [Math.cos(a) * s, y, Math.sin(a) * s];
    const b = lobes[i % 6];
    const p = [c[0] + b[0] + d[0] * R[0] * b[3] * 0.8, c[1] + b[1] + d[1] * R[1] * b[3], c[2] + b[2] + d[2] * R[2] * b[3] * 0.8];
    if (i % 5 === 2) trunk(o.solid, 'bark2', [[lean[0], fork - 0.15, lean[1], 0.12], [(lean[0] + p[0]) / 2, (fork + p[1]) / 2 + 0.25, (lean[1] + p[2]) / 2, 0.07], [...p, 0.02]], 6, r);
    const size = r(1.1, 2.1) * (wide / 2.4);
    const t = r(0, 6.28);
    const e1 = norm([d[1] + 0.2, -d[0], r(-0.4, 0.4)]);
    const e2 = norm([d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]]);
    const U = [0, 1, 2].map((j) => e1[j] * Math.cos(t) + e2[j] * Math.sin(t));
    const S = [0, 1, 2].map((j) => -e1[j] * Math.sin(t) + e2[j] * Math.cos(t));
    const k = 0.62 + 0.42 * (y + 0.75) / 1.75;
    card(o.leaf, i % 2 ? LEAF.leaf1 : LEAF.leaf2, add(p, U, -size / 2), U.map((v) => v * size), S.map((v) => (v * size * 0.45)), { n: [d[0], d[1] + 0.35, d[2]], wind: 0.5, k0: k, k1: k });
  }
  planes(o.farLeaf, LEAF.oak, wide * 2.3, h * 0.82, h * 0.2, 3, r, { n: [0, 0.7, 0], k0: 0.75, k1: 1.05 });
  return o;
}
function bush(seed, layer) {
  const r = rand(seed);
  const o = { leaf: new Geo(), farLeaf: new Geo() };
  planes(o.leaf, layer, 1.5, 1.42, -0.03, 6, r, { off: 0.28, vary: 0.15, wind: 0.6, k0: 0.45, k1: 1.1 });
  planes(o.leaf, layer, 1.2, 0.95, -0.03, 4, r, { off: 0.4, vary: 0.2, wind: 0.5, k0: 0.4, k1: 0.9 });
  planes(o.farLeaf, layer, 1.45, 1.36, -0.03, 3, r, { k0: 0.5 });
  return o;
}
function grass(seed, layers, w, h, n) {
  const r = rand(seed);
  const o = { leaf: new Geo() };
  planes(o.leaf, layers, w, h, -0.015, n, r, { off: w * 0.35, vary: 0.35, wind: 0.75, k0: 0.55, k1: 1.15, n: [0, 1.6, 0] });
  return o;
}
const ROCK_UP = [-0.12, 0.55, 1.08, 1.5, 1.78];
function rock(seed, tilt) {
  const r = rand(seed);
  const g = new Geo().set('rock');
  const N = 7;
  const edge = Array.from({ length: N }, () => r(0.92, 1.12));
  const turn = r(0, 6);
  const rings = ROCK_UP.map((y, j) => {
    const q = ROCK.r * Math.cos(Math.asin(Math.max(0, y) / ROCK.top)) ** ROCK.sharp;
    return Array.from({ length: N }, (_, i) => {
      const t = turn + ((i + r(-0.16, 0.16)) / N) * Math.PI * 2;
      const k = q * edge[i] * r(0.95, 1.05);
      const h = y + (j ? r(-0.09, 0.09) : 0);
      return [Math.cos(t) * k + h * tilt[0], h, Math.sin(t) * k + h * tilt[1]];
    });
  });
  const face = (p, q, s) => {
    const u = [0, 1, 2].map((i) => q[i] - p[i]);
    const v = [0, 1, 2].map((i) => s[i] - p[i]);
    const n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
    g.tri(p, q, s, [p, q, s].map((w) => [(w[0] + w[2]) * 0.6, -w[1] * 0.6]), n);
  };
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < N; i++) {
    const k = (i + 1) % N;
    face(rings[j][i], rings[j + 1][i], rings[j + 1][k]);
    face(rings[j][i], rings[j + 1][k], rings[j][k]);
  }
  const last = rings.at(-1);
  const top = [ROCK.top * tilt[0] + 0.03, ROCK.top - 0.01, ROCK.top * tilt[1] - 0.02];
  for (let i = 0; i < N; i++) face(last[i], top, last[(i + 1) % N]);
  return { solid: g, nearD: 60 };
}
function bag(g, x, y, z, l, h, w, turn, r, n) {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const list = n > 6 ? [[-1, 0.12, 0.8], [-0.94, 0.4, 0.88], [-0.78, 0.72, 0.95], [-0.4, 0.96, 1], [0.05, 1, 1.01], [0.45, 0.95, 1], [0.8, 0.7, 0.95], [0.95, 0.38, 0.88], [1, 0.12, 0.8]] : [[-1, 0.3, 0.85], [-0.6, 0.95, 1], [0.6, 0.95, 1], [1, 0.3, 0.85]];
  const lump = r(0, 6);
  const rings = list.map(([t, kh, kw]) => ring(0, 0, 0, (w * kw) / 2, (h * kh) / 2, 3, n).map(([a, b]) => {
    const q = b * (1 + 0.07 * Math.sin(a * 22 + t * 5 + lump));
    return [x + (t * l * c) / 2 - a * s, y + h / 2 + q - (b > 0 ? 0 : 0.004), z + (t * l * s) / 2 + a * c];
  }));
  const q = r(0.72, 1.05);
  g.set('sack', [q * 1.5, q * 1.36, q * 1.08], y < 0.1 ? 0.7 : 0.9);
  g.loft(rings);
}
function sandbags(seed) {
  const make = (n) => {
    const r = rand(seed);
    const g = new Geo(6000);
    for (let L = 0; L < 6; L++) for (const z of L === 5 ? [0] : [-0.25, 0.25]) for (let i = 0; i < 2; i++) bag(g, -0.26 + i * 0.52 + (L % 2 ? 0.08 : -0.08) + r(-0.03, 0.03), L * 0.156, z + r(-0.03, 0.03), 0.6, 0.19, 0.46, r(-0.12, 0.12), r, n);
    return g;
  };
  return { solid: make(10), farSolid: make(6), nearD: 16 };
}
function barrel(mat, col) {
  const up = [[0, 0.29], [0.02, 0.3], [0.03, 0.29], [0.28, 0.288], [0.3, 0.302], [0.32, 0.288], [0.57, 0.288], [0.59, 0.302], [0.61, 0.288], [0.86, 0.29], [0.88, 0.3], [0.9, 0.29], [0.9, 0.27], [0.88, 0.265]];
  const make = (list, n) => {
    const g = new Geo().set(mat, col);
    g.loft(list.map(([y, q]) => ring(0, 0, 0, q, q, 2, n).map(([a, b]) => [a, y, b])));
    return g;
  };
  return { solid: make(up, 20), farSolid: make([up[0], up[11]], 10), nearD: 14 };
}
function crates(models) {
  const g = new Geo(60000);
  if (!models?.crate) {
    g.set('plank').box(-0.46, 0, -0.46, 0.46, 0.98, 0.46, 0.02);
    return { solid: g };
  }
  const m = models.crate;
  const r = rand(5);
  const out = { crate: new Geo(m.n * 5) };
  for (const [x, y, z, t] of [[-0.24, 0, 0, 0], [0.24, 0, 0.02, Math.PI], [-0.23, 0.32, 0.03, Math.PI], [0.24, 0.32, -0.02, 0], [0, 0.64, 0, Math.PI / 2]]) {
    const a = t + r(-0.05, 0.05);
    out.crate.M = { o: [x, y, z], r: [Math.cos(a), 0, Math.sin(a)], u: [0, 1.06, 0], f: [-Math.sin(a), 0, Math.cos(a)] };
    copy(out.crate, m);
  }
  out.farSolid = new Geo().set('green', [1.05, 1, 0.75]);
  for (const x of [-0.24, 0.24]) for (const y of [0, 0.33]) out.farSolid.box(x - 0.23, y, -0.4, x + 0.23, y + 0.31, 0.4, 0.01);
  out.farSolid.box(-0.4, 0.66, -0.23, 0.4, 0.96, 0.23, 0.01);
  out.nearD = 9;
  return out;
}
export function copy(to, from) {
  to.mat = from.mat;
  for (let i = 0; i < from.n; i++) {
    const F = i * 8;
    const B = i * 32;
    to.vert([from.f[F], from.f[F + 1], from.f[F + 2]], [from.i8[B + 12] / 127, from.i8[B + 13] / 127, from.i8[B + 14] / 127], from.f[F + 4], from.f[F + 5]);
  }
}
export function buildProps(models) {
  const p = {
    fir0: conifer(1, { h: 11.5, low: 2.4, len: 2.5, layers: [LEAF.fir1, LEAF.fir2], step: 0.62, droop: 0.34, bark: 'bark', far: [LEAF.firtree1, LEAF.firtree2], farY: 1.5 }),
    fir1: conifer(2, { h: 9.2, low: 2.25, len: 2.15, layers: [LEAF.fir2, LEAF.fir1], step: 0.58, droop: 0.28, bark: 'bark', far: [LEAF.firtree2, LEAF.firtree1], farY: 1.45 }),
    fir2: conifer(3, { h: 13.5, low: 2.9, len: 2.7, layers: [LEAF.fir1], step: 0.68, droop: 0.4, bark: 'bark2', far: [LEAF.firtree1], farY: 1.9 }),
    pine0: conifer(4, { h: 12.5, low: 6.6, len: 2.3, layers: [LEAF.pine], step: 0.6, droop: 0.12, bark: 'bark', far: [LEAF.firtree2], farY: 5.8 }),
    oak0: broadleaf(5, 8.2, 2.6),
    oak1: broadleaf(6, 6.8, 2.2),
    bush0: bush(7, LEAF.bush1),
    bush1: bush(8, LEAF.bush2),
    grass0: grass(9, [LEAF.grass1], 0.36, 0.22, 3),
    grass1: grass(10, [LEAF.grass3, LEAF.grass1, LEAF.grass2], 0.38, 0.29, 3),
    grass2: grass(11, [LEAF.grass3, LEAF.grass1], 0.5, 0.58, 5),
    fern: grass(12, [LEAF.fern], 0.62, 0.3, 3),
    rock0: rock(13, ROCK.tilt.rock0),
    rock1: rock(14, ROCK.tilt.rock1),
    bags: sandbags(15),
    barrel0: barrel('green', [1, 1, 1]),
    barrel1: barrel('rust', WHITE),
    crates: crates(models),
    ...doorGeo(),
  };
  for (const [k, v] of Object.entries(p)) {
    v.fade = /^(grass|fern)/.test(k);
  }
  return p;
}
export const PROPS = ['fir0', 'fir1', 'fir2', 'pine0', 'oak0', 'oak1', 'bush0', 'bush1', 'grass0', 'grass1', 'grass2', 'fern', 'rock0', 'rock1', 'bags', 'barrel0', 'barrel1', 'crates', ...DOOR_PROPS];
export const PROP = Object.fromEntries(PROPS.map((n, i) => [n, i]));
export { MATS };
