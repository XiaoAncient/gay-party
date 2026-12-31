import { sandbagNests, sandbagsNearEnemies } from './cover.js';
import { ENEMIES } from '../data/enemies.js';
import { GameMap } from './map.js';
import { F, B } from './tiles.js';
import { Rng, fbm, hash2 } from './rng.js';
import { TEMPLATES, stampTemplate } from './templates.js';
import { MINE_SPAWNS, MINE_EXTRACTS } from '../data/raid_mine.js';
import { connectSpawns } from './mapfix.js';
export const MINE_W = 200;
export const MINE_H = 200;
export function generateMine(seed) {
  const W = MINE_W;
  const H = MINE_H;
  const map = new GameMap(W, H);
  const keepClear = new Uint8Array(W * H);
  const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const clear = (x, y) => {
    if (inMap(x, y)) keepClear[y * W + x] = 1;
  };
  const clearRect = (x, y, w, h, margin) => {
    for (let yy = y - margin; yy < y + h + margin; yy++) for (let xx = x - margin; xx < x + w + margin; xx++) clear(xx, yy);
  };
  const clearDisc = (cx, cy, r) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) clear(x, y);
    }
  };
  const landmarks = [];
  const valleyHalf = (y) => 62 + Math.sin(y / 23) * 6;
  const mountain = (x, y) => Math.max(0, Math.min(1, (Math.abs(x - 100) - valleyHalf(y)) / 18));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const m = mountain(x, y);
      const n = fbm(x / 9, y / 9, seed + 101);
      map.setFloor(x, y, m > 0.3 ? (n > 0.62 ? F.DIRT : F.GRASS) : n > 0.55 ? F.GRAVEL : n > 0.4 ? F.DIRT : F.GRASS);
    }
  }
  for (let y = 4; y < 30; y++) {
    for (let x = 34; x < 170; x++) {
      const d = ((x + 0.5 - 100) / 64) ** 2 + ((y + 0.5 - 16) / 12) ** 2 + (hash2(x, y, seed + 7) - 0.5) * 0.12;
      if (y >= 27) continue;
      if (d < 0.75) {
        map.setFloor(x, y, F.WATER);
        map.setBlock(x, y, B.DEEP);
      } else if (d < 1) {
        map.setFloor(x, y, F.WATER);
      }
      if (d < 1.15) clear(x, y);
    }
  }
  for (let x = 40; x <= 166; x++) {
    map.setBlock(x, 27, B.WALL);
    for (let y = 28; y <= 30; y++) {
      map.setFloor(x, y, F.CONCRETE);
      map.setBlock(x, y, B.NONE);
      clear(x, y);
    }
    if (x > 50 && x < 150 && !(x >= 92 && x <= 108)) map.setBlock(x, 31, B.CAVE);
  }
  landmarks.push({ name: '水庫', x: 100, y: 14 }, { name: '水壩', x: 70, y: 29 });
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
            if (d <= r && inMap(xx, yy) && map.getFloor(xx, yy) !== F.WATER) map.setFloor(xx, yy, floor);
            if (d <= r + 1.5) clear(xx, yy);
          }
        }
      }
    }
  };
  road([[100, 199], [100, 150], [101, 110]], 3, F.GRAVEL);
  road([[80, 112], [78, 90], [80, 60], [96, 40], [100, 33]], 3, F.GRAVEL);
  road([[118, 95], [150, 95], [164, 95]], 2, F.GRAVEL);
  road([[80, 62], [62, 62], [40, 60], [24, 52]], 2, F.DIRT);
  road([[100, 150], [74, 150]], 2, F.DIRT);
  road([[78, 100], [62, 100], [48, 99]], 2, F.DIRT);
  road([[100, 165], [126, 160], [150, 162]], 2, F.DIRT);
  road([[40, 60], [32, 30], [30, 6]], 2, F.DIRT);
  road([[166, 30], [168, 40]], 2, F.DIRT);
  road([[27, 119], [36, 132]], 2, F.DIRT);
  road([[100, 180], [62, 182]], 2, F.DIRT);
  for (let y = 36; y < H; y++) {
    for (const x of [166, 167, 172, 173]) {
      map.setFloor(x, y, F.RAIL);
      clear(x, y);
      clear(x - 2, y);
      clear(x + 2, y);
    }
  }
  landmarks.push({ name: '調車場', x: 158, y: 70 });
  const pave = (x, y, w, h, floor) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (inMap(xx, yy)) map.setFloor(xx, yy, floor);
    clearRect(x, y, w, h, 2);
  };
  pave(84, 189, 33, 9, F.CONCRETE);
  landmarks.push({ name: '停車場', x: 92, y: 193 });
  pave(148, 84, 16, 34, F.CONCRETE);
  const pitX = 48;
  const pitY = 152;
  for (let y = pitY - 26; y <= pitY + 26; y++) {
    for (let x = pitX - 30; x <= pitX + 30; x++) {
      if (!inMap(x, y)) continue;
      const d = Math.hypot((x + 0.5 - pitX) / 1.15, y + 0.5 - pitY);
      if (d > 24) continue;
      map.setFloor(x, y, F.GRAVEL);
      clear(x, y);
      const a = Math.atan2(y + 0.5 - pitY, x + 0.5 - pitX);
      for (const [ring, gapA] of [[19, 0.3], [13, 2.4], [7, -1.8]]) {
        const gap = Math.abs(((a - gapA + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.32;
        if (Math.abs(d - ring) < 0.6 && !gap) map.setBlock(x, y, B.CAVE);
      }
    }
  }
  landmarks.push({ name: '採石坑', x: pitX, y: pitY });
  const buildings = [];
  const locks = [];
  const place = (name, x, y, rot = 0, label) => {
    const fp = stampTemplate(map, TEMPLATES[name], x, y, rot);
    clearRect(fp.x, fp.y, fp.w, fp.h, 2);
    buildings.push({ name, label, ...fp });
    for (let yy = fp.y; yy < fp.y + fp.h; yy++) {
      for (let xx = fp.x; xx < fp.x + fp.w; xx++) if (map.getBlock(xx, yy) === B.LOCKED) locks.push({ x: xx, y: yy, lock: TEMPLATES[name].lock });
    }
    return fp;
  };
  place('plant', 84, 84, 0, '選礦廠');
  place('damhouse', 95, 32, 0, '水壩控制室');
  place('dorm', 26, 64, 0, '礦工宿舍');
  place('dorm', 26, 76, 0, '礦工宿舍');
  place('canteen', 52, 66, 0, '食堂');
  place('house', 30, 46, 0, '民宅');
  place('cabin', 50, 48, 1, '小屋');
  place('shed', 62, 54, 0, '工具間');
  place('silo', 154, 86, 0, '裝卸塔');
  place('railoffice', 150, 110, 0, '站房');
  place('freightcar', 168, 60, 0, '貨車車廂');
  place('freightcar', 168, 130, 0, '貨車車廂');
  place('freightcar', 162, 150, 0, '貨車車廂');
  place('magazine', 56, 105, 0, '火藥庫');
  place('tunnels', 4, 88, 0, '坑道');
  place('bearden', 170, 162, 0, '熊窟');
  place('checkpoint', 106, 180, 0, '警衛室');
  place('camp', 120, 152, 0, '工人營地');
  place('cabin', 146, 164, 0, '管理站');
  place('lookout', 58, 176, 0, '瞭望台');
  place('hunter', 136, 40, 0, '獵寮');
  place('tower', 182, 12, 0, '通訊塔');
  place('shed', 40, 170, 1, '採石場工具間');
  landmarks.push({ name: '礦工宿舍村', x: 40, y: 58 }, { name: '坑道', x: 25, y: 103 });
  const wreck = (x, y, horiz) => {
    const w = horiz ? 3 : 2;
    const h = horiz ? 2 : 3;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (map.getBlock(xx, yy) !== B.NONE) return;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) map.setBlock(xx, yy, B.WRECK);
    clearRect(x, y, w, h, 1);
  };
  for (const [x, y, horiz] of [[121, 120, 1], [86, 128, 0], [117, 174, 1], [140, 104, 0], [68, 86, 1], [124, 64, 0], [60, 40, 1], [90, 58, 1], [132, 136, 1], [72, 166, 0], [112, 46, 1], [146, 70, 0]]) wreck(x, y, horiz);
  const pile = (cx, cy) => {
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 1], [1, 1]]) if (map.getBlock(cx + dx, cy + dy) === B.NONE) map.setBlock(cx + dx, cy + dy, B.ROCK);
  };
  for (const [x, y] of [[110, 130], [92, 140], [126, 108], [74, 120], [136, 160], [106, 66], [84, 48], [150, 132]]) pile(x, y);
  for (let x = 60; x <= 140; x++) if (x < 96 || x > 104) map.setBlock(x, 186, B.FENCE);
  clearRect(60, 185, 81, 3, 0);
  landmarks.push({ name: '礦場大門', x: 100, y: 188 });
  const blockNpcs = [];
  const roadblock = (x, y, rot, skill) => {
    place('roadblock', x, y, rot, '路障');
    if (rot === 0) {
      blockNpcs.push({ x: x + 4.5, y: y - 0.5, angle: Math.PI / 2, guard: true, skill });
      blockNpcs.push({ x: x + 8.5, y: y + 4.5 });
    } else {
      blockNpcs.push({ x: x + 0.5, y: y + 4.5, angle: 0, guard: true, skill });
      blockNpcs.push({ x: x + 4.5, y: y + 8.5 });
    }
  };
  roadblock(96, 160, 0);
  roadblock(130, 91, 1, 'strong');
  roadblock(76, 72, 0);
  for (const s of MINE_SPAWNS) clearDisc(s.x, s.y, 5);
  for (const e of MINE_EXTRACTS) clearDisc(e.x, e.y, 3);
  const RIDGES = [
    [[[22, 122], [30, 140], [26, 176]], [[29, 136], [28, 160]]],
    [[[180, 40], [178, 80], [184, 120]], [[179, 52], [181, 100]]],
    [[[150, 176], [160, 186], [178, 190]], [[163, 187]]],
  ];
  for (const [, gaps] of RIDGES) for (const [gx, gy] of gaps) clearDisc(gx, gy, 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (keepClear[i] || map.block[i] !== B.NONE || map.floor[i] === F.WATER || map.floor[i] === F.RAIL) continue;
      const m = mountain(x, y);
      const forest = fbm(x / 19, y / 19, seed + 129);
      let density = 0.03 + m * 0.2 + (forest > 0.55 ? 0.08 : 0);
      const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
      if (edge < 3) density = 0.85;
      else if (edge < 6) density = Math.max(density, 0.4);
      const r = hash2(x, y, seed + 133);
      const bushy = fbm(x / 7, y / 7, seed + 141) > 0.6 ? 0.12 : 0.02;
      if (r < density) map.setBlock(x, y, B.TREE);
      else if (r < density + bushy) map.setBlock(x, y, B.BUSH);
      else if (r > 1 - (0.006 + m * 0.03)) map.setBlock(x, y, B.ROCK);
    }
  }
  const ridge = (pts, gaps) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
      for (let s = 0; s <= steps; s++) {
        const x = Math.floor(x0 + ((x1 - x0) * s) / steps);
        const y = Math.floor(y0 + ((y1 - y0) * s) / steps);
        if (!inMap(x, y) || keepClear[y * W + x] || gaps.some(([gx, gy]) => Math.hypot(gx - x, gy - y) < 2.5)) continue;
        map.setBlock(x, y, B.CAVE);
      }
    }
  };
  for (const [pts, gaps] of RIDGES) ridge(pts, gaps);
  connectSpawns(map, 100, 170, [...MINE_SPAWNS, ...MINE_EXTRACTS]);
  const stashes = [];
  const reach = new Uint8Array(W * H);
  const walk = (x, y) => map.inBounds(x, y) && (!map.isSolid(x, y) || map.getBlock(x, y) === B.DOOR);
  const queue = [[100, 170]];
  reach[170 * W + 100] = 1;
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (!walk(nx, ny) || reach[ny * W + nx]) continue;
      reach[ny * W + nx] = 1;
      queue.push([nx, ny]);
    }
  }
  const nearBuilding = (x, y, d) => buildings.some((b) => x > b.x - d && x < b.x + b.w + d && y > b.y - d && y < b.y + b.h + d);
  for (let gy = 6; gy < H - 6; gy += 9) {
    for (let gx = 6; gx < W - 6; gx += 9) {
      if (hash2(gx, gy, seed + 161) > 0.75) continue;
      const x = gx + Math.floor((hash2(gx, gy, seed + 162) - 0.5) * 9);
      const y = gy + Math.floor((hash2(gx, gy, seed + 163) - 0.5) * 9);
      if (!inMap(x, y) || map.getBlock(x, y) !== B.NONE || keepClear[y * W + x] || !reach[y * W + x]) continue;
      const f = map.getFloor(x, y);
      if (f !== F.GRASS && f !== F.DIRT) continue;
      if (nearBuilding(x, y, 5) || MINE_SPAWNS.some((s) => Math.hypot(s.x - x, s.y - y) < 8)) continue;
      let trees = 0;
      let open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const b = map.getBlock(x + dx, y + dy);
        if (b === B.TREE || b === B.ROCK) trees++;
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
          if (map.isSolid(tx, ty) || map.getBlock(tx, ty) === B.BUSH || map.getFloor(tx, ty) === F.WATER || !reach[ty * W + tx]) continue;
          return { x: tx + 0.5, y: ty + 0.5 };
        }
      }
    }
    return { x, y };
  };
  const rng = new Rng((seed ^ 0x2c1b3c6d) >>> 0);
  const npcSpawns = [];
  const add = (type, x, y, extra = {}) => npcSpawns.push({ ...findOpen(x, y), angle: rng.range(-Math.PI, Math.PI), type, ...extra });
  for (const [x, y] of [
    [32, 56], [46, 54], [56, 62], [30, 74], [44, 72], [60, 76], [38, 86],
    [42, 140], [58, 148], [38, 160], [54, 166], [64, 140], [36, 146],
    [158, 62], [170, 82], [156, 104], [164, 142], [170, 172], [158, 124],
    [94, 180], [110, 178],
    [70, 30], [130, 30],
    [125, 156], [133, 150], [60, 180], [184, 18], [150, 168], [140, 46], [120, 126], [80, 130],
  ]) add('scav', x + 0.5, y + 0.5);
  add('scav', 100.5, 39.5, { angle: Math.PI / 2, guard: true });
  add('scav', 62.5, 114.5, { angle: Math.PI / 2, guard: true, skill: 'strong' });
  add('scav', 155.5, 116.5, { angle: Math.PI / 2, guard: true });
  for (const n of blockNpcs) npcSpawns.push({ ...n, ...findOpen(n.x, n.y), angle: n.angle ?? rng.range(-Math.PI, Math.PI) });
  const key = (id, chance) => ({ drops: [{ id, chance }] });
  add('merc', 90.5, 97.5, { angle: Math.PI / 2 });
  add('merc', 106.5, 99.5, key('key_magazine', 0.35));
  add('merc', 96.5, 104.5, { angle: Math.PI / 2, guard: true });
  add('merc', 112.5, 102.5);
  add('merc', 160.5, 92.5, key('key_magazine', 0.35));
  add('merc', 168.5, 104.5);
  add('foreman', 113.5, 91.5, { angle: Math.PI / 2, guard: true });
  add('merc', 109.5, 92.5, { angle: Math.PI / 2, guard: true });
  add('merc', 116.5, 93.5, { angle: Math.PI / 2, guard: true });
  for (const [x, y] of [[10, 92], [22, 90], [34, 93], [14, 101], [28, 99], [40, 104], [9, 112], [22, 114], [33, 112], [44, 96], [18, 106], [38, 110]]) {
    add('zombie', 4 + x - 4 + 0.5, y + 0.5, key('key_tunnel', 0.12));
  }
  for (const [x, y] of [[48, 140], [60, 160], [40, 152]]) add('zombie', x + 0.5, y + 0.5);
  [[66, 128, 3], [150, 140, 2]].forEach(([x, y, n], k) => {
    for (let i = 0; i < n; i++) add('dog', x + (i % 2) * 1.5, y + Math.floor(i / 2) * 1.5, { pack: k + 1 });
  });
  add('bear', 178.5, 167.5);
  for (const [x, y] of [[100, 40], [62, 138], [150, 110]]) add('sniper', x + 0.5, y + 0.5);
  const s = MINE_SPAWNS[new Rng((seed + 9) >>> 0).int(0, MINE_SPAWNS.length - 1)];
  sandbagNests(map, new Rng((seed + 777) >>> 0), 30, [...MINE_SPAWNS, ...MINE_EXTRACTS], npcSpawns);
  sandbagsNearEnemies(map, new Rng((seed + 779) >>> 0), npcSpawns, [...MINE_SPAWNS, ...MINE_EXTRACTS], map.w, (n) => ENEMIES[n.type ?? 'scav']?.human === true && !ENEMIES[n.type ?? 'scav'].sniper);
  return { map, spawn: findOpen(s.x, s.y), npcSpawns, buildings, landmarks, stashes, locks };
}
