
import { DRAW, RELOAD } from './fdata.js';
import { curve, key } from './fmodel.js';
import { GUNS, shapeOf } from './fspec.js';
import { canPress, handCycled } from './fsim.js';
import { WEAPONS } from '../../src/data/items.js';
export function lookAct(id, loaded = true) {
  const s = shapeOf(id);
  if (RELOAD.drum.includes(s)) return 'drum2';
  if (RELOAD.hinge.includes(s)) return loaded ? 'shell' : 'break2';
  if (RELOAD.string.includes(s)) return loaded ? 'arrow' : 'string';
  if (RELOAD.belt.includes(s)) return 'belt';
  if (RELOAD.pair.includes(s)) return 'twin';
  if (RELOAD.cell.includes(s)) return 'mag';
  if (!canPress(s)) return GUNS[s].parts.includes('pump') ? 'tube' : 'auto';
  return 'mag';
}
export function rackAct(id, loaded = true) {
  const s = shapeOf(id);
  if (WEAPONS[s].type === 'pistol') return loaded ? 'press' : null;
  return RELOAD.shell.includes(s) && handCycled(s) ? 'lever' : handCycled(s) ? 'turn' : GUNS[s].rack[0] < 0 ? 'slap' : 'bolt';
}
export const SECOND = { mag: 0.66, tube: 0.5, auto: 0.5, belt: 0.64 };
export const secondAct = (act, id, loaded) => (act === 'mag' ? rackAct(id, loaded) : act === 'tube' ? 'pump' : act === 'auto' ? (handCycled(shapeOf(id)) ? rackAct(id, loaded) : 'bolt') : act === 'belt' ? 'bolt' : null);
export const lookTime = (act) => DRAW.look[act] ?? DRAW.act[act] * DRAW.look.other;
const OUT = 0.2;
const BACK = 0.5;
const DONE = 0.72;
export function magLook(b) {
  const v = b < OUT ? (b / OUT) * 0.26 : b < (OUT + BACK) / 2 ? 0.26 : b < BACK + 0.08 ? 0.73 : Math.min(1, 0.73 + ((b - BACK - 0.08) / (DONE - BACK - 0.08)) * 0.27);
  return {
    v, K: key([[OUT - 0.04, 0], [OUT + 0.1, 1], [BACK - 0.02, 1], [BACK + 0.08, 0]], b),
    rot: curve([[0, [0.3, -1.25, 0.1]], [0.24, [0.3, -1.25, 0.1]], [0.36, [0.5, -0.85, 0.2]], [0.46, [0.85, -0.45, 0.1]], [0.56, [0.5, -0.4, 0]], [1, [0, 0, 0]]], b),
    pos: [-0.045, -0.075, 0.36],
  };
}
export function lookPose(g, act, b) {
  const face = key([[0.03, 0], [0.24, 1], [0.76, 1], [1, 0]], b);
  const go = (k, hold, from, to) => ({ fore: curve([[0, g.fore], ...k, [1, g.fore]], b), hold, on: key([[0.03, 0], [from, 1], [to, 1], [0.97, 0]], b) });
  if (act === 'drum2') {
    const [x, y, z] = g.port;
    const open = key([[0.1, 0], [0.2, 1], [0.78, 1], [0.86, 0]], b);
    return {
      ...go([[0.1, [x + 0.02, y + 0.01, z]], [0.2, [x - 0.02, y - 0.02, z]], [0.27, [x - 0.012, y + 0.028, z]], [0.34, [x - 0.03, y - 0.035, z]], [0.62, [x - 0.03, y - 0.04, z]], [0.76, [x - 0.02, y - 0.02, z]], [0.86, [x + 0.02, y, z]]], 'open', 0.12, 0.82),
      open, turns: 2 * spinDown((b - 0.27) / 0.36), turn: face * 0.5, tilt: face * 1.1, bump: key([[0.8, 0], [0.87, 1], [0.98, 0]], b),
    };
  }
  if (act === 'tube' || act === 'auto') {
    const q = b / SECOND.tube;
    const [x, y, z] = g.port;
    const see = key([[0.04, 0], [0.34, 1], [0.8, 1], [1.12, 0]], q);
    const p = curve([[0, g.fore], [0.36, [x - 0.012, y - 0.03, z - 0.02]], [0.52, [x, y - 0.012, z]], [0.62, [x, y - 0.012, z + 0.004]], [0.76, [x - 0.012, y - 0.034, z - 0.01]], [1.05, g.fore], [2, g.fore]], q);
    return { fore: p, hold: 'shell', on: key([[0.06, 0], [0.34, 1], [0.74, 1], [1, 0]], q), turn: -see * 0.3, tilt: see * 1.25, bump: 0.5 * key([[0.44, 0], [0.54, 1], [0.7, 0]], q) };
  }
  if (act === 'belt') {
    const q = b / SECOND.belt;
    const lid = key([[0.2, 0], [0.4, 1], [0.7, 1], [0.84, 0]], q);
    const hold = lidGrip(g, lid);
    const near = key([[0.02, 0], [0.18, 1], [0.86, 1], [1.05, 0]], q);
    const see = key([[0.05, 0], [0.4, 1], [0.72, 1], [1.05, 0]], q);
    return { fore: g.fore.map((n, i) => n + (hold[i] - n) * near + (i === 0 ? -0.05 : i === 1 ? 0.02 : 0) * Math.sin(Math.PI * near)), hold: 'slide', on: near, lid, turn: -see * 0.15, tilt: see * 0.55, pull: see * 0.04, bump: -key([[0.78, 0], [0.85, 1], [1.05, 0]], q) };
  }
  if (act === 'shell' || act === 'break2') {
    const open = key([[0.08, 0], [0.24, 1], [0.76, 1], [0.87, 0]], b);
    const reach = key([[0.2, 0], [0.33, 1], [0.66, 1], [0.8, 0]], b);
    return {
      fore: g.fore.map((n, i) => n - (i === 1 ? 0.12 * open : i === 2 ? 0.03 * open : 0)), open, take: act === 'shell' ? { near: reach, out: key([[0.34, 0], [0.46, 1], [0.54, 1], [0.64, 0]], b) } : null,
      hold: act === 'shell' ? 'shell' : null, on: reach, yaw: -face * 0.55, turn: face * 0.35, tilt: face * 0.8, bump: key([[0.8, 0], [0.88, 1], [0.98, 0]], b),
    };
  }
  const seat = [0, 0.05, 0.2];
  const near = key([[0.03, 0], [0.2, 1], [0.8, 1], [0.98, 0]], b);
  const up = key([[0.2, 0], [0.36, 1], [0.62, 1], [0.78, 0]], b);
  return {
    fore: g.fore.map((n, i) => n + (seat[i] - n) * near + [-0.05, 0.075, 0.02][i] * up + (i === 0 ? -0.05 : 0) * Math.sin(Math.PI * near)), hold: 'shell', on: near, seat,
    arrow: b > 0.2 && b < 0.78 ? [0.75 * up, -0.75 * up, 1.6 * key([[0.36, 0], [0.62, 1], [0.78, 0]], b)] : null, turn: face * 0.2, tilt: face * 0.35, bump: 0.6 * key([[0.74, 0], [0.8, 1], [0.94, 0]], b),
  };
}
const spinDown = (q) => (q <= 0 ? 0 : q >= 1 ? 1 : 1 - (1 - q) ** 2.4);
export const LID = { hinge: [0.062, 0.17], open: 0.95, grip: [0, 0.082, -0.03] };
export function lidGrip(g, k) {
  const [y, z] = LID.hinge;
  const a = -LID.open * k;
  const [, gy, gz] = LID.grip;
  const [dy, dz] = [gy - y, gz - z];
  return [0, y + dy * Math.cos(a) + dz * Math.sin(a), z + dz * Math.cos(a) - dy * Math.sin(a)];
}
