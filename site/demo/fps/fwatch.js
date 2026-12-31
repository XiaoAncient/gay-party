
import { AWARE } from './fdata.js';
const NS = 'http://www.w3.org/2000/svg';
const MAX = 6;
const R = 150;
const HALF = 15;
const HOLD = 1.3;
const WORDS = ['前面', '右前', '右邊', '右後', '後面', '左後', '左邊', '左前'];
export function bearing(a) {
  return WORDS[((Math.round((a / Math.PI) * 4) % 8) + 8) % 8];
}
export function marks(w, yaw, red = new Map()) {
  const p = w.player;
  const out = [];
  if (w.horde) return out;
  for (const e of w.enemies) {
    const t = red.get(e.id) ?? 0;
    const fight = e.hot;
    if (e.dead || p.dead || (fight && t <= 0)) continue;
    const k = fight || t > 0 ? 1 : e.heed;
    if (k < 0.03) continue;
    const a = Math.atan2(e.y - p.y, e.x - p.x) - yaw;
    out.push({ id: e.id, k, a: Math.atan2(Math.sin(a), Math.cos(a)), level: k >= 1 ? 2 : k >= AWARE.look ? 1 : 0, t });
  }
  return out.sort((q, r) => r.k - q.k).slice(0, MAX);
}
export class Watch {
  constructor(svg) {
    this.red = new Map();
    this.top = 0;
    const at = (d, r) => `${(Math.sin((d * Math.PI) / 180) * r).toFixed(2)} ${(-Math.cos((d * Math.PI) / 180) * r).toFixed(2)}`;
    const arc = `M ${at(-HALF, R)} A ${R} ${R} 0 0 1 ${at(HALF, R)}`;
    this.pool = Array.from({ length: svg ? MAX : 0 }, () => {
      const g = document.createElementNS(NS, 'g');
      for (const [cls, d] of [['back', arc], ['fill', arc], ['tip', `M ${at(-3, R + 9)} L ${at(0, R + 19)} L ${at(3, R + 9)} Z`]]) {
        const el = document.createElementNS(NS, 'path');
        el.setAttribute('class', cls);
        el.setAttribute('d', d);
        el.setAttribute('pathLength', 100);
        g.append(el);
      }
      svg.append(g);
      return g;
    });
  }
  reset() {
    this.red.clear();
    this.top = 0;
  }
  spotted(id) {
    this.red.set(id, HOLD);
  }
  update(w, yaw, dt) {
    for (const [id, t] of this.red) t - dt > 0 ? this.red.set(id, t - dt) : this.red.delete(id);
    if (Number.isFinite(w.school?.brief)) for (const e of w.enemies) if (e.hot) this.red.set(e.id, HOLD);
    const list = marks(w, yaw, this.red);
    this.top = Math.max(0, ...list.filter((m) => m.level < 2).map((m) => m.k));
    this.pool.forEach((g, i) => {
      const m = list[i];
      g.style.display = m ? '' : 'none';
      if (!m) return;
      g.setAttribute('class', ['calm', 'near', 'seen'][m.level]);
      g.setAttribute('transform', `rotate(${((m.a * 180) / Math.PI).toFixed(1)})`);
      g.style.opacity = m.level === 2 ? Math.min(1, m.t * 2.5) : Math.min(1, m.k * 6);
      g.children[1].style.strokeDasharray = `0 ${(50 - 50 * m.k).toFixed(1)} ${(100 * m.k).toFixed(1)} 200`;
    });
  }
}
