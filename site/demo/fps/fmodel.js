
import { WEAPONS } from '../../src/data/items.js';
import { GUNS, shapeOf } from './fspec.js';
import { DRAW, GUNPLAY, PRESS, TOSS } from './fdata.js';
import { between, mixHold, handFrame, drawHand, easeElbow, drawArm } from './fhand.js';
import { GLOW, HANG } from './fblades.js';
import { trickPose } from './ftricks.js';
import { BITS } from './fknives.js';
import { STANCE } from './fflips.js';
import { charmAt, showParts, showPose } from './fshow.js';
import { LID, lookPose, magLook, SECOND, secondAct } from './flook.js';
export class Parts {
  constructor() {
    this.list = [];
  }
  clear() {
    this.list.length = 0;
  }
  add(name, M, tint = 1, tag = '') {
    this.list.push([name, M, tint, tag]);
  }
}
export function at(M, x, y, z) {
  return [0, 1, 2].map((i) => M.o[i] + M.r[i] * x + M.u[i] * y + M.f[i] * z);
}
export function facing(x, h, y, yaw) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { o: [x, h, y], r: [-s, 0, c], u: [0, 1, 0], f: [c, 0, s] };
}
export const CAMERA = { o: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, -1] };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, p, q) => a.map((v, i) => v * p + b[i] * q);
export function joint(M, x, y, z, pitch = 0, yaw = 0, roll = 0) {
  let { r, u, f } = M;
  if (yaw) [f, r] = [mix(f, r, Math.cos(yaw), Math.sin(yaw)), mix(r, f, Math.cos(yaw), -Math.sin(yaw))];
  if (pitch) [f, u] = [mix(f, u, Math.cos(pitch), Math.sin(pitch)), mix(u, f, Math.cos(pitch), -Math.sin(pitch))];
  if (roll) [r, u] = [mix(r, u, Math.cos(roll), -Math.sin(roll)), mix(u, r, Math.cos(roll), Math.sin(roll))];
  return { o: at(M, x, y, z), r, u, f };
}
export function key(k, t) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (t > k[i][0]) continue;
    const q = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0] || 1);
    const s = q * q * (3 - 2 * q);
    const [a, b] = [k[i - 1][1], k[i][1]];
    return Array.isArray(a) ? a.map((v, j) => v + (b[j] - v) * s) : a + (b - a) * s;
  }
  return k.at(-1)[1];
}
export function curve(k, t) {
  if (t <= k[0][0]) return k[0][1];
  if (t >= k.at(-1)[0]) return k.at(-1)[1];
  let i = 1;
  while (t > k[i][0]) i++;
  const slope = (n, j) => (n <= 0 || n >= k.length - 1 ? 0 : (k[n + 1][1][j] - k[n - 1][1][j]) / (k[n + 1][0] - k[n - 1][0]));
  const [t0, a] = k[i - 1];
  const [t1, b] = k[i];
  const h = t1 - t0;
  const q = (t - t0) / h;
  const q2 = q * q;
  const q3 = q2 * q;
  return a.map((v, j) => (2 * q3 - 3 * q2 + 1) * v + (q3 - 2 * q2 + q) * h * slope(i - 1, j) + (3 * q2 - 2 * q3) * b[j] + (q3 - q2) * h * slope(i, j));
}
export const gunModel = (id) => GUNS[shapeOf(id)];
const DOT_Y = 0.036;
const SCOPE_Y = 0.04;
const opticAt = (g) => g.optic ?? Math.max(0, g.rack[2] - 0.05);
export function sightOf(id, att) {
  const g = gunModel(id);
  if (att?.sight === 'att_scope') return { sight: g.rail + SCOPE_Y, ads: 0.2, drop: 0, scoped: true, dot: null };
  if (att?.sight === 'att_reddot') return { sight: g.rail + DOT_Y, ads: g.optic < 0 ? 0.3 : 0.25, drop: 0, scoped: false, dot: [0, g.rail + DOT_Y, 0.03 + opticAt(g)] };
  return { sight: g.sight, ads: g.ads, drop: g.drop, scoped: Boolean(g.scoped), dot: null };
}
export const tipOf = (id, att) => {
  const { tip, mounts } = gunModel(id);
  return att?.muzzle ? [tip[0], tip[1], (mounts.bare ?? tip[2]) + (att.muzzle === 'att_suppressor' ? 0.16 : 0.055)] : tip;
};
const ZERO = [0, 0, 0];
export function drawGun(out, M, id, tint = 1, move = {}, { att = null, open = 0, turns = 0, lid = 0, pull = 1, loaded = true, far = false } = {}) {
  const shape = shapeOf(id);
  const g = GUNS[shape];
  if (far) att = null;
  const off = { iron: att?.sight, glass: att?.sight, fold: !att?.sight, muz: att?.muzzle, stub: att?.grip, ext: !att?.magazine };
  for (const part of g.parts) {
    if (off[part]) continue;
    if (part === 'lever') {
      out.add(`gun.${shape}.lever`, leverAt(M, move.lever ?? 0), tint);
      continue;
    }
    const o = part === 'ext' ? (g.parts.includes('mag') && 'mag' in move ? move.mag : ZERO) : part in move ? move[part] : ZERO;
    if (!o) continue;
    const name = `gun.${shape}.${part}`;
    if (part === 'string') {
      const z = g.string - 0.02 + (0.045 - g.string) * pull;
      for (const s of [-1, 1]) {
        const tip = [s * 0.285, 0.022, g.string + 0.05];
        const d = [-tip[0], 0.042 - tip[1], z - tip[2]];
        const l = Math.hypot(...d);
        const f = d.map((v) => v / l);
        const side = [f[2], 0, -f[0]];
        const n = Math.hypot(...side) || 1;
        const turn = (v) => [0, 1, 2].map((i) => M.r[i] * v[0] + M.u[i] * v[1] + M.f[i] * v[2]);
        out.add(name, { o: at(M, ...tip), r: turn(side.map((v) => v / n)), u: M.u, f: turn(d) }, tint);
      }
      continue;
    }
    if (part === 'arrow' && !loaded) continue;
    if (part === 'charm') {
      out.add(name, charmAt(shape, M, move.charm), tint);
      continue;
    }
    let J = o.o ? o : o === ZERO ? M : { ...M, o: at(M, ...o) };
    if (open && g.hinge && FRONT.has(part)) J = barrelAt(g, M, open);
    if (part === 'drum' && open) J = drumAt(g, M, open, turns);
    if (part === 'lid') J = lidAt(M, lid);
    out.add(name, J, tint);
  }
  if (att) drawAtt(out, M, g, att, tint, move, lid, open);
  if (g.pair && !move.one) drawGun(out, joint(M, -0.15, 0, -0.03, 0, 0.3, 0), id, tint, { ...move, one: true });
}
const LEVER = { at: [-0.016, 0.048], open: 0.78 };
function leverAt(M, k) {
  if (!k) return M;
  const [y, z] = LEVER.at;
  const J = joint(M, 0, y, z, LEVER.open * k);
  return { ...J, o: at(J, 0, -y, -z) };
}
const leverGrip = (g, k) => at(leverAt(CAMERA, k), ...g.grip).map((n, i) => (i === 2 ? -n : n));
const lidAt = (M, k) => {
  if (!k) return M;
  const [y, z] = LID.hinge;
  const J = joint(M, 0, y, z, -LID.open * k);
  return { ...J, o: at(J, 0, -y, -z) };
};
const FRONT = new Set(['barrel', 'iron', 'fold', 'muz']);
const wide = (J, x, y = x, z = 1) => ({ o: J.o, r: J.r.map((v) => v * x), u: J.u.map((v) => v * y), f: J.f.map((v) => v * z) });
function drawAtt(out, M, g, att, tint, move, lid = 0, open = 0) {
  const { can, bare, laser, light, grip, on, fixed } = g.mounts;
  const B = g.hinge && open ? barrelAt(g, M, open) : M;
  const P = on && move[on] ? { ...M, o: at(M, ...move[on]) } : B;
  const put = (id, J, [x, y, z, k]) => id && out.add(`att.${id}`, wide(joint(J, x, y, z), k, k, k), tint);
  if (att.sight) out.add(`att.${att.sight}`, joint(lidAt(M, lid), 0, g.rail, opticAt(g) + (att.sight === 'att_scope' ? 0.02 : 0.03)), tint);
  if (att.muzzle) out.add(`att.${att.muzzle}`, wide(joint(B, g.tip[0], g.tip[1], bare ?? g.tip[2]), can), tint);
  if (grip) put(att.grip, P, grip);
  if (laser?.side) put(att.laser, { o: at(M, ...laser.side), r: M.u.map((v) => -v), u: M.r, f: M.f }, [0, 0, 0, laser.side[3]]);
  else if (laser) put(att.laser, fixed ? M : B, laser);
  if (light) put(att.light, fixed ? M : B, light);
}
export function rightHand(out, M, p, tint = 1) {
  const J = joint(M, p[0] - 0.007, p[1] - 0.01, p[2], 0.24, 0.62);
  out.add('hand.trigger', { o: J.o, r: J.f, u: J.u, f: J.r.map((v) => -v) }, tint);
}
function blend(A, B, k) {
  if (k <= 0) return A;
  if (k >= 1) return B;
  const nrm = (v) => v.map((q) => q / Math.hypot(...v));
  const f = nrm(mix(A.f, B.f, 1 - k, k));
  const u0 = mix(A.u, B.u, 1 - k, k);
  const u = nrm(mix(u0, f, 1, -dot(u0, f)));
  const c = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]];
  const s = Math.sign(dot(c, A.r)) || 1;
  return { o: A.o, r: c.map((v) => v * s), u, f };
}
export function leftHand(out, M, p, side = 0, k = 1.18, tint = 1) {
  const A = joint(M, p[0], p[1], p[2], 0, 0, -0.25);
  const C = joint(M, p[0], p[1], p[2], 0.2, -0.5);
  const S = blend({ o: A.o, r: A.r, u: A.f, f: A.u }, { o: C.o, r: C.f, u: C.u, f: C.r }, side);
  out.add('hand.grip', { o: S.o, r: S.r.map((v) => v * k), u: S.u.map((v) => v * k), f: S.f.map((v) => v * k) }, tint);
}
function holdAt(k, t) {
  let i = 1;
  while (i < k.length - 1 && t > k[i][0]) i++;
  const q = Math.max(0, Math.min(1, (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0] || 1)));
  return [k[i - 1][1], k[i][1], q * q * (3 - 2 * q)];
}
const pouch = (g, x, y, z) => {
  if (!g.fromVest) return [x, y, z];
  const k = Math.max(0, Math.min(1, -y / 0.28));
  return [x - 0.1 * g.low * k, y * (1 - 0.62 * g.low * k), z + (g.drum ? 0.17 * k : 0)];
};
export function magPose(g, u, empty, pistol) {
  const e = empty ? 0.72 : 1;
  const t = Math.min(1, u / e);
  const [x, y, z] = g.mag;
  const down = pouch(g, x - 0.1, y - 0.32, g.fromVest ? Math.min(z - 0.12, -0.1) : z - 0.12);
  const back = pistol ? -0.045 : -0.08;
  const rack = [g.rack[0], g.rack[1], g.rack[2] + back];
  const own = pistol || g.rack[0] < 0;
  const path = [[0, g.fore], [0.2 * e, [x, y - 0.012, z]], [0.27 * e, [x - 0.006, y - 0.045, z - 0.008]], [0.5 * e, down], [0.74 * e, [x - 0.004, y - 0.05, z - 0.004]], [0.82 * e, [x, y, z]]];
  if (empty && own) path.push([0.77, g.rack], [0.86, rack], [0.9, [g.rack[0], g.rack[1] + 0.012, g.rack[2] + 0.02]]);
  if (empty && !own) path.push([0.72, g.fore]);
  path.push([1, g.fore]);
  const hand = curve(path, u);
  const held = t > 0.2 && t < 0.82;
  const mag = !held ? [0, 0, 0] : t > 0.47 && t < 0.53 ? null : [hand[0] - x, Math.min(0, hand[1] - y + key([[0.2, 0.012], [0.27, 0]], t)), hand[2] - z];
  let bolt = 0;
  if (empty) bolt = pistol ? key([[0, back], [0.85, back], [0.9, 0]], u) : key([[0.79, 0], [0.86, back], [0.9, 0]], u);
  const grab = empty && !own ? key([[0.62, 0], [0.77, 1], [0.9, 1], [1, 0]], u) : 0;
  const on = [g.rack[0], g.rack[1], g.rack[2] + bolt];
  const tilt = key([[0, 0], [0.18, 1], [0.8, 1], [1, 0]], u);
  const bump = key([[0.72, 0], [0.82, 1], [1, 0]], t);
  const reach = key([[0.24, 0], [0.5, 1], [0.76, 0]], t);
  const rest = pistol ? 'cup' : 'fore';
  const holds = [[0, rest], [0.06 * e, rest], [0.19 * e, 'mag'], [0.4 * e, 'mag'], [0.5 * e, 'mag'], [0.83 * e, 'mag']];
  if (empty && own) holds.push([0.765, pistol ? 'slide' : 'lever'], [0.87, pistol ? 'slide' : 'lever']);
  holds.push([empty ? (own ? 0.98 : 0.71) : 0.97, rest]);
  return {
    hand, mag, bolt, tilt, bump, reach, hold: holdAt(holds, u), turn: empty ? (own ? 1 : 0.45) * key([[0.58, 0], [0.78, 1], [0.88, 1], [1, 0]], u) : 0,
    grab, right: grab > 0 ? g.grip.map((n, i) => n + (on[i] - n) * grab) : null,
  };
}
const ends = ({ from, to }) => [from * 0.42, 1 - (1 - to) * 0.59];
export function pressTime(v, e, plan) {
  const [t0, t1] = ends(plan);
  return v <= 0.26 * e ? (v / (0.26 * e)) * t0 : t1 + (Math.max(0, v - 0.73 * e) / (1 - 0.73 * e)) * (1 - t1);
}
export function pressPose(g, u, empty, pistol, plan) {
  const e = empty ? 0.72 : 1;
  const { n, from, to } = plan;
  const [t0, t1] = ends(plan);
  const v = u < t0 ? (u / t0) * 0.26 * e : u < t1 ? (u < (from + to) / 2 ? 0.26 : 0.73) * e : 0.73 * e + ((u - t1) / (1 - t1)) * (1 - 0.73 * e);
  const q = magPose(g, v, empty, pistol);
  const K = key([[t0, 0], [from, 1], [to, 1], [t1, 0]], u);
  const s = Math.max(0, Math.min(1, (u - from) / (to - from))) * n;
  const i = Math.min(n - 1, Math.floor(s));
  return { ...q, K, i, c: s - i, done: u > to };
}
const SHOW = joint(CAMERA, -0.03, -0.085, 0.3, 0.62, -0.8, 0.12);
const PUSH = [[0, [0.03, 0.03, -0.055]], [0.34, [0.002, 0.02, 0.012]], [0.52, [0, 0.0085, 0.004]], [0.66, [0, 0.0035, 0]], [0.78, [0.01, 0.014, -0.02]], [1, [0.03, 0.03, -0.055]]];
const FEED = [[0, [0, -0.026, -0.03]], [0.4, [-0.1, -0.296, -0.18]], [0.72, [-0.005, -0.036, -0.1]], [0.9, [0, 0, 0]]];
const FEED_LOOP = [...FEED.slice(-2).map(([t, v]) => [t - 1, v]), ...FEED, ...FEED.slice(0, 2).map(([t, v]) => [t + 1, v])];
export function shellPose(g, u, k, first = false, lead = 0, drop = false) {
  const port = g.port ?? [0, -0.034, 0.13];
  const path = first ? [[-lead, g.fore.map((v, i) => v - port[i])], ...FEED.slice(1), ...FEED.slice(0, 2).map(([t, v]) => [t + 1, v])] : FEED_LOOP;
  const at3 = pouch(g, ...curve(path, u)).map((v, i) => v + port[i]);
  const K = k * k * (3 - 2 * k);
  const c = first && u < 0 ? 0 : (((u % 1) + 1) % 1);
  const old = first ? 0 : key([[0, 0.65], [0.3, 0]], c);
  return {
    hand: g.fore.map((v, i) => v + (at3[i] - v) * K - (drop && i === 1 ? DROP * (1 - 0.9 * (g.low ?? 0)) * Math.sin(Math.PI * K) : 0)),
    shell: drop ? K > 0.5 : c > 0.36 && c < 0.95,
    dip: key([[0.4, 1], [0.74, 0]], c),
    reach: (first && u < 0 ? 0 : (1 - Math.cos(c * 2 * Math.PI)) / 2) * K,
    push: (key([[0.72, 0], [0.9, 1], [1, 0.65]], c) + old) * K,
    tilt: K,
    hold: ['fore', 'shell', K],
  };
}
export function feedStep(f, on, u, first, fast, dt, holding = inHand) {
  const k = Math.max(0, Math.min(1, f.k + dt / (on ? 0.3 : fast ? -0.14 : -0.28)));
  return on ? { ...f, k, u, first, on, drop: false } : { ...f, k, on, drop: f.on ? holding(f.u) : Boolean(f.drop) };
}
const DROP = 0.4;
const inHand = (u) => u > 0.36 && u < 0.95;
const BOW_REST = 0.02;
export const bowHolds = (u) => u > 0.52;
export function bowPose(g, u, k, drop = false) {
  const rest = [0, 0.052, g.string - BOW_REST];
  const back = [0, 0.052, 0.045 - BOW_REST];
  const seat = [0, 0.05, 0.2];
  const path = [[0, g.fore], [0.17, rest], [0.36, back], [0.4, [0, 0.062, 0.03]], [0.56, pouch(g, -0.12, -0.4, -0.06)], [0.74, [-0.01, 0.1, 0.15]], [0.88, seat], [1, seat]];
  const at3 = curve(path, u);
  const K = k * k * (3 - 2 * k);
  const hand = g.fore.map((v, i) => v + (at3[i] - v) * K - (drop && i === 1 ? DROP * (1 - 0.9 * (g.low ?? 0)) * Math.sin(Math.PI * K) : 0));
  const pulled = u < 0.17 ? 0 : u < 0.36 ? (at3[2] - rest[2]) / (back[2] - rest[2]) : 1;
  const holds = [[0, 'fore'], [0.15, 'hook'], [0.4, 'hook'], [0.52, 'shell'], [1, 'shell']];
  return {
    hand, seat, pull: Math.max(0, Math.min(1, pulled)) * (k < 1 && u > 0.3 ? K : 1),
    arrow: (drop ? K > 0.5 : bowHolds(u)) ? 'hand' : null,
    dip: key([[0.56, 0.9], [0.86, 0]], u),
    tilt: K, reach: key([[0.4, 0], [0.56, 1], [0.76, 0]], u) * K, push: key([[0.17, 0], [0.34, 1], [0.42, 0], [0.82, 0], [0.88, 0.5], [0.96, 0]], u) * K,
    hold: holdAt(holds, u), K,
  };
}
const RAISE = {
  hip: [[0, [0.02, -0.12, -0.06, -0.62, 0.08, 0.26]], [0.2, [0.015, -0.055, -0.04, -0.3, 0.05, 0.16]], [0.58, [-0.004, 0.014, 0.012, 0.13, -0.02, -0.06]], [0.8, [0, -0.003, 0, -0.02, 0, 0.01]], [1, [0, 0, 0, 0, 0, 0]]],
  chest: [[0, [-0.12, -0.12, -0.13, -0.25, -0.75, -0.5]], [0.2, [-0.1, -0.05, -0.13, 0, -0.6, -0.42]], [0.45, [-0.07, -0.01, -0.11, 0.1, -0.3, -0.24]], [0.74, [0.004, 0.008, 0.022, 0.05, 0.03, 0.05]], [1, [0, 0, 0, 0, 0, 0]]],
  under: [[0, [0.05, -0.09, -0.12, -0.22, -0.5, -0.3]], [0.35, [0.02, -0.03, -0.08, -0.06, -0.28, -0.24]], [0.68, [-0.004, 0.012, 0.006, 0.06, 0.02, 0.03]], [1, [0, 0, 0, 0, 0, 0]]],
  sling: [[0, [-0.05, -0.08, -0.08, -0.36, -0.55, -0.45]], [0.38, [-0.02, -0.02, -0.05, -0.13, -0.24, -0.24]], [0.72, [0.003, 0.012, 0.004, 0.06, 0.02, 0.03]], [1, [0, 0, 0, 0, 0, 0]]],
  back: [[0, [0.11, -0.22, -0.1, 0.7, 0.3, 0.45]], [0.36, [0.04, -0.07, -0.05, 0.36, 0.1, 0.22]], [0.7, [-0.006, -0.012, 0.01, -0.06, -0.03, -0.04]], [1, [0, 0, 0, 0, 0, 0]]],
  port: [[0, [-0.06, -0.25, -0.14, 0.75, -0.4, -0.5]], [0.4, [-0.04, -0.07, -0.08, 0.5, -0.24, -0.3]], [0.74, [0.002, -0.01, 0.01, -0.06, 0.02, 0.03]], [1, [0, 0, 0, 0, 0, 0]]],
  haul: [[0, [0.05, -0.12, -0.08, -0.22, -0.22, 0.22]], [0.46, [0.02, -0.045, -0.04, -0.07, -0.06, 0.1]], [0.7, [-0.004, 0.02, -0.01, 0.09, -0.02, -0.03]], [0.87, [0, -0.012, 0.004, -0.025, 0, 0.01]], [1, [0, 0, 0, 0, 0, 0]]],
  blade: [[0, [0.06, -0.4, -0.12, 1, 0.6, 1.3]], [0.62, [-0.02, 0.012, 0.02, -0.1, -0.12, -0.2]], [1, [0, 0, 0, 0, 0, 0]]],
  heavy: [[0, [0.14, -0.62, -0.1, -0.7, 0.4, 0.5]], [0.66, [-0.01, 0.015, 0, 0.12, -0.06, -0.08]], [1, [0, 0, 0, 0, 0, 0]]],
};
export function raisePose(kind, a) {
  const q = curve(RAISE[kind], a);
  return { pos: q.slice(0, 3), rot: q.slice(3) };
}
const joins = (pistol, a) => {
  const [from, to] = pistol ? DRAW.hand.pistol : DRAW.hand.other;
  return key([[from, 0], [to, 1]], a);
};
const AWAY = [-0.16, -0.34, -0.12];
const LOOK_RACK = 1.5;
function checkPose(g, act, b, far = 1, optic = false) {
  const [x, y, r] = g.rack;
  const back = (act.startsWith('press') ? -0.022 : -0.05) * far;
  const look = key([[0.05, 0], [0.4, 0.7], [0.7, 0.7], [1, 0]], b);
  const go = (k, hold, from, to) => ({ fore: curve([[0, g.fore], ...k, [1, g.fore]], b), hold, on: key([[0.04, 0], [from, 1], [to, 1], [0.97, 0]], b) });
  if (act === 'pump') {
    const z = key([[0.24, 0], [0.42, -0.055], [0.5, -0.055], [0.62, 0]], b);
    return { fore: [g.fore[0], g.fore[1], g.fore[2] + z], pump: [0, 0, z], turn: look * 0.5, tilt: look * 0.5, bump: key([[0.56, 0], [0.63, 1], [0.8, 0]], b) };
  }
  if (act === 'lever') {
    const k = key([[0.3, 0], [0.48, 1], [0.58, 1], [0.74, 0]], b);
    return { fore: g.fore, lever: k, right: leverGrip(g, k), grab: 0, turn: look * 0.25, tilt: look * 0.45, bump: key([[0.68, 0], [0.75, 1], [0.92, 0]], b) };
  }
  if (act === 'turn') {
    const z = key([[0.4, 0], [0.55, -0.05], [0.64, -0.05], [0.76, 0]], b);
    const up = key([[0.24, 0], [0.38, 1], [0.76, 1], [0.86, 0]], b);
    const grab = key([[0.08, 0], [0.26, 1], [0.84, 1], [1, 0]], b);
    const on = [x, y + 0.03 * up, r + z];
    return { fore: g.fore, turn: -look * 0.4, tilt: look * 0.5, bolt: [-0.01 * up, 0.03 * up, z], right: g.grip.map((n, i) => n + (on[i] - n) * grab), grab };
  }
  if (act === 'tap') {
    const [mx, my, mz] = g.mag;
    return {
      ...go([[0.3, [mx - 0.02, my - 0.12, mz - 0.02]], [0.46, [mx, my, mz]], [0.56, [mx, my - 0.02, mz]], [0.74, [mx - 0.01, my - 0.03, mz + 0.01]]], 'mag', 0.32, 0.66),
      turn: look * 0.25, tilt: look, bump: key([[0.4, 0], [0.47, 1], [0.7, 0]], b),
    };
  }
  if (act === 'cover') {
    const top = g.rail + 0.012;
    const z = optic ? 0.155 : 0.07;
    return { ...go([[0.3, [-0.02, top + 0.045, z + 0.02]], [0.44, [0.004, top - 0.002, z]], [0.54, [0.004, top + 0.008, z]], [0.7, [-0.045, top, z + 0.06]]], 'slide', 0.3, 0.6), turn: -look * 0.2, tilt: look * 0.4, bump: -key([[0.4, 0], [0.46, 1], [0.7, 0]], b) };
  }
  if (act === 'drum') {
    const [px, py, pz] = g.port;
    const open = key([[0.18, 0], [0.34, 1], [0.66, 1], [0.76, 0]], b);
    return { ...go([[0.2, [px + 0.02, py + 0.01, pz]], [0.36, [px - 0.02, py - 0.02, pz]], [0.6, [px - 0.03, py - 0.03, pz]], [0.76, [px + 0.02, py, pz]]], 'open', 0.2, 0.7), open, turn: look * 0.5, tilt: look * 1.1, bump: key([[0.7, 0], [0.77, 1], [0.94, 0]], b) };
  }
  if (act === 'break') {
    const open = key([[0.14, 0], [0.36, 0.62], [0.62, 0.62], [0.76, 0]], b);
    return { fore: g.fore.map((n, i) => n - (i === 1 ? 0.12 * open : i === 2 ? 0.03 * open : 0)), open, yaw: -look * 0.6, turn: look * 0.35, tilt: look * 0.8, bump: key([[0.68, 0], [0.76, 1], [0.94, 0]], b) };
  }
  if (act === 'string') return { ...go([[0.3, [-0.03, 0.12, 0.16]], [0.46, [0, 0.058, 0.2]], [0.6, [0, 0.058, 0.13]], [0.74, [-0.05, 0.08, 0.16]]], 'shell', 0.3, 0.66), turn: look * 0.2, tilt: look * 0.5 };
  const twice = act.endsWith('2');
  const slap = act === 'slap';
  const pistol = act.startsWith('press');
  const pulls = twice ? [[0.26, 0], [0.38, back], [0.46, 0], [0.6, back * 0.4], [0.68, back], [0.78, 0]] : slap ? [[0.26, 0], [0.42, back], [0.66, back], [0.71, 0]] : [[0.32, 0], [0.5, back], [0.6, back], [0.68, 0]];
  const z = key(pulls, b);
  const parts = { slide: [0, 0, z], bolt: [0, 0, z], bump: slap ? -0.6 * key([[0.66, 0], [0.71, 1], [0.9, 0]], b) : key([[0.66, 0], [0.7, 0.5], [0.86, 0]], b) };
  if (!pistol && x > 0) {
    const grab = key([[0.05, 0], [0.24, 1], [0.8, 1], [1, 0]], b);
    const on = [x, y, r + z];
    return { fore: g.fore, right: g.grip.map((n, i) => n + (on[i] - n) * grab), grab, turn: look * 0.85, tilt: look * 0.4, ...parts };
  }
  const path = slap
    ? [[0.24, g.rack], [0.42, [x, y, r + back]], [0.47, [x, y + 0.008, r + back]], [0.58, [x - 0.02, y + 0.075, r + 0.01]], [0.69, [x - 0.002, y + 0.008, r - 0.01]], [0.78, [x - 0.03, y - 0.05, r + 0.01]]]
    : twice ? [[0.26, g.rack], [0.38, [x, y, r + back]], [0.46, g.rack], [0.68, [x, y, r + back]], [0.78, [x, y + 0.012, r + 0.015]]]
      : [[0.3, g.rack], [0.5, [x, y, r + back]], [0.6, [x, y, r + back]], [0.68, [x, y + 0.008, r + 0.012]]];
  return { ...go(path, pistol ? 'slide' : 'lever', 0.24, 0.72), turn: look * (pistol ? 0.25 : -0.35), tilt: look * (pistol ? 0.3 : 0.35), pull: pistol ? look * 0.07 : 0, yaw: pistol ? -look * 0.95 : 0, ...parts };
}
function bore(g, M, open, i, turns = 0) {
  const [x, y, z] = g.bores[Math.max(0, Math.min(g.bores.length - 1, i))];
  if (g.drum) return joint(drumAt(g, M, open, turns), x, y, z);
  return joint(barrelAt(g, M, open), x, y, z);
}
const drumAt = (g, M, open, turns = 0) => {
  const J = joint(M, ...g.drum.map((v) => v * open), 0, 0, -0.35 * open);
  if (!turns) return J;
  const K = joint(J, 0, 0.028, 0, 0, 0, turns * Math.PI * 2);
  return { ...K, o: at(K, 0, -0.028, 0) };
};
const barrelAt = (g, M, open) => {
  const h = joint(M, ...g.hinge, -g.openBy * open);
  return { ...h, o: at(h, ...g.hinge.map((v) => -v)) };
};
const ROUND_OF = (cal) => `load.${cal === '12g' ? 'shell' : cal}`;
const ROUND_LEN = { '9mm': 0.0297, 45: 0.0324, 556: 0.0574, 762: 0.056, 308: 0.0711, '12g': 0.06 };
const LONG = { round: 0.05, shell: 0.075, grenade: 0.1 };
function chamber(g, M, open, f) {
  const c = f.first && f.u < 0 ? 0 : ((f.u % 1) + 1) % 1;
  const again = c < 0.4;
  const w = again ? (f.first ? 0 : key([[0, 1], [0.3, 0]], c)) : key([[0.5, 0], [0.76, 1]], c);
  const J = bore(g, M, open, (f.base ?? 0) + (f.n ?? 0) - (again ? 1 : 0));
  return { w: f.u >= 1 ? 1 : w, J: { ...J, o: at(J, 0, 0, -LONG[g.shell] * (again ? 0 : key([[0.76, 1], [0.92, 0]], c))) } };
}
const mixFrame = (A, B, k) => {
  const f = unit(mix(A.f, B.f, 1 - k, k));
  const r = unit(mix(A.r, B.r, 1 - k, k));
  return { o: mix(A.o, B.o, 1 - k, k), r, u: unit(mix(A.u, B.u, 1 - k, k)), f };
};
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((n) => n / l);
};
export function cyclePose(type, u) {
  if (type === 'lever') return { lever: key([[0.16, 0], [0.42, 1], [0.52, 1], [0.78, 0]], u), tilt: key([[0.06, 0], [0.34, 1.8], [0.56, 1.8], [0.94, 0]], u) };
  if (type === 'shotgun') return { pump: key([[0.28, 0], [0.42, -0.11], [0.48, -0.11], [0.64, 0]], u), tilt: key([[0.2, 0], [0.42, 1], [0.8, 0]], u) };
  return {
    grab: key([[0.12, 0], [0.28, 1], [0.8, 1], [0.97, 0]], u),
    lift: key([[0.26, 0], [0.38, 1], [0.68, 1], [0.8, 0]], u),
    bolt: key([[0.36, 0], [0.52, -0.1], [0.7, 0]], u),
    tilt: key([[0.1, 0], [0.38, 1], [0.68, 1], [1, 0]], u),
  };
}
const ELBOW = { right: [0.23, -0.34, 0.14], left: [-0.19, -0.38, -0.02] };
const AIM_ELBOW = [0.15, -0.16, 0.25];
const KNIFE_ELBOW = { right: [0.26, -0.37, 0], left: [-0.16, -0.42, 0] };
export function drawViewGun(out, id, v, tint = 1) {
  if (gunModel(id).pair) return drawViewDual(out, id, v, tint);
  const g = v.body ? { ...gunModel(id), ...v.body } : gunModel(id);
  let act = null;
  if (v.raise?.act === 'show' && v.raise.b > 0) {
    const q = showParts(id, v.loaded !== false, v.raise.b);
    if (q.s !== null) act = showPose(g.id, q.s, v.raise.w);
    v = { ...v, raise: { ...v.raise, act: q.act, b: q.b } };
  }
  const S = sightOf(id, v.att);
  const type = WEAPONS[id].type;
  const pistol = type === 'pistol';
  let fore = g.fore;
  let right = null;
  let shell = false;
  let tilt = 0;
  let lift = 0;
  let turn = 0;
  let nudge = 0;
  let grab = 0;
  let loosen = 0;
  let dip = 0;
  let open = 0;
  const rest = pistol ? 'cup' : 'fore';
  let hold = [rest, rest, 0];
  const move = { slide: [0, 0, -0.035 * v.slide], bolt: [0, 0, (g.hinge || g.rack[0] < 0 ? 0 : -0.05) * v.slide] };
  let pull = v.loaded === false ? 0 : 1;
  let arrow = v.loaded === false ? null : 'on';
  let seat = null;
  let peek = 0;
  let tuck = 0;
  let yaw = 0;
  let press = null;
  let show = null;
  let second = null;
  let look = null;
  let turns = 0;
  let lid = 0;
  if (v.feed?.k > 0 && g.string) {
    const q = bowPose(g, v.feed.u, v.feed.k, v.feed.drop);
    fore = q.hand;
    dip = q.dip;
    hold = q.hold;
    loosen = 1 - q.K;
    tilt = q.tilt * 0.25;
    nudge = -q.push * 0.8;
    lift = q.push * 0.006 - q.reach * 0.016;
    if (v.loaded === false) ({ pull, arrow, seat } = q);
  } else if (v.feed?.k > 0) {
    const q = shellPose(g, v.feed.u, v.feed.k, v.feed.first, v.feed.lead, v.feed.drop);
    fore = q.hand;
    shell = (v.feed.on || v.feed.drop) && q.shell;
    dip = q.dip;
    hold = [rest, q.hold[1], q.hold[2]];
    tilt = q.tilt * (g.hinge ? 0.45 : 1);
    nudge = q.push;
    lift = q.push * 0.012 - q.reach * 0.016;
    open = q.tilt;
  } else if (v.raise?.act === 'mag' && v.raise.b > 0 && v.raise.w > 0) {
    const m = magLook(v.raise.b);
    const q = magPose(g, m.v, false, pistol);
    const { w } = v.raise;
    const r = v.reload && !v.reload.press ? magPose(g, v.reload.u, v.reload.empty, pistol) : null;
    show = { ...m, K: m.K * w };
    fore = g.fore.map((n, i) => n + (q.hand[i] - n) * w + (r ? (r.hand[i] - n) * (1 - w) : 0));
    tilt = q.tilt * w + (r ? r.tilt * (1 - w) : 0);
    lift = (q.bump * 0.016 - q.reach * 0.018) * w;
    hold = w < 1 && q.hold[0] === q.hold[1] ? [rest, q.hold[1], w] : [q.hold[0], q.hold[1], q.hold[2]];
    loosen = w < 1 && q.hold[0] !== q.hold[1] ? 1 - w : 0;
    move.mag = (q.mag ?? ZERO).map((n) => n * w);
  } else if (v.reload) {
    const q = v.reload.press ? pressPose(g, v.reload.u, v.reload.empty, pistol, v.reload.press) : magPose(g, v.reload.u, v.reload.empty, pistol);
    const k = v.reload.k ?? 1;
    if (q.K > 0) press = { ...q, K: q.K * k };
    fore = q.hand.map((n, i) => g.fore[i] + (n - g.fore[i]) * k);
    tilt = q.tilt * k;
    lift = (q.bump * 0.016 - q.reach * 0.018) * k;
    turn = q.turn * k * (pistol ? 0.3 : 1);
    if (pistol) yaw = -q.turn * k * 0.7;
    hold = k < 1 && q.hold[0] === q.hold[1] ? [rest, q.hold[1], k] : [q.hold[0], q.hold[1], q.hold[2]];
    loosen = 1 - k;
    move.mag = q.mag && q.mag.map((n) => n * k);
    if (!q.mag && k < 1) move.mag = q.hand.map((n, i) => (n - g.mag[i]) * k);
    if (q.grab) {
      right = q.right.map((n, i) => g.grip[i] + (n - g.grip[i]) * k);
      grab = q.grab * k;
    }
    if (q.bolt) move.slide = move.bolt = [0, 0, q.bolt * (pistol ? 1 : k)];
  } else if (v.cycle !== null) {
    const q = cyclePose(g.parts.includes('lever') ? 'lever' : type, v.cycle);
    if (q.lever) {
      move.lever = q.lever;
      right = leverGrip(g, q.lever);
    }
    if (q.pump) {
      move.pump = [0, 0, q.pump];
      fore = [fore[0], fore[1], fore[2] + q.pump];
    }
    if (q.grab) {
      move.bolt = [-0.01 * q.lift, 0.03 * q.lift, q.bolt];
      const on = [g.rack[0], g.rack[1] + 0.03 * q.lift, g.rack[2] + q.bolt];
      right = g.grip.map((n, i) => n + (on[i] - n) * q.grab);
      grab = q.grab;
    }
    tilt = q.tilt * 0.35;
  }
  if (v.raise) {
    const j = joins(pistol, v.raise.a);
    fore = fore.map((n, i) => n + AWAY[i] * (1 - j));
    if (j < 1) hold = ['open', rest, j];
    const { act, b } = v.raise;
    const at2 = SECOND[act];
    const next = at2 && b > at2 ? secondAct(act, id, v.loaded !== false) : null;
    if (b > 0 && act !== 'mag' && act in DRAW.look) look = lookPose(g, act, b);
    for (const [q, plus] of [[look ?? (b > 0 && act !== 'mag' ? checkPose(g, act, b, 1, v.att?.sight) : null), false], [next && checkPose(g, next, (b - at2) / (1 - at2), LOOK_RACK), true]]) {
      if (!q) continue;
      const { w } = v.raise;
      const add3 = (from, to) => (from ?? [0, 0, 0]).map((n, i) => n + (to[i] - n) * w);
      if (q.pump) move.pump = add3(move.pump, q.pump);
      if (q.lever) move.lever = q.lever * w;
      if (q.bolt) move.bolt = add3(move.bolt, q.bolt);
      if (q.slide) move.slide = add3(move.slide, q.slide);
      if (q.right) {
        right = add3(right ?? g.grip, q.right);
        grab = Math.max(grab, q.grab * w);
      }
      fore = plus ? fore.map((n, i) => n + (q.fore[i] - g.fore[i]) * w) : add3(fore, q.fore);
      if (plus && q.hold) second = [q.hold, q.on * w];
      turns = q.turns ?? turns;
      if (q.lid) lid = q.lid * w;
      tuck += (q.pull ?? 0) * w;
      yaw += (q.yaw ?? 0) * w;
      if (!plus && q.hold && hold[0] === rest && !(hold[2] > 0)) hold = [rest, q.hold, q.on * w];
      turn += q.turn * w;
      tilt = plus ? tilt + q.tilt * w * (1 - Math.min(1, tilt)) : Math.max(tilt, q.tilt * w);
      if (q.open) open = peek = Math.max(open, q.open * w);
      if (q.bump) {
        nudge += q.bump * 0.6 * w;
        lift += q.bump * 0.012 * w;
      }
    }
  }
  const ready = v.raise && v.raise.a < 1 ? v.raise.a * v.raise.a * (3 - 2 * v.raise.a) : 1;
  const a = v.aim * v.aim * (3 - 2 * v.aim) * ready;
  const hip = pistol ? [0.12, -0.15, 0.46] : [0.135, -0.2, 0.4];
  const ads = [0, -S.sight - S.drop, S.ads];
  let M = sway(v, a, hip.map((q, i) => q + (ads[i] - q) * a - (i === 2 ? tuck : 0)), { tilt, lift, nudge, turn, yaw });
  let base = M;
  if (act) {
    const h = act.hand;
    base = M = joint({ ...M, o: M.o.map((n, i) => n + (i === 2 ? -h[2] : h[i] - (i === 1 ? act.bump * 0.03 : 0))) }, 0, 0, 0, ...h.slice(3));
    if (act.fly || act.spin.some(Boolean)) {
      const p = act.pivot === null ? g.grip : [0, 0.02, act.pivot];
      const K = joint(M, 0, 0, 0, ...act.spin);
      const c = at(M, ...p);
      const d = at({ ...K, o: ZERO }, ...p);
      M = { ...K, o: c.map((n, i) => n - d[i] + (i === 1 ? act.fly : 0)) };
    }
    move.charm = { ...act.charm };
  }
  if (move.charm || g.parts.includes('charm')) move.charm = { turn: act?.charm.turn ?? 0, swing: (act?.charm.swing ?? 0) - (v.sway?.[0] ?? 0) * 0.5 + Math.cos(v.bob) * 0.1 * v.move };
  let box = null;
  let home = null;
  if (press) {
    const { K } = press;
    const [mx, my, mz] = g.mag;
    const from = { ...M, o: at(M, ...(move.mag ?? ZERO)) };
    const S0 = { ...SHOW, o: at(SHOW, -g.lips[0], -g.lips[1], -g.lips[2]) };
    S0.o = S0.o.map((n, i) => n + (v.breath ?? 0) * (i === 1 ? 0.002 : 0) + (i === 1 ? (Math.cos(v.bob * 2) - 1) * 0.005 * v.move : 0));
    box = mixFrame(from, S0, K);
    box.o = box.o.map((n, i) => n - M.u[i] * 0.05 * Math.sin(Math.PI * K));
    M = joint(M, 0.07 * K, -0.13 * K, (g.fromVest ? (pistol ? -0.34 : -0.12) : -0.04) * K, -0.25 * K, 0.1 * K, 0.35 * K);
    move.mag = box;
    fore = [mx, my, mz];
  }
  if (show?.K > 0) {
    const { K } = show;
    const [mx, my, mz] = g.mag;
    const mid = [mx, my * 0.55, mz];
    const from = { ...M, o: at(M, ...move.mag) };
    const F = joint(CAMERA, ...show.pos, ...show.rot);
    box = mixFrame(from, { ...F, o: at(F, ...mid.map((n) => -n)) }, K);
    box.o = box.o.map((n, i) => n - M.u[i] * 0.05 * Math.sin(Math.PI * K));
    M = joint(M, 0.05 * K, -0.05 * K, -0.02 * K, -0.12 * K, 0.08 * K, 0.2 * K);
    move.mag = box;
    if (v.raise.w < 1) home = fore;
    fore = [mx, my, mz];
    if (v.loaded !== false && g.lips && ROUND_LEN[WEAPONS[id].caliber]) {
      const { caliber } = WEAPONS[id];
      out.add(ROUND_OF(caliber), joint(box, g.lips[0], g.lips[1] + 0.0015, g.lips[2] - (ROUND_LEN[caliber] ?? 0.03) / 2), tint);
    }
  }
  let R = between(g.stock ? 'wrist' : 'grip', 'bolt', grab);
  if (act?.open) R = { ...mixHold(R, between('loose', 'loose', 0), act.open), r: R.r, u: R.u, f: R.f };
  let HR = handFrame(base, right ?? g.grip, R);
  if (press) {
    const off = 0.18 * Math.sin(press.i * 2.4) * Math.sin(Math.PI * press.c);
    const tip = g.lips.map((n, i) => n + curve(PUSH, press.c)[i] * (1 + off));
    const len = ROUND_LEN[v.reload.cal] ?? 0.03;
    const J = joint(box, tip[0], tip[1] + 0.004, tip[2] - len / 2, key([[0.2, 0.3], [0.52, 0.12], [0.66, 0]], press.c));
    const reach = key([[0.45, 0], [0.95, 1]], press.K);
    if (press.K > 0.6 && press.c > 0.02 && press.c < 0.72) out.add(ROUND_OF(v.reload.cal), J, tint);
    if (v.loaded || press.i > 0 || press.c > PRESS.seat || press.done) out.add(ROUND_OF(v.reload.cal), joint(box, g.lips[0], g.lips[1] + 0.0015, g.lips[2] - len / 2), tint);
    const P = between('press', 'press', 0);
    const near = handFrame(box, [tip[0], tip[1] + 0.006, tip[2] - len * 0.2], P);
    HR = mixFrame(HR, near, reach);
    R = mixHold(R, P, reach);
  }
  drawHand(out, HR, R, tint);
  let elbow = mix(ELBOW.right, AIM_ELBOW, 1 - a * (1 - (press?.K ?? 0)), a * (1 - (press?.K ?? 0)));
  if (act?.on) {
    const d = unit(HR.o.map((n, i) => n - ELBOW.right[i]));
    const f = unit(HR.f.map((n, i) => n * 0.8 + d[i] * 0.42));
    elbow = mix(elbow, HR.o.map((n, i) => n - f[i] * 0.44), 1 - act.on, act.on);
  }
  drawArm(out, HR.o, easeElbow(HR, elbow), CAMERA.u, tint);
  const feeding = v.feed?.k > 0 && g.bores;
  const hole = feeding && chamber(g, M, open, v.feed);
  const PINCH = [0.004, 0.036 * (g.shell === 'grenade' ? 0.6 : 1), 0.012];
  if (hole) {
    const d = hole.J.o.map((n, i) => n - M.o[i]);
    const K = v.feed.k * v.feed.k * (3 - 2 * v.feed.k);
    fore = fore.map((n, i) => n + (dot(d, [M.r, M.u, M.f][i]) - PINCH[i] - n) * hole.w * K);
  }
  const take = look?.take;
  if (take) {
    const J = bore(g, M, open, 0);
    const d = at(J, 0, 0, -0.06 * take.out).map((n, i) => n - M.o[i]);
    fore = fore.map((n, i) => n + (dot(d, [M.r, M.u, M.f][i]) - PINCH[i] - n) * take.near * v.raise.w);
  }
  if (peek > 0.02 && g.bores && !g.drum) for (let i = 0; i < Math.min(g.bores.length, v.rounds ?? 0); i++) {
    const J = bore(g, M, open, i);
    out.add(`load.${g.shell}`, take && i === 0 ? { ...J, o: at(J, 0, 0, -0.06 * take.out * v.raise.w) } : J, tint);
  }
  if (g.drum) for (let i = 0; i < Math.min(6, v.rounds ?? 6); i++) out.add('load.round', bore(g, M, open, i, turns), tint);
  if (tossing(v) >= 1) tossHand(out, v.toss, tint);
  else {
    let L = between(...hold);
    if (loosen > 0) L = mixHold(L, between(rest, rest, 0), loosen);
    if (second) L = mixHold(L, between(second[0], second[0], 0), second[1]);
    let HL = box ? handFrame(box, fore, L) : handFrame(M, fore, L);
    if (home) HL = mixFrame(handFrame(M, home, L), HL, v.raise.w);
    if (act?.off) {
      const P = between('open', 'open', 0);
      HL = mixFrame(HL, handFrame(joint(CAMERA, -0.3, -0.5, 0.42), ZERO, P), act.off);
      L = mixHold(L, P, act.off);
    }
    if (v.toss) {
      const q = tossPose(out, v.toss, tint);
      HL = mixFrame(HL, q.H, v.toss.k);
      L = mixHold(L, q.L, v.toss.k);
    }
    drawHand(out, HL, L, tint);
    drawArm(out, HL.o, easeElbow(HL, ELBOW.left), CAMERA.u, tint);
    if (shell) {
      const J = joint(M, ...fore.map((n, i) => n + PINCH[i]), -dip * 0.9);
      out.add(`load.${g.shell ?? 'shell'}`, hole ? mixFrame(J, hole.J, hole.w * (v.feed.drop ? v.feed.k ** 3 : 1)) : J, tint);
    }
  }
  if (arrow === 'hand') {
    const J = joint(M, ...fore, -dip * 0.9, 0, 0);
    move.arrow = { ...J, o: at(J, ...seat.map((n) => -n)) };
  }
  if (look?.arrow) {
    const { w } = v.raise;
    const J = joint(M, ...fore, ...look.arrow.map((n) => n * w));
    move.arrow = { ...J, o: at(J, ...look.seat.map((n) => -n)) };
  }
  drawGun(out, M, id, tint, move, { att: v.att, open, turns, lid, pull, loaded: Boolean(arrow) });
  const tip = tipOf(id, v.att);
  return {
    tip: at(M, ...tip), dot: S.dot ? at(M, ...S.dot) : null, M, shine: act?.shine,
    mist: act?.mist > 0.3 ? [0.42, 0.98].map((z) => at(M, 0, tip[1], z)) : null,
    fire: act?.fire ? { k: act.fire, from: at(M, 0, tip[1] - 0.006, tip[2] - 0.045), to: at(M, 0, tip[1] - 0.03, tip[2] + 0.34) } : null,
  };
}
function sway(v, a, pos, { tilt = 0, lift = 0, nudge = 0, turn = 0, yaw = 0 } = {}) {
  const k = 1 - a * 0.95;
  const [sx, sy] = v.sway ?? [0, 0];
  const strafe = (v.strafe ?? 0) * (1 - a * 0.8);
  const air = (v.breath ?? 0) * (1 - v.move) * (1 - a * 0.9);
  const runs = v.run * v.run * (3 - 2 * v.run);
  if (v.raise && v.raise.a < 1) {
    const { pos: d, rot } = raisePose(v.raise.kind, v.raise.a);
    const under = key([[0, 0.26], [0.3, 0]], v.raise.a);
    const B = sway({ ...v, raise: null }, a, pos.map((n, i) => n + d[i] * (1 - a) - (i === 1 ? under : 0)), { tilt, lift, nudge, turn, yaw });
    return joint(B, 0, 0, 0, ...rot.map((n) => n * (1 - a)));
  }
  return joint(
    CAMERA,
    pos[0] + Math.cos(v.bob) * (0.012 + 0.016 * runs) * v.move * k - tilt * 0.06 - sx * 0.05 * k,
    pos[1] + (Math.cos(v.bob * 2) - 1) * (0.006 + 0.007 * runs) * v.move * k - v.lower * 0.26 + tilt * 0.095 + lift - sy * 0.05 * k + air * 0.0022,
    pos[2] - v.push * (1 - a * GUNPLAY.aimPush) + tilt * 0.09 + nudge * 0.022,
    v.kick * (1.1 - a) - v.lower * 0.7 - runs * 0.35 + tilt * 0.17 + nudge * 0.035 - sy * 0.35 * k + air * 0.003,
    yaw - 0.05 * (1 - a) - runs * 0.5 + tilt * 0.12 + v.kickYaw * (0.6 - a * 0.5) - sx * 0.35 * k + Math.cos(v.bob) * 0.05 * runs * v.move,
    tilt * 0.55 + nudge * 0.06 - turn * 0.75 + v.lean * 0.1 * (1 - a) + strafe * 0.06 - sx * 0.25 * k,
  );
}
const DUAL = { hip: [0.15, -0.165, 0.45], aim: [0.088, -0.085, 0.43], pivot: [0, -0.018, 0.028], seat: 0.5 };
function dualLoad(u, empty) {
  return {
    hand: curve([[0, [0, 0, 0, 0, 0, 0]], [0.1, [0.01, 0.035, -0.02, 0.5, 0.1, 0.35]], [0.17, [0.01, 0.03, -0.02, 0.42, 0.1, 0.3]], [0.42, [0.03, -0.27, -0.12, 0.12, 0, 0.05]], [0.5, [0.03, -0.32, -0.12, 0.05, 0, 0.03]], [0.58, [0.03, -0.27, -0.12, 0.12, 0, 0.05]], [0.84, [0, 0.008, 0, 0.1, -0.02, -0.05]], [0.9, [0, -0.008, 0, -0.03, 0, 0]], [1, [0, 0, 0, 0, 0, 0]]], u),
    drop: u < DUAL.seat ? Math.max(0, u - 0.09) : null,
    slide: empty ? key([[0.82, 1.28], [0.87, 0]], u) : 0,
  };
}
function dualTrick(act, b) {
  const O = [0, 0, 0, 0, 0, 0];
  if (act === 'twirl') return { hand: curve([[0, O], [0.2, [0.005, 0.07, -0.02, 0.15, 0, 0]], [0.72, [0.005, 0.075, -0.02, 0.1, 0, 0]], [0.88, [0, -0.01, 0.01, -0.06, 0, 0]], [1, O]], b), spin: key([[0.14, 0], [0.78, 1]], b), open: key([[0.06, 0], [0.16, 1], [0.74, 1], [0.84, 0]], b) };
  return {
    hand: curve([[0, O], [0.14, [-0.015, 0.06, 0.02, 0.25, -0.75, -0.25]], [0.27, [-0.01, 0.065, 0.02, 0.3, -0.85, -0.35]], [0.41, [-0.01, 0.06, 0.03, 0.2, 0.5, 0.85]], [0.5, [0, 0.03, 0, 0.12, 0.05, 0.1]], [0.8, [0, 0.03, 0, 0.1, 0, 0]], [0.88, [0, -0.012, 0.03, -0.08, 0, 0]], [1, O]], b),
    spin: key([[0.5, 0], [0.82, 2]], b), open: key([[0.44, 0], [0.52, 1], [0.79, 1], [0.87, 0]], b),
  };
}
function drawViewDual(out, id, v, tint) {
  const g = gunModel(id);
  const ready = v.raise && v.raise.a < 1 ? v.raise.a * v.raise.a * (3 - 2 * v.raise.a) : 1;
  const a = v.aim * v.aim * (3 - 2 * v.aim) * ready;
  const L = v.reload ? dualLoad(v.reload.u, v.reload.empty) : null;
  const k = v.reload?.k ?? 1;
  const T = v.raise?.b > 0 && ['twirl', 'twin'].includes(v.raise.act) ? dualTrick(v.raise.act, v.raise.b) : null;
  const w = v.raise?.w ?? 1;
  const turn = Math.round(T?.spin ?? 0);
  const spin = T ? turn + (T.spin - turn) * w : 0;
  const open = (T?.open ?? 0) * w;
  const first = (v.rounds ?? 0) % 2 === 1 ? 1 : -1;
  const G = between('grip', 'bolt', 0);
  const R = open > 0 ? { ...mixHold(G, between('loose', 'loose', 0), open), r: G.r, u: G.u, f: G.f } : G;
  const own = {};
  for (const s of [1, -1]) {
    const hot = v.slide > 0 && v.slide < 1.1 ? s === first : true;
    const q = s > 0 ? v : { ...v, sway: [-(v.sway?.[0] ?? 0), v.sway?.[1] ?? 0], lean: -v.lean, strafe: -(v.strafe ?? 0), kickYaw: -v.kickYaw, bob: v.bob + Math.PI };
    const d = [0, 1, 2, 3, 4, 5].map((i) => (L?.hand[i] ?? 0) * k + (T?.hand[i] ?? 0) * w);
    const pos = DUAL.hip.map((n, i) => n + (DUAL.aim[i] - n) * a + d[i] - (s < 0 && i === 1 ? 0.45 * tossing(v) : 0));
    const B = sway({ ...q, push: q.push * (hot ? 1.3 : 0.35), kick: q.kick * (hot ? 1.2 : 0.45) }, a, pos);
    const H = joint(B, 0, 0, 0, d[3], d[4] - 0.03, d[5] - 0.06 * (1 - a));
    let M = H;
    if (spin) {
      const K = joint(H, 0, 0, 0, -spin * Math.PI * 2);
      const c = at(H, ...DUAL.pivot);
      const e = at({ ...K, o: ZERO }, ...DUAL.pivot);
      M = { ...K, o: c.map((n, i) => n - e[i]) };
    }
    const flip = (F) => (s > 0 ? F : mirror(F));
    let P = s > 0 ? R : { ...R, r: flipX(R.r), u: flipX(R.u), f: flipX(R.f) };
    let HR = s > 0 ? handFrame(H, g.grip, P) : handFrame(mirror(H), g.grip, P);
    const elbow = s > 0 ? mix(ELBOW.right, AIM_ELBOW, 1 - a, a) : flipX(mix(ELBOW.right, AIM_ELBOW, 1 - a, a));
    const gun = flip(M);
    if (s < 0 && tossing(v) >= 1) tossHand(out, v.toss, tint);
    else {
      if (s < 0 && v.toss) {
        const t = tossPose(out, v.toss, tint);
        HR = mixFrame(HR, t.H, v.toss.k);
        P = mixHold(P, t.L, v.toss.k);
      }
      drawHand(out, HR, P, tint);
      drawArm(out, HR.o, easeElbow(HR, elbow), CAMERA.u, tint);
    }
    let mag = ZERO;
    if (L?.drop > 0 && L.drop < 0.3) {
      const t = L.drop * 2.2;
      const F = joint(gun, 0, 0, 0, -t * 1.6 * k, 0, 0);
      mag = { ...F, o: gun.o.map((n, i) => n + (i === 1 ? -(0.25 * t + 2.6 * t * t) : 0) * k) };
    } else if (L?.drop !== null && L?.drop !== undefined && L.drop >= 0.3 && k === 1) mag = null;
    const back = L && k === 1 ? L.slide : hot ? v.slide : 0;
    drawGun(out, gun, id, tint, { one: true, slide: [0, 0, -0.035 * back], mag });
    own[s] = gun;
  }
  const hit = own[first];
  return { tip: at(hit, ...tipOf(id, null)), dot: null, M: own[1], mist: null, fire: null };
}
export const TOSS_AT = 0.45;
export function tossAt({ t, kind }) {
  if (t >= TOSS.time + TOSS.back) return null;
  return { u: Math.min(1, 0.25 + (t / TOSS.time) * 0.75), kind, k: key([[0, 0], [TOSS.grab, 1], [TOSS.time, 1], [TOSS.time + TOSS.back, 0]], t) };
}
export const drawToss = (out, t) => tossHand(out, t, 1);
function tossHand(out, t, tint) {
  const { H, L } = tossPose(out, t, tint);
  drawHand(out, H, L, tint);
  drawArm(out, H.o, easeElbow(H, ELBOW.left), CAMERA.u, tint);
}
const tossing = (v) => (v.toss ? v.toss.k ?? 1 : 0);
function tossPose(out, { u, kind }, tint) {
  const p = curve([[0, [-0.2, -0.42, 0.24]], [0.22, [-0.24, -0.1, 0.2]], [0.45, [-0.13, 0.03, 0.46]], [0.62, [-0.02, -0.12, 0.52]], [1, [-0.08, -0.5, 0.36]]], u);
  const M = joint(CAMERA, ...p, key([[0, 0.2], [0.22, 1.15], [0.45, 0.25], [0.7, -0.6], [1, -0.9]], u), 0.2, 0.25);
  const L = between('shell', 'open', key([[0.4, 0], [0.5, 1]], u));
  const H = handFrame(M, [0, 0, 0], L);
  if (u < TOSS_AT) out.add(`throw.${kind}`, joint(M, 0.004, 0.03, 0.01), tint);
  return { H, L };
}
const PIVOT = 0.028;
const WRIST = { free: 22, max: 42 };
function easeWrist(M, h, elbow) {
  const H = handFrame(M, ZERO, h);
  const n = unit(H.o.map((v, i) => v - elbow[i]));
  const a = Math.acos(Math.max(-1, Math.min(1, dot(H.f, n)))) * (180 / Math.PI);
  if (a <= WRIST.free) return M;
  const room = WRIST.max - WRIST.free;
  const t = (a - WRIST.free - room * (1 - Math.exp(-(a - WRIST.free) / room))) * (Math.PI / 180);
  const x = unit(cross(H.f, n));
  const c = Math.cos(t);
  const s = Math.sin(t);
  const turn = (v) => {
    const w = cross(x, v);
    const k = dot(x, v) * (1 - c);
    return v.map((q, i) => q * c + w[i] * s + x[i] * k);
  };
  return { o: turn(M.o.map((v, i) => v - H.o[i])).map((v, i) => v + H.o[i]), r: turn(M.r), u: turn(M.u), f: turn(M.f) };
}
function spun(M, { spin, fly, open }, { pivot: [y, z] = [0, PIVOT], hook } = {}) {
  if (!fly && !spin.some(Boolean) && !(hook && open)) return M;
  const h = hook ? open * open * (3 - 2 * open) : 0;
  const c = at(M, 0, h ? y + (hook[0] - y) * h : y, h ? z + (hook[1] - z) * h : z);
  const K = joint(M, 0, 0, 0, ...spin);
  return { ...K, o: [0, 1, 2].map((i) => c[i] - K.u[i] * y - K.f[i] * z + (i === 1 ? fly : 0)) };
}
const flipX = (v) => [-v[0], v[1], v[2]];
const mirror = (M) => ({ o: flipX(M.o), r: flipX(M.r).map((n) => -n), u: flipX(M.u), f: flipX(M.f) });
export function drawMelee(out, K, id, tint = 1) {
  out.add(`melee.${id}`, K, tint);
  const joints = [];
  for (const { name, at: [y, z], on } of BITS[id] ?? []) {
    const J = { ...K, o: at(on === undefined ? K : joints[on], 0, y, z) };
    joints.push(J);
    out.add(`melee.${name}`, J, tint);
  }
}
export function drawViewMelee(out, id, v, swing = null, tint = 1) {
  const heavy = id === 'melee_axe' || id === 'melee_wrench';
  const W = swing ? (swing.t < swing.windup ? (swing.t / swing.windup) * 0.4 : 0.4 + Math.min(1, (swing.t - swing.windup) / swing.recover) * 0.6) : 0;
  const own = STANCE[id];
  const path = own?.path ?? (heavy
    ? [[0, [0.17, -0.21, 0.42]], [0.28, [0.2, 0.02, 0.42]], [0.42, [0.05, -0.08, 0.56]], [0.55, [-0.02, -0.26, 0.5]], [1, [0.17, -0.21, 0.42]]]
    : [[0, [0.17, -0.17, 0.42]], [0.25, [0.25, -0.05, 0.38]], [0.42, [0.02, -0.08, 0.56]], [0.55, [-0.14, -0.16, 0.46]], [1, [0.17, -0.17, 0.42]]]);
  const turn = own?.turn ?? (heavy
    ? [[0, [0.75, -0.35, 0.1]], [0.28, [1.7, -0.2, 0.2]], [0.42, [0.2, -0.15, 0.1]], [0.55, [-0.45, -0.3, 0]], [1, [0.75, -0.35, 0.1]]]
    : [[0, [0.85, -0.55, 0.15]], [0.25, [1.2, 0.1, -0.5]], [0.42, [0.25, -0.8, -1.35]], [0.55, [0.02, -1.35, -1.45]], [1, [0.85, -0.55, 0.15]]]);
  const E = curve([[0, KNIFE_ELBOW.right], [0.28, [0.36, -0.24, 0]], [0.42, [0.26, -0.2, 0.02]], [0.55, [0.24, -0.26, 0]], [1, KNIFE_ELBOW.right]], W);
  const EL = curve([[0, KNIFE_ELBOW.left], [0.28, [0.02, -0.46, 0.12]], [0.42, [-0.14, -0.36, 0.02]], [1, KNIFE_ELBOW.left]], W);
  const act = v.raise?.act;
  const T = trickPose(id, act, v.raise?.b ?? 0, v.raise?.w ?? 0);
  const now = (list) => mix(curve(list, W), list[0][1], 1 - v.lower, v.lower);
  const place = (q) => {
    const B = sway(v, 0, now(path).map((n, i) => n + q.hand[i]));
    const M = easeWrist(joint(B, 0, 0, 0, ...now(turn).map((n, i) => n + q.hand[3 + i])), between('melee', 'loose', q.open), E);
    return { M, K: spun(M, q, own) };
  };
  const { M, K } = place(T);
  const R = between('melee', 'loose', T.open);
  const HR = handFrame(M, [0, 0, 0], R);
  drawHand(out, HR, R, tint);
  drawArm(out, HR.o, easeElbow(HR, E), CAMERA.u, tint);
  if (tossing(v) >= 1 || (v.toss && !own?.two && !heavy)) tossHand(out, v.toss, tint);
  else if (own?.two) {
    const ML = mirror(M);
    let RL = { ...R, r: flipX(R.r), u: flipX(R.u), f: flipX(R.f) };
    let HL = handFrame(ML, [0, 0, 0], RL);
    if (v.toss) {
      const q = tossPose(out, v.toss, tint);
      HL = mixFrame(HL, q.H, v.toss.k);
      RL = mixHold(RL, q.L, v.toss.k);
    }
    drawHand(out, HL, RL, tint);
    drawArm(out, HL.o, easeElbow(HL, flipX(E)), CAMERA.u, tint);
    out.add(`melee.${id}`, mirror(K), tint);
  } else if (heavy) {
    const j = (v.raise ? joins(false, v.raise.a) : 1) * T.left;
    let L = between('open', 'meleeL', j);
    let HL = mixFrame(handFrame(joint(CAMERA, -0.3, -0.5, 0.42), [0, 0, 0], L), handFrame(M, [0, 0, 0.2], L), j);
    if (T.palm > 0) {
      const P = between('open', 'open', 0);
      const under = joint(CAMERA, ...[0, 1, 2].map((i) => (i === 2 ? -1 : 1) * K.o[i] + (i === 2 ? -1 : 1) * K.f[i] * 0.3 - (i === 1 ? 0.03 : 0)), 0, 0.3, 0);
      const q = T.palm * (1 - j);
      HL = mixFrame(HL, handFrame(under, [0, 0, 0], P), q);
      L = mixHold(L, P, q);
    }
    if (v.toss) {
      const q = tossPose(out, v.toss, tint);
      HL = mixFrame(HL, q.H, v.toss.k);
      L = mixHold(L, q.L, v.toss.k);
    }
    drawHand(out, HL, L, tint);
    drawArm(out, HL.o, easeElbow(HL, EL), CAMERA.u, tint);
  }
  out.add(`melee.${id}`, K, tint);
  const joints = [];
  for (const { name, at: [y, z], on, slide } of BITS[id] ?? []) {
    const from = at(on === undefined ? K : joints[on], 0, y, z - (slide ? T.bits[name] ?? 0 : 0));
    const J = { ...joint(K, 0, 0, 0, slide ? 0 : (T.bits[name] ?? 0) * Math.PI * 2), o: from };
    joints.push(J);
    out.add(`melee.${name}`, J, tint);
  }
  if (GLOW[id]) out.add(`melee.${GLOW[id]}`, K, tint * (0.4 + T.glow * 1.6));
  if (HANG[id]) {
    const { from, parts } = HANG[id];
    const lag = v.raise?.len ? 0.02 / v.raise.len : 0.02;
    let p = at(K, ...from);
    parts.forEach(([name, len], i) => {
      const was = act && v.raise.b > 0 ? at(place(trickPose(id, act, Math.max(0, v.raise.b - lag * (i + 1)), v.raise.w)).K, ...from) : p;
      const tug = was.map((n, k) => (n - at(K, ...from)[k]) * 1.1);
      const d = [tug[0] - (v.sway?.[0] ?? 0) * 0.03, tug[1] - 0.055, tug[2] + 0.012];
      const l = Math.hypot(...d);
      const f = d.map((n) => n / l);
      const r = cross(f, i % 2 && name === 'link' ? [1, 0, 0] : [0, 0.3, 1]);
      const m = Math.hypot(...r) || 1;
      const R1 = r.map((n) => n / m);
      out.add(`melee.${name}`, { o: p, r: R1, u: cross(f, R1).map((n) => -n), f: f.map((n) => n * len) }, tint);
      p = p.map((n, k) => n + f[k] * len);
    });
  }
  return { tip: at(K, 0, 0, 0.2), dot: null, M, mist: id === 'melee_ritual' ? [0.12, 0.42].map((z) => at(K, 0, 0.004, z)) : null };
}
