
import { ENEMIES } from '../../src/data/enemies.js';
import { findNearest } from '../../src/sim/pathfind.js';
import { F, B, OPAQUE } from '../../src/sim/tiles.js';
import { lineClear } from '../../src/sim/visibility.js';
import { say } from '../../src/sim/voice.js';
import { zoneOf } from '../../src/sim/zones.js';
import { DT, SEEK } from './fdata.js';
const ON = new Set(['combat', 'chase', 'relocate']);
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const stands = (map, x, y) => !map.isSolid(x, y) && map.getFloor(x, y) !== F.WATER && map.getBlock(x, y) !== B.BUSH;
const guards = (w, e) => e.guard && !(e.huntUntil > w.time);
function go(e, x, y, state, jog) {
  Object.assign(e, { state, goal: { x, y }, path: null, repathT: 0, jogging: jog, stuckT: 0, stuckCount: 0, pathFailT: 0, holdT: 0 });
}
function hunch(w, e, p) {
  const at = e.lastSeen ?? e.threat ?? p;
  const same = !w.zoneGrid || zoneOf(w, p.x, p.y) === zoneOf(w, e.x, e.y);
  if (!same) return { x: at.x, y: at.y };
  const d = gap(p, at);
  const k = Math.min(1, SEEK.reach / Math.max(d, 0.01));
  const a = w.fx.range(0, Math.PI * 2);
  const r = w.fx.range(...SEEK.miss);
  return { x: at.x + (p.x - at.x) * k + Math.cos(a) * r, y: at.y + (p.y - at.y) * k + Math.sin(a) * r };
}
function nextSpot(w, e, s) {
  const { map } = w;
  const near = (tx, ty) => {
    const q = { x: tx + 0.5, y: ty + 0.5 };
    if (gap(q, s.at) > SEEK.range || gap(q, e) < 2 || s.been.some((b) => gap(b, q) < SEEK.apart) || !stands(map, tx, ty)) return false;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => map.isSolid(tx + dx, ty + dy) || map.getBlock(tx + dx, ty + dy) === B.BUSH);
  };
  const path = findNearest(map, Math.floor(e.x), Math.floor(e.y), near, SEEK.nodes);
  const end = path?.at(-1);
  if (end && (!w.zoneGrid || zoneOf(w, end[0], end[1]) === zoneOf(w, e.x, e.y))) return { x: end[0], y: end[1] };
  if (s.been.length || gap(e, s.at) < 3) return null;
  return stands(map, Math.floor(s.at.x), Math.floor(s.at.y)) ? { ...s.at } : null;
}
function nextView(w, e, s) {
  const S = ENEMIES[e.type].sniper;
  const good = (q) => gap(q, s.at) >= S.close && gap(q, s.at) <= S.scope && gap(q, e) > 3 && !s.been.some((b) => gap(b, q) < SEEK.apart) && lineClear(w.map, OPAQUE, q.x, q.y, s.at.x, s.at.y);
  const i = e.perches.findIndex((q) => gap(q, e) < SEEK.hike && good(q));
  if (i >= 0) {
    e.perchI = i;
    return e.perches[i];
  }
  const end = findNearest(w.map, Math.floor(e.x), Math.floor(e.y), (tx, ty) => stands(w.map, tx, ty) && good({ x: tx + 0.5, y: ty + 0.5 }), SEEK.nodes)?.at(-1);
  return end ? { x: end[0], y: end[1] } : null;
}
function begin(w, e, p) {
  const at = hunch(w, e, p);
  e.seek = { at, id: p.id, until: w.time + w.fx.range(...(SEEK.time[e.type] ?? SEEK.other)), been: [{ x: e.x, y: e.y }], goal: null, glass: w.fx.range(...SEEK.glass), side: 1 };
}
export function seekOn(w, e, before, p) {
  if (e.dead || e.state === 'escort') return void (e.seek = null);
  if (ON.has(e.state)) return void (e.seek = null);
  if (!e.seek) {
    if (!ON.has(before) || !p || p.kind !== 'player' || p.dead || p.downed || p.result) return;
    begin(w, e, p);
  }
  const s = e.seek;
  const t = w.byId.get(s.id);
  if (w.time > s.until || !t || t.dead || t.result) {
    e.seek = null;
    if (e.state === 'perch') e.stateT = Math.min(e.stateT, 2);
    return;
  }
  e.awareness = Math.max(e.awareness, SEEK.heed);
  if (e.sniper) scope(w, e, s);
  else if (guards(w, e)) post(w, e, s);
  else walk(w, e, s, before);
}
function scope(w, e, s) {
  if (e.state !== 'perch') return;
  e.stateT = Math.max(e.stateT, 3);
  const a = Math.atan2(s.at.y - e.y, s.at.x - e.x);
  e.focus = { a, until: w.time + 1 };
  if ((s.look = (s.look ?? 0) - DT) <= 0) {
    s.look = w.fx.range(...SEEK.sweep);
    s.side = -s.side;
    const wide = Math.min(0.5, Math.max(0.1, Math.atan2(SEEK.range * 0.7, gap(e, s.at))));
    e.look = a + s.side * w.fx.range(0.3, 1) * wide;
  }
  e.lookT = 1;
  if ((s.glass -= DT) > 0) return;
  s.glass = w.fx.range(...SEEK.glass);
  s.been.push({ x: e.x, y: e.y });
  const q = nextView(w, e, s);
  if (q) {
    go(e, q.x, q.y, 'patrol', true);
    say(w, e, 'search', 0.6);
  }
}
function post(w, e, s) {
  if (e.state !== 'search') return;
  e.stateT = Math.max(e.stateT, 1);
  if ((s.look = (s.look ?? 0) - DT) > 0) return;
  s.look = w.fx.range(...SEEK.stay);
  s.side = -s.side;
  e.look = Math.atan2(s.at.y - e.y, s.at.x - e.x) + s.side * w.fx.range(0, 0.6);
}
function walk(w, e, s, before) {
  if (e.state === 'investigate') {
    if (e.goal && e.goal !== s.goal) {
      s.goal = e.goal;
      s.at = { x: e.goal.x, y: e.goal.y };
    }
    return;
  }
  if (e.state !== 'search') Object.assign(e, { state: 'search', stateT: 0, goal: null, path: null, jogging: false });
  else if (before !== 'search') {
    s.been.push({ x: e.x, y: e.y });
    e.stateT = w.fx.range(...SEEK.stay);
  }
  if (e.stateT > DT * 1.5) return;
  const q = nextSpot(w, e, s);
  if (!q) {
    s.been = [{ x: e.x, y: e.y }];
    e.stateT = w.fx.range(...SEEK.stay);
    return;
  }
  go(e, q.x, q.y, 'investigate', false);
  s.goal = e.goal;
  say(w, e, 'search', 0.35);
}
