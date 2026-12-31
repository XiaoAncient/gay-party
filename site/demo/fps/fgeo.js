
import { B, F, isStructure } from '../../src/sim/tiles.js';
import { hash2 } from '../../src/sim/rng.js';
import { SOLIDS, WALL_H, DOOR_H, HOME } from './fdata.js';
import { furnish, homeBlock } from './fhome.js';
import { ROOF_TOP } from './fray.js';
import { Geo, WHITE, ring } from './fshape.js';
import { PROP } from './fplants.js';
import { zoneOf } from '../../src/sim/zones.js';
import { wellAt } from './fstack.js';
import { alongX, doorFrame, isDoor } from './fdoor.js';
import { asylumBlock, isBoards } from './fasylum.js';
import { AREAS } from '../../src/data/asylum.js';
import { LOOKS, belt, isBelt, machine, rockTop, table } from './fmine.js';
import { MAIN_W, PARAPET, ROOMS, SHOPS, breaker, ceilAt, ceiling, container, curbs, entrance, floorTint, furnish1, grate, inPipe, lanes, manhole, inHut, onRoof, pipes, blindWindow, shellAt, shellBlock, skyline, stairs, topTint, tracks, zoneDark } from './fcity.js';
import { VAN, bagsTurned, crateLook, fenceLinks, rockLook, treeLook, wreckAt } from './fsolid.js';
export const CHUNK = 16;
export const BORDER = 6;
export const PROP_SIZE = 8;
const TREEISH = (b) => b === B.TREE;
const oob = (map, x, y) => x < 0 || y < 0 || x >= map.w || y >= map.h;
const GROUND = { [F.GRASS]: 0, [F.DIRT]: 1, [F.GRAVEL]: 3, [F.WOOD]: 1, [F.CONCRETE]: 3, [F.WATER]: 5, [F.RAIL]: 3, [F.PLANK]: 5, [F.ASPHALT]: 4 };
export function groundMap(map) {
  const { w, h } = map;
  const a = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let trees = 0;
    let water = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (oob(map, x + dx, y + dy)) continue;
      if (TREEISH(map.getBlock(x + dx, y + dy))) trees += Math.abs(dx) + Math.abs(dy) < 3 ? 1.6 : 0.8;
      if (map.getFloor(x + dx, y + dy) === F.WATER) water++;
    }
    const i = (y * w + x) * 4;
    a[i] = GROUND[map.getFloor(x, y)] ?? 1;
    a[i + 1] = Math.min(255, trees * 42);
    a[i + 2] = Math.min(255, water * 30);
    a[i + 3] = 255;
  }
  return a;
}
export function lightField(w) {
  const { map, roof } = w;
  if (w.home) return homeLight(w);
  const L = new Float32Array(map.w * map.h).fill(1);
  let q = [];
  const inside = (i) => roof[i] === 1 && !isStructure(map.block[i]);
  for (let i = 0; i < L.length; i++) if (roof[i]) L[i] = w.zoneGrid?.[i] ? zoneDark(w, i % map.w, Math.floor(i / map.w)) : 0.2;
  const open = { ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((n) => [B.BOARDS_0 + n, 0.7])), [B.WINDOW]: 0.86, [B.DOOR]: 0.34, [B.DOOR_OPEN]: 0.95 };
  for (let i = 0; i < L.length; i++) {
    if (!inside(i)) continue;
    let v = 0;
    for (const j of [i - 1, i + 1, i - map.w, i + map.w]) v = Math.max(v, !roof[j] && !isStructure(map.block[j]) ? 0.95 : open[map.block[j]] ?? 0);
    if (v) {
      L[i] = v;
      q.push(i);
    }
  }
  while (q.length) {
    const next = [];
    for (const i of q) for (const j of [i - 1, i + 1, i - map.w, i + map.w]) {
      const v = L[i] * 0.84;
      if (!inside(j) || L[j] >= v - 0.01 || v < 0.22) continue;
      L[j] = v;
      next.push(j);
    }
    q = next;
  }
  return L;
}
function homeLight(w) {
  const { map, home } = w;
  const L = new Float32Array(map.w * map.h).fill(HOME.dark);
  let q = HOME.lamps.map(([x, y]) => Math.floor(y + home.y) * map.w + Math.floor(x + home.x));
  for (const i of q) L[i] = 1;
  while (q.length) {
    const next = [];
    for (const i of q) for (const j of [i - 1, i + 1, i - map.w, i + map.w]) {
      const v = L[i] - HOME.fade;
      const b = map.block[j];
      if (!w.roof[j] || (isStructure(b) && b !== B.DOOR_OPEN) || L[j] >= v) continue;
      L[j] = v;
      next.push(j);
    }
    q = next;
  }
  return L;
}
function roofHeight(w, x, y) {
  const { map, roof } = w;
  const on = (a, b) => !oob(map, a, b) && roof[b * map.w + a] === 1;
  for (let d = 0; d < 6; d++) {
    for (let i = -d - 1; i <= d; i++) if (!on(x + i, y - d - 1) || !on(x + i, y + d) || !on(x - d - 1, y + i) || !on(x + d, y + i)) return d;
  }
  return 6;
}
const PITCH = 0.42;
export function houseStyles(w) {
  const { map, roof } = w;
  const style = new Uint8Array(map.w * map.h);
  if (w.home) return style.fill(2);
  if (w.horde) {
    for (let i = 0; i < roof.length; i++) if (roof[i]) {
      const [x, y] = [i % map.w, Math.floor(i / map.w)];
      style[i] = y >= AREAS[0].y - 1 ? 17 : x >= AREAS[3].x - 1 ? 19 : 18;
    }
    return style;
  }
  for (let s = 0; s < roof.length; s++) {
    if (!roof[s] || style[s]) continue;
    const q = [s];
    style[s] = 1;
    let wood = 0;
    for (let k = 0; k < q.length; k++) {
      if (map.floor[q[k]] === F.WOOD) wood++;
      for (const j of [q[k] - 1, q[k] + 1, q[k] - map.w, q[k] + map.w]) if (roof[j] && !style[j]) {
        style[j] = 1;
        q.push(j);
      }
    }
    const r = hash2(s % map.w, (s / map.w) | 0, 91);
    const v = wood > q.length * 0.3 ? (r < 0.45 ? 2 : r < 0.75 ? 3 : 4) : r < 0.6 ? 5 : 3;
    for (const j of q) style[j] = v;
  }
  const looks = w.zoneGrid ? SHOPS : LOOKS;
  for (const b of w.buildings) {
    const look = b.inside ? 0 : looks[b.name];
    if (!look) continue;
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) if (roof[y * map.w + x]) style[y * map.w + x] = look;
  }
  for (const z of w.zoneGrid ? w.zones : []) for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) style[y * map.w + x] = ROOMS[z.building];
  return style;
}
export const STYLE = {
  0: ['stone', 'stone', null], 2: ['woodwall', 'woodwall', 'stone'], 3: ['plaster', 'inner', 'stone'], 4: ['stone', 'inner', null], 5: ['concrete', 'inner', null],
  6: ['rock', 'rock', null], 7: ['roof', 'plank', null, [[1.15, 0.62, 0.42], WHITE]], 8: ['roof', 'concrete', 'concrete', [[0.8, 0.95, 0.95], [0.85, 0.85, 0.82]]], 9: ['concrete', 'concrete', null],
  10: ['stone', 'inner', 'concrete', [[1.15, 0.74, 0.6], WHITE]], 11: ['plaster', 'inner', 'concrete', [[1.05, 1.05, 1], WHITE], [0.3, 0.95, 0.5]], 12: ['plaster', 'inner', 'stone', [[1.05, 0.88, 0.66], WHITE], [1.35, 0.4, 0.24]],
  13: ['concrete', 'concrete', null, [[0.7, 0.74, 0.66], [0.85, 0.85, 0.82]], [0.42, 0.46, 0.34]], 14: ['concrete', 'inner', null, [[0.92, 0.95, 1], WHITE], [0.32, 0.5, 0.86]], 15: ['stone', 'inner', 'stone', [[1.05, 1, 0.92], WHITE], [1.2, 0.95, 0.4]],
  16: ['stone', 'inner', 'concrete', [[1.2, 0.76, 0.62], WHITE], [0.95, 0.88, 0.72]],
  17: ['stone', 'plaster', 'concrete', [[0.86, 0.88, 0.84], [1.02, 0.98, 0.86]], null, [0.6, 0.72, 0.56]], 18: ['stone', 'plaster', 'concrete', [[0.86, 0.88, 0.84], [1.04, 1.02, 0.92]], null, [0.5, 0.72, 0.68]],
  19: ['stone', 'plaster', 'concrete', [[0.86, 0.88, 0.84], [0.92, 0.98, 1]], null, [0.52, 0.62, 0.74]],
  20: ['inner', 'inner', null, [WHITE, [1, 1, 0.98]], null, [0.72, 0.78, 0.86]], 21: ['plaster', 'plaster', null, [WHITE, [1.05, 1.06, 1.02]], null, [0.55, 0.88, 0.76]], 22: ['plaster', 'plaster', null, [WHITE, [1.08, 1, 0.88]], null, [1.02, 0.6, 0.48]],
  23: ['inner', 'inner', null, [WHITE, [1.05, 1.02, 0.92]], null, [0.5, 0.74, 0.54]], 24: ['plaster', 'plaster', null, [WHITE, [0.95, 0.97, 1]], null, [0.42, 0.52, 0.78]], 25: ['plaster', 'plaster', null, [WHITE, [0.84, 0.88, 0.74]], null, [0.5, 0.62, 0.5]],
  26: ['concrete', 'concrete', null, [WHITE, [1.1, 1.1, 1.08]], null, [0.5, 0.62, 0.8]], 27: ['stone', 'stone', null, [WHITE, [0.62, 0.68, 0.56]], null, [0.42, 0.48, 0.36]],
};
const flatRoof = (s) => s >= 10 && s < 20;
const [ROCK_STYLE, CAR_STYLE] = [6, 7];
export { alongX };
const FULL = new Set([B.WALL, B.WINDOW, B.CAVE, B.BOARD, B.EXIT, B.ROOF, B.VOID, B.ENTRANCE]);
const covers = (id, z0, z1) => FULL.has(id) && SOLIDS[id].parts.some((p) => p[0] <= z0 && p[1] >= z1);
export function buildChunk(w, cx, cy, layer = 0) {
  const { map, roof } = w;
  w.light ??= lightField(w);
  w.style ??= houseStyles(w);
  const g = new Geo(4096);
  const ground = new Geo(2048);
  const [inner, panes] = w.wells && !layer ? [new Geo(512), new Geo(64)] : [null, null];
  const props = [];
  const put = (name, x, y, { yaw = 0, s = 1, h = s, tint = 1, sky = 1, z = 0 } = {}) => props.push([PROP[name], x, z, y, yaw, s, h, tint, sky]);
  const doors = [];
  const city = Boolean(w.zoneGrid);
  const out = (x, y) => oob(map, x, y) || (city && !layer && x >= MAIN_W);
  const block = (x, y) => (out(x, y) ? B.NONE : map.getBlock(x, y));
  const roofed = (x, y) => !out(x, y) && roof[y * map.w + x] === 1;
  const inside = (x, y) => roofed(x, y) && !isStructure(block(x, y));
  const corner = (x, y, indoor) => {
    let n = 0;
    let t = 0;
    let dark = 0;
    for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
      const X = x + a;
      const Y = y + b;
      if (isStructure(block(X, Y))) dark++;
      else if (inside(X, Y) === indoor) {
        t += out(X, Y) ? 0.8 : w.light[Y * map.w + X];
        n++;
      }
      if (!indoor && block(X, Y) !== B.NONE && block(X, Y) !== B.DEEP) dark += 0.5;
    }
    return (n ? t / n : 0.4) * (1 - Math.min(2, dark) * (indoor ? 0.1 : 0.13));
  };
  const flat = (G, x, y, z, mat, col, indoor, down = false) => {
    G.set(mat, col);
    const s = 1 / 1.8;
    const n = [0, down ? -1 : 1, 0];
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      G.sky = corner(x + a, y + b, indoor);
      G.vert([x + a, z, y + b], n, (x + a) * s, (y + b) * s);
    }
    G.sky = 1;
  };
  for (let y = cy * CHUNK; y < (cy + 1) * CHUNK; y++) {
    for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
      if (w.home && !(roofed(x, y))) continue;
      if (layer && (out(x, y) || x < MAIN_W || block(x, y) === B.VOID)) continue;
      if (out(x, y)) {
        flat(ground, x, y, 0, 0, WHITE, false);
        if (city) continue;
        if (hash2(x, y, 61) < 0.17) tree(put, x, y);
        else if (hash2(x, y, 62) < 0.05) put('bush0', x + 0.5, y + 0.5, { yaw: hash2(x, y, 63) * 6 });
        continue;
      }
      const id = map.getBlock(x, y);
      const f = map.getFloor(x, y);
      const indoor = inside(x, y);
      if (isDoor(id)) doors.push([x, y]);
      if (layer) {
        roomCell(g, ground, w, x, y, id, f, indoor, flat, put, inside);
        continue;
      }
      if (city && shellAt(map, x, y)) {
        roomCell(inner, ground, w, x, y, id, f, indoor, flat, put, inside);
        shellBlock(g, w, x, y, panes);
        continue;
      }
      if (city) lanes(g, map, x, y);
      if (id !== B.WALL && id !== B.CAVE && !(id === B.STAIRS && city)) {
        if (f === F.WOOD && (indoor || roofed(x, y))) flat(g, x, y, 0, 'wood', WHITE, true);
        else if (f === F.CONCRETE) flat(g, x, y, 0.004, 'concrete', WHITE, indoor);
        else if (f === F.WOOD) flat(g, x, y, 0.004, 'wood', [0.8, 0.8, 0.8], false);
        else flat(ground, x, y, 0, 0, WHITE, false);
        if (f === F.PLANK) flat(g, x, y, 0.03, 'plank', WHITE, false);
        if (f === F.RAIL) rail(g, map, x, y);
        if (id === B.NONE && !roofed(x, y)) weeds(put, map, x, y, f);
      }
      if (w.home) {
        if (indoor) flat(g, x, y, WALL_H, 'plank', [0.75, 0.7, 0.66], true, true);
      } else if (roofed(x, y) && w.style[y * map.w + x] === ROCK_STYLE) rockTop(g, w, x, y, ROOF_TOP, indoor ? w.light[y * map.w + x] : 0.8);
      else if (roofed(x, y)) roofTile(g, w, x, y, inside(x, y) ? () => flat(g, x, y, WALL_H, 'plank', [0.75, 0.7, 0.66], true, true) : null);
      if (id !== B.NONE) blockMesh(g, put, w, x, y, id, inside);
    }
  }
  if (city && !layer) skyline(g, cx, cy, CHUNK);
  if (w.home) furnish(g, w, (x, y) => Math.floor(x / CHUNK) === cx && Math.floor(y / CHUNK) === cy);
  return { solid: g, ground, props, doors, inner, panes };
}
function roomCell(g, ground, w, x, y, id, f, indoor, flat, put, inside) {
  const { map } = w;
  if (wellAt(w, x, y)) return id === B.WALL ? blockMesh(g, put, w, x, y, id, inside) : null;
  const style = w.style[y * map.w + x];
  const lit = indoor ? w.light[y * map.w + x] : 1;
  const open = onRoof(map, x, y);
  if (id !== B.WALL && !(id === B.STAIRS && w.portalAt?.get(y * map.w + x)?.dir === 'down')) {
    if (f === F.WATER) flat(ground, x, y, 0, 0, WHITE, indoor);
    else flat(g, x, y, 0, f === F.WOOD ? 'wood' : f === F.GRAVEL ? 'gravel' : 'concrete', (f !== F.WOOD && f !== F.GRAVEL && !open && floorTint(style, x, y)) || (open ? [0.7, 0.7, 0.7] : WHITE), !open);
    if (f === F.GRAVEL) tracks(g, map, x, y, lit);
    else if (style === ROOMS.sewer && f !== F.WATER) curbs(g, map, x, y, lit);
  }
  if (!open && id !== B.WALL) {
    flat(g, x, y, ceilAt(map, x, y), ...topTint(style), true, true);
    ceiling(g, w, x, y, style, lit);
  }
  if (id !== B.NONE) blockMesh(g, put, w, x, y, id, inside);
}
function tree(put, x, y, edge = 0) {
  const { kind, ...k } = treeLook(x, y);
  put(kind, x + 0.5, y + 0.5, { ...k, tint: 0.82 + hash2(x, y, 36) * 0.36, sky: 1 - edge });
}
function weeds(put, map, x, y, f) {
  const h = (n) => hash2(x, y, n);
  if (f !== F.GRASS && !(f === F.DIRT && h(70) < 0.22)) return;
  let trees = 0;
  let wall = false;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (oob(map, x + dx, y + dy)) continue;
    const b = map.getBlock(x + dx, y + dy);
    if (b === B.TREE) trees++;
    if (isStructure(b) || b === B.FENCE || b === B.ROCK || b === B.WRECK) wall = true;
  }
  const n = f === F.GRASS ? 3 + Math.floor(h(71) * 3.6) : 1;
  const patch = hash2(x >> 2, y >> 2, 72);
  for (let i = 0; i < n; i++) {
    const X = x + hash2(x, y, 73 + i * 4);
    const Y = y + hash2(x, y, 74 + i * 4);
    const r = hash2(x, y, 75 + i * 4);
    const tall = wall && r < 0.6;
    const kind = tall ? 'grass2' : trees && r < 0.16 ? 'fern' : r < 0.25 + patch * 0.5 ? 'grass0' : 'grass1';
    const s = 0.8 + hash2(x, y, 76 + i * 4) * 0.5;
    put(kind, X, Y, { yaw: r * 40, s: s * 1.1, h: s * 0.95, tint: 0.62 + patch * 0.3 + (r - 0.5) * 0.2 });
  }
}
function rail(g, map, x, y) {
  const run = (dx, dy) => {
    let n = 0;
    for (const s of [1, -1]) for (let i = 1; i < 6; i++) {
      if (oob(map, x + dx * i * s, y + dy * i * s) || map.getFloor(x + dx * i * s, y + dy * i * s) !== F.RAIL) break;
      n++;
    }
    return n;
  };
  const ew = run(1, 0) >= run(0, 1);
  const side = (d) => !oob(map, x + (ew ? 0 : d), y + (ew ? d : 0)) && map.getFloor(x + (ew ? 0 : d), y + (ew ? d : 0)) === F.RAIL;
  const bar = (a0, a1, b0, b1, z0, z1, e) => (ew ? g.box(x + a0, z0, y + b0, x + a1, z1, y + b1, e) : g.box(x + b0, z0, y + a0, x + b1, z1, y + a1, e));
  g.set('plank', [0.62, 0.55, 0.5]);
  for (const o of [0.12, 0.62]) bar(o, o + 0.24, side(-1) ? 0 : 0.1, side(1) ? 1 : 0.9, 0, 0.09, 0.012);
  g.set('rust', [0.95, 0.9, 0.85]);
  for (const b of side(-1) === side(1) ? [0.2, 0.8] : side(1) ? [0.3] : [0.7]) {
    bar(0, 1, b - 0.06, b + 0.06, 0.09, 0.105, 0);
    bar(0, 1, b - 0.012, b + 0.012, 0.1, 0.2, 0);
    g.set('gunmetal', [1.3, 1.25, 1.2]);
    bar(0, 1, b - 0.032, b + 0.032, 0.195, 0.235, 0.008);
    g.set('rust', [0.95, 0.9, 0.85]);
  }
}
function flatTop(g, w, x, y, on, ceiling) {
  const st = STYLE[w.style[y * w.map.w + x]];
  g.set('concrete', [0.6, 0.6, 0.58], 0.95);
  g.box(x, ROOF_TOP, y, x + 1, ROOF_TOP + 0.02, y + 1, 0, 'x-x+z-z+y-');
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    if (on(x + dx, y + dy)) continue;
    const side = (d0, z0, d1, z1) => (dx ? g.box(x + (dx > 0 ? 1 + d0 : -d1), z0, y - (on(x, y - 1) ? 0 : d1), x + (dx > 0 ? 1 + d1 : -d0), z1, y + 1 + (on(x, y + 1) ? 0 : d1), 0) : g.box(x, z0, y + (dy > 0 ? 1 + d0 : -d1), x + 1, z1, y + (dy > 0 ? 1 + d1 : -d0), 0));
    g.set(st[0], st[3][0], 0.95);
    side(-0.18, WALL_H - 0.02, 0.03, ROOF_TOP + 0.5);
    g.set('concrete', [0.85, 0.85, 0.82], 0.95);
    side(-0.22, ROOF_TOP + 0.5, 0.08, ROOF_TOP + 0.58);
    if (!st[4]) continue;
    g.set('plaster', st[4], 0.95);
    side(0.03, WALL_H - 0.32, 0.1, ROOF_TOP + 0.24);
  }
  if (hash2(x, y, 99) < 0.02 && on(x + 1, y) && on(x, y + 1) && on(x + 1, y + 1)) {
    g.set('gunmetal', [0.8, 0.82, 0.8], 0.95);
    g.box(x + 0.2, ROOF_TOP + 0.02, y + 0.2, x + 1.2, ROOF_TOP + 0.95, y + 0.95, 0.02);
  }
  ceiling?.();
}
function roofTile(g, w, x, y, ceiling) {
  const { map, roof } = w;
  const on = (a, b) => !oob(map, a, b) && roof[b * map.w + a] === 1;
  if (flatRoof(w.style[y * map.w + x])) return flatTop(g, w, x, y, on, ceiling);
  const pitch = w.style[y * map.w + x] === CAR_STYLE ? 0.12 : PITCH;
  const H = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => ROOF_TOP + 0.02 + roofHeight(w, x + a, y + b) * pitch);
  const P = [[x, H[0], y], [x + 1, H[1], y], [x + 1, H[2], y + 1], [x, H[3], y + 1]];
  g.set('roof', [0.95, 0.9, 0.86]);
  const s = 1 / 1.7;
  const face = (T) => {
    const [a, b, c] = T.map((i) => P[i]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) * (n[1] < 0 ? -1 : 1);
    n = n.map((q) => q / l);
    const ew = Math.abs(n[0]) > Math.abs(n[2]);
    g.tri(a, b, c, [a, b, c].map((p) => (ew ? [p[2] * s, p[0] * s] : [p[0] * s, p[2] * s])), n);
  };
  if (Math.abs(H[0] - H[2]) >= Math.abs(H[1] - H[3])) {
    face([0, 1, 2]);
    face([0, 2, 3]);
  } else {
    face([0, 1, 3]);
    face([1, 2, 3]);
  }
  const O = pitch === PITCH ? 0.38 : 0.08;
  const drop = O * pitch;
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    if (on(x + dx, y + dy)) continue;
    const z = ROOF_TOP + 0.02;
    const e0 = dx ? !on(x, y - 1) : !on(x - 1, y);
    const e1 = dx ? !on(x, y + 1) : !on(x + 1, y);
    const a = dx ? [x + (dx > 0 ? 1 : 0), y] : [x, y + (dy > 0 ? 1 : 0)];
    const b = dx ? [a[0], y + 1] : [x + 1, a[1]];
    const o0 = [a[0] + dx * O - (dy && e0 ? O : 0), a[1] + dy * O - (dx && e0 ? O : 0)];
    const o1 = [b[0] + dx * O + (dy && e1 ? O : 0), b[1] + dy * O + (dx && e1 ? O : 0)];
    g.set('roof', [0.9, 0.86, 0.82]);
    const n = [dx * 0.39, 0.92, dy * 0.39];
    const uv = [a, b, o1, o0].map((p) => (dx ? [p[1] * s, p[0] * s] : [p[0] * s, p[1] * s]));
    const Q = [[a[0], z, a[1]], [b[0], z, b[1]], [o1[0], z - drop, o1[1]], [o0[0], z - drop, o0[1]]];
    g.quad(...Q, uv, [n, n, n, n]);
    g.set('plank', [0.8, 0.75, 0.7], 0.45);
    const dn = [0, -1, 0];
    g.quad(...Q.map((p) => [p[0], p[1] - 0.05, p[2]]), uv, [dn, dn, dn, dn]);
    g.set('plank', [0.85, 0.8, 0.75], 0.9);
    const sd = [dx, 0, dy];
    g.quad(Q[3], Q[2], [Q[2][0], Q[2][1] - 0.15, Q[2][2]], [Q[3][0], Q[3][1] - 0.15, Q[3][2]], undefined, [sd, sd, sd, sd]);
    g.sky = 1;
  }
  ceiling?.();
}
const inBox = (b, x, y) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h;
function blockMesh(g, put, w, x, y, id, inside) {
  const { map } = w;
  const at = (dx, dy) => (oob(map, x + dx, y + dy) ? B.NONE : map.getBlock(x + dx, y + dy));
  const h = (n) => hash2(x, y, n);
  const st = STYLE[w.roof[y * map.w + x] ? w.style[y * map.w + x] : map.sites?.mine ? 9 : w.horde ? 17 : 0] ?? STYLE[0];
  const room = inside(x, y);
  const lit = room ? w.light[y * map.w + x] : 1;
  const SIDES = [[0, -1, 'z-'], [0, 1, 'z+'], [-1, 0, 'x-'], [1, 0, 'x+']];
  const layer = x >= MAIN_W && w.zoneGrid;
  const tower = Boolean(w.wells);
  const shell = tower && !layer ? shellAt(map, x, y) : null;
  const top = ceilAt(map, x, y);
  const wall = (z0, z1, mats = st) => {
    for (const [dx, dy, c] of SIDES) {
      const n = at(dx, dy);
      if (covers(n, z0, Math.min(z1, WALL_H))) continue;
      const X = x + dx;
      const Y = y + dy;
      if (tower && (wellAt(w, X, Y) || (shell && !inBox(shell, X, Y)))) continue;
      const inn = inside(X, Y) || isStructure(n);
      const L = inn ? (inside(X, Y) ? w.light[Y * map.w + X] : 0.6) : 0.92;
      const all = 'x-x+y-y+z-z+';
      g.set(mats[inn ? 1 : 0], st[3] && mats[inn ? 1 : 0] === st[inn ? 1 : 0] ? st[3][inn ? 1 : 0] : WHITE);
      if (inn && st[5] && z0 < 1.1 && z1 > 1.1 && mats === st) {
        sideFace(g, x, y, dx, dy, 1.1, z1, L);
        g.set(mats[1], st[5]);
        sideFace(g, x, y, dx, dy, z0, 1.1, L);
        if (st === STYLE[ROOMS.sewer] && z1 === top) pipes(g, x, y, [dx, dy], L);
      } else {
        if (inn && st[5] && z0 === 0 && z1 <= 1.1 && mats === st) g.set(mats[1], st[5]);
        sideFace(g, x, y, dx, dy, z0, z1, L);
      }
      if (!inn && mats[2] && z0 === 0) {
        g.set(mats[2], [0.95, 0.95, 0.95], 0.85);
        const t = 0.05;
        g.box(x + (dx < 0 ? -t : dx > 0 ? 1 : at(-1, 0) === B.NONE || !isStructure(at(-1, 0)) ? -t : 0), 0, y + (dy < 0 ? -t : dy > 0 ? 1 : isStructure(at(0, -1)) ? 0 : -t), x + (dx > 0 ? 1 + t : dx < 0 ? 0 : isStructure(at(1, 0)) ? 1 : 1 + t), 0.42, y + (dy > 0 ? 1 + t : dy < 0 ? 0 : isStructure(at(0, 1)) ? 1 : 1 + t), 0.015, all.includes(c) ? 'y-' : '');
      }
      if (!inn && (st === STYLE[7] || st === STYLE[8])) ribs(g, x, y, dx, dy, z0, z1, st === STYLE[CAR_STYLE]);
      if (!inn && mats[0] === 'woodwall' && z0 === 0) for (const e of [-1, 1]) {
        const nx = dx ? 0 : e;
        const ny = dx ? e : 0;
        if (isStructure(at(nx, ny))) continue;
        g.set('plank', [0.9, 0.85, 0.8], 0.9);
        const px = x + 0.5 + (dx || nx) * 0.5;
        const py = y + 0.5 + (dy || ny) * 0.5;
        if (dy) g.box(px - 0.08, 0.4, py - 0.08, px + 0.08, WALL_H, py + 0.08, 0.012, 'y-y+');
      }
    }
    g.sky = 0.8;
    g.set(mats[0], st[3]?.[0] ?? WHITE);
    if (z0 > 0) g.box(x, z0, y, x + 1, z0 + 0.001, y + 1, 0, 'x-x+z-z+y+');
    if (z1 < top || !w.roof[y * map.w + x]) g.box(x, z1 - 0.001, y, x + 1, z1, y + 1, 0, 'x-x+z-z+y-');
    g.sky = 1;
  };
  const ew = alongX(map, x, y);
  const bar = (a0, z0, b0, a1, z1, b1, e = 0.01) => (ew ? g.box(x + a0, z0, y + b0, x + a1, z1, y + b1, e) : g.box(x + b0, z0, y + a0, x + b1, z1, y + a1, e));
  const box = (x0, z0, y0, x1, z1, y1, e = 0.012) => g.box(x + x0, z0, y + y0, x + x1, z1, y + y1, e);
  if (w.horde && asylumBlock(g, w, x, y, id, { wall, lit, mats: st })) return;
  switch (id) {
    case B.WALL:
      if (layer && onRoof(map, x, y)) {
        g.set('concrete', [0.72, 0.78, 0.86], 0.95);
        g.box(x - 0.01, 0, y - 0.01, x + 1.01, PARAPET - 0.1, y + 1.01, 0, 'y-');
        g.set('plaster', [0.5, 0.56, 0.64], 0.95);
        g.box(x - 0.05, PARAPET - 0.1, y - 0.05, x + 1.05, PARAPET, y + 1.05, 0);
        return;
      }
      wall(0, top, inHut(map, x, y) ? ['concrete', 'inner', null] : st);
      if (layer && tower) for (const [dx, dy] of SIDES) if (inside(x + dx, y + dy) && !wellAt(w, x + dx, y + dy)) blindWindow(g, w.zones[zoneOf(w, x, y) - 1], x, y, dx, dy);
      return;
    case B.ENTRANCE:
      if (layer) wall(0, top);
      return entrance(g, map, x, y, Boolean(layer), layer ? lit : 0.9);
    case B.STAIRS: return stairs(g, w, x, y, lit);
    case B.MANHOLE:
    case B.MANHOLE_LOCKED: return manhole(g, w, x, y, id, lit);
    case B.BREAKER:
    case B.BREAKER_ON: return breaker(g, map, x, y, id, lit);
    case B.CAVE: return wall(0, WALL_H, ['rock', 'rock', null]);
    case B.WINDOW: {
      wall(0, 1);
      wall(2, top, [st[0], st[1], null]);
      g.set('fence', [1.15, 1.12, 1.05], 0.8);
      for (const b of [0.1, 0.84]) {
        bar(-0.02, 1, b, 0.06, 2, b + 0.06);
        bar(0.94, 1, b, 1.02, 2, b + 0.06);
        bar(0, 1.94, b, 1, 2.02, b + 0.06);
        bar(0, 0.98, b, 1, 1.05, b + 0.06);
      }
      bar(0.475, 1.02, 0.86, 0.525, 1.98, 0.89, 0.006);
      bar(0.03, 1.475, 0.86, 0.97, 1.515, 0.89, 0.006);
      bar(-0.06, 0.95, -0.09, 1.06, 1.0, 0.1);
      bar(-0.06, 0.95, 0.9, 1.06, 1.0, 1.09);
      return;
    }
    case B.DOOR:
    case B.DOOR_OPEN:
    case B.LOCKED:
      wall(DOOR_H, top, [st[0], st[1], null]);
      return doorFrame(g, w, x, y, bar, Math.max(0.5, lit));
    case B.TREE: return tree(put, x, y);
    case B.BUSH:
      return put(h(37) < 0.55 ? 'bush0' : 'bush1', x + 0.5, y + 0.5, { yaw: h(36) * 6.28, s: 0.95 + h(38) * 0.2, h: 1.32 + h(39) * 0.14, tint: 0.8 + h(36) * 0.35 });
    case B.ROCK: {
      const { kind, ...k } = rockLook(x, y);
      return put(kind, x + 0.5, y + 0.5, { ...k, tint: 0.85 + h(38) * 0.3 });
    }
    case B.BARRIER:
    case B.BARRIER_DMG:
      return put('bags', x + 0.5, y + 0.5, { yaw: (bagsTurned(map, x, y) ? Math.PI / 2 : 0) + (h(37) < 0.5 ? Math.PI : 0), sky: lit });
    case B.CRATE: {
      const k = crateLook(x, y);
      if (!k.barrels) return put('crates', x + 0.5, y + 0.5, { yaw: k.yaw, tint: 0.85 + h(45) * 0.25, sky: lit });
      for (const [dx, dy, name] of k.barrels) put(name, x + dx, y + dy, { yaw: h(42) * 6 + dx * 9, s: k.s, h: k.h, tint: 0.85 + dx * 0.3, sky: lit });
      return;
    }
    case B.FENCE: return isBelt(map, x, y) ? belt(g, map, x, y, lit) : w.zoneGrid && inPipe(map, x, y) ? grate(g, x, y, fenceLinks(map, x, y), lit) : fence(g, map, x, y, h);
    case B.COUNTER:
      if (w.home) break;
      if (w.zoneGrid && !furnish1(g, map, x, y, lit)) return;
      return table(g, map, x, y, lit);
    case B.WRECK: return wreck(g, map, x, y, lit);
    case B.DEEP: return;
    case B.CABINET:
      g.set('plank', [1, 0.86, 0.72], lit);
      box(0.06, 0.06, 0.12, 0.94, 1.36, 0.88);
      box(0.03, 1.36, 0.08, 0.97, 1.42, 0.92);
      box(0.1, 0, 0.16, 0.9, 0.07, 0.84);
      g.set('plank', [1.15, 0.98, 0.82], lit);
      for (const [y0, y1] of [[0.09, 0.12], [0.88, 0.91]]) for (const a of [0.09, 0.51]) box(a, 0.1, y0, a + 0.4, 1.32, y1, 0.008);
      g.set('gunmetal', [1, 0.85, 0.5], lit);
      for (const b of [0.06, 0.91]) for (const a of [0.46, 0.52]) box(a, 0.72, b, a + 0.02, 0.82, b + 0.03, 0.004);
      return;
    case B.MEDBOX:
      g.set('green', [2.4, 2.1, 2.2], lit);
      box(0.08, 0, 0.14, 0.92, 1.4, 0.86, 0.02);
      for (const [y0, y1] of [[0.115, 0.14], [0.86, 0.885]]) for (const a of [0.1, 0.51]) box(a, 0.05, y0, a + 0.39, 1.35, y1, 0.01);
      g.set('cloth', [1.5, 0.12, 0.1], lit);
      for (const [y0, y1] of [[0.105, 0.12], [0.88, 0.895]]) {
        box(0.42, 0.85, y0, 0.58, 1.15, y1, 0);
        box(0.35, 0.92, y0, 0.65, 1.08, y1, 0);
      }
      return;
    case B.GUNBOX:
      g.set('green', [0.95, 1, 0.8], lit);
      box(0.03, 0.04, 0.16, 0.97, 0.52, 0.84, 0.015);
      box(0.02, 0.53, 0.15, 0.98, 0.68, 0.85, 0.02);
      g.set('gunmetal', [0.7, 0.7, 0.65], lit);
      for (const a of [0.2, 0.74]) {
        box(a, 0.0, 0.14, a + 0.06, 0.7, 0.86, 0.006);
        box(a - 0.01, 0.44, 0.12, a + 0.07, 0.56, 0.15, 0.006);
      }
      return;
    case B.SAFE:
      g.set('gunmetal', [0.62, 0.68, 0.66], lit);
      box(0.1, 0.05, 0.12, 0.9, 0.95, 0.88, 0.03);
      box(0.15, 0.1, 0.08, 0.85, 0.9, 0.13, 0.015);
      g.set('gunmetal', [1.4, 1.3, 1.1], lit);
      box(0.24, 0.45, 0.03, 0.4, 0.61, 0.09, 0.03);
      box(0.62, 0.4, 0.05, 0.66, 0.62, 0.09, 0.01);
      return;
    case B.GENERATOR:
      g.set('green', [1.3, 1.1, 0.5], lit);
      box(0.05, 0.12, 0.12, 0.95, 1.1, 0.88, 0.03);
      g.set('gunmetal', [0.5, 0.5, 0.5], lit);
      box(0, 0, 0.08, 1, 0.12, 0.92, 0.02);
      for (let i = 0; i < 7; i++) box(0.12, 0.3 + i * 0.09, 0.1, 0.6, 0.34 + i * 0.09, 0.13, 0.004);
      box(0.72, 1.1, 0.4, 0.8, 1.32, 0.48, 0.01);
      return;
    case B.STASH: {
      g.set('camo', [0.9, 0.9, 0.85], lit);
      g.loft([[-0.3, 0.4], [-0.27, 0.8], [-0.1, 1], [0.15, 0.98], [0.27, 0.8], [0.3, 0.45]].map(([z, k]) => ring(0, 0, 0, 0.2 * k, 0.14 * k, 3, 12).map(([a, b]) => [x + 0.5 + a, 0.14 + b, y + 0.5 + z])));
      return;
    }
  }
  if (homeBlock(g, id, x, y, lit, box, wall)) return;
  const s = SOLIDS[id];
  if (!s) return;
  g.set('plank', WHITE, lit);
  box(0.04, 0, 0.04, 0.96, s.parts[0][1], 0.96, 0.02);
}
function ribs(g, x, y, dx, dy, z0, z1, car) {
  const t = 0.035;
  const bar = (a0, h0, a1, h1, d) => {
    const at = (a) => (dx ? y : x) + a;
    const lo = dx > 0 ? x + 1 : dx < 0 ? x - d : dy > 0 ? y + 1 : y - d;
    if (dx) g.box(lo, h0, at(a0), lo + d, h1, at(a1), 0);
    else g.box(at(a0), h0, lo, at(a1), h1, lo + d, 0);
  };
  for (let a = car ? 0.21 : 0.085; a < 1; a += car ? 0.5 : 0.25) bar(a, z0, a + 0.08, z1, t);
  if (!car) return;
  g.set('rust', [0.75, 0.7, 0.66]);
  if (z0 === 0) bar(0, 0.42, 1, 0.56, 0.06);
  if (z1 === WALL_H) bar(0, WALL_H - 0.16, 1, WALL_H, 0.05);
  if (z0 > 0 || !dy || x % 3 === 1) return;
  g.set('gunmetal', [0.42, 0.42, 0.42]);
  const c = dy > 0 ? y + 1 : y;
  g.loft([[0, 0.3], [0.07, 0.3], [0.09, 0.24]].map(([d, r]) => ring(x + 0.5, 0.3, 0, r, r, 2, 16).map(([a, b]) => [a, b, c + dy * d])));
}
function sideFace(g, x, y, dx, dy, z0, z1, L) {
  const s = 1 / ({ stone: 2.2, woodwall: 2, plaster: 2.6, inner: 2.6, concrete: 2.5, rock: 1.5, green: 1.2 }[MATNAME(g.mat)] ?? 2);
  const a = dx ? [x + (dx > 0 ? 1 : 0), y] : [x, y + (dy > 0 ? 1 : 0)];
  const b = dx ? [a[0], y + 1] : [x + 1, a[1]];
  const n = [dx, 0, dy];
  const cuts = z0 < 0.6 && z1 > 0.6 ? [z0, 0.6, z1] : [z0, z1];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [lo, hi] = [cuts[i], cuts[i + 1]];
    const k = (z) => L * (z < 0.01 ? 0.72 : z > WALL_H - 0.01 ? 0.85 : 1);
    for (const [p, z] of [[a, lo], [b, lo], [b, hi], [a, lo], [b, hi], [a, hi]]) {
      g.sky = k(z);
      g.vert([p[0], z, p[1]], n, (dx ? p[1] : p[0]) * s, -z * s);
    }
  }
  g.sky = 1;
}
const NAMES = ['grass', 'dirt', 'forest', 'gravel', 'wood', 'concrete', 'plank', 'asphalt', 'stone', 'plaster', 'inner', 'woodwall', 'roof', 'bark', 'bark2', 'rock', 'green'];
const MATNAME = (i) => NAMES[i];
function railing(g, x, y, { L, R, U, D }, h) {
  const X = x + 0.5;
  const Y = y + 0.5;
  g.set('rust', [0.9, 0.82, 0.76]);
  g.box(X - 0.045, 0, Y - 0.045, X + 0.045, 1.2, Y + 0.045, 0.01);
  for (const [z, t] of [[0.18, 0.025], [0.64, 0.02], [1.1, 0.03], [0.41, 0.006], [0.87, 0.006]]) {
    if (L || R) g.box(L ? x : X, z - t, Y - t, R ? x + 1 : X, z + t, Y + t, 0);
    if (U || D) g.box(X - t, z - t, U ? y : Y, X + t, z + t, D ? y + 1 : Y, 0);
  }
  if (h(44) > 0.05) return;
  g.set('plaster', [1.5, 1.2, 0.4]);
  if (L && R) g.box(X - 0.24, 0.62, Y + 0.03, X + 0.24, 0.98, Y + 0.05, 0.004);
  g.set('cloth', [0.12, 0.1, 0.08]);
  if (L && R) for (const z of [0.72, 0.84]) g.box(X - 0.17, z, Y + 0.05, X + 0.17, z + 0.035, Y + 0.054, 0);
}
function fence(g, map, x, y, h) {
  if (map.sites?.mine || map.sites?.city) return railing(g, x, y, fenceLinks(map, x, y), h);
  const X = x + 0.5;
  const Y = y + 0.5;
  const { L, R, U, D } = fenceLinks(map, x, y);
  const q = 0.85 + h(40) * 0.25;
  g.set('fence', [q * 0.9, q * 0.86, q * 0.8]);
  const top = 1.16 + h(41) * 0.1;
  g.box(X - 0.06, 0, Y - 0.06, X + 0.06, top, Y + 0.06, 0.012);
  g.set('fence', [q, q * 0.97, q * 0.92]);
  for (const [i, z] of [0.24, 0.6, 0.96].entries()) {
    const d = (h(42 + i) - 0.5) * 0.05;
    if (L || R) g.box(L ? x : X, z + d, Y + 0.05, R ? x + 1 : X, z + d + 0.12, Y + 0.075, 0.006);
    if (U || D) g.box(X + 0.05, z + d, U ? y : Y, X + 0.075, z + d + 0.12, D ? y + 1 : Y, 0.006);
  }
}
function wreck(g, map, x, y, lit) {
  const c = wreckAt(map, x, y);
  if (c.x !== x || c.y !== y) return;
  if (c.kind === 'container') container(g, c);
  else if (c.kind !== 'van') machine(g, c, lit);
  else car(g, x, y, c.W, c.H, hash2(x, y, 46), c.flip, Boolean(map.sites?.city));
}
const CITY_PAINT = [['gunmetal', [1.5, 1.5, 1.45]], ['green', [2.2, 1.5, 0.3]], ['gunmetal', [0.42, 0.44, 0.48]], ['green', [0.6, 0.85, 1.5]], ['rust', [1.2, 0.6, 0.45]], ['green', [1.5, 1.45, 1.2]]];
function car(g, x, y, W, H, r, flip, city) {
  const ew = W >= H;
  const len = ew ? W : H;
  const wid = ew ? H : W;
  g.M = ew ? { o: [x + W / 2, 0, y + H / 2], r: [0, 0, 1], u: [0, 1, 0], f: [flip ? -1 : 1, 0, 0] } : { o: [x + W / 2, 0, y + H / 2], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, flip ? -1 : 1] };
  const z = (t) => (t - 0.5) * (len - 0.06);
  const w = wid / 2 - 0.06;
  const paint = city ? CITY_PAINT[Math.floor(hash2(x, y, 48) * 5.99)] : r < 0.35 ? ['green', [1.1, 1.05, 0.85]] : r < 0.7 ? ['rust', [1.15, 1, 0.9]] : ['green', [1.5, 1.5, 1.7]];
  g.set(...paint);
  if (len < 2.5) {
    g.box(-w, 0, z(0), w, 0.9, z(1), 0.03);
    g.set('rust');
    g.box(-w * 0.85, 0.9, z(0.12), w * 0.85, 1.46, z(0.85), 0.03);
    g.M = null;
    return;
  }
  const wheel = Math.min(0.36, len * 0.09 + 0.1);
  const V = VAN;
  g.extrude([[z(0.01), V.gap], [z(0.99), V.gap], [z(1), 0.5], [z(1), 0.98], [z(0.975), V.belt], [z(0.885), 1.8], [z(0.86), V.top], [z(0.02), V.top], [z(0), 1.8], [z(0), 0.5]], -w, w, 0.05);
  g.set('gunmetal', [0.13, 0.15, 0.17]);
  for (const s of [-1, 1]) {
    const side = (P) => g.extrude(P, s > 0 ? w - 0.02 : -w - 0.008, s > 0 ? w + 0.008 : -w + 0.02, 0);
    side([[z(0.7), 1.16], [z(0.935), 1.16], [z(0.868), 1.66], [z(0.7), 1.66]]);
    side([[z(0.42), 1.2], [z(0.64), 1.2], [z(0.64), 1.62], [z(0.42), 1.62]]);
  }
  g.quad([-w * 0.86, 1.2, z(0.969)], [w * 0.86, 1.2, z(0.969)], [w * 0.8, 1.72, z(0.9)], [-w * 0.8, 1.72, z(0.9)]);
  g.quad([-w * 0.78, 1.2, z(-0.002)], [w * 0.78, 1.2, z(-0.002)], [w * 0.78, 1.64, z(-0.002)], [-w * 0.78, 1.64, z(-0.002)]);
  g.set('gunmetal', [0.3, 0.3, 0.3]);
  for (const s of [-1, 1]) {
    for (const t of [0.4, 0.665, 0.9]) g.box(s * w - 0.006, 0.45, z(t) - 0.012, s * w + 0.006, t > 0.8 ? 1.1 : 1.7, z(t) + 0.012, 0);
    g.box(s * w - 0.006, 0.84, z(0.05), s * w + 0.006, 0.87, z(0.96), 0);
  }
  g.box(-0.012, 0.5, z(0) - 0.006, 0.012, 1.7, z(0) + 0.006, 0);
  g.set('gunmetal', [0.5, 0.5, 0.5]);
  g.box(-w * 1.01, 0.36, z(0.985), w * 1.01, 0.52, z(1.005), 0.02);
  g.box(-w * 1.01, 0.38, z(-0.005), w * 1.01, 0.54, z(0.015), 0.02);
  g.box(-w * 0.45, 0.62, z(0.99), w * 0.45, 0.78, z(1.003), 0.01);
  g.set('polymer', [1.7, 1.7, 1.6]);
  for (const s of [-1, 1]) g.box(s * w * 0.72 - 0.12, 0.6, z(0.985), s * w * 0.72 + 0.12, 0.78, z(1.004), 0.02);
  g.set('leather', [0.22, 0.22, 0.23]);
  for (const t of [0.2, 0.82]) for (const s of [-1, 1]) {
    const c = z(t);
    g.loft([[-0.12, 0.7], [-0.1, 0.95], [-0.06, 1], [0.06, 1], [0.1, 0.95], [0.12, 0.7]].map(([d, k]) => ring(c, wheel * 0.94, 0, wheel * k, wheel * k, 2, 18).map(([a, b]) => [s * (w - 0.08) + d, Math.max(0, b), a])));
  }
  g.set('rust', [0.8, 0.75, 0.7]);
  for (const t of [0.2, 0.82]) for (const s of [-1, 1]) g.loft([[0.115, 1], [0.13, 0.9]].map(([d, k]) => ring(z(t), wheel * 0.94, 0, wheel * 0.58 * k, wheel * 0.58 * k, 2, 14).map(([a, b]) => [s * (w - 0.08 + d), b, a])));
  g.M = null;
}
