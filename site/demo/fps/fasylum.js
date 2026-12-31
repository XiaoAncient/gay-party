
import { ASYLUM_BOX, AREAS, BOX_SPOTS, PERKS, PERK_SPOTS, TRAPS, WALL_BUYS } from '../../src/data/asylum.js';
import { WEAPONS } from '../../src/data/items.js';
import { rollTime } from '../../src/sim/zombies.js';
import { B, boardsAt, isStructure } from '../../src/sim/tiles.js';
import { hash2 } from '../../src/sim/rng.js';
import { WALL_H, ZOMB } from './fdata.js';
import { Geo, ring } from './fshape.js';
import { drawGun, facing, gunModel, joint } from './fmodel.js';
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const inArea = (x, y) => AREAS.some((a) => x >= a.x && y >= a.y && x < a.x + a.w && y < a.y + a.h);
export function outward(map, x, y) {
  const open = (d) => inArea(x + d[0], y + d[1]) && map.getBlock(x + d[0], y + d[1]) === B.NONE;
  const back = DIRS.find((d) => open(d) && !open([-d[0], -d[1]]));
  if (back) return back;
  const run = ([dx, dy]) => {
    let n = 0;
    while (n < 4 && inArea(x + dx * (n + 1), y + dy * (n + 1)) && map.getBlock(x + dx * (n + 1), y + dy * (n + 1)) !== B.WALL) n++;
    return n;
  };
  return DIRS.filter(open).sort((a, b) => run([-a[0], -a[1]]) - run([-b[0], -b[1]]) || run(b) - run(a))[0] ?? DIRS[1];
}
const frame = (x, y, [dx, dy]) => ({ o: [x + 0.5, 0, y + 0.5], r: [-dy, 0, dx], u: [0, 1, 0], f: [dx, 0, dy] });
export const isBoards = (b) => b >= B.BOARDS_0 && b <= B.BOARDS_6;
export function windowIn(x, y) {
  const { x: X, y: Y, w, h } = ASYLUM_BOX;
  return x === X ? [1, 0] : x === X + w - 1 ? [-1, 0] : y === Y ? [0, 1] : y === Y + h - 1 ? [0, -1] : [0, 1];
}
export function asylumBlock(g, w, x, y, id, { wall, lit, mats }) {
  const { map } = w;
  if (isBoards(id)) {
    windowFrame(g, map, x, y, wall, Math.max(0.5, lit), mats);
    return true;
  }
  const d = outward(map, x, y);
  const local = (fn) => {
    const was = g.M;
    g.M = frame(x, y, d);
    fn();
    g.M = was;
  };
  switch (id) {
    case B.WALLBUY:
      wall(0, WALL_H);
      local(() => {
        g.set('plaster', [0.2, 0.22, 0.2], 0.9).box(-0.63, 1.08, 0.5, 0.63, 1.7, 0.512);
        g.set('plaster', [1.7, 1.65, 1.5], 1);
        for (const q of [[-0.61, 1.1, 0.61, 1.12], [-0.61, 1.66, 0.61, 1.68], [-0.61, 1.12, -0.59, 1.66], [0.59, 1.12, 0.61, 1.66]]) g.box(q[0], q[1], 0.512, q[2], q[3], 0.517);
        g.set('gunmetal', [0.5, 0.5, 0.5]);
        for (const a of [-0.16, 0.16]) g.box(a - 0.012, 1.32, 0.51, a + 0.012, 1.345, 0.58, 0.004);
      });
      return true;
    case B.TRAP: {
      wall(0, WALL_H);
      const fire = TRAPS.find((t) => t.x === x && t.y === y)?.kind === 'fire';
      local(() => {
        g.set('gunmetal', [0.55, 0.57, 0.6], lit).box(-0.2, 1.05, 0.5, 0.2, 1.62, 0.6, 0.012);
        g.set('gunmetal', [0.75, 0.77, 0.8], lit).box(-0.17, 1.08, 0.6, 0.17, 1.59, 0.612, 0.004);
        g.set('plaster', fire ? [1.6, 0.6, 0.18] : [0.5, 1.05, 1.5], 1);
        if (fire) {
          g.box(-0.05, 1.36, 0.612, 0.05, 1.46, 0.618);
          g.box(-0.025, 1.46, 0.612, 0.035, 1.53, 0.618);
        } else for (const q of [[0, 1.44, 0.05, 1.54], [-0.05, 1.42, 0.05, 1.45], [-0.05, 1.33, 0, 1.43]]) g.box(q[0], q[1], 0.612, q[2], q[3], 0.618);
        g.set('rust', [1.4, 0.35, 0.25], lit).box(-0.02, 1.12, 0.61, 0.02, 1.26, 0.67, 0.006);
        g.set('gunmetal', [0.4, 0.4, 0.42], lit).box(-0.03, 1.62, 0.5, 0.03, WALL_H, 0.545, 0.008);
      });
      return true;
    }
    case B.BUYDOOR:
      debris(g, map, x, y, wall, lit);
      return true;
    case B.MYSTERYBOX:
      local(() => crateBox(g, lit));
      return true;
    case B.BED:
      bed(g, map, x, y, lit);
      return true;
    case B.CABINET: {
      const steel = (k) => g.set('gunmetal', [1.05 * k, 1.12 * k, 1.16 * k], lit);
      steel(0.8);
      g.box(x, 0, y + 0.08, x + 1, 1.36, y + 0.92, 0.006);
      for (const [b0, b1, h0, h1] of [[0.05, 0.08, 0.02, 0.05], [0.92, 0.95, 0.95, 0.98]]) for (const z of [0.06, 0.71]) {
        steel(1.15);
        g.box(x + 0.04, z, y + b0, x + 0.96, z + 0.6, y + b1, 0.01);
        steel(0.5);
        g.box(x + 0.38, z + 0.26, y + h0, x + 0.62, z + 0.3, y + h1, 0.006);
        g.set('plaster', [1.5, 1.45, 1.3], lit).box(x + 0.42, z + 0.42, y + (h0 < 0.5 ? 0.046 : 0.95), x + 0.58, z + 0.5, y + (h0 < 0.5 ? 0.05 : 0.954));
      }
      return true;
    }
    case B.PERK:
      local(() => perkMachine(g, lit, PERK_SPOTS.find((q) => q.x === x && q.y === y)?.perk));
      return true;
    case B.AMMOBOX:
      local(() => {
        g.set('green', [0.9, 1, 0.62], lit).box(-0.46, 0.05, -0.36, 0.46, 0.5, 0.36, 0.015);
        g.set('green', [1.15, 1.25, 0.8], lit).box(-0.48, 0.51, -0.38, 0.48, 0.7, 0.38, 0.02);
        g.set('gunmetal', [0.45, 0.45, 0.42], lit);
        for (const a of [-0.32, 0.26]) g.box(a, 0, -0.39, a + 0.06, 0.72, 0.39, 0.006);
        g.box(-0.06, 0.4, 0.36, 0.06, 0.56, 0.4, 0.006);
        g.set('plaster', [1.5, 1.15, 0.32], 1);
        for (const a of [-0.15, 0, 0.15]) {
          if (a) g.box(a - 0.03, 0.12, 0.36, a + 0.03, 0.27, 0.368);
          else g.box(a - 0.03, 0.12, 0.36, a + 0.03, 0.3, 0.368);
          g.box(a - 0.016, a ? 0.27 : 0.3, 0.36, a + 0.016, a ? 0.33 : 0.37, 0.368);
        }
      });
      return true;
    case B.PAP:
      local(() => {
        g.set('gunmetal', [0.42, 0.36, 0.5], lit).box(-0.5, 0, -0.44, 0.5, 0.78, 0.44, 0.03);
        g.set('gunmetal', [0.62, 0.5, 0.86], lit).box(-0.46, 0.78, -0.4, 0.46, 0.9, 0.4, 0.02);
        for (const a of [-0.44, 0.3]) g.box(a, 0.9, -0.3, a + 0.14, 1.32, 0.1, 0.02);
        g.box(-0.44, 1.2, -0.3, 0.44, 1.34, 0.1, 0.02);
        g.set('plaster', [1.7, 1.45, 0.4], 1);
        for (const q of [[0.02, 0.48, 0.12, 0.66], [-0.1, 0.42, 0.12, 0.49], [-0.1, 0.22, 0, 0.43]]) g.box(q[0], q[1], 0.44, q[2], q[3], 0.45);
        g.set('gunmetal', [0.8, 0.8, 0.82], lit);
        for (const a of [-0.3, 0.3]) g.box(a - 0.05, 0.9, -0.12, a + 0.05, 1.0, 0.2, 0.01);
      });
      return true;
    case B.TURRETBOX:
    case B.FLAMEBOX:
      local(() => {
        const hot = id === B.FLAMEBOX;
        g.set('green', hot ? [1.5, 0.8, 0.5] : [0.8, 0.95, 0.8], lit).box(-0.48, 0.06, -0.4, 0.48, 0.62, 0.4, 0.015);
        g.set('green', hot ? [1.7, 0.95, 0.6] : [1, 1.15, 0.95], lit).box(-0.5, 0.63, -0.42, 0.5, 0.79, 0.42, 0.02);
        g.set('gunmetal', [0.4, 0.4, 0.4], lit);
        for (const a of [-0.38, 0.32]) g.box(a, 0, -0.43, a + 0.06, 0.8, 0.43, 0.006);
        g.set('plaster', [1.5, 1.4, 1.1], 1);
        if (hot) {
          g.box(-0.08, 0.2, 0.4, 0.08, 0.36, 0.408);
          g.box(-0.03, 0.36, 0.4, 0.06, 0.48, 0.408);
        } else {
          g.box(-0.16, 0.34, 0.4, 0.2, 0.4, 0.408);
          g.box(-0.2, 0.3, 0.4, -0.04, 0.44, 0.408);
          for (const a of [-0.16, -0.06]) g.box(a, 0.17, 0.4, a + 0.03, 0.3, 0.408);
        }
      });
      return true;
    default: return false;
  }
}
function windowFrame(g, map, x, y, wall, lit, st) {
  const { sill, head } = ZOMB;
  wall(0, sill);
  wall(head, WALL_H, [st[0], st[1], null]);
  const d = windowIn(x, y);
  const was = g.M;
  g.M = frame(x, y, d);
  const pair = (k) => isBoards(map.getBlock(x + g.M.r[0] * k, y + g.M.r[2] * k));
  g.set('fence', [0.92, 0.9, 0.82], lit * 0.85);
  for (const k of [-1, 1]) {
    if (pair(k)) g.box(k > 0 ? 0.46 : -0.5, sill, -0.05, k > 0 ? 0.5 : -0.46, head, 0.05, 0.006);
    else for (const f of [-0.52, 0.42]) g.box(k > 0 ? 0.42 : -0.52, sill, f, k > 0 ? 0.52 : -0.42, head, f + 0.1, 0.01);
  }
  for (const f of [-0.52, 0.42]) g.box(-0.5, head - 0.08, f, 0.5, head + 0.03, f + 0.1, 0.01);
  g.set('stone', [0.9, 0.9, 0.86], lit * 0.85);
  g.box(-0.5, sill - 0.05, -0.6, 0.5, sill + 0.01, 0.58, 0.012);
  if (hash2(x, y, 5) < 0.6) {
    g.set('plaster', [0.42, 0.07, 0.05], lit * 0.8);
    for (let i = 0; i < 4; i++) {
      const a = (hash2(x, y, 6) - 0.5) * 0.5 + i * 0.045;
      g.box(a, sill + 0.011, 0.02 + i * 0.04, a + 0.018, sill + 0.013, 0.5 - i * 0.03);
    }
  }
  g.M = was;
}
function debris(g, map, x, y, wall, lit) {
  const ew = isStructure(map.getBlock(x - 1, y)) && isStructure(map.getBlock(x + 1, y));
  const d = ew ? [0, 1] : [1, 0];
  const was = g.M;
  const L = Math.max(0.35, lit);
  g.M = frame(x, y, d);
  g.set('plank', [0.34, 0.27, 0.22], L * 0.6).box(-0.5, 0, -0.12, 0.5, WALL_H, 0.12);
  const h = (n) => hash2(x, y, n);
  for (const s of [-1, 1]) {
    g.M = joint(frame(x, y, d), 0, 0, 0, 0, s > 0 ? 0 : Math.PI, 0);
    const M = g.M;
    g.set('plank', [0.78, 0.6, 0.46], L);
    g.M = joint(M, -0.1 + h(3) * 0.2, 0, 0.28, 0, 0, (h(4) - 0.5) * 0.16);
    g.box(-0.4, 0, -0.18, 0.36, 0.92, 0.16, 0.012);
    g.set('plank', [0.95, 0.74, 0.56], L);
    for (const a of [-0.37, -0.01]) g.box(a, 0.06, 0.16, a + 0.34, 0.86, 0.178, 0.006);
    g.M = joint(M, 0, 0.86, 0.2, -0.12, 0, (h(5) - 0.5) * 0.3);
    g.set('gunmetal', [0.85, 0.86, 0.84], L);
    for (const a of [-0.46, 0.42]) g.box(a, 0, 0, a + 0.04, 1.2, 0.04, 0.008);
    for (let i = 0; i < 6; i++) g.box(-0.44, 0.08 + i * 0.2, 0.01, 0.44, 0.1 + i * 0.2, 0.03);
    for (let i = 0; i < 5; i++) {
      const q = 0.75 + h(10 + i) * 0.4;
      g.M = joint(M, 0, 0.75 + i * 0.42, 0.33 + (i % 2) * 0.03, 0, 0, (h(20 + i + s) - 0.5) * 0.5);
      g.set('plank', [q * 1.05, q * 0.86, q * 0.68], L);
      g.box(-0.56, -0.075, 0, 0.56, 0.075, 0.03, 0.006);
      g.set('gunmetal', [0.5, 0.5, 0.5], L);
      for (const a of [-0.44, 0.44]) g.box(a - 0.012, -0.012, 0.03, a + 0.012, 0.012, 0.038);
    }
  }
  g.M = was;
}
function crateBox(g, lit) {
  g.set('plank', [0.62, 0.44, 0.32], lit).box(-0.49, 0.03, -0.33, 0.49, 0.5, -0.29, 0.008).box(-0.49, 0.03, 0.29, 0.49, 0.5, 0.33, 0.008);
  for (const a of [-0.49, 0.45]) g.box(a, 0.03, -0.3, a + 0.04, 0.5, 0.3, 0.008);
  g.set('plank', [0.3, 0.22, 0.18], lit * 0.6).box(-0.46, 0.03, -0.3, 0.46, 0.1, 0.3);
  g.set('gunmetal', [1.5, 1.15, 0.45], lit);
  for (const a of [-0.36, 0.3]) g.box(a, 0.02, 0.32, a + 0.06, 0.51, 0.345, 0.006).box(a, 0.02, -0.345, a + 0.06, 0.51, -0.32, 0.006);
  for (const f of [-0.35, 0.32]) g.box(-0.5, 0.02, f, 0.5, 0.075, f + 0.03, 0.006);
  question(g, 0, 0.13, 0.332, 0.046);
}
const MARK = ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'];
function question(g, x, y, z, k) {
  g.set('glow', [0.6, 1.15, 1.6], 1);
  MARK.forEach((row, j) => [...row].forEach((c, i) => c === '#' && g.box(x + (1.5 - i) * k, y + (6 - j) * k, z, x + (2.5 - i) * k, y + (7 - j) * k, z + 0.006)));
}
function bed(g, map, x, y, lit) {
  const isBed = (a, b) => map.getBlock(a, b) === B.BED;
  const ew = isBed(x - 1, y) || isBed(x + 1, y);
  const first = !isBed(x - (ew ? 1 : 0), y - (ew ? 0 : 1));
  const was = g.M;
  g.M = frame(x, y, ew ? [1, 0] : [0, 1]);
  const L = lit;
  const [a, b] = [first ? -0.44 : -0.5, first ? 0.5 : 0.44];
  if (AREAS[3].y <= y && y < AREAS[3].y + AREAS[3].h && x >= AREAS[3].x) {
    g.set('gunmetal', [1.35, 1.4, 1.42], L).box(-0.36, 0.78, a, 0.36, 0.82, b, 0.004);
    for (const r of [-0.38, 0.35]) g.box(r, 0.78, a, r + 0.03, 0.88, b, 0.006);
    g.box(-0.36, 0.78, first ? a : b - 0.03, 0.36, 0.88, first ? a + 0.03 : b, 0.006);
    g.set('gunmetal', [0.85, 0.88, 0.9], L).box(-0.14, 0, first ? 0.05 : -0.35, 0.14, 0.78, first ? 0.35 : -0.05, 0.02);
    g.set('cloth', [0.38, 0.06, 0.05], L * 0.9).box(-0.2, 0.821, first ? -0.1 : -0.5, 0.16, 0.824, first ? 0.5 : 0.1);
    g.M = was;
    return;
  }
  g.set('gunmetal', [1.05, 1.1, 1.08], L);
  for (const r of [-0.42, 0.38]) g.box(r, 0.36, a, r + 0.04, 0.4, b, 0.006).box(r, 0, first ? a : b - 0.04, r + 0.04, first ? 0.98 : 0.72, first ? a + 0.04 : b, 0.008);
  const e = first ? a : b - 0.03;
  for (const h of first ? [0.55, 0.75, 0.95] : [0.55, 0.7]) g.box(-0.4, h, e, 0.4, h + 0.03, e + 0.03, 0.006);
  const dirty = 0.8 + hash2(x, y, 3) * 0.25;
  g.set('cloth', [1.5 * dirty, 1.42 * dirty, 1.2 * dirty], L).box(-0.38, 0.4, first ? a + 0.05 : a, 0.38, 0.56, first ? b : b - 0.05, 0.03, first ? 'z+' : 'z-');
  if (first) g.set('cloth', [1.8, 1.75, 1.6], L).box(-0.27, 0.56, a + 0.08, 0.27, 0.66, a + 0.38, 0.045);
  else g.set('camo', [0.75, 0.8, 0.95], L).box(-0.4, 0.44, a + 0.1, 0.42, 0.59, b - 0.04, 0.03);
  if (hash2(x, y, 77) < 0.4) g.set('cloth', [0.42, 0.05, 0.04], L).box(-0.12, 0.561, -0.1, 0.16, 0.6 - 0.036, 0.2);
  g.M = was;
}
const hex = (c) => [1, 3, 5].map((i) => ((parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2) * 5);
function perkMachine(g, lit, perk) {
  const col = hex(PERKS[perk]?.color ?? '#888888').map((v) => 0.12 + v * 0.75);
  g.set('gunmetal', [0.5, 0.5, 0.5], lit).box(-0.44, 0, -0.42, 0.44, 0.08, 0.4, 0.01);
  g.set('plaster', col, lit).box(-0.43, 0.08, -0.42, 0.43, 1.92, 0.38, 0.03);
  g.set('plaster', col.map((v) => v * 1.5), lit).box(-0.44, 1.6, 0.36, 0.44, 1.9, 0.43, 0.012);
  g.set('plaster', [1.5, 1.45, 1.3], lit).box(-0.32, 1.68, 0.43, 0.32, 1.82, 0.436);
  g.set('gunmetal', [0.16, 0.17, 0.19], lit).box(-0.36, 0.78, 0.38, 0.14, 1.52, 0.395, 0.006);
  g.set('plaster', col.map((v) => v * 1.2), lit * 0.8);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const [a, h] = [-0.3 + i * 0.12, 0.82 + j * 0.23];
    g.loft([[0, 0.032], [0.1, 0.032], [0.13, 0.014], [0.16, 0.014]].map(([z, r]) => ring(0, 0, 0, r, r, 2, 8).map(([p, q]) => [a + p, h + z, 0.4 + q])));
  }
  g.set('gunmetal', [0.9, 0.9, 0.9], lit).box(0.2, 1.0, 0.38, 0.36, 1.4, 0.4, 0.006);
  g.set('gunmetal', [0.12, 0.12, 0.13], lit).box(-0.3, 0.26, 0.37, 0.3, 0.52, 0.386, 0.01);
}
const PLANKS = [[1.03, 0.05, 0, 0.9], [1.24, -0.07, 1, 1.06], [1.43, 0.04, 0, 0.8], [1.63, -0.04, 1, 1], [1.82, 0.08, 0, 0.86], [2.0, -0.06, 1, 1.1]];
const DROP = { ammo: [0.5, 1.6, 0.6], insta: [1.7, 0.35, 0.3], double: [1.7, 1.35, 0.3], nuke: [1.7, 0.75, 0.2], carpenter: [1.3, 0.85, 0.45] };
export function zombGeo() {
  const out = {};
  for (let n = 1; n <= 6; n++) for (const v of [0, 1]) {
    const g = new Geo(900);
    for (let i = 0; i < n; i++) {
      const [h, tilt, front, k] = PLANKS[(i * (v ? 5 : 1) + (v ? 5 : 0)) % 6];
      g.M = joint({ o: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1] }, 0, h, 0.05 + front * 0.026, 0, 0, tilt * (v ? -1 : 1));
      g.set('plank', [k * 1.02, k * 0.84, k * 0.66], 0.9).box(-0.52, -0.075, 0, 0.52, 0.075, 0.026, 0.006);
      g.set('gunmetal', [0.5, 0.48, 0.46], 1);
      for (const a of [-0.46, 0.46]) for (const b of [-0.035, 0.035]) g.box(a - 0.01, b - 0.01, 0.026, a + 0.01, b + 0.01, 0.033);
    }
    g.M = null;
    out[`board${n}${v}`] = g;
  }
  const lid = new Geo(500);
  lid.set('plank', [0.76, 0.54, 0.4], 0.9).box(-0.5, 0, 0, 0.5, 0.07, 0.68, 0.012);
  lid.set('plank', [0.62, 0.44, 0.32], 0.9).box(-0.44, 0.07, 0.06, 0.44, 0.11, 0.62, 0.01);
  lid.set('gunmetal', [1.5, 1.15, 0.45], 1);
  for (const a of [-0.36, 0.3]) lid.box(a, -0.01, -0.01, a + 0.06, 0.125, 0.69, 0.008);
  out.lid = lid;
  out.shine = new Geo(60).set('glow', [0.5, 1.05, 1.5], 1).box(-0.45, 0.11, -0.28, 0.45, 0.2, 0.28);
  const bear = new Geo(1400).set('cloth', [1.1, 0.7, 0.42], 1);
  const ball = (x, y, z, r) => bear.loft([-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((t) => ring(0, 0, 0, Math.sqrt(1 - t * t * 0.99) * r, Math.sqrt(1 - t * t * 0.99) * r, 2, 10).map(([a, b]) => [x + a, y + t * r, z + b])));
  ball(0, 0, 0, 0.12);
  ball(0, 0.18, 0, 0.09);
  for (const s of [-1, 1]) {
    ball(s * 0.07, 0.26, 0, 0.034);
    ball(s * 0.12, 0.04, 0.03, 0.045);
    ball(s * 0.08, -0.1, 0.06, 0.052);
  }
  bear.set('gunmetal', [0.05, 0.05, 0.05]).box(-0.045, 0.19, 0.08, -0.025, 0.21, 0.095).box(0.025, 0.19, 0.08, 0.045, 0.21, 0.095).box(-0.018, 0.155, 0.085, 0.018, 0.175, 0.1);
  out.bear = bear;
  for (const [k, col] of Object.entries(DROP)) {
    const g = new Geo(700).set('glow', col, 1);
    const b = (...q) => g.box(...q, 0.008);
    if (k === 'ammo') for (const a of [-0.1, 0, 0.1]) b(a - 0.034, -0.15, -0.034, a + 0.034, 0.05, 0.034).box(a - 0.02, 0.05, -0.02, a + 0.02, 0.14, 0.02);
    else if (k === 'insta') {
      b(-0.12, -0.03, -0.08, 0.12, 0.17, 0.08).box(-0.07, -0.14, -0.06, 0.07, -0.03, 0.06);
      g.set('gunmetal', [0.04, 0.04, 0.04]).box(-0.085, 0.03, -0.086, -0.025, 0.1, 0.086).box(0.025, 0.03, -0.086, 0.085, 0.1, 0.086);
    } else if (k === 'double') {
      for (const s of [-1, 1]) {
        g.M = joint({ o: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1] }, -0.1, 0, 0, 0, 0, s * 0.785);
        b(-0.09, -0.02, -0.02, 0.09, 0.02, 0.02);
      }
      g.M = null;
      for (const q of [[0.02, 0.08, 0.18, 0.12], [0.14, 0.01, 0.18, 0.1], [0.02, -0.01, 0.18, 0.03], [0.02, -0.1, 0.06, 0.01], [0.02, -0.12, 0.18, -0.08]]) b(q[0], q[1], -0.02, q[2], q[3], 0.02);
    } else if (k === 'nuke') {
      g.loft([[-0.17, 0.02], [-0.1, 0.08], [0, 0.1], [0.08, 0.07], [0.14, 0.03]].map(([z, r]) => ring(0, 0, 0, r, r, 2, 12).map(([p, q]) => [p, z, q])));
      b(-0.09, 0.12, -0.012, 0.09, 0.2, 0.012).box(-0.012, 0.12, -0.09, 0.012, 0.2, 0.09);
    } else {
      b(-0.022, -0.17, -0.022, 0.022, 0.08, 0.022).box(-0.1, 0.07, -0.04, 0.1, 0.16, 0.04);
    }
    out[`drop_${k}`] = g;
  }
  return out;
}
const SPIN = ['smg_compact', 'rifle_ar', 'shotgun_pump', 'sniper_bolt', 'pistol_revolver', 'rifle_mil', 'smg_45', 'shotgun_auto', 'lmg_556', 'rifle_battle'];
const middle = (id) => {
  const m = gunModel(id);
  const back = WEAPONS[id].type === 'pistol' ? 0.05 : ['shotgun_short', 'smg_45'].includes(id) ? 0.2 : 0.32;
  return (m.tip[2] - back) / 2;
};
function hung(out, id, x, h, y, yaw) {
  const F = facing(x, h, y, yaw);
  drawGun(out, joint(F, 0, 0, -middle(id)), id);
}
export function zombThings(w, time, near, Parts, lightAt) {
  const { zm, map } = w;
  const all = [];
  const add = (x, y, fn, sky = null) => {
    if (!near(x, y)) return;
    const out = new Parts();
    fn(out);
    all.push({ list: out.list, sky: sky ?? lightAt({ x, y }) });
  };
  for (const q of zm.windows) {
    const n = boardsAt(map.getBlock(q.x, q.y));
    if (!(n > 0)) continue;
    const d = windowIn(q.x, q.y);
    const shake = w.tearing?.has(q.i) ? Math.sin(time * 47) * 0.012 : 0;
    add(q.x + 0.5, q.y + 0.5, (out) => {
      const M = frame(q.x, q.y, d);
      M.o = M.o.map((v, i) => v + d[i ? 1 : 0] * (i === 1 ? 0 : shake));
      out.add(`zomb.board${n}${(q.x + q.y) % 2}`, M);
    }, Math.max(0.5, lightAt({ x: q.x + 0.5 + d[0], y: q.y + 0.5 + d[1] })));
  }
  for (const b of WALL_BUYS) {
    if (!gunModel(b.weapon)) continue;
    const d = outward(map, b.x, b.y);
    add(b.x + 0.5 + d[0] * 0.56, b.y + 0.5 + d[1] * 0.56, (out) => hung(out, b.weapon, b.x + 0.5 + d[0] * 0.545, 1.35, b.y + 0.5 + d[1] * 0.545, Math.atan2(-d[0], d[1])), 0.9);
  }
  const { box } = zm;
  if (box && !(box.away > 0)) {
    const s = BOX_SPOTS[box.spot];
    const d = outward(map, s.x, s.y);
    const r = box.roll;
    add(s.x + 0.5, s.y + 0.5, (out) => {
      const M = frame(s.x, s.y, d);
      const T = r ? rollTime(r) : 1;
      const k = r ? Math.min(1, r.t / 0.35) : 0;
      out.add('zomb.lid', joint(M, 0, 0.5, -0.34, 1.75 * k * k * (3 - 2 * k)));
      if (!r) return;
      out.add('zomb.shine', M);
      const up = 0.62 + 0.55 * Math.min(1, r.t / 1.2) + Math.sin(time * 2.2) * 0.02;
      const yaw = Math.atan2(-d[0], d[1]);
      if (r.t < T) {
        const u = r.t / T;
        hung(out, SPIN[Math.floor((1 - (1 - u) ** 2) * 26) % SPIN.length], s.x + 0.5, up, s.y + 0.5, yaw);
      } else if (r.weapon && gunModel(r.weapon)) hung(out, r.weapon, s.x + 0.5, up, s.y + 0.5, yaw);
    });
  }
  for (const e of w.bears ?? []) add(e.x, e.y, (out) => out.add('zomb.bear', facing(e.x, 0.9 + e.t * e.t * 0.9, e.y, time * 3)), 1);
  for (const e of zm.drops) {
    if (e.t < 6 && Math.floor(time * 5) % 2) continue;
    add(e.x, e.y, (out) => out.add(`zomb.drop_${e.kind}`, facing(e.x, 0.75 + Math.sin(time * 2.4 + e.x) * 0.06, e.y, time * 1.7)), 1);
  }
  return all;
}
