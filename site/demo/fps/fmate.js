
import { DT, MATE } from './fdata.js';
import { Hands } from './fhold.js';
import { drawViewGun, gunModel, Parts } from './fmodel.js';
import { WEAPONS } from '../../src/data/items.js';
export const CALM = { kick: 0, kickYaw: 0, push: 0, strafe: 0, breath: 0, bob: 0, move: 0, run: 0, lower: 0, lean: 0 };
const STILL = { ...CALM, aim: 0, slide: 0, reload: null, feed: null, cycle: null, raise: null };
export const foreOf = (id) => {
  const { fore } = gunModel(id);
  return [fore[0], fore[1], Math.min(MATE.fore, fore[2])];
};
const rests = new Map();
function restOf(id) {
  if (!rests.has(id)) rests.set(id, drawViewGun(new Parts(), id, STILL).M);
  return rests.get(id);
}
export class MateLoad {
  constructor() {
    this.hands = new Hands();
    this.gun = null;
    this.on = false;
    this.gone = 0;
  }
  step(e, dt, t = 1) {
    const inst = e.dead || e.downed ? null : e.gun;
    if (!inst) {
      Object.assign(this, { hands: new Hands(), gun: null, on: false });
      return (this.act = null);
    }
    const { id } = inst;
    const cap = WEAPONS[id].mag;
    if (this.gun?.id !== id) Object.assign(this, { hands: new Hands(), gun: { id, uid: id, mag: cap }, on: false });
    const busy = e.reloadT > 0;
    const n = Math.max(1, Math.min(cap, e.feedN || cap));
    if (busy) {
      if (!this.on || e.feedN !== this.n) this.gun.mag = e.reloadEmpty ? 0 : Math.max(0, cap - n);
      this.n = e.feedN;
      this.gone = 1 - e.reloadT / e.reloadDur;
    } else if (this.on && this.gone > 0.9) this.gun.mag = cap;
    this.on = busy;
    const like = { weapons: [this.gun, null], slot: 0, reloadT: busy ? e.reloadT : 0, reloadDur: e.reloadDur || 1, feedN: n, reloadEmpty: e.reloadEmpty, press: Boolean(e.press), fireCd: 0, fired: null };
    const act = this.hands.of(like, { kind: 'gun', id, it: this.gun }, dt, (1 - t) * DT);
    return (this.act = act.reload || act.feed.k > 0 ? act : null);
  }
}
export function loadWork(e, act, low = 0) {
  const { id, att } = e.gun;
  const pose = (out) => {
    const { M } = drawViewGun(out, id, { ...STILL, ...act, att, body: { fore: foreOf(id), low, fromVest: true } });
    const [R, L] = out.list.filter(([n]) => n === 'hand.palm').map(([, H]) => H.o);
    return { wrist: { R, L }, hold: M };
  };
  return Object.assign(pose, { at: 'gun', rest: restOf(id) });
}
