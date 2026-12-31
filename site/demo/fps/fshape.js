
export const STRIDE = 32;
export const MATS = ['grass', 'dirt', 'forest', 'gravel', 'wood', 'concrete', 'plank', 'asphalt', 'stone', 'plaster', 'inner', 'woodwall', 'roof', 'bark', 'bark2', 'rock', 'green', 'rust', 'sack', 'door', 'fence', 'cloth', 'camo', 'camo2', 'gunmetal', 'polymer', 'leather', 'skin'];
export const LEAVES = ['l_fir1', 'l_fir2', 'l_pine', 'l_firtree1', 'l_firtree2', 'l_leaf1', 'l_leaf2', 'l_oak', 'l_bush1', 'l_bush2', 'l_grass1', 'l_grass2', 'l_grass3', 'l_fern'];
export const GUNTEX = ['g_pistol', 'g_rifle', 'g_scope', 'g_crate'];
export const MAT = Object.fromEntries(MATS.map((n, i) => [n, i]));
export const GILT = 64;
export const GLOW = 128;
MAT.gilt = MAT.gunmetal + GILT;
MAT.glow = MAT.gunmetal + GLOW;
export const LEAF = Object.fromEntries(LEAVES.map((n, i) => [n.slice(2), i]));
const SIZE = { grass: 2.2, dirt: 2.4, forest: 2.2, gravel: 1.6, wood: 1.8, concrete: 2.5, plank: 1.7, asphalt: 3, stone: 2.2, plaster: 2.6, inner: 2.6, woodwall: 2, roof: 1.7, bark: 1.2, bark2: 1.6, rock: 1.5, green: 1.2, rust: 1.4, sack: 0.35, door: 1.1, fence: 1.3, cloth: 0.3, camo: 0.55, camo2: 0.55, gunmetal: 0.25, polymer: 0.2, leather: 0.3, skin: 0.4 };
export const SCALE = MATS.map((n) => 1 / SIZE[n]);
for (const k of ['gilt', 'glow']) SCALE[MAT[k]] = 1 / SIZE.gunmetal;
export const WHITE = [1, 1, 1];
export const IDENT = { o: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1] };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export function basis(yaw, pitch, roll = 0) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const r0 = [-s, 0, c];
  const u0 = [-c * sp, cp, -s * sp];
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  return { f: [c * cp, sp, s * cp], r: r0.map((v, i) => v * cr - u0[i] * sr), u: u0.map((v, i) => v * cr + r0[i] * sr) };
}
export class Geo {
  static lod = 1;
  constructor(max = 256) {
    this.grow(max);
    this.n = 0;
    this.M = null;
    this.mat = MAT.cloth;
    this.col = WHITE;
    this.sky = 1;
    this.wind = 0;
  }
  grow(max) {
    const buf = new ArrayBuffer(max * STRIDE);
    if (this.buf) new Uint8Array(buf).set(new Uint8Array(this.buf));
    this.buf = buf;
    this.f = new Float32Array(buf);
    this.i8 = new Int8Array(buf);
    this.u8 = new Uint8Array(buf);
    this.max = max;
  }
  set(mat, col = WHITE, sky = this.sky) {
    this.mat = typeof mat === 'string' ? MAT[mat] : mat;
    this.col = col;
    this.sky = sky;
    return this;
  }
  vert(p, n, u, v, k = 1) {
    if (this.n >= this.max) this.grow(this.max * 2);
    const i = this.n++;
    const F = i * 8;
    const B = i * STRIDE;
    const { M } = this;
    if (M) {
      const q = p;
      const w = n;
      p = [0, 1, 2].map((a) => M.o[a] + M.r[a] * q[0] + M.u[a] * q[1] + M.f[a] * q[2]);
      n = norm([0, 1, 2].map((a) => M.r[a] * w[0] + M.u[a] * w[1] + M.f[a] * w[2]));
    }
    this.f[F] = p[0];
    this.f[F + 1] = p[1];
    this.f[F + 2] = p[2];
    this.i8[B + 12] = Math.round(n[0] * 127);
    this.i8[B + 13] = Math.round(n[1] * 127);
    this.i8[B + 14] = Math.round(n[2] * 127);
    this.i8[B + 15] = Math.round(this.wind * 127);
    this.f[F + 4] = u;
    this.f[F + 5] = v;
    for (let c = 0; c < 3; c++) this.u8[B + 24 + c] = Math.max(0, Math.min(255, Math.round(this.col[c] * k * 128)));
    this.u8[B + 27] = Math.max(0, Math.min(255, Math.round(this.sky * 255)));
    this.u8[B + 28] = this.mat;
  }
  quad(a, b, c, d, uv, nn, k = [1, 1, 1, 1]) {
    const n = nn ?? Array(4).fill(norm(cross(sub(b, a), sub(d, a))));
    const P = [a, b, c, d];
    let U = uv;
    if (!U) {
      const s = SCALE[this.mat];
      const w = Math.hypot(...sub(b, a)) * s;
      const h = Math.hypot(...sub(d, a)) * s;
      U = [[0, 0], [w, 0], [w, -h], [0, -h]];
    }
    for (const i of [0, 1, 2, 0, 2, 3]) this.vert(P[i], n[i], U[i][0], U[i][1], k[i]);
  }
  tri(a, b, c, uv, n = norm(cross(sub(b, a), sub(c, a)))) {
    this.vert(a, n, uv[0][0], uv[0][1]);
    this.vert(b, n, uv[1][0], uv[1][1]);
    this.vert(c, n, uv[2][0], uv[2][1]);
  }
  box(x0, y0, z0, x1, y1, z1, e = 0, skip = '') {
    const lo = [x0, y0, z0];
    const hi = [x1, y1, z1];
    const s = SCALE[this.mat];
    e = Geo.lod > 1 ? 0 : Math.min(e, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01);
    const uvOf = (ax, p) => (ax === 0 ? [p[2] * s, -p[1] * s] : ax === 1 ? [p[0] * s, p[2] * s] : [p[0] * s, -p[1] * s]);
    for (let ax = 0; ax < 3; ax++) {
      const [i, j] = [(ax + 1) % 3, (ax + 2) % 3];
      for (const side of [0, 1]) {
        if (skip.includes('xyz'[ax] + '-+'[side])) continue;
        const P = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => {
          const p = [0, 0, 0];
          p[ax] = side ? hi[ax] : lo[ax];
          p[i] = a ? hi[i] - e : lo[i] + e;
          p[j] = b ? hi[j] - e : lo[j] + e;
          return p;
        });
        const n = [0, 0, 0];
        n[ax] = side ? 1 : -1;
        this.quad(...P, P.map((p) => uvOf(ax, p)), [n, n, n, n]);
      }
    }
    if (!e) return this;
    for (let ax = 0; ax < 3; ax++) {
      const [i, j] = [(ax + 1) % 3, (ax + 2) % 3];
      for (const a of [0, 1]) for (const b of [0, 1]) {
        const mk = (t, inset) => {
          const p = [0, 0, 0];
          p[ax] = t ? hi[ax] - e : lo[ax] + e;
          p[i] = a ? hi[i] - (inset ? e : 0) : lo[i] + (inset ? e : 0);
          p[j] = b ? hi[j] - (inset ? 0 : e) : lo[j] + (inset ? 0 : e);
          return p;
        };
        const ni = [0, 0, 0];
        const nj = [0, 0, 0];
        ni[i] = a ? 1 : -1;
        nj[j] = b ? 1 : -1;
        const P = [mk(0, false), mk(1, false), mk(1, true), mk(0, true)];
        this.quad(...P, P.map((p) => uvOf(i, p)), [ni, ni, nj, nj]);
      }
    }
    return this;
  }
  loft(rings, { cap = true, u = 0, closed = true, flip = false } = {}) {
    if (Geo.lod > 1) {
      const half = (a, min) => (a.length < min ? a : a.filter((_, i) => i % 2 === 0));
      const last = rings.at(-1);
      rings = half(rings, 4);
      if (rings.at(-1) !== last) rings.push(last);
      if (closed) rings = rings.map((r) => half(r, 8));
    }
    const s = SCALE[this.mat];
    const R = rings.length;
    const N = rings[0].length;
    const at = (i, j) => rings[Math.max(0, Math.min(R - 1, i))][closed ? (j + N) % N : Math.max(0, Math.min(N - 1, j))];
    const face = (i, j) => norm(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j))));
    let out = 0;
    if (closed) for (let i = 0; i < R; i++) {
      const c = [0, 1, 2].map((a) => rings[i].reduce((t, p) => t + p[a], 0) / N);
      for (let j = 0; j < N; j++) {
        const [n, d] = [face(i, j), sub(at(i, j), c)];
        out += n[0] * d[0] + n[1] * d[1] + n[2] * d[2] || 0;
      }
    }
    const nn = (i, j) => (flip !== out < 0 ? face(i, j).map((v) => -v) : face(i, j));
    const V = [0];
    for (let i = 1; i < R; i++) V.push(V[i - 1] + Math.hypot(...sub(at(i, 0), at(i - 1, 0))) * s);
    const last = closed ? N : N - 1;
    let per = 0;
    for (let j = 0; j < last; j++) per += Math.hypot(...sub(at(R >> 1, j + 1), at(R >> 1, j)));
    per = closed ? Math.max(1, Math.round(per * s)) : per * s;
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < last; j++) {
      const U = [u + (j / last) * per, u + ((j + 1) / last) * per];
      this.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), [[U[0], -V[i]], [U[1], -V[i]], [U[1], -V[i + 1]], [U[0], -V[i + 1]]], [nn(i, j), nn(i, j + 1), nn(i + 1, j + 1), nn(i + 1, j)]);
    }
    if (!cap) return;
    for (const [r, q] of [[rings[0], rings[1]], [rings[R - 1], rings[R - 2]]]) {
      const c = [0, 1, 2].map((a) => r.reduce((t, p) => t + p[a], 0) / N);
      const c2 = [0, 1, 2].map((a) => q.reduce((t, p) => t + p[a], 0) / N);
      const n = norm(sub(c, c2));
      for (let j = 0; j < N; j++) {
        const a = r[j];
        const b = r[(j + 1) % N];
        this.tri(c, a, b, [c, a, b].map((p) => [(p[0] + p[1] * 0.3) * s, (p[2] - p[1]) * s]), n);
      }
    }
  }
  tube(list, n = 12, x = 0, y = 0, cap = true) {
    this.loft(list.map(([z, r]) => ring(x, y, z, r, r, 2, n)), { cap });
  }
  extrude(poly, x0, x1, e = 0.002) {
    if (Geo.lod > 1) e = 0;
    const s = SCALE[this.mat];
    const area = poly.reduce((t, p, i) => t + p[0] * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * p[1], 0);
    const P = area < 0 ? poly.slice().reverse() : poly;
    const N = P.length;
    const nrm = P.map((p, i) => {
      const q = P[(i + 1) % N];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    });
    const inner = P.map((p, i) => {
      const a = nrm[(i + N - 1) % N];
      const b = nrm[i];
      const k = e / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
      return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k];
    });
    let d = 0;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const l = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]);
      const smooth = (a, b) => (nrm[a][0] * nrm[b][0] + nrm[a][1] * nrm[b][1] > 0.8 ? norm([0, nrm[a][1] + nrm[b][1], nrm[a][0] + nrm[b][0]]) : [0, nrm[i][1], nrm[i][0]]);
      const na = smooth(i, (i + N - 1) % N);
      const nb = smooth(i, j);
      this.quad([x0 + e, P[i][1], P[i][0]], [x1 - e, P[i][1], P[i][0]], [x1 - e, P[j][1], P[j][0]], [x0 + e, P[j][1], P[j][0]], [[x0 * s, d], [x1 * s, d], [x1 * s, d + l * s], [x0 * s, d + l * s]], [na, na, nb, nb]);
      if (e) for (const [x, X, sx] of [[x0, x0 + e, -1], [x1, x1 - e, 1]]) {
        const side = [sx, 0, 0];
        this.quad([X, P[i][1], P[i][0]], [X, P[j][1], P[j][0]], [x, inner[j][1], inner[j][0]], [x, inner[i][1], inner[i][0]], [[d, 0], [d + l * s, 0], [d + l * s, 0.01], [d, 0.01]], [na, nb, side, side]);
      }
      d += l * s;
    }
    for (const t of ears(inner)) for (const [x, sx] of [[x0, -1], [x1, 1]]) {
      const v = t.map((i) => [x, inner[i][1], inner[i][0]]);
      this.tri(...v, v.map((p) => [p[2] * s, -p[1] * s]), [sx, 0, 0]);
    }
  }
  data() {
    return new Uint8Array(this.buf, 0, this.n * STRIDE);
  }
}
function ears(P) {
  const out = [];
  const I = P.map((_, i) => i);
  const c = (a, b, q) => (P[b][0] - P[a][0]) * (P[q][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[q][0] - P[a][0]);
  let guard = 0;
  while (I.length > 3 && guard++ < 500) {
    let cut = -1;
    for (let k = 0; k < I.length && cut < 0; k++) {
      const [a, b, d] = [I[(k + I.length - 1) % I.length], I[k], I[(k + 1) % I.length]];
      if (c(a, b, d) <= 0) continue;
      if (I.some((q) => q !== a && q !== b && q !== d && c(a, b, q) >= 0 && c(b, d, q) >= 0 && c(d, a, q) >= 0)) continue;
      cut = k;
      out.push([a, b, d]);
    }
    if (cut < 0) cut = 0;
    I.splice(cut, 1);
  }
  out.push(I.slice(0, 3));
  return out;
}
export function ring(x, y, z, a, b, p = 2, n = 12, turn = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = turn + (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const k = (Math.abs(c) ** p + Math.abs(s) ** p) ** (-1 / p);
    out.push([x + c * k * a, y + s * k * b, z]);
  }
  return out;
}
export const flatRing = (x, y, z, a, b, p = 2, n = 12) => ring(x, z, 0, a, b, p, n).map(([X, Z]) => [X, y, Z]);
