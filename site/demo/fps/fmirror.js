
import { applySnapshot } from '../../src/net/client.js';
import { movePlayer } from '../../src/sim/player.js';
import { moveCircle } from '../../src/sim/collision.js';
import { CROUCH, DOWNED, currentMelee } from '../../src/sim/combat.js';
import { PLAYER } from '../../src/config.js';
import { ENEMIES } from '../../src/data/enemies.js';
import { lineText } from '../../src/data/voices.js';
import { DT, NET } from './fdata.js';
import { between, liftAt } from './fstack.js';
import { collect, dress, dressHorde, dressPlayer, dressUp, ease, tuck, eyeOf, flinch, gunOf, personal, readyOf, recoil, shove, standUp, stepBody, stepHands, tally, throwAt, walking, throughStairs } from './fsim.js';
import { rayBody, rayWorld } from './fray.js';
import { cleanAttachments } from '../../src/data/attachments.js';
import { cleanBody, cleanEvent, cleanFlyer, cleanLaser, cleanPings, cleanSelf, packCmd, readFoe } from './fproto.js';
import { climbHunch } from './fzombie.js';
import { windUp } from './fthrow.js';
import { THROW_COOLDOWN, THROW_RANGE, THROW_SPEED, throwLanding, throwableOf } from '../../src/sim/throwables.js';
const r2 = (v) => Math.round(v * 100) / 100;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const heldUid = (p) => `${p.slot}:${(p.slot === 2 ? p.melee : p.weapons[p.slot])?.uid ?? ''}`;
const LATE = new Set(['hit', 'kill']);
const NOW = new Set(['extractOpen', 'extractClose', 'generatorStart', 'powerOn', 'join', 'leave', 'ping', 'downed', 'revived']);
function walkSelf(w, p, input) {
  if (p.dead || p.result) return;
  if (p.pinned && !p.downed) return void Object.assign(p, { vx: 0, vy: 0, moving: false, sprinting: false, aiming: false });
  walking(w, p, () => {
    const { x, y } = p;
    if (p.downed) {
      const l = Math.max(1, Math.hypot(input.moveX, input.moveY));
      p.vx = (input.moveX / l) * PLAYER.speedWalk * DOWNED.crawl;
      p.vy = (input.moveY / l) * PLAYER.speedWalk * DOWNED.crawl;
      moveCircle(w.map, p, p.vx * DT, p.vy * DT, p.radius);
    } else {
      p.aiming = input.aiming && !p.using;
      movePlayer(w, p, input, DT, Boolean(p.hooked));
    }
    p.moving = Math.hypot(p.x - x, p.y - y) / DT > 0.5;
  });
}
export class Mirror {
  constructor(w, seed, tune, send) {
    w.pve = true;
    this.w = w.zm ? dressHorde(w, seed, tune) : dressUp(w, seed, tune, null);
    this.send = send;
    w.net = this;
    w.pals = [];
    w.slip = { x: 0, y: 0, px: 0, py: 0 };
    this.wait = [];
    this.sent = [];
    this.shots = [];
    this.mags = new Map();
    this.guess = 0;
    this.quiet = 0;
    this.whoosh = 0;
    this.gate = 0;
    this.busy = -1;
    this.tossed = [];
    this.flung = 0;
    this.thuds = [];
    this.view = null;
    this.clock = 0;
    this.delay = NET.delay;
    this.from = new Map();
    this.ack = -1;
    this.ready = false;
  }
  receive(msg) {
    const { w } = this;
    const p = w.player;
    if (!Number.isInteger(msg.k)) return;
    if (this.view === null) {
      this.view = msg.k - this.delay;
      this.clock = msg.k;
    }
    this.clock += (msg.k - this.clock) * (Math.abs(msg.k - this.clock) > 20 ? 1 : 0.1);
    const keep = { throwables: w.throwables, smokes: w.smokes, lasers: w.lasers, fires: w.fires };
    const was = { x: p.x, y: p.y, px: p.px, py: p.py, lift: p.lift ?? 0, plift: p.plift ?? 0, eye: p.eye, peye: p.peye, hop: p.hop, phop: p.phop, leanOff: p.leanOff, pleanOff: p.pleanOff, fireCd: p.fireCd, bloom: p.bloom, held: heldUid(p), dead: p.dead, swing: p.swing };
    const { t, k, tm, me, rd, ga, pa, pu, pp, rc, mp, team, mates, wv, zm } = msg;
    const spits = w.zm?.spits ?? [];
    const gap = Math.max(DT, (tm ?? 0) - w.time);
    applySnapshot(w, { t, k, tm, me, rd, ga, pa, pu, pp, rc, mp, team, mates, wv, zm });
    Object.assign(w, keep);
    if (w.zm) w.zm.over = w.zm.state === 'over' ? { won: w.zm.overWon === 1, round: w.zm.round } : null;
    for (const s of w.zm?.spits ?? []) {
      const old = spits.find((q) => Math.hypot(q.x - s.x, q.y - s.y) < 2);
      if (old) Object.assign(s, { vx: (s.x - old.x0) / gap, vy: (s.y - old.y0) / gap });
      Object.assign(s, { x0: s.x, y0: s.y });
    }
    if (Array.isArray(msg.pg)) w.pings = cleanPings(msg.pg);
    this.align(msg, was);
    const late = [];
    for (const raw of Array.isArray(msg.fv) ? msg.fv.slice(0, 512) : []) {
      const ev = cleanEvent(raw, w);
      if (!ev) continue;
      if (NOW.has(ev.type) || (ev.type === 'hit' && ev.by === p.id) || (!LATE.has(ev.type) && (ev.to === p.id || ev.id === p.id || ev.by === p.id))) this.deliver(ev);
      else late.push(ev);
    }
    const pose = new Map();
    const es = Array.isArray(msg.e) ? msg.e.slice(0, 512) : [];
    for (const v of Array.isArray(msg.fz) ? msg.fz.slice(0, 512) : []) {
      const q = readFoe(v);
      if (!q) continue;
      es.push(q.o);
      pose.set(q.b.id, q.b);
    }
    for (const v of Array.isArray(msg.fe) ? msg.fe.slice(0, 512) : []) {
      const b = cleanBody(v);
      if (b) pose.set(b.id, b);
    }
    const fly = new Map();
    for (const v of Array.isArray(msg.ft) ? msg.ft.slice(0, 64) : []) {
      const g = cleanFlyer(v, w);
      if (g) fly.set(g.id, g);
    }
    const at = new Map();
    for (const o of es) if (o && [o.x, o.y, o.a].every(Number.isFinite)) at.set(o.i, o);
    this.wait.push({ k: msg.k, late, pose, at, e: es, c: msg.c, sm: msg.sm, fi: msg.fi, fly, fl: msg.fl });
    if (this.wait.length > 90) this.wait.splice(0, this.wait.length - 90);
  }
  align(msg, was) {
    const { w } = this;
    const p = w.player;
    const aq = msg.me?.aq;
    if (Number.isInteger(aq) && aq >= 0) this.ack = aq;
    const { ack } = this;
    this.sent = this.sent.filter((s) => s.q > ack).slice(-120);
    this.shots = this.shots.filter((s) => s.q > ack);
    if (msg.me?.inv) {
      this.mags = new Map(p.weapons.filter(Boolean).map((it) => [it.uid, it.mag]));
      this.ready = true;
    }
    if (w.zm) p.fireMul = p.perks?.includes('tap') ? 0.75 : 1;
    if (was.dead && !p.dead) {
      standUp(p);
      this.fresh = true;
      this.sent.length = 0;
      was = { ...was, x: p.x, y: p.y, px: p.x, py: p.y, peye: p.eye, phop: 0, pleanOff: 0, swing: null };
    }
    for (const it of p.weapons) if (it && this.mags.has(it.uid)) it.mag = Math.max(0, this.mags.get(it.uid) - this.shots.filter((s) => s.uid === it.uid).length);
    if (p.dead) {
      if (!was.dead) this.shots.length = this.guess = 0;
      Object.assign(p, { eye: was.eye, peye: was.peye, hop: was.hop, phop: was.phop, leanOff: was.leanOff, pleanOff: was.pleanOff });
      return;
    }
    const f = cleanSelf(msg.fm, w);
    const { swingT = -1, ...body } = f ?? {};
    if (f) Object.assign(p, body);
    const same = heldUid(p) === was.held;
    p.swing = same ? was.swing : null;
    const cm = currentMelee(p);
    if (!p.swing && cm && swingT >= 0 && this.whoosh <= 0) p.swing = { weapon: cm.inst.id, t: swingT + this.sent.length * DT, struck: true, def: cm.def };
    p.fireCd = same && this.shots.length ? was.fireCd : Math.max(0, p.fireCd - this.sent.length * DT);
    if (same) p.fireCd = Math.max(p.fireCd, this.gate);
    if (same && this.shots.length) p.bloom = was.bloom;
    p.reloadT = Math.max(0, p.reloadT - this.sent.length * DT);
    const { out } = w;
    w.out = [];
    if (w.wells) p.lift = liftAt(w, p.x, p.y);
    for (const s of this.sent) stepBody(w, p, s.c, walkSelf);
    w.out = out;
    const k = between(w, was, p);
    if (k) Object.assign(was, { x: was.x + k.x, y: was.y + k.y, px: was.px + k.x, py: was.py + k.y, plift: was.plift - k.z });
    p.plift = was.plift;
    const dx = was.x - p.x;
    const dy = was.y - p.y;
    p.px = was.px - dx;
    p.py = was.py - dy;
    p.peye = was.peye;
    p.phop = was.phop;
    p.pleanOff = was.pleanOff;
    if (Math.hypot(dx, dy) < 3 && this.fresh !== true) {
      w.slip.x += dx;
      w.slip.y += dy;
      w.slip.px += dx;
      w.slip.py += dy;
    } else {
      Object.assign(w.slip, { x: 0, y: 0, px: 0, py: 0 });
      Object.assign(p, { px: p.x, py: p.y });
    }
    this.fresh = false;
  }
  step(cmd) {
    const { w } = this;
    const p = w.player;
    p.px = p.x;
    p.py = p.y;
    p.plift = p.lift ?? 0;
    ease(w.slip, NET.smooth);
    if (p.dead || p.result) stepBody(w, p, cmd, walkSelf);
    else if (this.ready) this.act(cmd);
    this.play();
    this.flow();
    this.fly();
    shove(w, p);
    tuck(w, [p, ...w.pals]);
    for (const v of w.out) if (v.me === undefined) Object.assign(v, personal(v, p));
  }
  act(c) {
    const { w } = this;
    const p = w.player;
    p.was = { aim: p.aim, kick: p.kick, kickYaw: p.kickYaw, push: p.push };
    const raw = c;
    if (p.throwCd > 0) p.throwCd -= DT;
    c = windUp(w, p, c);
    if (c.throw) {
      p.throwCd = THROW_COOLDOWN;
      this.toss(c.throw);
    }
    stepBody(w, p, c, walkSelf);
    if (p.fireCd > 0) p.fireCd -= DT;
    if (this.gate > 0) this.gate -= DT;
    if (p.reloadT > 0) p.reloadT = Math.max(0, p.reloadT - DT);
    if (p.swing && (p.swing.t += DT) >= p.swing.def.windup + p.swing.def.recover) p.swing = null;
    p.bloom = Math.max(0, p.bloom - DT * 14);
    const shoot = this.canShoot(c);
    if (this.canSlash(c)) this.localSlash();
    stepHands(w, p, c);
    const q = this.send(packCmd({ ...raw, yaw: p.angle, pitch: p.pitch, kick: p.kick, kickYaw: p.kickYaw, view: Math.max(0, r2(this.view ?? 0)) }));
    if (q === null) return;
    this.sent.push({ q, c });
    if (c.reload || c.slot >= 0 || c.ammo || c.heal || c.throw || c.actions.length || c.jump) this.busy = q;
    if (shoot) this.localShot(q);
  }
  canShoot(c) {
    const { w } = this;
    const p = w.player;
    const ready = readyOf(p) && !p.pinned && (!p.downed || Boolean(w.zm));
    if (c.firePressed && ready) p.fireBuffer = 0.15;
    else if (p.fireBuffer > 0) p.fireBuffer -= DT;
    const cw = gunOf(p);
    if (!cw || !ready || p.sprinting || p.fireCd > 0 || p.reloadT > 0 || cw.inst.mag <= 0 || cw.def.launcher || this.busy > this.ack) return false;
    return p.fireBuffer > 0 || (c.fire && cw.def.auto);
  }
  canSlash(c) {
    const p = this.w.player;
    if (!currentMelee(p) || !readyOf(p) || p.downed || p.pinned || p.swing || p.fireCd > 0 || this.busy > this.ack) return false;
    return p.fireBuffer > 0 || c.fire;
  }
  localSlash() {
    const { w } = this;
    const p = w.player;
    const { inst, def } = currentMelee(p);
    p.fireBuffer = 0;
    p.fireCd = def.windup + def.recover;
    p.swing = { weapon: inst.id, t: 0, struck: true, def };
    p.using = null;
    this.whoosh++;
    this.quiet = 0;
    w.out.push(tally(w, personal({ type: 'swing', id: p.id, weapon: inst.id, x: p.x, y: p.y, angle: p.angle }, p)));
  }
  localShot(q) {
    const { w } = this;
    const p = w.player;
    const { inst, def } = gunOf(p);
    p.fireBuffer = 0;
    p.fireCd = (60 / def.rpm) * (p.fireMul ?? 1);
    this.gate = p.fireCd - 1.5 * DT;
    p.bloom = Math.min(12, p.bloom + def.recoil * (p.crouching ? CROUCH.recoil : 1));
    inst.mag--;
    p.using = null;
    this.shots.push({ q, uid: inst.uid });
    this.guess++;
    this.quiet = 0;
    recoil(w, p, inst.id);
    p.shotN++;
    const at = eyeOf(p);
    w.out.push(tally(w, personal({ type: 'shot', id: p.id, gun: inst.id, x: p.x, y: p.y, z: at.z, yaw: p.angle, sup: Boolean(def.sup), bow: def.type === 'bow', noise: def.noise }, p)));
  }
  toss(kind) {
    const { w } = this;
    const p = w.player;
    if (w.safehouse || !throwableOf(p, kind)) return;
    const d = Math.min(THROW_RANGE, Math.max(1, throwAt(p)));
    const [dx, dy] = [Math.cos(p.angle), Math.sin(p.angle)];
    const to = throwLanding(w, p.x, p.y, p.x + dx * d, p.y + dy * d);
    const at = { x: p.x, y: p.y, px: p.x, py: p.y, ox: p.x, oy: p.y };
    this.tossed.push({ id: -1 - w.tick * 10 - this.tossed.length, kind, owner: p.id, ...at, dx, dy, left: d, go: Math.hypot(to.x - p.x, to.y - p.y), t: 0, landed: false, hid: null });
    w.throwables = [...w.throwables, this.tossed.at(-1)];
    this.flung++;
    w.out.push(personal({ type: 'throw', id: p.id, x: p.x, y: p.y, kind }, p));
  }
  airborne(fly, prev) {
    const { player: p } = this.w;
    const out = [];
    const mine = [...fly.values()].filter((g) => g.owner === p.id && !g.shell);
    for (const g of mine) {
      if (this.tossed.some((q) => q.hid === g.id)) continue;
      const q = this.tossed.find((o) => o.hid === null && o.kind === g.kind);
      if (q) q.hid = g.id;
    }
    const lost = this.tossed.filter((q) => q.hid === null && q.t >= 2);
    this.flung = Math.max(0, this.flung - lost.length);
    this.tossed = this.tossed.filter((q) => (q.hid === null ? q.t < 2 : fly.has(q.hid)));
    for (const q of this.tossed) {
      const g = fly.get(q.hid);
      if (g?.landed && q.landed) Object.assign(q, { x: g.x, y: g.y });
    }
    for (const g of fly.values()) {
      if (this.tossed.some((q) => q.hid === g.id)) continue;
      const old = prev.get(g.id);
      out.push(old ? Object.assign(old, g, { x: old.x, y: old.y, px: old.px, py: old.py }) : { ...g });
    }
    return [...out, ...this.tossed];
  }
  drift(next, f) {
    const { w } = this;
    for (const g of w.throwables) {
      if (this.tossed.includes(g)) {
        g.px = g.x;
        g.py = g.y;
        g.t += DT;
        if (g.landed) continue;
        const step = Math.min(THROW_SPEED * DT, g.go);
        Object.assign(g, { x: g.x + g.dx * step, y: g.y + g.dy * step, left: g.left - step, go: g.go - step });
        if (g.go > 1e-6) continue;
        g.landed = true;
        this.thuds.push({ x: g.x, y: g.y });
        if (this.thuds.length > 8) this.thuds.shift();
        w.out.push({ type: 'land', x: g.x, y: g.y, kind: g.kind });
        continue;
      }
      const a = this.now?.fly.get(g.id);
      if (!a) continue;
      const b = next?.fly.get(g.id) ?? a;
      Object.assign(g, { px: g.x, py: g.y, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, left: a.left + (b.left - a.left) * f, t: a.t + (b.t - a.t) * f });
    }
  }
  deliver(ev) {
    const { w } = this;
    const p = w.player;
    const e = w.byId.get(ev.id);
    if (ev.type === 'fly') {
      const { x, y, z } = ev;
      w.flying.push({ ...ev, px: x, py: y, pz: z, gone: 0 });
      return;
    }
    if (ev.type === 'shot' && ev.id === p.id) {
      if (this.guess > 0) return void this.guess--;
      if (p.gun) recoil(w, p, ev.gun);
    }
    if (ev.type === 'throw' && ev.id === p.id && this.flung > 0) return void this.flung--;
    if (ev.type === 'land') {
      const i = this.thuds.findIndex((q) => Math.hypot(q.x - ev.x, q.y - ev.y) < 1.5);
      if (i >= 0) return void this.thuds.splice(i, 1);
    }
    if (ev.type === 'swing' && ev.id === p.id && this.whoosh > 0) return void this.whoosh--;
    if (ev.type === 'kill') {
      if (ev.id === p.id) return;
      if (w.tune.gore === 0) ev.gone = [];
    }
    if (ev.type === 'zsummon' && e) e.castAt = w.time;
    if (ev.type === 'throw' && e) Object.assign(e, { threwAt: w.time, threw: ev.kind });
    if (ev.type === 'zscream' && e) e.screamAt = w.time;
    if (ev.type === 'notice' && w.zm) ev.text = ev.text.replaceAll('按 E', '按 F');
    if (ev.type === 'say') Object.assign(ev, { text: lineText(ev.kind, ev.line, ev.v, Boolean(e?.beast)), beast: Boolean(e?.beast) });
    if (e?.hitN !== undefined) {
      if (ev.type === 'shot' && e !== p) e.shotN++;
      else if (ev.type === 'hit') flinch(e, ev.d, { damage: ev.dmg, headshot: ev.head, bounced: ev.bounced });
      else if (ev.type === 'lunge') e.lunge = 0;
      else if (ev.type === 'reload') Object.assign(e, { reloadDur: ev.dur, reloadEmpty: ev.empty, feedN: ev.n, press: ev.press });
    }
    const v = personal(ev, p);
    if (v) w.out.push(tally(w, v));
  }
  play() {
    if (this.view === null) return;
    const { w } = this;
    const all = [...w.enemies, ...w.pals];
    for (const e of all) Object.assign(e, { wx: e.x, wy: e.y, wa: e.angle });
    this.clock++;
    const off = this.clock - this.delay - this.view;
    if (Math.abs(off) > 40) this.view += off;
    else this.view += 1 + Math.max(-0.25, Math.min(0.5, off * 0.06));
    while (this.wait.length && this.wait[0].k <= this.view) this.show(this.wait.shift());
    const next = this.wait[0];
    if (!next && this.now) this.delay = Math.min(NET.delayMax, this.delay + 0.1);
    else this.delay = Math.max(NET.delay, this.delay - 0.002);
    const f = next && this.now ? Math.max(0, Math.min(1, (this.view - this.now.k) / Math.max(1, next.k - this.now.k))) : 0;
    this.drift(next, f);
    for (const e of [...w.enemies, ...w.pals]) {
      const a = this.now?.at.get(e.id);
      if (a) {
        const b = next?.at.get(e.id) ?? a;
        const k = between(w, a, b);
        const [dx, dy] = [b.x - a.x - (k?.x ?? 0), b.y - a.y - (k?.y ?? 0)];
        const go = Math.hypot(dx, dy) < 6 ? f : 0;
        e.x = a.x + dx * go;
        e.y = a.y + dy * go;
        e.angle = a.a + wrap(b.a - a.a) * go;
      }
      let lift = e.lift ?? 0;
      const k = e.wx === undefined ? null : between(w, { x: e.wx, y: e.wy }, e);
      if (k) {
        e.wx += k.x;
        e.wy += k.y;
        lift -= k.z;
      }
      const jump = e.wx === undefined || Math.hypot(e.x - e.wx, e.y - e.wy) > 4;
      e.px = jump ? e.x : e.wx;
      e.py = jump ? e.y : e.wy;
      if (w.wells) e.lift = liftAt(w, e.x, e.y, jump ? 0 : lift);
      e.plift = jump ? e.lift ?? 0 : lift;
      e.pangle = jump ? e.angle : e.wa;
      this.follow(e, jump);
    }
    if (this.guess > 0 && !this.shots.length && ++this.quiet > 45) this.guess = 0;
    if (this.whoosh > 0 && !this.w.player.swing && ++this.quiet > 45) this.whoosh = 0;
  }
  follow(e, jump) {
    e.pwalk = e.walk;
    if (e.dead) {
      e.deadT += DT;
      e.hot = false;
      return;
    }
    const m = jump ? 0 : Math.hypot(e.x - e.px, e.y - e.py);
    e.pace = m / DT;
    e.walk += m;
    if (e.lunge !== null && (e.lunge += DT) > 1) e.lunge = null;
    if (e.reloadT > 0) e.reloadT = Math.max(0, e.reloadT - DT);
    if (e.swing) e.swing.t += DT;
    if (e.using) e.using.t = Math.min(e.using.total, e.using.t + DT);
    if (e.windup) e.windup[e.windup.out < 0 ? 't' : 'out'] += DT;
    if (e.show) e.show.t = Math.min(e.show.len, e.show.t + DT);
    if (!e.horde) return;
    const { climbK, lift = 0 } = e.hz ?? {};
    e.lift = (e.lift ?? 0) + (lift - (e.lift ?? 0)) * (1 - Math.exp(-20 * DT));
    if (climbK !== null && climbK !== undefined) {
      e.climbK += (climbK - e.climbK) * (1 - Math.exp(-20 * DT));
      if (e.type !== 'crawler') e.hunch = climbHunch(e.type, e.climbK);
    }
    if (e.act) e.act[1] += DT;
  }
  flow() {
    const { zm } = this.w;
    if (!zm) return;
    for (const s of zm.spits) {
      s.x += (s.vx ?? 0) * DT;
      s.y += (s.vy ?? 0) * DT;
    }
    for (const m of zm.ot?.marks ?? []) m.t = Math.min(m.dur, m.t + DT);
    if (zm.box?.roll) zm.box.roll.t += DT;
  }
  show(s) {
    const { w } = this;
    const { player: p, tick, time, watch, team, mates } = w;
    const prev = new Map(w.throwables.map((g) => [g.id, g]));
    const { pullId, pull } = w.raid;
    applySnapshot(w, { t: 's', k: tick, tm: time, e: s.e, c: s.c, sm: s.sm, fi: s.fi });
    w.lasers = (Array.isArray(s.fl) ? s.fl.slice(0, 16) : []).map((v) => cleanLaser(v, w)).filter(Boolean);
    w.throwables = this.airborne(s.fly, prev);
    Object.assign(w, { watch, team, mates });
    Object.assign(w.raid, { pullId, pull });
    this.now = s;
    collect(w);
    w.pals = w.entities.filter((e) => e.kind === 'player' && e !== p);
    for (const e of w.pals) if (e.eye === undefined) dressPlayer(e);
    for (const e of [...w.enemies, ...w.pals]) {
      const b = s.pose.get(e.id);
      if (!b) continue;
      const first = !e.death;
      if (e.gun) e.gun.att = cleanAttachments(b.att, e.gun.id) ?? null;
      Object.assign(e, { windup: b.windup, prone: b.prone, down: b.down, hot: e.kind === 'player' ? !b.down || b.hot : b.hot, lamp: b.lamp, crouching: b.crouching, leanOff: b.leanOff, hop: b.hop, reloadT: b.reloadT, reloadDur: b.reloadDur, reloadEmpty: b.reloadEmpty, heed: b.heed, using: b.using, show: b.show, helping: b.helping && e.kind === 'player' && !e.dead && !e.downed });
      if (e.horde) {
        const { zstate, win, climbK, act } = b.horde;
        if (climbK === null || !(e.climbK >= 0)) e.climbK = climbK;
        Object.assign(e, { hz: b.horde, zstate, win, act, aflame: Boolean(ENEMIES[e.type].fireImmune) });
      }
      if (!e.dead && e.death) standUp(e);
      if (e.dead && first) {
        e.death = { ...(b.death ?? { type: 'back', yaw: e.angle, from: e.angle, side: 1, part: 'torso', gone: [] }) };
        if (w.tune.gore === 0) e.death.gone = [];
        e.deadT = b.deadT ?? 5;
      }
    }
    for (const ev of s.late) this.deliver(ev);
  }
  fly() {
    const { w } = this;
    const folk = [...w.enemies, ...w.pals];
    w.flying = w.flying.filter((b) => {
      b.px = b.x;
      b.py = b.y;
      b.pz = b.z;
      const len = Math.min(b.speed * DT, b.left);
      const wall = rayWorld(w, b, b.d, len, 'bullet');
      const far = wall?.t ?? len;
      let t = far;
      for (const e of folk) {
        if (e.dead || e.id === b.by || Math.abs(e.x - b.x) > len + 2 || Math.abs(e.y - b.y) > len + 2) continue;
        t = rayBody(e, b, b.d, t)?.t ?? t;
      }
      b.x += b.d.x * t;
      b.y += b.d.y * t;
      b.z += b.d.z * t;
      b.gone += t;
      b.left -= t;
      if (wall?.gate && t === far) {
        throughStairs(b, wall.gate);
        return b.left > 0.01;
      }
      return t >= len && b.left > 0.01;
    });
    if (w.flying.length > 400) w.flying.splice(0, w.flying.length - 400);
  }
}
export { dress };
