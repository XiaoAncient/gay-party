
import { B } from '../../src/sim/tiles.js';
import { hash2 } from '../../src/sim/rng.js';
import { WALL_H } from './fdata.js';
import { flatRing, ring } from './fshape.js';
export const LOOKS = { tunnels: 6, bearden: 6, mine: 6, plant: 8, silo: 8, freightcar: 7, damhouse: 5, magazine: 5 };
const ROCKY = new Set(['tunnels', 'bearden', 'mine']);
const HALL = new Set(['plant']);
const inside = (b, x, y) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
export const isHall = (b) => HALL.has(b.name);
export function rockCells(map, buildings) {
  const out = [];
  const hard = (x, y) => [B.CAVE, B.WALL].includes(map.getBlock(x, y));
  for (const b of buildings) {
    if (!ROCKY.has(b.name)) continue;
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) {
      if (hard(x, y)) continue;
      let n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let [X, Y] = [x + dx, y + dy];
        while (inside(b, X, Y) && !hard(X, Y)) {
          X += dx;
          Y += dy;
        }
        if (inside(b, X, Y)) n++;
      }
      if (n >= 3) out.push(y * map.w + x);
    }
  }
  return out;
}
export const inCave = (w, x, y) => w.buildings.some((b) => ROCKY.has(b.name) && inside(b, x, y));
export function sitesOf(map, mapId, buildings) {
  map.sites = { mine: mapId === 'mine', machines: buildings.filter((b) => b.name === 'plant' || b.name === 'silo') };
}
const siteAt = (map, x, y) => map.sites?.machines.find((b) => inside(b, x, y))?.name;
export function wreckKind(map, x, y, W, H) {
  const s = siteAt(map, x, y);
  if (s) return s === 'silo' ? 'hopper' : 'crusher';
  return map.sites?.mine && Math.min(W, H) > 1 ? 'truck' : 'van';
}
export const isBelt = (map, x, y) => map.getBlock(x, y) === B.FENCE && siteAt(map, x, y) === 'plant';
export const beltEnds = (map, x, y) => [isBelt(map, x - 1, y), isBelt(map, x + 1, y)];
export const BELT = { top: 1.02, low: 0.82, edge: 0.1 };
export const TRUCK = { gap: 0.55, deck: 0.98, top: 2.12, edge: 0.08, end: 0.04, cab: 0.68, wheel: 0.5, at: [0.2, 0.8] };
export const TABLETOP = [0.68, 0.76];
export const CRUSHER = [[0, 0.5, 0.08], [0.5, 1.62, 0.3], [1.62, 1.95, 0.22], [1.95, 2.45, 0.1]];
export const HOPPER = [[0, 0.7, 0.34], [0.7, 1.05, 0.55], [1.05, 1.35, 0.78], [1.35, WALL_H, 0.95]];
export function machineParts(c) {
  const all = (z0, z1, e) => ({ z0, z1, x0: c.x + e, y0: c.y + e, x1: c.x + c.W - e, y1: c.y + c.H - e });
  if (c.kind === 'crusher') return CRUSHER.map(([z0, z1, e]) => all(z0, z1, e));
  if (c.kind === 'hopper') return HOPPER.map(([z0, z1, r]) => ({ z0, z1, cx: c.x + c.W / 2, cy: c.y + c.H / 2, r: r * Math.min(c.W, c.H) * 0.5 }));
  const T = TRUCK;
  const len = c.ew ? c.W : c.H;
  const wid = c.ew ? c.H : c.W;
  const q = (z0, z1, t0, t1, w = T.edge) => {
    const [a, b] = c.flip ? [1 - t1, 1 - t0] : [t0, t1];
    const [p0, p1] = [a, b].map((t) => len / 2 + (t - 0.5) * (len - T.end * 2));
    const [x0, y0, x1, y1] = c.ew ? [p0, w, p1, wid - w] : [w, p0, wid - w, p1];
    return { z0, z1, x0: c.x + x0, y0: c.y + y0, x1: c.x + x1, y1: c.y + y1 };
  };
  const r = T.wheel / len;
  return [...T.at.map((t) => q(0, T.gap, t - r * 0.8, t + r * 0.8)), q(T.gap, T.deck, 0, 1), q(T.deck, T.top, 0, 1)];
}
const RUST = [0.95, 0.88, 0.8];
const STEEL = [0.62, 0.64, 0.62];
const YELLOW = [1.9, 1.3, 0.36];
function crusher(g, c, lit) {
  const { x, y, W, H } = c;
  const all = ([z0, z1, e], d = 0.03) => g.box(x + e, z0, y + e, x + W - e, z1, y + H - e, d);
  const big = W > 3;
  g.set('concrete', [0.8, 0.8, 0.78], lit);
  all(CRUSHER[0]);
  g.set('green', big ? YELLOW : [0.95, 1.05, 0.85], lit);
  all(CRUSHER[1], 0.05);
  g.set('rust', RUST, lit);
  const [, , e] = CRUSHER[1];
  for (let a = x + e + 0.25; a < x + W - e; a += 0.5) for (const b of [y + e - 0.05, y + H - e]) g.box(a - 0.035, 0.5, b, a + 0.035, 1.62, b + 0.05, 0.006);
  for (let b = y + e + 0.25; b < y + H - e; b += 0.5) for (const a of [x + e - 0.05, x + W - e]) g.box(a, 0.5, b - 0.035, a + 0.05, 1.62, b + 0.035, 0.006);
  g.set('gunmetal', STEEL, lit);
  all(CRUSHER[2], 0.02);
  const at = (z, k) => [[x + k, z, y + k], [x + W - k, z, y + k], [x + W - k, z, y + H - k], [x + k, z, y + H - k]];
  g.set('rust', [1.05, 0.95, 0.85], lit);
  const lo = at(1.95, 0.24);
  const hi = at(2.45, 0.1);
  const [li, ho] = [at(2.05, 0.3), at(2.45, 0.17)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    g.quad(lo[j], lo[i], hi[i], hi[j]);
    g.quad(hi[j], hi[i], ho[i], ho[j]);
    g.quad(ho[j], ho[i], li[i], li[j]);
  }
  g.set('rock', [0.8, 0.78, 0.74], lit);
  for (let i = 0; i < W * H; i++) {
    const h = (n) => hash2(x + i, y, n);
    const [a, b, s] = [x + 0.45 + h(1) * (W - 0.9), y + 0.45 + h(2) * (H - 0.9), 0.14 + h(3) * 0.12];
    g.loft([[-1, 0.4], [-0.3, 1], [0.4, 0.85], [1, 0.3]].map(([k, r]) => flatRing(a, 2.14 + k * s * 0.8, b, s * r, s * r * 0.85, 2.6, 7)));
  }
  g.set('gunmetal', [0.4, 0.42, 0.42], lit);
  g.M = { o: [x + W * 0.32, 1.06, y + H - e + 0.02], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1] };
  g.tube([[0, 0.44], [0.02, 0.48], [0.1, 0.48], [0.12, 0.44]], 20);
  g.set('rust', RUST, lit);
  g.tube([[0.1, 0.12], [0.17, 0.1]], 10);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    g.quad([Math.cos(a) * 0.4 - Math.sin(a) * 0.03, Math.sin(a) * 0.4 + Math.cos(a) * 0.03, 0.125], [-Math.cos(a) * 0.4 - Math.sin(a) * 0.03, -Math.sin(a) * 0.4 + Math.cos(a) * 0.03, 0.125], [-Math.cos(a) * 0.4 + Math.sin(a) * 0.03, -Math.sin(a) * 0.4 - Math.cos(a) * 0.03, 0.125], [Math.cos(a) * 0.4 + Math.sin(a) * 0.03, Math.sin(a) * 0.4 - Math.cos(a) * 0.03, 0.125]);
  }
  g.M = null;
  g.set('green', [0.5, 0.75, 1], lit);
  g.box(x + W - e - 0.66, 0.5, y + H - e, x + W - e - 0.16, 0.86, y + H - 0.1, 0.03);
}
function hopper(g, c, lit) {
  const X = c.x + c.W / 2;
  const Y = c.y + c.H / 2;
  const s = Math.min(c.W, c.H) * 0.5;
  g.set('green', YELLOW.map((v) => v * 0.85), lit);
  g.loft([[1.36, 0.93], [1.4, 0.95], [WALL_H, 0.95]].map(([z, r]) => flatRing(X, z, Y, r * s, r * s, 2, 24)), { cap: false });
  g.set('rust', RUST, lit);
  g.loft([[0.7, 0.34], [1.36, 0.93]].map(([z, r]) => flatRing(X, z, Y, r * s, r * s, 2, 24)), { cap: false });
  for (const z of [1.38, 2.05, 2.68]) g.loft([[z - 0.04, 0.95], [z - 0.03, 0.985], [z + 0.03, 0.985], [z + 0.04, 0.95]].map(([h, r]) => flatRing(X, h, Y, r * s, r * s, 2, 24)), { cap: false });
  g.set('gunmetal', STEEL, lit);
  g.loft([[0.28, 0.24], [0.3, 0.3], [0.7, 0.34]].map(([z, r]) => flatRing(X, z, Y, r * s, r * s, 2.6, 14)));
  g.set('rock', [0.72, 0.7, 0.68], lit);
  g.loft([[0, 0.34], [0.12, 0.3], [0.24, 0.16], [0.3, 0.05]].map(([z, r]) => flatRing(X, z, Y, r * s * 1.02, r * s, 2.3, 11)));
}
function truck(g, c) {
  const T = TRUCK;
  const len = c.ew ? c.W : c.H;
  const wid = c.ew ? c.H : c.W;
  const s = c.flip ? -1 : 1;
  const o = [c.x + c.W / 2, 0, c.y + c.H / 2];
  g.M = c.ew ? { o, r: [0, 0, 1], u: [0, 1, 0], f: [s, 0, 0] } : { o, r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, s] };
  const z = (t) => (t - 0.5) * (len - T.end * 2);
  const w = wid / 2 - T.edge;
  const h = hash2(c.x, c.y, 47);
  const paint = YELLOW.map((v) => v * (0.8 + h * 0.25));
  g.set('gunmetal', [0.4, 0.4, 0.4]);
  g.box(-w * 0.62, 0.55, z(0.02), w * 0.62, 0.98, z(0.98), 0.03);
  g.set('green', paint);
  g.extrude([[z(0.03), 1.12], [z(0.62), 0.99], [z(0.665), 1.86], [z(0.99), 1.98], [z(0.99), 2.1], [z(0.6), 2.1], [z(0), 2.02]], -w, w, 0.03);
  g.set('rust', RUST);
  for (const t of [0.12, 0.3, 0.48]) for (const k of [-1, 1]) g.box(k * w - 0.035, 1.1, z(t) - 0.05, k * w + 0.035, 2.06, z(t) + 0.05, 0.01);
  g.set('rock', [0.7, 0.68, 0.66]);
  g.loft([[2.02, 1], [2.1, 0.75], [2.2, 0.3]].map(([y, k]) => flatRing(0, y, z(0.3), w * 0.86 * k, len * 0.25 * k, 2.6, 13)));
  g.set('green', paint.map((v) => v * 0.92));
  g.box(-w, 0.98, z(0.7), w * 0.1, 1.86, z(0.93), 0.04);
  g.box(w * 0.14, 0.98, z(0.7), w, 1.42, z(0.97), 0.04);
  g.set('gunmetal', [0.12, 0.14, 0.16]);
  g.box(-w * 0.92, 1.36, z(0.92), w * 0.02, 1.76, z(0.934), 0);
  g.box(-w - 0.008, 1.36, z(0.74), -w + 0.02, 1.76, z(0.89), 0);
  g.set('gunmetal', [0.32, 0.32, 0.32]);
  for (let i = 0; i < 6; i++) g.box(w * 0.2, 1.02 + i * 0.065, z(0.965), w * 0.94, 1.05 + i * 0.065, z(0.985), 0);
  g.box(-w, 0.6, z(0.955), w, 0.94, z(0.995), 0.02);
  g.set('polymer', [1.7, 1.7, 1.5]);
  for (const k of [-1, 1]) g.box(k * w * 0.78 - 0.1, 0.68, z(0.99), k * w * 0.78 + 0.1, 0.84, z(1.003), 0.02);
  g.set('rust', RUST);
  for (let i = 0; i < 3; i++) g.box(-w - 0.02, 0.5 + i * 0.22, z(0.93), -w + 0.16, 0.53 + i * 0.22, z(0.99), 0.004);
  for (const t of T.at) for (const k of [-1, 1]) {
    const tire = (list, n) => g.loft(list.map(([d, r]) => ring(z(t), T.wheel, 0, r * T.wheel, r * T.wheel, 2, n).map(([a, b]) => [k * (w - 0.2) + d, b, a])));
    g.set('leather', [0.22, 0.22, 0.23]);
    tire([[-0.2, 0.8], [-0.17, 0.97], [0.15, 0.97], [0.19, 0.8]], 20);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const [ca, sa] = [Math.cos(a), Math.sin(a)];
      const p = (d, r, v) => [k * (w - 0.2) + d, T.wheel + (sa * r + ca * v) * T.wheel, z(t) + (ca * r - sa * v) * T.wheel];
      g.quad(p(-0.16, 1, -0.07), p(0.14, 1, -0.07), p(0.14, 1, 0.07), p(-0.16, 1, 0.07));
    }
    g.set('green', paint.map((v) => v * 0.8));
    tire([[0.17, 0.52], [0.205, 0.46]], 14);
    g.set('gunmetal', [0.4, 0.4, 0.4]);
    tire([[0.19, 0.2], [0.23, 0.16]], 10);
  }
  g.M = null;
}
export function machine(g, c, lit) {
  if (c.kind === 'crusher') crusher(g, c, lit);
  else if (c.kind === 'hopper') hopper(g, c, lit);
  else truck(g, c);
}
export function belt(g, map, x, y, lit) {
  const [L, R] = beltEnds(map, x, y);
  const { top, low, edge: e } = BELT;
  const [x0, x1] = [L ? x : x + 0.06, R ? x + 1 : x + 0.94];
  g.set('leather', [0.3, 0.3, 0.32], lit);
  g.box(x0, low + 0.04, y + e + 0.08, x1, top - 0.06, y + 1 - e - 0.08, 0, L && R ? 'x-x+' : '');
  g.set('rust', RUST, lit);
  for (const b of [y + e, y + 1 - e - 0.08]) g.box(x0, low, b, x1, top, b + 0.08, 0.008);
  g.set('gunmetal', STEEL, lit);
  for (const a of [0.25, 0.75]) g.box(x + a - 0.03, low - 0.05, y + e + 0.06, x + a + 0.03, low + 0.02, y + 1 - e - 0.06, 0.01);
  if (!L || !R || x % 2 === 0) {
    const a = !L ? x + 0.12 : !R ? x + 0.8 : x + 0.46;
    g.set('green', YELLOW.map((v) => v * 0.8), lit);
    for (const b of [y + e, y + 1 - e - 0.08]) g.box(a, 0, b, a + 0.08, low, b + 0.08, 0.008);
    g.box(a + 0.01, 0.3, y + e + 0.06, a + 0.07, 0.36, y + 1 - e - 0.06, 0.004);
  }
  g.set('rock', [0.72, 0.7, 0.68], lit);
  for (let i = 0; i < 3; i++) {
    const h = (n) => hash2(x * 3 + i, y, n);
    if (h(51) < 0.45) continue;
    const s = 0.05 + h(52) * 0.07;
    const [a, b] = [x + 0.15 + h(53) * 0.7, y + 0.32 + h(54) * 0.36];
    g.loft([[0, 0.8], [0.5, 1], [1.1, 0.7], [1.5, 0.2]].map(([k, r]) => flatRing(a, top - 0.06 + k * s, b, s * r, s * r * 0.8, 2.5, 6)));
  }
}
export function table(g, map, x, y, lit) {
  const on = (dx) => map.getBlock(x + dx, y) === B.COUNTER;
  const [z0, z1] = TABLETOP;
  g.set('plank', [1.05, 0.88, 0.7], lit);
  g.box(x + (on(-1) ? 0 : 0.03), z0, y + 0.06, x + (on(1) ? 1 : 0.97), z1, y + 0.94, 0.01);
  g.set('plank', [0.8, 0.66, 0.52], lit);
  for (const b of [0.1, 0.8]) g.box(x + (on(-1) ? 0.82 : 0.08), 0, y + b, x + (on(-1) ? 0.92 : 0.18), z0, y + b + 0.1, 0.008);
  g.box(x + (on(-1) ? 0 : 0.12), 0.28, y + 0.46, x + (on(1) ? 1 : 0.88), 0.36, y + 0.54, 0.006);
  const h = (n) => hash2(x, y, n);
  g.set('plaster', [1.05, 1.02, 0.95], lit);
  if (h(61) < 0.7) g.loft([[z1, 0.07], [z1 + 0.02, 0.12], [z1 + 0.024, 0.11]].map(([q, r]) => flatRing(x + 0.3 + h(62) * 0.2, q, y + 0.3, r, r, 2, 14)));
  g.set('gunmetal', [1, 0.95, 0.85], lit);
  if (h(63) < 0.7) g.loft([[z1, 0.04], [z1 + 0.1, 0.042]].map(([q, r]) => flatRing(x + 0.66, q, y + 0.55 + h(64) * 0.2, r, r, 2, 12)));
  g.set('cloth', [0.9, 0.28, 0.2], lit);
  if (h(65) < 0.4) g.loft([[z1, 0.045], [z1 + 0.13, 0.045]].map(([q, r]) => flatRing(x + 0.45, q, y + 0.68, r, r, 2, 12)));
}
export function rockTop(g, w, x, y, out, lit) {
  const { map, roof } = w;
  const H = (a, b, n, k) => hash2(a, b, n) * k;
  const on = (a, b) => a >= 0 && b >= 0 && a < map.w && b < map.h && roof[b * map.w + a] === 1;
  const up = (a, b) => {
    const edge = !(on(a - 1, b - 1) && on(a, b - 1) && on(a - 1, b) && on(a, b));
    return out + (edge ? H(a, b, 91, 0.12) : 0.35 + H(a, b, 91, 0.75));
  };
  const face = (P, down) => {
    const s = 1 / 1.5;
    for (const T of [[0, 1, 2], [0, 2, 3]]) {
      const [a, b, c] = T.map((i) => P[i]);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n) * (n[1] < 0 !== down ? -1 : 1);
      n = n.map((q) => q / l);
      g.tri(a, b, c, [a, b, c].map((p) => [p[0] * s, p[2] * s]), n);
    }
  };
  const C = [[0, 0], [1, 0], [1, 1], [0, 1]];
  g.set('rock', [0.85, 0.85, 0.82], 0.9);
  face(C.map(([a, b]) => [x + a, up(x + a, y + b), y + b]), false);
  if ([B.CAVE, B.WALL].includes(map.getBlock(x, y))) return;
  const low = (a, b) => WALL_H - H(a, b, 92, 0.14);
  g.set('rock', [0.7, 0.68, 0.66], lit * 0.9);
  face(C.map(([a, b]) => [x + a, low(x + a, y + b), y + b]), true);
  const wall = (a, b) => [B.CAVE, B.WALL].includes(map.getBlock(a, b));
  for (const ew of [true, false]) {
    if ((ew ? x : y) % 5 !== 2) continue;
    let [a, b] = [0, 0];
    while (a < 4 && !wall(x - (ew ? 0 : a + 1), y - (ew ? a + 1 : 0))) a++;
    while (b < 4 && !wall(x + (ew ? 0 : b + 1), y + (ew ? b + 1 : 0))) b++;
    if (a + b > 2) continue;
    if (wall(x + (ew ? 1 : 0), y + (ew ? 0 : 1)) || wall(x - (ew ? 1 : 0), y - (ew ? 0 : 1))) continue;
    g.set('plank', [0.9, 0.72, 0.54], lit);
    const put = (p0, z0, q0, p1, z1, q1) => (ew ? g.box(x + p0, z0, y + q0, x + p1, z1, y + q1, 0.014) : g.box(x + q0, z0, y + p0, x + q1, z1, y + p1, 0.014));
    put(0.4, 2.52, a ? 0 : -0.04, 0.6, 2.72, b ? 1 : 1.04);
    if (!a) put(0.42, 0, 0, 0.58, 2.52, 0.05);
    if (!b) put(0.42, 0, 0.95, 0.58, 2.52, 1);
    if (hash2(x, y, 93) < 0.3) {
      g.set('polymer', [0.2, 0.2, 0.2], lit);
      put(0.495, 2.28, 0.495, 0.505, 2.52, 0.505);
      g.set('plaster', [1.1, 1.05, 0.8], lit);
      g.loft([[2.18, 0.01], [2.21, 0.035], [2.26, 0.025], [2.29, 0.012]].map(([z, r]) => flatRing(x + 0.5, z, y + 0.5, r, r, 2, 8)));
    }
  }
}
