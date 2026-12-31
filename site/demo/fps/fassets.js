
import { MATS, LEAVES, GUNTEX, Geo, IDENT } from './fshape.js';
const DIR = '../../assets/fps/';
export const files = () => [...MATS, ...LEAVES, ...GUNTEX].map((n) => `${n}_c.webp`).concat('models.json');
export const uiFiles = ['items.webp', 'guns.webp', 'notosanstc500.woff2', 'notosanstc900.woff2', 'notosanstc-OFL.txt'];
export const unpack = (j) => Uint8Array.from(atob(j.data), (c) => c.charCodeAt(0)).buffer;
async function get(f, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(new URL(DIR + f, import.meta.url));
      if (!r.ok) throw new Error(`${f}：${r.status}`);
      return f.endsWith('.json') ? unpack(await r.json()) : await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    } catch (err) {
      if (i >= tries) throw err;
      await new Promise((ok) => setTimeout(ok, 400 * i));
    }
  }
}
export async function loadAll(on = () => {}) {
  const list = files();
  const out = {};
  let n = 0;
  await Promise.all(list.map(async (f) => {
    out[f] = await get(f);
    on(++n, list.length);
  }));
  return out;
}
export function readModels(buf) {
  const size = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size)));
  const at = 4 + size;
  const out = {};
  for (const [name, h] of Object.entries(head)) {
    const v = new DataView(buf, at + h.v, h.n * 14);
    const idx = new Uint16Array(buf, at + h.i, h.m);
    const g = new Geo(h.m);
    g.mat = GUNTEX.indexOf(h.tex);
    for (const i of idx) {
      const o = i * 14;
      const p = [0, 1, 2].map((a) => h.lo[a] + (v.getUint16(o + a * 2, true) / 65535) * (h.hi[a] - h.lo[a]));
      const n = [0, 1, 2].map((a) => v.getInt8(o + 6 + a) / 127);
      const u = [0, 1].map((a) => h.ul[a] + (v.getUint16(o + 10 + a * 2, true) / 65535) * (h.uh[a] - h.ul[a]));
      g.vert(p, n, u[0], u[1]);
    }
    out[name] = g;
  }
  return out;
}
export { IDENT };
