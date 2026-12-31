
import { DROP_NAMES } from '../../src/data/asylum.js';
import { ITEMS, WEAPONS } from '../../src/data/items.js';
import { zombiesLeft } from '../../src/sim/zombies.js';
import { ZOMB } from './fdata.js';
import { soon } from './fzombie.js';
const NS = 'http://www.w3.org/2000/svg';
const nameOf = (id) => ITEMS[id]?.name ?? WEAPONS[id]?.name ?? '';
const MACHINE = { zpower: () => '發電機', zperk: () => '能力飲料機', zpap: () => '強化台', ztrap: () => '陷阱', zturret: (t) => (t.tkind === 'flame' ? '火焰塔' : '機槍塔'), zbuy: (t) => nameOf(t.weapon) };
export function zombiePrompt(t) {
  if (soon(t)) return `${MACHINE[t.kind](t)}：還沒開放`;
  if (t.kind === 'zwindow') return t.boards < 6 ? `按住 F　修窗戶（${t.boards}/6 片木板）` : '';
  if (t.kind === 'zbuy') return t.has ? `F　補子彈：${nameOf(t.weapon)}（${t.price} 分）` : `F　買 ${nameOf(t.weapon)}（${t.price} 分）`;
  if (t.kind === 'zdoor') return `F　打開門，往${t.area}（${t.price} 分）`;
  if (t.kind === 'zammo') return !t.weapon ? '彈藥箱：手上要拿著槍' : t.used ? '彈藥箱：這一回合用過了' : `F　彈藥箱：補滿 ${nameOf(t.weapon)}（${t.price} 分，每回合一次）`;
  if (t.kind === 'zbox') {
    if (!t.rolling) return `F　神秘箱：隨機一把槍（${t.price} 分）`;
    if (!t.mine) return '神秘箱：別人在抽';
    return t.ready && t.weapon ? `F　拿 ${nameOf(t.weapon)}` : '神秘箱轉動中…';
  }
  return '';
}
export function zombieToast(e) {
  if (e.type === 'zround') return [e.dogs ? `第 ${e.round} 回合：野狗！` : `第 ${e.round} 回合`, 'bad', 3];
  if (e.type === 'zroundEnd') return [`第 ${e.round} 回合結束`, '', 2.5];
  if (e.type === 'zdoor') return [e.area ? `門打開了：${e.area}` : '門打開了', 'warn', 2.5];
  if (e.type === 'zpickup' && DROP_NAMES[e.kind]) return [`${DROP_NAMES[e.kind]}！`, 'good', 2.5];
  if (!e.me) return null;
  if (e.type === 'zammo') return [`${nameOf(e.weapon)}：子彈補滿了`, '', 2];
  if (e.type === 'zgun') return [`拿到 ${nameOf(e.weapon)}`, 'good', 2];
  return null;
}
export function roundText(w) {
  const { zm } = w;
  if (zm.state === 'pre') return `${Math.ceil(zm.timer)} 秒後第 1 回合`;
  if (zm.state === 'break') return `第 ${zm.round + 1} 回合　${Math.ceil(zm.timer)} 秒後開始`;
  return zm.state === 'over' ? `結束：第 ${zm.round} 回合` : `第 ${zm.round} 回合　剩 ${zombiesLeft(w)} 隻`;
}
export const powerText = (zm) => [zm.insta > 0 ? `一擊必殺 ${Math.ceil(zm.insta)} 秒` : '', zm.double > 0 ? `雙倍分數 ${Math.ceil(zm.double)} 秒` : ''].filter(Boolean).join('　');
export function behind(w, yaw, fov) {
  const p = w.player;
  const slots = new Map();
  if (p.dead) return [];
  for (const e of w.enemies) {
    if (e.dead || (e.zstate !== 'in' && e.zstate !== undefined)) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d > ZOMB.near) continue;
    const q = Math.atan2(e.y - p.y, e.x - p.x) - yaw;
    const a = Math.atan2(Math.sin(q), Math.cos(q));
    if (Math.abs(a) < (fov * Math.PI) / 360) continue;
    const k = 1 - Math.max(0, d - 1) / (ZOMB.near - 1);
    const slot = Math.round(a / (Math.PI / 6));
    if (!(slots.get(slot)?.k >= k)) slots.set(slot, { a, k });
  }
  return [...slots.values()].sort((x, y) => y.k - x.k).slice(0, ZOMB.marks);
}
const el = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
export class ZombieHud {
  constructor(box, svg) {
    this.box = box;
    this.power = el('div', 'power');
    this.list = el('div', 'list');
    this.pop = el('div', 'pop');
    box.append(this.power, this.list, this.pop);
    const at = (d, r) => `${(Math.sin((d * Math.PI) / 180) * r).toFixed(1)} ${(-Math.cos((d * Math.PI) / 180) * r).toFixed(1)}`;
    this.pool = Array.from({ length: ZOMB.marks }, () => {
      const g = document.createElementNS(NS, 'path');
      g.setAttribute('d', `M ${at(-13, 172)} A 172 172 0 0 1 ${at(13, 172)} L ${at(4, 186)} L ${at(0, 204)} L ${at(-4, 186)} Z`);
      svg.append(g);
      return g;
    });
    this.reset();
  }
  reset() {
    this.gain = 0;
    this.gainT = 0;
    this.last = '';
    this.shown = '';
    this.pop.textContent = '';
  }
  onEvent(e) {
    if (e.type !== 'zpts' || !e.me || !e.n) return;
    this.gain = (this.gainT > 0 && Math.sign(this.gain) === Math.sign(e.n) ? this.gain : 0) + e.n;
    this.gainT = 1.2;
  }
  update(w, yaw, fov, dt) {
    const on = Boolean(w.horde);
    if (this.box.hidden === on) {
      this.box.hidden = !on;
      this.box.parentElement.classList.toggle('zombies', on);
    }
    const marks = on ? behind(w, yaw, fov) : [];
    this.pool.forEach((g, i) => {
      const m = marks[i];
      g.style.display = m ? '' : 'none';
      if (!m) return;
      g.setAttribute('transform', `rotate(${((m.a * 180) / Math.PI).toFixed(1)}) scale(${(0.8 + m.k * 0.35).toFixed(2)})`);
      g.style.opacity = (0.25 + m.k * 0.75).toFixed(2);
    });
    if (!on) return;
    const power = powerText(w.zm);
    if (this.power.textContent !== power) this.power.textContent = power;
    const rows = w.players.map((q) => [q.id === w.player.id, q.name, q.pts ?? 0, q.zkills ?? 0]);
    const key = JSON.stringify(rows);
    if (key !== this.last) {
      this.last = key;
      this.list.replaceChildren(...rows.map(([me, name, pts, kills]) => {
        const row = el('div', me ? 'me' : '');
        if (rows.length > 1) row.append(el('span', '', name));
        row.append(el('b', '', pts.toLocaleString()), el('i', '', ' 分'), el('em', '', `打倒 ${kills}`));
        return row;
      }));
    }
    this.gainT = Math.max(0, this.gainT - dt);
    const pop = this.gainT > 0 ? `${this.gain > 0 ? '+' : '−'}${Math.abs(this.gain)}` : '';
    if (pop !== this.shown) {
      this.shown = pop;
      this.pop.textContent = pop;
      this.pop.className = `pop${this.gain < 0 ? ' less' : ''}`;
    }
  }
}
export class ZombieShow {
  reset(w) {
    if (!w?.horde) return;
    w.tearing = new Set();
    w.bears = [];
  }
  onEvent(e, w) {
    if (e.type === 'zbox' && e.leave) w.bears.push({ x: e.x, y: e.y, t: 0 });
  }
  update(w, dt) {
    if (!w?.horde) return;
    w.tearing.clear();
    for (const e of w.enemies) if (!e.dead && e.zstate === 'tear' && !e.bite) w.tearing.add(e.win);
    for (const b of w.bears) b.t += dt;
    if (w.bears.length && w.bears[0].t > ZOMB.bear) w.bears.shift();
  }
}
