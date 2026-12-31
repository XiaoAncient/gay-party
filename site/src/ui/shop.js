import { ITEMS, RARITY, CATEGORY_NAME } from '../data/items.js';
import { sortItems } from '../sim/inventory.js';
import { benchRepairCost } from '../data/workbench.js';
import { describe } from './inventory.js';
import { buy, sell, sellPrice, buyPack, aidReady, claimAid, AID_TEXT } from '../sim/trader.js';
import { repairables, repairAtBench, countMaterial, affixables, rerollAffixes, refineAffixes, craftAmmo, reloaderLevel, repairDiscount, dismantlables, dismantleMaterials, dismantleUses, dismantleAt, dismantleRate, attachLevel, attachGuns, looseAttachments, attachTo, detachFrom, craftAttachment, craftMed, medbayLevel } from '../sim/bench.js';
import { ATT_SLOT_NAME, itemSlots, attFits, attList, attEffectText } from '../data/attachments.js';
import { ATT_RECIPES } from '../data/workbench.js';
import { AMMO_RECIPES, MED_RECIPES } from '../data/workbench.js';
import { AMMO, WEAPONS } from '../data/items.js';
import { REROLL_COST, REFINE_COST, affixText } from '../data/affixes.js';
import { UPGRADES, UPGRADE_KEYS, cleanUpgrades, upgradeBonus } from '../data/upgrades.js';
import { buyUpgrade, nextLevel } from '../sim/upgrades.js';
import { readTabs, mapPage, guidePage } from './reader.js';
import { insurable, premium, carried, insuredCount, insure, uninsure, claimInsurance, insMax, insRate } from '../sim/insurance.js';
import { usedSlots } from '../sim/stash.js';
import { TestPanel } from './testpanel.js';
import { fieldRecipe, carriedCount, nearReloader, FIELD } from '../sim/reloader.js';
import { renderHeistPrep, clickHeistPrep } from './heistprep.js';
import { renderTrainDepot, clickTrainDepot } from './traindepot.js';
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const money = (n) => `${n.toLocaleString()} 元`;
export class ShopUI {
  constructor(root, icons) {
    this.root = root;
    this.icons = icons;
    this.mode = null;
    this.sig = '';
    this.world = null;
    this.profile = null;
    this.confirm = null;
    this.heistTab = 'gear';
    this.depotTab = 'tal';
    this.tab = 'repair';
    this.test = new TestPanel(this);
    this.onTest = null;
    root.hidden = true;
    root.innerHTML = `
      <div class="shop-panel">
        <div class="shop-head"><h3 class="shop-title"></h3><span class="shop-money"></span></div>
        <div class="shop-body"></div>
        <div class="shop-status"></div>
        <div class="shop-help"></div>
      </div>
      <div class="tooltip" hidden></div>`;
    const $ = (s) => root.querySelector(s);
    this.el = { title: $('.shop-title'), money: $('.shop-money'), body: $('.shop-body'), status: $('.shop-status'), help: $('.shop-help'), tip: $('.tooltip') };
    root.addEventListener('mousedown', (e) => this.onClick(e));
    root.addEventListener('mousemove', (e) => this.onHover(e));
    root.addEventListener('mouseleave', () => this.hideTip());
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  get open() {
    return !this.root.hidden;
  }
  show(mode, sub) {
    this.mode = mode;
    this.tab = 'repair';
    if (mode === 'read') this.readTab = sub === 'guide' ? 'guide' : readTabs()[0][0];
    if (mode === 'test') {
      this.world = sub;
      this.test.reset(sub);
    }
    if (mode === 'reload') this.station = { x: sub.x, y: sub.y };
    this.root.hidden = false;
    this.sig = '';
    this.say('');
  }
  close() {
    this.root.hidden = true;
    this.mode = null;
    this.hideTip();
  }
  say(text, bad = false) {
    this.el.status.textContent = text;
    this.el.status.classList.toggle('bad', bad);
    if (this.onSay && text && !text.startsWith('再按一次')) this.onSay(bad);
  }
  update(world, profile) {
    this.world = world;
    this.profile = profile;
    if (this.open && this.mode === 'reload') {
      const p = world.player;
      if (!p || p.dead || p.downed || p.result || world.safehouse || !nearReloader(world, p, this.station.x, this.station.y)) return this.close();
      const sig = JSON.stringify([...p.inv, ...(p.secure ?? [])].map((s) => [s.id, s.n]));
      if (sig !== this.sig) {
        this.sig = sig;
        this.render();
      }
      return;
    }
    if (this.open && this.mode === 'test') {
      if (!world.test) return this.close();
      const sig = this.test.sig(world);
      if (sig !== this.sig) {
        this.sig = sig;
        this.render();
      }
      return;
    }
    if (this.open && this.mode === 'tdepot') {
      if (!profile || !world.safehouse) return this.close();
      const sig = JSON.stringify([this.depotTab, profile.train ?? null]);
      if (sig !== this.sig) {
        this.sig = sig;
        this.render();
      }
      return;
    }
    if (this.open && this.mode === 'heist') {
      if (!profile || !world.safehouse) return this.close();
      const sig = JSON.stringify([this.heistTab, profile.heist]);
      if (sig !== this.sig) {
        this.sig = sig;
        this.render();
      }
      return;
    }
    if (!this.open || !world.safehouse) return;
    const p = world.player;
    const stash = world.stash;
    const affs = [...p.weapons, p.melee, p.armor, p.helmet, ...p.inv, ...stash.items].map((s) => s && [s.aff, s.att, s.mag]);
    const sig = JSON.stringify([this.mode, profile.money, affs, p.inv.map((s) => [s.uid, s.n]), stash.items.map((s) => [s.uid, s.n, s.dur]),
      [p.armor, p.helmet].map((s) => s && [s.uid, s.dur]), profile.trader?.stock.map((s) => s.n), this.tab, profile.upgrades, profile.aidOk, this.readTab, carried(p).map((s) => s.ins ?? ''), (profile.insReturn ?? []).length]);
    if (sig === this.sig) return;
    this.sig = sig;
    this.render();
  }
  cell(it, attrs, extra) {
    const d = el('div', `cell r-${ITEMS[it.id].rarity}`);
    Object.assign(d.dataset, attrs);
    const img = el('img');
    img.src = this.icons[it.id];
    img.alt = ITEMS[it.id].name;
    img.draggable = false;
    d.append(img);
    if (it.n > 1) d.append(el('span', 'n', String(it.n)));
    if (it.aff && it.aff.length) d.append(el('span', 'aff', '✦'.repeat(it.aff.length)));
    if (attList(it).length) d.append(el('span', 'att', '◆'.repeat(attList(it).length)));
    if (it.max) {
      const bar = el('span', 'dur');
      const fill = el('i');
      fill.style.width = `${Math.round((it.dur / it.max) * 100)}%`;
      bar.append(fill);
      d.append(bar);
    }
    if (!extra) return d;
    const box = el('div', 'shop-item');
    box.append(d, el('span', 'price', extra));
    return box;
  }
  grid(items, kind, extra) {
    const g = el('div', 'grid');
    g.append(...items.map((it) => this.cell(it, { kind, uid: String(it.uid) }, extra ? extra(it) : undefined)));
    if (!items.length) g.append(el('div', 'shop-empty', '（空的）'));
    return g;
  }
  render() {
    const E = this.el;
    if (this.mode === 'test') {
      this.hideTip();
      return this.test.render(E, this.world);
    }
    if (this.mode === 'reload') {
      this.hideTip();
      E.title.textContent = '裝彈台';
      E.money.textContent = '';
      E.body.replaceChildren(this.fieldCraftList());
      E.help.textContent = `野外做子彈不用錢，但火藥要安全屋的 ${FIELD.powderMul} 倍（碳化鎢彈芯一樣）　素材先從背包拿，不夠再從安全包拿　做好的放進背包　做的時候有一點聲音　ESC 或 E 關閉`;
      return;
    }
    if (this.mode === 'heist') {
      this.hideTip();
      return renderHeistPrep(E, this.profile.heist, this.heistTab);
    }
    if (this.mode === 'tdepot') {
      this.hideTip();
      return renderTrainDepot(E, this.profile.train, this.depotTab);
    }
    const p = this.world.player;
    const stash = this.world.stash;
    E.money.textContent = `你的錢：${money(this.profile.money)}`;
    this.hideTip();
    if (this.mode === 'read') return this.renderRead();
    if (this.mode === 'trade') {
      E.title.textContent = '商人';
      const stock = el('div', 'grid');
      (this.profile.trader?.stock ?? []).forEach((s, i) => {
        if (s.n <= 0) return;
        const it = { id: s.id, n: s.n, uid: -1 - i };
        const c = this.cell(it, { kind: 'stock', i: String(i) }, `${s.price * buyPack(s.id)}`);
        stock.append(c);
      });
      const left = el('section', 'shop-col');
      const aid = el('div', 'aid-box');
      const ready = aidReady(this.profile);
      aid.append(el('div', 'aid-text', ready ? `免費補給：${AID_TEXT}（每一局可以領一次）` : '免費補給已經領了。打完下一局（被打死、撤離，或待滿 3 分鐘）再來領'));
      const ab = el('button', 'bench-go', ready ? '領取' : '已領取');
      ab.dataset.kind = 'aid';
      ab.disabled = !ready;
      aid.append(ab);
      left.append(aid);
      const back = this.profile.insReturn ?? [];
      if (back.length) {
        const box = el('div', 'aid-box');
        box.append(el('div', 'aid-text', `保險送回來的東西：${back.map((d) => ITEMS[d.id]?.name ?? d.id).join('、')}`));
        const b = el('button', 'bench-go', '領取');
        b.dataset.kind = 'insback';
        box.append(b);
        left.append(box);
      }
      left.append(this.insuranceBox(p));
      left.append(el('h4', '', '商人的貨（點一下買；子彈一次一包 20 發）'), stock);
      const right = el('section', 'shop-col');
      const priceOf = (it) => String(sellPrice(it));
      const head = (text, kind) => {
        const h = el('h4', '', text);
        const b = el('button', 'sort-btn', '整理');
        b.dataset.kind = kind;
        h.append(' ', b);
        return h;
      };
      right.append(head('你的背包（點一下賣）', 'sortinv'), this.grid(p.inv, 'inv', priceOf));
      right.append(head(`倉庫（${usedSlots(stash.items)}/${stash.capacity} 格，子彈、貴重品、醫療品不佔格）`, 'sortstash'), this.grid(stash.items, 'stash', priceOf));
      E.body.replaceChildren(left, right);
      E.help.textContent = '格子下面的數字是價錢　貴重品、素材照原價收購，其他東西打折　身上裝備的東西要先卸到背包才能賣　ESC 或 E 關閉';
    } else if (this.tab === 'affix') {
      E.title.textContent = '工作檯';
      E.body.replaceChildren(this.benchWrap(this.affixList()));
      E.help.textContent = '改造：詞條整個重抽（種類、階級都隨機，原本的會不見）　精煉：用霧之心把所有詞條升到最高階　滑鼠移到格子上看詳細數值　ESC 或 E 關閉';
    } else if (this.tab === 'ammo') {
      E.title.textContent = '工作檯';
      E.body.replaceChildren(this.benchWrap(this.craftList()));
      E.help.textContent = '裝彈台幾級，就做得出幾階的子彈　幾階的子彈就要幾個火藥，高穿甲彈還要 1 個碳化鎢彈芯　素材先從背包拿，不夠再從倉庫拿　做好的放進背包，放不下就放倉庫　ESC 或 E 關閉';
    } else if (this.tab === 'med') {
      E.title.textContent = '工作檯';
      E.body.replaceChildren(this.benchWrap(this.medList()));
      E.help.textContent = '醫療站幾級，就做得出幾級的醫療品　素材先從背包拿，不夠再從倉庫拿（用醫療品當素材的也一樣）　做好的放進背包，放不下就放倉庫　滑鼠移到格子上看效果　ESC 或 E 關閉';
    } else if (this.tab === 'attach') {
      E.title.textContent = '工作檯';
      E.body.replaceChildren(this.benchWrap(this.attachList()));
      E.help.textContent = '點槍上裝著的配件：拆下來（放背包，放不下放倉庫）　點下面列出的配件：裝上去（同一格原本的會換下來）　配件裝在槍上，死了跟著槍掉　滑鼠移到格子上看效果　ESC 或 E 關閉';
    } else if (this.tab === 'dismantle') {
      E.title.textContent = '工作檯';
      E.body.replaceChildren(this.benchWrap(this.dismantleList()));
      E.help.textContent = '分解：把背包、倉庫裡用不到的東西拆成素材（身上裝備的要先卸下來）　拆出來的素材一定比直接賣掉便宜，缺素材的時候再拆　槍裡的子彈會退回來　ESC 或 E 關閉';
    } else if (this.tab === 'upgrade') {
      E.title.textContent = '工作檯';
      E.body.replaceChildren(this.benchWrap(this.upgradeList()));
      E.help.textContent = '升級是永久的，死掉也不會不見　素材先從背包拿，不夠再從倉庫拿　ESC 或 E 關閉';
    } else {
      E.title.textContent = '工作檯';
      const list = el('div', 'bench-list');
      const rows = repairables(p, stash);
      for (const { it, where } of rows) {
        const d = ITEMS[it.id];
        const cost = benchRepairCost(it, repairDiscount(this.profile));
        const row = el('div', 'bench-row');
        row.append(this.cell(it, { kind: 'bench', uid: String(it.uid) }));
        const info = el('div', 'bench-info');
        const name = el('div', 'bench-name', `${d.name}（${where}）`);
        name.style.color = RARITY[d.rarity].color;
        info.append(name, el('div', '', `耐久 ${Math.ceil(it.dur)}／${it.max}（全新 ${d.dur}）`));
        const mats = Object.entries(cost.materials).map(([id, n]) => `${ITEMS[id].name} ${countMaterial(p, stash, id)}/${n}`);
        info.append(el('div', 'bench-cost', cost.points ? `修到滿：${money(cost.money)}${mats.length ? '、' + mats.join('、') : ''}` : '不需要修理'));
        row.append(info);
        const btn = el('button', 'bench-go', '修理');
        btn.dataset.kind = 'repair';
        btn.dataset.uid = String(it.uid);
        btn.disabled = !cost.points;
        row.append(btn);
        list.append(row);
      }
      if (!rows.length) list.append(el('div', 'shop-empty', '身上、背包、倉庫裡都沒有防彈衣或頭盔'));
      E.body.replaceChildren(this.benchWrap(list));
      E.help.textContent = '工作檯修理會修到滿，不會降低最大耐久（野外的修補包會）　素材先從背包拿，不夠再從倉庫拿　ESC 或 E 關閉';
    }
  }
  benchWrap(content) {
    const w = el('div', 'bench-wrap');
    w.append(this.tabs(), content);
    return w;
  }
  insuranceBox(p) {
    const box = el('div', 'ins-box');
    const n = insuredCount(p);
    const max = insMax(this.profile);
    box.append(el('h4', '', `裝備保險（${n}/${max}）：死掉、失蹤時送回來（槍的彈匣是空的），但被別人撿走就回不來。保費是價值的 ${Math.round(insRate(this.profile) * 100)}%，只保這一局`));
    const list = el('div', 'ins-list');
    for (const it of carried(p).filter(insurable)) {
      const row = el('div', 'ins-row');
      row.append(this.cell(it, { kind: 'insitem', uid: String(it.uid) }));
      row.append(el('span', 'ins-name', ITEMS[it.id].name));
      const cost = money(premium(it, this.profile));
      const b = el('button', 'bench-go', it.ins ? `取消（退 ${cost}）` : `保險 ${cost}`);
      b.dataset.kind = it.ins ? 'unins' : 'ins';
      b.dataset.uid = String(it.uid);
      b.disabled = !it.ins && n >= max;
      row.append(b);
      list.append(row);
    }
    if (!list.children.length) list.append(el('div', 'shop-empty', '身上沒有可以保險的東西（槍、近戰武器、防彈衣、頭盔、背包）'));
    box.append(list);
    return box;
  }
  renderRead() {
    const E = this.el;
    E.title.textContent = '地圖和筆記';
    E.money.textContent = '';
    const bar = el('div', 'bench-tabs');
    for (const [k, name] of readTabs()) {
      const b = el('button', `bench-tab${this.readTab === k ? ' on' : ''}`, name);
      b.dataset.kind = 'rtab';
      b.dataset.tab = k;
      bar.append(b);
    }
    const id = this.readTab.startsWith('map:') ? this.readTab.slice(4) : null;
    const page = id ? mapPage(id, this.mapImage ? this.mapImage(id) : 'error') : guidePage();
    const wrap = el('div', 'read-wrap');
    wrap.append(bar, page);
    E.body.replaceChildren(wrap);
    E.help.textContent = '上面的分頁切換地圖和基礎知識　ESC、E 或 Tab 關閉';
  }
  tabs() {
    const bar = el('div', 'bench-tabs');
    for (const [k, name] of [['repair', '修理護甲'], ['affix', '改造詞條'], ['attach', '配件'], ['ammo', '做子彈'], ['med', '做醫療品'], ['dismantle', '分解'], ['upgrade', '升級安全屋']]) {
      const b = el('button', `bench-tab${this.tab === k ? ' on' : ''}`, name);
      b.dataset.kind = 'tab';
      b.dataset.tab = k;
      bar.append(b);
    }
    return bar;
  }
  affixList() {
    const p = this.world.player;
    const stash = this.world.stash;
    const list = el('div', 'bench-list');
    const cost = (c) => [money(c.money), ...Object.entries(c.mats).map(([id, n]) => `${ITEMS[id].name} ${countMaterial(p, stash, id)}/${n}`)].join('、');
    const rows = affixables(p, stash);
    for (const { it, where } of rows) {
      const d = ITEMS[it.id];
      const row = el('div', 'bench-row');
      row.append(this.cell(it, { kind: 'bench', uid: String(it.uid) }));
      const info = el('div', 'bench-info');
      const name = el('div', 'bench-name', `${d.name}（${where}）${it.ins ? '　保了險，不能改造' : ''}`);
      name.style.color = RARITY[d.rarity].color;
      info.append(name);
      if (it.ins) row.classList.add('dim');
      if (it.aff && it.aff.length) for (const a of it.aff) info.append(el('div', 'bench-aff', `✦ ${affixText(a)}`));
      else info.append(el('div', 't-desc', '沒有詞條'));
      info.append(el('div', 'bench-cost', `改造：${cost(REROLL_COST[d.rarity])}`));
      if (it.aff && it.aff.some((a) => a.t < 3)) info.append(el('div', 'bench-cost', `精煉：${cost(REFINE_COST)}`));
      row.append(info);
      const btns = el('div', 'bench-btns');
      const b1 = el('button', 'bench-go', '改造');
      b1.dataset.kind = 'reroll';
      b1.dataset.uid = String(it.uid);
      btns.append(b1);
      if (it.aff && it.aff.some((a) => a.t < 3)) {
        const b2 = el('button', 'bench-go', '精煉');
        b2.dataset.kind = 'refine';
        b2.dataset.uid = String(it.uid);
        btns.append(b2);
      }
      row.append(btns);
      list.append(row);
    }
    if (!rows.length) list.append(el('div', 'shop-empty', '身上、背包、倉庫裡沒有可以改造的東西（槍、近戰武器、防彈衣、頭盔）'));
    return list;
  }
  craftList() {
    const p = this.world.player;
    const stash = this.world.stash;
    const lv = reloaderLevel(this.profile);
    const u = UPGRADES.reloader;
    const list = el('div', 'bench-list');
    const have = (id) => countMaterial(p, stash, id);
    list.append(el('div', 'bench-cost', `火藥 ${have('loot_powder')}　碳化鎢彈芯 ${have('loot_core')}（背包＋倉庫）　${u.name} ${lv} 級：${u.labels[lv]}`));
    if (lv <= 0) {
      const l1 = u.levels[0];
      list.append(el('div', 'bench-cost', `還沒有${u.name}：到「升級安全屋」分頁蓋（${[money(l1.money), ...Object.entries(l1.mats).map(([id, n]) => `${ITEMS[id].name} ${n}`)].join('、')}）`));
    }
    list.append(el('div', 't-desc', '火藥：木箱、藏匿點、武器箱常常有，拾荒者、傭兵、狙擊手身上也有；炸藥庫、火藥庫裡最多。碳化鎢彈芯：傭兵、狙擊手身上偶爾有，祠主、工頭、王牌狙擊手一定有，武器箱偶爾有，炸藥庫、火藥庫內室的武器箱更常有。地圖上也有裝彈台（炸藥庫、火藥庫、獵人小屋、槍械店、下水道的倉庫），可以用身上的火藥做子彈。'));
    const guns = [...p.weapons, ...p.inv, ...stash.items].filter((s) => s && Object.hasOwn(WEAPONS, s.id));
    const mine = new Set(guns.map((g) => WEAPONS[g.id].caliber));
    const calibers = [...new Set(Object.values(AMMO).map((a) => a.caliber))];
    const ids = Object.keys(AMMO_RECIPES).filter((id) => AMMO[id]);
    ids.sort((a, b) => {
      const ca = AMMO[a].caliber;
      const cb = AMMO[b].caliber;
      if (mine.has(ca) !== mine.has(cb)) return mine.has(ca) ? -1 : 1;
      if (ca !== cb) return calibers.indexOf(ca) - calibers.indexOf(cb);
      return AMMO[a].tier - AMMO[b].tier;
    });
    for (const id of ids) {
      const r = AMMO_RECIPES[id];
      const a = AMMO[id];
      const d = ITEMS[id];
      const row = el('div', `bench-row${mine.has(a.caliber) ? '' : ' dim'}`);
      row.append(this.cell({ id, n: r.n }, { kind: 'recipe', id, n: String(r.n) }));
      const info = el('div', 'bench-info');
      const name = el('div', 'bench-name', `${d.name} ×${r.n}`);
      name.style.color = RARITY[d.rarity].color;
      info.append(name, el('div', '', `穿甲 ${a.pen}　背包＋倉庫有 ${have(id)} 發`));
      info.append(el('div', 'bench-cost', [money(r.money), ...Object.entries(r.mats).map(([m, n]) => `${ITEMS[m].name} ${have(m)}/${n}`)].join('、')));
      row.append(info);
      const ok = lv >= a.tier;
      const btn = el('button', 'bench-go', ok ? '做' : `要 ${a.tier} 級`);
      btn.dataset.kind = 'craft';
      btn.dataset.id = id;
      btn.disabled = !ok;
      row.append(btn);
      list.append(row);
    }
    return list;
  }
  fieldCraftList() {
    const p = this.world.player;
    const list = el('div', 'bench-list');
    const have = (id) => carriedCount(p, id);
    list.append(el('div', 'bench-cost', `身上有：火藥 ${have('loot_powder')}　碳化鎢彈芯 ${have('loot_core')}（背包＋安全包）`));
    const mine = new Set([...p.weapons, ...p.inv].filter((s) => s && Object.hasOwn(WEAPONS, s.id)).map((g) => WEAPONS[g.id].caliber));
    const calibers = [...new Set(Object.values(AMMO).map((a) => a.caliber))];
    const ids = Object.keys(AMMO_RECIPES).filter((id) => fieldRecipe(id));
    ids.sort((a, b) => {
      const ca = AMMO[a].caliber;
      const cb = AMMO[b].caliber;
      if (mine.has(ca) !== mine.has(cb)) return mine.has(ca) ? -1 : 1;
      if (ca !== cb) return calibers.indexOf(ca) - calibers.indexOf(cb);
      return AMMO[a].tier - AMMO[b].tier;
    });
    for (const id of ids) {
      const r = fieldRecipe(id);
      const d = ITEMS[id];
      const row = el('div', `bench-row${mine.has(AMMO[id].caliber) ? '' : ' dim'}`);
      row.append(this.cell({ id, n: r.n }, { kind: 'recipe', id, n: String(r.n) }));
      const info = el('div', 'bench-info');
      const name = el('div', 'bench-name', `${d.name} ×${r.n}`);
      name.style.color = RARITY[d.rarity].color;
      info.append(name, el('div', '', `穿甲 ${AMMO[id].pen}　身上有 ${have(id)} 發`));
      info.append(el('div', 'bench-cost', Object.entries(r.mats).map(([m, n]) => `${ITEMS[m].name} ${have(m)}/${n}`).join('、')));
      row.append(info);
      const btn = el('button', 'bench-go', '做');
      btn.dataset.kind = 'fieldcraft';
      btn.dataset.id = id;
      btn.disabled = Object.entries(r.mats).some(([m, n]) => have(m) < n);
      row.append(btn);
      list.append(row);
    }
    return list;
  }
  medList() {
    const p = this.world.player;
    const stash = this.world.stash;
    const lv = medbayLevel(this.profile);
    const u = UPGRADES.medbay;
    const list = el('div', 'bench-list');
    const have = (id) => countMaterial(p, stash, id);
    list.append(el('div', 'bench-cost', `布 ${have('loot_cloth')}　醫用酒精 ${have('loot_alcohol')}　草藥 ${have('loot_herb')}　藥品原料 ${have('loot_chem')}（背包＋倉庫）　${u.name} ${lv} 級`));
    if (lv <= 0) {
      const l1 = u.levels[0];
      list.append(el('div', 'bench-cost', `還沒有${u.name}：到「升級安全屋」分頁蓋（${[money(l1.money), ...Object.entries(l1.mats).map(([id, n]) => `${ITEMS[id].name} ${n}`)].join('、')}）`));
    }
    list.append(el('div', 't-desc', '布：醫療櫃、櫃子、木箱、藏匿點常常有，商人也有賣。醫用酒精：醫療櫃、櫃子，醫院、療養院最多，商人偶爾有賣。草藥：野外的藏匿點最多。藥品原料：醫療櫃偶爾有，醫院、精神病院、療養院比較多，傭兵身上也可能有。'));
    for (const [id, r] of Object.entries(MED_RECIPES)) {
      const d = ITEMS[id];
      const ok = lv >= r.lv;
      const row = el('div', `bench-row${ok ? '' : ' dim'}`);
      row.append(this.cell({ id, n: r.n }, { kind: 'medrecipe', id, n: String(r.n) }));
      const info = el('div', 'bench-info');
      const name = el('div', 'bench-name', `${d.name}${r.n > 1 ? ` ×${r.n}` : ''}`);
      name.style.color = RARITY[d.rarity].color;
      info.append(name, el('div', '', `${d.desc}　背包＋倉庫有 ${have(id)} 個`));
      info.append(el('div', 'bench-cost', [money(r.money), ...Object.entries(r.mats).map(([m, n]) => `${ITEMS[m].name} ${have(m)}/${n}`)].join('、')));
      row.append(info);
      const btn = el('button', 'bench-go', ok ? '做' : `要 ${r.lv} 級`);
      btn.dataset.kind = 'craftmed';
      btn.dataset.id = id;
      btn.disabled = !ok;
      row.append(btn);
      list.append(row);
    }
    return list;
  }
  dismantleList() {
    const p = this.world.player;
    const stash = this.world.stash;
    const list = el('div', 'bench-list');
    const tools = UPGRADES.tools;
    const lv = cleanUpgrades(this.profile.upgrades).tools;
    list.append(el('div', 'bench-cost', `${tools.name} ${lv} 級：拆出來的素材值賣價的 ${Math.round(dismantleRate(this.profile) * 100)}%${lv < tools.levels.length ? '（到「升級安全屋」升級可以拆得更多）' : ''}`));
    const rows = dismantlables(p, stash);
    for (const { it, where } of rows) {
      const d = ITEMS[it.id];
      const got = dismantleMaterials(it, this.profile);
      const row = el('div', `bench-row${got.length ? '' : ' dim'}`);
      row.append(this.cell(it, { kind: 'bench', uid: String(it.uid) }));
      const info = el('div', 'bench-info');
      const name = el('div', 'bench-name', `${d.name}${it.n > 1 ? ` ×${it.n}` : ''}（${where}）`);
      name.style.color = RARITY[d.rarity].color;
      info.append(name);
      const ammo = `${d.cat === 'weapon' && it.mag > 0 && ITEMS[it.ammoId] ? `　槍裡的 ${it.mag} 發${ITEMS[it.ammoId].name}退回來` : ''}${attList(it).length ? `　配件（${attList(it).map((a) => ITEMS[a.id].name).join('、')}）退回來` : ''}`;
      const uses = got.length ? dismantleUses(it, this.profile) : 0;
      const unit = d.cat === 'ammo' ? '發' : '個';
      const part = uses && uses < (it.n || 1) ? `　用掉 ${uses} ${unit}，剩 ${it.n - uses} ${unit}留著` : '';
      info.append(el('div', 'bench-cost', got.length ? `拆出：${got.map((g) => `${ITEMS[g.id].name} ×${g.n}`).join('、')}${part}${ammo}` : '太便宜了，拆不出東西'));
      info.append(el('div', 't-desc', `直接賣：${money(sellPrice({ ...it, mag: 0 }))}${it.ins ? '　保了險（要先到商人那裡取消）' : ''}`));
      row.append(info);
      const btn = el('button', 'bench-go', '分解');
      btn.dataset.kind = 'dismantle';
      btn.dataset.uid = String(it.uid);
      btn.disabled = !got.length || Boolean(it.ins);
      row.append(btn);
      list.append(row);
    }
    if (!rows.length) list.append(el('div', 'shop-empty', '背包、倉庫裡沒有拆得開的東西（槍、近戰武器、防彈衣、頭盔、背包、子彈、相機之類的電子產品）'));
    return list;
  }
  attachList() {
    const p = this.world.player;
    const stash = this.world.stash;
    const list = el('div', 'bench-list');
    const u = UPGRADES.attach;
    const lv = attachLevel(this.profile);
    const have = (id) => countMaterial(p, stash, id);
    list.append(el('div', 'bench-cost', `${u.name} ${lv} 級：${u.labels[lv]}`));
    if (lv <= 0) {
      const l1 = u.levels[0];
      list.append(el('div', 'bench-cost', `還沒有${u.name}：到「升級安全屋」分頁蓋（${[money(l1.money), ...Object.entries(l1.mats).map(([id, n]) => `${ITEMS[id].name} ${n}`)].join('、')}）`));
    }
    const loose = looseAttachments(p, stash);
    const guns = attachGuns(p, stash);
    for (const { it, where } of guns) {
      const d = ITEMS[it.id];
      const row = el('div', `bench-row${lv > 0 && !it.ins ? '' : ' dim'}`);
      row.append(this.cell(it, { kind: 'bench', uid: String(it.uid) }));
      const info = el('div', 'bench-info');
      const name = el('div', 'bench-name', `${d.name}（${where}）${it.ins ? '　保了險，不能改配件' : ''}`);
      name.style.color = RARITY[d.rarity].color;
      info.append(name);
      const slots = el('div', 'att-slots');
      for (const s of itemSlots(it.id)) {
        const box = el('div', 'att-slot');
        const id = it.att?.[s];
        box.append(id ? this.cell({ id, n: 1 }, { kind: 'attslot', uid: String(it.uid), slot: s }) : el('div', 'cell empty'));
        box.append(el('span', 'att-label', ATT_SLOT_NAME[s]));
        slots.append(box);
      }
      info.append(slots);
      const can = Object.keys(loose).filter((id) => attFits(it.id, id) && it.att?.[ITEMS[id].slot] !== id);
      if (can.length) {
        const g = el('div', 'att-slots');
        for (const id of can) g.append(this.cell({ id, n: loose[id] }, { kind: 'attach', uid: String(it.uid), att: id }));
        info.append(el('div', 't-desc', '裝得上的配件（點一下裝上去）：'), g);
      }
      row.append(info);
      list.append(row);
    }
    if (!guns.length) list.append(el('div', 'shop-empty', '身上、背包、倉庫裡沒有槍、頭盔'));
    list.append(el('h4', '', '做配件（滅音器做不出來，只能找）'));
    for (const [id, r] of Object.entries(ATT_RECIPES)) {
      const d = ITEMS[id];
      const ok = lv >= r.lv;
      const row = el('div', `bench-row${ok ? '' : ' dim'}`);
      row.append(this.cell({ id, n: 1 }, { kind: 'attrecipe', id }));
      const info = el('div', 'bench-info');
      const name = el('div', 'bench-name', `${d.name}（${ATT_SLOT_NAME[d.slot]}）　背包＋倉庫有 ${have(id)} 個`);
      name.style.color = RARITY[d.rarity].color;
      info.append(name, el('div', 't-desc', attEffectText(id)));
      info.append(el('div', 'bench-cost', [money(r.money), ...Object.entries(r.mats).map(([m, n]) => `${ITEMS[m].name} ${have(m)}/${n}`)].join('、')));
      row.append(info);
      const btn = el('button', 'bench-go', ok ? '做' : `要 ${r.lv} 級`);
      btn.dataset.kind = 'craftatt';
      btn.dataset.id = id;
      btn.disabled = !ok;
      row.append(btn);
      list.append(row);
    }
    return list;
  }
  upgradeList() {
    const p = this.world.player;
    const stash = this.world.stash;
    const list = el('div', 'bench-list');
    const lv = cleanUpgrades(this.profile.upgrades);
    for (const k of UPGRADE_KEYS) {
      const u = UPGRADES[k];
      const next = nextLevel(this.profile, k);
      const row = el('div', 'bench-row');
      const info = el('div', 'bench-info');
      info.append(el('div', 'bench-name', `${u.name}　${'■'.repeat(lv[k])}${'□'.repeat(u.levels.length - lv[k])}`));
      const now = upgradeBonus(lv, k);
      if (u.labels) info.append(el('div', '', `${u.what}：${u.labels[lv[k]] ?? ''}${next ? `　→　${u.labels[lv[k] + 1] ?? ''}` : '（最高級）'}`));
      else if (u.base) info.append(el('div', '', `${u.what}：${u.base + now} ${u.unit}${next ? `　→　${u.base + next.bonus} ${u.unit}` : '（最高級）'}`));
      else info.append(el('div', '', `${u.what}：${now ? `+${now} ${u.unit}` : '還沒升級'}${next ? `　→　+${next.bonus} ${u.unit}` : '（最高級）'}`));
      info.append(el('div', 't-desc', u.desc));
      if (next) {
        const mats = Object.entries(next.mats).map(([id, n]) => `${ITEMS[id].name} ${countMaterial(p, stash, id)}/${n}`);
        info.append(el('div', 'bench-cost', `${money(next.money)}、${mats.join('、')}`));
      }
      row.append(info);
      const btn = el('button', 'bench-go', next ? '升級' : '滿了');
      btn.dataset.kind = 'upgrade';
      btn.dataset.key = k;
      btn.disabled = !next;
      row.append(btn);
      list.append(row);
    }
    return list;
  }
  onClick(e) {
    if (!this.world || !this.open || (e.button !== 0 && e.button !== 2)) return;
    e.preventDefault();
    e.stopPropagation();
    const t = e.target.closest('[data-kind]');
    if (!t) return;
    if (this.mode === 'test') {
      if (this.world.test) this.test.click(t, this.world);
      this.sig = '';
      if (this.open) this.update(this.world, this.profile);
      return;
    }
    if (this.mode === 'heist') {
      if (t.dataset.kind === 'htab') {
        this.heistTab = t.dataset.tab === 'skills' ? 'skills' : 'gear';
        this.say('');
        this.sig = '';
        return;
      }
      const r = this.profile ? clickHeistPrep(t, this.profile.heist) : null;
      if (r) this.say(r[0], r[1]);
      this.sig = '';
      return;
    }
    if (this.mode === 'tdepot') {
      if (t.dataset.kind === 'ttab') {
        this.depotTab = ['loco', 'fog', 'start', 'bp'].includes(t.dataset.tab) ? t.dataset.tab : 'tal';
        this.say('');
        this.sig = '';
        return;
      }
      const r = clickTrainDepot(t, this.profile);
      if (r) this.say(r[0], r[1]);
      this.sig = '';
      return;
    }
    if (this.mode === 'reload') {
      if (t.dataset.kind === 'fieldcraft' && !t.disabled && this.onField) this.onField({ op: 'craftAmmo', id: t.dataset.id, x: this.station.x, y: this.station.y });
      return;
    }
    const p = this.world.player;
    const stash = this.world.stash;
    const k = t.dataset.kind;
    if (k === 'ins' || k === 'unins') {
      const uid = Number(t.dataset.uid);
      const err = k === 'ins' ? insure(this.world, this.profile, uid) : uninsure(this.world, this.profile, uid);
      this.say(err ?? (k === 'ins' ? '保好了：這一局死掉、失蹤會送回來（被別人撿走就沒有）' : '取消了，保費退還'), Boolean(err));
      return;
    }
    if (k === 'insback') {
      const err = claimInsurance(this.world, this.profile);
      this.say(err ?? '領回來了', Boolean(err));
      return;
    }
    if (k === 'sortinv' || k === 'sortstash') {
      const list = k === 'sortinv' ? p.inv : stash.items;
      list.splice(0, list.length, ...sortItems(list));
      this.sig = '';
      return;
    }
    if (k === 'rtab') {
      if (readTabs().some(([tab]) => tab === t.dataset.tab)) this.readTab = t.dataset.tab;
      return;
    }
    if (k === 'stock') {
      const s = this.profile.trader.stock[Number(t.dataset.i)];
      const err = buy(this.world, p, stash, this.profile, Number(t.dataset.i));
      this.say(err ?? `買了 ${ITEMS[s.id].name}`, Boolean(err));
    } else if (k === 'inv' || k === 'stash') {
      const uid = Number(t.dataset.uid);
      const it = (k === 'inv' ? p.inv : stash.items).find((s) => s.uid === uid);
      if (!it) return;
      const price = sellPrice(it);
      if (price >= 1000 && !(this.confirm && this.confirm.uid === uid && this.confirm.until > performance.now())) {
        this.confirm = { uid, until: performance.now() + 2000 };
        this.say(`再按一次賣出 ${ITEMS[it.id].name}（${money(price)}）`);
        return;
      }
      this.confirm = null;
      const got = sell(p, stash, this.profile, uid);
      this.say(got ? `賣了 ${ITEMS[it.id].name}，拿到 ${money(got)}` : '賣不了', !got);
    } else if (k === 'aid') {
      const err = claimAid(this.world, this.profile);
      this.say(err ?? `領到了：${AID_TEXT}`, Boolean(err));
    } else if (k === 'tab') {
      this.tab = ['upgrade', 'affix', 'attach', 'ammo', 'med', 'dismantle'].includes(t.dataset.tab) ? t.dataset.tab : 'repair';
      this.say('');
    } else if (k === 'reroll' || k === 'refine') {
      const uid = Number(t.dataset.uid);
      const it = affixables(p, stash).find((r) => r.it.uid === uid)?.it;
      const err = k === 'reroll' ? rerollAffixes(this.world, this.profile, uid) : refineAffixes(this.world, this.profile, uid);
      this.say(err ?? `${it ? ITEMS[it.id].name : ''}：${(it?.aff ?? []).map(affixText).join('　') || '沒有詞條'}`, Boolean(err));
    } else if (k === 'craft') {
      const id = t.dataset.id;
      const res = craftAmmo(this.world, this.profile, id);
      if (res.err) this.say(res.err, true);
      else this.say(`做好了：${ITEMS[id].name} ×${res.n}${res.toStash ? '（背包放不下的放進倉庫）' : ''}`);
    } else if (k === 'attslot' || k === 'attach') {
      const uid = Number(t.dataset.uid);
      const gun = attachGuns(p, stash).find((r) => r.it.uid === uid)?.it;
      const part = k === 'attslot' ? gun?.att?.[t.dataset.slot] : t.dataset.att;
      if (!gun || !part || !ITEMS[part]) return;
      const err = k === 'attslot' ? detachFrom(this.world, this.profile, uid, t.dataset.slot) : attachTo(this.world, this.profile, uid, part);
      this.say(err ?? `${ITEMS[gun.id].name}：${k === 'attslot' ? '拆下' : '裝上'}${ITEMS[part].name}`, Boolean(err));
    } else if (k === 'craftmed') {
      const id = t.dataset.id;
      const res = craftMed(this.world, this.profile, id);
      if (res.err) this.say(res.err, true);
      else this.say(`做好了：${ITEMS[id].name} ×${res.n}${res.toStash ? '（背包放不下的放進倉庫）' : ''}`);
    } else if (k === 'craftatt') {
      const id = t.dataset.id;
      const res = craftAttachment(this.world, this.profile, id);
      if (res.err) this.say(res.err, true);
      else this.say(`做好了：${ITEMS[id].name}${res.toStash ? '（背包放不下，放進倉庫）' : ''}`);
    } else if (k === 'dismantle') {
      const uid = Number(t.dataset.uid);
      const it = dismantlables(p, stash).find((r) => r.it.uid === uid)?.it;
      if (!it) return;
      const useN = dismantleUses(it, this.profile);
      const worth = sellPrice({ ...it, mag: 0, n: useN });
      if (worth >= 1000 && !(this.confirm && this.confirm.uid === uid && this.confirm.until > performance.now())) {
        this.confirm = { uid, until: performance.now() + 2000 };
        this.say(`再按一次分解 ${ITEMS[it.id].name}${useN < (it.n || 1) ? ` ${useN} ${ITEMS[it.id].cat === 'ammo' ? '發' : '個'}` : ''}（直接賣是 ${money(worth)}）`);
        return;
      }
      this.confirm = null;
      const name = ITEMS[it.id].name;
      const res = dismantleAt(this.world, this.profile, uid);
      if (res.err) this.say(res.err, true);
      else this.say(`拆了${name}${res.left > 0 ? ` ${res.used} 發（剩 ${res.left} 發留著）` : ''}：${res.got.map((g) => `${ITEMS[g.id].name} ×${g.n}`).join('、')}${res.toStash ? '（背包放不下的放進倉庫）' : ''}`);
    } else if (k === 'upgrade') {
      const key = t.dataset.key;
      const err = buyUpgrade(this.world, this.profile, key);
      this.say(err ?? `${UPGRADES[key].name}升級了`, Boolean(err));
    } else if (k === 'repair') {
      const uid = Number(t.dataset.uid);
      const it = repairables(p, stash).find((r) => r.it.uid === uid)?.it;
      const err = repairAtBench(p, stash, this.profile, uid);
      this.say(err ?? `${it ? ITEMS[it.id].name : ''}修好了`, Boolean(err));
    }
    this.sig = '';
    this.update(this.world, this.profile);
  }
  itemAt(t) {
    const p = this.world.player;
    const k = t.dataset.kind;
    const uid = Number(t.dataset.uid);
    if (k === 'tgive' || k === 'tzgun') {
      const id = t.dataset.id;
      if (!Object.hasOwn(ITEMS, id)) return null;
      const d = ITEMS[id];
      return { it: { id, n: d.stack ?? 1, ...(d.cat === 'weapon' ? { mag: d.mag } : {}) }, price: k === 'tgive' ? '點一下放進背包' : '點一下拿這把槍' };
    }
    if (this.mode === 'test') return null;
    if (k === 'recipe') return Object.hasOwn(AMMO_RECIPES, t.dataset.id) ? { it: { id: t.dataset.id, n: Number(t.dataset.n) || 1 }, price: '' } : null;
    if (k === 'medrecipe') return Object.hasOwn(MED_RECIPES, t.dataset.id) ? { it: { id: t.dataset.id, n: Number(t.dataset.n) || 1 }, price: '' } : null;
    if (k === 'attrecipe' || k === 'attach') {
      const id = k === 'attach' ? t.dataset.att : t.dataset.id;
      return ITEMS[id]?.cat === 'attachment' ? { it: { id, n: 1 }, price: '' } : null;
    }
    if (k === 'attslot') {
      const gun = attachGuns(p, this.world.stash).find((r) => r.it.uid === uid)?.it;
      const id = gun?.att?.[t.dataset.slot];
      return id ? { it: { id, n: 1 }, price: '點一下拆下來' } : null;
    }
    if (k === 'stock') {
      const s = this.profile.trader?.stock[Number(t.dataset.i)];
      return s ? { it: { id: s.id, n: s.n, ...(ITEMS[s.id].cat === 'weapon' ? { mag: 0 } : {}) }, price: `買：${money(s.price * buyPack(s.id))}（${buyPack(s.id) > 1 ? `${buyPack(s.id)} 發` : '1 個'}）　還有 ${s.n}` } : null;
    }
    const list = k === 'inv' ? p.inv : k === 'stash' ? this.world.stash.items : k === 'insitem' ? carried(p) : [...repairables(p, this.world.stash), ...affixables(p, this.world.stash), ...dismantlables(p, this.world.stash)].map((r) => r.it);
    const it = list.find((s) => s.uid === uid);
    return it ? { it, price: k === 'bench' ? '' : `賣：${money(sellPrice(it))}` } : null;
  }
  onHover(e) {
    if (!this.world || !this.open) return;
    const t = e.target.closest('[data-kind]');
    const found = t && !['repair', 'tab', 'upgrade', 'reroll', 'refine', 'craft', 'craftatt', 'craftmed', 'aid', 'dismantle', 'ins', 'unins', 'insback', 'rtab'].includes(t.dataset.kind) ? this.itemAt(t) : null;
    if (!found) return this.hideTip();
    const { it, price } = found;
    const d = ITEMS[it.id];
    const tip = this.el.tip;
    const name = el('div', 't-name', d.name);
    name.style.color = RARITY[d.rarity].color;
    tip.replaceChildren(name, el('div', 't-sub', `${RARITY[d.rarity].name}・${CATEGORY_NAME[d.cat]}`), ...(price ? [el('div', 't-price', price)] : []),
      ...describe({ ...it, n: it.n ?? 1 }).map((line) => el('div', '', line)), el('div', 't-desc', d.desc));
    tip.hidden = false;
    const r = this.root.getBoundingClientRect();
    tip.style.left = `${Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 4)}px`;
    tip.style.top = `${Math.min(e.clientY - r.top + 14, r.height - tip.offsetHeight - 4)}px`;
  }
  hideTip() {
    this.el.tip.hidden = true;
  }
}
