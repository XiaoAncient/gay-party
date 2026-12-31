
import { B, F } from '../../src/sim/tiles.js';
import { BOLT_HEAD, QUIET_ALPHA, TRACER_COLOR, tracerTail } from '../../src/data/tracers.js';
import { FLASH, GORE, SMOKE, SOLIDS, TRACER } from './fdata.js';
import { LOOK } from './fshader.js';
import { at } from './fmodel.js';
import { norm } from './fshape.js';
import { rayWorld } from './fray.js';
import { liftAt } from './fstack.js';
import { insideSolid } from './fsolid.js';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const flashSeen = (aim) => Math.max(0, 1 - aim / FLASH.aim);
export const flashSize = (type, aim, sup) => (FLASH.size[type] ?? FLASH.other) * flashSeen(aim) * (sup ? FLASH.sup : 1);
export function muzzleSmoke(type, aim, c, right, front, rnd = Math.random) {
  const S = SMOKE;
  const n = S.puffs[type] ?? 1;
  return Array.from({ length: n }, (_, i) => {
    const side = (n > 1 ? (i % 2 ? 1 : -1) : rnd() < 0.5 ? 1 : -1) * S.side * (0.7 + rnd() * 0.5);
    const v = [0, 1, 2].map((k) => right[k] * side + front[k] * 0.7);
    return { kind: 2, a: S.a * (1 - (1 - S.aim) * aim), x: c[0], y: c[2], z: c[1], vx: v[0], vy: v[2], vz: v[1] + S.up * (0.6 + rnd() * 0.5), s: S.size * (0.8 + rnd() * 0.4), t: S.life, life: S.life, col: [0.5, 0.5, 0.5], g: 0, grow: S.grow };
  });
}
const glow = (rgb, k) => rgb.split(',').map((c) => {
  const y = Math.min(0.96, (Number(c) / 255) ** 2.2);
  const [a, b, d] = [2.51 - 2.43 * y, 0.03 - 0.59 * y, -0.14 * y];
  return ((-b + Math.sqrt(b * b - 4 * a * d)) / (2 * a) / LOOK.exposure) * k;
});
export function tracerOf(b) {
  const tier = Object.hasOwn(TRACER_COLOR, b.tier) ? b.tier : 0;
  if (b.cal === 'bolt') return { col: TRACER.bolt, long: 0.7, halo: false, bolt: true, tip: glow(BOLT_HEAD[tier], 1) };
  return { col: glow(TRACER_COLOR[tier], TRACER.bright * (b.quiet ? QUIET_ALPHA : 1)), long: tracerTail(b.cal, tier) * TRACER.long, halo: tier >= 4 && !b.quiet, bolt: false, tip: null };
}
export const inside = (A, B) => {
  const turn = (v) => [0, 1, 2].map((i) => A.r[i] * v[0] + A.u[i] * v[1] + A.f[i] * v[2]);
  return { o: at(A, ...B.o), r: turn(B.r), u: turn(B.u), f: turn(B.f) };
};
export const relative = (A, B) => {
  const k = 1 / dot(A.r, A.r);
  const back = (v) => [dot(v, A.r) * k, dot(v, A.u) * k, dot(v, A.f) * k];
  return { o: back([0, 1, 2].map((i) => B.o[i] - A.o[i])), r: back(B.r), u: back(B.u), f: back(B.f) };
};
export function blendM(A, B, k) {
  if (k >= 1) return B;
  const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
  const f = norm(mix(A.f, B.f));
  const u0 = mix(A.u, B.u);
  const d = dot(u0, f);
  const u = norm(u0.map((v, i) => v - f[i] * d));
  return { o: mix(A.o, B.o), r: cross(f, u), u, f };
}
function spin(M, w) {
  const a = Math.hypot(...w);
  if (a < 1e-7) return M;
  const k = w.map((v) => v / a);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const rot = (v) => {
    const x = cross(k, v);
    const d = dot(k, v) * (1 - c);
    return v.map((q, i) => q * c + x[i] * s + k[i] * d);
  };
  const f = norm(rot(M.f));
  const u0 = rot(M.u);
  const d = dot(u0, f);
  const u = norm(u0.map((v, i) => v - f[i] * d));
  return { o: M.o, r: cross(f, u), u, f };
}
export function gib(parts, M, { long = null, half = 0, r = 0.05, v, w, bleed = 0 }) {
  return { parts: parts.map(([name, P, cut]) => [name, relative(M, P), cut]), M, long, half, r, v: [...v], w: [...w], bleed, rest: false, t: 0, land: 0 };
}
const blocked = (w, x, h, y) => insideSolid(w, x, y, h);
export function stepGib(w, g, time) {
  g.t += time;
  if (g.rest) return;
  for (let left = time; left > 1e-6; left -= 1 / 90) {
    const dt = Math.min(left, 1 / 90);
    g.v[1] -= 9.8 * dt;
    const o = [...g.M.o];
    for (const i of [0, 2]) {
      const to = o[i] + g.v[i] * dt;
      const p = i ? [o[0], to] : [to, o[2]];
      if (blocked(w, p[0], o[1], p[1]) && !blocked(w, o[0], o[1], o[2])) g.v[i] *= -0.25;
      else o[i] = to;
    }
    o[1] += g.v[1] * dt;
    let M = spin({ ...g.M, o }, g.w.map((v) => v * dt));
    const tall = g.long ? Math.abs(M[g.long][1]) : 0;
    const low = g.r + g.half * tall + (w.wells ? liftAt(w, o[0], o[2]) : 0);
    if (M.o[1] <= low) {
      M.o[1] = low;
      if (g.v[1] < -1) g.land++;
      g.v[1] = g.v[1] < -1 ? -g.v[1] * 0.25 : 0;
      const drag = Math.exp(-7 * dt);
      for (const i of [0, 2]) g.v[i] *= drag;
      g.w = g.w.map((q) => q * Math.exp(-9 * dt));
      if (g.long && tall > 1e-3) {
        const L = M[g.long];
        const flat = norm(cross(L, [0, L[1] > 0 ? -1 : 1, 0]));
        M = spin(M, flat.map((q) => q * Math.asin(Math.min(1, tall)) * (1 - Math.exp(-9 * dt))));
      }
      if (Math.hypot(...g.v) < 0.03 && Math.hypot(...g.w) < 0.1 && tall < 0.02) g.rest = true;
    }
    g.M = M;
    if (g.rest) return;
  }
}
export function severed(bones, ev, man, hat, rnd = Math.random) {
  const out = [];
  const d = [ev.dir.x, ev.dir.z, ev.dir.y];
  const q = () => (rnd() - 0.5) * 2;
  const push = (k, up) => [d[0] * k + q() * 0.9, up + rnd() * 1.2, d[2] * k + q() * 0.9];
  const tumble = (k) => [q() * k, q() * k, q() * k];
  const mid = (M, x, y, z) => ({ o: at(M, x, y, z), r: norm(M.r), u: norm(M.u), f: norm(M.f) });
  const cap = (M, a, r, y, z) => ({ o: at(M, 0, y, z), r: M.r.map((v) => v * r), u: (a === 'f' ? M.u : M.f).map((v) => v * r), f: M[a].map((v) => -v * r * (a === 'f' ? 1 : -1)) });
  if (!man) return out;
  for (const g of ev.gone) {
    const s = g.at(-1);
    const b = (k) => bones[k + s];
    if (g === 'head') {
      const H = bones.head;
      for (let i = 0; i < 9; i++) {
        const c = mid(H, q() * 0.06, q() * 0.08, q() * 0.07);
        const r = 0.018 + rnd() * 0.024;
        const M = { o: c.o, r: H.r, u: H.u, f: H.f };
        out.push(gib([[i % 3 === 2 ? 'gore.bone' : 'gore.chunk', { o: c.o, r: H.r.map((v) => v * r), u: H.u.map((v) => v * r), f: H.f.map((v) => v * r) }]], M, { r: r * 0.7, v: push(1 + rnd() * 3, 1), w: tumble(16), bleed: 0.5 }));
      }
    } else if (g.startsWith('upper')) {
      const U = b('upper');
      const list = [[`${man}.upper`, U, 'upper'], [`${man}.lower`, b('lower')], [`${man}.open`, b('hand')], ['gore.cut', cap(U, 'f', 0.056, 0, -0.045)]];
      out.push(gib(list, mid(U, 0, 0, 0.24), { long: 'f', half: 0.26, r: 0.055, v: push(2.2, 1.6), w: tumble(9), bleed: 1 }));
    } else if (g.startsWith('lower')) {
      const L = b('lower');
      out.push(gib([[`${man}.lower`, L, 'lower'], [`${man}.open`, b('hand')], ['gore.cut', cap(L, 'f', 0.047, 0, -0.02)]], mid(L, 0, 0, 0.14), { long: 'f', half: 0.17, r: 0.045, v: push(2.6, 1.8), w: tumble(12), bleed: 1 }));
    } else if (g.startsWith('thigh')) {
      const T = b('thigh');
      out.push(gib([[`${man}.thigh`, T, 'thigh'], [`${man}.shin`, b('shin')], ['gore.cut', cap(T, 'u', 0.088, 0.03, 0)]], mid(T, 0, -0.38, 0), { long: 'u', half: 0.38, r: 0.075, v: push(1.4, 1), w: tumble(5), bleed: 1 }));
    } else if (g.startsWith('shin')) {
      const S = b('shin');
      out.push(gib([[`${man}.shin`, S, 'shin'], ['gore.cut', cap(S, 'u', 0.066, 0.01, 0)]], mid(S, 0, -0.2, 0), { long: 'u', half: 0.2, r: 0.065, v: push(1.8, 1.4), w: tumble(8), bleed: 1 }));
    }
  }
  if (hat) {
    const H = bones.hat ?? bones.head;
    out.push(gib([[`${man}.hat`, H]], mid(H, 0, 0.09, 0), { r: 0.07, long: 'f', half: 0.03, v: push(1.6, 2), w: tumble(9) }));
  }
  return out;
}
export const floorAt = (w, x, y) => (w.map.inBounds(Math.floor(x), Math.floor(y)) && w.map.getFloor(Math.floor(x), Math.floor(y)) === F.PLANK ? 0.038 : 0.012) + (w.wells ? liftAt(w, x, y) : 0);
export function groundStain(w, x, y, r, extra = {}) {
  return { c: [x, floorAt(w, x, y), y], a: [r, 0, 0], b: [0, 0, r], ...extra };
}
const FLAT = new Set([B.WALL, B.WINDOW, B.LOCKED]);
export function splash(w, o, d, max, r) {
  const h = rayWorld(w, o, d, max, 'bullet');
  if (!h || h.b === -2) return null;
  const p = { x: o.x + d.x * h.t, y: o.y + d.y * h.t, z: o.z + d.z * h.t };
  if (h.b === -1) return groundStain(w, p.x, p.y, r);
  if (!FLAT.has(h.b)) return null;
  const [u, v] = [p.x - h.tx, p.y - h.ty];
  const side = [[u, [-1, 0, 0]], [1 - u, [1, 0, 0]], [v, [0, 0, -1]], [1 - v, [0, 0, 1]]].reduce((a, b) => (b[0] < a[0] ? b : a));
  if (side[0] > 0.02) return null;
  const n = side[1];
  const top = SOLIDS[h.b].parts.at(-1)[1];
  if (p.z + r * 0.7 > top || p.z - r * 0.7 < 0) return null;
  return { c: [p.x + n[0] * 0.012, p.z, p.y + n[2] * 0.012], a: [Math.abs(n[2]) * r, 0, Math.abs(n[0]) * r], b: [0, r, 0] };
}
