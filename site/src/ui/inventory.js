import { tmFeelText } from '../data/trainmelee.js';
import { TRAIN_DESC, TVAL } from '../data/train.js';
import { ATT_SLOT_NAME, attList, attEffectText, attTypesText, weaponSlots, itemSlots, attValue } from '../data/attachments.js';
import { ITEMS, RARITY, CATEGORY_NAME, CALIBER_NAME, REPAIR_MAX_LOSS, headshotChance, MEDS } from '../data/items.js';
import { capacity, secureSlots, canSecure, bagUsed, bagFree } from '../sim/inventory.js';
import { containerName } from '../sim/containers.js';
import { usedSlots } from '../sim/stash.js';
import { weaponStats, meleeStats, armorSpeedMul } from '../sim/stats.js';
import { affixText } from '../data/affixes.js';
import { sellPrice } from '../sim/trader.js';
import { stimText } from '../sim/stims.js';
const SLOTS = [
  ['w0', '主武器'],
  ['w1', '副武器'],
  ['melee', '近戰'],
  ['armor', '防彈衣'],
  ['helmet', '頭盔'],
  ['backpack', '背包'],
];
const USABLE = new Set(['weapon', 'melee', 'armor', 'helmet', 'backpack', 'med', 'repair', 'ttool']);
const DRAG_PX = 5;
const GUN_SLOTS = new Set(['w0', 'w1']);
const LIST_OF = { inv: 'inv', sec: 'secure', loot: 'loot' };
function slotFits(cat, slot) {
  if (cat === 'weapon') return GUN_SLOTS.has(slot);
  return (cat === 'melee' || cat === 'armor' || cat === 'helmet' || cat === 'backpack') && cat === slot;
}
function slotItem(p, slot) {
  if (slot === 'w0') return p.weapons[0];
  if (slot === 'w1') return p.weapons[1];
  return p[slot];
}
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const QUICK_MEDS = Object.keys(MEDS).filter((id) => !ITEMS[id].zombieOnly);
export function describe(it, train = false) {
  const d = ITEMS[it.id];
  const lines = [];
  for (const a of it.aff ?? []) lines.push(`✦ ${affixText(a)}`);
  if (d.cat === 'weapon' && d.launcher) {
    const w = weaponStats(it);
    lines.push(`爆炸範圍 ${d.blastRadius} 格　中心傷害 ${Math.round(w.damage)}（越遠越小）　直接打中再加 ${d.direct}`);
    lines.push(`飛 ${d.arm} 格以上才會爆（太近撞到東西是啞彈）　最遠 ${d.range} 格　牆、沙包後面的炸不到`);
    lines.push(`彈匣 ${it.mag ?? w.mag}/${w.mag}　口徑 ${CALIBER_NAME[d.caliber]}　換彈 ${w.reload.toFixed(1)} 秒　發射聲 ${Math.round(w.noise)} 格`);
    if (it.ammoId) lines.push(`裝填：${ITEMS[it.ammoId].name}`);
    for (const a of attList(it)) lines.push(`◆ ${ATT_SLOT_NAME[a.slot]}：${ITEMS[a.id].name}（${attEffectText(a.id)}）`);
    const free = weaponSlots(it.id).filter((s) => !it.att?.[s]);
    if (free.length) lines.push(`空的配件格：${free.map((s) => ATT_SLOT_NAME[s]).join('、')}`);
  } else if (d.cat === 'weapon') {
    const w = weaponStats(it);
    const dmg = Math.round(w.damage * 10) / 10;
    lines.push(`傷害 ${dmg}${d.pellets > 1 ? ` × ${d.pellets} 顆` : ''}　射速 ${Math.round(w.rpm)} 發/分${d.auto ? '（全自動）' : ''}`);
    lines.push(`彈匣 ${it.mag ?? w.mag}/${w.mag}　口徑 ${CALIBER_NAME[d.caliber]}　換彈 ${w.reload.toFixed(1)} 秒　子彈速度 ${d.speed}`);
    lines.push(`爆頭率 ${Math.round(headshotChance(w, false) * 100)}%（瞄準時 ${Math.round(headshotChance(w, true) * 100)}%）　槍聲 ${Math.round(w.noise)} 格`);
    if (it.ammoId) lines.push(`裝填：${ITEMS[it.ammoId].name}`);
    lines.push(`散佈 ${w.spread.toFixed(1)}°（瞄準 ${w.aimSpread.toFixed(1)}°）　後座力 ${w.recoil.toFixed(1)}`);
    const extra = [w.pierce ? `穿透：打穿殭屍再打 ${w.pierce} 隻` : '', w.penBonus ? `穿甲 +${w.penBonus}` : '', d.moveMul ? `移動 ×${d.moveMul}` : ''].filter(Boolean);
    if (extra.length) lines.push(extra.join('　'));
    for (const a of attList(it)) lines.push(`◆ ${ATT_SLOT_NAME[a.slot]}：${ITEMS[a.id].name}（${attEffectText(a.id)}）`);
    const free = weaponSlots(it.id).filter((s) => !it.att?.[s]);
    if (free.length && !train) lines.push(`空的配件格：${free.map((s) => ATT_SLOT_NAME[s]).join('、')}`);
  } else if (d.cat === 'attachment') {
    lines.push(`${ATT_SLOT_NAME[d.slot]}的配件：${attEffectText(it.id)}`);
    lines.push(`裝得上：${attTypesText(it.id)}`);
    lines.push('到安全屋工作檯的「配件」分頁裝上（要先蓋配件台）');
  } else if (d.cat === 'melee' && train) {
    lines.push(`傷害 ${Math.round(meleeStats(it).damage * 10) / 10}　攻擊距離 ${d.reach} 格`);
    lines.push(tmFeelText(it.id));
  } else if (d.cat === 'melee') {
    const m = meleeStats(it);
    const dmg = Math.round(m.damage * 10) / 10;
    lines.push(`傷害 ${dmg}（無視護甲）　${Math.ceil(100 / m.damage)} 下砍死一個人`);
    lines.push(`攻擊距離 ${d.reach} 格　每 ${(m.windup + m.recover).toFixed(2)} 秒一下　流血機率 ${Math.round(m.bleed * 100)}%`);
    if (d.train) lines.push(tmFeelText(it.id));
  } else if (d.cat === 'ammo') {
    lines.push(`口徑 ${CALIBER_NAME[d.caliber]}${train ? '' : `　穿甲 ${d.pen} 級`}${d.dmgMul !== 1 ? `　傷害 ×${d.dmgMul}` : ''}`);
  } else if (d.cat === 'armor' && d.cls === 0) {
    lines.push(`背心：背包 +${d.pouch} 格（不擋子彈；穿在背心那一格）`);
  } else if (d.cat === 'armor' || d.cat === 'helmet') {
    lines.push(`護甲 ${d.cls} 級　耐久 ${Math.ceil(it.dur ?? d.dur)}/${it.max ?? d.dur}`);
    if (d.speedMul) lines.push(`移動速度 ×${Math.round(armorSpeedMul(it) * 100) / 100}`);
    for (const a of attList(it)) lines.push(`◆ ${ATT_SLOT_NAME[a.slot]}：${ITEMS[a.id].name}（${attEffectText(a.id)}）`);
    const free = itemSlots(it.id).filter((s) => !it.att?.[s]);
    if (free.length) lines.push(`空的配件格：${free.map((s) => ATT_SLOT_NAME[s]).join('、')}`);
  } else if (d.cat === 'backpack') {
    lines.push(`背包格數 +${d.slots}`);
  } else if (d.cat === 'repair') {
    lines.push(`修${d.target === 'armor' ? '防彈衣' : '頭盔'}　回復 ${d.amount} 點耐久　使用 ${d.use} 秒`);
    lines.push(`每次修補最大耐久會少一點（修補量的 ${Math.round(REPAIR_MAX_LOSS * 100)}%）`);
  } else if (d.cat === 'med' && d.stim) {
    const t = stimText(d);
    lines.push(`打針 ${d.use} 秒（照常走路，開槍會中斷）`);
    if (t.now) lines.push(t.now);
    lines.push(t.effect);
    if (t.side) lines.push(t.side);
  } else if (d.cat === 'med') {
    const parts = [`使用 ${d.use} 秒`];
    if (d.heal) parts.push(`回復 ${d.heal}`);
    if (d.regen) parts.push(`${d.regenTime} 秒內回復 ${d.regen}`);
    if (d.stopBleed) parts.push('可以止血');
    if (d.fixBone) parts.push('治好骨折（腳、手一次都治好）');
    if (d.stamina) parts.push('體力回滿');
    if (d.boost) parts.push(d.boost.free ? `${d.boost.time} 秒內奔跑不耗體力` : `${d.boost.time} 秒內體力回復 ×${d.boost.regen}`);
    lines.push(parts.join('　'));
  } else if (d.cat === 'throw') {
    if (d.kind === 'frag') lines.push(`G 丟出去，${d.fuse} 秒後爆炸　範圍 ${d.radius} 格${train ? '' : `　穿甲 ${d.pen} 級`}`);
    else if (d.kind === 'flash') lines.push(`V 丟出去，${d.fuse} 秒後一陣強光　${d.radius} 格內看得到的人最多 ${d.blind} 秒看不到（背對著比較輕）`);
    else if (d.kind === 'molotov') lines.push(`X 丟出去，落地就燒起來　範圍 ${d.radius} 格、燒 ${d.duration} 秒　每秒 ${d.damage} 傷害（護甲擋不住）`);
    else lines.push(`F 丟出去，${d.fuse} 秒後冒煙　持續 ${d.duration} 秒`);
  } else if (d.cat === 'key') {
    lines.push(`打開：${d.where}（帶在身上，面向門按 E）`);
    lines.push('用一次就沒了（開門、從那裡撤離的時候用掉）');
  }
  if (train && TVAL[it.id]) lines.push(`商人收：一個 ${TVAL[it.id][0]} 個零件（商人站的「賣貴重品」）`);
  if (train) return lines;
  const parts = attValue(it);
  lines.push(`價值 ${d.value * it.n + parts}${it.n > 1 ? `（${it.n} × ${d.value}）` : ''}${parts ? `（含配件 ${parts}）` : ''}${it.aff || parts ? `　賣給商人 ${sellPrice(it)} 元` : ''}`);
  return lines;
}
export class InventoryUI {
  constructor(root, icons) {
    this.root = root;
    this.icons = icons;
    this.showInv = false;
    this.queue = [];
    this.sig = '';
    this.world = null;
    root.innerHTML = `
      <div class="inv-panel">
        <section class="inv-self">
          <h3>裝備</h3>
          <div class="equip"></div>
          <h3>背包 <span class="cap"></span> <button class="sort-btn sort-inv">整理</button></h3>
          <div class="grid inv-grid"></div>
          <h3 class="sec-title">安全包 <span class="sec-cap"></span> <span class="sec-note">死了也帶得出去</span></h3>
          <div class="grid sec-grid"></div>
        </section>
        <section class="inv-side">
          <div class="loot-part" hidden>
            <h3 class="other-title"></h3>
            <div class="grid loot-grid"></div>
            <button class="take-all">全部拿走</button> <button class="sort-btn sort-loot" hidden>整理</button>
          </div>
          <div class="quick-row" hidden>
            <h3>快捷欄 <span class="sec-note">按 4～8 使用；把醫療用品拖到這裡，右鍵清掉</span> <button class="sort-btn quick-edit">編輯</button></h3>
            <div class="grid quick-grid"></div>
            <div class="quick-pick" hidden>
              <div class="sec-note qp-note"></div>
              <div class="grid qp-grid"></div>
              <button class="sort-btn qp-clear">清空這一格</button> <button class="sort-btn qp-done">完成</button>
            </div>
          </div>
        </section>
      </div>
      <div class="inv-help"></div>
      <div class="tooltip" hidden></div>`;
    const $ = (s) => root.querySelector(s);
    this.el = {
      equip: $('.equip'),
      cap: $('.cap'),
      invGrid: $('.inv-grid'),
      secCap: $('.sec-cap'),
      secTitle: $('.sec-title'),
      secGrid: $('.sec-grid'),
      quickRow: $('.quick-row'),
      quickGrid: $('.quick-grid'),
      quickEdit: $('.quick-edit'),
      quickPick: $('.quick-pick'),
      qpNote: $('.qp-note'),
      qpGrid: $('.qp-grid'),
      side: $('.inv-side'),
      other: $('.loot-part'),
      otherTitle: $('.other-title'),
      lootGrid: $('.loot-grid'),
      takeAll: $('.take-all'),
      sortLoot: $('.sort-loot'),
      help: $('.inv-help'),
      tip: $('.tooltip'),
    };
    this.press = null;
    this.drag = null;
    this.quick = null;
    this.qedit = null;
    root.addEventListener('mousedown', (e) => this.onDown(e));
    root.addEventListener('mousemove', (e) => this.onHover(e));
    root.addEventListener('mouseleave', () => this.hideTip());
    window.addEventListener('mousemove', (e) => this.onDragMove(e));
    window.addEventListener('mouseup', (e) => this.onUp(e));
    window.addEventListener('blur', () => this.cancelDrag());
  }
  get open() {
    return !this.root.hidden;
  }
  toggle() {
    if (this.open) this.closeAll();
    else this.showInv = true;
  }
  closeAll() {
    this.showInv = false;
    if (this.world && this.world.player.looting !== null) this.queue.push({ op: 'closeLoot' });
  }
  drain() {
    const q = this.queue;
    this.queue = [];
    return q;
  }
  looting() {
    const p = this.world.player;
    return p.looting !== null ? this.world.containerById.get(p.looting) ?? null : null;
  }
  update(world) {
    this.world = world;
    const p = world.player;
    const c = this.looting();
    const visible = !p.dead && (this.showInv || Boolean(c));
    this.root.hidden = !visible;
    if (!visible) {
      this.hideTip();
      this.cancelDrag();
      this.sig = '';
      this.qedit = null;
      return;
    }
    const sig = JSON.stringify([
      p.inv.map((s) => [s.uid, s.n, s.mag, s.att]),
      (p.secure ?? []).map((s) => [s.uid, s.n]),
      secureSlots(p),
      SLOTS.map(([k]) => {
        const it = slotItem(p, k);
        return it ? [it.uid, it.mag, it.ammoId, Math.ceil(it.dur ?? 0), it.att] : null;
      }),
      c ? [c.id, c.revealed, c.items.map((s) => (s ? [s.uid, s.n, s.mag, s.att] : null))] : null,
      p.using?.uid ?? null,
      this.quickBar(),
      this.qedit,
    ]);
    if (sig !== this.sig) {
      this.sig = sig;
      this.render(p, c);
    }
    this.updateProgress(c);
  }
  cell(it, attrs) {
    const d = el('div', `cell r-${ITEMS[it.id].rarity}`);
    Object.assign(d.dataset, attrs);
    const img = el('img');
    img.src = this.icons[it.id];
    img.alt = ITEMS[it.id].name;
    img.draggable = false;
    d.append(img);
    const def = ITEMS[it.id];
    if (it.n > 1) d.append(el('span', 'n', String(it.n)));
    if (def.cat === 'weapon') d.append(el('span', 'n', String(it.mag)));
    if (it.aff && it.aff.length) d.append(el('span', 'aff', '✦'.repeat(it.aff.length)));
    if (attList(it).length) d.append(el('span', 'att', '◆'.repeat(attList(it).length)));
    if (it.max) {
      const bar = el('span', 'dur');
      const fill = el('i');
      fill.style.width = `${Math.round((it.dur / it.max) * 100)}%`;
      bar.append(fill);
      d.append(bar);
    }
    if (this.world.player.using?.uid === it.uid) d.classList.add('using');
    if (it.ins) d.classList.add('insured');
    return d;
  }
  quickBar() {
    if (this.world?.zm?.train) return null;
    return this.quick ? this.quick.get() : null;
  }
  quickCell(id, k, p) {
    let d;
    if (id) {
      const n = p.inv.reduce((sum, s) => sum + (s.id === id ? s.n : 0), 0);
      d = this.cell({ id, n: 1, uid: -2 }, { kind: 'quick', q: String(k) });
      d.append(el('span', 'n', String(n)));
      if (n === 0) d.classList.add('q-none');
    } else {
      d = el('div', 'cell empty');
      d.dataset.kind = 'quick';
      d.dataset.q = String(k);
    }
    d.append(el('span', 'q-key', String(k + 4)));
    if (this.qedit === k) d.classList.add('q-sel');
    return d;
  }
  render(p, c) {
    const E = this.el;
    this.hideTip();
    const train = Boolean(this.world?.zm?.train);
    E.equip.replaceChildren(
      ...SLOTS.filter(([k]) => !train || k !== 'helmet').map(([k, label0]) => {
        const label = train && k === 'armor' ? '背心' : label0;
        const box = el('div', 'slot');
        box.dataset.slot = k;
        const it = slotItem(p, k);
        box.append(it ? this.cell(it, { kind: 'slot', slot: k }) : el('div', 'cell empty'));
        box.append(el('span', 'slot-label', label));
        return box;
      }),
    );
    const cap = capacity(p);
    const porter = train && ((p.tfin ?? 0) & 8) !== 0;
    const used = porter ? bagUsed(p) : p.inv.length;
    E.cap.textContent = porter ? `${used}/${cap}（只有材料佔格）` : `${p.inv.length}/${cap}`;
    const cells = [];
    const total = porter ? p.inv.length + Math.max(0, cap - used) : cap;
    for (let i = 0; i < total; i++) {
      const it = p.inv[i];
      if (!it) {
        cells.push(el('div', 'cell empty'));
        continue;
      }
      const d = this.cell(it, { kind: 'inv', uid: String(it.uid) });
      if (porter && bagFree(p, it.id)) d.classList.add('free-slot');
      cells.push(d);
    }
    E.invGrid.replaceChildren(...cells);
    E.secTitle.hidden = train;
    E.secGrid.hidden = train;
    const secure = p.secure ?? [];
    const scap = train ? 0 : secureSlots(p);
    E.secCap.textContent = `${secure.length}/${scap}`;
    const scells = [];
    for (let i = 0; i < scap; i++) scells.push(secure[i] ? this.cell(secure[i], { kind: 'sec', uid: String(secure[i].uid) }) : el('div', 'cell empty sec-empty'));
    E.secGrid.replaceChildren(...scells);
    const bar = this.quickBar();
    E.quickRow.hidden = !bar;
    if (bar) E.quickGrid.replaceChildren(...bar.map((id, k) => this.quickCell(id, k, p)));
    const editing = Boolean(bar) && this.qedit !== null;
    E.quickEdit.textContent = editing ? '完成' : '編輯';
    E.quickPick.hidden = !editing;
    if (editing) {
      E.qpNote.textContent = `第 ${this.qedit + 4} 格要放什麼？點一下放進去（背包裡沒有也可以先放）；點上面的格子換一格`;
      E.qpGrid.replaceChildren(...QUICK_MEDS.map((id) => {
        const d = this.cell({ id, n: 1, uid: -3 }, { kind: 'qpick', id });
        if (bar[this.qedit] === id) d.classList.add('q-cur');
        return d;
      }));
    }
    E.other.hidden = !c;
    E.side.hidden = !c && !this.quickBar();
    if (c) {
      const searching = c.revealed < c.items.length;
      const room = c.kind === 'stashbox' ? `（${usedSlots(c.items)}/${c.capacity ?? 60} 格，子彈、貴重品、醫療品不佔格）` : c.kind === 'tlocker' || c.kind === 'tbox' ? `（${c.items.length}/${c.capacity} 格，全隊共用，換站不會丟）` : '';
      E.otherTitle.textContent = containerName(c) + (searching ? '（搜索中…）' : room || (c.items.length ? '' : '（空的）'));
      const loot = c.items.map((it, i) => {
        if (i < c.revealed && it && Object.hasOwn(ITEMS, it.id)) return this.cell(it, { kind: 'loot', c: String(c.id), uid: String(it.uid) });
        const h = el('div', 'cell hidden-item');
        h.dataset.kind = 'hidden';
        h.append(el('span', 'q', '？'));
        if (i === c.revealed) h.append(el('span', 'prog'));
        return h;
      });
      while (loot.length < 6) loot.push(el('div', 'cell empty'));
      E.lootGrid.replaceChildren(...loot);
      E.takeAll.disabled = c.revealed === 0;
      E.sortLoot.hidden = !c.merge;
    }
    const out = this.world.safehouse ? '放進倉庫' : '丟在地上';
    const sec = train ? '' : 'Shift：放進安全包、';
    E.help.textContent = c
      ? `點箱子的東西拿走（${sec}Ctrl：拿一半；槍：Ctrl 退彈）　背包：左鍵 使用／裝備、右鍵 放進箱子　可以拖曳　E、Tab 或 ESC 關閉`
      : `左鍵：使用／裝備　右鍵：${out}　${train ? '' : 'Shift＋點：放進／拿出安全包　'}Ctrl＋點：切一半（槍：退彈）　拖曳：移動（拖到外面：${out}）　E、Tab 或 ESC 關閉`;
    if (this.drag) this.markZones();
  }
  updateProgress(c) {
    if (!c || c.revealed >= c.items.length) return;
    const bar = this.el.lootGrid.querySelector('.prog');
    if (!bar) return;
    const next = c.items[c.revealed];
    const need = next && ITEMS[next.id] ? RARITY[ITEMS[next.id].rarity].reveal : c.need ?? 1;
    bar.style.width = `${Math.min(100, (c.searchT / need) * 100)}%`;
  }
  itemAt(target) {
    const p = this.world.player;
    const cell = target.closest('[data-kind]');
    if (!cell) return null;
    const k = cell.dataset.kind;
    const uid = Number(cell.dataset.uid);
    if (k === 'inv') return p.inv.find((s) => s.uid === uid) ?? null;
    if (k === 'sec') return (p.secure ?? []).find((s) => s.uid === uid) ?? null;
    if (k === 'slot') return slotItem(p, cell.dataset.slot);
    if (k === 'loot') return this.looting()?.items.find((s) => s.uid === uid) ?? null;
    if (k === 'quick') {
      const id = this.quickBar()?.[Number(cell.dataset.q)];
      return id ? { id, n: 1 } : null;
    }
    if (k === 'qpick') return Object.hasOwn(MEDS, cell.dataset.id) ? { id: cell.dataset.id, n: 1 } : null;
    return null;
  }
  sourceAt(target) {
    const cell = target.closest('[data-kind]');
    if (!cell) return null;
    const kind = cell.dataset.kind;
    if (kind === 'slot') {
      const it = slotItem(this.world.player, cell.dataset.slot);
      return it ? { kind, slot: cell.dataset.slot, uid: it.uid } : null;
    }
    if (kind === 'quick') {
      const id = this.quickBar()?.[Number(cell.dataset.q)];
      return id ? { kind, q: Number(cell.dataset.q), uid: -1, id } : null;
    }
    if (kind !== 'inv' && kind !== 'sec' && kind !== 'loot') return null;
    return { kind, uid: Number(cell.dataset.uid), c: Number(cell.dataset.c) };
  }
  itemOf(src) {
    const p = this.world.player;
    if (src.kind === 'inv') return p.inv.find((s) => s.uid === src.uid) ?? null;
    if (src.kind === 'sec') return (p.secure ?? []).find((s) => s.uid === src.uid) ?? null;
    if (src.kind === 'slot') return slotItem(p, src.slot);
    if (src.kind === 'loot') return this.looting()?.items.find((s) => s && s.uid === src.uid) ?? null;
    if (src.kind === 'quick') return this.quickBar()?.[src.q] === src.id ? { id: src.id, n: 1, uid: -1 } : null;
    return null;
  }
  onDown(e) {
    if (!this.world || (e.button !== 0 && e.button !== 2)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.target.closest('.sort-inv')) {
      if (e.button === 0) this.queue.push({ op: 'sort', what: 'inv' });
      return;
    }
    if (e.target.closest('.sort-loot')) {
      const c = this.looting();
      if (e.button === 0 && c) this.queue.push({ op: 'sort', what: 'stash', c: c.id });
      return;
    }
    if (e.target.closest('.take-all')) {
      const c = this.looting();
      if (e.button === 0 && c) this.queue.push({ op: 'takeAll', c: c.id });
      return;
    }
    if (e.target.closest('.quick-edit, .qp-done')) {
      if (e.button === 0) this.qedit = this.qedit === null && !e.target.closest('.qp-done') ? 0 : null;
      return;
    }
    if (e.target.closest('.qp-clear')) {
      if (e.button === 0 && this.qedit !== null) this.setQuick(this.qedit, null);
      return;
    }
    const pick = e.target.closest('[data-kind="qpick"]');
    if (pick) {
      if (e.button === 0 && this.qedit !== null && Object.hasOwn(MEDS, pick.dataset.id)) this.setQuick(this.qedit, pick.dataset.id);
      return;
    }
    const qc = e.target.closest('[data-kind="quick"]');
    if (qc && e.button === 0 && (this.qedit !== null || !this.quickBar()?.[Number(qc.dataset.q)])) {
      this.qedit = Number(qc.dataset.q);
      return;
    }
    const src = this.sourceAt(e.target);
    if (!src) return;
    if (e.button === 0) this.press = { src, x: e.clientX, y: e.clientY, shift: e.shiftKey, ctrl: e.ctrlKey };
    else this.act(src, { right: true, shift: e.shiftKey, ctrl: e.ctrlKey });
  }
  act(src, { right, shift, ctrl }) {
    const c = this.looting();
    const uid = src.uid;
    if (src.kind === 'quick') {
      if (right) this.setQuick(src.q, null);
      else this.quick?.use(src.q);
      return;
    }
    if (src.kind === 'loot') {
      if (right || !c || src.c !== c.id) return;
      const it = c.items.find((s) => s && s.uid === uid);
      if (shift && !this.world.zm?.train) this.queue.push({ op: 'take', c: c.id, uid, to: 'secure' });
      else if (ctrl && it && ITEMS[it.id].cat === 'weapon') this.queue.push({ op: 'unload', c: c.id, uid });
      else if (ctrl && it && it.n > 1) this.queue.push({ op: 'take', c: c.id, uid, n: Math.ceil(it.n / 2) });
      else this.queue.push({ op: 'take', c: c.id, uid });
    } else if (src.kind === 'sec') {
      if (ctrl) this.queue.push({ op: 'split', from: 'secure', uid });
      else if (right) this.queue.push(c ? { op: 'store', from: 'secure', c: c.id, uid } : { op: 'drop', from: 'secure', uid });
      else this.queue.push({ op: 'unsecure', from: 'secure', uid });
    } else if (src.kind === 'slot') {
      if (ctrl && !right && (src.slot === 'w0' || src.slot === 'w1')) this.queue.push({ op: 'unload', uid });
      else this.queue.push({ op: 'unequip', slot: src.slot });
    } else if (src.kind === 'inv') {
      const it = this.world.player.inv.find((s) => s.uid === uid);
      if (!it) return;
      const cat = ITEMS[it.id].cat;
      if (ctrl && !right && cat === 'weapon') this.queue.push({ op: 'unload', uid });
      else if (ctrl && !right) this.queue.push({ op: 'split', uid });
      else if (shift && !right && !this.world.zm?.train) this.queue.push({ op: 'secure', uid });
      else if (right) this.queue.push(c ? { op: 'store', c: c.id, uid } : { op: 'drop', uid });
      else if (USABLE.has(cat)) this.queue.push(cat === 'med' || cat === 'ttool' ? { op: 'use', uid } : { op: 'equip', uid });
      else if (c) this.queue.push({ op: 'store', c: c.id, uid });
    }
    this.hideTip();
  }
  onDragMove(e) {
    if (!this.world) return;
    if (this.press && !this.drag) {
      if (Math.hypot(e.clientX - this.press.x, e.clientY - this.press.y) < DRAG_PX) return;
      this.startDrag(this.press.src);
    }
    const d = this.drag;
    if (!d) return;
    d.ghost.style.left = `${e.clientX}px`;
    d.ghost.style.top = `${e.clientY}px`;
    const zone = this.zoneEl(this.zoneAt(e.clientX, e.clientY));
    if (zone !== d.hover) {
      d.hover?.classList.remove('drop-hover');
      d.hover = zone && zone.classList.contains('drop-ok') ? zone : null;
      d.hover?.classList.add('drop-hover');
    }
  }
  onUp(e) {
    if (e.button !== 0) return;
    const press = this.press;
    this.press = null;
    if (this.drag) {
      const { src, it } = this.drag;
      const dst = this.zoneAt(e.clientX, e.clientY);
      this.cancelDrag();
      const now = this.itemOf(src);
      if (!now || now.uid !== it.uid || now.id !== it.id) return;
      if (src.kind === 'quick' || dst.zone === 'quick') this.dropQuick(src, dst, now);
      else this.queue.push(...this.dropActions(src, dst, now));
      return;
    }
    if (press && this.world && this.open) this.act(press.src, { right: false, shift: press.shift, ctrl: press.ctrl });
  }
  startDrag(src) {
    const it = this.itemOf(src);
    if (!it) {
      this.press = null;
      return;
    }
    const ghost = el('div', `cell drag-ghost r-${ITEMS[it.id].rarity}`);
    const img = el('img');
    img.src = this.icons[it.id];
    img.alt = '';
    ghost.append(img);
    if (it.n > 1) ghost.append(el('span', 'n', String(it.n)));
    this.root.append(ghost);
    this.drag = { src, it, ghost, hover: null };
    this.root.classList.add('dragging');
    this.hideTip();
    this.markZones();
  }
  cancelDrag() {
    this.press = null;
    const d = this.drag;
    if (!d) return;
    d.ghost.remove();
    this.drag = null;
    this.root.classList.remove('dragging');
    for (const z of this.root.querySelectorAll('.drop-ok, .drop-hover, .drag-src')) z.classList.remove('drop-ok', 'drop-hover', 'drag-src');
  }
  zoneAt(x, y) {
    const t = document.elementFromPoint(x, y);
    if (!t || !t.closest('.inv-panel')) return { zone: 'out' };
    const cell = t.closest('[data-kind]');
    const box = t.closest('.slot');
    if (box) return { zone: 'slot', slot: box.dataset.slot };
    if (t.closest('.sec-grid')) return { zone: 'sec', onto: cell?.dataset.kind === 'sec' ? Number(cell.dataset.uid) : null };
    if (t.closest('.inv-grid')) return { zone: 'inv', onto: cell?.dataset.kind === 'inv' ? Number(cell.dataset.uid) : null };
    if (t.closest('.quick-grid')) return { zone: 'quick', q: cell?.dataset.kind === 'quick' ? Number(cell.dataset.q) : null };
    if (t.closest('.loot-part')) return { zone: 'loot', onto: cell?.dataset.kind === 'loot' ? Number(cell.dataset.uid) : null };
    return { zone: 'none' };
  }
  zoneEl(z) {
    if (z.zone === 'slot') return this.el.equip.querySelector(`.slot[data-slot="${z.slot}"]`);
    if (z.zone === 'sec') return this.el.secGrid;
    if (z.zone === 'inv') return this.el.invGrid;
    if (z.zone === 'loot') return this.el.other.hidden ? null : this.el.other;
    if (z.zone === 'quick') return this.el.quickRow.hidden ? null : this.el.quickGrid;
    return null;
  }
  markZones() {
    const d = this.drag;
    if (!d) return;
    const zones = [
      [this.el.invGrid, { zone: 'inv', onto: null }],
      [this.el.secGrid, { zone: 'sec', onto: null }],
      [this.el.other, { zone: 'loot', onto: null }],
      [this.el.quickGrid, { zone: 'quick', q: null }],
      ...SLOTS.map(([k]) => [this.el.equip.querySelector(`.slot[data-slot="${k}"]`), { zone: 'slot', slot: k }]),
    ];
    for (const [node, z] of zones) {
      if (!node) continue;
      const ok = z.zone === 'quick' ? ITEMS[d.it.id].cat === 'med' : d.src.kind !== 'quick' && !(z.zone === 'loot' && node.hidden) && this.dropActions(d.src, z, d.it).length > 0;
      node.classList.toggle('drop-ok', ok);
    }
    const sel = d.src.kind === 'slot' ? `.slot[data-slot="${d.src.slot}"] .cell` : d.src.kind === 'quick' ? `[data-kind="quick"][data-q="${d.src.q}"]` : `[data-kind="${d.src.kind}"][data-uid="${d.src.uid}"]`;
    this.root.querySelector(sel)?.classList.add('drag-src');
  }
  setQuick(k, id) {
    const bar = this.quickBar();
    if (!bar || k < 0 || k >= bar.length) return;
    const next = [...bar];
    const other = id ? next.indexOf(id) : -1;
    if (other >= 0 && other !== k) next[other] = next[k];
    next[k] = id;
    this.quick.set(next);
  }
  dropQuick(src, dst, it) {
    if (dst.zone === 'quick') {
      if (ITEMS[it.id].cat !== 'med') return;
      const bar = this.quickBar();
      if (!bar) return;
      const k = dst.q ?? bar.indexOf(null);
      if (k < 0) return;
      if (src.kind === 'quick') {
        const next = [...bar];
        [next[src.q], next[k]] = [next[k], next[src.q]];
        this.quick.set(next);
      } else this.setQuick(k, it.id);
    } else if (src.kind === 'quick') {
      this.setQuick(src.q, null);
    }
  }
  dropActions(src, dst, it) {
    const c = this.looting();
    const uid = src.uid;
    const cat = ITEMS[it.id].cat;
    const fits = dst.zone === 'slot' && slotFits(cat, dst.slot);
    const onto = dst.onto ?? null;
    const target = onto !== null && onto !== uid && dst.zone !== src.kind ? this.itemOf({ kind: dst.zone, uid: onto }) : null;
    const swapTo = (to) => ({ op: 'swap', from: LIST_OF[src.kind], to, uid, with: target.uid, ...(c ? { c: c.id } : {}) });
    const slotOk = (t) => t && slotFits(ITEMS[t.id].cat, src.slot);
    if (src.kind === 'inv') {
      if (dst.zone === 'inv') return onto === uid ? [] : [{ op: 'move', uid, onto: onto ?? -1 }];
      if (dst.zone === 'sec') return !canSecure(it.id) ? [] : target ? [swapTo('secure')] : [{ op: 'secure', uid }];
      if (dst.zone === 'loot') return !c ? [] : target ? [swapTo('loot')] : [{ op: 'store', c: c.id, uid }];
      if (fits) return [{ op: 'equip', uid, slot: dst.slot }];
      if (dst.zone === 'out') return [{ op: 'drop', uid }];
    } else if (src.kind === 'sec') {
      if (dst.zone === 'sec') return onto === uid ? [] : [{ op: 'move', from: 'secure', uid, onto: onto ?? -1 }];
      if (dst.zone === 'inv') return target && canSecure(target.id) ? [swapTo('inv')] : [{ op: 'unsecure', from: 'secure', uid }];
      if (dst.zone === 'loot') return !c ? [] : target && canSecure(target.id) ? [swapTo('loot')] : [{ op: 'store', from: 'secure', c: c.id, uid }];
      if (dst.zone === 'out') return [{ op: 'drop', from: 'secure', uid }];
    } else if (src.kind === 'loot') {
      if (!c || src.c !== c.id) return [];
      if (dst.zone === 'inv') return target ? [swapTo('inv')] : [{ op: 'take', c: c.id, uid }];
      if (dst.zone === 'sec') return !canSecure(it.id) ? [] : target ? [swapTo('secure')] : [{ op: 'take', c: c.id, uid, to: 'secure' }];
      if (fits) return [{ op: 'equipLoot', c: c.id, uid, slot: dst.slot }];
    } else if (src.kind === 'slot') {
      if (dst.zone === 'inv') return slotOk(target) ? [{ op: 'equip', uid: target.uid, slot: src.slot }] : [{ op: 'unequip', slot: src.slot }];
      if (dst.zone === 'slot' && dst.slot !== src.slot && GUN_SLOTS.has(src.slot) && GUN_SLOTS.has(dst.slot)) return [{ op: 'swapWeapons' }];
      if (dst.zone === 'loot') return !c ? [] : slotOk(target) ? [{ op: 'equipLoot', c: c.id, uid: target.uid, slot: src.slot }] : [{ op: 'slotTo', slot: src.slot, to: 'store', c: c.id }];
      if (dst.zone === 'out') return [{ op: 'slotTo', slot: src.slot, to: 'drop' }];
    }
    return [];
  }
  onHover(e) {
    if (!this.world) return;
    if (this.drag) return this.hideTip();
    const tip = this.el.tip;
    const cell = e.target.closest('[data-kind]');
    if (cell && cell.dataset.kind === 'hidden') {
      tip.replaceChildren(el('div', 't-sub', '還沒搜到'));
    } else {
      const it = this.itemAt(e.target);
      if (!it) return this.hideTip();
      const d = ITEMS[it.id];
      const name = el('div', 't-name', d.name);
      name.style.color = RARITY[d.rarity].color;
      tip.replaceChildren(
        name,
        el('div', 't-sub', `${RARITY[d.rarity].name}・${this.world?.zm?.train && d.cat === 'valuable' ? '貴重品（跟商人換零件）' : CATEGORY_NAME[d.cat]}`),
        ...describe(it, Boolean(this.world?.zm?.train)).map((line) => el('div', '', line)),
        ...(cell && cell.dataset.kind === 'inv' && canSecure(it.id) && !this.world?.zm?.train ? [el('div', 't-sub', 'Shift＋點：放進安全包')] : []),
        ...(cell && cell.dataset.kind === 'sec' ? [el('div', 't-sub', '在安全包裡：死了也帶得出去。點一下拿回背包')] : []),
        ...(cell && ['inv', 'slot', 'loot'].includes(cell.dataset.kind) && d.cat === 'weapon' && it.mag > 0 ? [el('div', 't-sub', `Ctrl＋點：退彈（${it.mag} 發退到背包）`)] : []),
        ...(it.ins ? [el('div', 't-sub', '已保險（這一局）：死掉、失蹤會送回來，被別人撿走就回不來')] : []),
        ...(cell && cell.dataset.kind === 'quick' ? [el('div', 't-sub', `快捷欄：按 ${Number(cell.dataset.q) + 4} 或點一下使用（用背包裡的），右鍵清掉；按「編輯」換別的`)] : []),
        ...(cell && cell.dataset.kind === 'qpick' && this.qedit !== null ? [el('div', 't-sub', `點一下放進快捷欄第 ${this.qedit + 4} 格`)] : []),
        el('div', 't-desc', (this.world?.zm?.train && TRAIN_DESC[it.id]) || d.desc),
      );
    }
    tip.hidden = false;
    const r = this.root.getBoundingClientRect();
    const x = e.clientX - r.left + 14;
    const y = e.clientY - r.top + 14;
    tip.style.left = `${Math.min(x, r.width - tip.offsetWidth - 4)}px`;
    tip.style.top = `${Math.min(y, r.height - tip.offsetHeight - 4)}px`;
  }
  hideTip() {
    this.el.tip.hidden = true;
  }
}
