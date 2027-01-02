
import { RELOAD, DRAW } from './fdata.js';
import { bowHolds, feedStep } from './fmodel.js';
import { yAct, yTime } from './fshow.js';
import { shapeOf } from './fspec.js';
import { canPress, gunOf, handCycled, pressTimes, shellFed } from './fsim.js';
import { TRICKS } from './ftricks.js';
import { WEAPONS } from '../../src/data/items.js';
export const byOne = (id) => shellFed(id) || [...RELOAD.drum, ...RELOAD.hinge, ...RELOAD.string].includes(id);
export function pressPlan(id, n) {
  const T = pressTimes(id, n);
  return { n, from: T.out / T.all, to: 1 - T.back / T.all };
}
const NOTHING = { reload: null, feed: null, cycle: null, slide: 0 };
const drawOf = (id) => DRAW.guns[shapeOf(id)];
export const raiseKind = (item) => (item?.kind !== 'gun' ? (item?.id === 'melee_axe' || item?.id === 'melee_wrench' ? 'heavy' : 'blade') : drawOf(item.id)[0]);
export const raiseAct = (item) => {
  if (item?.kind !== 'gun') return TRICKS[item?.id] ? 'draw' : null;
  const act = drawOf(item.id)[1];
  return act.startsWith('press') && !(item.it?.mag > 0) ? 'tap' : act;
};
export const inHurry = (p, fire) => Boolean(p.aiming || p.reloadT > 0 || p.swing || p.using || fire);
export const joinOf = (item) => (DRAW.whip.includes(item?.id) ? 0 : DRAW.join);
const lenOf = (item, act) => (!act ? 0 : item.kind === 'gun' ? DRAW.act[act] : DRAW.melee[item.id][act === 'look' ? 1 : 0]);
export class Hands {
  constructor() {
    this.shells = { k: 0, u: 0, first: false, on: false, n: 0, base: 0, of: null };
    this.undo = null;
    this.shown = null;
    this.away = 0;
    this.draw = null;
    this.seen = new Set();
    this.cutSwing = null;
  }
  of(p, item, dt, left, fix = {}) {
    const cw = gunOf(p);
    if (!cw || item?.kind !== 'gun') {
      if (this.shown?.kind !== 'gun' || !(this.undo || this.shells.k > 0)) {
        this.shells = { ...this.shells, k: 0, on: false };
        this.undo = null;
        return NOTHING;
      }
      this.shells = feedStep(this.shells, false, this.shells.u, this.shells.first, false, dt);
      const reload = this.back(dt);
      const { mag } = this.shown.it;
      return { ...NOTHING, reload, feed: { ...this.shells }, loaded: mag > 0, rounds: mag, slide: WEAPONS[this.shown.id].type === 'pistol' && mag <= 0 ? 1.28 : 0 };
    }
    const { id } = item;
    const { type, rpm } = cw.def;
    const one = byOne(id);
    const busy = p.reloadT > 0;
    const lead = Math.min(0.35, p.reloadDur * 0.15);
    const per = (p.reloadDur - lead) / Math.max(1, p.feedN);
    const gone = p.reloadDur - p.reloadT - left;
    const n = Math.max(0, Math.min(p.feedN - 1, Math.floor((gone - lead) / per)));
    const u = RELOAD.string.includes(id) ? Math.max(0, gone / p.reloadDur) : (gone - lead) / per - n;
    this.shells = one ? feedStep(this.shells, busy, u, n === 0, p.fireCd > 0, dt, RELOAD.string.includes(id) ? (v) => cw.inst.mag <= 0 && bowHolds(v) : undefined) : { ...this.shells, k: 0, on: false };
    if (one && busy) Object.assign(this.shells, { n, base: cw.inst.mag, of: cw.inst.uid });
    this.shells.lead = lead / per;
    const s = this.shells;
    const rounds = cw.inst.mag + (s.k > 0 && s.of === cw.inst.uid && s.base === cw.inst.mag ? s.n + (s.u > 0.94 ? 1 : 0) : 0);
    let reload = !one && busy ? { u: Math.max(0, gone / p.reloadDur), empty: p.reloadEmpty, k: 1, it: item.it, press: p.press ? pressPlan(id, p.feedN) : null, cal: cw.def.caliber } : null;
    if (reload) this.undo = reload.u < 0.94 ? reload : null;
    else reload = this.back(dt);
    const since = 60 / rpm - p.fireCd - left;
    const shot = p.fired === cw.inst.uid && p.fireCd > 0;
    let cycle = handCycled(id) && shot ? Math.max(0, since / (60 / rpm)) : null;
    if (fix.reload !== undefined) {
      if (one) Object.assign(this.shells, { k: 1, u: fix.reload, first: false, on: true, n: 0, base: cw.inst.mag, of: cw.inst.uid });
      else reload = { u: fix.reload, empty: fix.empty, press: fix.press && canPress(id) ? pressPlan(id, cw.def.mag) : null, cal: cw.def.caliber };
    }
    if (fix.cycle !== undefined) cycle = fix.cycle;
    const slide = cycle !== null || one ? 0 : type === 'pistol' && cw.inst.mag <= 0 ? 1.28 : shot ? Math.max(0, 1 - since / 0.06) : 0;
    return { reload, feed: { ...this.shells }, cycle, slide, loaded: cw.inst.mag > 0, rounds };
  }
  back(dt) {
    if (!this.undo) return null;
    this.undo = { ...this.undo, k: this.undo.k - dt / 0.22 };
    if (this.undo.k <= 0) this.undo = null;
    return this.undo;
  }
  swing(p, dt, left) {
    if (this.shown?.kind !== 'melee') return (this.cutSwing = null);
    if (p.swing?.def) {
      const { windup, recover } = p.swing.def;
      return (this.cutSwing = { t: Math.max(0, p.swing.t - left), windup, recover });
    }
    const c = this.cutSwing;
    return (this.cutSwing = c && c.t + dt < c.windup + c.recover ? { ...c, t: c.t + dt } : null);
  }
  swap(item, dt) {
    const same = (this.shown?.it.uid ?? null) === (item?.it.uid ?? null);
    if (same) {
      this.shown = item;
      this.away = Math.max(0, this.away - dt / DRAW.away);
    } else {
      this.away = this.shown ? this.away + dt / DRAW.away : 1;
      if (this.away >= 1) {
        this.shown = item;
        this.away = 0;
        this.undo = null;
        this.shells = { ...this.shells, k: 0, on: false, drop: false };
      }
    }
    return { shown: this.shown, down: this.away * this.away * (3 - 2 * this.away) };
  }
  raise(dt, hurry) {
    const uid = this.shown?.it?.uid ?? null;
    let d = this.draw;
    if (hurry || !d?.done) this.want = false;
    this.cut = false;
    if (uid !== (d?.uid ?? null)) {
      if (uid === null) return (this.draw = null);
      const { id, kind } = this.shown;
      const act = raiseAct(this.shown);
      const len = lenOf(this.shown, act) * (this.seen.has(uid) ? DRAW.again : 1);
      this.seen.add(uid);
      const T = DRAW.time[kind === 'gun' ? WEAPONS[id].type : 'melee'];
      d = this.draw = { uid, t: 0, T, act, len, check: Boolean(act), w: 1, kind: raiseKind(this.shown) };
      return { kind: d.kind, act, a: 0, b: 0, w: 1, start: true, wait: act ? T * joinOf(this.shown) : 0, len };
    }
    if (this.want && d?.done) {
      this.want = false;
      const gun = this.shown?.kind === 'gun';
      const act = gun ? yAct(this.shown.id, this.shown.it?.mag > 0) : raiseAct(this.shown) && 'look';
      if (act && !hurry) {
        const len = gun ? yTime(this.shown.id, this.shown.it?.mag > 0) : lenOf(this.shown, act);
        this.draw = { uid, t: d.T, T: d.T, act, len, check: true, w: 1, kind: d.kind, from: 0 };
        return { kind: d.kind, act, a: 1, b: 0, w: 1, start: true, wait: 0, len, look: true };
      }
    }
    if (!d || d.done) return null;
    if (d.hurry && this.shown.kind !== 'gun' && d.t >= d.T) hurry = true;
    if (hurry && !d.hurry) d.hurry = this.cut = true;
    if (d.t < d.T) {
      if (hurry) d.check = d.t > d.T * joinOf(this.shown) && d.check;
      const was = d.t;
      d.t = Math.min(hurry ? d.T : Infinity, d.t + dt * (hurry ? DRAW.hurry : 1));
      if (hurry && d.check && joinOf(this.shown) === 0) {
        d.skip = (d.skip ?? 0) + d.t - was;
        d.w -= dt / DRAW.drop;
      }
    } else {
      if (!hurry || this.shown.kind === 'gun') d.t += dt;
      if (hurry) d.w -= dt / DRAW.drop;
    }
    const b = d.check ? Math.max(0, (d.t - (d.skip ?? 0) - d.T * (d.from === 0 ? 1 : joinOf(this.shown))) / d.len) : 0;
    if (d.t >= d.T && (!d.check || b >= 1 || d.w <= 0)) {
      d.done = true;
      return null;
    }
    return { kind: d.kind, act: d.act, a: Math.min(1, d.t / d.T), b: Math.min(1, b), w: Math.max(0, d.w), start: false, len: d.len };
  }
  look() {
    if (this.shown && this.draw?.done && this.away === 0) this.want = true;
  }
  pose(item) {
    this.shown = item;
    this.away = 0;
    this.draw = item ? { uid: item.it.uid, done: true } : null;
  }
  reset() {
    this.seen.clear();
    this.draw = this.shown = this.undo = this.cutSwing = null;
    this.want = false;
    this.away = 0;
  }
}
