
import { MOUSE } from './fdata.js';
export class MouseFilter {
  constructor() {
    this.reset();
  }
  reset(skip = 0) {
    this.skip = skip;
    this.vx = 0;
    this.vy = 0;
    this.t = null;
    this.held = null;
  }
  take(dx, dy, t, w, h) {
    if (this.skip > 0) {
      this.skip--;
      this.t = t;
      return [0, 0];
    }
    const gap = this.t === null ? 16 : Math.max(1, Math.min(100, t - this.t));
    this.t = t;
    const d = Math.hypot(dx, dy);
    const v = Math.hypot(this.vx, this.vy);
    const speed = d / Math.max(gap, 4);
    const back = v > MOUSE.moving && dx * this.vx + dy * this.vy < 0;
    const huge = Math.abs(dx) > w * MOUSE.most || Math.abs(dy) > h * MOUSE.most;
    const odd = (huge && (back || speed > 3 * v))
      || (d > MOUSE.big && back)
      || (d > MOUSE.big * 2 && speed > MOUSE.burst * Math.max(v, MOUSE.moving));
    if (odd && !(this.held && dx * this.held[0] + dy * this.held[1] > 0)) {
      this.held = [dx, dy];
      return [0, 0];
    }
    this.held = null;
    const k = 1 - Math.exp(-gap / MOUSE.memory);
    this.vx += (dx / gap - this.vx) * k;
    this.vy += (dy / gap - this.vy) * k;
    return [dx, dy];
  }
}
export async function lockMouse(el, doc = document, wait = (ms) => new Promise((ok) => setTimeout(ok, ms))) {
  if (!el.requestPointerLock) return '瀏覽器不支援';
  let why = '';
  for (let i = 0; i < 5; i++) {
    if (i) await wait(350);
    if (doc.pointerLockElement === el) return '';
    why = await once(el, doc, wait);
    if (!why || /sandbox/i.test(why)) return why;
  }
  return why;
}
async function once(el, doc, wait) {
  let bad = '';
  const err = () => (bad = 'pointerlockerror');
  doc.addEventListener('pointerlockerror', err, { once: true });
  try {
    await el.requestPointerLock();
    for (let i = 0; i < 10 && !bad && doc.pointerLockElement !== el; i++) await wait(30);
    return doc.pointerLockElement === el ? '' : bad || '沒有回應';
  } catch (e) {
    return String(e?.message || e?.name || e);
  } finally {
    doc.removeEventListener('pointerlockerror', err);
  }
}
export function edgeOf(x, y, w, h, out = false) {
  if (out) {
    const d = [x, w - x, y, h - y];
    const k = d.indexOf(Math.min(...d));
    return [[-1, 0], [1, 0], [0, -1], [0, 1]][k];
  }
  const m = MOUSE.edge;
  return [x < w * m ? -1 : x > w * (1 - m) ? 1 : 0, y < h * m ? -1 : y > h * (1 - m) ? 1 : 0];
}
