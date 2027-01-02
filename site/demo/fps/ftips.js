
import { AMMO, WEAPONS } from '../../src/data/items.js';
import { quickHealChoice } from '../../src/sim/medical.js';
import { AWARE, TIP } from './fdata.js';
import { inSight } from './fripple.js';
import { gunOf } from './fsim.js';
import { capped } from './fkeys.js';
const has = (p, ok) => p.inv.some((it) => it.n > 0 && ok(it));
function facing(w, yaw, fov) {
  const p = w.player;
  return w.enemies.some((e) => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < TIP.look && inSight(w, e.x, e.y, yaw, fov));
}
export const TIPS = [
  { id: 'bleed', lit: 'life', when: ({ p }) => p.bleeding && !p.using && ['流血了', quickHealChoice(p) ? '不止血會一直掉血。先躲好，按 [H] 包紮' : '身上沒有能止血的。找醫療櫃，或趕快撤離'] },
  { id: 'empty', lit: 'ammo', when: ({ p }) => {
    const g = gunOf(p);
    if (!g || g.inst.mag > 0 || p.reloadT > 0) return null;
    if (has(p, (it) => it.id === g.inst.ammoId)) return ['子彈打完了', '先躲到東西後面，按 [R] 換彈'];
    if (has(p, (it) => AMMO[it.id]?.caliber === g.def.caliber)) return ['這種子彈沒了', '按 [T] 換另一種子彈'];
    return ['這把槍沒子彈了', '按 [1] [2] [3] 換別的武器'];
  } },
  { id: 'spotted', when: ({ red }) => red > 0 && ['被發現了', '躲到樹或牆後面，用 [Q] [E] 探頭打。打不過就按 [Shift] 跑'] },
  { id: 'heed', when: ({ top, p }) => top >= AWARE.look && ['有人起疑了', p.crouching || p.prone ? '別開槍、慢慢離開他看的方向' : '按 [C] 蹲下，躲到樹或牆後面，先別開槍'] },
  { id: 'enemy', when: ({ w, p, yaw, fov }) => {
    if (!facing(w, yaw, fov)) return null;
    if (gunOf(p)) return ['前面有敵人', '[{aim}] 瞄準、[{fire}] 開槍，打頭最痛。不想打就繞開'];
    const slot = p.weapons.findIndex(Boolean);
    if (slot >= 0) return ['前面有敵人', `按 [${slot + 1}] 把槍拿出來`];
    return ['前面有敵人', has(p, (it) => WEAPONS[it.id]) ? '槍還在背包裡：先躲好，按 [Tab]，對槍按 [右鍵] 裝上' : '身上沒有槍：按 [C] 蹲著繞開，或從背後用刀'];
  } },
];
export function tipFor(s, seen = '') {
  for (let i = 0; i < TIPS.length; i++) {
    if (seen[i] === '1') continue;
    const say = TIPS[i].when(s);
    if (say) return { i, say };
  }
  return null;
}
export const partsOf = (text) => text.split(/(\[[^\]]+\])/).filter(Boolean).map((s) => (s[0] === '[' ? ['kbd', s.slice(1, -1)] : ['', s]));
const make = (tag, cls, text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
export class Tips {
  constructor(root, settings, save) {
    Object.assign(this, { root, settings, save, now: null, t: 0, scan: 0, rest: 0, hot: 0 });
  }
  hide() {
    if (this.now && TIPS[this.now.i].lit) document.getElementById(TIPS[this.now.i].lit).classList.remove('lit');
    this.now = null;
    this.root.hidden = true;
  }
  learn(i) {
    const seen = [...TIPS].map((_, k) => (k === i || this.settings.guideTips[k] === '1' ? '1' : '0')).join('');
    if (seen === this.settings.guideTips) return;
    this.settings.guideTips = seen;
    this.save();
  }
  update(dt, s, on) {
    if (!on) return this.now ? this.hide() : undefined;
    this.rest = Math.max(0, this.rest - dt);
    this.hot = s.red > 0 ? TIP.hot : this.hot - dt;
    if (this.now) {
      this.t += dt;
      if (this.t > TIP.read) this.learn(this.now.i);
      if (this.t > TIP.show) {
        this.hide();
        this.rest = TIP.rest;
      }
    }
    if ((this.scan -= dt) > 0 || (this.rest > 0 && !this.now) || (this.now && this.t < TIP.read)) return;
    this.scan = TIP.scan;
    const next = tipFor({ ...s, red: this.hot > 0 ? 1 : 0 }, this.settings.guideTips);
    if (!next || (this.now && next.i >= this.now.i)) return;
    this.hide();
    this.now = next;
    this.t = 0;
    const { lit } = TIPS[next.i];
    if (lit) document.getElementById(lit).classList.add('lit');
    const line = make('div', 'say');
    line.append(...partsOf(capped(next.say[1])).map(([k, q]) => (k ? make('kbd', '', q) : q)));
    this.root.replaceChildren(make('b', '', next.say[0]), line);
    this.root.hidden = false;
  }
}
