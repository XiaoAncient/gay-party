
import { SOLIDS, WALL_H } from './fdata.js';
import { B, SOLID, isStructure } from '../../src/sim/tiles.js';
import { hash2 } from '../../src/sim/rng.js';
import { isBarrier } from '../../src/sim/cover.js';
import { BELT, TABLETOP, beltEnds, isBelt, machineParts, wreckKind } from './fmine.js';
import { PARAPET, ceilAt, containerParts, furniture, furnitureParts, inPipe, isContainer, onRoof } from './fcity.js';
const TURN = Math.PI / 2;
const oob = (map, x, y) => x < 0 || y < 0 || x >= map.w || y >= map.h;
const at = (map, x, y) => (oob(map, x, y) ? B.NONE : map.getBlock(x, y));
export function treeLook(x, y) {
  const h = (n) => hash2(x, y, n);
  const zone = hash2(x >> 3, y >> 3, 30) * 0.65 + h(34) * 0.35;
  const kind = zone < 0.5 ? ['fir0', 'fir1', 'fir2'][Math.floor(h(33) * 2.99)] : zone < 0.64 ? 'pine0' : h(33) < 0.5 ? 'oak0' : 'oak1';
  const s = 0.85 + h(31) * 0.32;
  return { kind, yaw: h(35) * 6.28, s, h: s * (0.9 + h(32) * 0.3) };
}
export function rockLook(x, y) {
  const h = (n) => hash2(x, y, n);
  return { kind: h(39) < 0.5 ? 'rock0' : 'rock1', yaw: h(38) * 6.28, s: 0.9 + h(37) * 0.1, h: 1 + h(36) * 0.12 };
}
export function crateLook(x, y) {
  const h = (n) => hash2(x, y, n);
  if (h(41) < 0.24) return { barrels: [[0.28, 0.3, 'barrel0'], [0.74, 0.34, 'barrel1'], [0.46, 0.76, 'barrel0']], s: 0.84, h: 1.05 };
  return { turn: h(43) >= 0.5, yaw: (h(43) < 0.5 ? 0 : TURN) + (h(44) - 0.5) * 0.12 };
}
export function bagsTurned(map, x, y) {
  const on = (a, b) => isBarrier(at(map, x + a, y + b));
  return !(on(1, 0) || on(-1, 0)) && (on(0, 1) || on(0, -1));
}
export function fenceLinks(map, x, y) {
  const link = (a, b) => [B.FENCE, B.WALL].includes(at(map, x + a, y + b));
  const [L, R, U, D] = [link(-1, 0), link(1, 0), link(0, -1), link(0, 1)];
  const lone = !L && !R && !U && !D;
  return { L: L || lone, R: R || lone, U, D };
}
export function wreckAt(map, x, y) {
  const on = (a, b) => at(map, a, b) === B.WRECK;
  while (on(x - 1, y)) x--;
  while (on(x, y - 1)) y--;
  let W = 1;
  let H = 1;
  while (on(x + W, y)) W++;
  while (on(x, y + H)) H++;
  return { x, y, W, H, ew: W >= H, flip: hash2(x, y, 46) < 0.5, kind: isContainer(map, W, H) ? 'container' : wreckKind(map, x, y, W, H) };
}
export const VAN = { gap: 0.32, belt: 1.12, top: 1.88, nose: 0.9, edge: 0.06, end: 0.03 };
const PILE = 2.5;
const TRUNK = {
  oak0: [[0.22, 0, 0, 0.31], [1, -0.02, -0.02, 0.26], [1.7, -0.06, -0.08, 0.235], [2.6, -0.11, -0.13, 0.215]],
  oak1: [[0.22, 0, 0, 0.31], [1, 0, 0.01, 0.26], [1.7, -0.01, 0.025, 0.24], [2.6, -0.02, 0.05, 0.215]],
};
const FIR = [[0.2, 0, 0, 0.3], [2.4, 0, 0, 0.255], [5, 0, 0, 0.22]];
export const ROCK = { r: 0.48, top: 1.9, sharp: 0.62, tilt: { rock0: [0.07, 0.03], rock1: [-0.04, 0.07] } };
const ROCK_CUTS = [0, 0.45, 0.8, 1.1, 1.35, 1.55, 1.7, 1.8, 1.87];
const rect = (x, y, z0, z1, q, bullet = true, sight = true) => ({ z0, z1, bullet, sight, x0: x + q[0], y0: y + q[1], x1: x + q[2], y1: y + q[3] });
const disc = (cx, cy, r, z0, z1, bullet = true, sight = true) => ({ z0, z1, bullet, sight, cx, cy, r });
function build(map, x, y, id) {
  const X = x + 0.5;
  const Y = y + 0.5;
  if (id === B.TREE) {
    const k = treeLook(x, y);
    const c = Math.cos(k.yaw) * k.s;
    const s = Math.sin(k.yaw) * k.s;
    const list = TRUNK[k.kind] ?? FIR;
    let z = 0;
    return list.map(([z1, a, b, r], i) => disc(X + a * c - b * s, Y + a * s + b * c, r * k.s, z, (z = i === list.length - 1 ? SOLIDS[id].parts[0][1] : z1 * k.h)));
  }
  if (id === B.ROCK) {
    const k = rockLook(x, y);
    const [a, b] = ROCK.tilt[k.kind];
    const c = Math.cos(k.yaw) * k.s;
    const s = Math.sin(k.yaw) * k.s;
    return ROCK_CUTS.slice(0, -1).map((z, i) => {
      const h = (z + ROCK_CUTS[i + 1]) / 2;
      const mid = Math.asin(Math.min(1, h / ROCK.top));
      return disc(X + (a * c - b * s) * h, Y + (a * s + b * c) * h, ROCK.r * k.s * Math.cos(mid) ** ROCK.sharp, z * k.h, ROCK_CUTS[i + 1] * k.h);
    });
  }
  if (id === B.CRATE) {
    const k = crateLook(x, y);
    if (k.barrels) return k.barrels.map(([a, b]) => disc(x + a, y + b, 0.295 * k.s, 0, 0.9 * k.h));
    const q = (a, b) => (k.turn ? [0.5 - b, 0.5 - a, 0.5 + b, 0.5 + a] : [0.5 - a, 0.5 - b, 0.5 + a, 0.5 + b]);
    return [rect(x, y, 0, 0.65, q(0.47, 0.41)), rect(x, y, 0.65, 0.97, k.turn ? q(0.39, 0.22) : [0.11, 0.28, 0.89, 0.72])];
  }
  if (isBarrier(id)) {
    const q = (b) => (bagsTurned(map, x, y) ? [0.5 - b, 0, 0.5 + b, 1] : [0, 0.5 - b, 1, 0.5 + b]);
    return [rect(x, y, 0, 0.78, q(0.47)), rect(x, y, 0.78, 0.94, q(0.22))];
  }
  if (id === B.FENCE && isBelt(map, x, y)) {
    const [L, R] = beltEnds(map, x, y);
    return [rect(x, y, 0, BELT.top, [L ? 0 : 0.06, BELT.edge, R ? 1 : 0.94, 1 - BELT.edge], false, false)];
  }
  if (id === B.WALL && onRoof(map, x, y)) return [{ z0: 0, z1: PARAPET, bullet: true, sight: true }];
  if (id === B.COUNTER && map.sites?.city) return furnitureParts(furniture(map, x, y)).map((p) => rect(x, y, p.z0, p.z1, p.q, p.bullet, p.sight));
  if (id === B.COUNTER && !map.home) {
    const [z0, z1] = TABLETOP;
    return [rect(x, y, z0, z1, [0, 0.06, 1, 0.94]), rect(x, y, 0, z0, [0.08, 0.1, 0.92, 0.9], false, false)];
  }
  if (id === B.FENCE && inPipe(map, x, y)) return [rect(x, y, 0, 2.8, [0.4, 0.4, 0.6, 0.6], false, false), rect(x, y, 0, 2.8, fenceLinks(map, x, y).U || fenceLinks(map, x, y).D ? [0.45, 0, 0.55, 1] : [0, 0.45, 1, 0.55], false, false)];
  if (id === B.FENCE) {
    const { L, R, U, D } = fenceLinks(map, x, y);
    const out = [rect(x, y, 0, 1.2, [0.44, 0.44, 0.56, 0.56], false, false)];
    if (L || R) out.push(rect(x, y, 0.2, 1.1, [L ? 0 : 0.5, 0.46, R ? 1 : 0.5, 0.58], false, false));
    if (U || D) out.push(rect(x, y, 0.2, 1.1, [0.46, U ? 0 : 0.5, 0.58, D ? 1 : 0.5], false, false));
    return out;
  }
  if (id === B.WRECK) {
    const c = wreckAt(map, x, y);
    if (c.kind === 'container') return containerParts(c).map((p) => ({ bullet: true, sight: true, ...p }));
    if (c.kind !== 'van') return machineParts(c).map((p) => ({ bullet: true, sight: true, ...p }));
    const len = c.ew ? c.W : c.H;
    const wid = c.ew ? c.H : c.W;
    const V = VAN;
    const q = (t0, t1, w = V.edge) => {
      const [a, b] = c.flip ? [1 - t1, 1 - t0] : [t0, t1];
      const [p0, p1] = [a, b].map((t) => len / 2 + (t - 0.5) * (len - 0.06));
      return c.ew ? [p0, w, p1, wid - w] : [w, p0, wid - w, p1];
    };
    if (len < PILE) return [rect(c.x, c.y, 0, 0.9, q(0, 1)), rect(c.x, c.y, 0.9, 1.46, q(0.12, 0.85))];
    const wheel = (t) => rect(c.x, c.y, 0, V.gap, q(t - 0.09, t + 0.09));
    return [wheel(0.2), wheel(0.82), rect(c.x, c.y, V.gap, V.belt, q(0, 1)), rect(c.x, c.y, V.belt, V.top, q(0, V.nose))];
  }
  return SOLIDS[id].parts.map(([z0, h, bullet, sight, q]) => [z0, h === WALL_H ? ceilAt(map, x, y) : h, bullet, sight, q]).map(([z0, z1, bullet, sight, q]) => (q ? rect(x, y, z0, z1, q, bullet, sight) : { z0, z1, bullet, sight }));
}
export function partsAt(w, x, y, id) {
  if (id === B.STAIRS && w.wellGrid?.[y * w.map.w + x]) return null;
  if (!SOLIDS[id]) return null;
  const cells = (w.cells ??= new Map());
  const i = y * w.map.w + x;
  const old = cells.get(i);
  if (old?.id === id) return old.parts;
  const parts = build(w.map, x, y, id);
  cells.set(i, { id, parts });
  return parts;
}
const isLanding = (w, x, y) => Boolean(w.wellGrid?.[y * w.map.w + x]) && w.map.getBlock(x, y) === B.STAIRS;
export function insideSolid(w, x, y, z) {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (!w.map.isSolid(tx, ty) || isLanding(w, tx, ty)) return false;
  const parts = w.map.inBounds(tx, ty) ? partsAt(w, tx, ty, w.map.getBlock(tx, ty)) : null;
  if (!parts) return true;
  return parts.some((p) => z >= p.z0 && z < p.z1 && (p.r ? Math.hypot(x - p.cx, y - p.cy) < p.r : p.x0 === undefined || (x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1)));
}
const BUMP = 1.2;
const ROCK_WALK = 0.42;
const out2 = (e, x0, y0, x1, y1, r) => {
  const dx = e.x - Math.max(x0, Math.min(x1, e.x));
  const dy = e.y - Math.max(y0, Math.min(y1, e.y));
  const d = Math.hypot(dx, dy);
  if (d >= r) return;
  if (d > 1e-6) {
    e.x += (dx / d) * (r - d);
    e.y += (dy / d) * (r - d);
    return;
  }
  const side = [e.x - x0, x1 - e.x, e.y - y0, y1 - e.y];
  const k = side.indexOf(Math.min(...side));
  if (k === 0) e.x = x0 - r;
  else if (k === 1) e.x = x1 + r;
  else if (k === 2) e.y = y0 - r;
  else e.y = y1 + r;
};
const WHOLE = (id) => !SOLIDS[id] || isStructure(id) || id === B.CAVE || id === B.BOARD || id === B.EXIT || id === B.ROOF || id === B.VOID;
export function pushOut(w, e, tx, ty, r) {
  if (!w.map.inBounds(tx, ty)) return true;
  const id = w.map.getBlock(tx, ty);
  if (!SOLID[id] || isLanding(w, tx, ty)) return false;
  if (WHOLE(id)) return true;
  for (const p of partsAt(w, tx, ty, id)) {
    if (p.z0 >= BUMP) continue;
    if (!p.r) {
      out2(e, p.x0 ?? tx, p.y0 ?? ty, p.x1 ?? tx + 1, p.y1 ?? ty + 1, r);
      continue;
    }
    const dx = e.x - p.cx;
    const dy = e.y - p.cy;
    const d = Math.hypot(dx, dy);
    const far = r + (id === B.ROCK ? Math.min(p.r, ROCK_WALK) : p.r);
    if (d >= far) continue;
    if (d > 1e-6) {
      e.x += (dx / d) * (far - d);
      e.y += (dy / d) * (far - d);
    } else e.x += far;
  }
  if (id !== B.TREE && id !== B.ROCK) out2(e, tx, ty, tx + 1, ty + 1, 0.001);
  return false;
}
export function blockedBy(w, x, y, r) {
  let top = 0;
  for (let ty = Math.floor(y - r); ty <= Math.floor(y + r); ty++) {
    for (let tx = Math.floor(x - r); tx <= Math.floor(x + r); tx++) {
      if (!w.map.inBounds(tx, ty)) return Infinity;
      const id = w.map.getBlock(tx, ty);
      if (!SOLID[id] || isLanding(w, tx, ty)) continue;
      const near = Math.hypot(x - Math.max(tx, Math.min(tx + 1, x)), y - Math.max(ty, Math.min(ty + 1, y))) < r;
      if (WHOLE(id)) {
        if (near) return Infinity;
        continue;
      }
      const e = { x, y };
      pushOut(w, e, tx, ty, r);
      if (Math.hypot(e.x - x, e.y - y) < 1e-6) continue;
      if (id === B.TREE || id === B.ROCK) return Infinity;
      for (const p of partsAt(w, tx, ty, id)) top = Math.max(top, p.z1);
    }
  }
  return top;
}
export function vaultSpot(w, x, y, yaw, r, V) {
  const dx = Math.cos(yaw);
  const dy = Math.sin(yaw);
  let h = 0;
  for (let t = 0.05; t <= V.far; t += 0.05) {
    const X = x + dx * t;
    const Y = y + dy * t;
    const top = blockedBy(w, X, Y, 0.15);
    if (top > V.high) return null;
    if (top) h = Math.max(h, top);
    else if (!h && t > V.reach) return null;
    else if (h && !blockedBy(w, X, Y, r + 0.01)) return { x: X, y: Y, h };
  }
  return null;
}
