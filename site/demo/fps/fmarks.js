
import { Pings, PING_STYLE } from '../../src/render/pings.js';
import { WHEEL_DIRS } from '../../src/input.js';
import { NUMBERS, PING_UI } from './fdata.js';
import { eyeOf } from './fsim.js';
import { rayWorld } from './fray.js';
import { basis } from './fshape.js';
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, set = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(set)) el.setAttribute(k, v);
  return el;
};
export function project(q, v) {
  const B = basis(v.yaw, v.pitch, v.roll);
  const d = [q.x - v.eye[0], q.z - v.eye[1], q.y - v.eye[2]];
  const dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  const [r, u, f] = [dot(B.r), dot(B.u), dot(B.f)];
  const k = v.w / 2 / Math.tan((v.fov * Math.PI) / 360) / Math.max(0.05, Math.abs(f));
  return { x: v.w / 2 + r * k, y: v.h / 2 - u * k, front: f > 0.05, side: Math.atan2(u, r) };
}
export function edgeOf(at, v, m) {
  if (at.front && at.x > m && at.x < v.w - m && at.y > m && at.y < v.h - m) return null;
  let dx = at.x - v.w / 2;
  const dy = at.front ? at.y - v.h / 2 : v.h * 0.2;
  if (!at.front) dx = Math.sign(dx || 1) * v.w;
  const k = Math.min((v.w / 2 - m) / Math.max(1, Math.abs(dx)), (v.h / 2 - m) / Math.max(1, Math.abs(dy)));
  return { x: v.w / 2 + dx * k, y: v.h / 2 + dy * k, off: Math.atan2(dy, dx) };
}
export function pointAt(w, dir) {
  const from = eyeOf(w.player);
  const t = rayWorld(w, from, dir, PING_UI.far, 'sight')?.t ?? PING_UI.far;
  return { x: from.x + dir.x * t, y: from.y + dir.y * t };
}
export function choiceOf(dx, dy) {
  if (Math.hypot(dx, dy) < PING_UI.dead) return 'spot';
  return WHEEL_DIRS[((Math.round(Math.atan2(dy, dx) / (Math.PI / 2)) % 4) + 4) % 4];
}
const ICON = {
  spot: 'M -5 -4 L 5 -4 L 0 5 Z',
  help: 'M -2 -6 L 2 -6 L 2 -2 L 6 -2 L 6 2 L 2 2 L 2 6 L -2 6 L -2 2 L -6 2 L -6 -2 L -2 -2 Z',
  warn: 'M -2 -7 L 2 -7 L 1.4 2 L -1.4 2 Z M -2 4 L 2 4 L 2 7 L -2 7 Z',
  loot: 'M 0 -7 L 5 0 L 0 7 L -5 0 Z',
  ask: 'M -4 -3 A 4 4 0 1 1 1.4 0.6 L 1.4 2.4 L -1.4 2.4 L -1.4 -1.4 A 1.5 1.5 0 1 0 -1.4 -3 Z M -1.6 4 L 1.6 4 L 1.6 7 L -1.6 7 Z',
};
function badge(k) {
  const g = svg('g', { class: 'badge' });
  g.append(svg('circle', { r: 12, fill: PING_STYLE[k].color }), svg('path', { d: ICON[k] }));
  return g;
}
export class Marks extends Pings {
  constructor(root, wheel) {
    super();
    if (!root) return;
    this.root = root;
    this.wheel = wheel;
    wheel.style.display = 'none';
    this.els = new Map();
    const spots = { spot: [0, 0], warn: [1, 0], help: [0, 1], ask: [-1, 0], loot: [0, -1] };
    wheel.append(svg('circle', { r: 92, class: 'plate' }));
    this.spots = Object.entries(spots).map(([k, [x, y]]) => {
      const g = svg('g', { transform: `translate(${x * 56} ${y * 56})` });
      const text = svg('text', { y: 28, fill: PING_STYLE[k].color });
      text.textContent = PING_STYLE[k].label;
      g.append(badge(k), text);
      wheel.append(g);
      return [k, g];
    });
  }
  show(p, v, hold, dt, from = (q) => q) {
    super.update(dt);
    this.wheel.style.display = hold?.open ? '' : 'none';
    if (hold?.open) {
      const sel = choiceOf(hold.dx, hold.dy);
      for (const [k, g] of this.spots) g.setAttribute('class', k === sel ? 'on' : '');
    }
    for (const [q, g] of this.els) if (!this.list.includes(q)) {
      g.remove();
      this.els.delete(q);
    }
    for (const q of this.list) {
      let g = this.els.get(q);
      if (!g) {
        g = svg('g');
        g.append(svg('path', { class: 'stick', d: 'M 0 0 L 0 -26', stroke: PING_STYLE[q.k].color }), svg('path', { class: 'tip', d: 'M 24 0 L 15 -7 L 15 7 Z', fill: PING_STYLE[q.k].color }), badge(q.k), svg('text', { fill: PING_STYLE[q.k].color }));
        this.root.append(g);
        this.els.set(q, g);
      }
      const [stick, tip, plate, text] = g.children;
      const o = from({ x: q.x, y: q.y, z: 0.1 });
      const dist = Math.round(Math.hypot(o.x - p.x, o.y - p.y));
      const at = project(o, v);
      const edge = edgeOf(at, v, 44);
      const seen = !edge;
      const { x, y } = edge ?? at;
      if (edge) tip.setAttribute('transform', `rotate(${((edge.off * 180) / Math.PI).toFixed(1)})`);
      stick.style.display = seen ? '' : 'none';
      tip.style.display = seen ? 'none' : '';
      const blink = (q.k === 'warn' || q.k === 'help') && q.age < 2 && Math.floor(q.age * 6) % 2 === 1;
      plate.setAttribute('transform', `translate(0 ${seen ? -38 : 0}) scale(${blink ? 1.2 : 1})`);
      text.setAttribute('y', seen ? 18 : 30);
      const s = seen ? `${PING_STYLE[q.k].text} ${dist} m` : `${dist} m`;
      if (text.textContent !== s) text.textContent = s;
      g.style.opacity = Math.max(0, Math.min(1, (q.life - q.age) / 1.5));
      g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    }
  }
}
export class Numbers {
  constructor(root) {
    this.list = [];
    this.pool = Array.from({ length: root ? NUMBERS.max : 0 }, () => {
      const el = document.createElement('i');
      el.style.display = 'none';
      root.append(el);
      return el;
    });
  }
  reset() {
    this.list = [];
  }
  add(e) {
    if (e.type !== 'hit' || !e.mine || e.fire || !Number.isFinite(e.dmg)) return;
    const head = Boolean(e.head && !e.bounced);
    const same = this.list.find((n) => n.id === e.id && n.age < NUMBERS.join);
    if (same) {
      same.dmg += e.dmg;
      same.head ||= head;
      same.crit ||= Boolean(e.crit);
      same.bounced &&= Boolean(e.bounced);
      same.age = 0;
      return;
    }
    this.list.push({ id: e.id, x: e.x, y: e.y, z: e.z + 0.25, off: (Math.random() - 0.5) * 30, dmg: e.dmg, head, crit: Boolean(e.crit), bounced: Boolean(e.bounced), age: 0, life: e.crit ? NUMBERS.crit : NUMBERS.life });
    if (this.list.length > NUMBERS.max) this.list.shift();
  }
  show(v, dt, from = (q) => q) {
    for (const n of this.list) n.age += dt;
    this.list = this.list.filter((n) => n.age < n.life);
    this.pool.forEach((el, i) => {
      const n = this.list[i];
      const at = n && project(from(n), v);
      const on = Boolean(at?.front);
      if (el.on !== on) el.style.display = (el.on = on) ? '' : 'none';
      if (!on) return;
      const t = n.age / n.life;
      const s = String(Math.round(n.dmg));
      if (el.textContent !== s) el.textContent = s;
      el.className = n.bounced ? 'off' : n.crit ? 'crit' : n.head ? 'head' : '';
      el.style.opacity = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      el.style.transform = `translate(${(at.x + n.off).toFixed(1)}px, ${(at.y - t * NUMBERS.up).toFixed(1)}px) translate(-50%, -50%)`;
    });
  }
}
