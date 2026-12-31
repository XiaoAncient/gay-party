
import { DRAW } from './fdata.js';
import { CHARM } from './fgold.js';
import { lookAct, lookTime } from './flook.js';
import { at, curve, joint, key } from './fmodel.js';
import { shapeOf } from './fspec.js';
import { ease, spinBeats } from './ftricks.js';
const O = [0, 0, 0, 0, 0, 0];
const ALL = 9;
const LEFT_OFF = [[0.02, 0], [0.12, 1], [0.86, 1], [0.98, 0]];
export const SHOWS = {
  rifle_silenced: {
    hand: [[0, O], [0.13, [0.06, 0.16, 0.2, 0.1, -1.24, -0.12]], [0.34, [0.05, 0.18, 0.16, 0.14, -1.32, -0.42]], [0.54, [0, 0.17, 0.24, 0.06, -1.36, -0.1]], [0.7, [-0.09, 0.17, 0.36, 0, -1.45, 0]], [0.86, [-0.02, 0.13, 0.24, 0, -1.2, 0]], [1, O]],
    spin: [[0, 0.58, 0.87, 1]], open: [[0.55, 0], [0.62, 1], [0.82, 1], [0.88, 0]], off: LEFT_OFF,
    turn: [[0.13, 0], [0.56, 2]], power: [[0.1, 1], [0.26, 1.7], [0.5, 2.2], [0.8, 1.5], [1, 1]], head: [[0, -0.5], [0.12, -0.5], [0.54, 0.75]], dim: [[0, 1], [0.1, 0.12]], crest: [[0.12, 0], [0.2, 0.8], [0.5, 0.8], [0.56, 0]],
    beats: [[0.16, 'hiss'], [0.4, 'hiss']],
  },
  shotgun_foreman: {
    hand: [[0, O], [0.13, [0.07, 0.17, 0.24, 0.12, -1.22, -0.1]], [0.22, [0.07, 0.21, 0.24, 0.16, -1.26, -0.1]], [0.28, [0.07, 0.13, 0.24, 0.02, -1.26, -0.08]], [0.38, [0.07, 0.21, 0.24, 0.18, -1.3, -0.12]], [0.44, [0.07, 0.12, 0.24, 0, -1.3, -0.08]], [0.56, [0.07, 0.07, 0.3, -0.08, -1.36, 0]], [0.7, [-0.04, 0.12, 0.4, 0, -1.44, 0]], [0.84, [0.02, 0.06, 0.28, -0.06, -1.3, 0]], [1, O]],
    spin: [[0, 0.56, 0.83, 1, 0.14]], fly: [[0.56, 0.83, 0.15]], open: [[0.53, 0], [0.58, 1], [0.79, 1], [0.85, 0]], off: LEFT_OFF,
    power: [[0, 1], [0.1, 0.35], [0.26, 0.35], [0.29, 1.5], [0.38, 0.8], [0.42, 0.8], [0.45, 1.9], [0.7, 1.5], [1, 1]], swing: [[0.12, 0], [0.18, -0.5], [0.29, 0.7], [0.36, -0.5], [0.45, 0.9], [0.55, -0.6], [0.66, 0.35], [0.76, -0.15], [0.84, 0.5], [0.92, -0.2], [1, 0]],
    beats: [[0.28, 'clank'], [0.44, 'clank'], [0.45, 'heat']],
  },
  sniper_mist: {
    hand: [[0, O], [0.12, [-0.12, -0.34, 0.3, 1.3, -0.3, 0.7]], [0.3, [-0.135, -0.36, 0.25, 1.42, -0.3, 1.25]], [0.44, [-0.13, -0.35, 0.26, 1.4, -0.3, 1.0]], [0.57, [0.04, 0.12, 0.5, 0.1, -1.36, 0]], [0.72, [0.03, 0.14, 0.52, 0, -1.45, 0]], [0.88, [0.04, 0.1, 0.42, 0, -1.25, 0]], [1, O]],
    spin: [[0, 0.55, 0.89, 2, 0.22]], fly: [[0.55, 0.89, 0.06]], open: [[0.52, 0], [0.58, 1], [0.84, 1], [0.9, 0]], off: LEFT_OFF,
    power: [[0.08, 1], [0.2, 1.5], [0.44, 1.9], [0.8, 1.5], [1, 1]], head: [[0, -0.4], [0.1, -0.4], [0.18, 0.36], [0.44, 0.86], [0.5, 1.2]], dim: [[0, 1], [0.1, 0.05]], crest: [[0.16, 0], [0.2, 1.4], [0.42, 1.4], [0.48, 0]],
    swing: [[0.1, 0], [0.18, 0.5], [0.28, -0.35], [0.38, 0.22], [0.48, -0.1], [0.6, 0.6], [0.76, -0.5], [0.9, 0.3], [1, 0]], mist: [[0.12, 0], [0.18, 1], [0.8, 1], [0.92, 0]],
    beats: [[0.2, 'bell', 0], [0.27, 'bell', 1], [0.34, 'bell', 2], [0.41, 'bell', 3]],
  },
  rifle_mil: {
    hand: [[0, O], [0.12, [-0.12, -0.15, 0.4, 1.4, -0.12, 0.95]], [0.22, [-0.125, -0.145, 0.38, 1.45, -0.12, 1.2]], [0.3, [-0.125, -0.18, 0.38, 1.45, -0.12, 1.2]], [0.52, [-0.12, -0.16, 0.38, 1.42, -0.12, 0.95]], [0.62, [0.02, 0.1, 0.36, 0.2, -1.3, 0]], [0.72, [-0.08, 0.16, 0.42, 0, -1.45, 0]], [0.88, [0, 0.1, 0.28, 0, -1.2, 0]], [1, O]],
    spin: [[2, 0.27, 0.52, 2], [0, 0.6, 0.87, 1]], fly: [[0.27, 0.52, 0.11]], open: [[0.25, 0], [0.3, 1], [0.47, 1], [0.53, 0], [0.57, 0], [0.63, 1], [0.82, 1], [0.88, 0]], off: LEFT_OFF,
    power: [[0.08, 1], [0.16, 1.8], [0.24, 1], [0.34, 2.2], [0.44, 1.1], [0.54, 2.4], [0.8, 1.3], [1, 1]], head: [[0, -0.4], [0.08, -0.4], [0.24, 0.8]], dim: [[0, 1], [0.08, 0.08]], crest: [[0.1, 0], [0.14, 1.2], [0.22, 1.2], [0.25, 0]],
    beats: [[0.12, 'snap'], [0.535, 'snap'], [0.63, 'snap']],
  },
  smg_sup556: {
    hand: [[0, O], [0.13, [0.05, 0.16, 0.18, 0.08, -1.26, -0.12]], [0.34, [0.045, 0.17, 0.15, 0.1, -1.32, -0.3]], [0.5, [-0.02, 0.17, 0.26, 0.02, -1.4, 0]], [0.72, [-0.1, 0.17, 0.34, 0, -1.46, 0]], [0.87, [-0.02, 0.12, 0.22, 0, -1.2, 0]], [1, O]],
    spin: [[0, 0.46, 0.89, 3]], open: [[0.44, 0], [0.5, 1], [0.84, 1], [0.9, 0]], off: LEFT_OFF,
    power: [[0.09, 1], [0.13, 0.04], [0.15, 0.9], [0.165, 0.05], [0.19, 1.2], [0.21, 1.2], [0.42, 1.9], [0.8, 1.6], [1, 1]], head: [[0, -0.45], [0.19, -0.45], [0.42, 0.7]], dim: [[0, 1], [0.12, 0.03]], crest: [[0.19, 0], [0.22, 2], [0.4, 2], [0.44, 0]],
    beats: [[0.15, 'beep', 0], [0.19, 'beep', 0], [0.27, 'beep', 1], [0.34, 'beep', 2], [0.41, 'beep', 3]],
  },
  bow_steel: {
    hand: [[0, O], [0.14, [-0.1, -0.12, 0.3, 1.15, -0.1, 0]], [0.28, [-0.12, -0.13, 0.24, 1.25, -0.16, 0.16]], [0.42, [-0.1, -0.12, 0.27, 1.2, -0.1, -0.12]], [0.54, [-0.1, -0.1, 0.34, 1.1, -0.1, 0]], [0.66, [-0.02, -0.02, 0.36, 0.5, -0.8, 0]], [0.76, [-0.05, 0.1, 0.4, 0, -1.3, 0]], [0.88, [0.05, 0.05, 0.3, 0, -1.15, 0]], [1, O]],
    spin: [[2, 0.4, 0.62, 1], [0, 0.66, 0.88, 1, 0.08]], fly: [[0.66, 0.88, 0.14]], open: [[0.38, 0], [0.44, 1], [0.58, 1], [0.63, 0], [0.64, 0], [0.69, 1], [0.84, 1], [0.89, 0]], off: LEFT_OFF,
    power: [[0.08, 1], [0.16, 2.3], [0.2, 0.7], [0.24, 2.3], [0.3, 0.7], [0.35, 2.6], [0.42, 1.2], [0.8, 1.6], [1, 1]],
    beats: [[0.16, 'drip'], [0.24, 'drip'], [0.35, 'drip']],
  },
  sniper_amr: {
    hand: [[0, O], [0.18, [0.6, 0.1, 0.36, 0.06, -1.3, -0.05]], [0.36, [0.92, 0.13, 0.22, 0.05, -1.52, -0.12]], [0.5, [1.0, 0.12, 0.17, 0.08, -1.58, -0.08]], [0.64, [0.98, 0.12, 0.19, 0.1, -1.56, -0.04]], [0.82, [0.12, -0.02, 0.06, 0.42, -0.5, 0.08]], [0.92, [0.01, -0.03, 0, -0.06, -0.04, 0]], [1, O]],
    off: [[0.02, 0], [0.12, 1], [0.76, 1], [0.92, 0]], bump: [[0.88, 0], [0.925, 1], [1, 0]], shake: [[0.4, 0], [0.47, 1], [0.6, 1], [0.66, 0]], fire: [[0.45, 0], [0.49, 1], [0.6, 1], [0.66, 0]],
    power: [[0.1, 1], [0.3, 1.6], [0.44, 2], [0.48, 3.4], [0.62, 3], [0.74, 1.6], [1, 1]], head: [[0, -0.5], [0.14, -0.5], [0.45, 1.5]], dim: [[0, 1], [0.12, 0.05]], crest: [[0.14, 0], [0.2, 1.6], [0.42, 1.6], [0.47, 0]],
    beats: [[0.18, 'growl'], [0.46, 'roar'], [0.91, 'clank']],
  },
};
export const yAct = (id, loaded = true) => (SHOWS[shapeOf(id)] ? 'show' : lookAct(id, loaded));
export function yTime(id, loaded = true) {
  const T = lookTime(lookAct(id, loaded));
  return SHOWS[shapeOf(id)] ? DRAW.show[shapeOf(id)] + T - DRAW.show.join : T;
}
export function showParts(id, loaded, b) {
  const act = lookAct(id, loaded);
  const T = yTime(id, loaded);
  const one = DRAW.show[shapeOf(id)];
  const s = (b * T) / one;
  return { s: s < 1 ? Math.max(0, s) : null, act, b: Math.max(0, (b * T - one + DRAW.show.join) / lookTime(act)) };
}
const PLAIN = { power: 1, head: ALL, crest: 0, dim: 1 };
export function showPose(id, b, w = 1) {
  const S = SHOWS[id];
  const k = w * w * (3 - 2 * w);
  const get = (name, d = 0) => (S[name] ? key(S[name], b) : d);
  const spin = [0, 0, 0];
  let pivot = null;
  for (const [axis, from, to, n, z] of S.spin ?? []) {
    const q = n * ease(Math.max(0, Math.min(1, (b - from) / (to - from))));
    spin[axis] += q;
    if (b > from && b < to) pivot = z ?? null;
  }
  let fly = 0;
  for (const [from, to, h] of S.fly ?? []) if (b > from && b < to) fly += h * 4 * ((b - from) / (to - from)) * ((to - b) / (to - from));
  const hand = curve(S.hand, b).map((v) => v * k);
  const shake = get('shake') * k;
  if (shake) {
    hand[1] += Math.sin(b * 420) * 0.0035 * shake;
    hand[3] += Math.sin(b * 510 + 1) * 0.012 * shake;
    hand[5] += Math.sin(b * 390 + 2) * 0.014 * shake;
  }
  const turn = get('turn');
  return {
    hand, spin: spin.map((v) => (v - Math.round(v)) * k * Math.PI * 2), pivot, fly: fly * k, open: get('open') * k, off: get('off') * k, bump: get('bump') * k,
    on: key([[0, 0], [0.12, 1], [0.88, 1], [1, 0]], b) * k,
    charm: { turn: (turn - Math.round(turn)) * k, swing: get('swing') * k }, fire: get('fire') * k, mist: get('mist') * k,
    shine: [1 + (get('power', 1) - 1) * k, get('head', ALL), get('crest') * k, 1 + (get('dim', 1) - 1) * k],
  };
}
export const SHINE = [PLAIN.power, PLAIN.head, PLAIN.crest, PLAIN.dim];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => v.map((n) => n / (Math.hypot(...v) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function charmAt(id, M, { turn = 0, swing = 0 } = {}) {
  const C = CHARM[id];
  if (C.y !== undefined) {
    if (!turn) return M;
    const J = joint(M, 0, C.y, 0, 0, 0, turn * Math.PI * 2);
    return { ...J, o: at(J, 0, -C.y, 0) };
  }
  if (C.from) {
    const down = [-M.r[1], -M.u[1], 0];
    const q = Math.max(-1.7, Math.min(0.1, Math.atan2(down[0], -down[1] + 1e-6)) - Math.abs(swing) * 0.8);
    const ax = unit(C.from.map((v, i) => v - C.to[i]));
    const [c, s] = [Math.cos(q), Math.sin(q)];
    const spin = (v) => {
      const p = v.map((n, i) => n - C.from[i]);
      const x = cross(ax, p);
      const d = dot(ax, p) * (1 - c);
      return p.map((n, i) => n * c + x[i] * s + ax[i] * d);
    };
    const o = spin([0, 0, 0]).map((n, i) => n + C.from[i]);
    const turnOf = (v) => {
      const e = spin(v.map((n, i) => n + C.from[i]));
      return [0, 1, 2].map((i) => M.r[i] * e[0] + M.u[i] * e[1] + M.f[i] * e[2]);
    };
    return { o: at(M, ...o), r: turnOf([1, 0, 0]), u: turnOf([0, 1, 0]), f: turnOf([0, 0, 1]) };
  }
  const u = [0, 1, 0];
  const r = Math.hypot(M.r[0], M.r[2]) > 1e-3 ? unit([M.r[0], 0, M.r[2]]) : [1, 0, 0];
  const J = joint({ o: at(M, 0, C.at[0], C.at[1]), r, u, f: cross(u, r) }, 0, 0, 0, swing * 0.7, 0, swing * 0.25);
  return { ...J, o: at(J, 0, -C.at[0], -C.at[1]) };
}
export const showBeats = (id) => [...spinBeats(SHOWS[id].spin ?? []), ...SHOWS[id].beats].sort((a, b) => a[0] - b[0]);
