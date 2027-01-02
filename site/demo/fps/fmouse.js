
import { MOUSE } from './fdata.js';
export class MouseFilter {
  constructor() {
    this.blocked = 0;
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
    const speed = d / Math.max(gap, 4);
    let out = [dx, dy];
    if (this.held) {
      const [hx, hy, hs, ht] = this.held;
      const same = dx * hx + dy * hy > 0.5 * d * Math.hypot(hx, hy) && (speed > hs * MOUSE.agree || d > Math.hypot(hx, hy) * MOUSE.agree) && t - ht < MOUSE.wait;
      this.held = null;
      if (same) {
        this.learn(dx / gap, dy / gap, 1);
        return [dx + hx, dy + hy];
      }
      this.blocked++;
    }
    const v = Math.hypot(this.vx, this.vy);
    const back = v > MOUSE.moving && dx * this.vx + dy * this.vy < 0;
    const huge = Math.abs(dx) > w * MOUSE.most || Math.abs(dy) > h * MOUSE.most;
    if (d > MOUSE.big && (back || speed > MOUSE.burst * Math.max(v, MOUSE.moving) || (huge && speed > 1.5 * v))) {
      this.held = [dx, dy, speed, t];
      out = [0, 0];
    } else this.learn(dx / gap, dy / gap, 1 - Math.exp(-gap / MOUSE.memory));
    return out;
  }
  learn(vx, vy, k) {
    this.vx += (vx - this.vx) * k;
    this.vy += (vy - this.vy) * k;
  }
}
export function splitMoves(e) {
  const list = e.getCoalescedEvents?.() ?? [];
  const sum = list.reduce((a, q) => [a[0] + q.movementX, a[1] + q.movementY], [0, 0]);
  return list.length > 1 && Math.abs(sum[0] - e.movementX) <= 1 && Math.abs(sum[1] - e.movementY) <= 1 ? list : [e];
}
export async function rawMouse(el, doc = document) {
  if (doc.pointerLockElement !== el) return false;
  try {
    await el.requestPointerLock({ unadjustedMovement: true });
    return doc.pointerLockElement === el;
  } catch {
    return false;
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
