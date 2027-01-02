
import { BOX_SPOTS } from '../../src/data/asylum.js';
import { buildWell } from './fwell.js';
import { floorOf, hop, liftAt, nearWell } from './fstack.js';
import { BORDER, CHUNK, PROP_SIZE, STYLE, buildChunk, groundMap, lightField } from './fgeo.js';
import { CROWD, levelOf, merge, packBones, shrink } from './fcrowd.js';
import { basis, Geo, GUNTEX, LEAVES, MATS, STRIDE } from './fshape.js';
import { LOOK, SHADERS } from './fshader.js';
import { PROP, PROPS, buildProps } from './fplants.js';
import { Swings, doorPlan, doorPose } from './fdoor.js';
import { attGeo, buildGun, fist, loadGeo, sleeve, throwGeo } from './fguns.js';
import { bladeBits, meleeGeo } from './fblades.js';
import { caseBits, caseGeo } from './fknives.js';
import { drawDown, pairUp } from './fdown.js';
import { drawMed, medGeo } from './fmed.js';
import { drawHurl } from './fhurl.js';
import { BEASTS } from './fbeast.js';
import { buildHand } from './fhand.js';
import { buildGore, buildOutfit, outfitOf } from './fsoldier.js';
import { readModels } from './fassets.js';
import { Parts, CAMERA, drawViewGun, drawViewMelee, sightOf, tipOf, facing, joint, at } from './fmodel.js';
import { SHINE } from './fshow.js';
import { animate, drawScav, newAnim } from './fbody.js';
import { shapeOf } from './fspec.js';
import { flashSeen, flashSize, floorAt, groundStain, inside, muzzleSmoke, relative, severed, splash, stepGib, tracerOf } from './fgore.js';
import { headOf, rayWorld } from './fray.js';
import { dirOf, lampOf } from './fsim.js';
import { extractDefs, extractStatus } from '../../src/sim/raid.js';
import { B } from '../../src/sim/tiles.js';
import { BALL } from './fdata.js';
import { smokeRadius } from '../../src/sim/throwables.js';
import { WEAPONS } from '../../src/data/items.js';
import { CLIMB, DRAW, FLASH, GORE, GUNPLAY, HOME, HURL, MOVES, NIGHT, QUALITY, SCHOOL, SHELL, TEST, TOWER } from './fdata.js';
import { dummyGeo } from './fhome.js';
import { isBoards, zombGeo, zombThings } from './fasylum.js';
import { isOffice, officeEvent, officeFx, officeGeo } from './fotfx.js';
import { bossEvent, bossFx, bossLights, flameOf, ghostOfBoss } from './fbossfx.js';
import { FLARE, ghostOfShade, hordeFx, hordeLights, thingsOf, towerGeo, weather, zapEvent } from './fhordefx.js';
import { MAIN_W, ROOMS, boatGeo, heliGeo, rotorGeo, ropeGeo, towerTop, visitors } from './fcity.js';
import { zoneOf } from '../../src/sim/zones.js';
const NEAR = 0.05;
const STAY = [0, 0, 0];
const shifted = (off) => (off === STAY ? null : (M) => ({ ...M, o: M.o.map((v, i) => v + off[i]) }));
const NOCLIP = new Float32Array([-1e5, -1e5, 1e5, 1e5]);
const GUN_DEPTH = 0.02;
const FXN = 10;
const CUT_AT = { upper: [0, 0, -0.04], lower: [0, 0, -0.02], thigh: [0, 0.04, 0], shin: [0, 0.02, 0] };
function program(gl, [vs, fs]) {
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(t);
    gl.shaderSource(sh, s);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    gl.attachShader(pr, sh);
  }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  const u = {};
  const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const a = gl.getActiveUniform(pr, i);
    u[a.name.replace('[0]', '')] = [gl.getUniformLocation(pr, a.name), a.type];
  }
  return { pr, u };
}
export function viewProj(eye, yaw, pitch, fovY, aspect, near, far, roll = 0) {
  const { r, u, f } = basis(yaw, pitch, roll);
  const dot = (a) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
  const g = 1 / Math.tan(fovY / 2);
  const a = (far + near) / (near - far);
  const b = (2 * far * near) / (near - far);
  const X = g / aspect;
  return new Float32Array([
    r[0] * X, u[0] * g, -f[0] * a, f[0], r[1] * X, u[1] * g, -f[1] * a, f[1], r[2] * X, u[2] * g, -f[2] * a, f[2],
    -dot(r) * X, -dot(u) * g, dot(f) * a + b, -dot(f),
  ]);
}
export const fovYOf = (fovX, aspect) => 2 * Math.atan(Math.tan((fovX * Math.PI) / 360) / aspect);
const EYE4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const mat4 = (M) => new Float32Array([M.r[0], M.r[1], M.r[2], 0, M.u[0], M.u[1], M.u[2], 0, M.f[0], M.f[1], M.f[2], 0, M.o[0], M.o[1], M.o[2], 1]);
export function noiseImage(n = 256) {
  let s = 12345;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const out = new Uint8Array(n * n * 4);
  for (let c = 0; c < 3; c++) {
    const v = new Float32Array(n * n);
    let amp = 1;
    for (let k = 4; k <= 128; k *= 2) {
      const g = Float32Array.from({ length: k * k }, rnd);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const X = (x * k) / n;
        const Y = (y * k) / n;
        const i = X | 0;
        const j = Y | 0;
        const a = X - i;
        const b = Y - j;
        const p = a * a * (3 - 2 * a);
        const q = b * b * (3 - 2 * b);
        const i1 = (i + 1) % k;
        const j1 = ((j + 1) % k) * k;
        const j0 = j * k;
        v[y * n + x] += amp * ((g[j0 + i] * (1 - p) + g[j0 + i1] * p) * (1 - q) + (g[j1 + i] * (1 - p) + g[j1 + i1] * p) * q);
      }
      amp *= 0.52;
    }
    let m = 0;
    let d = 0;
    for (const q of v) m += q / v.length;
    for (const q of v) d += (q - m) ** 2 / v.length;
    d = Math.sqrt(d);
    for (let i = 0; i < v.length; i++) out[i * 4 + c] = Math.max(0, Math.min(255, 127.5 + ((v[i] - m) / d) * 46));
  }
  for (let i = 0; i < n * n; i++) out[i * 4 + 3] = rnd() * 255;
  return out;
}
export class View {
  constructor(canvas, assets, quality = 'high') {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('這個瀏覽器不能用 WebGL2');
    this.gl = gl;
    this.hdr = Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.p = Object.fromEntries(Object.entries(SHADERS).map(([k, v]) => [k, program(gl, v)]));
    this.tex = { mats: this.pack(MATS, assets, 512), leaf: this.pack(LEAVES, assets, 512, true), guns: this.pack(GUNTEX, assets, 1024) };
    this.noise = this.flatTex(noiseImage(), 256, 256, true);
    this.empty = gl.createVertexArray();
    const models = assets['models.json'] ? readModels(assets['models.json']) : null;
    this.models = models;
    Object.assign(this, { rough: {}, small: {}, herd: new Map(), boneBuf: new Float32Array(CROWD.bones * 16) });
    this.parts = {};
    const one = (fn, n = 4000) => {
      const g = new Geo(n);
      fn(g);
      return [this.mesh(g, 'mats')];
    };
    this.parts['hand.trigger~'] = this.parts['hand.grip~'] = one((g) => g.set('leather', [0.3, 0.28, 0.25]).box(-0.03, -0.04, -0.04, 0.03, 0.04, 0.03), 64);
    this.parts['hand.trigger'] = one((g) => fist(g, 0.02, true));
    this.parts['hand.grip'] = one((g) => fist(g, 0.02));
    for (const [k, g] of Object.entries(buildHand())) this.parts[`hand.${k}`] = [this.mesh(g, 'mats')];
    this.parts.sleeve = one((g) => sleeve(g, 'camo', [1, 1, 0.95]));
    this.parts['thing.bag'] = one(bag);
    this.parts['city.boat'] = one(boatGeo);
    this.parts['city.heli'] = one(heliGeo);
    this.parts['city.rotor'] = one(rotorGeo, 200);
    this.parts['city.rope'] = one(ropeGeo, 600);
    for (const [k, g] of Object.entries(buildGore())) this.parts[`gore.${k}`] = [this.mesh(g, 'mats')];
    this.boxes = {};
    const props = buildProps(models);
    this.props = PROPS.map((name) => {
      const q = props[name];
      const near = [];
      const far = [];
      if (q.solid?.n) near.push(this.mesh(q.solid, 'mats', true));
      if (q.leaf?.n) near.push(this.mesh(q.leaf, 'leaf', true));
      if (q.crate) near.push(this.mesh(q.crate, 'guns', true));
      if (q.farSolid?.n) far.push(this.mesh(q.farSolid, 'mats', true));
      if (q.farLeaf?.n) far.push(this.mesh(q.farLeaf, 'leaf', true));
      const pool = () => ({ a: new Float32Array(PROP_SIZE * 64), n: 0, buf: gl.createBuffer() });
      return { name, near, far: far.length ? far : near, fade: q.fade, nearD: q.nearD, pools: { near: pool(), far: pool() } };
    });
    this.fx = { a: new Float32Array(FXN * 6 * 2600), n: 0, buf: gl.createBuffer(), vao: gl.createVertexArray() };
    gl.bindVertexArray(this.fx.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fx.buf);
    for (const [i, n, o] of [[0, 3, 0], [1, 2, 3], [2, 4, 5], [3, 1, 9]]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, FXN * 4, o * 4);
    }
    gl.bindVertexArray(null);
    this.out = new Parts();
    this.bits = [];
    this.stains = [];
    this.gibs = [];
    this.body = new Map();
    this.fired = false;
    this.flash = 0;
    this.time = 0;
    this.expo = 1;
    this.frame = 0;
    this.drawn = 0;
    this.gpu = '';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    if (info) this.gpu = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)).replace(/^ANGLE \([^,]*, |(,| Direct3D| \(0x).*$/g, '');
    this.setQuality(quality);
  }
  flatTex(data, w, h, mip) {
    const { gl } = this;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mip ? gl.LINEAR : gl.NEAREST);
    return t;
  }
  pack(names, assets, size, clamp = false) {
    const { gl } = this;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(size) + 1, gl.SRGB8_ALPHA8, size, size, names.length);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    names.forEach((n, i) => assets[`${n}_c.webp`] && gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, assets[`${n}_c.webp`]));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (clamp) for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.CLAMP_TO_EDGE);
    return t;
  }
  mesh(geo, tex, inst = false) {
    const { gl } = this;
    const vao = gl.createVertexArray();
    const buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, geo.data(), gl.STATIC_DRAW);
    for (const [i, n, t, nm, o] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 2, gl.FLOAT, false, 16], [3, 4, gl.UNSIGNED_BYTE, true, 24], [4, 1, gl.UNSIGNED_BYTE, false, 28]]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, t, nm, STRIDE, o);
    }
    if (inst) for (const i of [5, 6]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    return { vao, buf, n: geo.n, tex };
  }
  drop(c) {
    this.gl.deleteBuffer(c.buf);
    this.gl.deleteVertexArray(c.vao);
  }
  setQuality(name) {
    this.quality = QUALITY[name] ? name : 'high';
    this.q = QUALITY[this.quality];
    this.size = '';
  }
  targets() {
    const { gl, canvas, q } = this;
    const W = canvas.width;
    const H = canvas.height;
    const id = `${W}x${H}`;
    if (this.size === id) return;
    this.size = id;
    for (const t of this.rt ?? []) {
      if (t.tex) gl.deleteTexture(t.tex);
      if (t.rb) gl.deleteRenderbuffer(t.rb);
      if (t.fb) gl.deleteFramebuffer(t.fb);
    }
    this.rt = [];
    const fmt = this.hdr ? gl.RGBA16F : gl.RGBA8;
    const texture = (f) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, f, W, H);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      this.rt.push({ tex });
      return tex;
    };
    const color = texture(fmt);
    const depth = texture(gl.DEPTH_COMPONENT24);
    const one = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, one);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    this.rt.push({ fb: one });
    this.scene = { W, H, color, depth, fb: one, ms: null };
    if (q.msaa) {
      const n = Math.min(q.msaa, gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES)?.[0] ?? 0);
      if (n > 1) {
        const fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        for (const [f, a] of [[fmt, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
          const rb = gl.createRenderbuffer();
          gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, W, H);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, rb);
          this.rt.push({ rb });
        }
        this.rt.push({ fb });
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) this.scene.ms = fb;
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  setWorld(w) {
    for (const c of this.chunks?.values() ?? []) this.dropChunk(c);
    if (this.floor) this.gl.deleteTexture(this.floor);
    this.chunks = new Map();
    this.swings = new Swings();
    for (const m of this.wells?.values() ?? []) this.drop(m);
    this.wells = new Map();
    this.links = [];
    this.soon = [];
    this.w = w;
    w.light = lightField(w);
    this.floor = this.flatTex(groundMap(w.map), w.map.w, w.map.h, false);
    for (const k of [this.gl.TEXTURE_WRAP_S, this.gl.TEXTURE_WRAP_T]) this.gl.texParameteri(this.gl.TEXTURE_2D, k, this.gl.CLAMP_TO_EDGE);
    this.bits.length = this.stains.length = this.gibs.length = 0;
    this.body.clear();
    this.booms = [];
    for (const id of new Set(w.enemies.map((e) => e.gun?.id).filter(Boolean))) this.gunParts(id);
    for (const i of new Set(w.enemies.filter((e) => !BEASTS[e.type]).map(outfitOf))) if (!this.parts[`man.${i}.torso`]) this.wear(`man.${i}.torso`, false);
    for (const k of new Set(w.enemies.map((e) => e.type))) if (BEASTS[k] && !this.parts[`${k}.body`]) this.wear(`${k}.body`, false);
    for (const it of w.player.weapons) if (it) this.gunParts(it.id);
  }
  gunParts(id) {
    const k = shapeOf(id);
    if (!this.parts[`gun.${k}.body`]) this.wear(`gun.${k}.body`, false);
  }
  dropChunk(c) {
    this.drop(c.solid);
    this.drop(c.ground);
    for (const m of [c.inner, c.panes]) if (m) this.drop(m);
  }
  wellOf(s) {
    let m = this.wells.get(s);
    if (!m) this.wells.set(s, (m = this.mesh(buildWell(s, STYLE[ROOMS[s.name]], s.at.at(-1).label.endsWith('屋頂') ? 'R' : null), 'mats')));
    return m;
  }
  linksOf(x, y, far) {
    const W = this.w.wells ? nearWell(this.w, x, y, far) : null;
    if (!W) return [];
    return [1, -1].filter((k) => W.stack.at[W.f + k]).map((k) => {
      const T = W.stack.wells[W.f + k];
      const h = hop(W, T);
      const q = W.stack.at[W.f + k];
      return { zone: q.zone, layer: q.zone ? 1 : 0, rect: { x: q.x, y: q.y, w: W.stack.w, h: W.stack.h }, off: [-h.x, h.z, -h.y] };
    });
  }
  prepare(x, y, far, ms) {
    const { w } = this;
    const dirty = w.dirty.splice(0).filter(([, , was, b]) => !(isBoards(was) && isBoards(b)));
    if (dirty.length) {
      for (const [tx, ty, was, b] of dirty) this.swings.change(tx, ty, was, b);
      w.light = lightField(w);
      const redo = new Set();
      for (const [tx, ty] of dirty) for (let dy = -8; dy <= 8; dy += 8) for (let dx = -8; dx <= 8; dx += 8) for (const l of w.zoneGrid ? [0, 1] : [0]) redo.add(key(Math.floor((tx + dx) / CHUNK), Math.floor((ty + dy) / CHUNK), l));
      for (const k of redo) {
        const c = this.chunks.get(k);
        if (!c) continue;
        this.dropChunk(c);
        this.make(k, c.cx, c.cy, c.layer);
      }
    }
    const t0 = performance.now();
    const todo = [];
    const nx = Math.ceil(w.map.w / CHUNK) + BORDER;
    const ny = Math.ceil(w.map.h / CHUNK) + BORDER;
    const zone = zoneOf(w, x, y);
    if (zone !== this.zone && !this.soon.some((l) => l.zone === zone)) ms = Math.max(ms, 300);
    this.zone = zone;
    this.links = this.linksOf(x, y, CLIMB.near);
    this.soon = this.linksOf(x, y, CLIMB.soon);
    const z = zone ? w.zones[zone - 1] : null;
    const add = (px, py, layer, near) => {
      for (let cy = -BORDER; cy < ny; cy++) for (let cx = -BORDER; cx < nx; cx++) {
        const d = chunkDist(cx, cy, px, py);
        if (d < far && !this.chunks.has(key(cx, cy, layer)) && near(cx * CHUNK, cy * CHUNK)) todo.push([d, cx, cy, layer]);
      }
    };
    if (!z) add(x, y, 0, () => true);
    else {
      add(x, y, 1, (a, b) => a < z.x + z.w && a + CHUNK > z.x && b < z.y + z.h && b + CHUNK > z.y);
      const below = this.below(z);
      if (below) add(x - below[0], y - below[2], 0, () => true);
    }
    todo.sort((a, b) => b[3] - a[3] || a[0] - b[0]);
    if (!todo.length) for (const { rect: r, off, layer } of this.soon) add(x - off[0], y - off[2], layer, (a, b) => a < r.x + r.w && a + CHUNK > r.x && b < r.y + r.h && b + CHUNK > r.y);
    for (const [, cx, cy, layer] of todo) {
      this.make(key(cx, cy, layer), cx, cy, layer);
      if (performance.now() - t0 > ms) break;
    }
  }
  below(z) {
    const { map } = this.w;
    if (!z || map.sites?.city?.roof?.zone !== z) return null;
    const s = map.sites.city.shells.find((b) => b.name === z.building);
    return [z.x - s.x, -towerTop(s.name), z.y - s.y];
  }
  place(x, y) {
    if (!this.w.zoneGrid) return STAY;
    const z = zoneOf(this.w, x, y);
    if (z === this.zone) return STAY;
    return this.links.find((l) => l.zone === z && x >= l.rect.x && y >= l.rect.y && x < l.rect.x + l.rect.w && y < l.rect.y + l.rect.h)?.off ?? null;
  }
  floorPlace(x, y) {
    const off = this.place(x, y);
    return off && [x + off[0], off[1] + (this.w.wells ? liftAt(this.w, x, y) : 0), y + off[2]];
  }
  make(k, cx, cy, layer = 0) {
    const c = buildChunk(this.w, cx, cy, layer);
    const groups = [];
    for (const p of c.props) (groups[p[0]] ??= []).push(...p.slice(1));
    this.chunks.set(k, { cx, cy, layer, solid: this.mesh(c.solid, 'mats'), ground: this.mesh(c.ground, 'mats'), inner: c.inner?.n ? this.mesh(c.inner, 'mats') : null, panes: c.inner?.n ? this.mesh(c.panes, 'mats') : null, props: groups.map((g) => g && new Float32Array(g)), doors: c.doors.map(([x, y]) => this.doorOf(x, y)) });
  }
  doorOf(x, y) {
    const { w } = this;
    const plan = doorPlan(w, x, y);
    return { ...doorPose(w, x, y, plan), cx: x, cy: y, open: w.map.getBlock(x, y) === B.DOOR_OPEN, tint: 0.9 + ((x * 7 + y * 13) % 5) * 0.05, sky: plan.street ? 0.85 : Math.max(0.4, w.light[y * w.map.w + x]) };
  }
  onEvent(e) {
    if (e.type === 'ease') this.swings.ease(Math.floor(e.x), Math.floor(e.y), e.on, this.w.map.getBlock(Math.floor(e.x), Math.floor(e.y)) === B.DOOR_OPEN);
    const d = e.d ?? { x: 0, y: 0, z: 0 };
    const q = () => (Math.random() - 0.5) * 2;
    const add = (n, col, speed, size, life, up = 1) => {
      for (let i = 0; i < n; i++) this.bits.push({ kind: 3, a: 1, x: e.x, y: e.y, z: e.z, vx: (q() * 0.7 - d.x * 0.5) * speed, vy: (q() * 0.7 - d.y * 0.5) * speed, vz: (q() * 0.6 + up * 0.5) * speed, s: size * (0.4 + Math.random()), t: life * (0.6 + Math.random() * 0.6), life, col, g: 9.8 });
    };
    const puff = (...a) => this.dust(e, ...a);
    if (e.type === 'impact') {
      const wood = e.b === 5 || e.b === 3 || e.b === 9;
      const col = wood ? [0.2, 0.13, 0.07] : e.b === -1 ? [0.12, 0.085, 0.05] : [0.3, 0.28, 0.25];
      add(10, col, 2.6, 0.018, 0.6);
      puff(e.b === -1 ? 4 : 3, e.b === -1 ? [0.3, 0.23, 0.16] : [0.42, 0.39, 0.35], 0.08, 0.5, 0.4, 0.9);
    } else if (e.type === 'hit' && e.dummy) {
      add(8, [0.3, 0.22, 0.1], 2.2, 0.016, 0.6);
      puff(2, [0.4, 0.33, 0.22], 0.07, 0.4, 0.4, 0.8);
    } else if (e.type === 'hit' && !e.me) {
      this.bleed(e);
    } else if (e.type === 'kill') this.fall(e);
    else if (e.type === 'shot') {
      if (e.bow) return;
      if (e.me) {
        this.flash = e.sup ? 0.02 : 0.05;
        this.sup = e.sup;
        this.fired = true;
      }
      else (this.flashes ??= []).push({ id: e.id, sup: e.sup, t: NIGHT.flash, at: Number.isFinite(e.x) && this.place(e.x, e.y) === STAY ? [e.x, 1.4, e.y] : null });
    }
    if (e.type === 'stun') puff(9, [0.42, 0.38, 0.32], 0.2, 0.8, 0.5, 0.9);
    if (e.type === 'barrierBreak') {
      e = { ...e, z: 0.55 };
      add(34, [0.34, 0.28, 0.17], 3, 0.03, 0.8, 1.2);
      puff(5, [0.36, 0.31, 0.22], 0.15, 0.6, 0.4, 0.6);
    }
    if (e.type === 'explode') {
      e = { ...e, z: 0.3 };
      this.booms.push({ t: 0, x: e.x, y: e.y, r: e.radius });
      add(46, [0.12, 0.085, 0.05], 7, 0.035, 1.1, 2.2);
      for (let i = 0; i < 26; i++) this.bits.push({ kind: 2, a: 0.75, x: e.x + q() * 0.6, y: e.y + q() * 0.6, z: 0.3 + Math.random() * 0.8, vx: q() * 3, vy: q() * 3, vz: 0.8 + Math.random() * 2.4, s: 0.35 + Math.random() * 0.4, t: 1.4 + Math.random() * 1.4, life: 2.4, col: [0.1, 0.092, 0.085], g: 0, grow: 2.6 });
      
      if (this.w.horde && this.w.enemies.some((z) => z.exploded && z.type === 'bloater' && Math.hypot(z.x - e.x, z.y - e.y) < 0.3)) {
        e = { ...e, z: 0.9 };
        add(50, [0.16, 0.19, 0.03], 7, 0.035, 1.2, 1.8);
        if (this.gore) add(34, [0.13, 0.012, 0.01], 6, 0.045, 1.2, 1.8);
        puff(12, [0.34, 0.42, 0.1], 0.4, 1.2, 0.6, 2.4);
      }
    } else if (e.type === 'zvest') {
      e = { ...e, z: 1.25 };
      add(20, [0.09, 0.1, 0.13], 4, 0.032, 0.9, 1);
      add(8, [0.6, 0.55, 0.4], 5, 0.012, 0.4, 1);
    } else if (e.type === 'zap' || e.type === 'zblast' || e.type === 'zchain') {
      zapEvent(this, e);
    } else if (this.w.horde && (bossEvent(this, e) || officeEvent(this, e))) {
    } else if (e.type === 'zacid') {
      e = { ...e, z: 0.1 };
      add(22, [0.2, 0.36, 0.04], 3.4, 0.024, 0.7, 2);
      puff(4, [0.4, 0.55, 0.14], 0.16, 0.7, 0.35, 0.8);
    } else if (e.type === 'zturretHit') {
      e = { ...e, z: TOWER.muzzle };
      add(7, [2, 1.4, 0.5], 3.4, 0.011, 0.35, 1);
    } else if (e.type === 'zturretBreak') {
      e = { ...e, z: TOWER.muzzle };
      add(22, [2, 1.3, 0.4], 4.6, 0.013, 0.5, 1.4);
      puff(9, [0.07, 0.07, 0.07], 0.2, 1.1, 0.6, 1);
    } else if (e.type === 'tshot') {
      (this.flashes ??= []).push({ id: -1, t: NIGHT.flash, at: [e.x + Math.cos(e.yaw), 1, e.y + Math.sin(e.yaw)], tower: [e.x + Math.cos(e.yaw) * 0.86, e.z, e.y + Math.sin(e.yaw) * 0.86] });
    } else if (e.type === 'zjump' || e.type === 'zretreat') {
      e = { ...e, z: e.type === 'zjump' ? 1.6 : 0.9 };
      puff(10, e.type === 'zjump' ? [0.36, 0.34, 0.3] : [0.3, 0.32, 0.34], 0.3, 1, 0.6, 1.2);
    } else if (e.type === 'flash') this.booms.push({ t: 0, x: e.x, y: e.y, r: e.radius, white: true });
    if (this.bits.length > 400) this.bits.splice(0, this.bits.length - 400);
  }
  dust(e, n, col, size, life, a, sp = 0.5) {
    const d = e.d ?? { x: 0, y: 0, z: 0 };
    const q = () => (Math.random() - 0.5) * 2;
    for (let i = 0; i < n; i++) this.bits.push({ kind: 2, a, x: e.x - d.x * 0.08, y: e.y - d.y * 0.08, z: e.z - d.z * 0.08, vx: (q() * 0.5 - d.x) * sp, vy: (q() * 0.5 - d.y) * sp, vz: (0.35 + Math.random() * 0.5) * sp, s: size * (0.7 + Math.random() * 0.6), t: life * (0.7 + Math.random() * 0.5), life, col, g: 0, grow: 2.4 });
  }
  who(id) {
    const { w } = this;
    return w.enemies.find((e) => e.id === id) ?? w.pals?.find((e) => e.id === id);
  }
  muzzleOf(e) {
    const m = this.men.find((q) => q.e === e);
    const G = m?.bones.gun;
    if (G && e.gun) return at(G, ...tipOf(e.gun.id, e.gun.att)).map((q, i) => q + m.off[i]);
    const off = m?.off ?? this.place(e.x, e.y);
    if (!off) return null;
    const h = headOf(e);
    return at(facing(h.x, h.z - (e.prone ? 0.08 : 0.2), h.y, e.yaw), 0.1, 0, 0.85).map((q, i) => q + off[i]);
  }
  stateOf(e) {
    let S = this.body.get(e.id);
    if (!S) this.body.set(e.id, (S = { anim: newAnim(e), wounds: {} }));
    return S;
  }
  get gore() {
    return this.w.tune.gore !== 0;
  }
  stain(s) {
    if (!s || !this.gore) return;
    this.stains.push({ t: 0, a0: 0.96, ...s });
    if (this.stains.length > GORE.stains) this.stains.shift();
  }
  fling(o, v, size, life = 1.2) {
    if (this.bits.length < 420) this.bits.push({ kind: 3, blood: true, a: 1, x: o[0], y: o[2], z: o[1], vx: v[0], vy: v[2], vz: v[1], s: size * (0.5 + Math.random() * 0.8), t: life, life, col: [0.055, 0.003, 0.0025], g: 9.8 });
  }
  bleed(e) {
    const { w } = this;
    const { d } = e;
    if (!this.gore || isOffice(this.who(e.id))) return void (!e.fire && this.dust(e, 3, [0.4, 0.37, 0.33], 0.06, 0.35, 0.4));
    const foe = this.who(e.id);
    const gun = WEAPONS[e.gun];
    if (e.fire) return;
    const big = e.head || gun?.type === 'sniper' || e.melee;
    const q = () => (Math.random() - 0.5) * 2;
    const one = gun?.pellets > 1 ? 0.35 : 1;
    const far = [e.x + d.x * 0.4, e.z + d.z * 0.4, e.y + d.y * 0.4];
    for (let i = 0; i < (big ? 22 : 12) * one; i++) {
      const k = 1.2 + Math.random() * (big ? 5 : 3.2);
      this.fling(far, [d.x * k + q() * 1.1, d.z * k + 0.7 + q() * 1.1, d.y * k + q() * 1.1], 0.011);
    }
    for (let i = 0; i < 5 * one; i++) this.fling([e.x, e.z, e.y], [-d.x * 1.2 + q() * 0.8, 0.5 + q() * 0.7, -d.y * 1.2 + q() * 0.8], 0.009);
    for (let i = 0; i < (big ? 3 : 1) * one; i++) this.bits.push({ kind: 2, a: 0.4, x: far[0], y: far[2], z: far[1], vx: d.x * 1.6 + q() * 0.5, vy: d.y * 1.6 + q() * 0.5, vz: 0.2 + q() * 0.4, s: big ? 0.07 : 0.045, t: 0.26, life: 0.26, col: [0.085, 0.006, 0.005], g: 0, grow: 2.2 });
    if (Math.random() < one) {
      for (let i = 0; i < (big ? 5 : 2); i++) {
        const a = { x: d.x + q() * 0.22, y: d.y + q() * 0.22, z: d.z + q() * 0.18 - 0.08 };
        const l = Math.hypot(a.x, a.y, a.z);
        this.stain(splash(w, { x: far[0], y: far[2], z: far[1] }, { x: a.x / l, y: a.y / l, z: a.z / l }, 3.2, (big ? 0.13 : 0.08) * (0.5 + Math.random())));
      }
    }
    if (foe) this.mark(foe, [e.x, e.z, e.y], big ? 0.13 : 0.085);
  }
  mark(e, p, size) {
    const S = this.stateOf(e);
    const out = new Parts();
    drawScav(out, { ...e, dead: false }, 1, { ...S.anim });
    let best = null;
    for (const [name, M, , tag] of out.list) {
      if (!tag || tag === 'hat') continue;
      if (!this.boxes[name]) this.wear(name, false);
      const l = relative(M, { o: p, r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, 1] }).o;
      const [lo, hi] = this.boxes[name];
      const c = l.map((v, i) => Math.max(lo[i], Math.min(hi[i], v)));
      const d = Math.hypot(...l.map((v, i) => v - c[i])) + (/lower|upper/.test(tag) ? 0.03 : 0);
      if (!best || d < best.d) best = { d, tag, c, mid: lo.map((v, i) => (v + hi[i]) / 2) };
    }
    if (!best) return;
    this.wound(S, best.tag, best.c, size);
  }
  wound(S, tag, c, size) {
    const l = (S.wounds[tag] ??= []);
    if (l.length >= 16) l.splice(0, 4);
    l.push(...c, size);
  }
  fall(ev) {
    const { w } = this;
    const e = this.who(ev.id);
    if (!e) return;
    const S = this.stateOf(e);
    const out = new Parts();
    const whole = { ...e, death: { ...e.death, gone: [] } };
    const bones = drawScav(out, whole, 1, S.anim);
    const man = out.list.find(([n]) => n.startsWith('man.'))?.[0].split('.').slice(0, 2).join('.');
    if (!man) return void (S.flow = { t: 0, gone: false, made: false });
    const hat = S.anim.hat && ev.head && (ev.gone.includes('head') || Math.random() < GORE.hat);
    if (hat) S.anim.hat = false;
    for (const g of severed(bones, ev, man, hat)) {
      g.wounds = {};
      for (const [, , cut] of g.parts) if (cut) g.wounds[cut] = [...CUT_AT[cut], -0.13];
      this.gibs.push(g);
    }
    if (this.gibs.length > GORE.gibs) this.gibs.splice(0, this.gibs.length - GORE.gibs);
    for (const g of ev.gone) {
      const s = g.at(-1);
      const next = { upper: 'torso', lower: `upper${s}`, thigh: 'torso', shin: `thigh${s}`, head: 'torso' }[g.replace(/[LR]$/, '')];
      const at3 = { lower: [0, 0, 0.27], shin: [0, -0.43, 0], head: [0, 0.68, 0], upper: [s === 'L' ? -0.18 : 0.18, 0.6, 0], thigh: [s === 'L' ? -0.1 : 0.1, -0.04, 0] }[g.replace(/[LR]$/, '')];
      this.wound(S, next, at3, g === 'head' ? -0.2 : -0.15);
      const o = bones[g]?.o ?? [e.x, 1.4, e.y];
      for (let i = 0; i < (g === 'head' ? 34 : 18); i++) this.fling(o, [ev.dir.x * 2 + (Math.random() - 0.5) * 4, 1 + Math.random() * 2.6, ev.dir.y * 2 + (Math.random() - 0.5) * 4], 0.014);
    }
    S.flow = { t: this.gore ? 0 : GORE.spurt, gone: ev.gone.length > 0, made: !this.gore || isOffice(e) };
  }
  drip(g) {
    if (!g.bleed) return;
    if (g.land > (g.seen ?? 0)) {
      g.seen = g.land;
      this.stain(groundStain(this.w, g.M.o[0], g.M.o[2], (0.09 + Math.random() * 0.07) * (g.bleed + 0.3)));
    }
    if (!g.rest && g.t < 1.5 && Math.random() < 0.6 * g.bleed) this.fling(g.M.o, g.v.map((v) => v * 0.6 + (Math.random() - 0.5) * 0.7), 0.01);
  }
  flow(v) {
    for (const m of this.men) {
      const { e, bones } = m;
      const S = this.body.get(e.id);
      if (!e.dead || !S?.flow) continue;
      const f = S.flow;
      f.t += v.dt;
      if (v.dt > 0 && f.t < GORE.spurt) {
        const beat = Math.max(0, Math.sin(f.t * 13)) * (1 - f.t / GORE.spurt);
        for (const [k, J] of Object.entries(bones)) {
          if (!k.startsWith('cut.')) continue;
          const l = Math.hypot(...J.f);
          for (let n = beat * v.dt * 190 + Math.random(); n > 1; n--) this.fling(J.o, J.f.map((q) => (q / l) * (1.2 + beat * 2.2) + (Math.random() - 0.5) * 0.7), 0.011);
        }
      }
      if (!f.made && e.deadT > 0.9) {
        f.made = true;
        const [r, T] = GORE.pool;
        const spots = Object.entries(bones).filter(([k]) => k.startsWith('cut.')).map(([, J]) => [J.o, 0.75]);
        for (const [o, k] of [[bones.body.o.map((q, i) => q + bones.body.u[i] * 0.3), f.gone ? 0.75 : 1], ...spots]) this.stain({ ...groundStain(this.w, o[0], o[2], r * k * (0.75 + Math.random() * 0.3)), grow: T });
      }
    }
  }
  drawStains(v, eye) {
    if (!this.gore) return;
    for (const s of this.stains) {
      s.t += v.dt;
      const off = this.place(s.c[0], s.c[2]);
      if (!off) continue;
      const c = s.c.map((q, i) => q + off[i]);
      const d = Math.hypot(c[0] - eye[0], c[2] - eye[2]);
      if (d > 45) continue;
      const k = s.grow ? 0.25 + 0.75 * (1 - (1 - Math.min(1, s.t / s.grow)) ** 2) : Math.min(1, 0.6 + s.t * 5);
      this.quad(c, s.a.map((q) => q * k), s.b.map((q) => q * k), 4, [this.lightAt({ x: s.c[0], y: s.c[2] }), Math.min(1, s.t / 90), 0], s.a0 * Math.min(1, (45 - d) / 10));
    }
  }
  use(name, vals = {}) {
    const { gl } = this;
    const P = this.p[name];
    gl.useProgram(P.pr);
    this.cur = P;
    this.set({ ...this.common, ...vals });
  }
  set(vals) {
    const { gl } = this;
    for (const [k, v] of Object.entries(vals)) {
      const u = this.cur.u[k];
      if (!u || v === undefined) continue;
      const [l, t] = u;
      if (t === gl.FLOAT) gl.uniform1f(l, v);
      else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v);
      else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v);
      else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v);
      else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v);
      else if (t === gl.FLOAT_MAT3) gl.uniformMatrix3fv(l, false, v);
      else gl.uniform1i(l, v);
    }
  }
  bind(unit, target, tex) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(target, tex);
  }
  useTex(name) {
    if (this.bound === name) return;
    this.bound = name;
    this.bind(0, this.gl.TEXTURE_2D_ARRAY, this.tex[name]);
  }
  gather(eye, far, visible, layer) {
    const { q } = this;
    for (const p of this.props) for (const l of Object.values(p.pools)) l.n = 0;
    const push = (l, a, i) => {
      const n = l.n * PROP_SIZE;
      if (n + PROP_SIZE > l.a.length) {
        const b = new Float32Array(l.a.length * 2);
        b.set(l.a);
        l.a = b;
      }
      for (let k = 0; k < PROP_SIZE; k++) l.a[n + k] = a[i + k];
      l.n++;
    };
    const { zoom } = this;
    const grass2 = q.grass ** 2;
    for (const c of this.chunks.values()) {
      if (c.layer !== layer) continue;
      const cd = chunkDist(c.cx, c.cy, eye[0], eye[2]);
      if (cd > far) continue;
      if (!visible(c)) continue;
      for (let k = 0; k < c.props.length; k++) {
        const a = c.props[k];
        if (!a) continue;
        const P = this.props[k];
        const near2 = ((P.nearD ? Math.min(P.nearD, q.near) : q.near) * zoom) ** 2;
        if (P.fade && cd > q.grass) continue;
        for (let i = 0; i < a.length; i += PROP_SIZE) {
          const dx = a[i] - eye[0];
          const dy = a[i + 2] - eye[2];
          const d2 = dx * dx + dy * dy;
          if (P.fade) {
            if (d2 < grass2) push(P.pools.near, a, i);
            continue;
          }
          push(d2 < near2 ? P.pools.near : P.pools.far, a, i);
        }
      }
      for (const d of c.doors) {
        const P = this.props[PROP[d.name]];
        const one = [d.x, 0, d.y, d.shut + d.turn * this.swings.at(d.cx, d.cy, d.open), 1, 1, d.tint, d.sky];
        push((d.x - eye[0]) ** 2 + (d.y - eye[2]) ** 2 < (P.nearD * zoom) ** 2 ? P.pools.near : P.pools.far, one, 0);
      }
    }
    const { gl } = this;
    for (const p of this.props) for (const l of Object.values(p.pools)) {
      if (!l.n) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, l.buf);
      gl.bufferData(gl.ARRAY_BUFFER, l.a.subarray(0, l.n * PROP_SIZE), gl.STREAM_DRAW);
    }
  }
  drawProps(tex, pairs, fadeOnly = null) {
    const { gl } = this;
    for (const p of this.props) {
      if (fadeOnly !== null && p.fade !== fadeOnly) continue;
      for (const [pool, lod] of pairs) {
        const l = p.pools[pool];
        if (!l.n) continue;
        for (const m of p[lod]) {
          if (tex === 'solid' ? m.tex === 'leaf' : m.tex !== tex) continue;
          if (tex === 'solid') this.useTex(m.tex);
          gl.bindVertexArray(m.vao);
          gl.bindBuffer(gl.ARRAY_BUFFER, l.buf);
          gl.vertexAttribPointer(5, 4, gl.FLOAT, false, PROP_SIZE * 4, 0);
          gl.vertexAttribPointer(6, 4, gl.FLOAT, false, PROP_SIZE * 4, 16);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, l.n);
          this.drawn += (m.n / 3) * l.n;
        }
      }
    }
  }
  drawMesh(m) {
    const { gl } = this;
    if (!m.n) return;
    gl.bindVertexArray(m.vao);
    gl.drawArrays(gl.TRIANGLES, 0, m.n);
    this.drawn += m.n / 3;
  }
  drawParts(list, base = null, lo = false, wounds = null) {
    for (const [name, M, tint, tag] of list) {
      const meshes = (lo && this.parts[`${name}~`]) || this.parts[name] || this.wear(name, lo);
      const hurt = wounds?.[tag];
      const grime = !name.startsWith('man.') ? 0 : /shin|open/.test(name) ? 0.55 : /head/.test(name) ? 0.2 : 0.4;
      this.set({ model: mat4(base ? base(M) : M), tint: [tint, tint, tint], wounds: hurt ? hurt.length / 4 : 0, grime, wet: name.startsWith('gore.') ? 1 : 0 });
      if (hurt) this.set({ wound: hurt });
      for (const m of meshes) {
        this.useTex(m.tex);
        this.drawMesh(m);
      }
    }
    this.set({ model: EYE4, tint: [1, 1, 1], wounds: 0, grime: 0, wet: 0 });
  }
  wear(name, lo) {
    const [kind, id] = name.split('.');
    const plain = (list) => Object.fromEntries(Object.entries(list).map(([k, g]) => [k, [{ tex: 'mats', geo: g }]]));
    const make = {
      man: () => [`man.${id}`, plain(buildOutfit(Number(id)))],
      gun: (far) => [`gun.${id}`, buildGun(id, far ? null : this.models)],
      ...Object.fromEntries(Object.entries(BEASTS).map(([k, b]) => [k, () => [k, plain(b[3]())]])),
      att: () => ['att', plain(attGeo())],
      melee: () => ['melee', plain({ ...meleeGeo(), ...bladeBits(), ...caseGeo(), ...caseBits() })],
      throw: () => ['throw', plain(throwGeo())],
      med: () => ['med', plain(medGeo())],
      load: () => ['load', plain(loadGeo())],
      zomb: () => ['zomb', plain(zombGeo())],
      tower: () => ['tower', plain(towerGeo())],
      office: () => ['office', plain(officeGeo())],
      thing: () => ['thing', plain(Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((cls) => {
        const g = new Geo(4000);
        dummyGeo(g, cls);
        return [`dummy${cls}`, g];
      })))],
    }[kind];
    if (!make) throw new Error(`沒有這個零件：${name}`);
    const body = kind === 'man' || kind in BEASTS;
    for (const lod of body || kind === 'gun' ? [1, 2] : [1]) {
      Geo.lod = lod;
      const [head, list] = make(lod > 1);
      for (const [k, l] of Object.entries(list)) {
        if (body && lod === 1) this.boxes[`${head}.${k}`] = sizeOf(l[0].geo);
        this.parts[`${head}.${k}${lod > 1 ? '~' : ''}`] = l.map((q) => this.mesh(q.geo, q.tex));
        if (body && lod > 1) this.rough[`${head}.${k}`] = l[0].geo.data().slice();
      }
    }
    Geo.lod = 1;
    if (!this.parts[name]) throw new Error(`沒有這個零件：${name}`);
    return (lo && this.parts[`${name}~`]) || this.parts[name];
  }
  drawHerd(m) {
    const { gl } = this;
    const mine = m.list.filter(([name]) => name.startsWith('man.') || this.rough[name] || BEASTS[name.split('.')[0]]).slice(0, CROWD.bones);
    const key = mine.map((q) => q[0]).join();
    let h = this.herd.get(key);
    if (!h) {
      const { data, bone, n } = merge(mine.map(([name]) => {
        if (!this.rough[name]) this.wear(name, true);
        return (this.small[name] ??= shrink(this.rough[name]));
      }));
      h = this.mesh({ data: () => data, n }, 'mats');
      h.bone = gl.createBuffer();
      gl.bindVertexArray(h.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, h.bone);
      gl.bufferData(gl.ARRAY_BUFFER, bone, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(7);
      gl.vertexAttribPointer(7, 1, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      this.herd.set(key, h);
    }
    this.useTex('mats');
    this.set({ bones: packBones(mine, m.off, this.boneBuf), skin: 1, grime: 0.4 });
    this.drawMesh(h);
    this.set({ skin: 0, grime: 0 });
    return m.list.filter((q) => !mine.includes(q));
  }
  render(v) {
    const { gl, w, canvas, q } = this;
    this.targets();
    const p = w.player;
    const { W, H } = this.scene;
    this.time += v.dt;
    this.frame++;
    this.drawn = 0;
    this.bound = '';
    const lerp = (a, b) => a + (b - a) * v.alpha;
    const yaw = v.yaw + v.kickYaw;
    const pitch = v.pitch + v.kick;
    const off = lerp(p.pleanOff, p.leanOff);
    const lean = off / MOVES.lean;
    const eye = [lerp(p.px, p.x) - Math.sin(v.yaw) * off, lerp(p.peye, p.eye) - p.leanDrop - (v.dip ?? 0) + lerp(p.phop, p.hop) + lerp(p.plift ?? 0, p.lift ?? 0) + Math.sin(v.bob * 2) * 0.018 * v.move * v.shake, lerp(p.py, p.y) + Math.cos(v.yaw) * off];
    if (w.slip) {
      eye[0] += lerp(w.slip.px, w.slip.x);
      eye[2] += lerp(w.slip.py, w.slip.y);
    }
    if (v.cam) eye.splice(0, 3, ...v.cam);
    const roll = v.cam ? 0 : lean * MOVES.leanRoll * (Math.PI / 180) + (v.roll ?? 0);
    this.at = { eye, yaw, pitch, roll, fov: v.fov, w: innerWidth, h: innerHeight };
    const aspect = canvas.width / canvas.height;
    const fy = fovYOf(v.fov, aspect);
    const B = basis(yaw, pitch, roll);
    const tanF = [Math.tan(fy / 2) * aspect, Math.tan(fy / 2)];
    const cam = new Float32Array([...B.r, ...B.u, ...B.f]);
    const farZ = v.far + 60;
    const vp = viewProj(eye, yaw, pitch, fy, aspect, NEAR, farZ, roll);
    this.zoom = Math.max(1, Math.min(2.2, 0.84 / tanF[0]));
    const half = Math.atan(Math.hypot(...tanF));
    const visible = (c) => {
      if (Math.abs(pitch) > 0.7) return true;
      const dx = (c.cx + 0.5) * CHUNK - eye[0];
      const dy = (c.cy + 0.5) * CHUNK - eye[2];
      const d = Math.hypot(dx, dy);
      const R = CHUNK * 0.8;
      return d < R || dx * Math.cos(yaw) + dy * Math.sin(yaw) >= Math.cos(half) * d - R;
    };
    const folk = w.merchant ? [w.merchant] : w.pals ? [...w.enemies, ...w.pals] : w.enemies;
    if (w.pals) pairUp(w);
    for (const e of folk) {
      const off = this.place(e.x, e.y);
      const near = off && Math.hypot(e.x + off[0] - eye[0], e.y + off[2] - eye[2]) < v.far;
      if (near && !e.dead) animate(this.stateOf(e).anim, e, v.dt, v.alpha);
    }
    for (const g of this.gibs) {
      stepGib(w, g, v.dt);
      g.list = g.parts.map(([name, P, tag]) => [name, inside(g.M, P), 1, tag ?? '']);
      this.drip(g);
    }
    this.men = [];
    for (const e of folk) {
      const off = this.place(e.x, e.y);
      if (!off) continue;
      const dx = e.x + off[0] - eye[0];
      const dy = e.y + off[2] - eye[2];
      const d = Math.hypot(dx, dy);
      const see = Math.abs(pitch) > 0.7 || d < 3 || dx * Math.cos(yaw) + dy * Math.sin(yaw) >= Math.cos(half) * d - 2;
      if (d > v.far || (!see && (d > 45 || (e.horde && !e.dead && !e.zboss && !e.burn && !e.aflame)))) continue;
      const out = new Parts();
      const S = this.stateOf(e);
      const bones = drawScav(out, e, v.alpha, S.anim);
      const show = w.horde ? ghostOfShade(e, d) * ghostOfBoss(e) : 1;
      S.show = S.show === undefined || e.dead ? show : S.show + (show - S.show) * (1 - Math.exp(-7 * v.dt));
      this.men.push({ show: S.show, list: out.list, off, e, bones, wounds: S.wounds, d, see, lo: d > 22 * this.zoom, sky: this.lightAt(e) });
    }
    if (w.horde) [...this.men].sort((a, b) => a.d - b.d).forEach((m, i) => {
      if (!m.e.horde || m.e.zboss || m.e.ot) return;
      const k = levelOf(i, m.d, this.zoom);
      Object.assign(m, { lo: k > 0, herd: k > 1 });
    });
    this.things = this.lying(v, eye);
    const zone = this.zone ? w.zones[this.zone - 1] : null;
    const layer = zone ? 1 : 0;
    const clip = zone ? new Float32Array([zone.x - 0.4, zone.y - 0.4, zone.x + zone.w + 0.4, zone.y + zone.h + 0.4]) : NOCLIP;
    this.swings.step(v.dt);
    this.gather(eye, v.far, visible, layer);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.depthRange(0, 1);
    gl.vertexAttrib4f(5, 0, 0, 0, 0);
    gl.vertexAttrib4f(6, 1, 1, 1, 1);
    this.common = { eye, eyeV: eye, far: v.far, time: this.time, noise: 1, tex: 0, floorT: 2, shine: SHINE };
    this.bind(1, gl.TEXTURE_2D, this.noise);
    this.bind(2, gl.TEXTURE_2D, this.floor);
    Object.assign(this.common, this.night(v, eye, B), { vp, model: EYE4, fade: 0, clear: 0, skyMul: 1, tint: [1, 1, 1], noShade: 0, cam, tanF, home: w.home ? 1 : 0, day: w.test?.see || w.see ? TEST.day : w.school ? SCHOOL.day : 0, mapSize: [w.map.w, w.map.h], clip: NOCLIP, shift: [0, 0] });
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.ms ?? this.scene.fb);
    gl.viewport(0, 0, W, H);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.depthRange(GUN_DEPTH, 1);
    let view = null;
    if (!v.hideGun) {
      this.out.clear();
      const it = v.item;
      if (v.down) {
        drawDown(this.out, v.down, { pitch, side: v.side, breath: v.breath });
        view = { tip: [0, 0, -0.5], dot: null };
      } else if (v.heal) {
        drawMed(this.out, v.heal);
        view = { tip: [0, 0, -0.5], dot: null };
      } else if (v.hurl) {
        const { flame, spark } = drawHurl(this.out, v.hurl);
        view = { tip: [0, 0, -0.5], dot: null, flame, spark };
      } else if (it?.kind === 'gun') view = drawViewGun(this.out, it.id, { ...v, att: it.att, lean });
      else if (it) view = drawViewMelee(this.out, it.id, { ...v, lean }, v.swing);
      else {
        view = { tip: [0, 0, -0.5], dot: null };
      }
      const dir = (a) => [0, 1, 2].map((i) => B.r[i] * a[0] + B.u[i] * a[1] - B.f[i] * a[2]);
      const toWorld = (M) => ({ o: dir(M.o).map((n, i) => n + eye[i]), r: dir(M.r), u: dir(M.u), f: dir(M.f) });
      view.vp = viewProj(eye, yaw, pitch, fovYOf(68, aspect), aspect, 0.012, 8, roll);
      view.world = toWorld;
      gl.depthRange(0, GUN_DEPTH * 0.98);
      const seen = this.flash > 0 ? flashSeen(v.aim) : 0;
      const k = 1 + FLASH.glow * seen;
      const pts = this.common.pts.slice();
      if (this.flash > 0) pts[3] *= seen;
      this.use('solid', { vp: view.vp, noShade: 1, skyMul: this.lightAt(p), pts, shine: view.shine ?? SHINE });
      this.drawParts(this.out.list.map(([n, M]) => [n, M, k]), toWorld);
      gl.depthRange(GUN_DEPTH, 1);
    }
    const vis = [...this.chunks.values()].filter((c) => c.layer === layer && chunkDist(c.cx, c.cy, eye[0], eye[2]) < v.far && visible(c)).sort((a, b) => chunkDist(a.cx, a.cy, eye[0], eye[2]) - chunkDist(b.cx, b.cy, eye[0], eye[2]));
    this.use('solid', { clip });
    this.useTex('mats');
    for (const c of vis) {
      this.drawMesh(c.solid);
      if (c.inner) this.drawMesh(chunkDist(c.cx, c.cy, eye[0], eye[2]) < CLIMB.inner * this.zoom ? c.inner : c.panes);
    }
    this.drawProps('solid', [['near', 'near'], ['far', 'far']]);
    this.set({ clip: NOCLIP });
    for (const m of this.men) {
      if (!m.see || m.show < 0.97) continue;
      this.set({ skyMul: m.sky, shine: m.bones.fx?.shine ?? SHINE });
      const list = m.herd ? this.drawHerd(m) : m.list;
      if (list.length) this.drawParts(list, shifted(m.off), m.lo, this.gore ? m.wounds : null);
    }
    this.set({ shine: SHINE });
    for (const g of this.gibs) {
      const off = this.place(g.M.o[0], g.M.o[2]);
      if (!off) continue;
      this.set({ skyMul: this.lightAt({ x: g.M.o[0], y: g.M.o[2] }) });
      this.drawParts(g.list, shifted(off), Math.hypot(g.M.o[0] + off[0] - eye[0], g.M.o[2] + off[2] - eye[2]) > 22 * this.zoom, g.wounds);
    }
    for (const t of this.things) {
      this.set({ skyMul: t.sky });
      this.drawParts(t.list, shifted(t.off ?? STAY));
    }
    this.use('leaf', { clip });
    this.useTex('leaf');
    this.drawProps('leaf', [['near', 'near'], ['far', 'far']], false);
    this.set({ fade: q.grass });
    this.drawProps('leaf', [['near', 'near']], true);
    this.use('ground', { clip });
    this.useTex('mats');
    for (const c of vis) this.drawMesh(c.ground);
    const below = this.below(zone);
    if (below) {
      const E = [eye[0] - below[0], 0, eye[2] - below[2]];
      const model = EYE4.slice();
      model.set(below, 12);
      const town = [...this.chunks.values()].filter((c) => c.layer === 0 && chunkDist(c.cx, c.cy, E[0], E[2]) < v.far && visible({ cx: c.cx + below[0] / CHUNK, cy: c.cy + below[2] / CHUNK }));
      this.gather(E, v.far, (c) => town.includes(c), 0);
      this.set({ model, clip: NOCLIP, shift: [below[0], below[2]] });
      for (const c of town) this.drawMesh(c.ground);
      this.use('solid', { model });
      for (const c of town) {
        this.drawMesh(c.solid);
        if (c.panes) this.drawMesh(c.panes);
      }
      this.drawProps('solid', [['far', 'near'], ['far', 'far']]);
      this.use('leaf', { model });
      this.useTex('leaf');
      this.drawProps('leaf', [['far', 'near'], ['far', 'far']], false);
    }
    for (const s of w.stacks ?? []) {
      const f = zone ? s.at.findIndex((q) => q.zone === this.zone) : 0;
      if (f < 0) continue;
      const W = s.wells[f];
      if (Math.hypot(W.x + 1.5 - eye[0], W.y + 2 - eye[2]) > (floorOf(w, p.x, p.y) ? 45 : CLIMB.inner)) continue;
      const model = EYE4.slice();
      model.set([s.at[f].x, -f * s.floor, s.at[f].y], 12);
      this.use('solid', { model, clip: NOCLIP });
      this.useTex('mats');
      this.drawMesh(this.wellOf(s));
    }
    for (const { layer: on, rect: r, off } of this.links) {
      const E = [eye[0] - off[0], 0, eye[2] - off[2]];
      const model = EYE4.slice();
      model.set(off, 12);
      const list = [...this.chunks.values()].filter((c) => c.layer === on && c.cx * CHUNK < r.x + r.w && (c.cx + 1) * CHUNK > r.x && c.cy * CHUNK < r.y + r.h && (c.cy + 1) * CHUNK > r.y);
      this.gather(E, v.far, (c) => list.includes(c), on);
      const edge = [r.x + off[0], r.y + off[2]];
      this.use('solid', { model, clip: new Float32Array([edge[0] - 0.4, edge[1] - 0.4, edge[0] + r.w + 0.4, edge[1] + r.h + 0.4]) });
      this.useTex('mats');
      for (const c of list) if (on || c.inner) this.drawMesh(on ? c.solid : c.inner);
      this.drawProps('solid', [['near', 'near'], ['far', 'far']]);
    }
    this.use('sky');
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.ghosts();
    this.effects(v, eye, B);
    this.flushFx(vp);
    if (view) this.gunFx(v, view, B, p);
    else this.fired = false;
    if (this.flash > 0) this.flash -= v.dt;
    if (this.scene.ms) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.scene.ms);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.scene.fb);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    }
    this.post(v, farZ, p);
  }
  ghosts() {
    const { gl } = this;
    const list = this.men.filter((m) => m.see && m.show < 0.97).sort((a, b) => b.d - a.d);
    if (!list.length) return;
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.depthMask(false);
    this.use('solid', { clip: NOCLIP });
    this.useTex('mats');
    for (const m of list) {
      this.set({ skyMul: m.sky, clear: Math.sqrt(1 - m.show) });
      this.drawParts(m.list, shifted(m.off), m.lo, this.gore ? m.wounds : null);
    }
    this.set({ clear: 0 });
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  mateLamps(me) {
    const M = NIGHT.mates;
    const mates = new Float32Array(12);
    const mateF = new Float32Array(12);
    this.lenses = [];
    const list = this.w.home ? [] : (this.w.players ?? []).filter((e) => e !== this.w.player && e !== me && !e.dead && e.lamp !== false && this.place(e.x, e.y))
      .map((e) => [Math.hypot(e.x - me.x, e.y - me.y), e]).filter(([d]) => d < M.far).sort((a, b) => a[0] - b[0]).slice(0, M.most);
    list.forEach(([, e], i) => {
      const at = this.muzzleOf(e);
      if (!at) return;
      const h = headOf(e);
      const d = dirOf(e.yaw ?? e.angle, e.pitch ?? 0);
      const wall = rayWorld(this.w, { x: e.x, y: e.y, z: h.z - 0.2 }, d, NIGHT.range, 'bullet');
      mates.set([...at, M.bright], i * 4);
      mateF.set([d.x, d.z, d.y, Math.min(NIGHT.range, (wall?.t ?? NIGHT.range) + 0.6)], i * 4);
      this.lenses.push([at, [d.x, d.z, d.y]]);
    });
    return { mates, mateF };
  }
  night(v, eye, B) {
    const { range, cone, dim } = lampOf(v.seat ?? this.w.player, this.w);
    const cos = (deg) => Math.cos((deg * Math.PI) / 180);
    const pts = new Float32Array(24);
    let n = 0;
    const put = (c, k) => n < 6 && pts.set([...c, k], n++ * 4);
    if (this.flash > 0) put(eye.map((q, i) => q + B.f[i] * 1.1 + B.r[i] * 0.15), this.sup ? 0.12 : this.w.home ? 0.35 : 1);
    (this.flashes ?? []).slice(-2).forEach((f) => f.at && put(f.at, 0.8));
    for (const b of this.booms) if (b.t < 0.35 && this.place(b.x, b.y) === STAY) put([b.x, 1.1, b.y], (b.white ? 16 : 9) * (1 - b.t / 0.35) ** 2);
    const near = (this.w.fires ?? []).filter((f) => this.place(f.x, f.y) === STAY).map((f) => [Math.hypot(f.x - eye[0], f.y - eye[2]), f]).filter(([d]) => d < 45).sort((a, b) => a[0] - b[0]);
    for (const g of this.w.throwables) if (g.kind === 'molotov' && !g.landed && !g.shell && this.place(g.x, g.y) === STAY) put([g.x, this.flight(g)[0] + (g.ball ? 0 : this.w.wells ? liftAt(this.w, g.x, g.y) : 0), g.y], 0.7);
    if (this.torch) put(this.torch.at, 0.28 * this.torch.k);
    if (this.w.horde) for (const [x, h, y, k] of hordeLights(this.w, eye, this.time)) put([x, h, y], k);
    for (const [, f] of near.slice(0, 2)) put([f.x, 0.7, f.y], (0.9 + 0.25 * Math.sin(this.time * 13 + f.x)) * Math.min(1, (f.dur - f.t) / 1.5));
    const { core } = NIGHT;
    const wide = core.cone[0] + (core.cone[1] - core.cone[0]) * (v.aim ?? 0);
    const on = (v.seat ?? this.w.player).lamp !== false && !this.w.home;
    return {
      ...weather(this.w, range),
      ...this.mateLamps(v.seat ?? this.w.player),
      core: on ? [cos((wide + core.soft) / 2), cos((wide - core.soft) / 2), core.bright] : [0, 0, 0],
      beam: [range, cos(cone / 2 + NIGHT.soft / 2), cos(Math.max(1, cone / 2 - NIGHT.soft / 2)), (this.w.home ? HOME.torch : 1) * dim],
      beamF: B.f,
      beamO: eye.map((q, i) => q + B.r[i] * 0.22 + (i === 1 ? 0.2 : 0)),
      pts,
    };
  }
  post(v, farZ, p) {
    const { gl, canvas, scene } = this;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthRange(0, 1);
    const want = 1 + (1 - this.lightAt(p)) * 0.12;
    this.expo += (want - this.expo) * (1 - Math.exp(-Math.max(v.dt, this.frame < 3 ? 9 : 0) * 1.6));
    const a = (farZ + NEAR) / (NEAR - farZ);
    const b = (2 * farZ * NEAR) / (NEAR - farZ);
    const s = (1 - GUN_DEPTH) / 2;
    this.bind(3, gl.TEXTURE_2D, scene.color);
    this.bind(4, gl.TEXTURE_2D, scene.depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    this.use('final', { src: 3, depth: 4, zz: [-s * b, GUN_DEPTH + s - s * a], gunD: GUN_DEPTH, expo: this.expo * LOOK.exposure * (v.bright ?? 1) * (v.shut ?? 1), nv: v.nvg ? 1 + this.time % 97 : 0, dead: p.dead && !v.cam ? 1 : 0 });
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  lightAt(e) {
    const { map, light } = this.w;
    const x = Math.floor(e.x);
    const y = Math.floor(e.y);
    return map.inBounds(x, y) ? light[y * map.w + x] : 1;
  }
  quad(c, a, b, kind, col, alpha = 0) {
    const { fx } = this;
    if ((fx.n + 6) * FXN > fx.a.length) return;
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      const o = fx.n++ * FXN;
      for (let i = 0; i < 3; i++) fx.a[o + i] = c[i] + a[i] * s + b[i] * t;
      fx.a[o + 3] = (s + 1) / 2;
      fx.a[o + 4] = (t + 1) / 2;
      fx.a[o + 5] = col[0];
      fx.a[o + 6] = col[1];
      fx.a[o + 7] = col[2];
      fx.a[o + 8] = alpha;
      fx.a[o + 9] = kind;
    }
  }
  flushFx(vp) {
    const { gl, fx } = this;
    if (!fx.n) return;
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    this.use('fx', { vp });
    gl.bindVertexArray(fx.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, fx.buf);
    gl.bufferData(gl.ARRAY_BUFFER, fx.a.subarray(0, fx.n * FXN), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, fx.n);
    fx.n = 0;
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  effects(v, eye, B) {
    const { w } = this;
    const mul = (a, k) => a.map((q) => q * k);
    for (const b of w.flying) {
      if (b.gone < 1.5) continue;
      const T = tracerOf(b);
      const l = Math.min(b.gone - 1, T.long) / 2;
      const d = [b.d.x, b.d.z, b.d.y];
      const off = this.place(b.x, b.y);
      if (!off) continue;
      const c = [b.x - d[0] * l + off[0], b.z - d[1] * l + off[1], b.y - d[2] * l + off[2]];
      const e = c.map((q, i) => q - eye[i]);
      const side = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
      const n = Math.hypot(...side) || 1;
      const wide = (0.011 + Math.hypot(...e) * 0.0009) / n;
      if (T.halo) this.quad(c, mul(d, l * 1.05), mul(side, wide * 4), 0, mul(T.col, 0.12));
      this.quad(c, mul(d, l), mul(side, wide * (T.halo ? 1.6 : 1)), 0, T.col, T.bolt ? 1 : 0);
      if (T.tip) this.quad(c.map((q, i) => q + d[i] * l), mul(d, 0.09), mul(side, wide * 1.8), 0, T.tip, 1);
    }
    this.drawStains(v, eye);
    this.areas(v, eye, B);
    this.flow(v);
    const lit = this.shells(v, eye, B);
    for (const q of this.bits) {
      q.t -= v.dt;
      q.vz -= q.g * v.dt;
      if (!q.g) for (const k of ['vx', 'vy', 'vz']) q[k] *= Math.exp(-2.5 * v.dt);
      q.x += q.vx * v.dt;
      q.y += q.vy * v.dt;
      const low = w.wells ? liftAt(w, q.x, q.y) : 0;
      q.z = Math.max(low + 0.01, q.z + q.vz * v.dt);
      if (q.blood) {
        if (q.z <= floorAt(w, q.x, q.y)) {
          if (Math.random() < 0.3) this.stain(groundStain(w, q.x, q.y, q.s * (1.6 + Math.random() * 3)));
          q.t = 0;
          continue;
        }
        const off = this.place(q.x, q.y);
        if (!off) continue;
        const o = [q.x + off[0], q.z + off[1], q.y + off[2]];
        const V = [q.vx, q.vz, q.vy];
        const n = Math.hypot(...V) || 1;
        const D = V.map((c) => c / n);
        const E = o.map((c, i) => c - eye[i]);
        const side = [D[1] * E[2] - D[2] * E[1], D[2] * E[0] - D[0] * E[2], D[0] * E[1] - D[1] * E[0]];
        const sl = Math.hypot(...side) || 1;
        this.quad(o, mul(D, q.s + n * 0.009), mul(side, (q.s * 0.75) / sl), 3, q.col, 1);
        continue;
      }
      if (q.z <= low + 0.01 && q.g) q.vx = q.vy = 0;
      const u = Math.max(0, q.t / q.life);
      const s = q.kind === 2 ? q.s * (1 + (1 - Math.min(1, u)) * q.grow) : q.s;
      const off = this.place(q.x, q.y);
      if (off) this.quad([q.x + off[0], q.z + off[1], q.y + off[2]], mul(B.r, s), mul(B.u, s), q.kind, q.col, q.kind === 2 ? q.a * Math.min(1, u * 1.4) : 1);
    }
    this.bits = this.bits.filter((q) => q.t > 0);
    for (const q of lit) this.quad(...q);
    for (const f of this.flashes ?? []) {
      f.t -= v.dt;
      if (f.tower) {
        const s = 0.2 + Math.random() * 0.1;
        this.quad(f.tower, mul(B.r, s), mul(B.u, s), 1, [7, 4.2, 1.8], Math.random());
        continue;
      }
      const e = this.who(f.id);
      if (!e || e.dead) continue;
      const c = this.men.some((q) => q.e === e) && this.muzzleOf(e);
      if (!c) continue;
      f.at = c;
      const s = (0.22 + Math.random() * 0.12) * (f.sup ? 0.3 : 1);
      const glow = FLARE[e.gun?.id];
      if (glow) {
        this.quad(c, mul(B.r, s), mul(B.u, s), 8, glow);
        continue;
      }
      this.quad(c, mul(B.r, s), mul(B.u, s), 1, [7, 4.2, 1.8], Math.random());
    }
    for (const [c, d] of this.lenses ?? []) {
      const to = eye.map((q, i) => q - c[i]);
      const k = Math.max(0, (to[0] * d[0] + to[1] * d[1] + to[2] * d[2]) / Math.max(0.1, Math.hypot(...to)));
      const s = NIGHT.mates.lens[0] * (0.4 + k);
      if (k > 0.1) this.quad(c, mul(B.r, s), mul(B.u, s), 8, [1, 0.93, 0.78].map((q) => q * NIGHT.mates.lens[1] * k));
    }
    if (this.flashes) this.flashes = this.flashes.filter((f) => f.t > 0);
  }
  lying(v, eye) {
    const { w } = this;
    const out = [];
    const near = (x, y) => Math.hypot(x - eye[0], y - eye[2]) < Math.min(v.far, 60) && this.place(x, y) === STAY;
    for (const o of visitors(w, this.time)) if (o.zone === this.zone && Math.hypot(o.x - eye[0], o.y - eye[2]) < v.far + 20) out.push({ list: o.list, sky: 1 });
    for (const id of this.landed?.keys() ?? []) if (!w.throwables.some((g) => g.id === id)) this.landed.delete(id);
    for (const id of this.ways?.keys() ?? []) if (!w.throwables.some((g) => g.id === id)) this.ways.delete(id);
    for (const g of w.throwables) {
      if (g.energy || !near(g.x, g.y) || (!g.landed && (g.shell ? Math.hypot(g.x - g.ox, g.y - g.oy) < SHELL.out : g.t < 0.08))) continue;
      const x = (g.px ?? g.x) + (g.x - (g.px ?? g.x)) * v.alpha;
      const y = (g.py ?? g.y) + (g.y - (g.py ?? g.y)) * v.alpha;
      const way = g.ball ? this.way(g, v) : null;
      const h = way ? way.at[1] : this.flight(g)[0] + (w.wells ? liftAt(w, x, y) : 0);
      const kind = g.shell ? 'grenade' : g.kind;
      const a = Math.atan2(g.dy, g.dx);
      const roll = way ? way.turn : g.landed ? (1 - Math.min(1, this.flight(g)[1] / HURL.hop.at(-1)[0])) ** 2 * 7 : g.t * 9;
      const [sx, sy] = g.shell ? sideOf(g, x, y) : [0, 0];
      let M = joint(facing(x + sx, h, y + sy, a), 0, 0, 0, g.shell ? 0 : roll, 0, way ? way.lay * (kind === 'decoy' ? 0 : 1.45) : g.landed && !g.shell && kind !== 'decoy' ? 1.45 : 0);
      if (g.landed && kind === 'decoy') {
        const s = w.time * 9.8;
        Object.assign(M, joint(facing(x, 0.085 + Math.abs(Math.sin(s)) * 0.025, y, a + Math.PI + Math.sin(s * 0.5) * 0.5), 0, 0, 0, 0, 0, Math.sin(s) * 0.22));
      }
      {
        const k = g.shell ? SHELL.big : HURL.fly[g.landed ? 1 : 0];
        M = { o: M.o, r: M.r.map((q) => q * k), u: M.u.map((q) => q * k), f: M.f.map((q) => q * k) };
      }
      if (!this.parts[`throw.${kind}`]) this.wear(`throw.${kind}`, false);
      out.push({ list: [[`throw.${kind}`, M, 1, '']], sky: this.lightAt({ x, y }) });
    }
    for (const c of w.containers) {
      if (c.kind !== 'pile' || !c.items.length || !near(c.x, c.y)) continue;
      out.push({ list: [['thing.bag', facing(c.x, w.wells ? liftAt(w, c.x, c.y) : 0, c.y, (c.id * 2.4) % 6.28), 1, '']], sky: this.lightAt(c) });
    }
    if (w.horde) out.push(...zombThings(w, this.time, near, Parts, (e) => this.lightAt(e)), ...thingsOf(w, this.time, near, Parts, (e) => this.lightAt(e), this.men, eye));
    for (const e of w.targets ?? []) {
      const t = w.time - (e.lastHitTime ?? -99);
      const M = joint(facing(e.x, 0, e.y, e.angle), 0, 0, 0, t < 1.5 ? -0.13 * Math.exp(-4 * t) * Math.cos(17 * t) : 0);
      out.push({ list: [[`thing.dummy${e.armor?.cls ?? 0}`, M, 1, '']], sky: this.lightAt(e) });
    }
    return out;
  }
  way(g, v) {
    this.ways ??= new Map();
    const k = v.alpha ?? 1;
    const at = [g.px + (g.x - g.px) * k, g.pz + (g.z - g.pz) * k, g.py + (g.y - g.py) * k];
    let q = this.ways.get(g.id);
    if (!q) this.ways.set(g.id, (q = { at, past: [], turn: 0, lay: 0, t: this.time, d: 0, out: 0 }));
    if (q.t === this.time && q.past.length) return q;
    const moved = Math.hypot(...at.map((u, i) => u - q.at[i]));
    if (moved > 4) q.past.length = 0;
    const low = g.landed || Math.abs(g.z - g.pz) < 0.004;
    q.lay += ((low ? 1 : 0) - q.lay) * Math.min(1, Math.max(0, this.time - q.t) / BALL.lay);
    q.turn += Math.min(moved, 1) * (0.5 + 5 * q.lay);
    Object.assign(q, { at, t: this.time, d: q.d + (moved > 4 ? 0 : moved) });
    q.past.unshift({ at, d: q.d });
    while (q.past.length > 2 && q.d - q.past.at(-1).d > HURL.trail) q.past.pop();
    return q;
  }
  flight(g) {
    if (g.ball) return [(g.z ?? 0) - BALL.r + 0.04, g.landed ? 9 : 0];
    if (!g.landed || g.shell || g.kind === 'decoy') return [heightOf(g)[0], g.landed ? 9 : 0];
    this.landed ??= new Map();
    if (!this.landed.has(g.id)) this.landed.set(g.id, this.time);
    const t = this.time - this.landed.get(g.id);
    let from = 0;
    for (const [to, high] of HURL.hop) {
      if (t < to) {
        const u = (t - from) / (to - from);
        return [heightOf(g)[0] + high * 4 * u * (1 - u), t];
      }
      from = to;
    }
    return [heightOf(g)[0], t];
  }
  tongue(c, B, size, k, n = 7) {
    for (let i = 0; i < n; i++) {
      const u = (this.time * (1.7 + hash(i, 3)) + hash(i, 5)) % 1;
      const z = size * (1 - u * 0.6) * (0.8 + 0.4 * hash(i, 8));
      const q = (1 - u) * k;
      this.quad([c[0] + (hash(i, 1) - 0.5) * size * 0.5, c[1] + u * size * 1.9, c[2] + (hash(i, 2) - 0.5) * size * 0.5], B.r.map((v) => v * z * 0.75), [0, z, 0], 5, [2.6 * q, 1.0 * q, 0.24 * q], hash(i, 2) + this.time * 0.3);
    }
  }
  trails(v, eye, B) {
    for (const g of this.w.throwables) {
      if (g.shell || g.energy || this.place(g.x, g.y) !== STAY || Math.hypot(g.x - eye[0], g.y - eye[2]) > Math.min(v.far, 60)) continue;
      const up = this.w.wells ? liftAt(this.w, g.x, g.y) : 0;
      const x = (g.px ?? g.x) + (g.x - (g.px ?? g.x)) * v.alpha;
      const y = (g.py ?? g.y) + (g.y - (g.py ?? g.y)) * v.alpha;
      if (g.landed) {
        if (g.kind === 'decoy' || g.kind === 'molotov' || !(v.dt > 0) || Math.random() > v.dt * 14) continue;
        const q = () => Math.random() - 0.5;
        this.bits.push({ kind: 2, a: 0.3, x, y, z: (g.ball ? 0 : up) + this.flight(g)[0] + 0.08, vx: q() * 0.1, vy: q() * 0.1, vz: 0.35, s: 0.05, t: 0.9, life: 0.9, col: [0.5, 0.5, 0.48], g: 0, grow: 3 });
        continue;
      }
      const past = g.ball ? this.way(g, v).past : null;
      if (past && past.length < 2) continue;
      const gone = Math.hypot(x - (g.ox ?? x), y - (g.oy ?? y));
      const n = 9;
      const long = past ? past[0].d - past.at(-1).d : Math.min(HURL.trail, Math.max(0, gone - 0.7));
      const at = (i) => {
        if (past) return alongPath(past, (long * i) / n);
        const back = (long * i) / n;
        const o = { ...g, x: x - g.dx * back, y: y - g.dy * back, left: (g.left ?? 0) + back };
        return [o.x, heightOf(o)[0] + up, o.y];
      };
      const fire = g.kind === 'molotov';
      const col = fire ? [1.5, 0.5, 0.1] : g.kind === 'flash' ? [0.62, 0.74, 1] : [0.72, 0.68, 0.56];
      for (let i = 0; i < n && long > 0.05; i++) {
        const [a, b] = [at(i), at(i + 1)];
        const c = a.map((q, j) => (q + b[j]) / 2);
        const D = b.map((q, j) => q - a[j]);
        const e = c.map((q, j) => q - eye[j]);
        const s = [D[1] * e[2] - D[2] * e[1], D[2] * e[0] - D[0] * e[2], D[0] * e[1] - D[1] * e[0]];
        const l = Math.hypot(...s) || 1;
        const k = (1 - (i + 0.5) / n) ** 1.5;
        const wide = (0.042 + Math.hypot(...e) * 0.0026) * (0.35 + 0.65 * k);
        this.quad(c, D.map((q) => q * 0.52), s.map((q) => (q / l) * wide), 0, col.map((q) => q * k));
      }
      if (fire) this.tongue(at(0), B, 0.2, 1, 9);
      else if (long > 0.05) {
        const r = 0.13 + Math.hypot(x - eye[0], y - eye[2]) * 0.006;
        this.quad(at(0), B.r.map((q) => q * r), B.u.map((q) => q * r), 8, col.map((q) => q * 0.7));
      }
    }
  }
  shells(v, eye, B) {
    const { w } = this;
    this.puffed ??= new Map();
    for (const id of this.puffed.keys()) if (!w.throwables.some((g) => g.id === id)) this.puffed.delete(id);
    const [every, size, grow, life, thick] = SHELL.puff;
    const q = () => Math.random() - 0.5;
    const lit = [];
    for (const g of w.throwables) {
      if (!g.shell || g.energy || this.place(g.x, g.y) !== STAY || Math.hypot(g.x - eye[0], g.y - eye[2]) > Math.min(v.far, 80)) continue;
      const x = (g.px ?? g.x) + (g.x - (g.px ?? g.x)) * v.alpha;
      const y = (g.py ?? g.y) + (g.y - (g.py ?? g.y)) * v.alpha;
      const up = w.wells ? liftAt(w, x, y) : 0;
      const gone = Math.hypot(x - g.ox, y - g.oy);
      const at = (d) => {
        const o = { ...g, x: g.ox + g.dx * d, y: g.oy + g.dy * d, left: (g.left ?? 0) + Math.hypot(g.x - g.ox, g.y - g.oy) - d, landed: false };
        const [sx, sy] = sideOf(o, o.x, o.y);
        return [o.x + sx, heightOf(o)[0] + up, o.y + sy];
      };
      let d = this.puffed.get(g.id) ?? SHELL.out;
      for (; d < gone && v.dt > 0; d += every) {
        const c = at(d);
        const k = Math.min(1, Math.hypot(c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]) / SHELL.clear);
        this.bits.push({ kind: 2, a: thick * k ** 1.3, x: c[0] + q() * 0.04, y: c[2] + q() * 0.04, z: c[1] + q() * 0.04, vx: q() * 0.25, vy: q() * 0.25, vz: 0.12 + q() * 0.1, s: size * (0.25 + 0.75 * k) * (0.8 + Math.random() * 0.5), t: life * (0.8 + Math.random() * 0.4), life, col: [0.52, 0.51, 0.48], g: 0, grow });
      }
      this.puffed.set(g.id, d);
      const long = Math.min(SHELL.tail, gone - SHELL.out);
      if (g.landed || long < 0.05) continue;
      const n = 6;
      for (let i = 0; i < n; i++) {
        const [a, b] = [at(gone - (long * i) / n), at(gone - (long * (i + 1)) / n)];
        const c = a.map((k, j) => (k + b[j]) / 2);
        const D = b.map((k, j) => k - a[j]);
        const e = c.map((k, j) => k - eye[j]);
        const s = [D[1] * e[2] - D[2] * e[1], D[2] * e[0] - D[0] * e[2], D[0] * e[1] - D[1] * e[0]];
        const l = Math.hypot(...s) || 1;
        const k = (1 - (i + 0.5) / n) ** 1.5;
        lit.push([c, D.map((z) => z * 0.52), s.map((z) => (z / l) * (0.03 + Math.hypot(...e) * 0.0022) * (0.35 + 0.65 * k)), 0, [1.5 * k, 0.85 * k, 0.32 * k]]);
      }
      const r = 0.1 + Math.hypot(x - eye[0], y - eye[2]) * 0.006;
      lit.push([at(gone), B.r.map((k) => k * r), B.u.map((k) => k * r), 8, [1.5, 0.95, 0.42]]);
    }
    return lit;
  }
  areas(v, eye, B) {
    const { w } = this;
    const mul = (a, k) => a.map((q) => q * k);
    for (const s of w.smokes) {
      const r = smokeRadius(s);
      const fade = Math.max(0, Math.min(1, (s.dur - s.t) / 4, s.t / 0.6));
      const o = this.floorPlace(s.x, s.y);
      if (!(r > 0) || !o || Math.hypot(o[0] - eye[0], o[2] - eye[2]) > v.far) continue;
      const list = [];
      for (let i = 0; i < 46; i++) {
        const a = hash(i, s.x) * 6.28 + s.t * 0.06 * (i % 2 ? 1 : -1);
        const d = Math.sqrt(hash(i, s.y + 3)) * r * 0.85;
        const c = [o[0] + Math.cos(a) * d, o[1] + 0.35 + hash(i, 7) * Math.min(2.6, r * 0.75) + Math.sin(s.t * 0.4 + i) * 0.1, o[2] + Math.sin(a) * d];
        list.push([Math.hypot(...c.map((q, k) => q - eye[k])), c, r * (0.34 + hash(i, 9) * 0.2)]);
      }
      for (const [, c, z] of list.sort((a, b) => b[0] - a[0])) this.quad(c, mul(B.r, z), mul(B.u, z), 2, [0.52, 0.53, 0.52], 0.8 * fade);
    }
    for (const f of w.fires) {
      const o = this.floorPlace(f.x, f.y);
      if (!o || Math.hypot(o[0] - eye[0], o[2] - eye[2]) > v.far) continue;
      const fade = Math.min(1, (f.dur - f.t) / 1.5, f.t / 0.25);
      for (let i = 0; i < 34; i++) {
        const u = (this.time * (0.9 + hash(i, 3) * 0.7) + hash(i, 5)) % 1;
        const a = hash(i, f.x) * 6.28;
        const l = Math.sqrt(hash(i, f.y + 1)) * f.radius * 0.9;
        const z = (0.34 + hash(i, 8) * 0.25) * (1 - u * 0.6) * fade;
        const k = (1 - u) * fade;
        this.quad([o[0] + Math.cos(a) * l, o[1] + 0.1 + u * (0.8 + hash(i, 6) * 0.7), o[2] + Math.sin(a) * l], mul(B.r, z * 0.7), mul([0, 1, 0], z), 5, [2.6 * k, 1.0 * k, 0.24 * k], hash(i, 2) + this.time * 0.3);
      }
      if (v.dt > 0 && Math.random() < v.dt * 9) this.bits.push({ kind: 2, a: 0.35, x: f.x + (Math.random() - 0.5) * f.radius, y: f.y + (Math.random() - 0.5) * f.radius, z: 1.1, vx: 0.2, vy: 0.1, vz: 1.3, s: 0.3, t: 1.6, life: 1.6, col: [0.07, 0.065, 0.06], g: 0, grow: 2.8 });
    }
    this.trails(v, eye, B);
    for (const m of this.men) if (m.see && m.bones.fx?.flame) this.tongue(m.bones.fx.flame.at, B, 0.07, m.bones.fx.flame.k);
    for (const m of this.men) {
      const F = flameOf(m.e);
      if (!F || m.d > 60) continue;
      const foot = [m.e.x + m.off[0], (m.e.lift ?? 0) + m.off[1], m.e.y + m.off[2]];
      for (let i = 0; i < F[2]; i++) {
        const u = (this.time * 1.4 + hash(i, 4)) % 1;
        const z = 0.24 * (1 - u * 0.5);
        this.quad([foot[0] + (hash(i, 1) - 0.5) * F[1], foot[1] + 0.3 + hash(i, 2) * F[0] + u * 0.5, foot[2] + (hash(i, 3) - 0.5) * F[1]], mul(B.r, z * 0.7), mul([0, 1, 0], z), 5, [2.4 * (1 - u), 0.9 * (1 - u), 0.2 * (1 - u)], hash(i, 6) + this.time * 0.4);
      }
    }
    for (const b of this.booms) {
      b.t += v.dt;
      if (b.t > 0.35) continue;
      const k = 1 - b.t / 0.35;
      const z = b.white ? 1.4 + b.t * 6 : b.r * (0.35 + b.t * 2.2);
      const o = this.floorPlace(b.x, b.y);
      if (o) this.quad([o[0], o[1] + 0.8, o[2]], mul(B.r, z), mul(B.u, z), 6, b.white ? [22 * k, 22 * k, 24 * k] : [12 * k, 5.6 * k, 1.7 * k], b.x);
    }
    this.booms = this.booms.filter((b) => b.t <= 0.35);
    if (w.horde) {
      const box = !w.zm.box.away && BOX_SPOTS[w.zm.box.spot];
      if (box && Math.hypot(box.x + 0.5 - eye[0], box.y + 0.5 - eye[2]) < v.far && this.place(box.x + 0.5, box.y + 0.5)) {
        const wave = 0.85 + Math.sin(this.time * 2.1) * 0.15;
        for (const [r, k] of [[0.42, 0.16], [0.24, 0.3]]) this.quad([box.x + 0.5, 1.75, box.y + 0.5], mul([B.r[0], 0, B.r[2]], r / (Math.hypot(B.r[0], B.r[2]) || 1)), [0, 1.0, 0], 0, [0.4 * k * wave, 0.72 * k * wave, 1.0 * k * wave]);
      }
      for (const d of w.zm.drops) {
        if (Math.hypot(d.x - eye[0], d.y - eye[2]) > v.far || (d.t < 6 && Math.floor(this.time * 5) % 2)) continue;
        this.quad([d.x, 0.8, d.y], mul(B.r, 0.62), mul(B.u, 0.62), 8, [0.015, 0.11, 0.04]);
        this.quad([d.x, 0.03, d.y], [0.6, 0, 0], [0, 0, 0.6], 8, [0.03, 0.3, 0.1]);
      }
      hordeFx(this, v, eye, B);
      bossFx(this, v, eye, B);
      officeFx(this, v, eye, B);
    }
    if (w.raid) extractDefs(w).forEach((e, i) => {
      const { state } = extractStatus(w, i);
      const col = state === 'open' ? [0.12, 0.62, 0.2] : state === 'soon' ? [0.6, 0.45, 0.08] : null;
      const d = Math.hypot(e.x - eye[0], e.y - eye[2]);
      if (!col || d > v.far || !this.place(e.x, e.y)) return;
      const n = Math.max(24, Math.round(e.radius * 9));
      for (let k = 0; k < n; k++) {
        if (k % 3 === 2) continue;
        const a = (k / n) * Math.PI * 2 + this.time * 0.02;
        const c = [e.x + Math.cos(a) * e.radius, 0.05, e.y + Math.sin(a) * e.radius];
        const t = [-Math.sin(a), 0, Math.cos(a)];
        this.quad(c, mul(t, (Math.PI * e.radius) / n), [0, 0.05 + d * 0.0012, 0], 0, col);
        this.quad([c[0], 0.75, c[2]], mul(t, (Math.PI * e.radius * 1.4) / n), [0, 0.75, 0], 0, mul(col, 0.1));
      }
    });
    for (const l of w.lasers) {
      const by = this.who(l.id);
      const a = (by && !by.dead && this.muzzleOf(by)) || [l.x0, 1.42, l.y0];
      const on = l.on >= 0;
      const b = [l.x1, on ? (l.on === w.player.id ? Math.max(0.3, eye[1] - 0.22) : 1.2) : 1.3, l.y1];
      const D = b.map((q, i) => q - a[i]);
      const len = Math.hypot(...D);
      if (len < 0.8) continue;
      const flick = 0.8 + 0.2 * Math.sin(this.time * 40);
      const n = Math.max(1, Math.ceil(len / 3));
      for (let i = 0; i < n; i++) {
        const c = a.map((q, k) => q + D[k] * ((i + 0.5) / n));
        const e = c.map((q, k) => q - eye[k]);
        const side = [D[1] * e[2] - D[2] * e[1], D[2] * e[0] - D[0] * e[2], D[0] * e[1] - D[1] * e[0]];
        const s = Math.hypot(...side) || 1;
        this.quad(c, mul(D, 0.62 / n), mul(side, (0.004 + Math.hypot(...e) * 0.0009) / s), 0, [1.5 * flick, 0.05, 0.04]);
      }
      const z = (on ? 0.05 : 0.03) + Math.hypot(...b.map((q, k) => q - eye[k])) * 0.002;
      this.quad(b, mul(B.r, z), mul(B.u, z), 7, [on ? 5 * flick : 2.5, 0.14, 0.1]);
    }
  }
  gunFx(v, view, B, p) {
    const mul = (a, k) => a.map((q) => q * k);
    const pos = (c) => view.world(joint({ ...CAMERA, o: c }, 0, 0, 0)).o;
    if (v.laser) {
      const c = v.laser;
      const z = 0.012 + Math.hypot(...c.map((q, k) => q - this.common.eye[k])) * 0.0016;
      this.quad(c, mul(B.r, z), mul(B.u, z), 7, [6, 0.16, 0.1]);
      this.flushFx(this.common.vp);
    }
    const breath = (F, a, b) => {
      for (let i = 0; i < 22; i++) {
        const u = (this.time * (2.2 + hash(i, 3)) + hash(i, 5)) % 1;
        const z = (0.012 + 0.05 * u) * (0.8 + 0.5 * hash(i, 8)) * F.k;
        const k = (1 - u) * F.k;
        const c = a.map((q, j) => q + (b[j] - q) * u * F.k + (hash(i, j + 11) - 0.5) * 0.09 * u + (j === 1 ? 0.05 * u * u : 0));
        this.quad(c, mul(B.r, z * 0.8), mul(B.u, z), 5, [2.6 * k, 1.0 * k, 0.24 * k], hash(i, 2) + this.time * 0.3);
      }
    };
    for (const { see, bones: { fx } } of this.men) if (see && fx?.fire) breath(fx.fire, fx.fire.from, fx.fire.to);
    this.flushFx(this.common.vp);
    if (view.dot && v.aim > 0.4 && !v.reload) {
      const k = (v.aim - 0.4) / 0.6;
      this.gl.depthRange(0, GUN_DEPTH);
      this.quad(pos(view.dot), mul(B.r, 0.001), mul(B.u, 0.001), 7, [6 * k, 0.16 * k, 0.1 * k]);
      this.flushFx(view.vp);
    }
    this.mistT = (this.mistT ?? 0) - v.dt;
    const mists = this.mistT <= 0 && v.dt > 0 ? [view.mist?.map(pos), ...this.men.map((q) => q.see && q.d < 12 && q.bones.fx?.mist)].filter(Boolean) : [];
    if (mists.length) this.mistT = DRAW.mist.every;
    for (const [a, b] of mists) {
      const m = DRAW.mist;
      const k = Math.random();
      const [x, z, y] = a.map((q, i) => q + (b[i] - q) * k);
      const q = () => Math.random() - 0.5;
      this.bits.push({ kind: 2, a: m.a, x, y, z, vx: q() * 0.06, vy: q() * 0.06, vz: -0.03 - Math.random() * 0.05, s: m.size * (0.7 + Math.random() * 0.7), t: m.life, life: m.life, col: [0.3, 0.5, 0.55], g: 0, grow: 2 });
    }
    this.torch = null;
    if (view.flame || view.spark) {
      this.gl.depthRange(0, GUN_DEPTH);
      if (view.spark) this.tongue(pos(view.spark), B, 0.012, 1, 5);
      if (view.flame) this.tongue(pos(view.flame.at), B, 0.034 * (0.5 + 0.5 * view.flame.k), view.flame.k);
      this.flushFx(view.vp);
      this.torch = { at: pos(view.flame?.at ?? view.spark), k: view.flame ? 0.4 + 0.6 * view.flame.k : 0.4 };
    }
    if (view.fire) {
      this.gl.depthRange(0, GUN_DEPTH);
      breath(view.fire, pos(view.fire.from), pos(view.fire.to));
      this.flushFx(view.vp);
    }
    this.muzzle = view.tip && pos(view.tip);
    if (this.flash > 0) {
      const type = WEAPONS[v.item?.id]?.type;
      const s = flashSize(type, v.aim, this.sup);
      const a = Math.random() * 6;
      const c = pos(view.tip);
      const glow = FLARE[v.item?.id];
      this.gl.depthRange(0, GUN_DEPTH);
      if (glow) for (const k of [1.6, 0.7]) this.quad(c, mul(B.r, s * k), mul(B.u, s * k), 8, mul(glow, 1.1 - k * 0.4));
      if (s > 0.004 && !glow) this.quad(c.map((q, i) => q + B.f[i] * 0.02), B.r.map((q, i) => (q * Math.cos(a) + B.u[i] * Math.sin(a)) * s), B.r.map((q, i) => (-q * Math.sin(a) + B.u[i] * Math.cos(a)) * s), 1, [5, 3, 1.25], Math.random());
      this.flushFx(view.vp);
      if (this.fired) {
        this.fired = false;
        if (!glow) this.bits.push(...muzzleSmoke(type, v.aim, c, B.r, B.f));
      }
    }
    this.gl.depthRange(GUN_DEPTH, 1);
  }
}
const hash = (i, k) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const sizeOf = (g) => {
  const lo = [9, 9, 9];
  const hi = [-9, -9, -9];
  for (let i = 0; i < g.n; i++) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], g.f[i * 8 + k]);
    hi[k] = Math.max(hi[k], g.f[i * 8 + k]);
  }
  return [lo, hi];
};
const key = (cx, cy, layer = 0) => (cy + 100) * 1000 + cx + 100 + layer * 1e6;
function chunkDist(cx, cy, x, y) {
  const dx = Math.max(cx * CHUNK - x, 0, x - (cx + 1) * CHUNK);
  const dy = Math.max(cy * CHUNK - y, 0, y - (cy + 1) * CHUNK);
  return Math.hypot(dx, dy);
}
function sideOf(g, x, y) {
  const gone = Math.hypot(x - (g.ox ?? x), y - (g.oy ?? y));
  const k = g.hz ? SHELL.side * (1 - Math.min(1, gone / Math.max(0.5, gone + (g.left ?? 0)))) : 0;
  return [-g.dy * k, g.dx * k];
}
export function alongPath(past, back) {
  const to = past[0].d - back;
  for (let i = 1; i < past.length; i++) {
    const [a, b] = [past[i - 1], past[i]];
    if (b.d <= to) return a.at.map((q, j) => q + (b.at[j] - q) * (a.d > b.d ? (a.d - to) / (a.d - b.d) : 0));
  }
  return past.at(-1).at;
}
function heightOf(g) {
  if (g.landed) return [g.shell ? g.hz?.[1] ?? 0.5 : 0.04];
  const gone = Math.hypot(g.x - (g.ox ?? g.x), g.y - (g.oy ?? g.y));
  const all = Math.max(0.5, gone + (g.left ?? 0));
  const u = Math.min(1, gone / all);
  if (g.shell) return [g.hz ? g.hz[0] * (1 - u) + g.hz[1] * u + g.hz[2] * 4 * u * (1 - u) : 1.45 - 0.9 * u * u];
  return [1.5 * (1 - u) + 0.04 + Math.min(2.4, all * 0.22) * 4 * u * (1 - u)];
}
function bag(g) {
  g.set('cloth', [0.72, 0.62, 0.42]);
  const at = (y, r, k = 0) => Array.from({ length: 18 }, (_, i) => {
    const a = (-i / 18) * Math.PI * 2;
    const n = 1 + 0.09 * Math.sin(a * 5 + k) + 0.05 * Math.sin(a * 9 + k * 2);
    return [Math.cos(a) * r * n, y, Math.sin(a) * r * 0.85 * n];
  });
  g.loft([at(0.0, 0.19), at(0.05, 0.235, 1), at(0.15, 0.22, 2), at(0.23, 0.13, 3), at(0.27, 0.045, 4), at(0.29, 0.05, 5), at(0.34, 0.095, 6)]);
  g.set('leather', [0.5, 0.35, 0.22]);
  g.loft([at(0.262, 0.056, 4), at(0.282, 0.056, 4)]);
}
export function zoomFov(fov, item, aim) {
  if (item?.kind !== 'gun') return fov;
  const S = sightOf(item.id, item.att);
  const z = S.scoped ? GUNPLAY.zoom.scope : S.dot ? Math.max(GUNPLAY.zoom.dot, GUNPLAY.zoom[WEAPONS[item.id].type] ?? 1.3) : GUNPLAY.zoom[WEAPONS[item.id].type] ?? 1.3;
  const full = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) / z) * 180) / Math.PI;
  return fov + (full - fov) * aim;
}
