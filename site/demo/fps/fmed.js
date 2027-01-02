
import { isNeedle } from '../../src/sim/stims.js';
import { MATE, MED } from './fdata.js';
import { HOLDS, bendOf, drawArm, drawHand, easeElbow } from './fhand.js';
import { Geo, flatRing, ring } from './fshape.js';
import { CAMERA, curve, key } from './fmodel.js';
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => v.map((q) => q / (Math.hypot(...v) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const flat = (v, n) => unit(add(v, n, -dot(v, n)));
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const cam = (v) => [v[0], v[1], -v[2]];
const step = (a, b, t) => key([[a, 0], [b, 1]], t);
export const MED_KIND = {
  med_bandage: { act: 'wrap', roll: 'roll', band: 'band' },
  med_bandage_rough: { act: 'wrap', roll: 'rag', band: 'ragband' },
  med_firstaid: { act: 'kit', box: 'kit', lid: 'kitlid', take: ['gauze'] },
  med_military: { act: 'kit', box: 'mil', lid: 'millid', take: ['gauze', 'spray'] },
  med_surgery: { act: 'stitch' },
  med_splint: { act: 'splint' },
  med_energy: { act: 'drink' },
  repair_armor: { act: 'mend', on: 'plate', tool: 'sew', patch: 'patch' },
  repair_helmet: { act: 'mend', on: 'helmet', tool: 'resin', patch: 'putty' },
  repair_armor_mil: { act: 'mend', on: 'plate', tool: 'driver', patch: 'ceramic', screws: true },
  repair_helmet_mil: { act: 'mend', on: 'helmet', tool: 'driver', patch: 'shell', screws: true },
};
export const kindOf = (id) => MED_KIND[id] ?? (isNeedle(id) ? { act: 'inject', needle: id } : null);
export class Medic {
  constructor() {
    this.reset();
  }
  reset() {
    Object.assign(this, { id: null, uid: null, t: 0, total: 1, stow: 0, k: 0 });
  }
  step(using, dt) {
    let on = using && kindOf(using.id) ? using : null;
    if (on && this.k > 0 && this.id !== on.id) on = null;
    if (on) {
      if (this.uid !== on.uid || this.id !== on.id || on.t < this.t - 0.6) Object.assign(this, { id: on.id, uid: on.uid, t: on.t, total: on.total, k: this.k });
      else this.t = Math.abs(on.t - this.t - dt) > 0.35 ? on.t : Math.max(this.t, Math.min(on.total, this.t + dt));
    }
    const [away, up, down] = isNeedle(this.id ?? '') ? MED.fast : MED.slow;
    if (on) {
      this.stow = Math.min(1, this.stow + dt / away);
      if (this.stow >= 1) this.k = Math.min(1, this.k + dt / up);
    } else {
      this.uid = null;
      this.k = Math.max(0, this.k - dt / down);
      if (this.k <= 0) {
        this.stow = Math.max(0, this.stow - dt / away);
        this.id = null;
        this.t = 0;
      }
    }
    return { stow: this.stow, heal: this.id && this.k > 0 ? { id: this.id, b: Math.min(1, this.t / this.total), k: this.k } : null };
  }
}
const ELBOW = { L: [-0.3, -0.21, 0.29], R: [0.27, -0.34, 0.02] };
const FORE = { v: HOLDS.open.v.map((n) => n * 0.8) };
const BAR = 0.0135;
export class Scene {
  constructor(out, k, elbow, tint) {
    const s = k * k * (3 - 2 * k);
    Object.assign(this, { out, tint, mate: elbow !== null, lift: 0, low: (1 - s) * MED.drop, E: { L: elbow?.L ?? ELBOW.L, R: elbow?.R ?? ELBOW.R }, wrist: {}, H: {} });
  }
  cam(o) {
    return cam([o[0], o[1] - this.low, o[2]]);
  }
  cuff(d) {
    const t = Math.max(0, (d - 0.056) / 0.42);
    return this.mate ? { r: 0.0335 * MATE.arm, y: 0 } : { r: 0.0335 + 0.0225 * Math.min(1, t * 1.5), y: -0.012 * t };
  }
  part(name, o, f, u, s = [1, 1, 1]) {
    const F = unit(f);
    const U = flat(u, F);
    const R = cross(U, F);
    const c = (v, q) => cam(v).map((n) => n * q);
    this.out.add(name.includes('.') ? name : `med.${name}`, { o: cam([o[0], o[1] - this.low, o[2]]), r: c(R, s[0]), u: c(U, s[1]), f: c(F, s[2]) }, this.tint);
  }
  hand(side, o, f, r, h) {
    const F = unit(f);
    const R = flat(r, F);
    const U = side === 'R' ? cross(F, R) : cross(R, F);
    const H = { o: cam([o[0], o[1] - this.low, o[2]]), r: cam(R), u: cam(U), f: cam(F) };
    this.wrist[side] = H.o;
    this.H[side] = H;
    drawHand(this.out, H, h, this.tint);
    const e = this.E[side];
    const from = cam([e[0], e[1] - this.low * 0.6, e[2]]);
    drawArm(this.out, H.o, this.mate ? from : easeElbow(H, from), CAMERA.u, this.tint);
  }
  blood(side, k = 1) {
    this.out.add('med.blood', this.H[side], this.tint * k);
  }
  bar(side, p, axis, R, h, reach = 0.06, depth = BAR + R, slack = h === HOLDS.press ? 90 : 14) {
    const u = unit(axis);
    let o = p;
    let f;
    let r;
    for (let i = 0; i < 3; i++) {
      f = flat(add(o, this.E[side], -1), u);
      r = side === 'R' ? cross(u, f) : cross(f, u);
      o = add(add(p, r, depth), f, -reach);
    }
    const f0 = f;
    for (let i = 0; i < 2; i++) {
      const [, lean] = bendOf({ r, u, f: f0 }, add(o, this.E[side], -1));
      const over = (Math.sign(lean) * Math.min(slack, Math.max(0, Math.abs(lean) - 14)) * Math.PI) / 180;
      f = unit(add(f0.map((v) => v * Math.cos(over)), u, Math.sin(over)));
      o = add(add(p, r, depth), f, -reach);
    }
    this.hand(side, o, f, r, h);
  }
  pinch(side, p, back) {
    let o = p;
    let f;
    let r;
    for (let i = 0; i < 3; i++) {
      f = unit(add(o, this.E[side], -1));
      r = flat(back, f);
      o = add(add(p, r, 0.026), f, -0.106);
    }
    this.hand(side, o, f, r, HOLDS.press);
  }
  palm(side, p, h) {
    let o = p;
    let f;
    const r = [0, -1, 0];
    for (let i = 0; i < 2; i++) {
      f = flat(add(o, this.E[side], -1), r);
      o = add(add(p, r, BAR), f, -0.06);
    }
    this.hand(side, o, f, r, h);
  }
  forearm(b = 0) {
    const w = add([0.1, -0.06, 0.45], [0.004 * Math.sin(b * 9), 0.004 * Math.sin(b * 13), 0]);
    const f = unit(add(w, this.E.L, -1));
    const top = flat([0.1, 0.72, -0.7], f);
    this.hand('L', w, f, top, FORE);
    const side = cross(f, top);
    const at = (d) => add(w, f, -d);
    return {
      f, top, side, at,
      on: (d, a, h = 0) => {
        const c = this.cuff(d);
        const n = add(top.map((v) => v * Math.cos(a)), side, Math.sin(a));
        return { p: add(add(at(d), top, c.y), n, c.r + h), n };
      },
    };
  }
  bands(A, name, d0, d1, n, q) {
    for (let i = 0; i < n && i < q; i++) {
      const d = d0 + ((d1 - d0) * (i + 0.5)) / n;
      const c = this.cuff(d);
      const g = Math.min(1, q - i);
      this.part(name, add(A.at(d), A.top, c.y), add(A.f, A.side, i % 2 ? 0.12 : -0.12), A.top, [(c.r + 0.003 * g) * (0.94 + 0.06 * g), (c.r + 0.003 * g) * (0.9 + 0.1 * g), 1]);
    }
  }
  winding(A, roll, d, q, off, name) {
    const a = q * Math.PI * 2 - 0.5;
    const { p, n } = A.on(d, a, 0.036);
    const P = mix(p, [0.24, -0.4, 0.3], off);
    this.part(roll, P, A.f, n);
    if (off < 0.02) {
      const from = A.on(d, a - 1.15, 0.002).p;
      this.part(`${name}strip`, from, add(P, from, -1), A.f, [1, 1, Math.hypot(...add(P, from, -1))]);
    }
    this.bar('R', P, A.f, 0.021, HOLDS.mag);
  }
}
const ACTS = {
  wrap(S, b, { roll, band }) {
    const A = S.forearm(b);
    const q = step(0.1, 0.88, b) * MED.turns;
    S.bands(A, band, 0.1, 0.225, MED.turns, q);
    S.winding(A, roll, 0.1 + 0.125 * (q / MED.turns), q, 1 - step(0, 0.1, b) + step(0.9, 1, b), band);
  },
  splint(S, b) {
    const A = S.forearm(b);
    const on = step(0.02, 0.2, b);
    const off = mix([0.3, -0.22, -0.06], [0, 0, 0], on);
    const d = 0.18;
    for (const s of [0.55, -2.2]) {
      const { p, n } = A.on(d, s, 0.004);
      S.part('board', add(p, off), A.f, n);
    }
    const q1 = step(0.34, 0.6, b) * 2;
    const q2 = step(0.68, 0.93, b) * 2;
    const knot = (q, at) => {
      const c = S.cuff(at);
      if (q > 0) S.part('strap', add(A.at(at), A.top, c.y), A.f, A.top, [c.r + 0.013, c.r + 0.013, Math.min(1, 0.4 + q * 0.3)]);
    };
    knot(q1, 0.11);
    knot(q2, 0.25);
    if (b < 0.3) {
      const { p, n } = A.on(d, 0.55, 0.012);
      const back = step(0.21, 0.3, b);
      S.bar('R', add(add(add(p, off), n, 0.004), [0.24, -0.34, -0.12], back), A.f, 0.012, HOLDS.melee);
    } else {
      const swap = step(0.6, 0.68, b);
      S.winding(A, 'strapRoll', 0.11 + 0.14 * swap, q1 + q2, 1 - step(0.27, 0.34, b) + step(0.94, 1, b), 'strap');
    }
  },
  kit(S, b, { box, lid, take }) {
    const o = [-0.075, -0.155, 0.47];
    S.palm('L', o, FORE);
    const f = unit([0.22, 0.3, 1]);
    const u = flat([0, 1, 0], f);
    const r = cross(u, f);
    const loc = (x, y, z) => add(add(add(o, r, x), u, y), f, z);
    const open = step(0.16, 0.27, b) * (1 - step(0.93, 1, b));
    S.part(box, o, f, u);
    const a = open * 1.9;
    S.part(lid, loc(0, 0.052, 0.05), add(f.map((v) => v * Math.cos(a)), u, -Math.sin(a)).map((v) => v), add(u.map((v) => v * Math.cos(a)), f, Math.sin(a)));
    const wound = [0.07, -0.16, 0.36];
    const K = [[0, [0.24, -0.36, 0.26]], [0.06, loc(-0.06, 0.05, -0.062)], [0.16, loc(0.075, 0.05, -0.062)], [0.24, loc(0.13, 0.12, -0.02)]];
    const span = (0.93 - 0.27) / take.length;
    take.forEach((_, i) => {
      const t = 0.27 + span * i;
      K.push([t + span * 0.16, loc(0.03, 0.055, 0)], [t + span * 0.34, loc(0.09, 0.14, -0.03)], [t + span * 0.52, wound], [t + span * 0.66, add(wound, [0, 0.012, 0])], [t + span * 0.8, wound], [t + span * 0.97, add(wound, [0.05, 0.05, 0.05])]);
    });
    K.push([1, [0.2, -0.4, 0.28]]);
    const p = curve(K, b);
    const i = Math.min(take.length - 1, Math.floor((b - 0.27) / span));
    const q = (b - 0.27 - span * i) / span;
    if (i >= 0 && q > 0.16 && q < 0.99) S.part(take[i], p, add([-0.4, -0.5, -0.55], [0, 0, 0]), [0, 1, 0]);
    S.pinch('R', p, [0.35, 1, -0.35]);
  },
  stitch(S, b) {
    const A = S.forearm(b);
    const n = 5;
    const sew = Math.max(0, Math.min(n, ((b - 0.09) / 0.55) * n));
    const at = (i) => 0.115 + 0.022 * i;
    if (b < 0.95) {
      const { p, n: up } = A.on(at((n - 1) / 2), 0, 0);
      S.part('cut', p, A.f, up);
    }
    for (let i = 0; i < sew - 0.4; i++) {
      const { p, n: up } = A.on(at(i), 0, 0.0015);
      S.part('stitch', p, A.f, up);
    }
    const wrap = step(0.72, 0.97, b) * 4;
    S.bands(A, 'band', 0.1, 0.225, 4, wrap);
    if (b < 0.67) {
      const i = Math.min(n - 1, Math.floor(sew));
      const q = b < 0.09 ? 0 : sew - i;
      const { p, n: up } = A.on(at(i), 0, 0);
      const lift = key([[0, 0.05], [0.3, 0], [0.45, 0.004], [0.8, 0.1], [1, 0.05]], q);
      const away = 1 - step(0, 0.09, b) + step(0.64, 0.67, b);
      const dir = unit(add(add(up.map((v) => v * 0.8), A.f, 0.6), A.side, 0.15));
      const tip = add(add(p, dir, lift), mix([0, 0, 0], [0.25, -0.25, -0.1], away));
      const hold = add(tip, dir, 0.115);
      S.part('forceps', hold, dir.map((v) => -v), A.f);
      if (q > 0.45 && q < 1 && away < 0.02) S.part('thread', p, add(tip, p, -1), A.f, [1, 1, Math.hypot(...add(tip, p, -1))]);
      S.bar('R', hold, dir, 0.008, HOLDS.press, 0.1, 0.024);
    } else S.winding(A, 'roll', 0.1 + 0.125 * (wrap / 4), wrap, 1 - step(0.67, 0.72, b) + step(0.97, 1, b), 'band');
  },
  drink(S, b) {
    const up = step(0.27, 0.42, b) * (1 - step(0.84, 0.94, b));
    S.lift = up;
    const gulp = up > 0.98 ? Math.sin((b - 0.42) * 46) * 0.004 : 0;
    const p = add(mix([-0.06, -0.095, 0.42], [-0.01, -0.062, 0.215], up), [0, gulp, 0]);
    const axis = unit(mix([0.1, 1, 0.12], [0.06, -0.36 - gulp * 8, -1], up));
    const front = flat([0.2, 0.1, -1], axis);
    S.part('can', p, front, axis);
    const pull = step(0.12, 0.2, b);
    S.part('tab', add(p, axis, 0.0665), add(front.map((v) => v * Math.cos(pull * 1.3)), axis, Math.sin(pull * 1.3)), axis);
    S.bar('L', add(p, axis, -0.018 - 0.02 * up), axis, 0.0245, HOLDS.mag);
    if (b < 0.34) {
      const q = curve([[0, [0.24, -0.36, 0.26]], [0.1, add(p, [0.012, 0.074, -0.012])], [0.14, add(p, [0.012, 0.074, -0.012])], [0.2, add(p, [0.02, 0.1, -0.03])], [0.34, [0.26, -0.38, 0.24]]], b);
      S.pinch('R', q, [0.6, 0.9, -0.5]);
    }
  },
  inject(S, b, { needle }) {
    const A = S.forearm(0);
    const { p, n } = A.on(0.15, 0.25, 0);
    const dir = unit(add(n, A.f, 0.6));
    const gap = key([[0, 0.13], [0.2, 0.15], [0.4, -0.004], [0.92, -0.004], [1, 0.05]], b);
    const c = add(p, dir, gap + 0.085);
    S.part(needle, c, dir.map((v) => -v), A.f);
    S.part('plunge', add(c, dir, 0.079 - 0.012 * step(0.42, 0.6, b)), dir.map((v) => -v), A.f);
    S.bar('R', c, dir, 0.0125, HOLDS.melee);
  },
  mend(S, b, { on, tool, patch, screws }) {
    const o = [-0.04, -0.085, 0.5];
    const f = unit([0.12, -0.42, 1]);
    const u = flat([0.05, 1, 0], f);
    const r = cross(u, f);
    const loc = (x, y, z) => add(add(add(o, r, x), u, y), f, z);
    S.part(on, o, f, u);
    S.bar('L', loc(-0.105, -0.02, 0.004), add(u, r, 0.15), 0.011, HOLDS.mag, 0.06, BAR + 0.011, 34);
    const front = on === 'helmet' ? -0.092 : -0.017;
    const put = step(0.03, 0.17, b);
    if (b < 0.25) {
      const p = add(loc(0.01, 0.01, front - 0.004), mix([0.2, -0.24, -0.08], [0, 0, 0], put));
      S.part(patch, p, f, u);
      p.splice(0, 3, ...add(p, [0.24, -0.34, -0.12], step(0.18, 0.25, b)));
      return S.pinch('R', add(p, r, 0.045), [0.6, 0.5, -0.8]);
    }
    S.part(patch, loc(0.01, 0.01, front - 0.004), f, u);
    const t = Math.max(0, Math.min(1, (b - 0.33) / 0.61));
    const away = 1 - step(0.25, 0.33, b) + step(0.95, 1, b);
    const spots = [[-0.02, 0.036], [0.042, 0.036], [0.042, -0.018], [-0.02, -0.018]];
    const i = Math.min(3, Math.floor(t * 4));
    const q = t * 4 - i;
    let [x, y] = spots[i];
    let lift = 0;
    let turn = 0;
    if (screws) {
      const to = spots[Math.min(3, i + 1)];
      const go = i < 3 ? step(0.76, 1, q) : 0;
      [x, y] = [x + (to[0] - x) * go, y + (to[1] - y) * go];
      lift = Math.sin(Math.PI * go) * 0.03;
      turn = Math.min(q, 0.76) * 22;
    } else {
      const a = t * Math.PI * 2 - 2.4;
      [x, y] = [0.01 + Math.cos(a) * 0.036, 0.01 + Math.sin(a) * 0.028];
      lift = Math.max(0, Math.sin(t * 60)) * (tool === 'sew' ? 0.022 : 0.003);
    }
    if (screws) spots.forEach(([a, c], n) => (n < i || (n === i && q > 0.1)) && S.part('screw', loc(a, c, front - 0.007), f, u));
    const back = unit(add(add(f.map((v) => -v), r, 0.75), u, -0.2));
    const tip = add(loc(x, y, front - 0.008), mix([0, 0, 0], [0.22, -0.28, -0.05], away));
    const c = add(tip, back, 0.105 + lift);
    S.part(tool, c, back.map((v) => -v), add(u.map((v) => v * Math.cos(turn)), r, Math.sin(turn)));
    if (tool === 'driver') S.bar('R', add(c, back, 0.02), back, 0.0125, HOLDS.melee);
    else S.bar('R', c, back, 0.008, HOLDS.press, 0.1, 0.024);
  },
};
export function drawMed(out, { id, b, k }, elbow = null, tint = 1) {
  const kind = kindOf(id);
  const S = new Scene(out, k, elbow, tint);
  ACTS[kind.act](S, b, kind);
  return { wrist: S.wrist, lift: S.lift };
}
const WHITE = [1.75, 1.7, 1.55];
const RAG = [1.05, 0.88, 0.62];
const RED = [1.15, 0.13, 0.1];
const STEEL = [0.95, 0.97, 1];
const DARK = [0.16, 0.16, 0.17];
const OLIVE = [0.42, 0.47, 0.27];
const NEEDLES = {
  med_regen: [[0.2, 0.75, 0.35]], med_morphine: [[0.6, 0.3, 0.85]], med_adrenaline: [[1.25, 0.16, 0.12], [1.3, 1, 0.2]],
  med_guard: [[0.18, 0.45, 1.1]], med_focus: [[1.35, 0.9, 0.12]], med_undying: [[0.12, 0.12, 0.13], [1.5, 1.05, 0.35]],
};
export function medGeo() {
  const o = {};
  const make = (name, fn, max = 1500) => fn((o[name] = new Geo(max)));
  const roll = (g, col, r, w, rough = 0) => {
    g.set('cloth', col).loft([[-w, 0.9], [-w + 0.002, 1], [w - 0.002, 1], [w, 0.9]].map(([z, k]) => ring(0, 0, z, r * k, r * k * (1 - rough), 2, 18)));
    for (const s of [-1, 1]) for (const k of [0.75, 0.5, 0.25]) g.set('cloth', col.map((v) => v * (k === 0.5 ? 0.6 : 0.85))).loft([[0, 1], [0.0012, 0.94]].map(([z, q]) => ring(0, 0, s * (w + z), r * k * q, r * k * q * (1 - rough), 2, 14)));
  };
  const band = (g, col, w) => {
    g.set('cloth', col).loft([[-w, 0.97], [-w * 0.8, 1.02], [0, 1.045], [w * 0.8, 1.02], [w, 0.97]].map(([z, k]) => ring(0, 0, z, k, k, 2, 20)), { cap: false });
    g.set('cloth', col.map((v) => v * 0.62)).loft([[w * 0.86, 1.012], [w * 1.02, 0.97]].map(([z, k]) => ring(0, 0, z, k * 1.004, k * 1.004, 2, 20)), { cap: false });
  };
  make('blood', (g) => {
    const spots = [[1, 0.012, 0.07, 0.013, 0.014], [1, -0.018, 0.05, 0.008, 0.02], [1, 0.016, 0.03, 0.006, 0.01], [-1, 0, 0.055, 0.028, 0.03], [-1, 0.014, 0.024, 0.014, 0.018]];
    spots.forEach(([s, y, z, a, b], i) => {
      g.set('leather', i % 2 ? [0.24, 0.02, 0.018] : [0.36, 0.028, 0.022]).loft([[0.004, 1], [(s > 0 ? 0.0165 : 0.0185) + i * 0.0002, 0.92], [(s > 0 ? 0.0175 : 0.0195) + i * 0.0002, 0.5]].map(([x, k]) => Array.from({ length: 14 }, (_, n) => {
        const t = (n / 14) * Math.PI * 2;
        const r = k * (1 + 0.22 * Math.sin(t * 3 + i) + 0.12 * Math.sin(t * 5 + i * 2));
        return [s * x, y + Math.cos(t) * a * r, z + Math.sin(t) * b * r];
      })));
    });
  });
  const strip = (g, col, w) => g.set('cloth', col).box(-w, -0.0007, 0, w, 0.0007, 1);
  make('roll', (g) => roll(g, WHITE, 0.025, 0.016));
  make('rag', (g) => roll(g, RAG, 0.026, 0.017, 0.12));
  make('strapRoll', (g) => roll(g, WHITE, 0.018, 0.011));
  make('band', (g) => band(g, WHITE, 0.0165));
  make('ragband', (g) => band(g, RAG, 0.0165));
  make('strap', (g) => band(g, WHITE, 0.017));
  make('bandstrip', (g) => strip(g, WHITE, 0.015));
  make('ragbandstrip', (g) => strip(g, RAG, 0.0155));
  make('strapstrip', (g) => strip(g, WHITE, 0.0105));
  make('board', (g) => {
    g.set('plank', [1.5, 1.2, 0.85]).box(-0.021, 0, -0.105, 0.021, 0.008, 0.105, 0.003);
    for (const z of [-0.075, 0.075]) g.set('cloth', [1.2, 1.1, 0.9]).box(-0.022, -0.001, z - 0.008, 0.022, 0.0095, z + 0.008, 0.002);
  });
  const kit = (name, col, hard, sign) => {
    make(name, (g) => {
      const mat = hard ? 'polymer' : 'cloth';
      g.set(mat, col).box(-0.09, 0, -0.055, 0.09, 0.006, 0.055, 0.004);
      for (const s of [-1, 1]) g.box(s * 0.087 - 0.003, 0.003, -0.055, s * 0.087 + 0.003, 0.052, 0.055, 0.002);
      for (const s of [-1, 1]) g.box(-0.088, 0.003, s * 0.052 - 0.003, 0.088, 0.052, s * 0.052 + 0.003, 0.002);
      g.set('cloth', DARK).box(-0.082, 0.006, -0.048, 0.082, 0.016, 0.048);
      g.set('cloth', WHITE).box(-0.07, 0.014, -0.03, -0.02, 0.043, 0.03, 0.004);
      for (const [x, z, c] of [[0.005, -0.02, [1.3, 0.6, 0.12]], [0.005, 0.02, [0.3, 0.7, 1.2]]]) g.set('polymer', c).loft([0.014, 0.044].map((y) => flatRing(x, y, z, 0.013, 0.013, 2, 12)));
      g.set('gunmetal', STEEL).box(0.03, 0.03, -0.035, 0.036, 0.034, 0.035, 0.001);
      g.box(0.045, 0.03, -0.035, 0.051, 0.034, 0.035, 0.001);
      g.set('polymer', DARK).box(-0.09, 0.046, -0.0575, 0.09, 0.05, -0.055);
      g.set('polymer', sign).box(-0.012, 0.012, -0.0565, 0.012, 0.04, -0.0545).box(-0.026, 0.02, -0.0565, 0.026, 0.032, -0.0545);
    }, 4000);
    make(`${name}lid`, (g) => {
      g.set(hard ? 'polymer' : 'cloth', col).box(-0.091, 0, -0.107, 0.091, 0.014, 0.002, 0.005);
      g.set('polymer', sign).box(-0.013, 0.0135, -0.082, 0.013, 0.0155, -0.022).box(-0.03, 0.0135, -0.065, 0.03, 0.0155, -0.039);
      g.set('cloth', DARK).box(-0.03, 0.01, -0.004, 0.03, 0.018, 0.006, 0.002);
    });
  };
  kit('kit', [1.1, 0.12, 0.09], false, WHITE);
  kit('mil', OLIVE, true, RED);
  make('gauze', (g) => {
    g.set('cloth', WHITE).box(-0.03, -0.026, -0.005, 0.03, 0.026, 0.005, 0.004);
    g.set('cloth', [1.5, 1.45, 1.3]).box(-0.026, -0.022, 0.004, 0.026, 0.022, 0.009, 0.003);
  });
  make('spray', (g) => {
    g.set('gunmetal', [0.3, 0.75, 0.85]).loft([[-0.055, 0.95], [-0.052, 1], [0.03, 1], [0.038, 0.6]].map(([y, k]) => flatRing(0, y, 0, 0.017 * k, 0.017 * k, 2, 16)));
    g.set('polymer', WHITE).loft([[0.036, 1], [0.052, 1], [0.055, 0.8]].map(([y, k]) => flatRing(0, y, 0, 0.0095 * k, 0.0095 * k, 2, 12)));
    g.set('polymer', RED).loft([-0.02, 0].map((y) => flatRing(0, y, 0, 0.0174, 0.0174, 2, 16)), { cap: false });
  });
  make('pin', (g) => {
    const wire = (pts, r) => g.loft(pts.map(([y, z], i) => {
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      return Array.from({ length: 6 }, (_, j) => {
        const t = (j / 6) * Math.PI * 2;
        return [Math.sin(t) * r, y + n[0] * Math.cos(t) * r, z + n[1] * Math.cos(t) * r];
      });
    }));
    g.set('gunmetal', [1.25, 1.27, 1.3]);
    wire(Array.from({ length: 17 }, (_, i) => [Math.sin((i / 16) * Math.PI * 2) * 0.0125, 0.0135 - Math.cos((i / 16) * Math.PI * 2) * 0.0125]), 0.0013);
    wire([[0, -0.026], [0, 0.002]], 0.0011);
  });
  make('lighter', (g) => {
    g.set('gunmetal', [1.1, 0.82, 0.34]).box(-0.0105, -0.03, -0.0058, 0.0105, 0.012, 0.0058, 0.002);
    g.set('gunmetal', STEEL).box(-0.009, 0.012, -0.0045, 0.006, 0.022, 0.0045, 0.0008);
    g.set('gunmetal', [1.1, 0.82, 0.34]).box(0.0105, 0.01, -0.0058, 0.027, 0.0135, 0.0058, 0.001).box(0.0235, 0.0135, -0.0058, 0.027, 0.029, 0.0058, 0.001);
  });
  make('cut', (g) => {
    g.set('leather', [0.95, 0.62, 0.48]).loft([[-0.06, 0.2], [-0.045, 0.9], [0, 1], [0.045, 0.9], [0.06, 0.2]].map(([z, k]) => ring(0, -0.005, z, 0.021 * k, 0.0085 * k, 2, 12)));
    g.set('leather', [0.85, 0.05, 0.04]).loft([[-0.05, 0.1], [-0.03, 1], [0.03, 1], [0.05, 0.1]].map(([z, k]) => ring(0, 0.0022, z, 0.0042 * k, 0.0024 * k, 2, 8)));
  });
  make('stitch', (g) => g.set('polymer', [0.1, 0.12, 0.3]).box(-0.0095, 0.001, -0.0011, 0.0095, 0.0038, 0.0011, 0.0008).box(-0.002, 0.002, -0.002, 0.002, 0.0052, 0.002, 0.001));
  make('thread', (g) => g.set('polymer', [0.12, 0.14, 0.35]).box(-0.0006, -0.0006, 0, 0.0006, 0.0006, 1));
  make('forceps', (g) => {
    g.set('gunmetal', STEEL);
    for (const s of [-1, 1]) {
      g.extrude([[-0.03, s * 0.012], [-0.03, s * 0.0085], [0.055, s * 0.001], [0.112, 0], [0.112, s * 0.0028], [0.055, s * 0.005]], -0.002, 0.002, 0.0008);
      g.loft([[-1, 0.0125], [1, 0.0125]].map(([x, r]) => ring(0, 0, 0, r, r, 2, 14).map(([a, c]) => [x * 0.0018, s * 0.019 + a, -0.041 + c])));
    }
    g.set('gunmetal', DARK);
    for (const s of [-1, 1]) g.loft([-1, 1].map((x) => ring(0, 0, 0, 0.0085, 0.0085, 2, 12).map(([a, c]) => [x * 0.0021, s * 0.019 + a, -0.041 + c])));
    g.set('gunmetal', STEEL).extrude([[0.108, 0], [0.112, -0.012], [0.106, -0.018], [0.109, -0.012], [0.105, 0]], -0.0006, 0.0006, 0);
  });
  make('can', (g) => {
    const R = 0.0265;
    const tin = (list, mat, col) => g.set(mat, col).loft(list.map(([y, k]) => flatRing(0, y, 0, R * k, R * k, 2, 24)));
    tin([[-0.067, 0.76], [-0.065, 0.88], [-0.06, 1]], 'gunmetal', STEEL);
    tin([[-0.06, 1.004], [0.056, 1.004]], 'gunmetal', [0.12, 0.34, 0.95]);
    tin([[0.056, 1], [0.064, 0.85], [0.066, 0.87], [0.0662, 0.82], [0.0635, 0.8]], 'gunmetal', STEEL);
    tin([[-0.052, 1.012], [-0.045, 1.012]], 'polymer', [1.6, 1.25, 0.18]);
    g.set('polymer', [1.9, 1.45, 0.2]);
    const P = (x, y) => [x, y, Math.sqrt(R * R - x * x) + 0.0006];
    for (const t of [[[0.009, 0.036], [-0.013, -0.002], [0.003, 0.004]], [[-0.009, -0.036], [0.013, 0.006], [-0.003, 0]]]) g.tri(...t.map(([x, y]) => P(x, y)), [[0, 0], [0.1, 0], [0, 0.1]], [0, 0, 1]);
  }, 3000);
  make('tab', (g) => g.set('gunmetal', [1.2, 1.22, 1.25]).box(-0.007, 0, -0.004, 0.007, 0.0014, 0.018, 0.0006));
  for (const [id, [col, cap = col]] of Object.entries(NEEDLES)) {
    make(id, (g) => {
      const tube = (list, mat, c) => g.set(mat, c).loft(list.map(([z, r]) => ring(0, 0, z, r, r, 2, 16)));
      tube([[-0.066, 0.0105], [-0.064, 0.0125], [0.044, 0.0125], [0.048, 0.0105]], 'polymer', col);
      tube([[-0.045, 0.0129], [0.018, 0.0129]], 'polymer', WHITE);
      tube([[0.024, 0.0131], [0.036, 0.0131]], 'polymer', [1.3, 1.25, 1]);
      tube([[0.046, 0.0095], [0.062, 0.0085], [0.066, 0.005]], 'polymer', cap);
      tube([[0.064, 0.0011], [0.088, 0.0008]], 'gunmetal', STEEL);
      for (const z of [-0.03, -0.012, 0.006]) tube([[z, 0.0131], [z + 0.005, 0.0131]], 'polymer', col);
    });
  }
  make('plunge', (g) => g.set('polymer', DARK).loft([[-0.004, 0.0088], [-0.002, 0.0098], [0.002, 0.0098], [0.014, 0.0062]].map(([z, r]) => ring(0, 0, z, r, r, 2, 14))));
  make('plate', (g) => {
    g.set('cloth', OLIVE).box(-0.105, -0.115, -0.014, 0.105, 0.115, 0.014, 0.01);
    g.set('cloth', OLIVE.map((v) => v * 0.7));
    for (const y of [-0.085, -0.055, 0.075]) g.box(-0.1, y - 0.007, -0.0165, 0.1, y + 0.007, -0.013, 0.001);
    for (const y of [-0.085, -0.055]) for (const x of [-0.07, -0.035, 0, 0.035, 0.07]) g.box(x - 0.0025, y - 0.0075, -0.018, x + 0.0025, y + 0.0075, -0.0145, 0.0008);
    g.set('leather', [0.1, 0.09, 0.08]).loft([[0, 1], [0.0012, 0.8]].map(([z, k]) => ring(0.01, 0.01, -0.0142 - z, 0.024 * k, 0.017 * k, 2, 9)));
  });
  make('helmet', (g) => {
    g.set('polymer', OLIVE).loft([[0.03, 1.03], [0.02, 1.05], [-0.01, 1.02], [-0.045, 0.9], [-0.072, 0.66], [-0.088, 0.34], [-0.0925, 0.06]].map(([z, k]) => ring(0, 0, z, 0.098 * k, 0.118 * k, 2.2, 22)), { cap: false });
    g.set('polymer', OLIVE.map((v) => v * 0.6)).loft([[0.033, 1], [0.034, 1.07], [0.02, 1.075], [0.019, 1]].map(([z, k]) => ring(0, 0, z, 0.098 * k, 0.118 * k, 2.2, 22)), { cap: false });
    g.set('leather', DARK).loft([[0.028, 0.95], [-0.02, 0.9]].map(([z, k]) => ring(0, 0, z, 0.098 * k, 0.118 * k, 2.2, 18)), { cap: false, flip: true });
    g.set('polymer', DARK).box(-0.0025, -0.005, -0.0945, 0.03, 0.0, -0.09).box(0.012, -0.02, -0.0935, 0.016, 0.02, -0.088);
  });
  make('patch', (g) => {
    g.set('cloth', [0.62, 0.6, 0.36]).box(-0.036, -0.028, -0.002, 0.036, 0.028, 0.002, 0.0015);
    g.set('cloth', [1.3, 1.25, 1]);
    for (let i = 0; i < 8; i++) for (const y of [-0.0245, 0.0245]) g.box(-0.031 + i * 0.0082, y - 0.0008, -0.0028, -0.026 + i * 0.0082, y + 0.0008, -0.0018);
    for (let i = 0; i < 6; i++) for (const x of [-0.0325, 0.0325]) g.box(x - 0.0008, -0.021 + i * 0.0078, -0.0028, x + 0.0008, -0.0165 + i * 0.0078, -0.0018);
  });
  make('putty', (g) => g.set('polymer', [1.15, 1.1, 0.95]).loft([[0.006, 1], [0, 1], [-0.0035, 0.75], [-0.0045, 0.2]].map(([z, k]) => ring(0, 0, z, 0.036 * k, 0.026 * k, 2.4, 14))));
  make('ceramic', (g) => {
    g.set('stone', [1.35, 1.3, 1.1]).box(-0.036, -0.034, -0.005, 0.052, 0.052, 0.003, 0.003);
    g.set('polymer', DARK).box(-0.008, 0.003, -0.0056, 0.022, 0.014, -0.0045);
  });
  make('shell', (g) => g.set('polymer', [0.55, 0.6, 0.36]).box(-0.034, -0.03, -0.004, 0.05, 0.048, 0.006, 0.004));
  make('screw', (g) => {
    g.set('gunmetal', STEEL).loft([[0.002, 1], [-0.002, 0.8]].map(([z, k]) => ring(0, 0, z, 0.0048 * k, 0.0048 * k, 2, 10)));
    g.set('gunmetal', DARK).box(-0.0034, -0.0006, -0.0026, 0.0034, 0.0006, -0.0018).box(-0.0006, -0.0034, -0.0026, 0.0006, 0.0034, -0.0018);
  });
  make('driver', (g) => {
    g.set('polymer', [1.1, 0.14, 0.08]).loft([[-0.055, 0.7], [-0.05, 1], [-0.02, 1.05], [0.012, 0.95], [0.02, 0.7]].map(([z, k]) => ring(0, 0, z, 0.0128 * k, 0.0128 * k, 3.4, 14)));
    g.set('gunmetal', STEEL).loft([[0.018, 0.0034], [0.095, 0.003], [0.105, 0.0014]].map(([z, r]) => ring(0, 0, z, r, r, 2, 10)));
  });
  make('sew', (g) => {
    g.set('plank', [1.3, 0.9, 0.55]).loft([[-0.05, 0.5], [-0.044, 1], [-0.01, 0.95], [0.02, 0.6]].map(([z, k]) => ring(0, 0, z, 0.0095 * k, 0.0095 * k, 2, 12)));
    g.set('gunmetal', STEEL).loft([[0.018, 0.0026], [0.09, 0.0018], [0.105, 0.0004]].map(([z, r]) => ring(0, 0, z, r, r, 2, 8)));
  });
  make('resin', (g) => {
    g.set('polymer', WHITE).loft([[-0.055, 0.7], [-0.052, 1], [0.045, 1], [0.055, 0.5]].map(([z, k]) => ring(0, 0, z, 0.0118 * k, 0.0118 * k, 2, 14)));
    g.set('polymer', RED).loft([[0.05, 0.0062], [0.075, 0.0045], [0.105, 0.0014]].map(([z, r]) => ring(0, 0, z, r, r, 2, 10)));
    g.set('polymer', RED).loft([-0.03, 0.01].map((z) => ring(0, 0, z, 0.0121, 0.0121, 2, 14)), { cap: false });
  });
  return o;
}
