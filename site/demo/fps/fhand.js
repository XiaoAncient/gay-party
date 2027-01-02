
import { Geo, ring } from './fshape.js';
const RAD = Math.PI / 180;
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => v.map((q) => q / (Math.hypot(...v) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const FINGERS = [[0.0305, 0.086, 0.96], [0.0102, 0.091, 1.04], [-0.0102, 0.087, 0.98], [-0.0295, 0.078, 0.82]];
const SEG = [0.04, 0.026, 0.02];
const THUMB = [0.036, 0.031, 0.024];
const THUMB_AT = [-0.008, 0.024, 0.022];
const PALM = 0.0135;
const THICK = 0.0092;
function wrap(R, r, f, [, base, k], loose = 0) {
  let p = [0, base];
  let a = 0;
  const out = [];
  for (const len of SEG) {
    let best = a;
    for (let q = a; q <= a + 95 * RAD; q += RAD) {
      const d = [-Math.sin(q), Math.cos(q)];
      let near = 9;
      for (let t = 0; t <= 1.001; t += 0.125) near = Math.min(near, Math.hypot(p[0] + d[0] * len * k * t - r, p[1] + d[1] * len * k * t - f));
      if (near < R + THICK - 0.0015 && q > a) break;
      best = q;
    }
    best -= loose * RAD;
    out.push((best - a) / RAD);
    p = [p[0] - Math.sin(best) * len * k, p[1] + Math.cos(best) * len * k];
    a = best;
  }
  return out;
}
function pose(R, f, { index = null, thumb, depth = PALM + R, loose = 0, slant = 0 } = {}) {
  const at = [-depth, f];
  const fingers = FINGERS.map((q, i) => (i === 0 && index ? index : wrap(R, -depth, f + q[0] * slant, q, loose)));
  return { v: [...fingers.flat(), ...thumb.flat()], at };
}
const dirs = (side, r, f) => {
  const R = unit(r);
  const F = unit(add(f, R, -dot(f, R)));
  return { r: R, f: F, u: side > 0 ? cross(F, R) : cross(R, F) };
};
const hold = (side, r, f, p) => ({ ...dirs(side, r, f), ...p });
const wrapThumb = [[62, 18], [20, 8], [-12, 0]];
const KNIFE = [0.1, -0.86, 0.5];
export const HOLDS = {
  grip: hold(1, [0.97, 0, 0.22], [-0.2, -0.22, 0.95], pose(0.0175, 0.058, { index: [28, 34, 22], thumb: wrapThumb })),
  wrist: hold(1, [0.94, 0.12, 0.26], [-0.24, -0.5, 0.83], pose(0.02, 0.058, { index: [24, 34, 22], thumb: wrapThumb })),
  bolt: hold(1, [0.62, 0.78, 0.05], [-0.5, 0.1, 0.86], pose(0.009, 0.098, { depth: 0.026, thumb: [[48, 8], [30, 0], [14, 0]] })),
  melee: hold(1, [0.92, 0.1, 0], KNIFE, pose(0.0165, 0.06, { thumb: wrapThumb, slant: 0.55 })),
  loose: hold(1, [0.92, 0.1, 0], KNIFE, pose(0.034, 0.066, { index: [16, 34, 30], depth: 0.032, thumb: [[20, 34], [10, 14], [4, 4]] })),
  meleeL: hold(-1, [-0.62, -0.78, 0], [0.68, -0.5, 0.54], pose(0.0165, 0.06, { thumb: wrapThumb, slant: 0.55 })),
  fore: hold(-1, [-0.42, -0.88, 0.2], [0.72, 0, 0.66], pose(0.026, 0.06, { thumb: [[40, 30], [22, 20], [8, 8]] })),
  cup: hold(-1, [-0.95, -0.12, 0.28], [0.3, -0.12, 0.94], pose(0.034, 0.062, { thumb: [[30, 26], [8, 10], [-4, 0]] })),
  mag: hold(-1, [-0.8, -0.18, 0.56], [0.58, 0.3, 0.75], pose(0.021, 0.064, { thumb: wrapThumb })),
  hook: hold(-1, [-0.1, -0.95, 0.1], [0.86, 0.16, 0.46], pose(0.01, 0.1, { depth: 0.026, thumb: [[20, 34], [14, 20], [8, 8]] })),
  slide: hold(-1, [-0.3, 0.95, -0.12], [0.95, 0.2, 0.2], pose(0.0145, 0.088, { depth: 0.024, thumb: [[40, -14], [22, 0], [8, 0]] })),
  lever: hold(-1, [-0.62, 0.78, 0.05], [0.5, 0.1, 0.86], pose(0.009, 0.098, { depth: 0.026, thumb: [[48, 8], [30, 0], [14, 0]] })),
  shell: hold(-1, [-0.3, -0.93, -0.05], [0.42, 0.12, 0.88], pose(0.0105, 0.112, { depth: 0.03, thumb: [[44, 16], [26, 6], [10, 0]] })),
  press: hold(1, [0.72, 0.66, -0.2], [-0.42, 0.2, 0.88], pose(0.0055, 0.106, { depth: 0.026, thumb: [[52, 10], [24, 2], [6, 0]] })),
  ball: hold(1, [0.92, 0.1, 0], KNIFE, pose(0.0315, 0.064, { thumb: [[44, 26], [18, 12], [2, 4]] })),
  can: hold(1, [0.92, 0.1, 0], KNIFE, pose(0.0255, 0.062, { thumb: [[52, 22], [20, 10], [0, 2]] })),
  open: hold(-1, [-0.7, -0.6, 0.2], [0.55, 0.25, 0.8], pose(0.045, 0.075, { thumb: [[24, 36], [14, 24], [8, 12]] })),
};
const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const between = (a, b, k) => (a === b ? HOLDS[a] : mixHold(HOLDS[a], HOLDS[b], k));
export function mixHold(A, B, k) {
  if (k <= 0) return A;
  if (k >= 1) return B;
  const f = unit(lerp(A.f, B.f, k));
  const r0 = lerp(A.r, B.r, k);
  const r = unit(add(r0, f, -dot(r0, f)));
  const c = cross(f, r);
  return { f, r, u: dot(cross(A.f, A.r), A.u) < 0 ? c.map((v) => -v) : c, v: lerp(A.v, B.v, k), at: lerp(A.at, B.at, k) };
}
export function handFrame(M, p, h) {
  const turn = (d) => M.r.map((v, i) => v * d[0] + M.u[i] * d[1] + M.f[i] * d[2]);
  const r = turn(h.r);
  const u = turn(h.u);
  const f = turn(h.f);
  const c = M.o.map((v, i) => v + M.r[i] * p[0] + M.u[i] * p[1] + M.f[i] * p[2]);
  return { o: c.map((v, i) => v - r[i] * h.at[0] - f[i] * h.at[1]), r, u, f };
}
export function drawHand(out, H, h, tint = 1) {
  out.add('hand.palm', H, tint);
  const { v } = h;
  FINGERS.forEach(([y, z, k], i) => {
    let o = H.o.map((q, j) => q + H.u[j] * y + H.f[j] * z);
    let a = 0;
    const fan = (y / 0.0305) * 0.07 * Math.max(0, 1 - v[i * 3] / 60);
    SEG.forEach((len, n) => {
      a += v[i * 3 + n] * RAD;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const f = unit(H.f.map((q, j) => q * c - H.r[j] * s + H.u[j] * fan));
      const r = H.r.map((q, j) => q * c + H.f[j] * s);
      out.add(`hand.f${n}`, { o, r: r.map((q) => q * k), u: H.u.map((q) => q * k), f: f.map((q) => q * k) }, tint);
      o = add(o, f, len * k);
    });
  });
  let o = H.o.map((q, j) => q + H.r[j] * THUMB_AT[0] + H.u[j] * THUMB_AT[1] + H.f[j] * THUMB_AT[2]);
  THUMB.forEach((len, n) => {
    const a = v[12 + n * 2] * RAD;
    const e = v[13 + n * 2] * RAD;
    const f = H.f.map((q, j) => (q * Math.cos(a) - H.r[j] * Math.sin(a)) * Math.cos(e) + H.u[j] * Math.sin(e));
    const u = unit(add(H.u, f, -dot(H.u, f)));
    out.add(`hand.t${n}`, { o, r: cross(u, f).map((q) => q * (dot(cross(u, f), H.r) < 0 ? -1 : 1)), u, f }, tint);
    o = add(o, f, len);
  });
}
export const REACH = { flex: [[-34, -50], [34, 50]], side: [[-10, -20], [20, 32]] };
export function bendOf(H, arm) {
  const a = unit(arm);
  const [r, u, f] = [H.r, H.u, H.f].map((v) => dot(a, unit(v)));
  return [Math.atan2(r, f) / RAD, Math.asin(Math.max(-1, Math.min(1, u))) / RAD];
}
const soft = (v, [lo, hi]) => {
  const [from, to] = v < 0 ? lo : hi;
  const [over, room] = [Math.abs(v) - Math.abs(from), Math.abs(to) - Math.abs(from)];
  return over <= 0 ? v : Math.sign(v) * (Math.abs(from) + room * (1 - Math.exp(-over / room)));
};
export function easeElbow(H, elbow) {
  const arm = H.o.map((v, i) => v - elbow[i]);
  const was = bendOf(H, arm);
  const now = [soft(was[0], REACH.flex), soft(was[1], REACH.side)];
  if (now[0] === was[0] && now[1] === was[1]) return lowElbow(elbow);
  const [a, b] = now.map((v) => v * RAD);
  const [r, u, f] = [H.r, H.u, H.f].map(unit);
  const n = Math.hypot(...arm);
  return lowElbow(H.o.map((v, i) => v - n * (Math.cos(b) * (Math.cos(a) * f[i] + Math.sin(a) * r[i]) + Math.sin(b) * u[i])));
}
const TOP = -0.12;
const lowElbow = ([x, y, z]) => [x, y <= TOP ? y : TOP + 0.04 * (1 - Math.exp((TOP - y) / 0.04)), z];
const ARM = 0.42;
export function drawArm(out, W, elbow, up, tint = 1) {
  const d = W.map((v, i) => v - elbow[i]);
  const f = unit(d);
  const u = unit(add(up, f, -dot(up, f)));
  const k = Math.max(1, Math.hypot(...d) / ARM);
  out.add('sleeve', { o: add(W, f, 0.004), r: cross(f, u), u, f: f.map((v) => v * k) }, tint);
}
const GLOVE = [0.15, 0.142, 0.118];
const PAD = [0.1, 0.098, 0.092];
function bone(g, len, a, b, tip = false) {
  const rings = [];
  for (const [z, k] of [[-0.98, 0.2], [-0.8, 0.6], [-0.45, 0.9], [0, 1]]) rings.push(ring(0, 0, z * a, a * k * 0.94, a * k, 2.2, 12));
  for (const t of [0.35, 0.7]) rings.push(ring(0, 0, len * t, (a + (b - a) * t) * 0.93, (a + (b - a) * t) * 0.985, 2.2, 12));
  for (const [z, k] of [[0, 1], [0.45, 0.9], [0.8, 0.6], [0.98, 0.2]]) rings.push(ring(tip ? -b * 0.12 * z : 0, 0, len + z * b * (tip ? 0.7 : 1), b * k * 0.94, b * k, 2.2, 12));
  g.loft(rings);
}
export function buildHand() {
  const part = (fn) => {
    const g = new Geo(400);
    fn(g);
    return g;
  };
  const pad = (g, x, z, a, b, l) => {
    g.set('polymer', PAD);
    g.loft([[-1, 0.35], [-0.7, 0.85], [0, 1], [0.7, 0.85], [1, 0.35]].map(([t, k]) => ring(x, 0, z + t * l, a * k, b * k, 2.6, 10)));
  };
  return {
    palm: part((g) => {
      g.set('cloth', GLOVE);
      g.loft([[-0.036, 0.005, 0.007], [-0.033, 0.0125, 0.017], [-0.025, 0.018, 0.024], [-0.012, 0.0185, 0.0268], [0.008, 0.0185, 0.0325], [0.03, 0.0175, 0.039], [0.055, 0.0155, 0.0415], [0.075, 0.0138, 0.041], [0.088, 0.0112, 0.0385], [0.096, 0.006, 0.034]].map(([z, a, b]) => ring(0, 0, z, a, b, 2.5, 20)));
      g.set('leather', [0.15, 0.135, 0.115]);
      g.loft([[-0.004, 0.006, 0.008], [0.006, 0.0125, 0.0145], [0.022, 0.0145, 0.0165], [0.04, 0.0115, 0.0135], [0.052, 0.005, 0.007]].map(([z, a, b]) => ring(-0.0085, 0.021, z, a, b, 2.1, 12)));
      g.loft([[0.0, 0.004, 0.012], [0.012, 0.0075, 0.03], [0.05, 0.0075, 0.036], [0.078, 0.0065, 0.036], [0.086, 0.003, 0.03]].map(([z, a, b]) => ring(-0.0105, 0, z, a, b, 2.8, 14)));
      g.set('cloth', [0.12, 0.114, 0.098]);
      g.loft([[-0.014, 0.0192, 0.0272], [-0.0125, 0.0202, 0.0282], [0.0005, 0.02, 0.0308], [0.002, 0.0189, 0.0302]].map(([z, a, b]) => ring(0, 0, z, a, b, 2.5, 20)));
    }),
    f0: part((g) => {
      g.set('cloth', GLOVE);
      bone(g, SEG[0], 0.0105, THICK);
      pad(g, 0.0075, 0.001, 0.0052, 0.0082, 0.009);
    }),
    f1: part((g) => {
      g.set('cloth', GLOVE);
      bone(g, SEG[1], THICK, 0.0087);
      pad(g, 0.0062, 0.013, 0.0036, 0.0062, 0.0075);
    }),
    f2: part((g) => {
      g.set('leather', [0.17, 0.155, 0.13]);
      bone(g, SEG[2], 0.0087, 0.0078, true);
    }),
    t0: part((g) => {
      g.set('cloth', GLOVE);
      bone(g, THUMB[0], 0.0145, 0.0112);
    }),
    t1: part((g) => {
      g.set('cloth', GLOVE);
      bone(g, THUMB[1], 0.0112, 0.01);
      pad(g, 0.0072, 0.015, 0.0036, 0.0064, 0.009);
    }),
    t2: part((g) => {
      g.set('leather', [0.17, 0.155, 0.13]);
      bone(g, THUMB[2], 0.01, 0.0086, true);
    }),
  };
}
