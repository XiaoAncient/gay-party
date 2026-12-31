
import { canHear, playerHearMul } from '../../src/sim/noise.js';
import { RIPPLE } from './fdata.js';
import { rayWorld } from './fray.js';
import { eyeOf, lampOf } from './fsim.js';
const NS = 'http://www.w3.org/2000/svg';
export function inSight(w, x, y, yaw, fov) {
  const p = w.player;
  const d = Math.hypot(x - p.x, y - p.y);
  if (d < 1) return true;
  const a = Math.atan2(y - p.y, x - p.x) - yaw;
  if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > (fov * Math.PI) / 360 || d > lampOf(p, w).range) return false;
  const from = eyeOf(p);
  const to = { x: x - from.x, y: y - from.y, z: 1.2 - from.z };
  const l = Math.hypot(to.x, to.y, to.z);
  return !rayWorld(w, from, { x: to.x / l, y: to.y / l, z: to.z / l }, l - 0.4, 'sight');
}
export function rippleOf(w, n, yaw, fov, rand = Math.random) {
  const p = w.player;
  if (n.me || p.dead || w.safehouse || !canHear(w, { ...n, radius: n.r }, p.x, p.y, playerHearMul(n.kind)) || (!n.dz && inSight(w, n.x, n.y, yaw, fov))) return null;
  const off = Math.hypot(n.x - p.x, n.y - p.y) * RIPPLE.fuzz;
  return { x: n.x + (rand() * 2 - 1) * off, y: n.y + (rand() * 2 - 1) * off, kind: n.kind, dz: n.dz ?? 0, age: 0, life: n.kind === 'step' ? RIPPLE.step : RIPPLE.life };
}
export function placeOf(p, r, view) {
  const a = Math.atan2(r.y - p.y, r.x - p.x) - view.yaw;
  const s = Math.sin(a);
  const c = Math.cos(a);
  const f = view.w / 2 / Math.tan((view.fov * Math.PI) / 360);
  const d = Math.max(0.5, Math.hypot(r.x - p.x, r.y - p.y));
  const up = Math.atan2(RIPPLE.height + (r.dz ?? 0) - p.eye - (p.lift ?? 0), d) - view.pitch;
  const x = view.w / 2 + (s / c) * f;
  const y = view.h / 2 - Math.tan(up) * f;
  if (c > 0.05 && Math.abs(x - view.w / 2) < view.w / 2 - RIPPLE.edge && Math.abs(up) < 1.4) return { x, y: Math.max(RIPPLE.edge, Math.min(view.h - RIPPLE.edge, y)), out: false, a: 0 };
  return { x: view.w / 2 + s * (view.w / 2 - RIPPLE.edge), y: view.h / 2 - c * (view.h / 2 - RIPPLE.edge), out: true, a };
}
export class Ripples {
  constructor(svg) {
    this.list = [];
    this.pool = Array.from({ length: svg ? RIPPLE.max : 0 }, () => {
      const g = document.createElementNS(NS, 'g');
      const ring = document.createElementNS(NS, 'circle');
      const tri = document.createElementNS(NS, 'path');
      tri.setAttribute('d', 'M 0 -13 L 9 7 L 0 3 L -9 7 Z');
      g.append(ring, tri);
      svg.append(g);
      return g;
    });
  }
  reset() {
    this.list.length = 0;
  }
  hear(w, n, yaw, fov) {
    const r = rippleOf(w, n, yaw, fov);
    if (r) this.list.push(r);
    if (this.list.length > RIPPLE.max) this.list.shift();
  }
  update(p, view, dt) {
    for (const r of this.list) r.age += dt;
    this.list = this.list.filter((r) => r.age < r.life);
    this.pool.forEach((g, i) => {
      const r = this.list[i];
      g.style.display = r ? '' : 'none';
      if (!r) return;
      const t = r.age / r.life;
      const at = placeOf(p, r, view);
      g.style.color = RIPPLE.color[r.kind] ?? RIPPLE.color.step;
      g.style.opacity = (1 - t) * 0.85;
      g.setAttribute('transform', `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${((at.a * 180) / Math.PI).toFixed(1)})`);
      g.children[0].style.display = at.out ? 'none' : '';
      g.children[1].style.display = at.out ? '' : 'none';
      g.children[0].setAttribute('r', (6 + t * (RIPPLE.loud.includes(r.kind) ? 40 : 20)).toFixed(1));
    });
  }
}
