
import { THROW_RANGE, THROW_SPEED, throwLanding, throwableOf } from '../../src/sim/throwables.js';
import { HURL, DT } from './fdata.js';
const busy = (p) => p.dead || p.result || p.downed || p.vault || p.pinned || p.hooked || p.reviving;
export function windUp(w, p, c) {
  if (!c.throw) p.throwLock = false;
  if (!c.aiming) p.aimLock = false;
  const calm = (o) => (p.aimLock ? { ...o, aiming: false } : o);
  let q = p.windup;
  if (!q) {
    const kind = c.throw;
    if (!kind || p.throwLock || c.stow || w.safehouse || busy(p) || p.swing || p.throwCd > 0) return calm({ ...c, throw: null });
    if (!throwableOf(p, kind)) {
      p.throwLock = true;
      return calm(c);
    }
    q = p.windup = { kind, t: 0, out: -1, aimed: c.aiming };
    p.using = null;
    p.reloadT = 0;
  }
  if (!c.aiming) q.aimed = false;
  const gone = q.out >= HURL.leave;
  if (busy(p) || (!gone && (c.stow || (c.aiming && !q.aimed) || c.slot >= 0 || c.actions.length || !throwableOf(p, q.kind)))) {
    p.windup = null;
    p.throwLock = Boolean(c.throw);
    p.aimLock = c.aiming;
    return calm({ ...c, throw: null });
  }
  if (q.out >= 0) q.out += DT;
  else if ((q.t += DT) >= HURL.ready && !c.throw) q.out = 0;
  const now = !gone && q.out >= HURL.leave;
  if (q.out >= HURL.end) p.windup = null;
  return { ...c, throw: now ? q.kind : null, fire: false, firePressed: false, aiming: false, reload: false, ammo: false, heal: false, use: false, useHeld: false, ease: false, slot: gone ? c.slot : -1 };
}
export const hurlSpeed = (d) => Math.max(THROW_SPEED, d / HURL.air);
export function landing(w, x, y, dx, dy, d) {
  let at = { x, y };
  const n = Math.ceil(d / THROW_RANGE);
  const go = d / n;
  for (let i = 0; i < n; i++) {
    const to = throwLanding(w, at.x, at.y, at.x + dx * go, at.y + dy * go);
    const gone = Math.hypot(to.x - at.x, to.y - at.y);
    at = to;
    if (gone < go - 1e-3) break;
  }
  return at;
}
