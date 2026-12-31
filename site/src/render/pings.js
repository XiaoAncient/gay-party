import { VIEW_W, VIEW_H, TILE } from '../config.js';
import { cleanName } from '../net/protocol.js';
export const PING_STYLE = {
  spot: { color: '#ffd24a', label: '標記', text: '這裡', life: 12 },
  ask: { color: '#7ac8ff', label: '什麼？', text: '這是什麼？', life: 12 },
  help: { color: '#7af098', label: '支援', text: '需要支援！', life: 15 },
  warn: { color: '#ff5a3a', label: '小心', text: '小心！', life: 12 },
  loot: { color: '#d9a0ff', label: '有東西', text: '有好東西', life: 15 },
};
const PER_PLAYER = 3;
const FADE = 1.5;
const TAU = Math.PI * 2;
export class Pings {
  constructor() {
    this.list = [];
  }
  reset() {
    this.list = [];
  }
  handle(events, world) {
    for (const ev of events) {
      if (ev.type !== 'ping' || !Object.hasOwn(PING_STYLE, ev.k)) continue;
      const same = this.list.find((q) => q.id === ev.id && Math.hypot(q.x - ev.x, q.y - ev.y) < 1.2);
      if (same) this.list.splice(this.list.indexOf(same), 1);
      if (same && same.k === ev.k) continue;
      const own = this.list.filter((q) => q.id === ev.id);
      if (own.length >= PER_PLAYER) this.list.splice(this.list.indexOf(own[0]), 1);
      const mine = ev.id === world.player.id;
      this.list.push({ id: ev.id, k: ev.k, x: ev.x, y: ev.y, name: mine ? '' : cleanName(ev.name), age: 0, life: PING_STYLE[ev.k].life });
    }
    if (this.list.length > 24) this.list.splice(0, this.list.length - 24);
  }
  update(dt) {
    for (const q of this.list) q.age += dt;
    this.list = this.list.filter((q) => q.age < q.life);
  }
  draw(ctx, ox, oy, p) {
    if (!this.list.length) return;
    ctx.save();
    for (const q of this.list) {
      const st = PING_STYLE[q.k];
      const left = q.life - q.age;
      ctx.globalAlpha = left < FADE ? Math.max(0, left / FADE) : 1;
      const dist = Math.round(Math.hypot(q.x - p.x, q.y - p.y));
      const x = q.x * TILE - ox;
      const y = q.y * TILE - oy;
      const m = 14;
      if (x >= m && y >= 26 && x <= VIEW_W - m && y <= VIEW_H - m) {
        if (q.age < 1.2) {
          const t = q.age / 1.2;
          ctx.strokeStyle = st.color;
          ctx.globalAlpha *= 1 - t;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(x, y, 4 + t * 14, (4 + t * 14) * 0.6, 0, 0, TAU);
          ctx.stroke();
          ctx.globalAlpha = left < FADE ? Math.max(0, left / FADE) : 1;
        }
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.beginPath();
        ctx.ellipse(x, y, 4, 2.4, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = st.color;
        ctx.fillRect(Math.round(x) - 1, Math.round(y) - 3, 1, 1);
        ctx.fillRect(Math.round(x), Math.round(y) - 13, 1, 13);
        const blink = (q.k === 'warn' || q.k === 'help') && q.age < 2 && Math.floor(q.age * 6) % 2 === 1;
        this.badge(ctx, Math.round(x), Math.round(y) - 19, q.k, blink ? 7 : 6);
        this.label(ctx, `${q.name ? `${q.name}：` : ''}${st.text} ${dist}m`, Math.round(x), Math.round(y) + 8, st.color);
      } else {
        const cx = VIEW_W / 2;
        const cy = VIEW_H / 2;
        const dx = x - cx;
        const dy = y - cy;
        const k = Math.min(dx ? (VIEW_W / 2 - m) / Math.abs(dx) : Infinity, dy ? (VIEW_H / 2 - m - 6) / Math.abs(dy) : Infinity);
        const ex = Math.round(cx + dx * k);
        const ey = Math.round(cy + dy * k);
        const a = Math.atan2(dy, dx);
        ctx.fillStyle = st.color;
        ctx.beginPath();
        ctx.moveTo(ex + Math.cos(a) * 11, ey + Math.sin(a) * 11);
        ctx.lineTo(ex + Math.cos(a + 0.5) * 7, ey + Math.sin(a + 0.5) * 7);
        ctx.lineTo(ex + Math.cos(a - 0.5) * 7, ey + Math.sin(a - 0.5) * 7);
        ctx.closePath();
        ctx.fill();
        this.badge(ctx, ex, ey, q.k, 6);
        this.label(ctx, `${dist}m`, ex - Math.round(Math.cos(a) * 4), ey + (dy > 0 ? -12 : 12), st.color);
      }
    }
    ctx.restore();
  }
  badge(ctx, x, y, k, r) {
    const st = PING_STYLE[k];
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(x, y, r + 1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = st.color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#16120c';
    if (k === 'spot') {
      ctx.beginPath();
      ctx.moveTo(x - 3, y - 2);
      ctx.lineTo(x + 3, y - 2);
      ctx.lineTo(x, y + 3);
      ctx.closePath();
      ctx.fill();
    } else if (k === 'help') {
      ctx.fillRect(x - 3, y - 1, 7, 2);
      ctx.fillRect(x - 1, y - 3, 2, 7);
    } else if (k === 'warn') {
      ctx.fillRect(x - 1, y - 4, 2, 5);
      ctx.fillRect(x - 1, y + 2, 2, 2);
    } else if (k === 'loot') {
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x + 3, y);
      ctx.lineTo(x, y + 4);
      ctx.lineTo(x - 3, y);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', x, y + 0.5);
    }
  }
  label(ctx, text, x, y, color) {
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  drawWheel(ctx, w) {
    if (!w) return;
    const R = 24;
    const spots = { spot: [0, 0], warn: [R, 0], help: [0, R], ask: [-R, 0], loot: [0, -R] };
    ctx.save();
    ctx.fillStyle = 'rgba(10,12,14,0.55)';
    ctx.beginPath();
    ctx.arc(w.x, w.y, R + 14, 0, TAU);
    ctx.fill();
    for (const [k, [dx, dy]] of Object.entries(spots)) {
      const sel = w.sel === k;
      const x = Math.round(w.x + dx);
      const y = Math.round(w.y + dy);
      ctx.globalAlpha = sel ? 1 : 0.6;
      if (sel) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, TAU);
        ctx.stroke();
      }
      this.badge(ctx, x, y, k, sel ? 7 : 6);
      const ly = dy < 0 ? y - 13 : dy > 0 ? y + 13 : y + 12;
      if (sel || k !== 'spot') this.label(ctx, PING_STYLE[k].label, x, ly, PING_STYLE[k].color);
    }
    ctx.restore();
  }
}
