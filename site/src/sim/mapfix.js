import { B, SOLID } from './tiles.js';
const CUTTABLE = new Set([B.TREE, B.ROCK, B.BUSH]);
export function connectSpawns(map, fx, fy, spawns) {
  const W = map.w;
  const H = map.h;
  const cost = (x, y) => {
    if (!map.inBounds(x, y)) return -1;
    const b = map.getBlock(x, y);
    if (!SOLID[b] || b === B.DOOR) return b === B.BUSH ? 1 : 0;
    return CUTTABLE.has(b) ? 1 : -1;
  };
  const dist = new Int32Array(W * H).fill(-1);
  const parent = new Int32Array(W * H).fill(-1);
  const start = Math.floor(fy) * W + Math.floor(fx);
  dist[start] = 0;
  const deque = [start];
  let head = 0;
  const front = [];
  while (front.length || head < deque.length) {
    const i = front.length ? front.pop() : deque[head++];
    const x = i % W;
    const y = Math.floor(i / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const c = cost(nx, ny);
      if (c < 0) continue;
      const j = ny * W + nx;
      const d = dist[i] + c;
      if (dist[j] >= 0 && dist[j] <= d) continue;
      dist[j] = d;
      parent[j] = i;
      if (c === 0) front.push(j);
      else deque.push(j);
    }
  }
  let cut = 0;
  for (const s of spawns) {
    let i = Math.floor(s.y) * W + Math.floor(s.x);
    if (dist[i] <= 0) continue;
    while (i >= 0 && i !== start) {
      const x = i % W;
      const y = Math.floor(i / W);
      const b = map.getBlock(x, y);
      if (b === B.TREE || b === B.ROCK) {
        map.setBlock(x, y, B.NONE);
        cut++;
      }
      i = parent[i];
    }
  }
  return cut;
}
