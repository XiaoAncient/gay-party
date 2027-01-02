
import { ENEMIES } from '../../src/data/enemies.js';
import { RANGE_ARMORS } from '../../src/sim/profile.js';
import { clearBag, clearEnemies, giveAmmoForGuns, giveItem, healTester, hurtTester, restock, setInfiniteAmmo, spawnTestEnemy, testItems, toSpawn } from '../../src/sim/testroom.js';
import { FOES } from './fdata.js';
import { collect, dummyArmor } from './fsim.js';
import { hasPic } from './ficons.js';
import { K } from './fkeys.js';
const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
export const CATS = [['weapon', '槍'], ['melee', '近戰武器'], ['ammo', '子彈'], ['gear', '防彈衣、頭盔、背包'], ['med', '醫療品'], ['throw', '投擲物'], ['attachment', '配件'], ['repair', '修理工具'], ['valuable', '貴重品'], ['material', '材料'], ['key', '鑰匙']];
const TABS = [['items', '物品'], ['enemies', '敵人'], ['self', '自己']];
const HURT = [['扣 30 血', 'hp'], ['流血', 'bleed'], ['腳骨折', 'leg'], ['手骨折', 'arm'], ['閃光 3 秒', 'blind']];
export const listOf = (cat) => testItems(cat).filter((d) => hasPic(d.id));
function aside(w, e) {
  const { x, y } = e;
  const a = w.player.angle + Math.PI / 2;
  for (const k of [0, 1.8, -1.8, 3.6, -3.6]) {
    const at = { x: x + Math.cos(a) * k, y: y + Math.sin(a) * k };
    if ([[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].some(([i, j]) => w.map.isSolid(Math.floor(at.x + i), Math.floor(at.y + j)))) continue;
    if (w.enemies.some((o) => o !== e && !o.dead && Math.hypot(o.x - at.x, o.y - at.y) < 1.5)) continue;
    Object.assign(e, { ...at, px: at.x, py: at.y });
    return;
  }
}
export function call(w, type) {
  if (!FOES.includes(type)) return null;
  const e = spawnTestEnemy(w, w.player, type);
  if (e) aside(w, e);
  collect(w);
  return e;
}
export function sweep(w) {
  const n = clearEnemies(w);
  w.pals = [];
  collect(w);
  return n;
}
export function press(w, k, d = {}) {
  const p = w.player;
  const t = w.test;
  const flip = (key, on, off) => ((t[key] = !t[key]) ? [on] : [off]);
  switch (k) {
    case 'give': {
      const r = giveItem(w, p, d.id);
      if (!r) return ['拿不了', true];
      const what = `${r.name}${r.n > 1 ? ` ×${r.n}` : ''}`;
      return r.lost ? [`${what}：背包滿了，地上也放不下`, true] : [r.dropped ? `${what}：背包滿了，放在腳下` : `拿了 ${what}`];
    }
    case 'rounds': {
      const n = giveAmmoForGuns(w, p);
      return n ? [`補了 ${n} 種子彈`] : ['身上沒有槍', true];
    }
    case 'empty': return [`背包清掉了 ${clearBag(p)} 格`];
    case 'foe': {
      const e = call(w, d.type);
      return e ? [`叫出來了：${e.name}`] : ['叫不出來', true];
    }
    case 'still': return flip('frozen', '之後叫出來的會站著不動', '之後叫出來的會照平常行動');
    case 'sweep': return [`清掉了 ${sweep(w)} 個`];
    case 'restock': return [`${restock(w)} 個箱子重新裝滿了`];
    case 'dummy': {
      const cls = Number(d.cls);
      if (!Number.isInteger(cls) || cls < 0 || cls >= RANGE_ARMORS.length) return ['沒有這一級', true];
      dummyArmor(w, cls);
      w.out.push({ type: 'dummy', to: p.id, cls });
      return [cls ? `假人換成 ${cls} 級防彈衣` : '假人不穿防彈衣'];
    }
    case 'god': return flip('god', '無敵：開（照樣會被打中，只是不扣血）', '無敵：關');
    case 'ammo':
      setInfiniteAmmo(w, !t.ammo);
      return [t.ammo ? '子彈無限：開（換彈不用子彈）' : '子彈無限：關'];
    case 'see': return flip('see', '全亮：開', '全亮：關（和平常一樣暗）');
    case 'heal':
      healTester(w, p);
      return ['回滿了'];
    case 'hurt':
      hurtTester(w, p, d.what);
      return [HURT.find(([, x]) => x === d.what)?.[0] ?? ''];
    case 'back':
      toSpawn(w, p);
      return ['回到出生點了'];
    default: return ['', true];
  }
}
export class TestView {
  constructor({ cell, say }) {
    Object.assign(this, { cell, say, tab: 'items', cat: 'weapon' });
    this.el = make('div', 'bench-wrap test-wrap');
    this.el.addEventListener('mousedown', (e) => {
      const b = e.target.closest('[data-do]');
      if (!b || e.button !== 0) return;
      e.stopPropagation();
      const { do: k, ...d } = b.dataset;
      if (k === 'tab') this.tab = d.id;
      else if (k === 'cat') this.cat = d.id;
      else this.say(...press(this.world, k, d));
    });
    this.reset();
  }
  reset() {
    this.sig = '';
  }
  update(world) {
    this.world = world;
    const sig = JSON.stringify([this.tab, this.cat, world.test, world.targets[0].armor?.cls ?? 0]);
    if (sig === this.sig) return;
    this.sig = sig;
    const tabs = make('div', 'bench-tabs');
    tabs.append(...TABS.map(([id, name]) => {
      const b = make('button', `bench-tab${this.tab === id ? ' on' : ''}`, name);
      Object.assign(b.dataset, { do: 'tab', id });
      return b;
    }));
    const body = make('div', 'bench-list');
    body.append(...this[this.tab](world));
    this.el.replaceChildren(tabs, body);
  }
  row(title, list) {
    const box = make('div', 'test-row');
    if (title) box.append(make('span', 'test-label', title));
    const btns = make('div', 'test-btns');
    btns.append(...list.map(([text, k, d = {}, on = false]) => {
      const b = make('button', on ? 'on' : '', text);
      Object.assign(b.dataset, { do: k, ...d });
      b.setAttribute('aria-pressed', String(on));
      return b;
    }));
    box.append(btns);
    return box;
  }
  items() {
    const grid = make('div', 'test-grid');
    grid.append(...listOf(this.cat).map((d) => this.cell({ id: d.id, n: d.stack, ...(d.cat === 'weapon' ? { mag: d.mag } : {}) }, { kind: 'case', do: 'give', id: d.id })));
    return [
      this.row('', CATS.map(([id, name]) => [name, 'cat', { id }, this.cat === id])),
      make('p', 'test-note', '點一下放進背包（一整疊，槍的彈匣是滿的），背包滿了放在腳下。'),
      grid,
      this.row('', [['身上的槍各補一疊子彈', 'rounds'], ['清空背包', 'empty']]),
    ];
  }
  enemies(w) {
    const cls = w.targets[0].armor?.cls ?? 0;
    return [
      this.row('叫出來', FOES.map((type) => [ENEMIES[type].name, 'foe', { type }])),
      this.row('選項', [['叫出來的站著不動', 'still', {}, w.test.frozen]]),
      this.row('', [['清掉敵人、屍體和地上的東西', 'sweep'], ['箱子重新裝滿', 'restock']]),
      this.row('假人的防彈衣', RANGE_ARMORS.map((_, i) => [i ? `${i} 級` : '沒穿', 'dummy', { cls: i }, i === cls])),
      make('p', 'test-note', K('敵人出現在你面前。假人在東邊那個門出去的靶場，打不死，在那裡按 F 也能換防彈衣。大廳東北角上鎖的小房間要「雷達站機房鑰匙」（物品 → 鑰匙）。')),
    ];
  }
  self(w) {
    const t = w.test;
    return [
      this.row('開關', [['無敵', 'god', {}, t.god], ['子彈無限', 'ammo', {}, t.ammo], ['全亮', 'see', {}, t.see]]),
      this.row('', [['回滿（生命、體力，清掉流血、骨折、針劑）', 'heal'], ['回到出生點', 'back']]),
      this.row('受傷', HURT.map(([name, what]) => [name, 'hurt', { what }])),
    ];
  }
}
