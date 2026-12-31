import { B, BULLETPROOF } from './tiles.js';
import { castRayMask } from './visibility.js';
export const SANDBAG = { hp: 400, own: 1.6, behind: 1.7, blast: 260 };
export function isBarrier(b) {
  return b === B.BARRIER || b === B.BARRIER_DMG;
}
export function isLowCover(b) {
  return isBarrier(b) || b === B.PLANTER || b === B.TELLER;
}
export function passesBarrier(world, b, tx, ty) {
  const cx = tx + 0.5;
  const cy = ty + 0.5;
  if (Number.isFinite(b.ox) && Math.hypot(b.ox - cx, b.oy - cy) <= SANDBAG.own) return true;
  if (b.aim) {
    for (const o of world.entities) {
      if (o.dead || o.hp === undefined || o.id === b.shooter) continue;
      if (Math.hypot(o.x - b.aim.x, o.y - b.aim.y) > (o.radius ?? 0.35) + 0.35) continue;
      if (Math.hypot(o.x - cx, o.y - cy) <= SANDBAG.behind) return true;
    }
  }
  return false;
}
export function damageBarrier(world, tx, ty, amount) {
  const map = world.map;
  const b = map.getBlock(tx, ty);
  if (!isBarrier(b) || !(amount > 0)) return;
  world.barrierHp ??= new Map();
  const i = ty * map.w + tx;
  const hp = (world.barrierHp.get(i) ?? SANDBAG.hp) - amount;
  if (hp <= 0) {
    world.barrierHp.delete(i);
    map.setBlock(tx, ty, B.NONE);
    world.events.push({ type: 'barrierBreak', x: tx + 0.5, y: ty + 0.5 });
    return;
  }
  world.barrierHp.set(i, hp);
  if (b === B.BARRIER && hp <= SANDBAG.hp / 2) map.setBlock(tx, ty, B.BARRIER_DMG);
}
function tileExit(x, y, dx, dy, tx, ty) {
  const ex = dx > 0 ? (tx + 1 - x) / dx : dx < 0 ? (tx - x) / dx : Infinity;
  const ey = dy > 0 ? (ty + 1 - y) / dy : dy < 0 ? (ty - y) / dy : Infinity;
  return Math.min(ex, ey);
}
const ray = { hit: false, dist: 0, tx: 0, ty: 0 };
export function bulletRay(world, b, step) {
  let ox = b.x;
  let oy = b.y;
  let went = 0;
  for (let n = 0; n < 6; n++) {
    const w = castRayMask(world.map, BULLETPROOF, ox, oy, b.dx, b.dy, step - went, ray);
    if (!w.hit) return { hit: false, dist: step };
    const at = went + w.dist;
    const block = world.map.getBlock(w.tx, w.ty);
    if (!isLowCover(block)) return { hit: true, dist: at, tx: w.tx, ty: w.ty, barrier: false };
    if (!passesBarrier(world, b, w.tx, w.ty)) return { hit: true, dist: at, tx: w.tx, ty: w.ty, barrier: true };
    const exit = tileExit(b.x, b.y, b.dx, b.dy, w.tx, w.ty) + 1e-4;
    if (exit >= step) return { hit: false, dist: step };
    went = exit;
    ox = b.x + b.dx * exit;
    oy = b.y + b.dy * exit;
  }
  return { hit: false, dist: step };
}
export function coveredFrom(world, e, t) {
  const d = Math.hypot(t.x - e.x, t.y - e.y);
  if (d < 0.5) return false;
  const b = { x: e.x, y: e.y, dx: (t.x - e.x) / d, dy: (t.y - e.y) / d, ox: e.x, oy: e.y, aim: null, shooter: e.id };
  const r = bulletRay(world, b, d);
  if (!r.hit || !r.barrier) return false;
  return Math.hypot(t.x - (r.tx + 0.5), t.y - (r.ty + 0.5)) <= SANDBAG.behind;
}
const SHAPES = [
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [0, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1]],
];
const BAD_FLOOR = new Set([3, 5, 6, 7]);
export function sandbagNests(map, rng, count, avoid = [], near = [], maxW = map.w) {
  let placed = 0;
  for (let tries = 0; tries < count * 60 && placed < count; tries++) {
    const x = rng.int(4, maxW - 6);
    const y = rng.int(4, map.h - 6);
    if (avoid.some((p) => Math.hypot(p.x - x, p.y - y) < 7)) continue;
    if (near.some((p) => Math.hypot(p.x - x, p.y - y) < 4)) continue;
    if (tryNest(map, x, y, SHAPES[rng.int(0, SHAPES.length - 1)])) placed++;
  }
  return placed;
}
export function sandbagsNearEnemies(map, rng, npcs, avoid = [], maxW = map.w, isHuman = () => true) {
  let placed = 0;
  for (const n of npcs) {
    if (n.x >= maxW || !isHuman(n)) continue;
    if (barrierNear(map, n.x, n.y, 6)) continue;
    for (let tries = 0; tries < 50; tries++) {
      const a = rng.range(-Math.PI, Math.PI);
      const d = rng.range(3, 9);
      const x = Math.floor(n.x + Math.cos(a) * d);
      const y = Math.floor(n.y + Math.sin(a) * d);
      if (x < 4 || y < 4 || x > maxW - 6 || y > map.h - 6) continue;
      if (avoid.some((p) => Math.hypot(p.x - x, p.y - y) < 7)) continue;
      const shape = SHAPES[rng.int(0, SHAPES.length - 1)];
      if (shape.some(([dx, dy]) => npcs.some((p) => Math.hypot(p.x - (x + dx + 0.5), p.y - (y + dy + 0.5)) < 2))) continue;
      if (tryNest(map, x, y, shape, 1)) {
        placed++;
        break;
      }
    }
  }
  return placed;
}
function barrierNear(map, cx, cy, r) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) if (map.getBlock(x, y) === B.BARRIER) return true;
  }
  return false;
}
function tryNest(map, x, y, shape, ring = 2) {
  const cells = shape.map(([dx, dy]) => [x + dx, y + dy]);
  for (const [cx, cy] of cells) if (map.getBlock(cx, cy) !== B.NONE || BAD_FLOOR.has(map.getFloor(cx, cy))) return false;
  for (const [cx, cy] of cells) {
    for (let dy = -ring; dy <= ring; dy++) {
      for (let dx = -ring; dx <= ring; dx++) {
        if (cells.some(([qx, qy]) => qx === cx + dx && qy === cy + dy)) continue;
        const b = map.getBlock(cx + dx, cy + dy);
        if (b !== B.NONE && b !== B.BUSH) return false;
      }
    }
  }
  if (!keepsConnected(map, cells)) return false;
  for (const [cx, cy] of cells) map.setBlock(cx, cy, B.BARRIER);
  return true;
}
function keepsConnected(map, cells) {
  const x0 = Math.min(...cells.map((c) => c[0])) - 3;
  const y0 = Math.min(...cells.map((c) => c[1])) - 3;
  const w = Math.max(...cells.map((c) => c[0])) + 3 - x0 + 1;
  const h = Math.max(...cells.map((c) => c[1])) + 3 - y0 + 1;
  const isCell = (x, y) => cells.some(([cx, cy]) => cx === x && cy === y);
  const walk = (x, y, after) => map.inBounds(x, y) && !(after && isCell(x, y)) && (!map.isSolid(x, y) || map.getBlock(x, y) === B.DOOR);
  const label = (after) => {
    const lab = new Int16Array(w * h).fill(-1);
    let n = 0;
    for (let i = 0; i < w * h; i++) {
      if (lab[i] >= 0 || !walk(x0 + (i % w), y0 + Math.floor(i / w), after)) continue;
      const stack = [i];
      lab[i] = n;
      while (stack.length) {
        const j = stack.pop();
        const jx = j % w;
        const jy = Math.floor(j / w);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = jx + dx;
          const ny = jy + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const k = ny * w + nx;
          if (lab[k] >= 0 || !walk(x0 + nx, y0 + ny, after)) continue;
          lab[k] = n;
          stack.push(k);
        }
      }
      n++;
    }
    return lab;
  };
  const before = label(false);
  const after = label(true);
  const same = new Map();
  for (let i = 0; i < w * h; i++) {
    if (before[i] < 0 || after[i] < 0) continue;
    const prev = same.get(before[i]);
    if (prev === undefined) same.set(before[i], after[i]);
    else if (prev !== after[i]) return false;
  }
  return true;
}
