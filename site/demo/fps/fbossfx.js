
import { ENEMIES } from '../../src/data/enemies.js';
import { ZOMB } from './fdata.js';
import { groundStain } from './fgore.js';
const mul = (a, k) => a.map((q) => q * k);
const q = () => (Math.random() - 0.5) * 2;
const hash = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const ghostOfBoss = (e) => (e.vanish > 0 && !e.dead ? ZOMB.vanish : 1);
export function bossEvent(view, e) {
  const bit = (kind, z, v, s, t, col, more) => view.bits.push({ kind, a: 1, x: e.x, y: e.y, z, vx: v[0], vy: v[1], vz: v[2], s, t, life: t, g: kind === 3 ? 9 : 0, col, ...more });
  const puffs = (n, z, sp, s, t, col, a = 0.5) => {
    for (let i = 0; i < n; i++) bit(2, z + q() * 0.5, [q() * sp, q() * sp, Math.random() * sp * 0.5], s * (0.7 + Math.random() * 0.6), t * (0.7 + Math.random() * 0.6), col, { a, grow: 1.4 });
  };
  const bits = (n, z, sp, s, t, col) => {
    for (let i = 0; i < n; i++) bit(3, z, [q() * sp, q() * sp, Math.random() * sp * 0.9], s * (0.6 + Math.random() * 0.8), t * (0.6 + Math.random() * 0.8), col);
  };
  if (e.type === 'zslam') {
    const mist = e.kind === 'mistmother';
    const r = e.r || 3;
    (view.waves ??= []).push({ t: 0, x: e.x, y: e.y, r, mist });
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2;
      const s = r * (2.1 + Math.random() * 0.8);
      bit(2, mist ? 0.9 + q() * 0.6 : 0.15, [Math.cos(a) * s, Math.sin(a) * s, mist ? 0 : 0.5], 0.22 + Math.random() * 0.16, 0.45 + Math.random() * 0.3, mist ? [0.5, 0.53, 0.58] : [0.33, 0.29, 0.22], { a: 0.55, grow: 2 });
    }
    if (!mist) bits(36, 0.1, 5, 0.04, 0.8, [0.2, 0.18, 0.15]);
    return true;
  }
  if (e.type === 'zsplit') {
    bits(34, 1.2, 5.5, 0.04, 0.9, [0.2, 0.17, 0.14]);
    if (view.gore) {
      bits(70, 1.2, 6, 0.05, 1.1, [0.14, 0.008, 0.006]);
      puffs(8, 1.1, 1.4, 0.35, 0.7, [0.2, 0.015, 0.012]);
      view.stain(groundStain(view.w, e.x, e.y, 1.3));
    }
    return true;
  }
  if (e.type === 'zvanish') return puffs(16, 1.1, 1.3, 0.38, 1, [0.5, 0.52, 0.56], 0.5), true;
  if (e.type === 'zsummon') {
    bits(40, 1.5, 4.5, 0.02, 0.7, [1.6, 0.5, 2.6]);
    puffs(8, 1.2, 1, 0.3, 0.7, [0.28, 0.12, 0.42], 0.45);
    (view.waves ??= []).push({ t: 0, x: e.x, y: e.y, r: 2.4, cast: true });
    return true;
  }
  if (e.type === 'zboss') {
    puffs(18, 0.4, 2.2, 0.45, 1.3, [0.34, 0.3, 0.24], 0.6);
    bits(30, 0.1, 5, 0.04, 0.9, [0.2, 0.17, 0.13]);
    return true;
  }
  return false;
}
export function groundRing(view, x, y, r, col, k, fill = 0, n = 40, w = 0.045) {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const l = (Math.PI * r) / n + 0.01;
    view.quad([x + c * r, 0.035, y + s * r], [-s * l, 0, c * l], [c * w, 0, s * w], 11, mul(col, k), 0.9);
  }
  if (fill > 0) view.quad([x, 0.03, y], [r * fill * 1.15, 0, 0], [0, 0, r * fill * 1.15], 8, mul(col, 0.3 * k));
}
export function bossFx(view, v, eye, B) {
  const { w, time } = view;
  const far = (x, y) => Math.hypot(x - eye[0], y - eye[2]) > v.far;
  for (const e of w.enemies) {
    if (e.dead || far(e.x, e.y)) continue;
    const S = ENEMIES[e.type]?.slam;
    if (e.slamW && S) {
      const f = Math.min(1, e.slamW.f ?? e.slamW.t / S.windup);
      groundRing(view, e.x, e.y, S.radius, [1.9, 0.22, 0.14], 0.65 + 0.35 * Math.sin(time * 26), f, 48, 0.05);
    }
    if (e.type === 'mistmother' && !(e.vanish > 0) && v.dt > 0 && Math.random() < v.dt * 9) {
      const a = Math.random() * 6.28;
      view.bits.push({ kind: 2, a: 0.3, x: e.x + Math.cos(a) * 0.5, y: e.y + Math.sin(a) * 0.5, z: 0.15, vx: Math.cos(a) * 0.4, vy: Math.sin(a) * 0.4, vz: 0.12, s: 0.3, t: 1.8, life: 1.8, g: 0, grow: 1.5, col: [0.42, 0.45, 0.5] });
    }
    if (e.castAt !== undefined && w.time - e.castAt < 0.7) {
      const k = Math.sin(Math.min(1, (w.time - e.castAt) / 0.7) * Math.PI);
      const col = e.type === 'mistmother' ? [0.5, 0.7, 1] : e.type === 'warden' ? [0.9, 0.9, 0.5] : [0.9, 0.3, 1.5];
      view.quad([e.x + Math.cos(e.angle) * 0.4, e.type === 'mistmother' ? 2.5 : 2.05, e.y + Math.sin(e.angle) * 0.4], mul(B.r, 0.36 * k), mul(B.u, 0.36 * k), 8, mul(col, 0.6 * k));
    }
  }
  for (const s of view.waves ?? []) {
    s.t += v.dt;
    const u = Math.min(1, s.t / 0.45);
    if (far(s.x, s.y)) continue;
    const col = s.col ?? (s.cast ? [0.9, 0.3, 1.5] : s.mist ? [0.7, 0.78, 0.9] : [0.9, 0.72, 0.45]);
    groundRing(view, s.x, s.y, 0.3 + s.r * Math.sqrt(u), col, 1 - u, 0, 44, 0.09 * (1 - u) + 0.02);
  }
  if (view.waves) view.waves = view.waves.filter((s) => s.t < 0.45);
}
export const flameOf = (e) => (e.dead ? null : e.aflame ? [1.75, 0.95, 26] : e.burn ? [1.1, 0.4, 9] : null);
export const bossLights = (w, time) => w.enemies.filter((e) => e.aflame && !e.dead).map((e) => [e.x, 1.4, e.y, 0.6 + 0.12 * Math.sin(time * 15 + hash(e.id))]);
export const quakeOf = (e, p) => {
  if (e.type !== 'zslam' || e.kind === 'mistmother') return 0;
  return Math.max(0, 1 - Math.hypot(e.x - p.x, e.y - p.y) / ((e.r || 3) + 6));
};
