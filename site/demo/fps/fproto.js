
import { cleanEvents } from '../../src/net/events.js';
import { cleanName, cleanText } from '../../src/net/protocol.js';
import { ATTACHMENTS, MEDS, REPAIR, WEAPONS } from '../../src/data/items.js';
import { ATT_SLOTS } from '../../src/data/attachments.js';
import { ENEMIES } from '../../src/data/enemies.js';
import { PITCH_MAX, emptyCmd } from './fsim.js';
const num = (v, a, b, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
const r = (v, k = 1000) => Math.round(v * k) / k;
export const r5 = (v) => r(v, 1e5);
const PRESS = ['firePressed', 'crouch', 'prone', 'jump', 'lamp', 'use', 'reload', 'ammo', 'heal', 'stow', 'place'];
const HOLD = ['sprint', 'aiming', 'fire', 'useHeld', 'ease'];
const THROWS = ['frag', 'smoke', 'flash', 'molotov', 'decoy'];
const SHOWS = ['draw', 'look'];
const packShow = (s) => [index(SHOWS, s.act), r(s.t), r(s.len), (s.quick ? 1 : 0) + (s.empty ? 2 : 0)];
const cleanShow = (v) => (Array.isArray(v) && SHOWS[v[0]] && Number.isFinite(v[1]) && v[1] >= 0 && v[2] > 0 && v[2] < 20 ? { act: SHOWS[v[0]], t: Math.min(v[1], v[2]), len: v[2], quick: (v[3] & 1) === 1, empty: (v[3] & 2) === 2 } : null);
const USES = [...Object.keys(MEDS), ...Object.keys(REPAIR)];
export function packCmd(c) {
  const out = { yaw: r5(c.yaw), pitch: r5(c.pitch), kick: r5(c.kick ?? 0), kickYaw: r5(c.kickYaw ?? 0), view: c.view };
  for (const k of [...PRESS, ...HOLD]) if (c[k]) out[k] = true;
  for (const k of ['fwd', 'side', 'lean']) if (c[k]) out[k] = c[k];
  for (const k of ['throw', 'ping']) if (c[k]) out[k] = c[k];
  if (c.slot >= 0) out.slot = c.slot;
  if (c.actions?.length) out.actions = c.actions;
  if (c.show) out.show = packShow(c.show);
  return out;
}
export function cleanCmd(v) {
  const i = v && typeof v === 'object' ? v : {};
  const c = emptyCmd();
  for (const k of [...PRESS, ...HOLD]) c[k] = i[k] === true;
  for (const k of ['fwd', 'side']) c[k] = num(i[k], -1, 1);
  c.lean = Math.sign(num(i.lean, -1, 1));
  c.throw = THROWS.includes(i.throw) ? i.throw : null;
  c.slot = [0, 1, 2, 3].includes(i.slot) ? i.slot : -1;
  c.ping = i.ping && typeof i.ping === 'object' ? i.ping : null;
  c.actions = Array.isArray(i.actions) ? i.actions.slice(0, 16) : [];
  const yaw = num(i.yaw, -1e4, 1e4, null);
  c.yaw = yaw === null ? null : Math.atan2(Math.sin(yaw), Math.cos(yaw));
  c.pitch = num(i.pitch, -PITCH_MAX, PITCH_MAX, null);
  c.kick = num(i.kick, -0.6, 0.6);
  c.kickYaw = num(i.kickYaw, -0.6, 0.6);
  c.view = num(i.view, 0, 1e9, null);
  if (i.view < 0) c.view = null;
  c.show = cleanShow(i.show);
  return c;
}
export function mergeCmd(a, b) {
  const out = { ...b };
  for (const k of PRESS) out[k] = a[k] || b[k];
  out.slot = b.slot >= 0 ? b.slot : a.slot;
  out.throw = b.throw ?? a.throw;
  out.ping = b.ping ?? a.ping;
  out.actions = [...a.actions, ...b.actions].slice(0, 16);
  return out;
}
export function holdCmd(c) {
  const out = { ...c, slot: -1, ping: null, actions: [] };
  for (const k of PRESS) out[k] = false;
  return out;
}
const DEATHS = ['back', 'front', 'spin', 'slow', 'crumple', 'sitback', 'stumble', 'thrown', 'slump', 'lying', 'beast'];
const PARTS = ['head', 'torso', ...['upper', 'lower', 'thigh', 'shin'].flatMap((k) => [`${k}L`, `${k}R`])];
const index = (list, v) => Math.max(0, list.indexOf(v));
const ATTS = Object.keys(ATTACHMENTS).filter((k) => !ATTACHMENTS[k].types?.includes('helmet'));
const packAtt = (e) => (e.gun?.att ? Object.values(e.gun.att).map((id) => ATTS.indexOf(id)).filter((i) => i >= 0) : null) || null;
function cleanAtt(v) {
  if (!Array.isArray(v)) return null;
  const out = {};
  for (const i of v.slice(0, ATT_SLOTS.length)) if (Number.isInteger(i) && ATTS[i]) out[ATTACHMENTS[ATTS[i]].slot] = ATTS[i];
  return Object.keys(out).length ? out : null;
}
const ZSTATES = ['in', 'out', 'tear', 'climb'];
const ACTS = ['present', 'howl', 'stomp', 'cast', 'spit', 'aim', 'throw', 'pull', 'reach', 'hug', 'coil', 'leap', 'land', 'scream'];
const r2 = (v) => r(v, 100);
function packHorde(e) {
  if (!e.horde) return 0;
  const k = e.climbK ?? null;
  const a = e.act ? ACTS.indexOf(e.act[0]) : -1;
  const z = Math.max(0, ZSTATES.indexOf(e.zstate));
  const lift = r2(e.lift ?? 0);
  return z || lift || a >= 0 ? [z, z ? e.win ?? -1 : -1, k === null ? -1 : r2(k), lift, a, a >= 0 ? r2(e.act[1] ?? 0) : 0] : 0;
}
const IN = { zstate: 'in', win: null, climbK: null, lift: 0, act: null };
function cleanHorde(v) {
  if (!Array.isArray(v)) return IN;
  return {
    zstate: ZSTATES[v[0]] ?? 'in', win: Number.isInteger(v[1]) && v[1] >= 0 && v[1] < 64 ? v[1] : null, climbK: v[2] >= 0 ? num(v[2], 0, 1) : null,
    lift: num(v[3], -2, 4), act: ACTS[v[4]] ? [ACTS[v[4]], num(v[5], 0, 60)] : null,
  };
}
const KINDS = Object.keys(ENEMIES);
const PLAIN = new Set(['i', 'k', 'x', 'y', 'a', 's', 't', 'w', 'bn', 'bt', 'vo', 'ck', 'sp', 'lp', 'gb', 'os', 'oh']);
const c100 = (v) => Math.round(v * 100);
export function packFoe(o, e) {
  if (!e?.horde || o.d || o.w) return null;
  for (const k in o) if (!PLAIN.has(k)) return null;
  const on = [o.s === 'c', o.s === 'q', o.bn === 1, o.vo === 1, o.ck === 1, o.sp === 1, o.gb === 1, o.os === 1, e.prone, e.down, e.hot];
  const z = packHorde(e);
  const out = [o.i, KINDS.indexOf(e.type), c100(o.x), c100(o.y), c100(Math.atan2(Math.sin(o.a), Math.cos(o.a))), on.reduce((n, v, i) => n + (v ? 1 << i : 0), 0) + (o.lp ?? 0) * 2048, o.bt === undefined ? 0 : c100(o.bt) + 1, o.oh ?? -1];
  if (z) out.push(z[0], z[1], c100(z[2]), c100(z[3]), z[4], c100(z[5]));
  else if (o.oh === undefined) out.length = o.bt === undefined ? 6 : 7;
  return out;
}
export function readFoe(v) {
  if (!Array.isArray(v) || v.length < 6 || v.length > 14 || !v.every(Number.isInteger) || !KINDS[v[1]]) return null;
  const on = (i) => (v[5] & (1 << i)) !== 0;
  const o = { i: v[0], k: 'n', x: v[2] / 100, y: v[3] / 100, a: v[4] / 100, t: KINDS[v[1]] };
  if (on(0) || on(1)) o.s = on(0) ? 'c' : 'q';
  ['bn', 'vo', 'ck', 'sp', 'gb', 'os'].forEach((k, i) => on(i + 2) && (o[k] = 1));
  if ((v[5] >> 11) & 3) o.lp = (v[5] >> 11) & 3;
  if (v[6] > 0) o.bt = (v[6] - 1) / 100;
  if (v[7] >= 0) o.oh = v[7];
  const b = {
    id: v[0], prone: on(8), down: on(9), hot: on(10), lamp: false, crouching: false, reloadEmpty: false, helping: false, leanOff: 0, hop: 0, reloadT: 0, reloadDur: 1, heed: on(10) ? 1 : 0,
    using: null, show: null, att: null, windup: null, horde: cleanHorde(v.length > 8 ? [v[8], v[9], v[10] / 100, v[11] / 100, v[12], v[13] / 100] : 0),
  };
  return { o, b };
}
export function packBody(e) {
  const on = [e.prone, e.down || (e.kind === 'player' && e.prone), e.hot, e.lamp, e.crouching, e.reloadEmpty, Boolean(e.reviving)];
  const out = [e.id, on.reduce((n, v, i) => n + (v ? 1 << i : 0), 0), r(e.leanOff ?? 0), r(e.hop ?? 0), r(Math.max(0, e.reloadT ?? 0)), r(e.reloadDur ?? 1), r(e.heed ?? 0), e.using && USES.includes(e.using.id) ? [index(USES, e.using.id), r(e.using.t), r(e.using.total)] : 0, e.show ? packShow(e.show) : 0, packAtt(e), packHorde(e), e.windup ? [index(THROWS, e.windup.kind), r(e.windup.t), r(e.windup.out)] : 0];
  if (e.dead) {
    const d = e.death;
    out.push(r(e.deadT ?? 0), d ? [index(DEATHS, d.type), r(d.yaw), r(d.from), d.side, index(PARTS, d.part), d.gone.map((g) => index(PARTS, g))] : null);
  }
  return out;
}
export function cleanBody(v) {
  if (!Array.isArray(v) || !Number.isInteger(v[0]) || !Number.isInteger(v[1])) return null;
  const on = (i) => (v[1] & (1 << i)) !== 0;
  const out = {
    id: v[0], prone: on(0), down: on(1), hot: on(2), lamp: on(3), crouching: on(4), reloadEmpty: on(5), helping: on(6),
    leanOff: num(v[2], -1, 1), hop: num(v[3], 0, 4), reloadT: num(v[4], 0, 200), reloadDur: num(v[5], 0.1, 200, 1), heed: num(v[6], 0, 1),
  };
  const u = v[7];
  out.using = Array.isArray(u) && USES[u[0]] && u[2] > 0 ? { id: USES[u[0]], t: num(u[1], 0, 60), total: num(u[2], 0.1, 60, 1) } : null;
  out.show = cleanShow(v[8]);
  out.att = cleanAtt(v[9]);
  out.horde = cleanHorde(v[10]);
  const t = v[11];
  out.windup = Array.isArray(t) && THROWS[t[0]] ? { kind: THROWS[t[0]], t: num(t[1], 0, 3600), out: num(t[2], -1, 5, -1) } : null;
  if (v.length > 12) {
    const d = Array.isArray(v[13]) ? v[13] : [];
    out.deadT = num(v[12], 0, 9999);
    out.death = {
      type: DEATHS[d[0]] ?? 'back', yaw: num(d[1], -7, 7), from: num(d[2], -7, 7), side: d[3] === -1 ? -1 : 1, part: PARTS[d[4]] ?? 'torso',
      gone: (Array.isArray(d[5]) ? d[5].slice(0, 4) : []).map((i) => PARTS[i]).filter((g) => g && g !== 'torso'),
    };
  }
  return out;
}
const MINE = [['stanceT', 0, 5], ['lean', -1, 1], ['hop', 0, 5], ['hopV', -30, 30], ['eye', 0, 3], ['eyeV', -30, 30], ['switchT', 0, 5]];
const VAULT = ['t', 'x0', 'y0', 'x1', 'y1', 'h'];
export function packSelf(p) {
  return [(p.prone ? 1 : 0) | (p.lamp ? 2 : 0), ...MINE.map(([k]) => r5(p[k])), p.vault ? VAULT.map((k) => r5(p.vault[k])) : 0, p.swing ? r5(p.swing.t) : -1, p.zearned ?? 0];
}
export function cleanSelf(v, w) {
  if (!Array.isArray(v) || !Number.isInteger(v[0])) return null;
  const out = { prone: (v[0] & 1) !== 0, lamp: (v[0] & 2) !== 0, vault: null };
  MINE.forEach(([k, a, b], i) => (out[k] = num(v[i + 1], a, b)));
  out.swingT = num(v[MINE.length + 2], -1, 10, -1);
  out.zearned = num(v[MINE.length + 3], 0, 9999999);
  const u = v[MINE.length + 1];
  if (Array.isArray(u) && u.length === 6 && u.every(Number.isFinite)) {
    out.vault = Object.fromEntries(VAULT.map((k, i) => [k, num(u[i], 0, k[0] === 'x' ? w.map.w : k[0] === 'y' ? w.map.h : 5)]));
  }
  return out;
}
const KINDS_FLY = ['frag', 'smoke', 'flash', 'molotov', 'decoy', 'shell', 'ray'];
export function packFlyer(g) {
  return [g.id, index(KINDS_FLY, g.kind), r(g.x), r(g.y), r(g.ox ?? g.x), r(g.oy ?? g.y), r(Math.atan2(g.dy, g.dx)), g.landed ? -1 : r(g.left ?? 0), r(g.t ?? 0), g.owner ?? -1, (g.shell ? 1 : 0) + (g.energy ? 2 : 0) + (g.ball ? 4 : 0), ...(g.ball ? [r(g.z)] : g.hz ? g.hz.map((h) => r(h)) : [])];
}
export function cleanFlyer(v, w) {
  if (!Array.isArray(v) || !Number.isInteger(v[0]) || !KINDS_FLY[v[1]] || ![2, 3, 4, 5].every((i) => Number.isFinite(v[i]))) return null;
  const [x, y, ox, oy] = [2, 3, 4, 5].map((i) => num(v[i], 0, i % 2 ? w.map.h : w.map.w));
  const a = num(v[6], -7, 7);
  const left = num(v[7], -1, 200, -1);
  const ball = (v[10] & 4) !== 0;
  const z = num(v[11], -20, 40, 0);
  return {
    ...(ball ? { ball, z, pz: z } : {}),
    id: v[0], kind: KINDS_FLY[v[1]], x, y, px: x, py: y, ox, oy, dx: Math.cos(a), dy: Math.sin(a), landed: left < 0, left: Math.max(0, left), t: num(v[8], 0, 60),
    owner: Number.isInteger(v[9]) ? v[9] : -1, shell: (v[10] & 1) !== 0, energy: (v[10] & 2) !== 0, hz: !ball && [11, 12, 13].every((i) => Number.isFinite(v[i])) ? [num(v[11], 0, 40), num(v[12], 0, 40), num(v[13], 0, 5)] : null,
  };
}
export const packLaser = (l) => [l.id, r(l.x0), r(l.y0), r(l.x1), r(l.y1), l.on];
export function cleanLaser(v, w) {
  if (!Array.isArray(v) || !Number.isInteger(v[0]) || ![1, 2, 3, 4].every((i) => Number.isFinite(v[i]))) return null;
  const [x0, y0, x1, y1] = [1, 2, 3, 4].map((i) => num(v[i], 0, i % 2 ? w.map.w : w.map.h));
  return { id: v[0], x0, y0, x1, y1, on: Number.isInteger(v[5]) ? v[5] : -1 };
}
const SOUNDS = ['step', 'gun', 'shout', 'door', 'impact', 'reload', 'search', 'swing', 'whistle', 'generator', 'meleeHit', 'bark', 'groan', 'shriek', 'roar', 'explosion', 'smoke', 'thud', 'breaker'];
const S = {
  shot: { id: 'id', gun: 'gun!', x: 'pos', y: 'pos', z: 'z', yaw: 'ang', sup: 'b', bow: 'b', noise: 'r' },
  tshot: { gun: 'gun!', x: 'pos', y: 'pos', z: 'z', yaw: 'ang' },
  hit: { id: 'id', by: 'id', head: 'b', dmg: 'n', ar: 'ar', bounced: 'b', melee: 'b', crit: 'b', fire: 'b', gun: 'gun', x: 'pos', y: 'pos', z: 'z', d: 'dir', dead: 'b', beast: 'b', tur: 'b' },
  hurt: { to: 'id', from: 'ang', dmg: 'n', ar: 'ar', fire: 'b', melee: 'b' },
  kill: { id: 'id', by: 'id', name: 'name', kind: 'foe', beast: 'b', x: 'pos', y: 'pos', death: 'death', gone: 'parts', dir: 'dir', head: 'b', gun: 'gun', tur: 'b' },
  lose: { to: 'id' },
  win: { to: 'id' },
  whiz: { to: 'id', gun: 'gun', x: 'pos', y: 'pos', z: 'z' },
  impact: { x: 'pos', y: 'pos', z: 'z', d: 'dir', b: 'tile' },
  bonk: { by: 'id', kind: 'bomb', x: 'pos', y: 'pos', z: 'z', v: 'r' },
  spot: { id: 'id', kind: 'foe', gun: 'gun', beast: 'b', x: 'pos', y: 'pos' },
  heard: { id: 'id', kind: 'sound', x: 'pos', y: 'pos', r: 'r', zone: 'zone', echo: 'b', dz: 'dz' },
  noise: { id: 'id', kind: 'sound', x: 'pos', y: 'pos', r: 'r', echo: 'b', dz: 'dz' },
  step: { id: 'id', x: 'pos', y: 'pos', how: 'how', r: 'r', beast: 'foe', floor: 'tile', bush: 'b', echo: 'b', dz: 'dz' },
  portal: { id: 'id', kind: 'way' },
  door: { id: 'id', x: 'pos', y: 'pos', shut: 'b', echo: 'b', dz: 'dz' },
  ease: { id: 'id', x: 'pos', y: 'pos', on: 'b' },
  reload: { id: 'id', gun: 'gun!', x: 'pos', y: 'pos', n: 'shells', dur: 'dur', empty: 'b', press: 'b' },
  round: { id: 'id', gun: 'gun!', x: 'pos', y: 'pos', back: 'b' },
  fly: { by: 'id', gun: 'gun!', x: 'pos', y: 'pos', z: 'z', d: 'dir', speed: 'speed', left: 'left', tier: 'tier', cal: 'text', quiet: 'b' },
};
export const EVENT_TYPES = Object.keys(S);
const LOCAL = new Set(['lamp', 'jump', 'vault', 'landed', 'body', 'switch', 'cycle', 'tired']);
export const isLocal = (ev) => LOCAL.has(ev.type) || (ev.type === 'notice' && ev.to !== undefined);
function field(kind, v, size) {
  switch (kind) {
    case 'id': return Number.isInteger(v) ? v : -1;
    case 'pos': return typeof v === 'number' && Number.isFinite(v) && v >= -2 && v <= size + 2 ? v : undefined;
    case 'z': return num(v, -1, 40, 1);
    case 'dz': return num(v, -20, 20);
    case 'ang': return num(v, -100, 100);
    case 'b': return v === true;
    case 'gun': return typeof v === 'string' && Object.hasOwn(WEAPONS, v) ? v : null;
    case 'gun!': return typeof v === 'string' && Object.hasOwn(WEAPONS, v) ? v : undefined;
    case 'foe': return typeof v === 'string' && Object.hasOwn(ENEMIES, v) ? v : null;
    case 'dir': {
      const d = [v?.x, v?.y, v?.z].map((n) => num(n, -1, 1));
      const l = Math.hypot(...d);
      return l > 0.01 ? { x: d[0] / l, y: d[1] / l, z: d[2] / l } : { x: 1, y: 0, z: 0 };
    }
    case 'r': return num(v, 0, 400);
    case 'n': return num(v, 0, 9999);
    case 'ar': return Number.isInteger(v) ? num(v, -1, 9) : -1;
    case 'tile': return Number.isInteger(v) ? num(v, -1, 255) : 0;
    case 'zone': return Number.isInteger(v) ? v : undefined;
    case 'bomb': return KINDS_FLY.includes(v) ? v : undefined;
    case 'sound': return SOUNDS.includes(v) ? v : undefined;
    case 'way': return ['door', 'stairs', 'manhole'].includes(v) ? v : 'door';
    case 'how': return ['walk', 'run', 'crouch', 'prone'].includes(v) ? v : null;
    case 'name': return cleanName(v);
    case 'text': return cleanText(v, 16);
    case 'death': return DEATHS.includes(v) ? v : 'back';
    case 'parts': return (Array.isArray(v) ? v.slice(0, 4) : []).filter((g) => PARTS.includes(g) && g !== 'torso');
    case 'shells': return Number.isInteger(v) ? num(v, 1, 200) : 1;
    case 'dur': return num(v, 0.1, 200, 1);
    case 'speed': return num(v, 10, 2000, 300);
    case 'left': return num(v, 0, 400);
    case 'tier': return Number.isInteger(v) ? num(v, 0, 4) : 0;
    default: throw new Error(`不認得的欄位種類：${kind}`);
  }
}
const OPTIONAL = { zone: true };
const round = (v) => (typeof v === 'number' ? r(v) : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, round(q)])) : v);
export function packEvent(ev) {
  const T = S[ev.type];
  if (!T) return round(ev);
  const out = { type: ev.type };
  for (const k of Object.keys(T)) if (ev[k] !== undefined && ev[k] !== null && ev[k] !== false) out[k] = round(ev[k]);
  return out;
}
export function cleanEvent(ev, w) {
  if (!ev || typeof ev !== 'object' || typeof ev.type !== 'string') return null;
  if (!Object.hasOwn(S, ev.type)) return cleanEvents([ev], w.map.w, w.map.h).find((q) => q.type !== 'noise') ?? null;
  const out = { type: ev.type };
  for (const [k, kind] of Object.entries(S[ev.type])) {
    const v = field(kind, ev[k], k === 'y' ? w.map.h : w.map.w);
    if (v === undefined && !OPTIONAL[k]) return null;
    out[k] = v;
  }
  return out;
}
export function cleanPings(list) {
  const out = new Map();
  for (const v of list.slice(0, 8)) if (Array.isArray(v) && Number.isInteger(v[0]) && Number.isFinite(v[1])) out.set(v[0], Math.max(0, Math.min(999, Math.round(v[1]))));
  return out;
}
