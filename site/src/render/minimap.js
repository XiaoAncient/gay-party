import { F, B } from '../sim/tiles.js';
import { extractStatus, extractDefs } from '../sim/raid.js';
import { zoneOf, outsidePos, inSewer } from '../sim/zones.js';
import { lightOf } from '../sim/light.js';
import { sewerPowered } from '../sim/power.js';
import { nextPortal } from '../sim/portals.js';
import { PING_STYLE } from './pings.js';
import { PLAYER_COLORS, colorOf } from '../data/players.js';
const PX = 2;
const BLIND_R = 4;
const FLOOR_COLOR = {
  [F.GRASS]: [38, 52, 34],
  [F.DIRT]: [74, 62, 44],
  [F.GRAVEL]: [96, 92, 84],
  [F.WOOD]: [96, 78, 58],
  [F.CONCRETE]: [88, 91, 90],
  [F.WATER]: [40, 70, 84],
  [F.RAIL]: [84, 80, 74],
  [F.PLANK]: [112, 90, 62],
  [F.ASPHALT]: [52, 54, 58],
};
const BLOCK_COLOR = {
  [B.WALL]: [196, 184, 150],
  [B.WINDOW]: [150, 180, 190],
  [B.DOOR]: [150, 120, 80],
  [B.DOOR_OPEN]: [150, 120, 80],
  [B.LOCKED]: [120, 124, 130],
  [B.CAVE]: [70, 70, 74],
  [B.TREE]: [24, 34, 22],
  [B.ROCK]: [100, 100, 104],
  [B.FENCE]: [120, 110, 90],
  [B.DEEP]: [22, 44, 58],
  [B.BARRIER]: [160, 140, 96],
  [B.BARRIER_DMG]: [140, 120, 84],
  [B.WRECK]: [130, 82, 60],
  [B.ROOF]: [120, 116, 108],
  [B.VOID]: [8, 9, 10],
  [B.ENTRANCE]: [210, 170, 90],
  [B.STAIRS]: [170, 160, 130],
  [B.MANHOLE]: [150, 170, 120],
  [B.MANHOLE_LOCKED]: [120, 110, 100],
  [B.RELOADER]: [200, 150, 70],
  ...Object.fromEntries(Array.from({ length: 7 }, (_, n) => [B.BOARDS_0 + n, [150 - n * 6, 120 + n * 6, 80]])),
  [B.BUYDOOR]: [200, 70, 50],
  [B.WALLBUY]: [230, 226, 210],
  [B.MYSTERYBOX]: [120, 200, 255],
  [B.BED]: [170, 168, 160],
  [B.PERK]: [230, 120, 200],
  [B.AMMOBOX]: [140, 170, 90],
  [B.PAP]: [170, 110, 230],
  [B.TURRETBOX]: [110, 150, 120],
  [B.FLAMEBOX]: [190, 110, 70],
  [B.TRAP]: [230, 180, 60],
  [B.VAULT]: [200, 205, 215],
  [B.HSAFE]: [180, 185, 195],
  [B.HSAFE_OPEN]: [90, 95, 100],
  [B.DISPLAY]: [120, 210, 240],
  [B.DISPLAY_BROKEN]: [90, 110, 120],
  [B.CARDDOOR]: [220, 90, 70],
  [B.VAN]: [90, 170, 255],
  [B.CONSOLE]: [120, 200, 220],
  [B.SHELF]: [230, 200, 110],
  [B.SHELF_EMPTY]: [110, 90, 60],
  [B.ARMORED]: [200, 170, 70],
  [B.TRUCKDOOR]: [240, 210, 90],
  [B.TRUCKDOOR_OPEN]: [100, 90, 60],
  [B.LOCKER]: [150, 200, 170],
  [B.LOCKER_OPEN]: [70, 90, 80],
  [B.GUNRACK]: [200, 150, 90],
  [B.GUNRACK_EMPTY]: [90, 80, 70],
  [B.RECORDS]: [120, 220, 150],
  [B.PLANTER]: [90, 130, 80],
  [B.DUMPSTER]: [50, 90, 60],
  [B.TELLER]: [200, 196, 186],
  [B.WINDOW_BROKEN]: [110, 130, 136],
};
const STATE_COLOR = { open: '#5adc78', soon: '#e8c84a' };
const INTEL_COLOR = { safe: '#f4d03f', gunbox: '#e8743a', stash: '#c9a0ff' };
export class Minimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.base = null;
  }
  setWorld(world) {
    const map = world.map;
    const c = document.createElement('canvas');
    c.width = map.w;
    c.height = map.h;
    const g = c.getContext('2d');
    const img = g.createImageData(map.w, map.h);
    for (let i = 0; i < map.w * map.h; i++) {
      const col = BLOCK_COLOR[map.block[i]] ?? FLOOR_COLOR[map.floor[i]] ?? [30, 30, 30];
      img.data[i * 4] = col[0];
      img.data[i * 4 + 1] = col[1];
      img.data[i * 4 + 2] = col[2];
      img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    this.base = c;
    this.baseCtx = g;
    map.miniChanges.length = 0;
  }
  repaint(map) {
    if (!this.baseCtx || !map.miniChanges.length) return;
    for (const i of map.miniChanges) {
      const col = BLOCK_COLOR[map.block[i]] ?? FLOOR_COLOR[map.floor[i]] ?? [30, 30, 30];
      this.baseCtx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      this.baseCtx.fillRect(i % map.w, Math.floor(i / map.w), 1, 1);
    }
    map.miniChanges.length = 0;
  }
  draw(world, pings = []) {
    if (!this.base) return;
    this.repaint(world.map);
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const p = world.viewer ?? world.player;
    const vw = W / PX;
    const vh = H / PX;
    const sx = p.x - vw / 2;
    const sy = p.y - vh / 2;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0b0d0c';
    ctx.fillRect(0, 0, W, H);
    const blind = !world.viewer && inSewer(world, p.x, p.y) && !sewerPowered(world) && lightOf(p) === 'dark';
    if (blind) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, BLIND_R * PX, 0, Math.PI * 2);
      ctx.clip();
    }
    ctx.drawImage(this.base, sx, sy, vw, vh, 0, 0, W, H);
    if (blind) ctx.restore();
    const pz = zoneOf(world, p.x, p.y);
    const pa = pz ? outsidePos(world, p.x, p.y) : p;
    const nav = (x, y) => {
      const z = zoneOf(world, x, y);
      if (z === pz) return { x, y };
      if (pz && z && world.zones[pz - 1].building === world.zones[z - 1].building) {
        const hop = nextPortal(world, pz, z);
        if (hop) return { x: hop.ax, y: hop.ay };
      }
      const o = outsidePos(world, x, y);
      return { x: o.x - pa.x + p.x, y: o.y - pa.y + p.y };
    };
    ctx.fillStyle = 'rgba(8,10,12,0.25)';
    ctx.fillRect(0, 0, W, H);
    if (world.intel > 0) {
      for (const c of world.containers) {
        const color = INTEL_COLOR[c.kind];
        if (!color || (c.kind !== 'safe' && world.intel < 2)) continue;
        const x = Math.round((c.x - sx) * PX);
        const y = Math.round((c.y - sy) * PX);
        if (x < 2 || y < 2 || x > W - 2 || y > H - 2) continue;
        ctx.fillStyle = '#000';
        ctx.fillRect(x - 2, y - 2, 5, 5);
        ctx.fillStyle = color;
        ctx.fillRect(x - 1, y - 1, 3, 3);
      }
    }
    const bb = world.zm?.bossBar;
    if (bb && !bb.hidden) {
      const x = Math.max(4, Math.min(W - 4, (bb.x - sx) * PX));
      const y = Math.max(4, Math.min(H - 4, (bb.y - sy) * PX));
      const on = Math.floor(performance.now() / 300) % 2 === 0;
      ctx.fillStyle = '#000';
      ctx.fillRect(Math.round(x) - 4, Math.round(y) - 4, 8, 8);
      ctx.fillStyle = on ? '#ff3a2a' : '#a01a12';
      ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
    }
    const lamp = world.zm?.ot?.lamp;
    if (lamp) {
      const x = Math.max(3, Math.min(W - 3, (lamp.x - sx) * PX));
      const y = Math.max(3, Math.min(H - 3, (lamp.y - sy) * PX));
      ctx.fillStyle = '#000';
      ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
      ctx.fillStyle = Math.floor(performance.now() / 250) % 2 ? '#fff6b0' : '#ffd84a';
      ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
    }
    for (const m of world.mates ?? []) {
      const q = nav(m.x, m.y);
      const x = Math.max(3, Math.min(W - 3, (q.x - sx) * PX));
      const y = Math.max(3, Math.min(H - 3, (q.y - sy) * PX));
      ctx.fillStyle = '#000';
      ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
      ctx.fillStyle = m.down ? (Math.floor(performance.now() / 250) % 2 ? '#ffffff' : '#ff3a2a') : PLAYER_COLORS[colorOf((world.team ?? []).find((t) => t.id === m.id)?.color ?? world.byId?.get(m.id)?.color, 1)].css;
      ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
    }
    extractDefs(world).forEach((e, i) => {
      const s = extractStatus(world, i);
      const color = STATE_COLOR[s.state];
      if (!color) return;
      const q = nav(e.x, e.y);
      const x = (q.x - sx) * PX;
      const y = (q.y - sy) * PX;
      const m = 7;
      if (x >= m && y >= m && x <= W - m && y <= H - m) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.round(x), Math.round(y), Math.max(3, e.radius * PX), 0, Math.PI * 2);
        ctx.stroke();
        this.label(e.id, Math.round(x), Math.round(y) - 8, color);
        return;
      }
      const cx = W / 2;
      const cy = H / 2;
      const dx = x - cx;
      const dy = y - cy;
      const k = Math.min(dx !== 0 ? (W / 2 - m) / Math.abs(dx) : Infinity, dy !== 0 ? (H / 2 - m) / Math.abs(dy) : Infinity);
      const ax = cx + dx * k;
      const ay = cy + dy * k;
      const a = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(Math.round(ax), Math.round(ay));
      ctx.rotate(a);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(-4, -4);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      this.label(e.id, Math.round(ax - Math.cos(a) * 11), Math.round(ay - Math.sin(a) * 9) + 3, color);
    });
    if (world.hs || world.zm) for (const e of world.entities) {
      if (!e.marked || e.dead) continue;
      const g = nav(e.x, e.y);
      const x = Math.round(Math.max(2, Math.min(W - 2, (g.x - sx) * PX)));
      const y = Math.round(Math.max(2, Math.min(H - 2, (g.y - sy) * PX)));
      ctx.fillStyle = '#000';
      ctx.fillRect(x - 2, y - 2, 5, 5);
      ctx.fillStyle = '#ff4632';
      ctx.fillRect(x - 1, y - 1, 3, 3);
    }
    for (const q of pings) {
      const st = PING_STYLE[q.k];
      if (!st) continue;
      const g = nav(q.x, q.y);
      const x = Math.round(Math.max(3, Math.min(W - 3, (g.x - sx) * PX)));
      const y = Math.round(Math.max(3, Math.min(H - 3, (g.y - sy) * PX)));
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(p.angle);
    ctx.fillStyle = '#f4efe0';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(-3.5, -3.5);
    ctx.lineTo(-3.5, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  label(text, x, y, color) {
    const ctx = this.ctx;
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.9)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
}
