
import { AMBIENT, LOW } from './fdata.js';
import { inCave } from './fmine.js';
import { zoneOf } from '../../src/sim/zones.js';
const rnd = (a, b) => a + Math.random() * (b - a);
const TRACKS = { title: 'title', safe: 'safehouse', forest: 'forest', mine: 'mine', city: 'city', combat: 'combat', asylum: 'zombie' };
export const musicFiles = () => Object.values(TRACKS).map((n) => `${n}.mp3`);
export const trackOf = ({ on, home, combat, map = 'forest' }) => (!on ? 'title' : home ? 'safe' : combat ? 'combat' : TRACKS[map] ? map : 'forest');
export function sceneOf(w, inside) {
  if (w.safehouse) return AMBIENT.scene.home;
  if (w.horde) return AMBIENT.scene.asylum;
  if (w.mapDef?.id === 'city') return AMBIENT.city[underground(w) ?? (inside ? 'indoor' : 'out')];
  if (w.mapDef?.id !== 'mine') return AMBIENT.scene[inside ? 'indoor' : 'woods'];
  return AMBIENT.mine[!inside ? 'out' : inCave(w, w.player.x, w.player.y) ? 'cave' : 'indoor'];
}
export function underground(w) {
  const b = w.zones?.[zoneOf(w, w.player.x, w.player.y) - 1]?.building;
  return b === 'sewer' || b === 'subway' ? b : null;
}
export function isFight(e, w) {
  const p = w.player;
  if (w.safehouse) return false;
  if (e.type === 'shot') return Math.hypot(e.x - p.x, e.y - p.y) < AMBIENT.near;
  return e.type === 'hit' && e.by > 0 && e.by !== e.id && Boolean(e.me || e.mine);
}
export function beatOf(p, home) {
  const k = 1 - p.hp / (p.maxHp * LOW.beat);
  return home || p.dead || k <= 0 ? null : { every: 60 / (70 + 50 * k), vol: 0.14 + 0.16 * k };
}
function hiss(ctx, sec, brown) {
  const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate);
  const d = b.getChannelData(0);
  let [x, y, z] = [0, 0, 0];
  for (let i = 0; i < d.length; i++) {
    const n = Math.random() * 2 - 1;
    if (brown) {
      x = (x + 0.02 * n) / 1.02;
      d[i] = x * 3.5;
      continue;
    }
    x = 0.99765 * x + n * 0.099046;
    y = 0.963 * y + n * 0.2965164;
    z = 0.57 * z + n * 1.0526913;
    d[i] = (x + y + z + n * 0.1848) * 0.2;
  }
  return b;
}
export class Ambience {
  constructor(sfx) {
    this.sfx = sfx;
    this.bus = null;
    this.fightT = 0;
    this.beatT = 0;
    this.crowT = rnd(...AMBIENT.crow.first);
    this.creakT = rnd(...AMBIENT.creak.first);
    this.dripT = rnd(...AMBIENT.drip.first);
    this.settleT = rnd(...AMBIENT.settle.first);
    this.sirenT = rnd(...AMBIENT.siren.first);
    this.howlT = rnd(...AMBIENT.howl.first);
    this.clankT = rnd(...AMBIENT.clank.first);
    this.tunes = {};
    this.want = '';
    this.now = null;
  }
  setup() {
    const { ctx, main, white } = this.sfx;
    this.bus = ctx.createGain();
    this.tuneBus = ctx.createGain();
    this.bus.connect(main);
    this.tuneBus.connect(main);
    const loop = (buf, type, freq, q) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      if (q) f.Q.value = q;
      const wave = ctx.createGain();
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(f).connect(wave).connect(g).connect(this.bus);
      src.start(0, Math.random() * buf.duration);
      return { f, wave, g };
    };
    const lfo = (target, rate, depth) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = rate;
      g.gain.value = depth;
      o.connect(g).connect(target);
      o.start();
    };
    const wind = loop(hiss(ctx, 4, false), 'bandpass', 500, 0.6);
    lfo(wind.f.frequency, 0.07, 200);
    lfo(wind.wave.gain, 0.11, 0.5);
    const leaves = loop(white, 'highpass', 3500);
    lfo(leaves.wave.gain, 0.11, 0.75);
    this.layers = { wind, leaves, room: loop(hiss(ctx, 4, true), 'lowpass', 160), rumble: loop(hiss(ctx, 4, true), 'lowpass', 120) };
    const gust = (this.layers.gust = loop(hiss(ctx, 4, false), 'bandpass', 350, 0.6));
    lfo(gust.f.frequency, 0.07, 140);
    lfo(gust.wave.gain, 0.11, 0.5);
    this.loop = loop;
  }
  update(w, { on, dt, volume, ambience, music }) {
    const { ctx, main, buf } = this.sfx;
    if (!ctx) return;
    if (!this.bus) this.setup();
    const now = ctx.currentTime;
    main.gain.setTargetAtTime((AMBIENT.main * volume) / 100, now, 0.05);
    this.bus.gain.setTargetAtTime((AMBIENT.base * ambience) / 100, now, 0.05);
    this.tuneBus.gain.setTargetAtTime((AMBIENT.music * music) / 100, now, 0.05);
    this.fightT = on ? Math.max(0, this.fightT - dt) : 0;
    this.play(trackOf({ on, home: Boolean(w?.safehouse), combat: this.fightT > 0 && !w?.horde, map: w?.mapDef?.id }), music > 0);
    for (const [k, name, lp] of [['crickets', 'amb_crickets', 7000], ['drips', 'amb_drips', 20000], ['deep', 'amb_dungeon', 2500]]) if (!this.layers[k] && buf[name]) this.layers[k] = this.loop(buf[name].b, 'lowpass', lp);
    const p = w?.player;
    const inside = Boolean(w && this.sfx.roofed(p.x, p.y));
    const mix = !on || !(dt > 0) ? {} : sceneOf(w, inside);
    for (const [k, l] of Object.entries(this.layers)) l.g.gain.setTargetAtTime(mix[k] ?? 0, now, 0.4);
    if (!on || !(dt > 0)) return;
    const map = w.safehouse ? 'home' : w.mapDef?.id ?? 'forest';
    const deep = map === 'city' ? underground(w) : null;
    if (map === 'city' && !deep) {
      for (const [k, f] of [['siren', 'siren'], ['howl', 'farBark'], ['clank', 'farClank']]) if ((this[`${k}T`] -= dt) <= 0) {
        this[`${k}T`] = rnd(...AMBIENT[k].every);
        this[f](inside ? 0.4 : 1);
      }
    } else if (map === 'mine' || deep) {
      if ((this.dripT -= dt) <= 0) {
        this.dripT = rnd(...AMBIENT.drip.every);
        this.drip();
      }
      if ((this.settleT -= dt) <= 0) {
        this.settleT = rnd(...AMBIENT.settle.every);
        this.settle();
      }
    } else if ((this.creakT -= dt) <= 0) {
      this.creakT = rnd(...(w.safehouse ? AMBIENT.creak.home : AMBIENT.creak.every));
      this.creak();
    }
    if (map === 'forest' && (this.crowT -= dt) <= 0) {
      this.crowT = rnd(...AMBIENT.crow.every);
      if (!inside) this.crow();
    }
    const beat = beatOf(p, w.safehouse);
    if (!beat) this.beatT = 0;
    else if ((this.beatT -= dt) <= 0) {
      this.beatT = beat.every;
      this.sfx.tone(62, 40, 0.12, beat.vol * 1.8, { lp: 300, wet: 0 });
      this.sfx.tone(55, 36, 0.1, beat.vol * 1.26, { lp: 300, wet: 0, when: 0.2 });
    }
  }
  onEvent(e, w) {
    if (isFight(e, w)) this.fightT = AMBIENT.combat;
  }
  far(o, when = 0, pan = rnd(-0.9, 0.9)) {
    const { ctx } = this.sfx;
    const g = ctx.createGain();
    const side = ctx.createStereoPanner();
    g.gain.value = o.vol;
    side.pan.value = pan;
    g.connect(side).connect(this.bus);
    this.sfx.cry(o, g, ctx.currentTime + when);
  }
  crow() {
    const pan = rnd(-0.9, 0.9);
    for (let i = 0, n = Math.random() < 0.5 ? 2 : 3; i < n; i++) this.far({ f0: [480, 560], f1: 0.8, dur: [0.22, 0.22], v: 'a', v2: 'er', rat: 60, ratD: 0.6, br: 0.6, lp: 3500, vol: 0.12, fm: 1.3 }, i * 0.38, pan);
  }
  notes(list, top) {
    const { ctx } = this.sfx;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = top;
    f.connect(this.side());
    for (const [type, f0, f1, when, dur, vol] of list) {
      const t = ctx.currentTime + when;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.15, dur * 0.1));
      g.gain.setValueAtTime(vol, t + dur * 0.4);
      g.gain.exponentialRampToValueAtTime(0.0003, t + dur);
      o.connect(g).connect(f);
      o.start(t);
      o.stop(t + dur + 0.02);
    }
  }
  siren(k) {
    this.notes([0, 1].flatMap((i) => [['sine', 620, 920, i * 3.6, 1.9, 0.07 * k], ['sine', 920, 620, i * 3.6 + 1.8, 1.9, 0.07 * k]]), 1500);
  }
  farClank(k) {
    this.notes([[220, 0], [330, 0.02], [470, 0.04]].map(([f, at]) => ['triangle', f, f * 0.98, at, 1.2, 0.06 * k]), 2000);
  }
  farBark(k) {
    const pan = rnd(-0.9, 0.9);
    for (const at of [0, 0.25, 0.9]) this.far({ f0: [380, 440], f1: 0.8, dur: [0.12, 0.12], v: 'a', v2: 'o', rat: 0, vib: 0, br: 0.4, lp: 1800, vol: 0.12 * k, fm: 1.4 }, at, pan);
  }
  side() {
    const { ctx } = this.sfx;
    const p = ctx.createStereoPanner();
    p.pan.value = rnd(-0.9, 0.9);
    p.connect(this.bus);
    return p;
  }
  drip() {
    const { ctx } = this.sfx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = rnd(900, 1600);
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.06);
    g.gain.setValueAtTime(0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
    o.connect(g).connect(this.side());
    o.start(t);
    o.stop(t + 0.08);
  }
  settle() {
    const { ctx, white } = this.sfx;
    const to = this.side();
    const bit = (buf, type, freq, q, vol, dur, rise, when) => {
      const t = ctx.currentTime + when;
      const s = ctx.createBufferSource();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      s.buffer = buf;
      Object.assign(f, { type });
      f.frequency.value = freq;
      f.Q.value = q;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + rise);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      s.connect(f).connect(g).connect(to);
      s.start(t, Math.random());
      s.stop(t + dur + 0.05);
    };
    bit((this.brown ??= hiss(ctx, 3, true)), 'lowpass', 300, 0.7, 0.35, 1.2, 0.05, 0);
    for (let i = 0; i < 4; i++) bit(white, 'bandpass', rnd(1500, 3500), 2, 0.12, 0.04, 0.002, rnd(0.2, 1.2));
  }
  creak() {
    this.far({ f0: [120, 180], f1: 0.7, dur: [0.6, 1], v: 'er', v2: 'u', rat: 40, ratD: 0.9, br: 0, lp: 1500, vol: 0.06, fm: 2 });
  }
  play(name, loud) {
    if (this.want === name || !loud) return;
    this.want = name;
    this.tune(name).then((b) => {
      if (this.want !== name) return;
      const { ctx } = this.sfx;
      const t = ctx.currentTime;
      const old = this.now;
      this.now = null;
      if (old) {
        old.g.gain.cancelScheduledValues(t);
        old.g.gain.setTargetAtTime(0, t, AMBIENT.fade / 4);
        old.src.stop(t + AMBIENT.fade * 1.5);
        for (const k of Object.keys(this.tunes)) if (k !== name && k !== old.name && k !== 'combat') delete this.tunes[k];
      }
      if (!b) return;
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      src.buffer = b;
      src.loop = true;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(1, t + AMBIENT.fade);
      src.connect(g).connect(this.tuneBus);
      src.start(t, AMBIENT.skip[name] ?? 0);
      this.now = { name, src, g };
    });
  }
  tune(name) {
    return (this.tunes[name] ??= (async () => {
      try {
        const r = await fetch(new URL(`../../assets/fps-audio/shared/${TRACKS[name]}.mp3`, import.meta.url));
        if (!r.ok) return null;
        return await new OfflineAudioContext(1, 1, Math.min(32000, this.sfx.ctx.sampleRate)).decodeAudioData(await r.arrayBuffer());
      } catch {
        return null;
      }
    })());
  }
}
