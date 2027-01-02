
import { CASE } from './fitems.js';
import { InventoryUI, describe } from '../../src/ui/inventory.js';
import { AMMO, ITEMS, RARITY, CALIBER_NAME, CATEGORY_NAME, headshotMult } from '../../src/data/items.js';
import { attList } from '../../src/data/attachments.js';
import { weaponStats } from '../../src/sim/stats.js';
import { capacity, secureSlots } from '../../src/sim/inventory.js';
import { usedSlots } from '../../src/sim/stash.js';
import { containerName } from '../../src/sim/containers.js';
import { accuracy, best } from './facc.js';
import { GUNPLAY, ownKeys } from './fdata.js';
import { hasPic, pic } from './ficons.js';
import { K, keyOf, pressed } from './fkeys.js';
const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
export const BLANK = new Proxy({}, { get: () => 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==' });
const GHOST = { w0: 'rifle_ar', w1: 'pistol_service', melee: 'melee_knife', armor: 'armor_military', helmet: 'helmet_military', backpack: 'bag_military' };
const INSIDE = { stashbox: 'wood', crate: 'wood', cabinet: 'wood', stash: 'wood', corpse: 'cloth', pile: 'dirt', medbox: 'metal', gunbox: 'green', safe: 'metal' };
export const insideOf = (kind) => INSIDE[kind] ?? 'cloth';
export function notes(it) {
  const d = ITEMS[it.id];
  const w = d.cat === 'weapon' ? weaponStats(it) : null;
  const q = w && accuracy(it, w);
  const top = w && best(it, w);
  const fine = (v) => v.toFixed(v < 0.3 ? 2 : 1);
  return describe(it).map((s) =>
    s
      .replace(/^(✦ .*)爆頭率 \+(\d+)%/, (_, a, v) => `${a}爆頭傷害 +${v * GUNPLAY.deadeye}%`)
      .replace(/^爆頭率 .*?）　/, () => `爆頭 ×${headshotMult(d)}（瞄到頭就算）　`)
      .replace(/子彈速度 [\d.]+/, () => `子彈速度 ${Math.round(d.speed * GUNPLAY.speedMul)} 公尺/秒`)
      .replace(/^散佈 .*?）/, () => `散佈 ${q.hip.toFixed(1)}°（瞄準 ${fine(q.aim)}°）${top && (q.hip > top.hip * 1.001 || q.aim > top.aim * 1.001) ? `　配件裝齊 ${top.hip.toFixed(1)}°（瞄準 ${fine(top.aim)}°）` : ''}`)
      .replace(/^((?:槍口|握把)的配件：.*)$/, (_, a) => `${a}、比較準（狙擊槍不變）`)
      .replace(/(瞄準時|腰射)散佈 −(\d+)%/, (_, a, v) => `${a}比較準（狙擊槍散佈 −${v}%）`)
      .replace(/^F 丟出去/, () => K('B 丟出去'))
      .replace('面向門按 E', () => K('面向門按 F')),
  );
}
export function rowsOf(line) {
  const parts = line.split('　');
  const out = parts.map((s) => /^(\p{Script=Han}{2,5}) ([^，。]+)$/u.exec(s)?.slice(1, 3) ?? [null, s]);
  return out.some(([k]) => k) ? out : [[null, line]];
}
export function helpOf(looting, safe = false) {
  const close = [K('F／Tab／Esc'), '關閉'];
  const use = ['右鍵', '使用、裝備'];
  const half = ['Ctrl＋左鍵', looting ? '拿一半、槍退彈' : '切一半、槍退彈'];
  const sec = ['Shift＋左鍵', looting ? '放進安全包' : '放進、拿出安全包'];
  if (looting) return [['左鍵', safe ? '在背包和倉庫之間搬' : '拿走、放回去'], use, sec, half, ['拖曳', '移動，子彈拖到槍上就壓子彈'], close];
  return safe
    ? [use, sec, half, ['Shift＋右鍵', '放進倉庫'], ['拖曳', '移動，子彈拖到槍上就壓子彈，拖到外面放進倉庫'], close]
    : [use, sec, half, ['Shift＋右鍵', '丟在地上'], ['拖曳', '移動，子彈拖到槍上就壓子彈，拖到外面丟掉'], close];
}
const EQUIP = new Set(['weapon', 'melee', 'armor', 'helmet', 'backpack', 'repair']);
export function clickOf(src, it, c, { right = false, shift = false, ctrl = false } = {}) {
  const { kind, uid } = src;
  if (!it) return [];
  const { cat } = ITEMS[it.id];
  if (kind === 'slot') return [ctrl && !right && cat === 'weapon' ? { op: 'unload', uid } : { op: 'unequip', slot: src.slot }];
  if (kind === 'loot') {
    if (right || c === null || src.c !== c) return [];
    if (shift) return [{ op: 'take', c, uid, to: 'secure' }];
    if (ctrl && cat === 'weapon') return [{ op: 'unload', c, uid }];
    return [ctrl && it.n > 1 ? { op: 'take', c, uid, n: Math.ceil(it.n / 2) } : { op: 'take', c, uid }];
  }
  if (kind === 'sec') {
    if (right) return shift ? [{ op: 'drop', from: 'secure', uid }] : [];
    return [ctrl ? { op: 'split', from: 'secure', uid } : { op: 'unsecure', from: 'secure', uid }];
  }
  if (kind !== 'inv') return [];
  if (right) {
    if (shift) return [{ op: 'drop', uid }];
    return cat === 'med' ? [{ op: 'use', uid }] : EQUIP.has(cat) ? [{ op: 'equip', uid }] : [];
  }
  if (shift) return [{ op: 'secure', uid }];
  if (ctrl) return [cat === 'weapon' ? { op: 'unload', uid } : { op: 'split', uid }];
  return c === null ? [] : [{ op: 'store', c, uid }];
}
export function loadNo(it, gun) {
  const def = gun && ITEMS[gun.id];
  if (def?.cat !== 'weapon' || !AMMO[it?.id]) return '這裡沒有槍';
  if (AMMO[it.id].caliber !== def.caliber) return `口徑不對：${def.name}要用 ${CALIBER_NAME[def.caliber]}`;
  return gun.mag >= weaponStats(gun).mag && gun.ammoId === it.id ? '已經裝滿了' : null;
}
export const tipText = (t) => t
  .replace('Shift＋點', 'Shift＋左鍵').replace('Ctrl＋點', 'Ctrl＋左鍵').replace('點一下拿回背包', '左鍵拿回背包')
  .replace(/^快捷欄：按 ([4-8]) /, (_, n) => `快捷欄：按 ${keyOf(`quick${n}`)} `)
  .replace('或點一下使用（用背包裡的），右鍵清掉', '或按右鍵使用（用背包裡的），Shift＋右鍵清掉');
export function fillTip(tip, it, more = []) {
  const d = ITEMS[it.id];
  const head = make('div', 't-head');
  const photo = pic(it.id, '', d.cat === 'weapon' && hasPic(it.id, 'guns') ? 'guns' : 'items');
  const name = make('div', 't-name', d.name);
  head.append(...(photo ? [photo] : []), name, make('div', 't-sub', `${RARITY[d.rarity].name}・${CATEGORY_NAME[d.cat]}`));
  const stats = make('div', 't-stats');
  for (const [k, v] of notes(it).flatMap(rowsOf)) {
    if (k) stats.append(make('span', '', k), make('b', '', v));
    else stats.append(make('p', /^[✦◆]/.test(v) ? 'mark' : '', v));
  }
  tip.className = `tooltip r-${d.rarity}`;
  tip.replaceChildren(head, stats, make('div', 't-desc', pressed(ownKeys(d.desc))), ...more);
  tip.hidden = false;
}
export function placeTip(tip, root, e) {
  const r = root.getBoundingClientRect();
  const x = e.clientX - r.left + 18;
  const y = e.clientY - r.top + 14;
  tip.style.left = `${x + tip.offsetWidth + 6 > r.width ? Math.max(4, x - tip.offsetWidth - 36) : x}px`;
  tip.style.top = `${Math.max(4, Math.min(y, r.height - tip.offsetHeight - 6))}px`;
}
export class Bag extends InventoryUI {
  constructor(root) {
    super(root, BLANK);
    const $ = (s) => root.querySelector(s);
    const body = make('section', 'inv-body');
    const [title] = root.querySelectorAll('.inv-self h3');
    title.textContent = '身上';
    body.append(title, this.el.equip);
    $('.inv-self').append(this.el.quickRow);
    $('.inv-panel').prepend(body);
    this.el.secTitle.querySelector('.sec-note').textContent = '死了也帶得出去';
    for (const h of root.querySelectorAll('h3')) h.classList.add('head');
    this.el.help.replaceChildren();
    this.el.help.addEventListener('animationend', () => this.el.help.classList.remove('nudge'));
    this.bar = make('div', 'cap-bar');
    this.bar.append(make('i'));
    this.el.invGrid.before(this.bar);
    this.found = [null, 0];
  }
  act(src, { right, shift, ctrl }) {
    const c = this.looting();
    if (src.kind === 'quick') {
      if (right && shift) this.setQuick(src.q, null);
      else if (right) this.quick?.use(src.q);
      else this.el.help.classList.add('nudge');
      return;
    }
    if (right && !shift && this.itemOf(src)?.id === CASE.id) {
      if (this.safe) this.onCase?.();
      else this.say?.('帶回安全屋才能打開');
      return;
    }
    const list = clickOf(src, this.itemOf(src), c ? c.id : null, { right, shift, ctrl });
    if (list.length) this.queue.push(...list);
    else this.el.help.classList.add('nudge');
    this.hideTip();
  }
  gunAt(dst) {
    return dst.zone === 'slot' && /^w[01]$/.test(dst.slot) ? this.world.player.weapons[Number(dst.slot[1])] : null;
  }
  dropActions(src, dst, it) {
    const gun = src.kind === 'inv' && AMMO[it.id] ? this.gunAt(dst) : null;
    if (gun) return loadNo(it, gun) ? [] : [{ op: 'load', uid: src.uid, slot: dst.slot }];
    return super.dropActions(src, dst, it);
  }
  onUp(e) {
    const d = e.button === 0 ? this.drag : null;
    const gun = d?.src.kind === 'inv' && AMMO[d.it.id] ? this.gunAt(this.zoneAt(e.clientX, e.clientY)) : null;
    const no = gun ? loadNo(d.it, gun) : null;
    super.onUp(e);
    if (no) this.say?.(no);
    else if (gun) this.closeAll();
  }
  cell(it, attrs) {
    const d = super.cell(it, attrs);
    const def = ITEMS[it.id];
    d.querySelector('img').replaceWith(pic(it.id, def.name) ?? '');
    d.append(make('span', 'nm', def.name));
    if (it.max && it.dur / it.max < 0.35) d.classList.add('worn');
    return d;
  }
  render(p, c) {
    this.safe = Boolean(this.world?.safehouse);
    super.render(p, c);
    const E = this.el;
    for (const box of E.equip.children) this.dress(box, p);
    const [used, cap] = [p.inv.length, capacity(p)];
    E.cap.textContent = `${used} / ${cap}`;
    this.bar.firstChild.style.width = `${Math.min(100, (used / Math.max(1, cap)) * 100)}%`;
    this.bar.classList.toggle('full', used >= cap);
    E.secCap.textContent = `${p.secure?.length ?? 0} / ${secureSlots(p)}`;
    E.side.hidden = !c;
    if (c) {
      const busy = c.revealed < c.items.length;
      E.otherTitle.replaceChildren(containerName(c), ' ', make('span', 'cap', busy ? `搜索中 ${c.revealed} / ${c.items.length}` : c.kind === 'stashbox' ? `${usedSlots(c.items)} / ${c.capacity} 格　子彈、貴重品、醫療品不佔格` : c.items.length ? `${c.items.length} 件` : '空的'));
      E.other.dataset.inside = insideOf(c.kind);
      const [id, n] = this.found;
      if (id === c.id && c.revealed > n) E.lootGrid.children[c.revealed - 1]?.classList.add('fresh');
      this.found = [c.id, c.revealed];
    } else this.found = [null, 0];
    this.el.quickRow.querySelector('.sec-note').textContent = K('把醫療用品拖進來，按 4～8 或右鍵使用');
    this.el.quickRow.querySelectorAll('.q-key').forEach((q, i) => (q.textContent = keyOf(`quick${i + 4}`)));
    E.help.replaceChildren(...helpOf(Boolean(c), this.safe).map(([k, s]) => {
      const q = make('span');
      q.append(make('kbd', '', k), s);
      return q;
    }));
    if (this.drag) this.markZones();
  }
  dress(box, p) {
    const k = box.dataset.slot;
    const gun = k === 'w0' || k === 'w1';
    const cell = box.querySelector('.cell');
    box.classList.toggle('gun', gun);
    const it = k === 'w0' ? p.weapons[0] : k === 'w1' ? p.weapons[1] : p[k];
    if (!it) {
      const shade = pic(GHOST[k], '', gun ? 'guns' : 'items');
      if (shade) cell.append(shade);
      return;
    }
    if (!gun) return;
    const wide = pic(it.id, ITEMS[it.id].name, 'guns');
    if (wide) cell.querySelector('.pic').replaceWith(wide);
    for (const q of cell.querySelectorAll('.n, .att')) q.remove();
    const d = ITEMS[it.id];
    const info = make('span', 'load');
    info.append(make('b', '', String(it.mag)), ` / ${weaponStats(it).mag}`, make('em', '', it.ammoId ? ITEMS[it.ammoId].name : CALIBER_NAME[d.caliber]));
    const parts = make('span', 'parts');
    for (const a of attList(it)) {
      const q = pic(a.id, ITEMS[a.id].name);
      if (q) parts.append(q);
    }
    cell.append(info, parts);
  }
  updateProgress(c) {
    super.updateProgress(c);
    const bar = this.el.lootGrid.querySelector('.prog');
    if (bar) bar.parentElement.style.setProperty('--p', bar.style.width || '0%');
  }
  startDrag(src) {
    super.startDrag(src);
    const g = this.drag?.ghost;
    if (!g) return;
    const { id } = this.drag.it;
    const gun = hasPic(id, 'guns');
    g.classList.toggle('gun', gun);
    g.querySelector('img').replaceWith(pic(id, '', gun ? 'guns' : 'items') ?? '');
  }
  onHover(e) {
    super.onHover(e);
    const tip = this.el.tip;
    const it = tip.hidden ? null : this.itemAt(e.target);
    if (!it) return;
    const more = [...tip.querySelectorAll('.t-sub')].slice(1);
    for (const q of more) q.textContent = tipText(q.textContent);
    const kind = e.target.closest('.cell')?.dataset.kind;
    const { cat } = ITEMS[it.id];
    if (kind === 'inv' && (cat === 'med' || EQUIP.has(cat))) more.unshift(make('div', 't-sub', cat === 'med' ? '右鍵：使用' : '右鍵：裝備'));
    if (kind === 'inv' && AMMO[it.id]) more.unshift(make('div', 't-sub', '拖到身上的槍：壓子彈'));
    fillTip(tip, it, more);
    placeTip(tip, this.root, e);
  }
}
