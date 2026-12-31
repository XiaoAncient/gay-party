import { GameMap } from './map.js';
import { F, B } from './tiles.js';
import { Rng, fbm } from './rng.js';
import { ASYLUM_W, ASYLUM_H, ASYLUM_BOX, AREAS, BUY_DOORS, WINDOWS, WALL_BUYS, ASYLUM_SPAWNS, DECOR, WARD_WALLS, ASYLUM_OX, ASYLUM_OY, PERK_SPOTS, GENERATOR, AMMO_SPOTS, PAP_SPOT, TURRET_SPOT, FLAME_SPOT, TRAPS } from '../data/asylum.js';
export const SPAWN_OUT = 7;
const FLOORS = { concrete: F.CONCRETE, wood: F.WOOD, gravel: F.GRAVEL };
export function windowOut(w) {
  const b = ASYLUM_BOX;
  if (w.x === b.x) return [-1, 0];
  if (w.x === b.x + b.w - 1) return [1, 0];
  if (w.y === b.y) return [0, -1];
  return [0, 1];
}
export function windowPair(w) {
  const [dx] = windowOut(w);
  return [{ x: w.x, y: w.y }, dx ? { x: w.x, y: w.y + 1 } : { x: w.x + 1, y: w.y }];
}
export function generateAsylum(seed) {
  const W = ASYLUM_W;
  const H = ASYLUM_H;
  const map = new GameMap(W, H);
  const rng = new Rng((seed + 4401) >>> 0);
  const box = ASYLUM_BOX;
  const inBox = (x, y, m = 0) => x >= box.x - m && y >= box.y - m && x < box.x + box.w + m && y < box.y + box.h + m;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) map.setFloor(x, y, fbm(x / 7, y / 7, seed + 77) > 0.58 ? F.DIRT : F.GRASS);
  for (let y = box.y; y < box.y + box.h; y++) {
    for (let x = box.x; x < box.x + box.w; x++) {
      const edge = x === box.x || y === box.y || x === box.x + box.w - 1 || y === box.y + box.h - 1;
      map.setFloor(x, y, F.CONCRETE);
      if (edge) map.setBlock(x, y, B.WALL);
    }
  }
  for (let y = box.y; y < box.y + box.h; y++) map.setBlock(ASYLUM_OX + 27, y, B.WALL);
  for (let x = box.x; x < box.x + box.w; x++) map.setBlock(x, ASYLUM_OY + 19, B.WALL);
  for (const a of AREAS) {
    for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) map.setFloor(x, y, FLOORS[a.floor] ?? F.CONCRETE);
  }
  const ww = WARD_WALLS;
  for (const row of [ww.north, ww.south]) {
    for (let x = row.from; x <= row.to; x++) if (!row.gaps.includes(x)) map.setBlock(ASYLUM_OX + x, ASYLUM_OY + row.y, B.WALL);
  }
  for (const c of ww.cols) for (let y = c.from; y <= c.to; y++) map.setBlock(ASYLUM_OX + c.x, ASYLUM_OY + y, B.WALL);
  for (const w of WINDOWS) for (const t of windowPair(w)) map.setBlock(t.x, t.y, B.BOARDS_6);
  for (const d of BUY_DOORS) for (const c of d.cells) map.setBlock(c.x, c.y, B.BUYDOOR);
  for (const g of WALL_BUYS) map.setBlock(g.x, g.y, B.WALLBUY);
  for (const k of PERK_SPOTS) map.setBlock(k.x, k.y, B.PERK);
  map.setBlock(GENERATOR.x, GENERATOR.y, B.GENERATOR);
  for (const c of AMMO_SPOTS) map.setBlock(c.x, c.y, B.AMMOBOX);
  map.setBlock(PAP_SPOT.x, PAP_SPOT.y, B.PAP);
  map.setBlock(TURRET_SPOT.x, TURRET_SPOT.y, B.TURRETBOX);
  map.setBlock(FLAME_SPOT.x, FLAME_SPOT.y, B.FLAMEBOX);
  for (const t of TRAPS) map.setBlock(t.x, t.y, B.TRAP);
  for (const c of DECOR.beds) map.setBlock(c.x, c.y, B.BED);
  for (const c of DECOR.counter) map.setBlock(c.x, c.y, B.COUNTER);
  for (const c of DECOR.pillars) map.setBlock(c.x, c.y, B.WALL);
  for (const c of DECOR.drawers) map.setBlock(c.x, c.y, B.CABINET);
  for (const c of DECOR.wrecks) map.setBlock(c.x, c.y, B.WRECK);
  for (const c of DECOR.crates) map.setBlock(c.x, c.y, B.CRATE);
  const lane = new Uint8Array(W * H);
  for (const w of WINDOWS) {
    const [dx, dy] = windowOut(w);
    for (let i = 1; i <= SPAWN_OUT + 2; i++) {
      for (let s = -1; s <= 2; s++) {
        const x = w.x + dx * i + (dy ? s : 0);
        const y = w.y + dy * i + (dx ? s : 0);
        if (map.inBounds(x, y)) lane[y * W + x] = 1;
      }
    }
  }
  const pathX = ASYLUM_OX + 13;
  for (let y = box.y + box.h; y < H; y++) for (let x = pathX - 1; x <= pathX + 1; x++) if (!lane[y * W + x]) map.setFloor(x, y, F.GRAVEL);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (inBox(x, y, 3) || lane[y * W + x] || map.getFloor(x, y) === F.GRAVEL) continue;
      const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
      const near = inBox(x, y, 10);
      const r = rng.float();
      if (edge < 2) map.setBlock(x, y, B.TREE);
      else if (!near && r < 0.07) map.setBlock(x, y, B.TREE);
      else if (!near && r < 0.1) map.setBlock(x, y, B.BUSH);
      else if (near && r < 0.012) map.setBlock(x, y, B.ROCK);
    }
  }
  for (const [cx, cy] of [[ASYLUM_OX + 56, ASYLUM_OY + 44], [ASYLUM_OX + 60, ASYLUM_OY + 42]]) {
    for (let y = cy; y < cy + 2; y++) for (let x = cx; x < cx + 3; x++) if (!lane[y * W + x]) map.setBlock(x, y, B.WRECK);
  }
  const s = ASYLUM_SPAWNS[0];
  return {
    map,
    spawn: { x: s.x + 0.5, y: s.y + 0.5 },
    npcSpawns: [],
    buildings: [],
    landmarks: [{ name: '療養院', x: box.x + box.w / 2, y: box.y - 2 }],
  };
}
