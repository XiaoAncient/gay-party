import { sandbagNests, sandbagsNearEnemies } from './cover.js';
import { ENEMIES } from '../data/enemies.js';
import { GameMap } from './map.js';
import { F, B } from './tiles.js';
import { Rng, fbm, hash2 } from './rng.js';
import { TEMPLATES, stampTemplate } from './templates.js';
import { CITY_SPAWNS, CITY_EXTRACTS, SEWER_ORIGIN } from '../data/raid_city.js';
import { buildSewer, SEWER_W, SEWER_H } from './mapgen_sewer.js';
const TOWERS = [
  { name: 'tower', label: '公司大樓', door: [14, 23], floors: [['in_tower1', 226, 4], ['in_tower2', 226, 32], ['in_tower3', 226, 60], ['in_towerR', 226, 88]] },
  { name: 'police', label: '警察局', door: [9, 14], floors: [['in_police1', 226, 116], ['in_police2', 226, 135]] },
  { name: 'mall', label: '百貨公司', door: [15, 21], floors: [['in_mall1', 260, 4], ['in_mall2', 260, 30]] },
  { name: 'hospital', label: '醫院', door: [0, 10], floors: [['in_hosp1', 260, 56], ['in_hosp2', 260, 82]] },
  { name: 'teaching', label: '大學教學大樓', door: [12, 15], floors: [['in_teach1', 260, 108], ['in_teach2', 260, 128]] },
  { name: 'psych', label: '精神病院', door: [11, 0], floors: [['in_psych1', 296, 4], ['in_psych2', 296, 26]] },
];
export const CITY_W = 456;
export const CITY_H = 220;
export const MAIN_W = 220;
const ROADS = [30, 80, 130, 180];
const RIVER = 203;
const SUBWAY = [296, 48];
const MANHOLES = [[79, 105, 80, 105], [55, 129, 55, 130], [129, 155, 130, 155]];
export function generateCity(seed) {
  const W = CITY_W;
  const H = CITY_H;
  const map = new GameMap(W, H);
  const keepClear = new Uint8Array(W * H);
  const green = new Uint8Array(W * H);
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
  const pave = (x, y, w, h, floor) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (inMap(xx, yy)) map.setFloor(xx, yy, floor);
  };
  const setGreen = (x, y, w, h, v) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (inMap(xx, yy)) green[yy * W + xx] = v;
  };
  const landmarks = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) map.setFloor(x, y, fbm(x / 8, y / 8, seed + 301) > 0.56 ? F.DIRT : F.GRASS);
  }
  for (let y = RIVER; y < H; y++) {
    for (let x = 0; x < MAIN_W; x++) {
      map.setFloor(x, y, F.WATER);
      if (y >= RIVER + 3) map.setBlock(x, y, B.DEEP);
      clear(x, y);
    }
  }
  for (let y = 0; y < RIVER; y++) {
    for (const x of [0, 1, MAIN_W - 2, MAIN_W - 1]) if (!(x < 2 && y >= 127 && y <= 132)) map.setBlock(x, y, B.WALL);
  }
  for (let x = 0; x < MAIN_W; x++) for (const y of [0, 1]) if (!(x >= 127 && x <= 132)) map.setBlock(x, y, B.WALL);
  const isRoad = (v) => ROADS.some((c) => v >= c - 3 && v <= c + 2);
  const isWalk = (v) => ROADS.some((c) => v === c - 4 || v === c + 3);
  for (let y = 2; y < RIVER; y++) {
    for (let x = 2; x < MAIN_W - 2; x++) {
      if (isRoad(x) || isRoad(y)) {
        map.setFloor(x, y, F.ASPHALT);
        clear(x, y);
      } else if (isWalk(x) || isWalk(y)) {
        map.setFloor(x, y, F.CONCRETE);
        clear(x, y);
      }
    }
  }
  for (let y = 0; y < 2; y++) for (let x = 127; x <= 132; x++) map.setFloor(x, y, F.ASPHALT);
  for (let x = 0; x < 2; x++) for (let y = 127; y <= 132; y++) map.setFloor(x, y, F.ASPHALT);
  for (let y = RIVER; y < H; y++) {
    for (let x = 77; x <= 82; x++) {
      map.setFloor(x, y, F.ASPHALT);
      map.setBlock(x, y, B.NONE);
    }
    map.setBlock(76, y, B.FENCE);
    map.setBlock(83, y, B.FENCE);
  }
  landmarks.push({ name: '大橋', x: 80, y: 210 });
  pave(86, 59, 40, 17, F.CONCRETE);
  pave(134, 34, 42, 42, F.CONCRETE);
  pave(134, 84, 42, 42, F.CONCRETE);
  pave(84, 134, 42, 42, F.CONCRETE);
  pave(184, 34, 33, 142, F.CONCRETE);
  pave(186, 158, 30, 18, F.GRAVEL);
  pave(34, 34, 42, 42, F.GRASS);
  setGreen(34, 34, 42, 42, 2);
  pave(84, 84, 42, 42, F.GRASS);
  setGreen(84, 84, 42, 42, 1);
  pave(138, 138, 36, 36, F.GRASS);
  setGreen(138, 138, 36, 36, 2);
  pave(184, 186, 22, 17, F.CONCRETE);
  for (let y = RIVER - 1; y <= 210; y++) {
    for (let x = 194; x <= 198; x++) {
      map.setFloor(x, y, F.PLANK);
      map.setBlock(x, y, B.NONE);
      clear(x, y);
    }
  }
  landmarks.push({ name: '碼頭', x: 196, y: 196 });
  const buildings = [];
  const shells = [];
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
  const shell = (name, label, x, y, w, h) => {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        map.setFloor(xx, yy, F.CONCRETE);
        map.setBlock(xx, yy, B.ROOF);
      }
    }
    clearRect(x, y, w, h, 2);
    const s = { name, label, x, y, w, h };
    shells.push(s);
    buildings.push(s);
    landmarks.push({ name: label, x: x + w / 2, y: y + h / 2 });
  };
  shell('teaching', '大學教學大樓', 40, 37, 26, 16);
  shell('mall', '百貨公司', 86, 36, 32, 22);
  shell('tower', '公司大樓', 139, 37, 30, 24);
  shell('hospital', '醫院', 140, 88, 30, 22);
  shell('police', '警察局', 88, 137, 20, 15);
  shell('psych', '精神病院', 145, 143, 24, 18);
  for (let y = 0; y < H; y++) {
    for (let x = MAIN_W; x < W; x++) {
      map.setFloor(x, y, F.CONCRETE);
      map.setBlock(x, y, B.VOID);
      clear(x, y);
    }
  }
  const zones = [];
  const portals = [];
  const addPortal = (p) => {
    p.id = portals.length;
    portals.push(p);
    return p;
  };
  const facing = (x, y, w, h, rx, ry) => (ry === 0 ? [0, -1] : ry === h - 1 ? [0, 1] : rx === 0 ? [-1, 0] : [1, 0]);
  const openNext = (x, y) => [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).find(([nx, ny]) => !map.isSolid(nx, ny));
  for (const t of TOWERS) {
    const sh = shells.find((s) => s.name === t.name);
    const [rx, ry] = t.door;
    const [fx, fy] = facing(sh.x, sh.y, sh.w, sh.h, rx, ry);
    const ex = sh.x + rx;
    const ey = sh.y + ry;
    map.setBlock(ex, ey, B.ENTRANCE);
    const outside = addPortal({ kind: 'door', x: ex, y: ey, ax: ex + fx + 0.5, ay: ey + fy + 0.5, zone: 0, label: t.label });
    sh.entrance = { x: ex, y: ey };
    let prevUp = null;
    t.floors.forEach(([tpl, ox, oy], f) => {
      const fp = stampTemplate(map, TEMPLATES[tpl], ox, oy);
      for (let yy = fp.y; yy < fp.y + fp.h; yy++) {
        for (let xx = fp.x; xx < fp.x + fp.w; xx++) if (map.getBlock(xx, yy) === B.LOCKED) locks.push({ x: xx, y: yy, lock: TEMPLATES[tpl].lock });
      }
      const roof = tpl.endsWith('R');
      const zone = zones.length + 1;
      zones.push({ building: t.name, label: roof ? `${t.label}屋頂` : `${t.label} ${f + 1} 樓`, floor: f, x: fp.x, y: fp.y, w: fp.w, h: fp.h, anchor: { x: outside.ax, y: outside.ay } });
      buildings.push({ name: t.name, label: t.label, ...fp, inside: true });
      let up = null;
      let down = null;
      for (let yy = fp.y; yy < fp.y + fp.h; yy++) {
        for (let xx = fp.x; xx < fp.x + fp.w; xx++) {
          const ch = TEMPLATES[tpl].rows[yy - fp.y][xx - fp.x];
          if (ch === 'E') {
            const [ix, iy] = [-fx, -fy];
            const inside = addPortal({ kind: 'door', x: xx, y: yy, ax: xx + ix + 0.5, ay: yy + iy + 0.5, zone, label: '出去' });
            inside.link = outside.id;
            outside.link = inside.id;
          } else if (ch === 'Y' || ch === 'Z') {
            const [nx, ny] = openNext(xx, yy);
            const p = addPortal({ kind: 'stairs', x: xx, y: yy, ax: nx + 0.5, ay: ny + 0.5, zone, dir: ch === 'Y' ? 'up' : 'down' });
            if (ch === 'Y') up = p;
            else down = p;
          }
        }
      }
      if (down && prevUp) {
        down.link = prevUp.id;
        prevUp.link = down.id;
        down.label = f === 1 ? '下樓（1 樓）' : `下樓（${f} 樓）`;
        prevUp.label = roof ? '上屋頂' : `上樓（${f + 1} 樓）`;
      }
      prevUp = up;
    });
  }
  place('library', 37, 57, 0, '大學圖書館');
  place('canteen', 60, 57, 0, '學生餐廳');
  place('shed', 62, 68, 0, '工具間');
  landmarks.push({ name: '大學', x: 55, y: 66 });
  place('bank', 86, 61, 0, '銀行');
  place('jewelry', 107, 63, 0, '銀樓');
  landmarks.push({ name: '商業區', x: 106, y: 74 });
  place('checkpoint', 150, 66, 0, '大樓警衛亭');
  place('apartment', 36, 85, 0, '公寓');
  place('apartment', 56, 85, 0, '公寓');
  place('store', 36, 101, 0, '便利商店');
  place('house', 54, 100, 0, '民宅');
  place('restaurant', 36, 114, 0, '餐廳');
  place('house', 56, 114, 0, '民宅');
  landmarks.push({ name: '住宅區', x: 55, y: 112 });
  place('gunshop', 36, 135, 0, '槍械店');
  place('restaurant', 52, 135, 0, '餐廳');
  place('store', 36, 149, 0, '便利商店');
  place('office', 52, 149, 0, '辦公室');
  pave(36, 163, 23, 13, F.CONCRETE);
  place('gasshop', 38, 166, 0, '加油站');
  place('house', 61, 164, 0, '民宅');
  landmarks.push({ name: '商店街', x: 52, y: 160 });
  for (let x = 85; x <= 110; x++) {
    for (const y of [134, 154]) if (!(y === 154 && x >= 96 && x <= 99)) map.setBlock(x, y, B.FENCE);
  }
  for (let y = 134; y <= 154; y++) for (const x of [85, 110]) map.setBlock(x, y, B.FENCE);
  const station = place('station_city', 91, 160, 0, '捷運站');
  {
    let sx = -1;
    let sy = -1;
    for (let yy = station.y; yy < station.y + station.h; yy++) for (let xx = station.x; xx < station.x + station.w; xx++) if (map.getBlock(xx, yy) === B.STAIRS) [sx, sy] = [xx, yy];
    const [ax, ay] = openNext(sx, sy);
    const top = addPortal({ kind: 'stairs', x: sx, y: sy, ax: ax + 0.5, ay: ay + 0.5, zone: 0, dir: 'down', label: '下樓梯（捷運月台）' });
    const fp = stampTemplate(map, TEMPLATES.in_subway, SUBWAY[0], SUBWAY[1]);
    const zone = zones.length + 1;
    zones.push({ building: 'subway', label: '捷運月台、隧道', floor: 0, x: fp.x, y: fp.y, w: fp.w, h: fp.h, anchor: { x: top.ax, y: top.ay } });
    buildings.push({ name: 'subway', label: '捷運隧道', ...fp, inside: true });
    for (let yy = fp.y; yy < fp.y + fp.h; yy++) {
      for (let xx = fp.x; xx < fp.x + fp.w; xx++) {
        if (TEMPLATES.in_subway.rows[yy - fp.y][xx - fp.x] !== 'Z') continue;
        const [nx, ny] = openNext(xx, yy);
        const down = addPortal({ kind: 'stairs', x: xx, y: yy, ax: nx + 0.5, ay: ny + 0.5, zone, dir: 'up', label: '上樓梯（捷運站大廳）' });
        down.link = top.id;
        top.link = down.id;
      }
    }
  }
  for (let i = 137; i <= 173; i++) {
    if (!(i >= 154 && i <= 157)) {
      map.setBlock(i, 137, B.WALL);
      map.setBlock(137, i, B.WALL);
    }
    map.setBlock(i, 173, B.WALL);
    map.setBlock(173, i, B.WALL);
  }
  place('shed', 140, 164, 0, '庭院的工具間');
  place('warehouse', 190, 36, 0, '倉庫');
  place('warehouse', 190, 86, 0, '倉庫');
  place('warehouse', 192, 136, 0, '倉庫');
  place('shed', 186, 150, 0, '工具間');
  place('shed', 208, 150, 0, '工具間');
  landmarks.push({ name: '貨櫃場', x: 200, y: 62 }, { name: '工業區', x: 200, y: 110 });
  place('house', 8, 36, 0, '民宅');
  place('house', 8, 86, 0, '民宅');
  place('house', 8, 140, 0, '民宅');
  place('shed', 12, 160, 0, '工具間');
  place('house', 40, 10, 0, '民宅');
  pave(88, 8, 20, 14, F.CONCRETE);
  place('gasshop', 92, 12, 0, '加油站');
  place('warehouse', 190, 8, 0, '倉庫');
  place('checkpoint', 134, 6, 0, '北邊檢查哨');
  place('shed', 40, 188, 0, '工具間');
  place('house', 100, 186, 0, '民宅');
  place('checkpoint', 84, 197, 0, '大橋檢查哨');
  place('shed', 186, 186, 0, '碼頭的倉庫');
  place('busstop', 20, 70, 0, '公車亭');
  place('busstop', 152, 21, 0, '公車亭');
  const fill = (x, y, w, h, b) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (map.getBlock(xx, yy) === B.NONE) map.setBlock(xx, yy, b);
  };
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      if (hash2(row, col, seed + 311) < 0.2) continue;
      fill(187 + col * 7, 51 + row * 6, 5, 2, B.WRECK);
    }
  }
  const blockNpcs = [];
  const roadblocks = [];
  const roadblock = (x, y, rot, skill) => {
    place('roadblock', x, y, rot, '路障');
    roadblocks.push({ x: x + 5, y: y + 5 });
    if (rot === 0) {
      blockNpcs.push({ x: x + 4.5, y: y - 0.5, angle: Math.PI / 2, guard: true, skill });
      blockNpcs.push({ x: x + 8.5, y: y + 4.5 });
    } else {
      blockNpcs.push({ x: x + 0.5, y: y + 4.5, angle: 0, guard: true, skill });
      blockNpcs.push({ x: x + 4.5, y: y + 8.5 });
    }
  };
  roadblock(60, 78, 0);
  roadblock(150, 128, 0, 'strong');
  roadblock(128, 100, 1);
  roadblock(78, 150, 1);
  const wreck = (x, y, horiz) => {
    const w = horiz ? 3 : 2;
    const h = horiz ? 2 : 3;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (!inMap(xx, yy) || map.getBlock(xx, yy) !== B.NONE) return;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) map.setBlock(xx, yy, B.WRECK);
  };
  const nearCross = (v) => ROADS.some((c) => Math.abs(v - c) < 8);
  const nearBlock = (x, y) => roadblocks.some((r) => Math.hypot(r.x - x, r.y - y) < 12);
  for (const c of ROADS) {
    for (let t = 6; t < MAIN_W - 6; t += 6) {
      const h = hash2(c, t, seed + 321);
      if (h > 0.45 || nearCross(t)) continue;
      const lane = hash2(t, c, seed + 322) < 0.5 ? c - 3 : c + 1;
      if (!nearBlock(t, c) && t < RIVER - 3) wreck(t, lane, true);
      if (!nearBlock(c, t) && t < RIVER - 3) wreck(lane, t, false);
    }
  }
  for (const [x0, y0, x1, y1] of [[137, 113, 173, 124], [187, 101, 214, 123], [188, 160, 214, 174]]) {
    for (let y = y0; y <= y1 - 1; y += 4) {
      for (let x = x0; x <= x1 - 2; x += 5) if (hash2(x, y, seed + 331) < 0.55) wreck(x, y, hash2(y, x, seed + 332) < 0.5);
    }
  }
  wreck(102, 13, false);
  wreck(50, 167, false);
  for (const s of CITY_SPAWNS) clearDisc(s.x, s.y, 5);
  for (const e of CITY_EXTRACTS) clearDisc(e.x, e.y, 3);
  for (let y = 2; y < RIVER; y++) {
    for (let x = 2; x < MAIN_W - 2; x++) {
      const i = y * W + x;
      if (keepClear[i] || map.block[i] !== B.NONE || map.floor[i] === F.WATER || map.floor[i] === F.CONCRETE || map.floor[i] === F.ASPHALT) continue;
      const g = green[i];
      const density = g === 1 ? 0.13 : g === 2 ? 0.04 : 0.012;
      const bushy = g === 1 ? 0.1 : g === 2 ? 0.07 : 0.03;
      const r = hash2(x, y, seed + 341);
      if (r < density) map.setBlock(x, y, B.TREE);
      else if (r < density + bushy) map.setBlock(x, y, B.BUSH);
    }
  }
  for (const c of ROADS) {
    for (let t = 4; t < RIVER - 2; t += 7) {
      if (nearCross(t)) continue;
      for (const [x, y] of [[t, c - 4], [t, c + 3], [c - 4, t], [c + 3, t]]) {
        if (inMap(x, y) && map.getBlock(x, y) === B.NONE && hash2(x, y, seed + 351) < 0.35 && !buildings.some((b) => x >= b.x - 2 && x < b.x + b.w + 2 && y >= b.y - 2 && y < b.y + b.h + 2)) map.setBlock(x, y, B.TREE);
      }
    }
  }
  for (let y = 84; y < 126; y++) {
    for (let x = 84; x < 126; x++) {
      const path = (x >= 103 && x <= 106) || (y >= 103 && y <= 106) || Math.hypot(x + 0.5 - 104.5, y + 0.5 - 104.5) < 6;
      const pond = ((x + 0.5 - 115) / 7) ** 2 + ((y + 0.5 - 93) / 5) ** 2;
      if (path) {
        map.setFloor(x, y, F.CONCRETE);
        map.setBlock(x, y, B.NONE);
      } else if (pond < 1) {
        map.setFloor(x, y, F.WATER);
        map.setBlock(x, y, pond < 0.35 ? B.DEEP : B.NONE);
      }
    }
  }
  for (let y = 103; y <= 106; y++) for (let x = 103; x <= 106; x++) if (Math.hypot(x + 0.5 - 104.5, y + 0.5 - 104.5) < 1.6) map.setFloor(x, y, F.WATER);
  landmarks.push({ name: '中央公園', x: 98, y: 116 });
  const sewer = buildSewer(map, SEWER_ORIGIN.x, SEWER_ORIGIN.y, seed);
  const sewerZone = zones.length + 1;
  const holes = MANHOLES.map(([x, y, sx, sy], k) => {
    map.setBlock(x, y, B.MANHOLE_LOCKED);
    map.setBlock(sx, sy, B.NONE);
    const out = addPortal({ kind: 'manhole', x, y, ax: sx + 0.5, ay: sy + 0.5, zone: 0, dir: 'down', label: '下水道', lock: 'sewer' });
    const l = sewer.ladders[k];
    const inn = addPortal({ kind: 'manhole', x: l.x, y: l.y, ax: l.ax, ay: l.ay, zone: sewerZone, dir: 'up', label: '爬上去（市區的街上）', lock: 'sewer' });
    out.link = inn.id;
    inn.link = out.id;
    landmarks.push({ name: '下水道人孔', x: x + 0.5, y: y + 0.5 });
    return out;
  });
  zones.push({ building: 'sewer', label: '城市下水道', floor: 0, x: SEWER_ORIGIN.x, y: SEWER_ORIGIN.y, w: SEWER_W, h: SEWER_H, anchor: { x: holes[0].ax, y: holes[0].ay } });
  buildings.push({ name: 'sewer', label: '城市下水道', x: SEWER_ORIGIN.x, y: SEWER_ORIGIN.y, w: SEWER_W, h: SEWER_H, inside: true });
  for (const r of sewer.rooms) if (r.kind === 'warehouse') buildings.push({ name: 'sewer_warehouse', label: '走私者的倉庫', x: r.x, y: r.y, w: r.w, h: r.h, inside: true });
  const stashes = [];
  const reach = new Uint8Array(W * H);
  const walk = (x, y) => map.inBounds(x, y) && (!map.isSolid(x, y) || map.getBlock(x, y) === B.DOOR);
  const flood = (sx, sy) => {
    const queue = [[sx, sy]];
    reach[sy * W + sx] = 1;
    while (queue.length) {
      const [x, y] = queue.pop();
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (!walk(nx, ny) || reach[ny * W + nx]) continue;
        reach[ny * W + nx] = 1;
        queue.push([nx, ny]);
      }
    }
  };
  flood(8, 8);
  for (let more = true; more; ) {
    more = false;
    for (const p of portals) {
      const q = portals[p.link];
      const [ax, ay, bx, by] = [Math.floor(p.ax), Math.floor(p.ay), Math.floor(q.ax), Math.floor(q.ay)];
      if (reach[ay * W + ax] && !reach[by * W + bx] && walk(bx, by)) {
        flood(bx, by);
        more = true;
      }
    }
  }
  const inside = (x, y) => buildings.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  const cover = new Set([B.WALL, B.ROOF, B.FENCE, B.WRECK, B.TREE]);
  for (let gy = 6; gy < RIVER - 4; gy += 9) {
    for (let gx = 6; gx < MAIN_W - 6; gx += 9) {
      if (hash2(gx, gy, seed + 361) > 0.7) continue;
      const x = gx + Math.floor((hash2(gx, gy, seed + 362) - 0.5) * 9);
      const y = gy + Math.floor((hash2(gx, gy, seed + 363) - 0.5) * 9);
      if (!inMap(x, y) || map.getBlock(x, y) !== B.NONE || !reach[y * W + x] || inside(x, y)) continue;
      const f = map.getFloor(x, y);
      if (f === F.ASPHALT || f === F.WATER || f === F.PLANK) continue;
      if (CITY_SPAWNS.some((s) => Math.hypot(s.x - x, s.y - y) < 8)) continue;
      let walls = 0;
      let open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (cover.has(map.getBlock(x + dx, y + dy))) walls++;
        if (!map.isSolid(x + dx, y + dy)) open++;
      }
      if (walls < 1 || open < 2) continue;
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
  const rng = new Rng((seed ^ 0x51ed270b) >>> 0);
  const npcSpawns = [];
  const add = (type, x, y, extra = {}) => npcSpawns.push({ ...findOpen(x, y), angle: rng.range(-Math.PI, Math.PI), type, ...extra });
  for (const [x, y] of [
    [50, 57], [66, 74], [45, 74], [58, 34],
    [90, 76], [118, 62], [122, 40], [80, 46],
    [40, 98], [54, 98], [68, 102], [44, 112], [64, 124],
    [95, 95], [116, 102], [100, 120], [88, 112],
    [144, 120], [166, 122], [176, 100],
    [42, 146], [60, 147], [50, 162], [66, 176],
    [92, 158], [116, 158], [112, 176],
    [142, 140], [170, 168], [160, 168],
    [188, 48], [212, 60], [200, 74], [188, 112], [198, 124], [188, 132], [192, 186], [196, 34],
    [22, 34], [16, 98], [14, 152], [24, 166],
    [40, 22], [96, 24], [168, 16],
    [40, 184], [96, 192], [160, 196], [190, 196],
  ]) add('scav', x + 0.5, y + 0.5);
  add('scav', 95.5, 76.5, { angle: Math.PI / 2, guard: true, skill: 'strong' });
  add('scav', 41.5, 146.5, { angle: Math.PI / 2, guard: true, skill: 'strong' });
  add('scav', 102.5, 174.5, { angle: Math.PI / 2, guard: true, drops: [{ id: 'key_subway', chance: 0.25 }] });
  add('scav', 136.5, 12.5, { angle: Math.PI / 2, guard: true });
  for (const n of blockNpcs) npcSpawns.push({ ...n, ...findOpen(n.x, n.y), angle: n.angle ?? rng.range(-Math.PI, Math.PI) });
  add('merc', 145.5, 68.5);
  add('merc', 162.5, 70.5);
  add('merc', 154.5, 72.5, { angle: Math.PI / 2, guard: true });
  add('merc', 150.5, 115.5);
  add('merc', 164.5, 114.5, { angle: Math.PI / 2, guard: true });
  add('merc', 94.5, 156.5, { angle: Math.PI / 2, guard: true });
  add('merc', 104.5, 155.5);
  add('merc', 196.5, 66.5);
  add('merc', 206.5, 72.5);
  add('merc', 100.5, 70.5);
  [[96, 98, 3], [200, 58, 2]].forEach(([x, y, n], k) => {
    for (let i = 0; i < n; i++) add('dog', x + (i % 2) * 1.5, y + Math.floor(i / 2) * 1.5, { pack: k + 1 });
  });
  const key = (id, chance) => ({ drops: [{ id, chance }] });
  for (const [type, x, y, extra] of [
    ['scav', 241, 16], ['scav', 233, 20], ['merc', 240, 11, { guard: true }],
    ['merc', 240, 37], ['scav', 245, 50],
    ['commander', 240, 66, { guard: true }], ['elite', 233, 72], ['elite', 245, 78],
    ['elite', 240, 98, { guard: true }], ['elite', 233, 104],
    ['scav', 236, 123, { skill: 'strong', ...key('key_armory', 0.35) }], ['scav', 238, 127],
    ['elite', 235, 142, { guard: true }], ['scav', 240, 146],
    ['scav', 275, 12], ['scav', 270, 17], ['scav', 285, 21],
    ['scav', 275, 40], ['scav', 283, 46],
    ['scav', 275, 64, key('key_pharmacy', 0.15)], ['scav', 282, 70],
    ['scav', 270, 90, key('key_pharmacy', 0.15)], ['scav', 283, 96],
    ['scav', 270, 114], ['scav', 281, 120], ['scav', 275, 134],
    ['patient', 306, 10], ['patient', 308, 15], ['patient', 300, 12], ['patient', 313, 8],
    ['director', 306, 33], ['patient', 300, 40], ['patient', 312, 40], ['patient', 306, 38],
    ['patient', 142, 146], ['patient', 168, 166],
    ['mutant', 308, 98],
    ['zombie', 310, 66, key('key_subway', 0.12)], ['zombie', 307, 80, key('key_subway', 0.12)], ['zombie', 309, 112, key('key_subway', 0.12)], ['zombie', 306, 122, key('key_subway', 0.12)], ['zombie', 310, 130, key('key_subway', 0.12)],
  ]) add(type, x + 0.5, y + 0.5, extra);
  for (const [x, y] of [[105, 105], [55, 55], [160, 150]]) add('sniper', x + 0.5, y + 0.5);
  const route = [[80, 80], [130, 80], [130, 30], [180, 30], [180, 80], [180, 130], [180, 180], [130, 130], [80, 180], [80, 130], [30, 130], [30, 80], [30, 30], [80, 30]];
  add('sniperboss', route[0][0] + 0.5, route[0][1] + 0.5, { route: route.map(([x, y]) => [x + 0.5, y + 0.5]) });
  for (const s of sewer.spawns) add(s.type, s.x, s.y, { angle: s.angle, ...(s.guard ? { guard: true } : {}) });
  for (const m of sewer.monsters) add(m.type, m.x, m.y, m.pack ? { pack: m.pack } : {});
  const s = CITY_SPAWNS[new Rng((seed + 9) >>> 0).int(0, CITY_SPAWNS.length - 1)];
  sandbagNests(map, new Rng((seed + 777) >>> 0), 40, [...CITY_SPAWNS, ...CITY_EXTRACTS], npcSpawns, MAIN_W);
  sandbagsNearEnemies(map, new Rng((seed + 779) >>> 0), npcSpawns, [...CITY_SPAWNS, ...CITY_EXTRACTS], MAIN_W, (n) => ENEMIES[n.type ?? 'scav']?.human === true && !ENEMIES[n.type ?? 'scav'].sniper);
  return { map, spawn: findOpen(s.x, s.y), npcSpawns, buildings, landmarks, stashes, locks, shells, zones, portals, breaker: sewer.breaker };
}
