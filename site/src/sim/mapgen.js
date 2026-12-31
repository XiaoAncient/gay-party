import { sandbagNests, sandbagsNearEnemies } from './cover.js';
import { ENEMIES } from '../data/enemies.js';
import { GameMap } from './map.js';
import { F, B } from './tiles.js';
import { Rng, fbm, hash2 } from './rng.js';
import { TEMPLATES, stampTemplate } from './templates.js';
import { SPAWNS, EXTRACTS } from '../data/raid.js';
import { generateMine } from './mapgen_mine.js';
import { generateCity } from './mapgen_city.js';
import { generateAsylum } from './mapgen_asylum.js';
import { generateTrainStation, generateTrainDrive } from './mapgen_train.js';
import { generateHeist } from './mapgen_heist.js';
import { connectSpawns } from './mapfix.js';
import { placeReloaders, RELOADER_SITES } from './reloader.js';
export const MAP_W = 256;
export const MAP_H = 256;
const RIVER = [[112, -2], [106, 30], [100, 62], [108, 95], [116, 118], [110, 150], [104, 180], [108, 197], [112, 225], [116, 258]];
export function generateFor(mapId, seed, opts = {}) {
  if (mapId === 'asylum') return generateAsylum(seed);
  if (mapId === 'train_station') return opts.run?.drive ? generateTrainDrive(seed, opts.run) : generateTrainStation(seed, opts.run);
  if (mapId.startsWith('heist_')) return generateHeist(mapId, seed);
  const gen = mapId === 'mine' ? generateMine(seed) : mapId === 'city' ? generateCity(seed) : generateMap(seed);
  placeReloaders(gen, RELOADER_SITES[mapId] ?? []);
  return gen;
}
export function generateMap(seed) {
  const map = new GameMap(MAP_W, MAP_H);
  const keepClear = new Uint8Array(MAP_W * MAP_H);
  const inMap = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
  const clear = (x, y) => {
    if (inMap(x, y)) keepClear[y * MAP_W + x] = 1;
  };
  const clearRect = (x, y, w, h, margin) => {
    for (let yy = y - margin; yy < y + h + margin; yy++) {
      for (let xx = x - margin; xx < x + w + margin; xx++) clear(xx, yy);
    }
  };
  const clearDisc = (cx, cy, r) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) clear(x, y);
    }
  };
  const isWater = (x, y) => map.getFloor(x, y) === F.WATER || map.getBlock(x, y) === B.DEEP;
  const landmarks = [];
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      map.setFloor(x, y, fbm(x / 11, y / 11, seed + 11) > 0.63 ? F.DIRT : F.GRASS);
    }
  }
  const dist = new Float32Array(MAP_W * MAP_H).fill(Infinity);
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [x0, y0] = RIVER[i];
    const [x1, y1] = RIVER[i + 1];
    const len2 = (x1 - x0) ** 2 + (y1 - y0) ** 2;
    for (let y = Math.floor(Math.min(y0, y1) - 7); y <= Math.max(y0, y1) + 7; y++) {
      for (let x = Math.floor(Math.min(x0, x1) - 7); x <= Math.max(x0, x1) + 7; x++) {
        if (!inMap(x, y)) continue;
        const t = Math.max(0, Math.min(1, ((x + 0.5 - x0) * (x1 - x0) + (y + 0.5 - y0) * (y1 - y0)) / len2));
        const d = Math.hypot(x + 0.5 - (x0 + (x1 - x0) * t), y + 0.5 - (y0 + (y1 - y0) * t));
        const k = y * MAP_W + x;
        if (d < dist[k]) dist[k] = d;
      }
    }
  }
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const k = y * MAP_W + x;
      const d = dist[k] + (hash2(x, y, seed + 21) - 0.5) * 0.8;
      if (d < 2.6) {
        map.setFloor(x, y, F.WATER);
        map.setBlock(x, y, B.DEEP);
      } else if (d < 3.8) {
        map.setFloor(x, y, F.WATER);
      } else if (d < 5.2) {
        map.setFloor(x, y, F.DIRT);
      }
      if (d < 5.2) keepClear[k] = 1;
    }
  }
  landmarks.push({ name: '霧溪', x: 100, y: 84 });
  const road = (pts, width, floor) => {
    const r = width / 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
      for (let s = 0; s <= steps; s++) {
        const cx = x0 + ((x1 - x0) * s) / steps;
        const cy = y0 + ((y1 - y0) * s) / steps;
        for (let yy = Math.floor(cy - r - 2); yy <= Math.ceil(cy + r + 2); yy++) {
          for (let xx = Math.floor(cx - r - 2); xx <= Math.ceil(cx + r + 2); xx++) {
            const d = Math.hypot(xx + 0.5 - cx, yy + 0.5 - cy);
            if (d <= r && !isWater(xx, yy)) map.setFloor(xx, yy, floor);
            if (d <= r + 1.5) clear(xx, yy);
          }
        }
      }
    }
  };
  road([[150, 258], [150, 240], [146, 215], [146, 197], [146, 170], [148, 140], [146, 120], [142, 90], [140, 60], [140, 42]], 3, F.GRAVEL);
  road([[-1, 197], [257, 197]], 2, F.RAIL);
  road([[150, 201], [200, 201]], 2, F.RAIL);
  road([[148, 142], [170, 143], [197, 143]], 2, F.DIRT);
  road([[222, 142], [232, 160], [236, 185], [240, 203], [252, 204]], 2, F.DIRT);
  road([[222, 132], [231, 127]], 2, F.DIRT);
  road([[150, 100], [175, 80], [200, 62], [214, 52]], 2, F.DIRT);
  road([[146, 119], [124, 119]], 2, F.DIRT);
  road([[105, 119], [88, 124], [70, 132], [53, 144]], 2, F.DIRT);
  road([[48, 146], [44, 170], [38, 190], [30, 207]], 2, F.DIRT);
  road([[30, 200], [14, 190], [3, 182]], 2, F.DIRT);
  road([[50, 134], [48, 100], [50, 66]], 2, F.DIRT);
  road([[36, 58], [26, 78], [22, 100], [17, 100]], 2, F.DIRT);
  road([[63, 58], [85, 60], [100, 62], [118, 62], [140, 60]], 2, F.DIRT);
  road([[50, 52], [70, 28], [90, 14], [96, 12]], 2, F.DIRT);
  road([[46, 160], [70, 168]], 2, F.DIRT);
  road([[187, 71], [203, 84]], 2, F.DIRT);
  road([[147, 152], [130, 152]], 2, F.DIRT);
  road([[200, 202], [200, 221]], 2, F.DIRT);
  road([[141, 80], [136, 80]], 2, F.DIRT);
  road([[140, 54], [156, 52]], 2, F.DIRT);
  road([[214, 50], [226, 32], [236, 20]], 2, F.DIRT);
  road([[44, 168], [28, 160], [22, 164]], 2, F.DIRT);
  road([[233, 162], [220, 176]], 2, F.DIRT);
  road([[88, 198], [92, 222]], 2, F.DIRT);
  road([[147, 160], [165, 162]], 2, F.DIRT);
  road([[86, 61], [84, 84]], 2, F.DIRT);
  road([[32, 64], [20, 50]], 2, F.DIRT);
  for (let y = 58; y <= 66; y++) {
    for (let x = 88; x <= 114; x++) if (map.getBlock(x, y) === B.DEEP) map.setBlock(x, y, B.NONE);
  }
  landmarks.push({ name: '淺灘', x: 100, y: 55 });
  const bridge = (x0, x1, y0, y1, floor) => {
    for (let x = x0; x <= x1; x++) {
      let wet = false;
      for (let y = y0; y <= y1; y++) {
        if (!isWater(x, y)) continue;
        wet = true;
        map.setBlock(x, y, B.NONE);
        map.setFloor(x, y, floor);
      }
      if (wet) {
        map.setBlock(x, y0 - 1, B.FENCE);
        map.setBlock(x, y1 + 1, B.FENCE);
      }
    }
  };
  bridge(104, 128, 118, 119, F.PLANK);
  landmarks.push({ name: '吊橋', x: 116, y: 114 });
  bridge(96, 120, 196, 197, F.RAIL);
  landmarks.push({ name: '鐵道橋', x: 108, y: 192 });
  const pond = (cx, cy, rx, ry) => {
    for (let y = Math.floor(cy - ry - 3); y <= cy + ry + 3; y++) {
      for (let x = Math.floor(cx - rx - 3); x <= cx + rx + 3; x++) {
        const wobble = (hash2(x, y, seed + 17) - 0.5) * 0.25;
        const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + wobble;
        if (d < 1) {
          map.setFloor(x, y, F.WATER);
          clear(x, y);
        } else if (d < 1.45 && hash2(x, y, seed + 19) < 0.45) {
          map.setBlock(x, y, B.BUSH);
        } else if (d < 1.6) {
          map.setFloor(x, y, F.DIRT);
        }
      }
    }
  };
  pond(80, 172, 8, 5);
  landmarks.push({ name: '池塘', x: 80, y: 172 });
  const marsh = (x, y) => Math.hypot(x - 38, y - 208) < 24 + (fbm(x / 9, y / 9, seed + 51) - 0.5) * 10;
  for (let y = 180; y < 238; y++) {
    for (let x = 8; x < 70; x++) {
      if (!marsh(x, y) || keepClear[y * MAP_W + x]) continue;
      const n = fbm(x / 6, y / 6, seed + 53);
      if (n > 0.56) map.setFloor(x, y, F.WATER);
      else map.setFloor(x, y, F.DIRT);
    }
  }
  landmarks.push({ name: '黑沼', x: 40, y: 222 });
  const marshMask = new Uint8Array(MAP_W * MAP_H);
  for (let y = 170; y < 246; y++) for (let x = 0; x < 80; x++) if (marsh(x, y)) marshMask[y * MAP_W + x] = 1;
  const pave = (x, y, w, h, floor) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) map.setFloor(xx, yy, floor);
    clearRect(x, y, w, h, 2);
  };
  pave(128, 233, 38, 15, F.CONCRETE);
  landmarks.push({ name: '停車場', x: 136, y: 244 });
  pave(118, 192, 23, 3, F.CONCRETE);
  pave(42, 145, 26, 12, F.DIRT);
  landmarks.push({ name: '操場', x: 55, y: 151 });
  const fenceRect = (x, y, w, h, gap) => {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        const edge = xx === x || yy === y || xx === x + w - 1 || yy === y + h - 1;
        if (edge && !gap(xx, yy)) map.setBlock(xx, yy, B.FENCE);
      }
    }
    clearRect(x, y, w, h, 2);
  };
  fenceRect(200, 28, 30, 22, (x, y) => y === 49 && x >= 212 && x <= 216);
  fenceRect(40, 144, 30, 14, (x, y) => (y === 144 && x >= 50 && x <= 56) || (x === 40 && y >= 148 && y <= 152));
  const buildings = [];
  const locks = [];
  const place = (name, x, y, rot = 0, label) => {
    const fp = stampTemplate(map, TEMPLATES[name], x, y, rot);
    clearRect(fp.x, fp.y, fp.w, fp.h, 2);
    buildings.push({ name, label, ...fp });
    for (let yy = fp.y; yy < fp.y + fp.h; yy++) {
      for (let xx = fp.x; xx < fp.x + fp.w; xx++) if (map.getBlock(xx, yy) === B.LOCKED) locks.push({ x: xx, y: yy, lock: TEMPLATES[name].lock });
    }
  };
  place('visitor', 128, 222);
  place('busstop', 157, 238);
  place('station', 120, 184);
  place('freightcar', 152, 199);
  place('freightcar', 166, 199);
  place('house', 156, 98);
  place('cabin', 174, 100, 1);
  place('shed', 171, 116);
  place('ruin', 156, 114);
  place('sawmill', 198, 136);
  place('warehouse', 224, 116);
  place('radar', 204, 32);
  place('shrine', 129, 22);
  place('cablecar', 92, 5);
  place('sanatorium', 36, 52);
  place('hunter', 12, 92);
  place('school', 42, 134);
  place('shed', 90, 178, 1);
  place('marshhut', 32, 204);
  place('marshruin', 46, 214, 0, '觀測站廢墟');
  place('marshruin', 19, 211, 1, '觀測站廢墟');
  place('checkpoint', 240, 198);
  place('camp', 200, 84);
  place('lookout', 198, 221, 2);
  place('loggerhut', 123, 149);
  place('quarry', 122, 74);
  place('lumbercamp', 157, 46);
  place('tower', 231, 9);
  place('mine', 12, 154);
  place('bunker', 204, 172);
  place('graveyard', 86, 222);
  place('camp', 166, 157, 0, '林道營地');
  place('camp', 72, 84, 0, '河岸營地');
  place('cabin', 12, 42, 0, '獵寮');
  const blockNpcs = [];
  const roadblock = (x, y, rot, skill) => {
    place('roadblock', x, y, rot, '路障');
    if (rot === 0) {
      blockNpcs.push({ x: x + 4.5, y: y - 0.5, angle: Math.PI / 2, guard: true, skill });
      blockNpcs.push({ x: x + 8.5, y: y + 4.5 });
    } else if (rot === 2) {
      blockNpcs.push({ x: x + 6.5, y: y + 4.5, angle: -Math.PI / 2, guard: true, skill });
      blockNpcs.push({ x: x + 2.5, y: y - 0.5 });
    } else {
      blockNpcs.push({ x: x + 0.5, y: y + 4.5, angle: 0, guard: true, skill });
      blockNpcs.push({ x: x + 4.5, y: y + 8.5 });
    }
  };
  roadblock(135, 46, 0, 'strong');
  roadblock(134, 56, 2, 'strong');
  blockNpcs.push({ x: 143.5, y: 44.5, angle: Math.PI / 2, guard: true, skill: 'strong' });
  roadblock(137, 92, 0);
  roadblock(141, 172, 0);
  roadblock(140, 206, 2);
  roadblock(180, 138, 1);
  roadblock(159, 87, 0);
  roadblock(78, 124, 1);
  roadblock(37, 176, 0);
  roadblock(232, 188, 2);
  for (const e of EXTRACTS) if (e.generator) map.setBlock(e.generator.x, e.generator.y, B.GENERATOR);
  const gx = 182;
  const gy = 112;
  for (let y = gy; y < gy + 8; y++) {
    for (let x = gx; x < gx + 10; x++) {
      const edge = x === gx || y === gy || x === gx + 9 || y === gy + 7;
      const gate = x === gx && (y === gy + 3 || y === gy + 4);
      map.setFloor(x, y, F.DIRT);
      if (edge && !gate) map.setBlock(x, y, B.FENCE);
    }
  }
  for (const y of [gy + 2, gy + 5]) for (let x = gx + 2; x < gx + 8; x++) map.setBlock(x, y, B.BUSH);
  clearRect(gx, gy, 10, 8, 1);
  landmarks.push({ name: '菜園', x: gx + 5, y: gy + 4 });
  for (let x = 200; x <= 220; x += 3) {
    map.setBlock(x, 155, B.ROCK);
    map.setBlock(x + 1, 155, B.ROCK);
  }
  for (const x of [203, 211, 217]) map.setBlock(x, 158, B.CRATE);
  clearRect(198, 152, 26, 9, 1);
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    map.setBlock(Math.round(222 + Math.cos(ang) * 3.5), Math.round(41 + Math.sin(ang) * 3.5), B.ROCK);
  }
  landmarks.push({ name: '雷達', x: 222, y: 41 });
  for (let y = 199; y <= 209; y++) if (y < 202 || y > 206) map.setBlock(247, y, B.FENCE);
  for (const s of SPAWNS) clearDisc(s.x, s.y, 5);
  const clearings = [
    [150, 118, 34], [134, 240, 22], [130, 190, 22], [210, 140, 26], [215, 40, 22],
    [140, 30, 20], [50, 58, 22], [55, 145, 20], [16, 96, 10], [96, 8, 10], [242, 202, 10],
    [206, 89, 12], [200, 223, 7], [126, 151, 8],
    [129, 78, 9], [164, 50, 9], [237, 13, 8], [18, 159, 8], [211, 176, 9], [92, 225, 8], [172, 162, 8], [78, 89, 8], [16, 45, 6],
  ];
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const i = y * MAP_W + x;
      if (keepClear[i] || map.block[i] !== B.NONE || map.floor[i] === F.WATER) continue;
      const forest = fbm(x / 23, y / 23, seed + 29);
      let density = forest > 0.52 ? 0.2 : forest > 0.42 ? 0.1 : 0.035;
      for (const [cx, cy, r] of clearings) {
        const d = Math.hypot(x - cx, y - cy);
        if (d < r) density *= 0.3 + 0.7 * (d / r);
      }
      if (marsh(x, y)) density *= 0.35;
      const edge = Math.min(x, y, MAP_W - 1 - x, MAP_H - 1 - y);
      if (edge < 3) density = 0.8;
      else if (edge < 6) density = Math.max(density, 0.4);
      const r = hash2(x, y, seed + 3);
      const bushy = marsh(x, y) ? 0.42 : fbm(x / 7, y / 7, seed + 41) > 0.62 ? 0.14 : 0;
      if (r < density) map.setBlock(x, y, B.TREE);
      else if (r < density + bushy) map.setBlock(x, y, B.BUSH);
      else if (r > 0.993) map.setBlock(x, y, B.ROCK);
    }
  }
  connectSpawns(map, 146, 150, [...SPAWNS, ...EXTRACTS]);
  const stashes = [];
  const reach = new Uint8Array(MAP_W * MAP_H);
  const walk = (x, y) => map.inBounds(x, y) && (!map.isSolid(x, y) || map.getBlock(x, y) === B.DOOR);
  const queue = [[146, 150]];
  reach[150 * MAP_W + 146] = 1;
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (!walk(nx, ny) || reach[ny * MAP_W + nx]) continue;
      reach[ny * MAP_W + nx] = 1;
      queue.push([nx, ny]);
    }
  }
  const nearBuilding = (x, y, d) => buildings.some((b) => x > b.x - d && x < b.x + b.w + d && y > b.y - d && y < b.y + b.h + d);
  for (let gy = 7; gy < MAP_H - 7; gy += 12) {
    for (let gx = 7; gx < MAP_W - 7; gx += 12) {
      if (hash2(gx, gy, seed + 61) > 0.6) continue;
      const x = gx + Math.floor((hash2(gx, gy, seed + 62) - 0.5) * 10);
      const y = gy + Math.floor((hash2(gx, gy, seed + 63) - 0.5) * 10);
      if (map.getBlock(x, y) !== B.NONE || keepClear[y * MAP_W + x] || !reach[y * MAP_W + x]) continue;
      const f = map.getFloor(x, y);
      if (f !== F.GRASS && f !== F.DIRT) continue;
      if (nearBuilding(x, y, 8) || SPAWNS.some((s) => Math.hypot(s.x - x, s.y - y) < 8)) continue;
      let trees = 0;
      let open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const b = map.getBlock(x + dx, y + dy);
        if (b === B.TREE) trees++;
        if (!map.isSolid(x + dx, y + dy)) open++;
      }
      if (trees < 1 || open < 2) continue;
      map.setBlock(x, y, B.STASH);
      stashes.push({ x, y });
    }
  }
  const findOpen = (x, y) => {
    for (let r = 0; r <= 8; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const tx = Math.floor(x) + dx;
          const ty = Math.floor(y) + dy;
          if (map.isSolid(tx, ty) || map.getBlock(tx, ty) === B.BUSH || map.getFloor(tx, ty) === F.WATER || !reach[ty * MAP_W + tx]) continue;
          return { x: tx + 0.5, y: ty + 0.5 };
        }
      }
    }
    return { x, y };
  };
  const rng = new Rng(seed);
  const npcSpawns = [
    [140, 236], [160, 230],
    [126, 188], [136, 193], [165, 204],
    [160, 103], [176, 104], [160, 116], [186, 116],
    [204, 142], [214, 145], [229, 121],
    [208, 36], [220, 44],
    [135, 30], [145, 34], [133, 36],
    [42, 58], [56, 58], [50, 68],
    [50, 138], [60, 150],
    [18, 95], [96, 15], [238, 205],
    [207, 88], [127, 155],
    [127, 82], [161, 51], [165, 55], [20, 158], [212, 180], [92, 224], [171, 162], [77, 90], [16, 46],
  ].map(([x, y]) => ({ ...findOpen(x, y), angle: rng.range(-Math.PI, Math.PI) }));
  const guards = [
    [127, 121, Math.PI],
    [93, 194, 0],
    [83, 88, 0],
    [134, 76, 0],
    [236, 18, Math.PI / 2],
    [210, 181, Math.PI / 2, 'strong'],
    [213, 181, Math.PI / 2, 'strong'],
    [17, 163, Math.PI / 2],
    [160, 58, Math.PI / 2],
  ];
  for (const [x, y, angle, skill] of guards) npcSpawns.push({ ...findOpen(x + 0.5, y + 0.5), angle, guard: true, skill });
  for (const n of blockNpcs) npcSpawns.push({ ...n, ...findOpen(n.x, n.y), angle: n.angle ?? rng.range(-Math.PI, Math.PI) });
  const add = (type, x, y, extra = {}) => npcSpawns.push({ ...findOpen(x, y), angle: rng.range(-Math.PI, Math.PI), type, ...extra });
  const key = (id, chance) => ({ drops: [{ id, chance }] });
  add('merc', 213.5, 44.5, { angle: Math.PI / 2, guard: true });
  add('merc', 224.5, 34.5, key('key_radar', 0.35));
  add('merc', 207.5, 43.5);
  add('merc', 210.5, 176.5, { angle: Math.PI / 2, ...key('key_bunker', 0.35) });
  add('merc', 212.5, 176.5, { angle: Math.PI / 2, guard: true });
  add('merc', 45.5, 58.5, { angle: 0, ...key('key_sanatorium', 0.35) });
  add('merc', 57.5, 58.5, { angle: Math.PI });
  add('boss', 140, 26.5, { angle: Math.PI / 2, guard: true });
  add('merc', 136.5, 28.5, { angle: Math.PI / 2, guard: true });
  add('merc', 143.5, 28.5, { angle: Math.PI / 2, guard: true });
  [[205, 105, 3], [190, 58, 2], [75, 205, 3]].forEach(([x, y, n], k) => {
    for (let i = 0; i < n; i++) add('dog', x + (i % 2) * 1.5, y + Math.floor(i / 2) * 1.5, { pack: k + 1 });
  });
  for (const [x, y] of [
    [22, 196], [50, 200], [44, 224], [28, 222],
    [88, 224], [92, 226], [95, 223], [90, 230],
    [72, 177], [88, 167], [84, 180],
    [62, 108], [28, 122], [96, 140], [182, 182], [226, 72], [170, 70],
  ]) add('zombie', x + 0.5, y + 0.5);
  add('mistman', 34.5, 206.5);
  for (const [x, y] of [[120, 118], [140, 72], [150, 190]]) add('sniper', x + 0.5, y + 0.5);
  const s = SPAWNS[new Rng((seed + 9) >>> 0).int(0, SPAWNS.length - 1)];
  sandbagNests(map, new Rng((seed + 777) >>> 0), 40, [...SPAWNS, ...EXTRACTS], npcSpawns);
  sandbagsNearEnemies(map, new Rng((seed + 779) >>> 0), npcSpawns, [...SPAWNS, ...EXTRACTS], map.w, (n) => ENEMIES[n.type ?? 'scav']?.human === true && !ENEMIES[n.type ?? 'scav'].sniper);
  return { map, spawn: findOpen(s.x, s.y), npcSpawns, buildings, landmarks, stashes, locks, regions: { marsh: marshMask } };
}
