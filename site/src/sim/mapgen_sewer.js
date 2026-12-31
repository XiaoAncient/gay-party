import { F, B } from './tiles.js';
import { Rng } from './rng.js';
export const SEWER_W = 124;
export const SEWER_H = 90;
const NX = [8, 32, 56, 80, 104];
const NY = [8, 32, 56, 80];
const TUN = 3;
const CH = 4;
export const SEWER_LADDERS = [[0, 0], [0, 3], [4, 3]];
const HUB = [2, 2];
const HALL = { rx: 9, ry: 7 };
const EXIT = { x0: 110, y0: 27, x1: 121, y1: 37 };
export const SEWER_EXIT = { x: 116, y: 32 };
const WAREHOUSE = [3, 1];
const NO_ROOM = new Set(['1,1', '2,1', '1,2', '2,2']);
const EXIT_AREA = new Set(['3,1', '4,0', '4,1', '4,2', '3,2']);
export function buildSewer(map, ox, oy, seed) {
  const rng = new Rng((seed ^ 0x5e3e1d) >>> 0);
  const open = new Uint8Array(SEWER_W * SEWER_H);
  const inS = (x, y) => x >= 0 && y >= 0 && x < SEWER_W && y < SEWER_H;
  const isOpen = (x, y) => inS(x, y) && open[y * SEWER_W + x] === 1;
  const carve = (x, y, floor, block = B.NONE) => {
    if (!inS(x, y)) return;
    open[y * SEWER_W + x] = 1;
    map.setFloor(ox + x, oy + y, floor);
    map.setBlock(ox + x, oy + y, block);
  };
  const shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const k = rng.int(0, i);
      [arr[i], arr[k]] = [arr[k], arr[i]];
    }
    return arr;
  };
  const edgeKey = (i, j, h) => `${i},${j},${h ? 'h' : 'v'}`;
  const edges = [];
  for (let j = 0; j < NY.length; j++) {
    for (let i = 0; i < NX.length; i++) {
      if (i + 1 < NX.length) edges.push({ i, j, h: true });
      if (j + 1 < NY.length) edges.push({ i, j, h: false });
    }
  }
  shuffle(edges);
  const parent = Array.from({ length: NX.length * NY.length }, (_, k) => k);
  const find = (k) => (parent[k] === k ? k : (parent[k] = find(parent[k])));
  const carved = new Set();
  for (const e of edges) {
    const a = find(e.j * NX.length + e.i);
    const b = find((e.h ? e.j : e.j + 1) * NX.length + (e.h ? e.i + 1 : e.i));
    if (a === b) continue;
    parent[a] = b;
    carved.add(edgeKey(e.i, e.j, e.h));
  }
  for (const e of edges) if (rng.chance(0.4)) carved.add(edgeKey(e.i, e.j, e.h));
  carved.add(edgeKey(3, 1, true));
  const cells = [];
  for (let j = 0; j < NY.length - 1; j++) for (let i = 0; i < NX.length - 1; i++) if (!NO_ROOM.has(`${i},${j}`) && !(i === WAREHOUSE[0] && j === WAREHOUSE[1])) cells.push([i, j]);
  shuffle(cells);
  const rooms = [{ kind: 'warehouse', cell: WAREHOUSE, size: [11, 11], side: 'n' }];
  rooms.push({ kind: 'pump', cell: cells[0], size: [11, 9] });
  for (let k = 1; k <= 4; k++) rooms.push({ kind: 'maint', cell: cells[k], size: [9, 7] });
  const sideEdge = (i, j, s) => (s === 'n' ? edgeKey(i, j, true) : s === 's' ? edgeKey(i, j + 1, true) : s === 'w' ? edgeKey(i, j, false) : edgeKey(i + 1, j, false));
  for (const r of rooms) {
    if (r.side) continue;
    const [i, j] = r.cell;
    r.side = shuffle(['n', 's', 'w', 'e']).find((s) => carved.has(sideEdge(i, j, s))) ?? 'n';
    carved.add(sideEdge(i, j, r.side));
  }
  for (const k of carved) {
    const [i, j, d] = k.split(',');
    const ii = Number(i);
    const jj = Number(j);
    if (d === 'h') {
      for (let x = NX[ii]; x <= NX[ii + 1]; x++) for (let dy = -TUN; dy <= TUN; dy++) carve(x, NY[jj] + dy, Math.abs(dy) <= 1 ? F.WATER : F.CONCRETE);
    } else {
      for (let y = NY[jj]; y <= NY[jj + 1]; y++) for (let dx = -TUN; dx <= TUN; dx++) carve(NX[ii] + dx, y, Math.abs(dx) <= 1 ? F.WATER : F.CONCRETE);
    }
  }
  for (let j = 0; j < NY.length; j++) {
    for (let i = 0; i < NX.length; i++) {
      if (i === HUB[0] && j === HUB[1]) continue;
      for (let dy = -CH; dy <= CH; dy++) for (let dx = -CH; dx <= CH; dx++) carve(NX[i] + dx, NY[j] + dy, Math.abs(dx) <= 1 && Math.abs(dy) <= 1 ? F.WATER : F.CONCRETE);
    }
  }
  const hx = NX[HUB[0]];
  const hy = NY[HUB[1]];
  for (let dy = -HALL.ry; dy <= HALL.ry; dy++) {
    for (let dx = -HALL.rx; dx <= HALL.rx; dx++) {
      const pool = Math.abs(dx) <= 3 && Math.abs(dy) <= 2;
      carve(hx + dx, hy + dy, pool ? F.WATER : F.CONCRETE, pool && (Math.abs(dx) <= 2 && Math.abs(dy) <= 1) ? B.DEEP : B.NONE);
    }
  }
  const placed = [];
  for (const r of rooms) {
    const [i, j] = r.cell;
    const bx0 = NX[i] + CH + 3;
    const bx1 = NX[i + 1] - CH - 3;
    const by0 = NY[j] + CH + 3;
    const by1 = NY[j + 1] - CH - 3;
    const [w, h] = r.size;
    const x0 = Math.floor((bx0 + bx1 - w + 1) / 2);
    const y0 = Math.floor((by0 + by1 - h + 1) / 2);
    const room = { kind: r.kind, x0, y0, x1: x0 + w - 1, y1: y0 + h - 1 };
    for (let y = room.y0; y <= room.y1; y++) for (let x = room.x0; x <= room.x1; x++) carve(x, y, F.CONCRETE);
    const cx = Math.floor((room.x0 + room.x1) / 2);
    const cy = Math.floor((room.y0 + room.y1) / 2);
    const [dx, dy] = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[r.side];
    let x = r.side === 'w' ? room.x0 - 1 : r.side === 'e' ? room.x1 + 1 : cx;
    let y = r.side === 'n' ? room.y0 - 1 : r.side === 's' ? room.y1 + 1 : cy;
    room.door = { x, y };
    carve(x, y, F.CONCRETE, B.DOOR);
    for (let k = 0; k < 10; k++) {
      x += dx;
      y += dy;
      if (isOpen(x, y)) break;
      carve(x, y, F.CONCRETE);
    }
    placed.push(room);
  }
  for (let y = EXIT.y0; y <= EXIT.y1; y++) for (let x = EXIT.x0; x <= EXIT.x1; x++) carve(x, y, F.CONCRETE);
  for (let y = NY[1] - 2; y <= NY[1] + 2; y++) for (let x = NX[4] + CH + 1; x < EXIT.x0; x++) carve(x, y, F.CONCRETE);
  for (let y = NY[1] - 2; y <= NY[1] + 2; y++) carve(EXIT.x1 + 1, y, F.WATER, B.FENCE);
  for (let y = 0; y < SEWER_H; y++) {
    for (let x = 0; x < SEWER_W; x++) {
      if (isOpen(x, y)) continue;
      let near = false;
      for (let yy = y - 1; yy <= y + 1 && !near; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (isOpen(xx, yy)) near = true;
      if (near) {
        map.setFloor(ox + x, oy + y, F.CONCRETE);
        map.setBlock(ox + x, oy + y, B.WALL);
      }
    }
  }
  const ladders = SEWER_LADDERS.map(([i, j]) => {
    const x = NX[i] - CH + 1;
    const y = NY[j] - CH + 1;
    map.setBlock(ox + x, oy + y, B.MANHOLE);
    return { x: ox + x, y: oy + y, ax: ox + x + 1.5, ay: oy + y + 0.5 };
  });
  const put = (x, y, b) => {
    if (isOpen(x, y) && map.getBlock(ox + x, oy + y) === B.NONE) map.setBlock(ox + x, oy + y, b);
  };
  const furnish = (room, list) => {
    const spots = [];
    for (let x = room.x0; x <= room.x1; x++) spots.push([x, room.y0], [x, room.y1]);
    for (let y = room.y0 + 1; y < room.y1; y++) spots.push([room.x0, y], [room.x1, y]);
    const ok = spots.filter(([x, y]) => (x - room.x0 + y - room.y0) % 2 === 0 && Math.hypot(x - room.door.x, y - room.door.y) > 2.5);
    shuffle(ok);
    list.forEach((b, k) => ok[k] && put(ok[k][0], ok[k][1], b));
  };
  const KITS = {
    warehouse: [B.RELOADER, B.SAFE, B.SAFE, B.GUNBOX, B.GUNBOX, B.CRATE, B.CRATE, B.CRATE, B.CABINET],
    pump: [B.GUNBOX, B.CABINET, B.CABINET, B.MEDBOX, B.CRATE, B.CRATE],
    maint: [B.CABINET, B.CRATE, B.CABINET],
  };
  for (const room of placed) {
    const kit = [...KITS[room.kind]];
    if (room.kind === 'maint' && rng.chance(0.5)) kit.push(B.MEDBOX);
    furnish(room, kit);
  }
  for (const [dx, dy, b] of [[-HALL.rx, -HALL.ry, B.SAFE], [HALL.rx, -HALL.ry, B.GUNBOX], [-HALL.rx, HALL.ry, B.MEDBOX], [HALL.rx, HALL.ry, B.CRATE]]) put(hx + dx, hy + dy, b);
  put(EXIT.x0, EXIT.y0, B.CRATE);
  for (let j = 0; j < NY.length; j++) {
    for (let i = 0; i < NX.length; i++) {
      if ((i === HUB[0] && j === HUB[1]) || SEWER_LADDERS.some(([a, b]) => a === i && b === j) || !rng.chance(0.35)) continue;
      put(NX[i] + (rng.chance(0.5) ? CH : -CH), NY[j] + (rng.chance(0.5) ? CH : -CH), B.CRATE);
    }
  }
  const pump = placed.find((r) => r.kind === 'pump');
  let breaker = null;
  if (pump) {
    const d = pump.door;
    const row = d.y < pump.y0 ? pump.y1 : d.y > pump.y1 ? pump.y0 : null;
    const col = row === null ? (d.x < pump.x0 ? pump.x1 : pump.x0) : null;
    const mid = row !== null ? Math.floor((pump.x0 + pump.x1) / 2) : Math.floor((pump.y0 + pump.y1) / 2);
    const lim = row !== null ? pump.x1 - pump.x0 : pump.y1 - pump.y0;
    for (let k = 0; k <= lim && !breaker; k++) {
      const off = k % 2 ? (k + 1) / 2 : -k / 2;
      const x = row !== null ? mid + off : col;
      const y = row !== null ? row : mid + off;
      if (x < pump.x0 || x > pump.x1 || y < pump.y0 || y > pump.y1 || map.getBlock(ox + x, oy + y) !== B.NONE) continue;
      map.setBlock(ox + x, oy + y, B.BREAKER);
      breaker = { x: ox + x, y: oy + y };
    }
  }
  const wh = placed.find((r) => r.kind === 'warehouse');
  const spawns = [
    { type: 'elite', x: ox + EXIT.x0 + 3.5, y: oy + EXIT.y0 + 2.5, angle: Math.PI, guard: true },
    { type: 'elite', x: ox + EXIT.x0 + 3.5, y: oy + EXIT.y1 - 1.5, angle: Math.PI, guard: true },
    { type: 'elite', x: ox + wh.door.x + 0.5, y: oy + wh.door.y + 2.5, angle: -Math.PI / 2, guard: true },
    { type: 'elite', x: ox + (wh.x0 + wh.x1) / 2 + 2.5, y: oy + wh.y1 - 1.5, angle: -Math.PI / 2 },
  ];
  const nodes = [];
  for (let j = 0; j < NY.length; j++) {
    for (let i = 0; i < NX.length; i++) {
      const k = `${i},${j}`;
      if ((i === HUB[0] && j === HUB[1]) || EXIT_AREA.has(k) || SEWER_LADDERS.some(([a, b]) => a === i && b === j)) continue;
      nodes.push([i, j]);
    }
  }
  shuffle(nodes);
  const monsters = [];
  nodes.slice(0, 5).forEach(([i, j], k) => {
    for (const [dx, dy] of [[-2, -2], [2, -2], [0, 2]]) monsters.push({ type: 'sewerhunter', x: ox + NX[i] + dx + 0.5, y: oy + NY[j] + dy + 0.5, pack: 101 + k });
  });
  for (const [i, j] of nodes.slice(5, 9)) monsters.push({ type: 'sewerpouncer', x: ox + NX[i] + 2.5, y: oy + NY[j] + 2.5 });
  for (const r of placed.filter((q) => q.kind === 'maint' || q.kind === 'pump').slice(0, 4)) monsters.push({ type: 'sewerlurker', x: ox + Math.floor((r.x0 + r.x1) / 2) + 0.5, y: oy + Math.floor((r.y0 + r.y1) / 2) + 0.5 });
  monsters.push({ type: 'sewerboss', x: ox + hx + 0.5, y: oy + hy + HALL.ry - 2 + 0.5 });
  return {
    monsters,
    ladders,
    exit: { x: ox + SEWER_EXIT.x + 0.5, y: oy + SEWER_EXIT.y + 0.5 },
    hall: { x: ox + hx + 0.5, y: oy + hy + 0.5 },
    rooms: placed.map((r) => ({ kind: r.kind, x: ox + r.x0, y: oy + r.y0, w: r.x1 - r.x0 + 1, h: r.y1 - r.y0 + 1 })),
    breaker,
    spawns,
  };
}
