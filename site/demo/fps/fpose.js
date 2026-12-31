
import { canSee as canSee2D } from '../../src/sim/ai.js';
import { inFire } from '../../src/sim/throwables.js';
import { ENEMIES } from '../../src/data/enemies.js';
import { BODY, DT, FOE_POSE, MOVES } from './fdata.js';
import { insideSolid } from './fsolid.js';
import { canSee, rayWorld } from './fray.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const K = FOE_POSE;
export function leanRoom(w, e, s, off, z) {
  const hit = rayWorld(w, { x: e.x, y: e.y, z }, { x: -Math.sin(e.yaw) * s, y: Math.cos(e.yaw) * s, z: 0 }, off + 0.2, 'sight');
  return hit ? Math.max(0, Math.min(off, hit.t - 0.2)) : off;
}
const headAt = (e, z) => ({ x: e.x, y: e.y, z });
function sees(w, e, p, z) {
  const from = headAt(e, z);
  const up = p.prone ? BODY.prone : p.crouching ? BODY.crouch : BODY.stand;
  return canSee(w, from, { x: p.x, y: p.y, z: up.top * 0.75 + (p.hop ?? 0) + (p.lift ?? 0) }) || canSee(w, from, { x: p.x, y: p.y, z: up.head + (p.hop ?? 0) + (p.lift ?? 0) });
}
const roomToLie = (w, e, yaw) => BODY.lying.every((k) => !insideSolid(w, e.x - Math.cos(yaw) * k, e.y - Math.sin(yaw) * k, BODY.lyingZ));
function lie(w, e, on) {
  if (Boolean(e.down) === on) return;
  e.down = on;
  e.poseT = MOVES.proneTime;
  e.fireCd = Math.max(e.fireCd ?? 0, MOVES.proneTime);
  if (on) {
    e.lieT = 0;
    e.lieLost = 0;
  } else e.poseCd = w.fx.range(...K.cd);
}
const danger = (w, e) => w.throwables.some((t) => t.kind === 'frag' && Math.hypot(t.x - e.x, t.y - e.y) < 6) || inFire(w, e.x, e.y, 0.5) !== null;
function goodPerch(w, e) {
  const at = e.perches?.[e.perchI];
  if (!at || Math.hypot(at.x - e.x, at.y - e.y) > 0.6) return false;
  if (at.lie === undefined) {
    const ok = at.views.filter((a) => !rayWorld(w, headAt(e, BODY.prone.eye), { x: Math.cos(a), y: Math.sin(a), z: 0 }, K.snipe.clear, 'sight') && roomToLie(w, e, a));
    at.lie = ok.length >= at.views.length * K.snipe.open;
  }
  return at.lie;
}
function sniper(w, p, e) {
  if (e.state === 'combat') {
    const low = e.down && !sees(w, e, p, BODY.prone.eye) && sees(w, e, p, BODY.stand.eye);
    e.lieLost = low ? (e.lieLost ?? 0) + DT : 0;
    if (e.lieLost > 0.4 || danger(w, e)) lie(w, e, false);
  } else lie(w, e, e.state === 'perch' && e.stateT > K.snipe.up && !danger(w, e) && goodPerch(w, e));
}
function soldier(w, p, e, d, seen) {
  const chance = K.lie[e.type];
  if (!chance) return;
  if (e.down) {
    e.lieT += DT;
    e.lieLost = seen && sees(w, e, p, BODY.prone.eye) ? 0 : e.lieLost + DT;
    if (d < K.near || e.lieLost > K.lost || e.state !== 'combat' || danger(w, e)) lie(w, e, false);
    return;
  }
  if (e.state !== 'combat' || !seen || e.poseCd > 0 || e.poseT > 0 || e.peek || e.flank || d < K.far || !w.fx.chance(chance * DT)) return;
  if (sees(w, e, p, BODY.prone.eye) && roomToLie(w, e, e.yaw) && !danger(w, e)) lie(w, e, true);
}
function peek(w, p, e, d, seen) {
  const chance = K.peek[e.type];
  if (!chance) return;
  const hot = e.state === 'combat' || e.state === 'chase';
  const lost = e.sawP && !seen;
  if (!e.peek) {
    if (!lost || !hot || e.down || e.poseT > 0 || e.poseCd > 0 || e.flank || d < K.close || danger(w, e)) return;
    const first = w.fx.chance(0.5) ? 1 : -1;
    for (const s of [first, -first]) {
      const off = leanRoom(w, e, s, MOVES.lean, BODY.stand.eye);
      if (off < MOVES.lean * 0.7 || !fromLean(w, e, off * s, () => canSee2D(w, e, p))) continue;
      e.poseCd = w.fx.range(...K.cd);
      if (w.fx.chance(chance)) e.peek = { side: s, out: true, t: w.fx.range(...K.out), n: w.fx.int(K.times[0], K.times[1]), yaw: e.yaw };
      return;
    }
    return;
  }
  const q = e.peek;
  q.t -= DT;
  if (!hot || d < K.close || danger(w, e) || (seen && !q.out)) e.peek = null;
  else if (q.t <= 0) {
    if (q.out && q.n > 1) Object.assign(q, { out: false, t: w.fx.range(...K.hide), n: q.n - 1, yaw: e.yaw });
    else if (q.out) e.peek = null;
    else Object.assign(q, { out: true, t: w.fx.range(...K.out) });
  }
}
function fromLean(w, e, off, f) {
  const { x, y } = e;
  e.x -= Math.sin(e.yaw) * off;
  e.y += Math.cos(e.yaw) * off;
  const r = f();
  e.x = x;
  e.y = y;
  return r;
}
export function poseFoe(w, p, e, think) {
  e.poseT = Math.max(0, (e.poseT ?? 0) - DT);
  e.poseCd = Math.max(0, (e.poseCd ?? 0) - DT);
  if (e.prone !== Boolean(e.down) && e.poseT < MOVES.proneTime / 2) e.prone = Boolean(e.down);
  const able = !p.dead && !p.result && !(e.blindT > 0);
  if (e.sniper) {
    sniper(w, p, e);
    return think();
  }
  if (!K.peek[e.type] && !K.lie[e.type]) return think();
  const d = Math.hypot(p.x - e.x, p.y - e.y);
  const hot = e.state === 'combat' || e.state === 'chase';
  const seen = able && hot && canSee2D(w, e, p);
  if (able) {
    soldier(w, p, e, d, seen);
    peek(w, p, e, d, seen);
  } else {
    lie(w, e, false);
    e.peek = null;
  }
  e.sawP = seen;
  const q = e.peek;
  const want = q?.out ? leanRoom(w, e, q.side, MOVES.lean, BODY.stand.eye) * q.side : 0;
  const k = K.speed * DT;
  e.leanOff += Math.max(-k, Math.min(k, want - e.leanOff));
  e.leanDrop = (Math.abs(e.leanOff) / MOVES.lean) * MOVES.leanDrop;
  const still = (e.down || e.poseT > 0 || q) && !danger(w, e);
  if (!still) return think();
  const { x, y, stepAcc } = e;
  e.stepAcc = 0;
  const out = q?.out && Math.abs(e.leanOff) > Math.abs(want) * 0.8 && Math.abs(want) > 0.1;
  if (out) {
    e.x -= Math.sin(e.yaw) * e.leanOff;
    e.y += Math.cos(e.yaw) * e.leanOff;
  }
  think();
  Object.assign(e, { x, y, stepAcc, moveSpeed: 0 });
  if (q && !e.dead) e.angle = q.out && out ? e.angle : e.pangle + Math.max(-4 * DT, Math.min(4 * DT, wrap(q.yaw - e.pangle)));
}
export const POSED = Object.keys(ENEMIES).filter((k) => K.lie[k] || K.peek[k] || ENEMIES[k].sniper);
