
import { DROP_NAMES, FLAME_FIX, FLAME_FUEL, PERKS, TRAP, TRAPS, TURRET_FIX, TURRET_MAX_LV } from '../../src/data/asylum.js';
import { ITEMS, WEAPONS } from '../../src/data/items.js';
import { SPECIALS } from '../../src/data/specials.js';
import { PAP, papText } from '../../src/sim/stats.js';
import { zombiesLeft } from '../../src/sim/zombies.js';
import { ZOMB } from './fdata.js';
import { soon } from './fzombie.js';
const NS = 'http://www.w3.org/2000/svg';
const nameOf = (id) => ITEMS[id]?.name ?? WEAPONS[id]?.name ?? '';
const TRAP_NAME = { shock: '電網', fire: '火牆' };
const tower = (t) => (t.tkind === 'flame' || t.flame ? '火焰塔' : '機槍塔');
export function zombiePrompt(t, w) {
  const { zm, player: p } = w ?? {};
  if (soon(t)) return `${nameOf(t.weapon)}：還沒開放`;
  const noPower = (name) => `${name}：沒有電（${zm?.dark > 0 ? `停電中，還要撐 ${zm.dark} 回合` : '先去停屍間開發電機'}）`;
  if (t.kind === 'zpower') return t.on ? '發電機運轉中' : zm?.dark > 0 ? `停電中：發電機修不好（還要撐 ${zm.dark} 回合）` : 'F　開啟發電機（能力飲料機要有電才能用）';
  if (t.kind === 'zperk') {
    const k = PERKS[t.perk];
    return t.has ? `已經喝過${k.name}了` : !t.power ? noPower(k.name) : `F　喝${k.name}（${t.price} 分）：${k.desc}`;
  }
  if (t.kind === 'zpap') {
    const lv = t.level ?? 0;
    return !t.power ? noPower('強化台') : !t.weapon ? '強化台：手上要拿著槍' : t.done ? '這把已經強化到最高了（兩次）' : `F　${lv ? '再強化一次' : '強化'} ${nameOf(t.weapon)}（${t.price} 分）：${papText(lv + 1)}`;
  }
  if (t.kind === 'ztrap') {
    const name = TRAP_NAME[t.trap] ?? '陷阱';
    return !t.open ? `${name}：門還沒打開` : !t.power ? noPower(name) : t.left > 0 ? `${name}開著（剩 ${Math.ceil(t.left)} 秒）`
      : t.cool > 0 ? `${name}冷卻中（${Math.ceil(t.cool)} 秒後可以再開）` : `F　開${name}（${t.price} 分）：門口的殭屍走過去會一直扣血，開 ${TRAP.dur} 秒（人走過去也會受傷）`;
  }
  if (t.kind === 'zturret') {
    const name = tower(t);
    return t.has ? `身上已經帶著一座${p?.zturret === 2 ? '火焰塔' : '機槍塔'}了（按 B 放在面前）` : t.placed ? `你已經有一座${name}了（站在旁邊按 B 收回、按 F 升級；壞了按 F 修理）`
      : t.tkind === 'flame' ? `F　買火焰塔（${t.price} 分）：按 B 放在面前，噴火燒附近的殭屍\n站在旁邊按 F 升級（最高 Lv${TURRET_MAX_LV}）；燃料用完按 F 加（${FLAME_FUEL} 分），壞了按 F 修理（${FLAME_FIX} 分）`
        : `F　買機槍塔（${t.price} 分）：按 B 放在面前，自動打附近的殭屍\n站在旁邊按 F 升級（最高 Lv${TURRET_MAX_LV}）；會被殭屍打壞，壞了按 F 修理（${TURRET_FIX} 分）`;
  }
  if (t.kind === 'zfix' || t.kind === 'zfuel' || t.kind === 'zup') {
    const who = !w || t.owner === p?.id ? '' : `（${w.byId?.get(t.owner)?.name ?? '隊友'} 的）`;
    return t.kind === 'zfuel' ? `F　幫火焰塔${who}加燃料（${t.price} 分）　燃料還有 ${Math.round((t.fuel ?? 0) * 100)}%`
      : t.kind === 'zup' ? `F　升級${tower(t)}${who}：Lv${t.level} → Lv${t.level + 1}（${t.price} 分）　轉得更快、${t.tkind === 'flame' ? '噴得更快' : '射得更快'}、傷害更高`
        : `F　修理${tower(t)}${who}（${t.price} 分）`;
  }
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
export const stuckText = (p) => (p.dead || p.downed ? '' : p.pinned ? '被纏人屍抓住了！不能動、不能開槍：等隊友把牠打死' : p.hooked ? '被勾人屍勾住了！不能走：打牠（打夠痛就會鬆開）' : '');
export function zombieToast(e, w) {
  const who = () => w?.byId?.get(e.id)?.name ?? '隊友';
  if (e.type === 'zround') {
    const S = SPECIALS[e.sp];
    if (S) return [`第 ${e.round} 回合：${S.name}！\n${S.hint.replaceAll('按 E', '按 F')}`, 'bad', 5];
    return [e.dogs ? `第 ${e.round} 回合：野狗！` : `第 ${e.round} 回合`, 'bad', 3];
  }
  if (e.type === 'zpower') return [e.back ? (e.on ? '電來了！燈亮了，能力飲料機、強化台、陷阱又可以用了' : '停電結束了：發電機可以開了') : '發電機開了：能力飲料機可以用了', 'good', 3.5];
  if (e.type === 'zpowerOff') return [`停電了！連 ${SPECIALS.blackout.rounds} 回合都沒有電（發電機修不好）`, 'bad', 4];
  if (e.type === 'ztrap') return e.on ? [`${TRAP_NAME[TRAPS[e.i]?.kind] ?? '陷阱'}開了（${TRAP.dur} 秒）`, 'warn', 2.5] : null;
  if (e.type === 'zgrab') return e.me ? ['被纏人屍抓住了！等隊友把牠打死', 'bad', 3] : [`${who()}被纏人屍抓住了！快去把牠打死`, 'bad', 3];
  if (e.type === 'zhook') return e.me ? null : [`${who()}被勾人屍勾走了！快打那隻勾人屍`, 'bad', 3];
  if (e.type === 'zroundEnd' && e.sp === 'horde') return [`撐過去了！殭屍退回霧裡（第 ${e.round} 回合結束）`, 'good', 3.5];
  if (e.type === 'zroundEnd') return [`第 ${e.round} 回合結束`, '', 2.5];
  if (e.type === 'zdoor') return [e.area ? `門打開了：${e.area}` : '門打開了', 'warn', 2.5];
  if (e.type === 'zpickup' && DROP_NAMES[e.kind]) return [`${DROP_NAMES[e.kind]}！`, 'good', 2.5];
  if (!e.me) return null;
  if (e.type === 'zammo') return [`${nameOf(e.weapon)}：子彈補滿了`, '', 2];
  if (e.type === 'zperk' && PERKS[e.perk]) return [`喝了${PERKS[e.perk].name}：${PERKS[e.perk].desc}`, 'good', 3];
  if (e.type === 'zpap') return [`${nameOf(e.weapon)}${PAP[(e.level ?? 1) - 1]?.name ?? ''}好了：${papText(e.level)}`, 'good', 4];
  if (e.type === 'zturret') return [e.flame ? '火焰塔放好了：會噴火燒附近的殭屍（燃料用完按 F 加）' : '機槍塔放好了：會一直打，被殭屍打壞了按 F 修理', 'good', 3];
  if (e.type === 'zturretBreak') return [`你的${tower(e)}被打壞了！走過去按 F 修理（${e.flame ? FLAME_FIX : TURRET_FIX} 分）`, 'bad', 3.5];
  if (e.type === 'zfuelOut') return [`火焰塔沒有燃料了！走過去按 F 加（${FLAME_FUEL} 分）`, 'warn', 3];
  if (e.type === 'zturretFix') return [e.fuel ? '燃料加滿了' : '修好了', 'good', 2];
  if (e.type === 'zturretUp') return [`${tower(e)}升到 Lv${e.level}${e.level >= TURRET_MAX_LV ? '（最高了）' : ''}`, 'good', 2.5];
  if (e.type === 'zgun') return [`拿到 ${nameOf(e.weapon)}`, 'good', 2];
  return null;
}
export function roundText(w) {
  const { zm } = w;
  if (zm.state === 'pre') return `${Math.ceil(zm.timer)} 秒後第 1 回合`;
  if (zm.state === 'break') return `第 ${zm.round + 1} 回合　${Math.ceil(zm.timer)} 秒後開始`;
  if (zm.state === 'active' && zm.sp === 'horde') return `第 ${zm.round} 回合：屍潮　撐過 ${Math.ceil(zm.hordeT)} 秒`;
  if (zm.state === 'active' && SPECIALS[zm.sp]) return `第 ${zm.round} 回合：${SPECIALS[zm.sp].name.replace('回合', '')}　剩 ${zombiesLeft(w)} 隻`;
  return zm.state === 'over' ? `結束：第 ${zm.round} 回合` : `第 ${zm.round} 回合　剩 ${zombiesLeft(w)} 隻`;
}
export const powerText = (zm) => [zm.dark > 0 ? `停電：還要撐 ${zm.dark} 回合` : '', zm.insta > 0 ? `一擊必殺 ${Math.ceil(zm.insta)} 秒` : '', zm.double > 0 ? `雙倍分數 ${Math.ceil(zm.double)} 秒` : ''].filter(Boolean).join('　');
export function behind(w, yaw, fov) {
  const p = w.player;
  const slots = new Map();
  if (p.dead) return [];
  for (const e of w.enemies) {
    if (e.dead || (e.zstate !== 'in' && e.zstate !== undefined)) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d > (e.cloaked ? ZOMB.ghost[1][0] : ZOMB.near)) continue;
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
    this.perks = el('div', 'perks');
    this.tower = el('div', 'tower');
    box.append(this.power, this.list, this.perks, this.tower, this.pop);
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
    const cups = (w.player.perks ?? []).filter((k) => PERKS[k]);
    if (this.cups !== cups.join()) {
      this.cups = cups.join();
      this.perks.replaceChildren(...cups.map((k) => {
        const b = el('span', '', PERKS[k].name);
        b.style.background = PERKS[k].color;
        return b;
      }));
    }
    const has = w.player.zturret ? `身上有一座${w.player.zturret === 2 ? '火焰塔' : '機槍塔'}：按 B 放在面前` : '';
    if (this.tower.textContent !== has) this.tower.textContent = has;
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
