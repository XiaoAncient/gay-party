
import { BUY_DOORS, GENERATOR, PERKS, PERK_SPOTS, PAP_SPOT, TRAPS, trapZone } from '../../src/data/asylum.js';
import { ENEMIES } from '../../src/data/enemies.js';
import { FLAME, TURRET, turretLevel } from '../../src/sim/zombies.js';
import { NIGHT, TOWER, ZOMB } from './fdata.js';
import { Geo, ring } from './fshape.js';
import { facing, joint } from './fmodel.js';
import { outward } from './fasylum.js';
import { bossLights } from './fbossfx.js';
import { lcdColor, officeLights, officeThings } from './fotfx.js';
import { hookGeo } from './fspecial.js';
const mul = (a, k) => a.map((q) => q * k);
const hash = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const ACID = [0.3, 0.62, 0.05];
export function towerGeo() {
  const legs = new Geo(1600);
  const rod = (g, a, b, r, n = 8) => g.loft([a, b].map((c) => {
    const d = b.map((v, i) => v - a[i]);
    const l = Math.hypot(...d);
    const f = d.map((v) => v / l);
    const s = Math.hypot(f[0], f[2]) < 0.2 ? [1, 0, 0] : [-f[2] / Math.hypot(f[0], f[2]), 0, f[0] / Math.hypot(f[0], f[2])];
    const u = [f[1] * s[2] - f[2] * s[1], f[2] * s[0] - f[0] * s[2], f[0] * s[1] - f[1] * s[0]];
    return ring(0, 0, 0, r, r, 2, n).map(([p, q]) => c.map((v, i) => v + s[i] * p + u[i] * q));
  }));
  legs.set('gunmetal', [0.5, 0.52, 0.5]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    rod(legs, [x * 0.05, 0.66, z * 0.05], [x * 0.4, 0.02, z * 0.4], 0.02);
    rod(legs, [x * 0.02, 0.36, z * 0.02], [x * 0.24, 0.32, z * 0.24], 0.011, 6);
    legs.box(x * 0.4 - 0.045, 0, z * 0.4 - 0.045, x * 0.4 + 0.045, 0.022, z * 0.4 + 0.045, 0.006);
  }
  rod(legs, [0, 0.3, 0], [0, 0.8, 0], 0.034, 12);
  legs.set('green', [0.95, 1.1, 0.8]).loft([[0.78, 0.05], [0.8, 0.085], [0.84, 0.085], [0.85, 0.06]].map(([y, r]) => ring(0, 0, 0, r, r, 2, 16).map(([p, q]) => [p, y, q])));
  const mg = new Geo(2600);
  mg.set('green', [0.95, 1.1, 0.8]).box(-0.1, -0.09, -0.06, -0.075, 0.07, 0.1, 0.006).box(0.075, -0.09, -0.06, 0.1, 0.07, 0.1, 0.006);
  mg.set('gunmetal', [0.62, 0.62, 0.64]).box(-0.065, -0.05, -0.3, 0.065, 0.07, 0.22, 0.012);
  mg.set('gunmetal', [0.48, 0.48, 0.5]).box(-0.055, 0.07, -0.16, 0.055, 0.1, 0.12, 0.008);
  rod(mg, [0, 0.01, 0.2], [0, 0.01, 0.72], 0.021, 12);
  rod(mg, [0, 0.01, 0.2], [0, 0.01, 0.52], 0.034, 12);
  mg.set('gunmetal', [0.18, 0.18, 0.19]);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) mg.box(s * 0.032 - 0.004, 0.0, 0.25 + i * 0.045, s * 0.032 + 0.004, 0.02, 0.275 + i * 0.045);
  rod(mg, [0, 0.01, 0.7], [0, 0.01, 0.8], 0.029, 12);
  mg.set('green', [0.85, 0.98, 0.7]).box(0.1, -0.16, -0.14, 0.27, 0.05, 0.1, 0.012);
  mg.set('green', [1.05, 1.2, 0.88]).box(0.095, 0.05, -0.145, 0.275, 0.066, 0.105, 0.006);
  mg.set('gunmetal', [1.55, 1.2, 0.5]);
  for (let i = 0; i < 6; i++) mg.box(0.06 + i * 0.019, 0.066 + Math.sin((i / 5) * Math.PI) * 0.024, -0.045, 0.073 + i * 0.019, 0.081 + Math.sin((i / 5) * Math.PI) * 0.024, 0.045, 0.003);
  mg.set('polymer', [0.16, 0.17, 0.17]).box(-0.045, 0.1, -0.1, 0.045, 0.18, 0.05, 0.01);
  mg.set('glow', [1.6, 0.25, 0.15]).box(-0.02, 0.125, 0.05, 0.02, 0.16, 0.056);
  const flame = new Geo(2600);
  flame.set('green', [1.5, 0.75, 0.45]).box(-0.1, -0.09, -0.05, -0.075, 0.06, 0.08, 0.006).box(0.075, -0.09, -0.05, 0.1, 0.06, 0.08, 0.006);
  flame.set('rust', [1.5, 0.5, 0.32]);
  flame.loft([[-0.2, 0.05], [-0.18, 0.1], [-0.14, 0.115], [0.16, 0.115], [0.2, 0.1], [0.225, 0.045], [0.26, 0.04]].map(([y, r]) => ring(0, 0, 0, r, r, 2, 18).map(([p, q]) => [p, y, q - 0.2])));
  flame.set('plaster', [1.6, 1.4, 0.4]).loft([[-0.03, 0.117], [0.05, 0.117]].map(([y, r]) => ring(0, 0, 0, r, r, 2, 18).map(([p, q]) => [p, y, q - 0.2])), { cap: false });
  flame.set('gunmetal', [0.6, 0.6, 0.6]).box(-0.055, -0.05, -0.1, 0.055, 0.055, 0.2, 0.012);
  rod(flame, [0, 0, 0.18], [0, 0, 0.5], 0.028, 12);
  flame.set('gunmetal', [0.35, 0.3, 0.28]);
  flame.loft([[0.48, 0.03], [0.52, 0.045], [0.64, 0.058], [0.645, 0.044], [0.55, 0.03]].map(([z, r]) => ring(0, 0, z, r, r, 2, 16)));
  rod(flame, [0.07, 0.19, -0.18], [0.075, 0.05, 0.02], 0.012);
  rod(flame, [0.075, 0.05, 0.02], [0.03, 0.02, 0.24], 0.012);
  rod(flame, [-0.03, -0.055, 0.3], [-0.01, -0.05, 0.62], 0.008, 6);
  flame.set('glow', [0.5, 0.9, 1.7]).box(-0.02, -0.055, 0.62, 0, -0.035, 0.65);
  const out = { legs, mg, flame };
  for (const [k, c] of Object.entries({ off: [0.05, 0.05, 0.05], on: [1.8, 1.3, 0.35], cool: [1.6, 0.25, 0.16], ok: [0.35, 1.4, 0.5] })) out[`lamp_${k}`] = new Geo(60).set(k === 'off' ? 'gunmetal' : 'glow', c).box(-0.035, -0.035, 0, 0.035, 0.035, 0.03, 0.006);
  for (const [k, q] of Object.entries(PERKS)) out[`sign_${k}`] = new Geo(60).set('glow', [1, 3, 5].map((i) => 0.15 + (parseInt(q.color.slice(i, i + 2), 16) / 255) ** 1.6 * 1.5)).box(-0.3, 1.695, 0.437, 0.3, 1.805, 0.441);
  out.sign_pap = new Geo(200).set('glow', [1.7, 1.45, 0.4]).box(0.02, 0.48, 0.45, 0.12, 0.66, 0.456).box(-0.1, 0.42, 0.45, 0.12, 0.49, 0.456).box(-0.1, 0.22, 0.45, 0, 0.43, 0.456);
  return { ...out, ...hookGeo() };
}
export function trapLamp(zm, i) {
  const t = zm.traps?.[i];
  const open = zm.doors[BUY_DOORS.findIndex((d) => d.id === TRAPS[i].door)];
  return !open || !zm.power || !t ? 'off' : t.left > 0 ? 'on' : t.coolLeft > 0 ? 'cool' : 'ok';
}
export function chainOf(w, e, hand, eye) {
  const { hook } = e;
  if (!hook || hook.phase === 'windup' || e.dead) return null;
  const a = hand ?? [e.x + Math.cos(e.angle) * 0.4, 1.15, e.y + Math.sin(e.angle) * 0.4];
  const t = hook.phase === 'pull' ? w.byId.get(hook.id) : null;
  if (hook.phase === 'pull' && !t) return null;
  if (!t) return { a, b: [hook.x, 1.05, hook.y] };
  const d = Math.hypot(t.x - e.x, t.y - e.y) || 1;
  const near = t === w.player ? Math.max(0.35, (eye?.[1] ?? 1.6) - 0.5) : t.prone ? 0.3 : t.crouching ? 0.75 : 1.05;
  return { a, b: [t.x - ((t.x - e.x) / d) * 0.24, near, t.y - ((t.y - e.y) / d) * 0.24] };
}
function aim(a, b) {
  const d = b.map((v, i) => v - a[i]);
  const l = Math.hypot(...d) || 1;
  const f = d.map((v) => v / l);
  const n = Math.hypot(f[0], f[2]) || 1;
  const r = [-f[2] / n, 0, f[0] / n];
  return { l, M: { o: a, r, u: [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], f } };
}
export function thingsOf(w, time, near, Parts, lightAt, men, eye) {
  const { zm, map } = w;
  const all = [];
  const add = (x, y, fn, sky) => {
    if (!near(x, y)) return;
    const out = new Parts();
    fn(out);
    all.push({ list: out.list, sky: sky ?? lightAt({ x, y }) });
  };
  TRAPS.forEach((t, i) => {
    const d = outward(map, t.x, t.y);
    add(t.x + 0.5 + d[0], t.y + 0.5 + d[1], (out) => out.add(`tower.lamp_${trapLamp(zm, i)}`, { o: [t.x + 0.5 + d[0] * 0.61 - d[1] * 0.11, 1.53, t.y + 0.5 + d[1] * 0.61 + d[0] * 0.11], r: [-d[1], 0, d[0]], u: [0, 1, 0], f: [d[0], 0, d[1]] }));
  });
  for (const q of [...PERK_SPOTS, { ...PAP_SPOT, perk: 'pap' }]) {
    if (!zm.power && q.perk !== 'revive') continue;
    const d = outward(map, q.x, q.y);
    add(q.x + 0.5, q.y + 0.5, (out) => out.add(`tower.sign_${q.perk}`, { o: [q.x + 0.5, 0, q.y + 0.5], r: [-d[1], 0, d[0]], u: [0, 1, 0], f: [d[0], 0, d[1]] }));
  }
  if (zm.power) add(GENERATOR.x + 0.5, GENERATOR.y + 0.5, (out) => out.add('tower.lamp_ok', facing(GENERATOR.x + 0.5, 1.14, GENERATOR.y + 0.5, 0)));
  for (const k of zm.turrets ?? []) add(k.x, k.y, (out) => {
    const B = facing(k.x, 0, k.y, 0);
    out.add('tower.legs', B);
    const H = joint(facing(k.x, k.kind === 'flame' ? TOWER.flame : TOWER.muzzle, k.y, k.angle), 0, 0, 0);
    const shake = k.firing ? Math.sin(time * 61) * 0.008 : 0;
    const M = k.broken ? joint(H, 0.04, -0.05, 0, TOWER.slump, 0.3, 0.35) : joint(H, 0, 0, shake);
    out.add(`tower.${k.kind === 'flame' ? 'flame' : 'mg'}`, M, k.broken ? 0.4 : 1);
  });
  officeThings(w, time, add);
  for (const e of w.enemies) {
    if (!e.hook) continue;
    const c = chainOf(w, e, men?.find((m) => m.e === e)?.bones.handR?.o, eye);
    if (!c) continue;
    const { l, M } = aim(c.a, c.b);
    add(e.x, e.y, (out) => {
      const n = Math.max(1, Math.ceil((l - 0.1) / 0.5));
      const sag = e.hook.phase === 'fly' ? Math.min(0.25, l * 0.04) : 0;
      const at = (u) => c.a.map((v, i) => v + (c.b[i] - v) * u - (i === 1 ? Math.sin(Math.PI * u) * sag : 0));
      for (let i = 0; i < n; i++) {
        const q = aim(at(i / n), at((i + 1) / n));
        const k = q.l / 0.5;
        out.add('tower.chain', { ...q.M, f: q.M.f.map((v) => v * k) });
      }
      out.add('tower.hook', { ...M, o: c.b.map((v, i) => v - M.f[i] * 0.12) });
    });
  }
  return all;
}
export const spitAt = (s) => {
  const u = Math.min(1, s.t / s.dur);
  return { x: s.sx + (s.tx - s.sx) * u, y: s.sy + (s.ty - s.sy) * u, z: 1.4 * (1 - u) + 0.05 * u + 2 * u * (1 - u), u };
};
function arc(view, a, c, eye, k = 1, w = 1) {
  const d = c.map((t, j) => t - a[j]);
  const m = c.map((t, j) => (t + a[j]) / 2);
  const E = m.map((t, j) => t - eye[j]);
  const s = [d[1] * E[2] - d[2] * E[1], d[2] * E[0] - d[0] * E[2], d[0] * E[1] - d[1] * E[0]];
  const l = Math.hypot(...s) || 1;
  const t = (0.012 + Math.hypot(...E) * 0.0009) * w;
  view.quad(m, mul(d, 0.52), mul(s, (t * 4) / l), 0, mul([0.1, 0.24, 0.5], k));
  view.quad(m, mul(d, 0.52), mul(s, t / l), 11, [1.5, 2.3, 3.2], k);
}
export function zapEvent(view, e) {
  const Z = (view.zaps ??= []);
  const bit = (x, y, z, v, col, s, t, more) => view.bits.push({ kind: 3, a: 1, x, y, z, vx: v[0], vy: v[1], vz: v[2], s, t, life: t, g: 2, col, ...more });
  const q = () => (Math.random() - 0.5) * 2;
  if (e.type === 'zap') {
    Z.push({ type: 'zap', t: 0, len: 0.28, x: e.x, y: e.y, z: 1.05, r: e.radius });
    for (let i = 0; i < 26; i++) bit(e.x, e.y, 1.05, [q() * 5, q() * 5, q() * 3.5], [0.7, 2.6, 0.5], 0.018, 0.25 + Math.random() * 0.3);
  } else if (e.type === 'zblast') {
    const at = view.who(e.id) ?? view.w.player;
    const h = (at.eye ?? 1.5) + (at.lift ?? 0) - 0.2;
    Z.push({ type: 'zblast', t: 0, len: 0.4, x: e.x, y: e.y, z: h, a: e.angle });
    for (let i = 0; i < 46; i++) {
      const a = e.angle + q() * 0.5;
      const s = 8 + Math.random() * 12;
      const t = 0.25 + Math.random() * 0.3;
      const c = [Math.cos(a), Math.sin(a)];
      view.bits.push({ kind: 2, a: 0.3, x: e.x + c[0] * 0.9, y: e.y + c[1] * 0.9, z: h, vx: c[0] * s, vy: c[1] * s, vz: q() * 2.2, s: 0.1 + Math.random() * 0.12, t, life: t, g: 0, grow: 3.5, col: [0.5, 0.54, 0.58] });
    }
    for (let i = 0; i < 12; i++) bit(e.x + Math.cos(e.angle) * (1 + Math.random() * 3), e.y + Math.sin(e.angle) * (1 + Math.random() * 3), 0.05, [Math.cos(e.angle) * 5 + q(), Math.sin(e.angle) * 5 + q(), 1 + Math.random() * 2], [0.25, 0.22, 0.18], 0.02, 0.6, { g: 8 });
  } else {
    const at = view.who(e.id) ?? view.w.player;
    const pts = e.pts.map(([x, y], i) => [x, y, i ? 1.15 : (at.eye ?? 1.5) + (at.lift ?? 0) - 0.16]);
    Z.push({ type: 'zchain', t: 0, len: 0.25, pts, me: e.me || at === view.w.player });
    for (const [x, y, z] of pts.slice(1)) for (let i = 0; i < 6; i++) bit(x, y, z, [q() * 3, q() * 3, q() * 3], [1.3, 1.9, 2.6], 0.012, 0.3, { g: 7 });
  }
}
function zapFx(view, v, eye, B) {
  const q = (...a) => view.quad(...a);
  for (const g of view.w.throwables) {
    if (!g.energy) continue;
    const x = (g.px ?? g.x) + (g.x - (g.px ?? g.x)) * v.alpha;
    const y = (g.py ?? g.y) + (g.y - (g.py ?? g.y)) * v.alpha;
    const z = rayHeight(g);
    if (Math.hypot(x - eye[0], y - eye[2]) < 0.5) continue;
    for (let i = 4; i >= 0; i--) {
      const s = 0.085 * (1 - i * 0.16);
      q([x - g.dx * i * 0.16, z, y - g.dy * i * 0.16], mul(B.r, s), mul(B.u, s), 10, [0.5, 2.4, 0.4], i ? 0.5 - i * 0.09 : 1);
    }
    q([x, z, y], mul(B.r, 0.42), mul(B.u, 0.42), 8, [0.12, 0.6, 0.1]);
    q([x, 0.03, y], [0.9, 0, 0], [0, 0, 0.9], 8, [0.05, 0.24, 0.04]);
  }
  for (const z of view.zaps ?? []) {
    z.t += v.dt;
    const u = Math.min(1, z.t / z.len);
    const k = (1 - u) ** 1.5;
    if (z.type === 'zap') {
      const r = z.r * (0.35 + 0.65 * Math.sqrt(u));
      const c = [z.x, z.z, z.y];
      q(c, mul(B.r, r * 0.8), mul(B.u, r * 0.8), 8, mul([0.5, 2.3, 0.4], k));
      q(c, mul(B.r, r * 0.3 * (1 - u)), mul(B.u, r * 0.3 * (1 - u)), 10, [1.2, 3, 1], k);
      q([z.x, 0.03, z.y], [r, 0, 0], [0, 0, r], 8, mul([0.2, 0.9, 0.15], k));
    } else if (z.type === 'zblast') {
      for (let i = 0; i < 3; i++) {
        const d = 0.8 + Math.max(0, u - i * 0.12) * 9;
        const r = 0.2 + d * 0.3;
        q([z.x + Math.cos(z.a) * d, z.z, z.y + Math.sin(z.a) * d], mul(B.r, r), mul(B.u, r * 0.8), 8, mul([0.3, 0.33, 0.36], k * (1 - i * 0.25)));
      }
    } else {
      z.pts.forEach((p, i) => {
        if (!i) return;
        let from = z.pts[i - 1];
        if (i === 1 && z.me && view.muzzle) from = [view.muzzle[0], view.muzzle[2], view.muzzle[1]];
        const n = Math.max(3, Math.min(14, Math.round(Math.hypot(p[0] - from[0], p[1] - from[1]) / 0.35)));
        for (let two = 0; two < 2; two++) {
          let a = null;
          for (let j = 0; j <= n; j++) {
            const e = j / n;
            const wild = j && j < n ? (0.22 - two * 0.08) * (i === 1 ? Math.min(1, 0.15 + e * 1.6) : 1) : 0;
            const c = [from[0] + (p[0] - from[0]) * e, from[2] + (p[2] - from[2]) * e, from[1] + (p[1] - from[1]) * e].map((t) => t + (Math.random() - 0.5) * wild * 2);
            if (a) arc(view, a, c, eye, k, two ? 0.5 : 1);
            a = c;
          }
        }
        q([p[0], p[2], p[1]], mul(B.r, 0.5), mul(B.u, 0.5), 8, mul([0.25, 0.5, 0.9], k));
      });
    }
  }
  if (view.zaps) view.zaps = view.zaps.filter((z) => z.t < z.len);
}
export const rayHeight = (g) => {
  const gone = Math.hypot(g.x - (g.ox ?? g.x), g.y - (g.oy ?? g.y));
  const u = Math.min(1, gone / Math.max(0.5, gone + (g.left ?? 0)));
  return 1.45 - 0.35 * u;
};
export const FLARE = { zw_raygun: [0.5, 3, 0.45], zw_tesla: [1, 2, 3.6], zw_thunder: [0.5, 0.54, 0.6], zw_nail: [0.3, 0.3, 0.3] };
export function hordeFx(view, v, eye, B) {
  zapFx(view, v, eye, B);
  const { w, time } = view;
  const { zm } = w;
  const far = (x, y) => Math.hypot(x - eye[0], y - eye[2]) > v.far;
  const q = (...a) => view.quad(...a);
  const spark = (x, y, z, col, n, speed, size, life, g = 9) => {
    for (let i = 0; i < n; i++) view.bits.push({ kind: 3, a: 1, x, y, z, vx: (Math.random() - 0.5) * speed, vy: (Math.random() - 0.5) * speed, vz: Math.random() * speed * 0.8, s: size, t: life * (0.5 + Math.random() * 0.5), life, g, col, grow: 0 });
  };
  const some = (rate) => v.dt > 0 && Math.random() < v.dt * rate;
  for (const a of zm.acids ?? []) {
    if (far(a.x, a.y)) continue;
    const fade = Math.max(0, Math.min(1, (a.dur - a.t) / 1.5, a.t / 0.18));
    if (a.gas) {
      const r = a.r * Math.min(1, 0.35 + a.t / 0.6);
      const list = [];
      for (let i = 0; i < 15; i++) {
        const u = hash(i, a.x) * 6.28 + time * 0.16 * (i % 2 ? 1 : -1);
        const d = Math.sqrt(hash(i, a.y)) * r * 0.75;
        const c = [a.x + Math.cos(u) * d, 0.25 + hash(i, 4) * 1.15 + Math.sin(time * 0.7 + i * 2) * 0.1, a.y + Math.sin(u) * d];
        list.push([Math.hypot(...c.map((z, k) => z - eye[k])), c, r * (0.36 + hash(i, 8) * 0.2)]);
      }
      for (const [d, c, z] of list.sort((x, y) => y[0] - x[0])) q(c, mul(B.r, z), mul(B.u, z), 2, [0.42, 0.6, 0.1], 0.5 * fade * Math.min(1, d / 0.9));
      continue;
    }
    const col = a.lcd ? lcdColor(time, a.x) : ACID;
    q([a.x, 0.022, a.y], [a.r * 1.22, 0, 0], [0, 0, a.r * 1.22], 9, col, fade);
    if (some(3)) view.bits.push({ kind: 2, a: 0.22 * fade, x: a.x + (Math.random() - 0.5) * a.r, y: a.y + (Math.random() - 0.5) * a.r, z: 0.12, vx: 0, vy: 0, vz: 0.5, s: 0.14, t: 1.2, life: 1.2, g: 0, grow: 2, col: [0.4, 0.55, 0.14] });
  }
  for (const s of zm.spits ?? []) {
    if (far(s.sx, s.sy) && far(s.tx, s.ty)) continue;
    const p = spitAt(s);
    const col = s.fire ? [2.2, 0.85, 0.2] : [0.72, 1.35, 0.18];
    const k = (ENEMIES[s.type]?.spit?.radius ?? 1.1) * (0.35 + p.u * 0.65);
    q([s.tx, 0.03, s.ty], [k, 0, 0], [0, 0, k], 8, mul(col, 0.16));
    for (let i = 3; i >= 0; i--) {
      const b = i ? spitAt({ ...s, t: Math.max(0, s.t - i * 0.03) }) : p;
      const z = 0.15 * (1 - i * 0.2);
      q([b.x, b.z, b.y], mul(B.r, z), mul(B.u, z), s.fire && i ? 5 : 10, col, i ? 0.55 : 1);
    }
    if (some(40)) spark(p.x, p.y, p.z, s.fire ? [1.4, 0.5, 0.1] : [0.25, 0.45, 0.06], 1, 1.2, 0.02, 0.5);
  }
  for (const e of w.enemies) {
    if (e.dead) continue;
    if (e.hook?.phase === 'windup' && !far(e.x, e.y)) {
      const L = ENEMIES[e.type]?.hook?.max ?? 10;
      const [dx, dy] = [Math.cos(e.angle), Math.sin(e.angle)];
      const k = 0.55 + 0.45 * Math.sin(time * 18);
      for (let i = 0; i < L / 0.5; i++) {
        const d = i * 0.5 + 0.6;
        q([e.x + dx * d, 0.035, e.y + dy * d], [dx * 0.17, 0, dy * 0.17], [-dy * 0.055, 0, dx * 0.055], 11, [1.5 * k, 0.16 * k, 0.1 * k], 0.8);
      }
    }
  }
  TRAPS.forEach((def, i) => {
    if (!(zm.traps?.[i]?.left > 0)) return;
    const z = trapZone(def);
    const [x0, y0, x1, y1] = [z.x0, z.y0, z.x1 + 1, z.y1 + 1];
    if (far((x0 + x1) / 2, (y0 + y1) / 2)) return;
    if (def.kind === 'fire') {
      for (let n = 0; n < 52; n++) {
        const u = (time * (1 + hash(n, 3) * 0.8) + hash(n, 5)) % 1;
        const s = (0.3 + hash(n, 8) * 0.22) * (1 - u * 0.6);
        const k = 1 - u;
        q([x0 + 0.15 + hash(n, i) * (x1 - x0 - 0.3), 0.1 + u * (1.1 + hash(n, 6) * 0.9), y0 + 0.15 + hash(n, i + 9) * (y1 - y0 - 0.3)], mul(B.r, s * 0.7), [0, s, 0], 5, [2.6 * k, 1.0 * k, 0.24 * k], hash(n, 2) + time * 0.3);
      }
      return;
    }
    q([(x0 + x1) / 2, 0.03, (y0 + y1) / 2], [(x1 - x0) * 0.62, 0, 0], [0, 0, (y1 - y0) * 0.62], 8, mul([0.1, 0.2, 0.34], 0.7 + 0.3 * Math.sin(time * 37)));
    const step = Math.floor(time * 22);
    for (let n = 0; n < 7; n++) {
      const h = (k) => hash(step * 0.37 + n * 13.1 + k, i);
      const along = x1 - x0 < y1 - y0;
      let a = null;
      for (let k = 0; k <= 7; k++) {
        const u = k / 7;
        const c = along ? [x0 + h(1) * (x1 - x0) + (h(k + 20) - 0.5) * 0.5, 0.15 + h(2) * 1.9 + (h(k + 40) - 0.5) * 0.45, y0 + u * (y1 - y0)] : [x0 + u * (x1 - x0), 0.15 + h(2) * 1.9 + (h(k + 40) - 0.5) * 0.45, y0 + h(1) * (y1 - y0) + (h(k + 20) - 0.5) * 0.5];
        if (a) arc(view, a, c, eye);
        a = c;
      }
    }
    if (some(30)) spark(x0 + Math.random() * (x1 - x0), y0 + Math.random() * (y1 - y0), 0.3 + Math.random() * 1.5, [1.2, 1.9, 2.6], 2, 3, 0.012, 0.35);
  });
  for (const k of zm.turrets ?? []) {
    if (far(k.x, k.y)) continue;
    const d = Math.hypot(k.x - eye[0], k.y - eye[2]);
    const [dx, dy] = [Math.cos(k.angle), Math.sin(k.angle)];
    if (k.broken) {
      q([k.x, 0.03, k.y], [0.6, 0, 0], [0, 0, 0.6], 8, mul([0.7, 0.1, 0.07], 0.5 + 0.5 * Math.sin(time * 9)));
      if (some(7)) view.bits.push({ kind: 2, a: 0.5, x: k.x, y: k.y, z: 0.95, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, vz: 1.1, s: 0.12, t: 1.6, life: 1.6, g: 0, grow: 2.5, col: [0.07, 0.07, 0.07] });
      if (some(4)) spark(k.x, k.y, 0.95, [2, 1.4, 0.5], 4, 2.4, 0.012, 0.4);
    } else if (k.firing) {
      for (let n = 0; n < 34; n++) {
        const u = (time * 2.6 + hash(n, 3)) % 1;
        const a = (hash(n, 7) - 0.5) * 2 * ((FLAME.cone * Math.PI) / 180) * 0.85;
        const l = 0.66 + u * (FLAME.range - 0.5);
        const s = 0.07 + u * 0.42;
        const c = (1 - u * 0.75) * 1;
        q([k.x + Math.cos(k.angle + a) * l, TOWER.flame + (hash(n, 5) - 0.45) * u * 0.9, k.y + Math.sin(k.angle + a) * l], mul(B.r, s * 0.8), mul(B.u, s), 5, [2.8 * c, 1.1 * c, 0.26 * c], hash(n, 2) + time * 0.4);
      }
    }
    if (d > 9 || (v.aim ?? 0) > 0.5) continue;
    const top = 1.38;
    const bar = (y, f, col, W = 0.24) => {
      q([k.x, y, k.y], mul(B.r, W + 0.01), mul(B.u, 0.026), 11, [0.01, 0.01, 0.012], 0.8);
      if (f > 0) q([k.x - B.r[0] * W * (1 - f) - B.f[0] * 0.01, y, k.y - B.r[2] * W * (1 - f) - B.f[2] * 0.01], mul(B.r, W * f), mul(B.u, 0.016), 11, col, 1);
    };
    const f = k.hp / (k.kind === 'flame' ? FLAME.hp : TURRET.hp);
    bar(top, k.broken ? 0 : f, f > 0.5 ? [0.25, 0.7, 0.3] : f > 0.25 ? [0.8, 0.6, 0.15] : [0.8, 0.15, 0.1]);
    if (k.kind === 'flame') bar(top - 0.07, Math.max(0, k.fuel ?? 0) / FLAME.fuel, [0.9, 0.42, 0.1]);
    const lv = turretLevel(k);
    for (let i = 0; i < lv; i++) q([k.x + B.r[0] * (i - (lv - 1) / 2) * 0.07, top + 0.07, k.y + B.r[2] * (i - (lv - 1) / 2) * 0.07], mul(B.r, 0.021), mul(B.u, 0.021), 11, [0.85, 0.62, 0.12], 1);
  }
}
export function weather(w, range) {
  const fog = w.horde && w.zm.state === 'active' && w.zm.sp === 'fog';
  const dark = w.horde && w.zm.dark > 0;
  return { mist: fog ? [...ZOMB.mistCol, Math.max(range, NIGHT.range * 0.5) * ZOMB.mist] : [0, 0, 0, 0], gloom: dark ? 1 - ZOMB.gloom : 0 };
}
export function ghostOfShade(e, d) {
  if (!e.cloaked || e.dead) return 1;
  const [[d1, a1], [d0, a0]] = ZOMB.ghost;
  return a0 + (a1 - a0) * Math.max(0, Math.min(1, (d - d0) / (d1 - d0)));
}
export function hordeLights(w, eye, time) {
  const { zm } = w;
  const out = [];
  TRAPS.forEach((def, i) => {
    if (!(zm.traps?.[i]?.left > 0)) return;
    const z = trapZone(def);
    out.push([(z.x0 + z.x1 + 1) / 2, 1, (z.y0 + z.y1 + 1) / 2, def.kind === 'fire' ? 1.3 + 0.2 * Math.sin(time * 13) : 0.5 + 0.35 * hash(Math.floor(time * 22), i)]);
  });
  for (const k of zm.turrets ?? []) if (k.firing) out.push([k.x + Math.cos(k.angle) * 2, 1, k.y + Math.sin(k.angle) * 2, 1.1 + 0.2 * Math.sin(time * 17)]);
  out.push(...bossLights(w, time), ...officeLights(w));
  return out.map((p) => [Math.hypot(p[0] - eye[0], p[2] - eye[2]), p]).filter(([d]) => d < 40).sort((a, b) => a[0] - b[0]).slice(0, 2).map(([, p]) => p);
}
