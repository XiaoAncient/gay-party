import { F, B } from '../../src/sim/tiles.js';
import { ENEMIES } from '../../src/data/enemies.js';
import { Minimap } from '../../src/render/minimap.js';
import { streetPos } from './fstack.js';
import { MAIN_W } from './fcity.js';
const TREES = [58, 74, 46];
const FLOOR = {
  [F.GRASS]: [84, 102, 62],
  [F.DIRT]: [134, 108, 76],
  [F.GRAVEL]: [158, 150, 126],
  [F.WOOD]: [196, 164, 112],
  [F.CONCRETE]: [178, 172, 150],
  [F.WATER]: [84, 128, 146],
  [F.RAIL]: [120, 110, 96],
  [F.PLANK]: [196, 164, 112],
  [F.ASPHALT]: [112, 110, 102],
};
const INK = [21, 20, 15];
const BLOCK = {
  [B.WALL]: INK, [B.CAVE]: INK, [B.FENCE]: INK, [B.ROOF]: INK, [B.VOID]: INK,
  [B.WINDOW]: [132, 172, 184],
  [B.DOOR]: [224, 182, 76], [B.DOOR_OPEN]: [224, 182, 76], [B.LOCKED]: [184, 84, 58],
  [B.TREE]: TREES,
  [B.ROCK]: [140, 138, 126],
  [B.DEEP]: [52, 88, 108],
  [B.BARRIER]: [204, 176, 104], [B.BARRIER_DMG]: [204, 176, 104],
  [B.WRECK]: [160, 92, 62],
  [B.ENTRANCE]: [224, 182, 76], [B.STAIRS]: [224, 182, 76], [B.MANHOLE]: [230, 226, 200], [B.MANHOLE_LOCKED]: [184, 84, 58],
  ...Object.fromEntries(Array.from({ length: 7 }, (_, n) => [B.BOARDS_0 + n, [206 - n * 8, 84 + n * 13, 56 + n * 4]])),
  [B.BUYDOOR]: [214, 74, 54], [B.WALLBUY]: [240, 234, 214], [B.MYSTERYBOX]: [96, 176, 232], [B.AMMOBOX]: [150, 176, 84],
  [B.PERK]: [178, 118, 160], [B.PAP]: [150, 118, 190], [B.TURRETBOX]: [112, 142, 118], [B.FLAMEBOX]: [178, 112, 76], [B.TRAP]: [204, 164, 72],
  [B.BREAKER]: [214, 74, 54], [B.BREAKER_ON]: [96, 200, 110],
};
export const tileColor = (map, i) => BLOCK[map.block[i]] ?? FLOOR[map.floor[i]] ?? INK;
export class InkMap extends Minimap {
  setWorld(world) {
    super.setWorld(world);
    const { map } = world;
    const img = this.baseCtx.createImageData(map.w, map.h);
    for (let i = 0; i < map.w * map.h; i++) img.data.set([...tileColor(map, i), 255], i * 4);
    this.baseCtx.putImageData(img, 0, 0);
  }
  repaint(map) {
    for (const i of map.miniChanges) {
      this.baseCtx.fillStyle = `rgb(${tileColor(map, i)})`;
      this.baseCtx.fillRect(i % map.w, Math.floor(i / map.w), 1, 1);
    }
    map.miniChanges.length = 0;
  }
}
const NAMES = {
  house: '民宅', cabin: '小屋', hunter: '獵人小屋', warehouse: '倉庫', visitor: '遊客中心', busstop: '公車亭', station: '林場車站', freightcar: '貨車車廂', sawmill: '製材所', school: '廢棄分校',
  shrine: '霧神祠', sanatorium: '療養院', radar: '氣象雷達站', cablecar: '流籠站', checkpoint: '檢查哨', marshhut: '沼澤破屋', marshruin: '觀測站廢墟', camp: '露營地', quarry: '採石場',
  lumbercamp: '伐木營地', tower: '通訊塔', mine: '廢棄礦坑', bunker: '炸藥庫', graveyard: '墓園', lookout: '瞭望台', loggerhut: '伐木工寮',
};
const MINOR = new Set(['roadblock', 'house', 'cabin', 'shed']);
export function drawMap(canvas, world) {
  const map = world.zoneGrid ? { ...world.map, w: MAIN_W, block: null } : world.map;
  const out = (e) => (world.zoneGrid ? streetPos(world, e.x, e.y) : e);
  const S = 4;
  canvas.width = map.w * S;
  canvas.height = map.h * S;
  const g = canvas.getContext('2d');
  const base = Object.assign(document.createElement('canvas'), { width: map.w, height: map.h });
  const b = base.getContext('2d');
  const img = b.createImageData(map.w, map.h);
  for (let i = 0; i < map.w * map.h; i++) img.data.set([...tileColor(world.map, (i % map.w) + Math.floor(i / map.w) * world.map.w), 255], i * 4);
  b.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = false;
  g.drawImage(base, 0, 0, canvas.width, canvas.height);
  const used = [];
  const text = (s, x, y, color, size, must = false) => {
    g.font = `900 ${size}px Ink, 'Microsoft JhengHei', sans-serif`;
    const w = g.measureText(s).width;
    const X = Math.max(w / 2 + 6, Math.min(canvas.width - w / 2 - 6, x * S));
    let Y = Math.max(size, Math.min(canvas.height - size, y * S));
    const hit = () => used.some((q) => Math.abs(q[0] - X) < (q[2] + w) / 2 + 4 && Math.abs(q[1] - Y) < (q[3] + size) / 2 + 3);
    for (let k = 0; k < 3 && hit(); k++) Y += size + 4;
    if (hit() && !must) return;
    used.push([X, Y, w, size]);
    Object.assign(g, { textAlign: 'center', textBaseline: 'middle', lineJoin: 'round', lineWidth: size * 0.34, strokeStyle: '#15140f', fillStyle: color });
    g.strokeText(s, X, Y);
    g.fillText(s, X, Y);
  };
  for (const q of world.mapDef.extracts) {
    const e = { ...q, ...out(q) };
    g.beginPath();
    g.arc(e.x * S, e.y * S, Math.max(e.radius * S, 13), 0, Math.PI * 2);
    Object.assign(g, { fillStyle: '#7af098', strokeStyle: '#15140f', lineWidth: 5 });
    g.fill();
    g.stroke();
    text(`${e.id} ${e.name}`, e.x, e.y + (e.y > map.h - 14 ? -7.5 : 7.5), '#a8f5ba', 24, true);
  }
  for (const boss of world.entities.filter((e) => e.kind === 'npc' && ENEMIES[e.type]?.boss)) text(`Boss ${ENEMIES[boss.type].name}`, out(boss).x, out(boss).y - 6, '#ff8a6a', 22, true);
  for (const m of world.landmarks) text(m.name, m.x, m.y, '#bfe0ec', 20);
  const once = new Set(world.landmarks.map((m) => m.name));
  for (const h of world.buildings.filter((b) => !b.inside).sort((p, q) => q.w * q.h - p.w * p.h)) {
    const n = world.mapDef.id === 'forest' ? NAMES[h.name] : MINOR.has(h.name) ? '' : h.label;
    if (!n || once.has(n)) continue;
    once.add(n);
    text(n, h.x + h.w / 2, h.y + h.h / 2, '#fff6da', 20);
  }
}
