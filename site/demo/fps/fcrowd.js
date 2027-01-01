
import { STRIDE } from './fshape.js';
export const CROWD = {
  cell: 0.045,
  far: 13,
  full: 8, mid: 24,
  nearD: 9,
  bones: 24,
};
export const levelOf = (i, d, zoom = 1) => (i < CROWD.full && d < CROWD.nearD * zoom ? 0 : i < CROWD.mid && d < CROWD.far * zoom ? 1 : 2);
export function shrink(bytes, cell = CROWD.cell) {
  const n = bytes.byteLength / STRIDE;
  const W = STRIDE / 4;
  const src = new Uint8Array(bytes).buffer;
  const F = new Float32Array(src);
  const ids = new Map();
  const at = new Int32Array(n);
  const sum = [];
  for (let i = 0; i < n; i++) {
    const p = i * W;
    const key = `${Math.round(F[p] / cell)},${Math.round(F[p + 1] / cell)},${Math.round(F[p + 2] / cell)}`;
    let id = ids.get(key);
    if (id === undefined) ids.set(key, (id = sum.push([0, 0, 0, 0]) - 1));
    const s = sum[id];
    s[0] += F[p];
    s[1] += F[p + 1];
    s[2] += F[p + 2];
    s[3]++;
    at[i] = id;
  }
  const out = new Float32Array(n * W);
  const seen = new Set();
  let k = 0;
  for (let i = 0; i < n; i += 3) {
    const [a, b, c] = [at[i], at[i + 1], at[i + 2]];
    if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((x, y) => x - y).join();
    if (seen.has(key)) continue;
    seen.add(key);
    for (let j = 0; j < 3; j++) {
      const s = sum[at[i + j]];
      new Uint8Array(out.buffer, k * STRIDE, STRIDE).set(new Uint8Array(src, (i + j) * STRIDE, STRIDE));
      for (let q = 0; q < 3; q++) out[k * W + q] = s[q] / s[3];
      k++;
    }
  }
  return new Uint8Array(out.buffer, 0, k * STRIDE);
}
export function merge(list) {
  const total = list.reduce((t, b) => t + b.byteLength, 0);
  const data = new Uint8Array(total);
  const bone = new Float32Array(total / STRIDE);
  let o = 0;
  list.forEach((b, i) => {
    data.set(b, o);
    bone.fill(i, o / STRIDE, (o + b.byteLength) / STRIDE);
    o += b.byteLength;
  });
  return { data, bone, n: total / STRIDE };
}
export function packBones(list, off, out) {
  list.forEach(([, M, tint = 1], i) => out.set([M.r[0], M.r[1], M.r[2], 0, M.u[0], M.u[1], M.u[2], 0, M.f[0], M.f[1], M.f[2], 0, M.o[0] + off[0], M.o[1] + off[1], M.o[2] + off[2], tint], i * 16));
  return out;
}
