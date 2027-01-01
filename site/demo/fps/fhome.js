
import { B } from '../../src/sim/tiles.js';
import { hash2 } from '../../src/sim/rng.js';
import { TEMPLATES } from '../../src/sim/templates.js';
import { DOOR_H, HOME, RANGE, WALL_H } from './fdata.js';
import { flatRing, ring } from './fshape.js';
const WOOD = [1, 0.86, 0.7];
const PAPER = [1.35, 1.28, 1.08];
const RED = [1.2, 0.24, 0.16];
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc' };
function digit(at, n, x, y, h) {
  const w = h * 0.52;
  const t = h * 0.14;
  const m = y + h / 2;
  const S = { a: [x, y + h - t, x + w, y + h], g: [x, m - t / 2, x + w, m + t / 2], d: [x, y, x + w, y + t], f: [x, m, x + t, y + h], b: [x + w - t, m, x + w, y + h], e: [x, y, x + t, m], c: [x + w - t, y, x + w, m] };
  for (const k of SEG[n]) at(...S[k]);
}
export function homeBlock(g, id, x, y, lit, box, wall) {
  if (id === B.STASHBOX) {
    g.set('plank', [0.95, 0.8, 0.62], lit);
    box(0.03, 0.05, 0.1, 0.97, 0.5, 0.9, 0.012);
    g.set('plank', [1.12, 0.95, 0.74], lit);
    box(0.01, 0.51, 0.08, 0.99, 0.68, 0.92, 0.02);
    g.set('gunmetal', [0.62, 0.6, 0.56], lit);
    for (const a of [0.0, 0.93]) box(a, 0.0, 0.07, a + 0.07, 0.7, 0.93, 0.006);
    for (const a of [0.27, 0.65]) {
      box(a, 0.42, 0.92, a + 0.08, 0.6, 0.95, 0.006);
      box(a, 0.42, 0.05, a + 0.08, 0.6, 0.08, 0.006);
    }
    return true;
  }
  if (id === B.COUNTER) {
    g.set('plank', [0.86, 0.7, 0.54], lit);
    box(0, 0, 0.16, 1, 0.98, 0.84, 0);
    g.set('plank', [1.06, 0.88, 0.68], lit);
    for (let i = 0; i < 4; i++) box(i * 0.25 + 0.02, 0.08, 0.84, i * 0.25 + 0.23, 0.92, 0.87, 0.006);
    g.set('plank', [1.24, 1.02, 0.78], lit);
    box(-0.02, 0.98, 0.06, 1.02, 1.05, 0.96, 0.01);
    const k = x % 4;
    if (k === 0) {
      g.set('green', [0.95, 1, 0.8], lit);
      box(0.16, 1.05, 0.24, 0.52, 1.24, 0.5, 0.012);
      box(0.56, 1.05, 0.3, 0.86, 1.2, 0.54, 0.012);
      g.set('gunmetal', [1.2, 0.95, 0.4], lit);
      for (let i = 0; i < 5; i++) box(0.24 + i * 0.07, 1.05, 0.66, 0.265 + i * 0.07, 1.12, 0.685, 0.004);
    } else if (k === 1) {
      g.set('gunmetal', [0.55, 0.56, 0.52], lit);
      box(0.24, 1.05, 0.22, 0.78, 1.17, 0.66, 0.012);
      box(0.28, 1.17, 0.24, 0.74, 1.36, 0.46, 0.02);
      g.set('plaster', PAPER, lit);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) box(0.31 + i * 0.105, 1.17, 0.5 + j * 0.07, 0.38 + i * 0.105, 1.185, 0.545 + j * 0.07, 0.003);
    } else if (k === 2) {
      g.set('plaster', PAPER, lit);
      box(0.2, 1.05, 0.3, 0.56, 1.056, 0.76, 0);
      box(0.4, 1.056, 0.36, 0.74, 1.062, 0.7, 0);
      g.set('cloth', RED, lit);
      box(0.62, 1.062, 0.4, 0.64, 1.075, 0.6, 0.002);
    } else {
      g.set('sack', [1, 0.9, 0.7], lit);
      g.loft([[1.05, 0.15], [1.1, 0.19], [1.22, 0.17], [1.3, 0.08], [1.33, 0.1]].map(([h, r]) => flatRing(x + 0.4, h, y + 0.44, r, r, 2.3, 14)));
      g.set('cloth', RED, lit);
      box(0.68, 1.05, 0.3, 0.88, 1.17, 0.5, 0.01);
    }
    return true;
  }
  if (id === B.BENCH || id === B.RELOADER) {
    g.set('plank', WOOD, lit);
    for (const [a, b] of [[0.0, 0.08], [0.88, 0.08], [0.0, 0.8], [0.88, 0.8]]) box(a, 0, b, a + 0.12, 0.84, b + 0.12, 0.008);
    box(0.04, 0.2, 0.1, 0.96, 0.25, 0.9, 0.006);
    box(0.12, 0.6, 0.06, 0.88, 0.82, 0.94, 0.01);
    g.set('plank', [1.2, 1, 0.78], lit);
    box(-0.12, 0.84, 0.02, 1.12, 0.92, 0.98, 0.012);
    g.set('gunmetal', [0.5, 0.55, 0.6], lit);
    box(0.72, 0.92, 0.6, 0.94, 0.98, 0.84, 0.01);
    box(0.76, 0.98, 0.62, 0.9, 1.1, 0.7, 0.01);
    box(0.76, 0.98, 0.74, 0.9, 1.1, 0.82, 0.01);
    box(0.82, 1.02, 0.82, 0.84, 1.04, 1.02, 0.004);
    g.set('gunmetal', [0.95, 0.92, 0.86], lit);
    box(0.1, 0.92, 0.3, 0.38, 0.94, 0.34, 0.004);
    box(0.06, 0.92, 0.26, 0.12, 0.955, 0.38, 0.008);
    g.set('cloth', RED, lit);
    box(0.2, 0.92, 0.62, 0.56, 1.1, 0.84, 0.014);
    g.set('gunmetal', [0.4, 0.4, 0.4], lit);
    box(0.32, 1.1, 0.71, 0.44, 1.14, 0.75, 0.006);
    return true;
  }
  if (id === B.MAPTABLE) {
    g.set('plank', WOOD, lit);
    for (const [a, b] of [[0.06, 0.08], [0.84, 0.08], [0.06, 0.82], [0.84, 0.82]]) box(a, 0, b, a + 0.1, 0.8, b + 0.1, 0.008);
    g.set('plank', [1.15, 0.96, 0.74], lit);
    box(-0.06, 0.8, -0.02, 1.06, 0.855, 1.02, 0.01);
    g.set('plaster', PAPER, lit);
    box(0.02, 0.855, 0.06, 0.98, 0.861, 0.94, 0);
    g.set('cloth', [0.42, 0.62, 0.3], lit);
    for (const [a, b, c, d] of [[0.08, 0.12, 0.4, 0.34], [0.12, 0.6, 0.34, 0.88], [0.66, 0.56, 0.92, 0.84]]) box(a, 0.861, b, c, 0.8635, d, 0);
    g.set('cloth', [0.3, 0.55, 0.78], lit);
    box(0.46, 0.861, 0.06, 0.53, 0.8635, 0.94, 0);
    g.set('cloth', [0.3, 0.24, 0.18], lit);
    for (const [a, b] of [[0.62, 0.2], [0.76, 0.32], [0.24, 0.45]]) box(a, 0.861, b, a + 0.07, 0.865, b + 0.06, 0);
    g.set('cloth', RED, lit);
    for (const [a, b] of [[0.86, 0.14], [0.4, 0.8], [0.6, 0.68]]) box(a, 0.861, b, a + 0.025, 0.9, b + 0.025, 0.004);
    return true;
  }
  if (id === B.BOARD) {
    wall(0, WALL_H);
    for (const s of [0, 1]) {
      const z = (a, b) => (s ? [1 + a, 1 + b] : [-b, -a]);
      const put = (x0, y0, x1, y1, a, b, e = 0) => {
        const [p, q] = z(a, b);
        box(x0, y0, p, x1, y1, q, e);
      };
      g.set('plank', [0.8, 0.62, 0.45], lit);
      put(-0.1, 1.05, 1.1, 1.95, 0, 0.03, 0.006);
      g.set('sack', [1.2, 0.95, 0.62], lit);
      put(-0.05, 1.1, 1.05, 1.9, 0.03, 0.036);
      g.set('plaster', PAPER, lit);
      const notes = [[0.0, 1.5, 0.3, 1.85], [0.36, 1.42, 0.62, 1.8], [0.68, 1.52, 1.0, 1.84], [0.05, 1.15, 0.42, 1.42], [0.5, 1.14, 0.96, 1.36]];
      for (const n of notes) put(...n, 0.036, 0.042);
      g.set('cloth', [0.25, 0.23, 0.2], lit);
      for (const [a, , c, d] of notes) for (let i = 1; i < 4; i++) put(a + 0.03, d - i * 0.06, c - 0.03 - (i % 2) * 0.05, d - i * 0.06 + 0.014, 0.042, 0.044);
      g.set('cloth', RED, lit);
      for (const [a, , c, d] of notes) put((a + c) / 2 - 0.012, d - 0.03, (a + c) / 2 + 0.012, d - 0.006, 0.042, 0.055, 0.004);
    }
    return true;
  }
  if (id === B.BED) return true;
  if (id === B.EXIT) {
    wall(0, WALL_H);
    const put = (x0, h0, y0, x1, h1, y1, e) => box(x0, h0, y0 + HOME.exitAt, x1, h1, y1 + HOME.exitAt, e);
    g.set('gunmetal', [0.4, 0.42, 0.4], lit);
    for (const b of [-0.14, 1.04]) put(-0.07, 0, b, 0, DOOR_H + 0.1, b + 0.1, 0.01);
    put(-0.07, DOOR_H, -0.14, 0, DOOR_H + 0.1, 1.14, 0.01);
    g.set('green', [1.1, 1.15, 0.9], lit);
    for (const b of [-0.04, 0.51]) put(-0.04, 0.02, b, 0, DOOR_H, b + 0.53, 0.006);
    g.set('gunmetal', [0.7, 0.68, 0.62], lit);
    for (const h of [0.35, 1.75]) put(-0.055, h, -0.04, -0.035, h + 0.06, 1.04, 0.003);
    for (const b of [0.03, 0.57]) {
      put(-0.12, 1.0, b, -0.095, 1.05, b + 0.4, 0.008);
      for (const s of [b + 0.02, b + 0.34]) put(-0.1, 0.99, s, -0.04, 1.06, s + 0.04, 0.004);
    }
    for (const b of [-0.045, 1.02]) for (const h of [0.2, 1.1, 1.95]) put(-0.075, h, b, -0.035, h + 0.14, b + 0.025, 0.005);
    for (const b of [0.12, 0.66]) {
      g.set('gunmetal', [0.5, 0.5, 0.46], lit);
      put(-0.052, 1.36, b, -0.04, 1.66, b + 0.22, 0.004);
      g.set('polymer', [0.3, 0.38, 0.36], lit);
      put(-0.055, 1.385, b + 0.025, -0.05, 1.635, b + 0.195);
      g.set('gunmetal', [0.5, 0.5, 0.46], lit);
      for (const s of [0.075, 0.13]) put(-0.06, 1.385, b + s, -0.054, 1.635, b + s + 0.012);
    }
    g.set('gunmetal', [0.62, 0.6, 0.54], lit);
    for (const b of [-0.015, 0.465, 0.52, 1.0]) for (let h = 0.12; h < DOOR_H - 0.05; h += 0.22) put(-0.047, h, b, -0.039, h + 0.018, b + 0.018, 0.003);
    g.set('cloth', [0.2, 1.1, 0.45], 1);
    put(-0.06, DOOR_H + 0.18, 0.1, 0, DOOR_H + 0.42, 0.9, 0.006);
    g.set('plaster', [1.9, 1.9, 1.8], 1);
    put(-0.068, DOOR_H + 0.27, 0.36, -0.058, DOOR_H + 0.33, 0.74, 0);
    for (let i = 0; i < 4; i++) put(-0.068, DOOR_H + 0.3 - 0.018 - i * 0.019, 0.24 + i * 0.03, -0.058, DOOR_H + 0.3 + 0.018 + i * 0.019, 0.27 + i * 0.03, 0);
    return true;
  }
  return false;
}
export function furnish(g, w, own) {
  const { x: X, y: Y } = w.home;
  const put = (x0, h0, y0, x1, h1, y1, e = 0.006) => g.box(X + x0, h0, Y + y0, X + x1, h1, Y + y1, e);
  const mine = (x, y) => own(X + x, Y + y);
  const lit = (x, y) => w.light[Math.floor(Y + y) * w.map.w + Math.floor(X + x)];
  for (const [a, b] of HOME.lamps) {
    if (!mine(a, b)) continue;
    const h = HOME.lampH;
    g.set('polymer', [0.2, 0.2, 0.2], 1);
    put(a - 0.008, h + 0.1, b - 0.008, a + 0.008, WALL_H, b + 0.008, 0);
    g.set('green', [0.8, 0.95, 0.7], 1);
    g.loft([[h, 0.25], [h + 0.02, 0.25], [h + 0.13, 0.08], [h + 0.17, 0.04]].map(([y, r]) => flatRing(X + a, y, Y + b, r, r, 2, 20)), { cap: false });
    g.loft([[h + 0.16, 0.04], [h + 0.12, 0.08], [h + 0.015, 0.24]].map(([y, r]) => flatRing(X + a, y, Y + b, r, r, 2, 20)), { cap: false, flip: true });
    g.set('plaster', [1.99, 1.9, 1.5], 1.6);
    g.loft([[h - 0.02, 0.02], [h, 0.05], [h + 0.05, 0.06], [h + 0.1, 0.03]].map(([y, r]) => flatRing(X + a, y, Y + b, r, r, 2, 12)));
  }
  if (mine(12, 1)) {
    const L = lit(12, 1.5);
    const [a0, a1] = [8.6, 15.4];
    g.set('plank', [0.95, 0.78, 0.6], L);
    for (let a = a0; a <= a1 + 0.01; a += (a1 - a0) / 4) put(a - 0.03, 0, 1.0, a + 0.03, 2.2, 1.26);
    for (const h of [0.35, 0.95, 1.5, 2.1]) put(a0, h, 1.0, a1, h + 0.04, 1.27);
    const goods = [['green', [0.95, 1, 0.8]], ['cloth', [0.7, 0.62, 0.45]], ['plaster', [1.25, 1.2, 1.1]], ['sack', [1, 0.9, 0.7]], ['cloth', [1, 0.28, 0.2]], ['gunmetal', [0.6, 0.62, 0.64]]];
    for (const [r, h] of [0.39, 0.99, 1.54].entries()) {
      for (let a = a0 + 0.12, i = 0; a < a1 - 0.4; i++) {
        const k = (n) => hash2(i, r, n);
        const wide = 0.16 + k(7) * 0.24;
        if (k(8) < 0.82 && !hitsPost(a, wide, a0, a1)) {
          g.set(...goods[Math.floor(k(9) * goods.length)], L);
          put(a, h, 1.03, a + wide, h + 0.14 + k(10) * 0.24, 1.2 + k(11) * 0.04, 0.01);
        }
        a += wide + 0.05 + k(12) * 0.1;
      }
    }
  }
  if (mine(3.5, 3)) {
    const L = lit(3.5, 3);
    g.set('cloth', [0.62, 0.2, 0.15], L);
    put(1.7, 0, 3.2, 5.3, 0.012, 5.4, 0);
    g.set('cloth', [1, 0.82, 0.52], L);
    for (const [a, b, c, d] of [[1.85, 3.35, 5.15, 3.41], [1.85, 5.19, 5.15, 5.25], [1.85, 3.35, 1.91, 5.25], [5.09, 3.35, 5.15, 5.25]]) put(a, 0.012, b, c, 0.015, d, 0);
  }
  const [bx, by] = HOME.bed;
  if (mine(bx, by)) {
    const L = lit(bx, by);
    const at = (x0, h0, y0, x1, h1, y1, e) => put(bx + x0, h0, by + y0, bx + x1, h1, by + y1, e);
    g.set('plank', [0.82, 0.66, 0.5], L);
    at(0.04, 0, 0.02, 0.96, 0.98, 0.09, 0.012);
    at(0.04, 0, 1.9, 0.96, 0.62, 1.97, 0.012);
    for (const a of [0.05, 0.89]) at(a, 0.2, 0.09, a + 0.06, 0.36, 1.9, 0.006);
    g.set('plank', [1.05, 0.86, 0.66], L);
    at(0.02, 0.96, 0, 0.98, 1.01, 0.11, 0.01);
    at(0.02, 0.6, 1.88, 0.98, 0.64, 1.99, 0.01);
    g.set('plaster', [1.3, 1.24, 1.05], L);
    at(0.1, 0.28, 0.1, 0.9, 0.48, 1.89, 0.03);
    g.set('cloth', [0.46, 0.56, 0.34], L);
    at(0.07, 0.34, 0.72, 0.93, 0.525, 1.895, 0.035);
    g.set('cloth', [0.78, 0.84, 0.58], L);
    at(0.065, 0.36, 0.62, 0.935, 0.545, 0.8, 0.03);
    g.set('cloth', [1.6, 1.52, 1.3], L);
    at(0.2, 0.47, 0.15, 0.8, 0.6, 0.5, 0.05);
  }
  for (const a of [8.5, 11.5, 14.5]) if (mine(a, 5)) {
    g.set('plank', [0.8, 0.66, 0.5], 0.7);
    put(a - 0.09, WALL_H - 0.18, 1, a + 0.09, WALL_H, 9);
  }
  const { range } = TEMPLATES.safehouse;
  const [tx, ty] = RANGE.at;
  const back = range.x + range.w;
  if (mine(tx, ty)) {
    const L = lit(tx, ty);
    g.set('plank', [0.6, 0.5, 0.4], L);
    put(back - 0.1, 0.1, ty - 1.5, back - 0.02, 2.5, ty + 1.5, 0.01);
    g.set('plank', [0.8, 0.66, 0.52], L);
    for (const b of [-1.56, 1.46]) put(back - 0.16, 0, ty + b, back, 2.6, ty + b + 0.1);
  }
  for (const m of RANGE.marks) {
    const a = tx - m;
    if (!mine(a, ty)) continue;
    const L = lit(a, ty);
    g.set('cloth', [1.5, 1.1, 0.2], L);
    put(a - 0.05, 0, range.y, a + 0.05, 0.013, range.y + range.h, 0);
    g.set('plaster', [1.5, 1.45, 1.2], L);
    const n = [...String(m)].map(Number);
    n.forEach((d, k) => digit((x0, y0, x1, y1) => put(a - 0.75 + y0, 0, ty + x0, a - 0.75 + y1, 0.013, ty + x1, 0), d, -n.length * 0.2 + k * 0.4, 0, 0.6));
  }
}
const hitsPost = (a, wide, a0, a1) => [0, 1, 2, 3, 4].some((i) => Math.abs(a0 + ((a1 - a0) / 4) * i - a - wide / 2) < wide / 2 + 0.05);
export function dummyGeo(g, cls) {
  g.set('plank', [0.9, 0.74, 0.56]);
  g.box(-0.3, 0, -0.06, 0.3, 0.06, 0.06, 0.008);
  g.box(-0.06, 0, -0.28, 0.06, 0.06, 0.28, 0.008);
  g.box(-0.035, 0.06, -0.035, 0.035, 0.85, 0.035, 0.006);
  g.set('sack', [1.15, 1, 0.78]);
  g.loft([[0.8, 0.12, 0.09], [0.86, 0.17, 0.12], [1.05, 0.165, 0.115], [1.3, 0.21, 0.125], [1.4, 0.2, 0.11], [1.45, 0.08, 0.07], [1.5, 0.05, 0.05]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2.5, 20)));
  g.loft([[1.48, 0.05, 0.05], [1.53, 0.085, 0.09], [1.62, 0.1, 0.11], [1.72, 0.085, 0.09], [1.77, 0.03, 0.03]].map(([y, a, b]) => flatRing(0, y, 0, a, b, 2, 16)));
  let z = 0.128;
  if (cls) {
    const c = cls >= 5 ? [0.5, 0.52, 0.56] : cls === 1 ? [0.62, 0.52, 0.36] : [0.4, 0.48, 0.28];
    const t = 0.012 + cls * 0.007;
    g.set('cloth', c);
    g.loft([[0.88, 0.94], [0.9, 1], [1.36, 1], [1.39, 0.92]].map(([y, k]) => flatRing(0, y, 0, (0.215 + t) * k, (0.13 + t) * k, 3.4, 22)));
    for (const s of [-1, 1]) g.box(s * 0.13 - 0.035, 1.34, -0.12, s * 0.13 + 0.035, 1.46, 0.12, 0.012);
    g.set('leather', [0.2, 0.19, 0.17]);
    g.loft([[0.98, 0.002], [1.02, 0.002]].map(([y, k]) => flatRing(0, y, 0, 0.217 + t + k, 0.132 + t + k, 3.4, 22)));
    z = 0.134 + t;
  }
  for (const [r, c] of [[0.1, [1.5, 1.45, 1.3]], [0.068, RED], [0.034, [1.5, 1.45, 1.3]]]) {
    g.set('plaster', c);
    g.loft([z - 0.02, (z += 0.004)].map((d) => ring(0, 1.2, d, r, r, 2, 22)));
  }
  g.set('plank', [0.55, 0.45, 0.35]);
  g.box(-0.14, 1.92, -0.012, 0.14, 2.24, 0.012, 0.006);
  g.box(-0.012, 1.76, -0.012, 0.012, 1.94, 0.012, 0);
  g.set('plaster', cls >= 5 ? [1.7, 0.75, 0.4] : [1.7, 1.55, 1.1]);
  digit((x0, y0, x1, y1) => g.box(-x1, y0, 0.012, -x0, y1, 0.02, 0), cls, -0.057, 1.97, 0.22);
}
