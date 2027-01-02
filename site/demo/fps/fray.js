
import { WALL_H, BODY, SHAPES, ZOMB } from './fdata.js';
import { partsAt } from './fsolid.js';
import { isHall, rockCells } from './fmine.js';
import { ceilAt } from './fcity.js';
import { HALF, STEP_T, between, hop, wellTop } from './fstack.js';
import { B, F, isStructure } from '../../src/sim/tiles.js';
const ROOF_T = 0.2;
export const ROOF_TOP = WALL_H + ROOF_T;
export const roofThick = (w, tx, ty) => (w.stacks?.some((s) => tx >= s.x && ty >= s.y && tx < s.x + s.w && ty < s.y + s.h) ? 20 : ROOF_T);
const GLASS = [{ z0: 0, z1: 20 }];
export function findRoofs(map, buildings = [], maxCells = 260) {
  const { w, h, floor, block } = map;
  const roof = new Uint8Array(w * h);
  const seen = new Uint8Array(w * h);
  const N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || isStructure(block[i])) continue;
    const q = [i];
    seen[i] = 1;
    let edge = false;
    for (let k = 0; k < q.length; k++) {
      const x = q[k] % w;
      const y = (q[k] / w) | 0;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
      for (const [dx, dy] of N) {
        const X = x + dx;
        const Y = y + dy;
        const j = Y * w + X;
        if (X < 0 || Y < 0 || X >= w || Y >= h || seen[j] || isStructure(block[j])) continue;
        seen[j] = 1;
        q.push(j);
      }
    }
    const x0 = q[0] % w;
    const y0 = (q[0] / w) | 0;
    const hall = buildings.some((b) => isHall(b) && x0 >= b.x && y0 >= b.y && x0 < b.x + b.w && y0 < b.y + b.h);
    if (edge || (q.length > maxCells && !hall)) continue;
    for (const c of q) if (hall || floor[c] === F.WOOD || floor[c] === F.CONCRETE) roof[c] = 1;
  }
  for (const c of rockCells(map, buildings)) roof[c] = 1;
  const inner = roof.slice();
  for (let i = 0; i < w * h; i++) {
    if (!inner[i]) continue;
    const x = i % w;
    const y = (i / w) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx;
        const Y = y + dy;
        if (X >= 0 && Y >= 0 && X < w && Y < h && isStructure(block[Y * w + X])) roof[Y * w + X] = 1;
      }
    }
  }
  return roof;
}
function band(oz, dz, a, b, z0, z1) {
  if (Math.abs(dz) < 1e-9) return oz >= z0 && oz <= z1 ? a : -1;
  let t0 = (z0 - oz) / dz;
  let t1 = (z1 - oz) / dz;
  if (t0 > t1) [t0, t1] = [t1, t0];
  const s = Math.max(a, t0);
  return s <= Math.min(b, t1) ? s : -1;
}
function circle(ox, oy, dx, dy, cx, cy, r) {
  const a = dx * dx + dy * dy;
  const lx = ox - cx;
  const ly = oy - cy;
  if (a < 1e-12) return lx * lx + ly * ly <= r * r ? [-Infinity, Infinity] : null;
  const b = lx * dx + ly * dy;
  const q = b * b - a * (lx * lx + ly * ly - r * r);
  if (q < 0) return null;
  const s = Math.sqrt(q);
  return [(-b - s) / a, (-b + s) / a];
}
function rect(ox, oy, dx, dy, p) {
  let a = -Infinity;
  let b = Infinity;
  for (const [o, d, lo, hi] of [[ox, dx, p.x0, p.x1], [oy, dy, p.y0, p.y1]]) {
    if (Math.abs(d) < 1e-12) {
      if (o < lo || o > hi) return null;
      continue;
    }
    const t0 = (lo - o) / d;
    const t1 = (hi - o) / d;
    a = Math.max(a, Math.min(t0, t1));
    b = Math.min(b, Math.max(t0, t1));
  }
  return a <= b ? [a, b] : null;
}
export function rayWorld(w, o, d, max, mode, skipBush = false) {
  const { map, roof } = w;
  let best = max;
  let hit = null;
  const deep = w.wells;
  let was = deep ? wellIn(w, Math.floor(o.x), Math.floor(o.y)) : null;
  if (d.z < -1e-9 && !deep) {
    const t = -o.z / d.z;
    if (t < best) {
      best = t;
      hit = { t, tx: 0, ty: 0, b: -1 };
    }
  }
  let tx = Math.floor(o.x);
  let ty = Math.floor(o.y);
  const sx = tx;
  const sy = ty;
  const stepX = d.x > 0 ? 1 : -1;
  const stepY = d.y > 0 ? 1 : -1;
  const ix = Math.abs(d.x) > 1e-12 ? Math.abs(1 / d.x) : Infinity;
  const iy = Math.abs(d.y) > 1e-12 ? Math.abs(1 / d.y) : Infinity;
  let mx = ix === Infinity ? Infinity : (d.x > 0 ? tx + 1 - o.x : o.x - tx) * ix;
  let my = iy === Infinity ? Infinity : (d.y > 0 ? ty + 1 - o.y : o.y - ty) * iy;
  let a = 0;
  while (a < best) {
    const b = Math.min(mx, my, best);
    if (!map.inBounds(tx, ty)) return { t: a, tx, ty, b: B.WALL };
    const i = ty * map.w + tx;
    const id = map.block[i];
    const thrown = mode === 'throw';
    const parts = id === B.NONE || (thrown && id === B.BUSH) ? null : thrown && id === B.WINDOW ? GLASS : partsAt(w, tx, ty, id);
    let t = -1;
    let what = id;
    if (deep) {
      const W = wellIn(w, tx, ty);
      const stop = shaft(w, W, was, o, d, a, b, id, tx);
      if (stop) return stop.gate ? pass(w, o, d, max, mode, stop) : { ...stop, tx, ty };
      was = id === B.WALL ? null : W;
    }
    if (parts && !(skipBush && id === B.BUSH && tx === sx && ty === sy)) {
      for (const e of parts) {
        if (!thrown && !e[mode]) continue;
        const c = e.r ? circle(o.x, o.y, d.x, d.y, e.cx, e.cy, e.r) : e.x0 === undefined ? null : rect(o.x, o.y, d.x, d.y, e);
        if (!c && (e.r || e.x0 !== undefined)) continue;
        const p = c ? Math.max(a, c[0]) : a;
        const q = c ? Math.min(b, c[1]) : b;
        if (p > q) continue;
        const u = band(o.z, d.z, p, q, e.z0, e.z1);
        if (u >= 0 && (t < 0 || u < t)) t = u;
      }
    }
    if (roof[i] && !was) {
      const top = ceilAt(map, tx, ty);
      const u = band(o.z, d.z, a, b, top, top + (thrown ? roofThick(w, tx, ty) : ROOF_T));
      if (u >= 0 && (t < 0 || u < t)) {
        t = u;
        what = -2;
      }
    }
    if (t >= 0 && t < best) return { t, tx, ty, b: what };
    if (b >= best) break;
    a = b;
    if (mx < my) {
      mx += ix;
      tx += stepX;
    } else {
      my += iy;
      ty += stepY;
    }
  }
  return hit;
}
const wellIn = (w, tx, ty) => w.wells[w.wellGrid[ty * w.map.w + tx] - 1] ?? null;
function shaft(w, W, was, o, d, a, b, id, tx) {
  const za = o.z + d.z * a;
  if (!W || id === B.WALL) {
    if (was && (id === B.WALL || za > wellTop(was) || za < -0.02)) return { t: a, b: B.WALL };
    if (d.z >= -1e-9) return null;
    const t = -o.z / d.z;
    return t <= b ? { t: Math.max(a, t), b: -1 } : null;
  }
  const mid = W.x + HALF;
  const cut = id === B.STAIRS && Math.abs(d.x) > 1e-12 ? (mid - o.x) / d.x : Infinity;
  const end = cut > a + 1e-9 && cut < b ? cut : b;
  const m = (a + end) / 2;
  const side = o.x + d.x * m < mid ? 1 : -1;
  const s = (t) => Math.max(0, Math.min(W.run, (o.y + d.y * t - W.edge) * W.dir));
  const floor = (t) => ((side * W.floor) / 2) * (s(t) / W.run);
  const open = side > 0 ? W.f + 2 < W.stack.at.length : W.up;
  const roof = (t) => (open ? floor(t) + W.floor - STEP_T : (side > 0 ? W.floor : 0) + wellTop(W));
  let best = null;
  for (const f of [floor, roof]) {
    const p = o.z + d.z * a - f(a);
    const q = o.z + d.z * end - f(end);
    const up = f === floor ? 1 : -1;
    if (q * up >= 0) continue;
    const t = p * up <= 0 ? a : a + ((end - a) * p) / (p - q);
    if (!best || t < best.t) best = { t, b: f === floor ? -1 : B.WALL };
  }
  if (best || end === b) return best;
  const T = W.stack.wells[W.f + side];
  return T ? { t: end, gate: hop(W, T) } : { t: end, b: B.WALL };
}
function pass(w, o, d, max, mode, { t, gate }) {
  if (mode !== 'sight') return { t, tx: 0, ty: 0, b: 0, gate };
  const u = t + 1e-4;
  const next = { x: o.x + d.x * u + gate.x, y: o.y + d.y * u + gate.y, z: o.z + d.z * u - gate.z };
  const h = max > u ? rayWorld(w, next, d, max - u, mode) : null;
  return h && { ...h, t: h.t + u };
}
const BIG = {};
for (const [k, S] of Object.entries(SHAPES)) BIG[k] = S.four ? { eye: S.eye, top: S.z + S.r, head: S.head[1] } : Object.fromEntries(Object.entries(BODY.stand).map(([n, v]) => [n, v * S.scale]));
export const poseOf = (e) => (e.beast && BIG[e.type]) || (e.prone ? BODY.prone : e.crouching ? BODY.crouch : BODY.stand);
export function headOf(e) {
  if (e.beast && SHAPES[e.type]?.four) {
    const [f0, z] = SHAPES[e.type].head;
    const f = f0 - (e.back ?? 0);
    const T = SHAPES[e.type].tuck;
    return { x: e.x + Math.cos(e.yaw) * f, y: e.y + Math.sin(e.yaw) * f, z: (T ? z + ((e.back ?? 0) / T[1]) * T[2] : z) + (e.lift ?? 0) };
  }
  if (e.hunch) {
    const f = e.hunch[0] - (e.back ?? 0);
    return { x: e.x + Math.cos(e.yaw) * f, y: e.y + Math.sin(e.yaw) * f, z: e.hunch[1] + (e.lift ?? 0) };
  }
  const k = e.leanOff ?? 0;
  return { x: e.x - Math.sin(e.yaw) * k, y: e.y + Math.cos(e.yaw) * k, z: poseOf(e).head - (e.leanDrop ?? 0) + (e.hop ?? 0) + (e.lift ?? 0) };
}
function sphere(o, d, max, x, y, z, r) {
  const lx = o.x - x;
  const ly = o.y - y;
  const lz = o.z - z;
  const b = lx * d.x + ly * d.y + lz * d.z;
  const q = b * b - (lx * lx + ly * ly + lz * lz - r * r);
  if (q < 0) return -1;
  const t = -b - Math.sqrt(q);
  return t >= 0 && t <= max ? t : -1;
}
export function rayBody(e, o, d, max) {
  const H = poseOf(e);
  let out = null;
  const h = headOf(e);
  const S = e.beast ? SHAPES[e.type] : null;
  const big = S?.scale ?? 1;
  const u = sphere(o, d, max, h.x, h.y, h.z, S?.headR ?? BODY.headR * big);
  if (u >= 0) out = { t: u, head: true };
  const near = (t) => {
    if (t >= 0 && (!out || t < out.t)) out = { t, head: false };
  };
  if (S?.four) {
    for (const q of [-S.half, 0, S.half]) {
      const k = q - (e.back ?? 0);
      near(sphere(o, d, max, e.x + Math.cos(e.yaw) * k, e.y + Math.sin(e.yaw) * k, S.z + (e.lift ?? 0), S.r));
    }
    return out;
  }
  if (e.prone) {
    for (const k of BODY.lying) if (e.type !== 'crawler' || k < ZOMB.short) near(sphere(o, d, max, e.x - Math.cos(e.yaw) * k, e.y - Math.sin(e.yaw) * k, BODY.lyingZ + (e.lift ?? 0), BODY.lyingR));
    return out;
  }
  const z = (e.hop ?? 0) + (e.lift ?? 0);
  const top = e.hunch ? h.z - (H.head - H.top) : H.top;
  const mid = z + top * 0.6;
  const [cx, cy] = e.back ? [e.x - Math.cos(e.yaw) * e.back, e.y - Math.sin(e.yaw) * e.back] : [e.x, e.y];
  for (const [x, y, z0, z1] of [[cx, cy, z, mid], [(cx + h.x) / 2, (cy + h.y) / 2, mid, z + top]]) {
    const c = circle(o.x, o.y, d.x, d.y, x, y, BODY.r * big * (S?.girth ?? 1));
    if (c && c[1] >= 0 && c[0] <= max) near(band(o.z, d.z, Math.max(0, c[0]), Math.min(max, c[1]), z0, z1));
  }
  return out;
}
export function canSee(w, a, b, skipBush = true) {
  const k = between(w, a, b);
  const dx = b.x - a.x - (k?.x ?? 0);
  const dy = b.y - a.y - (k?.y ?? 0);
  const dz = b.z - a.z + (k?.z ?? 0);
  const l = Math.hypot(dx, dy, dz);
  if (l < 1e-6) return true;
  return !rayWorld(w, a, { x: dx / l, y: dy / l, z: dz / l }, l, 'sight', skipBush);
}
