
import { HURL } from './fdata.js';
import { Scene } from './fmed.js';
import { HOLDS, mixHold } from './fhand.js';
import { curve, key } from './fmodel.js';
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const unit = (v) => v.map((q) => q / (Math.hypot(...v) || 1));
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const step = (a, b, t) => key([[a, 0], [b, 1]], t);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const SHAPE = {
  frag: { r: 0.031, grip: -0.004, top: 0.05, work: 'pin' },
  smoke: { r: 0.029, grip: -0.012, top: 0.07, work: 'pin' },
  flash: { r: 0.025, grip: -0.012, top: 0.068, work: 'pin' },
  molotov: { r: 0.033, grip: -0.045, top: 0.165, work: 'light', off: [0, -0.055, 0.02] },
  decoy: { r: 0.033, grip: -0.03, top: -0.02, work: 'wind', off: [0, -0.01, 0.01] },
};
export const HURLS = Object.keys(SHAPE);
export class Hurler {
  constructor() {
    this.reset();
  }
  reset() {
    Object.assign(this, { q: null, stow: 0, k: 0, idle: 0 });
  }
  step(windup, dt, ahead = 0) {
    const [away, up, down] = HURL.hand;
    let cue = null;
    if (windup) {
      if (!this.q || this.q.kind !== windup.kind || (this.q.out >= 0 && windup.out < 0)) this.q = { kind: windup.kind, t: 0, out: -1 };
      const q = this.q;
      const was = q.t;
      q.t = Math.max(q.t, windup.t + (windup.out < 0 ? ahead : 0));
      const { work } = SHAPE[q.kind];
      if (was < HURL.cue[work] && q.t >= HURL.cue[work]) cue = work;
      if (windup.out >= 0) q.out = Math.max(q.out, windup.out + ahead);
      this.stow = Math.min(1, this.stow + dt / away);
      if (this.stow >= 1) this.k = Math.min(1, this.k + dt / up);
      if (q.out >= 0) this.k = Math.max(this.k, 0.999);
    } else if (this.q) {
      if (this.q.out >= 0) this.q.out += dt;
      this.k = Math.max(0, this.k - dt / down);
      if (this.k <= 0) this.q = null;
    } else this.stow = Math.max(0, this.stow - dt / away);
    this.idle += dt;
    const { q } = this;
    return { stow: this.stow, cue, arm: q && this.k > 0 ? { kind: q.kind, u: Math.min(1, q.t / HURL.ready), out: q.out, k: this.k, idle: this.idle } : null };
  }
}
const READY = { at: [0.035, -0.055, 0.38], up: [0.16, 1, -0.04] };
const COCK = { at: [0.135, -0.002, 0.38], up: [-0.8, 0.58, -0.14] };
const RISE = [[0, READY.at], [0.6, READY.at], [0.8, [0.1, -0.045, 0.385]], [1, COCK.at]];
const ROLL = [[0, READY.up], [0.6, READY.up], [1, COCK.up]];
const E = HURL.end;
const L = HURL.leave;
const SWING = [[0, COCK.at], [L * 0.42, [0.17, 0.035, 0.31]], [L, [0.09, 0.045, 0.49]], [L + 0.06, [0.02, -0.06, 0.51]], [L + 0.15, [-0.03, -0.24, 0.44]], [E + 0.12, [-0.02, -0.44, 0.34]]];
const TURN = [[0, COCK.up], [L * 0.42, [-0.84, 0.52, -0.1]], [L, [-0.75, 0.66, 0.1]], [L + 0.15, [-0.5, 0.85, 0.2]], [E + 0.12, [-0.45, 0.9, 0.2]]];
const HIGH = [0.15, 0.24, -0.1];
export function drawHurl(out, { kind, u, out: o, k, idle = 0 }, elbow = null, tint = 1) {
  const S = new Scene(out, k, elbow, tint);
  const H = SHAPE[kind];
  const going = o >= 0;
  const held = step(0.9, 1, u) * (going ? Math.max(0, 1 - o / 0.05) : 1);
  const breath = [0.003 * Math.sin(idle * 1.7) * held, 0.005 * Math.sin(idle * 2.3) * held, 0];
  const high = !S.mate ? [0, 0, 0] : going ? key([[0, HIGH], [L, [0.06, 0.2, 0]], [L + 0.15, [0, 0, 0]]], o) : HIGH.map((v) => v * step(0.62, 1, u));
  const p = add(add(add(going ? curve(SWING, o) : curve(RISE, u), breath), high), H.off ?? [0, 0, 0], 1 - 0.6 * (going ? 1 : step(0.6, 1, u)));
  const arm = unit(add(p, S.E.R, -1));
  const aim = unit(going ? curve(TURN, o) : curve(ROLL, u));
  const c = dot(aim, arm);
  const up = unit(add(aim, arm, Math.max(-0.26, Math.min(0.26, c)) - c));
  const gone = going && o >= L;
  const front = unit(add([0.15, 0.1, kind === 'decoy' ? 1 : -1], up, -dot([0.15, 0.1, kind === 'decoy' ? 1 : -1], up)));
  const loc = (x, y, z) => {
    const r = [up[1] * front[2] - up[2] * front[1], up[2] * front[0] - up[0] * front[2], up[0] * front[1] - up[1] * front[0]];
    return p.map((v, i) => v + r[i] * x + up[i] * y + front[i] * z);
  };
  const open = step(L - 0.015, L + 0.05, going ? o : -1);
  const fist = { ...HOLDS[H.r > 0.028 ? 'ball' : 'can'] };
  S.bar('R', loc(0, H.grip, 0), up, H.r, open > 0 ? { ...fist, v: mixHold(fist, { ...fist, v: HOLDS.open.v }, open).v } : fist, 0.062, undefined, 20);
  if (!gone) S.part(`throw.${kind}`, p, front, up);
  const AWAY = [-0.21, -0.37, 0.41];
  const GUARD = [-0.17, -0.155, 0.43];
  const top = loc(0, H.top, 0);
  let flame = null;
  let spark = null;
  const pull = going ? step(0, L, o) : 0;
  const rest = () => S.palm('L', add(mix(AWAY, GUARD, step(0.84, 1, u)), [-0.04, -0.05, -0.05], pull), HOLDS.open);
  if (H.work === 'pin') {
    const ring = loc(-0.022, H.top - 0.002, 0.002);
    const tug = step(0.42, 0.56, u);
    const reach = step(0.06, 0.32, u);
    const q = add(add(mix(AWAY, ring, reach), [-0.12, 0.03, -0.03], tug), [-0.06, -0.3, -0.1], step(0.56, 0.74, u));
    if (u < 0.74) S.part('pin', u < 0.42 ? ring : q, unit([-1, 0.15, -0.1]), up);
    if (u < 0.72) S.pinch('L', add(q, [-0.03, 0.004, 0.004]), [-0.35, 0.35, -0.9]);
    else rest();
  } else if (H.work === 'light') {
    const near = add(top, [-0.045, -0.02, -0.01]);
    const q = mix(AWAY, near, step(0.05, 0.3, u) * (1 - step(0.54, 0.84, u)));
    const lit = u > 0.3 && u < 0.62;
    if (u < 0.84) {
      S.part('lighter', q, [0, 0, -1], [0.25, 1, 0]);
      S.bar('L', add(q, [0, -0.022, 0]), unit([0.25, 1, 0]), 0.011, HOLDS.melee);
      if (lit) spark = S.cam(add(q, [0.008, 0.034, 0]));
    } else rest();
    if (u > 0.44 && !gone) flame = { at: S.cam(top), k: Math.min(1, (u - 0.44) / 0.3) };
  } else {
    const back = loc(0, H.top, -0.062);
    const q = mix(AWAY, add(back, [-0.01, 0.012 * Math.sin(u * 34), 0]), step(0.05, 0.3, u) * (1 - step(0.56, 0.84, u)));
    if (u < 0.84) S.pinch('L', q, [-0.6, 0.6, -0.5 + 0.5 * Math.sin(u * 34)]);
    else rest();
  }
  return { wrist: S.wrist, lift: 0, flame, spark };
}
