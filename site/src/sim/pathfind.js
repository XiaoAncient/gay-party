import { B, F, SOLID } from './tiles.js';
const DIRS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];
export function passable(map, x, y, noDoors = false) {
  if (!map.inBounds(x, y)) return false;
  const b = map.getBlock(x, y);
  return SOLID[b] === 0 || (b === B.DOOR && !noDoors);
}
function stepCost(map, x, y) {
  const b = map.getBlock(x, y);
  let c = b === B.BUSH ? 1.6 : b === B.DOOR ? 2 : b === B.WINDOW_BROKEN ? 3 : 1;
  if (map.getFloor(x, y) === F.WATER) c *= 2;
  return c;
}
const buffers = new WeakMap();
function getBuffers(map) {
  let b = buffers.get(map);
  if (!b) {
    const n = map.w * map.h;
    b = { g: new Float32Array(n), parent: new Int32Array(n), seen: new Uint32Array(n), closed: new Uint32Array(n), gen: 0 };
    buffers.set(map, b);
  }
  return b;
}
class MinHeap {
  constructor() {
    this.items = [];
    this.keys = [];
  }
  get size() {
    return this.items.length;
  }
  push(item, key) {
    const items = this.items;
    const keys = this.keys;
    let i = items.length;
    items.push(item);
    keys.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (keys[p] <= key) break;
      items[i] = items[p];
      keys[i] = keys[p];
      i = p;
    }
    items[i] = item;
    keys[i] = key;
  }
  pop() {
    const items = this.items;
    const keys = this.keys;
    const top = items[0];
    const lastItem = items.pop();
    const lastKey = keys.pop();
    const n = items.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        if (l >= n) break;
        const r = l + 1;
        const c = r < n && keys[r] < keys[l] ? r : l;
        if (keys[c] >= lastKey) break;
        items[i] = items[c];
        keys[i] = keys[c];
        i = c;
      }
      items[i] = lastItem;
      keys[i] = lastKey;
    }
    return top;
  }
}
function nearestPassable(map, x, y, radius, noDoors) {
  for (let r = 1; r <= radius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === r && passable(map, x + dx, y + dy, noDoors)) return { x: x + dx, y: y + dy };
      }
    }
  }
  return null;
}
export function findPath(map, sx, sy, gx, gy, maxNodes = 12000, noDoors = false) {
  if (!passable(map, gx, gy, noDoors)) {
    const alt = nearestPassable(map, gx, gy, 3, noDoors);
    if (!alt) return null;
    gx = alt.x;
    gy = alt.y;
  }
  if (sx === gx && sy === gy) return [[gx + 0.5, gy + 0.5]];
  const W = map.w;
  const b = getBuffers(map);
  const gen = ++b.gen;
  const start = sy * W + sx;
  const goal = gy * W + gx;
  const h = (x, y) => {
    const dx = Math.abs(x - gx);
    const dy = Math.abs(y - gy);
    return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
  };
  const open = new MinHeap();
  b.g[start] = 0;
  b.seen[start] = gen;
  b.parent[start] = -1;
  open.push(start, h(sx, sy));
  let expanded = 0;
  while (open.size) {
    const cur = open.pop();
    if (b.closed[cur] === gen) continue;
    b.closed[cur] = gen;
    if (cur === goal) {
      const path = [];
      for (let i = cur; i !== start; i = b.parent[i]) path.push([(i % W) + 0.5, Math.floor(i / W) + 0.5]);
      return path.reverse();
    }
    if (++expanded > maxNodes) return null;
    const cx = cur % W;
    const cy = Math.floor(cur / W);
    const curDoor = map.getBlock(cx, cy) === B.DOOR;
    for (const [dx, dy, base] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!passable(map, nx, ny, noDoors)) continue;
      if (dx !== 0 && dy !== 0) {
        const side = (x, y) => passable(map, x, y, noDoors) || map.getBlock(x, y) === B.TREE;
        if (!side(cx + dx, cy) || !side(cx, cy + dy)) continue;
        if (curDoor || map.getBlock(nx, ny) === B.DOOR) continue;
      }
      const ni = ny * W + nx;
      if (b.closed[ni] === gen) continue;
      const ng = b.g[cur] + base * stepCost(map, nx, ny);
      if (b.seen[ni] !== gen || ng < b.g[ni]) {
        b.seen[ni] = gen;
        b.g[ni] = ng;
        b.parent[ni] = cur;
        open.push(ni, ng + h(nx, ny));
      }
    }
  }
  return null;
}
export function findNearest(map, sx, sy, ok, maxNodes = 400, noDoors = false) {
  const W = map.w;
  const b = getBuffers(map);
  const gen = ++b.gen;
  const start = sy * W + sx;
  const open = new MinHeap();
  b.g[start] = 0;
  b.seen[start] = gen;
  b.parent[start] = -1;
  open.push(start, 0);
  let expanded = 0;
  while (open.size) {
    const cur = open.pop();
    if (b.closed[cur] === gen) continue;
    b.closed[cur] = gen;
    const cx = cur % W;
    const cy = Math.floor(cur / W);
    if (cur !== start && ok(cx, cy)) {
      const path = [];
      for (let i = cur; i !== start; i = b.parent[i]) path.push([(i % W) + 0.5, Math.floor(i / W) + 0.5]);
      return path.reverse();
    }
    if (++expanded > maxNodes) return null;
    const curDoor = map.getBlock(cx, cy) === B.DOOR;
    for (const [dx, dy, base] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!passable(map, nx, ny, noDoors)) continue;
      if (dx !== 0 && dy !== 0) {
        const side = (x, y) => passable(map, x, y, noDoors) || map.getBlock(x, y) === B.TREE;
        if (!side(cx + dx, cy) || !side(cx, cy + dy)) continue;
        if (curDoor || map.getBlock(nx, ny) === B.DOOR) continue;
      }
      const ni = ny * W + nx;
      if (b.closed[ni] === gen) continue;
      const ng = b.g[cur] + base * stepCost(map, nx, ny);
      if (b.seen[ni] !== gen || ng < b.g[ni]) {
        b.seen[ni] = gen;
        b.g[ni] = ng;
        b.parent[ni] = cur;
        open.push(ni, ng);
      }
    }
  }
  return null;
}
export function walkableLine(map, x0, y0, x1, y1, r) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(1, Math.ceil(d / 0.25));
  for (let i = 1; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = y0 + ((y1 - y0) * i) / n;
    if (
      map.isSolid(Math.floor(x - r), Math.floor(y - r)) ||
      map.isSolid(Math.floor(x + r), Math.floor(y - r)) ||
      map.isSolid(Math.floor(x - r), Math.floor(y + r)) ||
      map.isSolid(Math.floor(x + r), Math.floor(y + r))
    ) return false;
  }
  return true;
}
