
import { reviveTime } from '../../src/sim/combat.js';
import { downedMateNear } from '../../src/sim/player.js';
import { PLAYER_COLORS, colorOf } from '../../src/data/players.js';
import { project } from './fmarks.js';
import { headOf } from './fray.js';
import { seenFrom } from './fstack.js';
import { K } from './fkeys.js';
const NAME_FAR = 90;
const make = (cls, text = '') => Object.assign(document.createElement('div'), { className: cls, textContent: text });
const css = (c) => PLAYER_COLORS[colorOf(c)].css;
const STATE = ['', '倒地了', '死了', '撤離了'];
export function helpText(w) {
  const p = w.player;
  if (p.dead || p.result) return null;
  if (p.downed) {
    const left = Math.ceil(p.downed.t);
    return p.downed.revive > 0 ? { text: `隊友正在扶你起來　剩 ${left} 秒`, k: p.downed.revive } : { text: `你倒地了，${w.horde ? K('{fire}用手槍還擊，') : ''}等隊友來扶　剩 ${left} 秒`, k: 0 };
  }
  const mate = downedMateNear({ ...w, players: [p, ...(w.pals ?? [])] }, p);
  if (!mate) return null;
  const k = p.reviveFrac ?? 0;
  return k > 0 ? { text: `正在扶${mate.name}　不要動`, k } : { text: K`F　按住 ${Math.round(reviveTime(p))} 秒扶起${mate.name}（站著不動）`, k: 0 };
}
export function chaseCam(e, t, yaw, pitch, hit) {
  const at = { x: e.px + (e.x - e.px) * t, y: e.py + (e.y - e.py) * t, z: (e.downed || e.prone ? 0.5 : 1.5) + (e.hop ?? 0) + (e.lift ?? 0) };
  const c = Math.cos(pitch);
  const d = { x: -Math.cos(yaw) * c, y: -Math.sin(yaw) * c, z: -Math.sin(pitch) + 0.12 };
  const l = Math.hypot(d.x, d.y, d.z);
  const dir = { x: d.x / l, y: d.y / l, z: d.z / l };
  let far = 3.2;
  if (dir.z < 0) far = Math.min(far, (at.z - 0.25) / -dir.z);
  far = Math.max(0.3, Math.min(far, (hit(at, dir, far) ?? far) - 0.25));
  return [at.x + dir.x * far, at.z + dir.z * far, at.y + dir.y * far];
}
export const pingClass = (ms) => `ping${ms >= 200 ? ' bad' : ms >= 100 ? ' mid' : ''}`;
export class Pals {
  constructor(hud) {
    this.root = make('pals');
    this.names = make('names');
    this.team = make('team');
    this.down = make('down');
    this.bar = make('bar');
    this.bar.append(document.createElement('i'));
    this.downText = make('text');
    this.down.append(this.downText, this.bar);
    this.watch = make('spect');
    this.ping = make('ping');
    this.list = make('mates');
    this.team.append(this.ping, this.list);
    this.root.append(this.names, this.team, this.down, this.watch);
    this.root.hidden = true;
    hud.append(this.root);
    this.tags = new Map();
    this.last = {};
  }
  set(key, v, fn) {
    if (this.last[key] === v) return;
    this.last[key] = v;
    fn(v);
  }
  show(w, v = null) {
    this.set('on', Boolean(w), (on) => (this.root.hidden = !on));
    this.set('see', Boolean(w && v?.spect), (on) => document.body.classList.toggle('spect', on));
    this.set('laid', Boolean(w?.player.downed && !w.horde), (on) => document.body.classList.toggle('laid', on));
    if (!w) return;
    const p = w.player;
    const here = new Set();
    for (const e of w.pals) {
      if (e.dead || (v.spect && w.watch?.id === e.id)) continue;
      const o = seenFrom(w, { x: e.px + (e.x - e.px) * v.alpha, y: e.py + (e.y - e.py) * v.alpha, z: (e.downed ? 0.4 : headOf(e).z) + 0.42 }, v.seat ?? p);
      const d = Math.hypot(o.x - v.at.eye[0], o.y - v.at.eye[2]);
      const q = project(o, v.at);
      if (d > NAME_FAR || !q.front || q.x < -80 || q.x > v.at.w + 80 || q.y < -40 || q.y > v.at.h + 40) continue;
      here.add(e.id);
      let tag = this.tags.get(e.id);
      if (!tag) {
        tag = make('');
        this.names.append(tag);
        this.tags.set(e.id, tag);
      }
      const text = `${e.name}${e.downed ? '　倒地了' : ''}${d > 12 ? `　${Math.round(d)} 公尺` : ''}`;
      if (tag.textContent !== text) tag.textContent = text;
      tag.style.color = e.downed ? '#ff6a50' : css(e.color);
      tag.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -100%)`;
    }
    for (const [id, tag] of this.tags) if (!here.has(id)) {
      tag.remove();
      this.tags.delete(id);
    }
    const mates = (w.team ?? []).filter((m) => m.id !== p.id);
    this.set('team', mates.map((m) => `${m.name}|${m.color}|${Math.round(m.hp * 50)}|${m.state}|${w.pings?.get(m.id) ?? ''}`).join('\n'), () => {
      this.list.replaceChildren(...mates.map((m) => {
        const row = make(`mate s${m.state}`);
        const name = make('who', `${m.name}${STATE[m.state] ? `　${STATE[m.state]}` : ''}${w.horde && m.state === 2 ? '，下一回合回來' : ''}`);
        name.style.color = css(m.color);
        const ms = w.pings?.get(m.id);
        if (ms !== undefined) name.append(make(pingClass(ms), `${ms}`));
        const bar = make('bar');
        const fill = document.createElement('i');
        fill.style.width = `${m.state >= 2 ? 0 : m.hp * 100}%`;
        bar.append(fill);
        row.append(name, bar);
        return row;
      }));
    });
    const h = v.spect ? null : helpText(w);
    this.set('down', h ? h.text : '', (s) => {
      this.down.hidden = !s;
      this.downText.textContent = s;
    });
    if (h) {
      this.bar.hidden = !h.k;
      this.bar.firstChild.style.width = `${h.k * 100}%`;
    }
    this.set('hurt', Boolean(p.downed), (on) => this.down.classList.toggle('bad', on));
    this.set('spect', v.spect ? (w.watch ? K`正在看　${w.watch.name}${w.watch.down ? '（倒地了）' : ''}　生命 ${Math.ceil(w.watch.hp)}/${Math.round(w.watch.max)}\nA、D 換人　${w.horde ? '下一回合開始你就回來' : 'Esc 離開'}` : w.horde ? '下一回合開始你就回來' : '沒有隊友可以看了\nEsc 離開') : '', (s) => {
      this.watch.hidden = !s;
      this.watch.textContent = s;
    });
    const own = w.pings?.get(p.id) ?? v.rtt;
    const ms = own === null || own === undefined ? null : Math.round(own);
    this.set('ping', ms, () => {
      this.ping.textContent = `延遲 ${ms === null ? '…' : `${ms} 毫秒`}`;
      this.ping.className = pingClass(ms ?? 0);
    });
  }
}
