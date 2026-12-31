
import { ROOM } from './fdata.js';
import { Broker, Peer, newCode, roomId } from './frtc.js';
export const INNER = '100000';
const makeWorker = () => new Worker(new URL('./fworker.js', import.meta.url), { type: 'module' });
export class Room {
  constructor({ name = '', make = makeWorker, ...opt } = {}) {
    this.name = name;
    this.opt = opt;
    this.make = make;
    this.code = '';
    this.online = false;
    this.peers = new Set();
    this.links = new Map();
    this.next = 1;
    this.stopped = false;
    this.onChange = null;
    this.onStop = null;
  }
  async start() {
    for (let i = 0; !this.code; i++) {
      const code = newCode();
      const broker = new Broker(roomId(code), { ...this.opt, keep: true });
      try {
        await broker.start();
      } catch (why) {
        broker.stop();
        if (why === 'taken' && i < 5) continue;
        throw 'down';
      }
      Object.assign(this, { code, broker, online: true });
    }
    this.broker.onState = (on) => {
      this.online = on;
      this.onChange?.();
    };
    this.broker.onMessage = (m) => this.heard(m);
    try {
      await this.boot();
    } catch {
      this.stop();
      throw 'game';
    }
  }
  boot() {
    return new Promise((resolve, reject) => {
      this.worker = this.make();
      this.worker.onerror = () => {
        reject();
        this.crash();
      };
      this.worker.onmessage = ({ data: m }) => {
        const l = this.links.get(m.id);
        if (m.k === 'send') l?.send(m.text);
        else if (m.k === 'close') l?.close();
        else if (m.k === 'beat') this.beat();
        else if (m.k === 'ready') resolve();
        else if (m.k === 'stopped') this.crash();
      };
      this.worker.postMessage({ k: 'start', opt: { seed: 1 + (crypto.getRandomValues(new Uint32Array(1))[0] >>> 1), code: INNER, name: this.name || '朋友的房間', hostKey: null } });
    });
  }
  crash() {
    if (this.stopped) return;
    this.stop();
    this.onStop?.();
  }
  attach(link) {
    const id = this.next++;
    this.links.set(id, link);
    this.worker.postMessage({ k: 'open', id });
    link.onmessage = (m) => this.worker.postMessage({ k: 'msg', id, text: m.data });
    link.onclose = () => {
      this.links.delete(id);
      this.worker.postMessage({ k: 'close', id });
      this.onChange?.();
    };
    this.onChange?.();
    return id;
  }
  open() {
    const pair = [0, 1].map(() => ({ readyState: 0, onopen: null, onmessage: null, onclose: null, onerror: null }));
    pair.forEach((me, i) => {
      const you = pair[1 - i];
      me.send = (data) => me.readyState === 1 && queueMicrotask(() => you.onmessage?.({ data }));
      me.close = () => {
        if (me.readyState > 1) return;
        me.readyState = you.readyState = 3;
        queueMicrotask(() => {
          me.onclose?.();
          you.onclose?.();
        });
      };
    });
    const [mine, game] = pair;
    game.own = true;
    queueMicrotask(() => {
      if (this.stopped || mine.readyState) return mine.close();
      mine.readyState = game.readyState = 1;
      this.attach(game);
      mine.onopen?.();
    });
    return mine;
  }
  heard(m) {
    const c = m.payload?.connectionId;
    if (typeof c !== 'string' || c.length > 40 || !['OFFER', 'CANDIDATE'].includes(m.type)) return;
    let peer = [...this.peers].find((p) => p.to === m.src && p.conn === c);
    if (!peer) {
      if (m.type !== 'OFFER' || this.peers.size >= ROOM.peers) return;
      peer = new Peer(this.broker, m.src, c, { ...this.opt, max: ROOM.maxIn });
      this.peers.add(peer);
      peer.onLink = (link) => this.attach(link);
      peer.onGone = () => {
        this.peers.delete(peer);
        this.onChange?.();
      };
    } else if (m.type === 'OFFER') return;
    peer.take(m);
  }
  beat() {
    this.broker.beat();
    const now = performance.now();
    for (const p of [...this.peers]) p.beat();
    for (const [id, l] of this.links) {
      const p = l.own ? null : [...this.peers].find((q) => q.links.has(l));
      if (l.own || (p && now - p.heard < ROOM.beat * 2500)) this.worker.postMessage({ k: 'alive', id });
    }
  }
  get friends() {
    return [...this.peers].filter((p) => p.ready).length;
  }
  stop(now = false) {
    if (this.stopped) return;
    this.stopped = true;
    if (now) for (const l of this.links.values()) if (!l.own) l.send('{"t":"end","reason":"host"}');
    this.worker?.postMessage({ k: 'stop' });
    this.broker?.stop();
    setTimeout(() => {
      for (const l of [...this.links.values()]) l.close();
      for (const p of [...this.peers]) p.die('bye');
      this.worker?.terminate?.();
    }, now ? 0 : 500);
    this.onChange?.();
  }
}
export const makeInvite = (code) => `${location.origin}${location.pathname}#room=${code}`;
