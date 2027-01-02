
import { ShopUI } from '../../src/ui/shop.js';
import { ITEMS, AMMO, GEAR, MEDS, CALIBERS } from '../../src/data/items.js';
import { MAPS } from '../../src/data/maps.js';
import { EXTRACT_HOLD, RAID_TIME } from '../../src/data/raid.js';
import { armorResult, BLEED, BACKSTAB, FRACTURE } from '../../src/sim/combat.js';
import { DEFAULT_SEED } from '../../src/config.js';
import { createWorld } from '../../src/sim/world.js';
import { GUNPLAY, PLACES } from './fdata.js';
import { BLANK, fillTip, placeTip } from './fbag.js';
import { drawMap } from './fmap.js';
import { pic } from './ficons.js';
import { claimText } from './fcamp.js';
import { Talk } from './ftalk.js';
import { CaseView } from './fcaseui.js';
import { casesOf } from './fcase.js';
import { CASE } from './fitems.js';
import { TestView } from './ftest.js';
import { K, pressed } from './fkeys.js';
const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
const TABS = [...PLACES.map((id) => [id, MAPS[id].name]), ['guide', '基礎知識']];
const QUIET = ['repair', 'tab', 'upgrade', 'reroll', 'refine', 'craft', 'craftatt', 'craftmed', 'aid', 'dismantle', 'ins', 'unins', 'insback', 'rtab', 'fieldcraft'];
const TITLE = { trade: '商人', bench: '工作檯', reload: '裝彈台', case: ITEMS[CASE.id].name, read: '地圖和筆記', test: '測試房間' };
export const reword = (s) =>
  s
    .replace(/ESC、E 或 Tab 關閉|ESC 或 E 關閉/, 'F、Tab 或 Esc 關閉')
    .replace(/爆頭率 \+(\d+)%/g, (_, v) => `爆頭傷害 +${v * GUNPLAY.deadeye}%`)
    .replace('，但被別人撿走就回不來', '')
    .replace('（被別人撿走就沒有）', '')
    .replace('（單人）', '')
    .replace('按 E', '按 F');
const FACE = `<svg viewBox="0 0 96 96" aria-hidden="true"><g stroke="#14130f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
<path d="M6 97c2-19 14-26 42-27 28 1 40 8 42 27z" fill="#8a6b3c"/><path d="M30 72l4 26h28l4-26c-6 5-30 5-36 0z" fill="#5c4830"/>
<path d="M24 40c-3-20 8-31 25-31 17 0 27 11 24 31-1 20-9 33-24 34-16-1-24-14-25-34z" fill="#c99b74"/>
<path d="M23 42c-6-22 4-37 24-38 19-1 33 13 27 38-3-8-5-13-9-17-10 4-24 4-33 0-4 4-7 9-9 17z" fill="#e9e4d4"/>
<path d="M27 50c1 21 9 32 22 32 12 0 20-11 21-32-4 5-9 6-13 5-3-3-13-3-16 0-5 1-10 0-14-5z" fill="#e9e4d4"/>
<path d="M44 44l-2 9c2 3 11 3 13 0l-3-9" fill="#b98a64"/><path d="M30 35c4-3 8-3 11-1M55 34c4-2 8-2 12 1" fill="none"/>
<g class="eyes"><path d="M36 41v2M61 41v2" stroke-width="5"/></g><path class="mouth" d="M42 62c4 2 10 2 14 0-3 4-11 4-14 0z" fill="#5a2a20"/></g></svg>`;
const SPEED = 30;
const charts = {};
export function chartOf(map) {
  if (!charts[map]) {
    const c = (charts[map] = make('canvas', 'read-img'));
    setTimeout(() => drawMap(c, createWorld(DEFAULT_SEED, null, { map })), 30);
  }
  return charts[map];
}
const BENCHES = { forest: '炸藥庫、獵人小屋裡有裝彈台', mine: '火藥庫、獵寮裡有裝彈台', city: '槍械店、下水道的倉庫裡有裝彈台' };
export const notesOf = (map) => [...(MAPS[map].notes ?? []).map((t) => pressed(t.replaceAll('按 E', '按 F'))), '樹、箱子、敵人的位置每一局不一樣', `${BENCHES[map]}，可以用身上的火藥做子彈`];
export class Shop extends ShopUI {
  constructor(root) {
    super(root, BLANK);
    this.el.help.classList.add('inv-help');
    this.talk = new Talk();
    const box = make('section', 'talk');
    const face = make('div', 'talk-face');
    face.innerHTML = FACE;
    const bubble = make('div', 'talk-say');
    this.line = make('p');
    this.asks = make('div', 'talk-ask');
    bubble.append(this.line, this.asks);
    box.append(face, bubble);
    box.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      const b = e.target.closest('button');
      if (b) this.answer(Number(b.dataset.i));
      else this.told = this.words?.length ?? 0;
    });
    this.el.talk = box;
    this.el.body.before(box);
    this.el.box = make('button', 'case-btn');
    this.el.box.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      this.show('case');
    });
    this.el.money.before(this.el.box);
    this.cases = new CaseView({ cell: (it, data) => this.cell({ uid: '', ...it }, data), say: (t, bad) => super.say(t, bad), sound: (k) => this.onCase?.(k), done: () => this.onCase?.('save') });
    this.cases.back = () => this.show('trade');
    this.tests = new TestView({ cell: (it, data) => this.cell({ uid: '', ...it }, data), say: (t, bad) => super.say(t, bad) });
  }
  speak(words, asks = null) {
    this.words = words;
    this.told = 0;
    this.toldAt = performance.now();
    this.replies = asks ?? [['有什麼訣竅？', () => this.teach()], ['聊兩句', () => this.gossip()]];
    this.asks.replaceChildren(...this.replies.map(([text], i) => {
      const b = make('button', '', text);
      b.dataset.i = i;
      return b;
    }));
    this.line.textContent = '';
  }
  answer(i) {
    this.replies?.[i]?.[1]();
    this.onSay?.(false);
  }
  teach() {
    const { topic, say } = this.talk.tip();
    this.speak(`【${topic}】${K(say)}`, [['再教一個', () => this.teach()], ['聊兩句', () => this.gossip()]]);
  }
  gossip() {
    const { say, me, back } = this.talk.chat();
    this.speak(K(say), me.map((text, i) => [`「${text}」`, () => this.speak(K(back[i]))]));
  }
  update(world, profile) {
    if (this.open && this.mode === 'case') {
      this.el.talk.hidden = this.el.box.hidden = true;
      if (!profile || !world.safehouse) return this.close();
      Object.assign(this, { world, profile });
      const money = `持有：${profile.money.toLocaleString()} 元`;
      if (this.el.money.textContent !== money) this.el.money.textContent = money;
      return this.cases.update(world, profile);
    }
    if (this.open && this.mode === 'test') {
      this.el.talk.hidden = this.el.box.hidden = true;
      if (!world.test || world.player.dead) return this.close();
      this.world = world;
      const { god, ammo } = world.test;
      const now = `無敵 ${god ? '開' : '關'}　子彈無限 ${ammo ? '開' : '關'}`;
      if (this.el.money.textContent !== now) this.el.money.textContent = now;
      return this.tests.update(world);
    }
    super.update(world, profile);
    const on = this.open && this.mode === 'trade' && Boolean(profile);
    this.el.talk.hidden = this.el.box.hidden = !on;
    if (!on) return;
    const n = casesOf(world).length;
    const label = `開箱：${ITEMS[CASE.id].name}${n ? `（有 ${n} 箱${profile.gift > 0 ? '，這次免費' : ''}）` : ''}`;
    if (this.el.box.textContent !== label) this.el.box.textContent = label;
    if (this.greet) {
      this.greet = false;
      this.speak(this.talk.hello(profile));
    }
    const now = performance.now();
    this.told = Math.min(this.words.length, this.told + ((now - this.toldAt) / 1000) * SPEED);
    this.toldAt = now;
    const text = this.words.slice(0, Math.floor(this.told));
    if (this.line.textContent !== text) this.line.textContent = text;
    this.el.talk.classList.toggle('on', this.told < this.words.length);
  }
  show(mode, sub) {
    this.greet = mode === 'trade';
    if (mode === 'case') {
      this.mode = mode;
      this.root.hidden = false;
      this.root.dataset.mode = mode;
      this.sig = '';
      this.hideTip();
      super.say('');
      this.cases.reset();
      this.el.title.textContent = TITLE.case;
      this.el.help.textContent = K('F、Tab 或 Esc 關閉');
      this.el.body.replaceChildren(this.cases.el);
      return;
    }
    if (mode === 'test') {
      this.mode = mode;
      this.root.hidden = false;
      this.root.dataset.mode = mode;
      this.sig = '';
      this.hideTip();
      super.say('');
      this.tests.reset();
      this.el.title.textContent = TITLE.test;
      this.el.help.textContent = K('這裡的東西帶不出去，存檔不會變。死了會在出生點重來。P、F、Tab 或 Esc 關閉，離開：Esc 選單的「離開測試房間」');
      this.el.body.replaceChildren(this.tests.el);
      return;
    }
    if (mode !== 'read') return super.show(mode, sub);
    this.mode = 'read';
    this.readTab = sub === 'guide' ? 'guide' : PLACES[0];
    this.root.hidden = false;
    this.sig = '';
    super.say('');
  }
  say(text, bad = false) {
    super.say(pressed(reword(text)), bad);
    const deal = this.mode === 'trade' && this.open && this.words ? this.talk.deal(text, bad) : null;
    if (deal) this.speak(deal);
  }
  cell(it, attrs, extra) {
    const box = super.cell(it, attrs, extra);
    const d = extra ? box.firstChild : box;
    const def = ITEMS[it.id];
    d.querySelector('img').replaceWith(pic(it.id, def.name) ?? '');
    d.append(make('span', 'nm', def.name));
    if (it.max && it.dur / it.max < 0.35) d.classList.add('worn');
    return box;
  }
  render() {
    super.render();
    const { root, el: E } = this;
    root.dataset.mode = this.mode;
    E.title.textContent = TITLE[this.mode] ?? E.title.textContent;
    if (E.help.textContent !== this.helped) E.help.textContent = this.helped = K(reword(E.help.textContent));
    if (this.mode === 'read') return;
    for (const q of E.body.querySelectorAll('.bench-name')) q.style.color = '';
    for (const q of E.body.querySelectorAll('.bench-aff, .bench-info > div, .t-desc, .aid-text, .ins-box > h4')) if (!q.children.length && q.said !== q.textContent) q.textContent = q.said = pressed(reword(q.textContent));
  }
  renderRead() {
    const E = this.el;
    E.money.textContent = '';
    const bar = make('div', 'bench-tabs');
    for (const [k, name] of TABS) {
      const b = make('button', `bench-tab${this.readTab === k ? ' on' : ''}`, name);
      Object.assign(b.dataset, { kind: 'rtab', tab: k });
      bar.append(b);
    }
    const wrap = make('div', 'read-wrap');
    wrap.append(bar, this.readTab === 'guide' ? guidePage() : this.mapPage(this.readTab));
    E.body.replaceChildren(wrap);
    E.help.textContent = K('F、Tab 或 Esc 關閉');
  }
  mapPage(id) {
    const box = make('div', 'read-map');
    const d = MAPS[id];
    const side = make('div', 'read-side');
    side.append(make('p', 'read-p', d.desc), make('h4', 'read-h', '撤離點'));
    for (const e of d.extracts) side.append(make('p', 'read-p', `${e.id} ${e.name}：${pressed(reword(e.desc ?? ''))}`));
    side.append(make('h4', 'read-h', '要注意的'));
    for (const n of notesOf(id)) side.append(make('p', 'read-p', n));
    box.append(chartOf(id), side);
    return box;
  }
  onClick(e) {
    if (this.mode === 'case' || this.mode === 'test') return;
    const t = e.target.closest?.('[data-kind="rtab"]');
    if (!t) {
      const ins = e.target.closest?.('[data-kind="insback"]') && { was: [...(this.profile.insReturn ?? [])], had: new Set(this.world.player.inv.map((it) => it.uid)) };
      super.onClick(e);
      if (ins) this.say(claimText(ins.was, this.profile.insReturn, this.world.player.inv, ins.had), this.profile.insReturn.length > 0);
      return;
    }
    e.preventDefault();
    this.readTab = TABS.some(([k]) => k === t.dataset.tab) ? t.dataset.tab : PLACES[0];
    this.sig = '';
    this.update(this.world, this.profile);
  }
  onHover(e) {
    if (!this.world || !this.open) return;
    const t = e.target.closest('[data-kind]');
    if (t?.dataset.kind === 'case') {
      fillTip(this.el.tip, { id: t.dataset.id, n: 1 });
      return placeTip(this.el.tip, this.root, e);
    }
    const found = t && !QUIET.includes(t.dataset.kind) ? this.itemAt(t) : null;
    if (!found) return this.hideTip();
    fillTip(this.el.tip, { ...found.it, n: found.it.n ?? 1 }, found.price ? [make('div', 't-price', found.price)] : []);
    placeTip(this.el.tip, this.root, e);
  }
}
export function guidePage() {
  const box = make('div', 'read-guide');
  const h = (t) => box.append(make('h4', 'read-h', t));
  const p = (t) => box.append(make('p', 'read-p', t));
  h('撤離');
  p(`一局 ${RAID_TIME / 60} 分鐘。走到開著的撤離點站滿 ${EXTRACT_HOLD} 秒，身上的東西就全部帶回來。死了、時間到了，身上的東西都沒了。`);
  p('安全包裡的東西死了也帶得出去。沒帶進去的東西留在倉庫，很安全。出發前可以在商人那裡幫裝備買保險，死了會送回來。');
  h('G胖的私密箱箱');
  p(`地圖上的保險箱偶爾會放著一箱。帶回安全屋，對箱子按右鍵，或在商人這裡按「開箱」，花 ${CASE.key.toLocaleString()} 元買一把鑰匙打開。第一次來的人送一箱，鑰匙免費。裡面有什麼，開了才知道。`);
  h('子彈和護甲');
  p('看子彈的「穿甲等級」和護甲的「等級」差多少。打身體看防彈衣，打頭看頭盔。護甲會越打越破，耐久歸零就沒有用了。近戰武器不管護甲。');
  const wrap = make('div', 'read-scroll');
  const table = make('table', 'read-table');
  const classes = [1, 2, 3, 4, 5, 6];
  const row = (cells) => {
    const tr = make('tr');
    tr.append(...cells);
    table.append(tr);
  };
  row([make('th', '', '子彈（穿甲）'), ...classes.map((c) => make('th', '', `${c} 級甲`))]);
  const ammo = Object.entries(AMMO).sort(([, a], [, b]) => (a.caliber === b.caliber ? a.pen - b.pen : String(a.caliber).localeCompare(String(b.caliber))));
  for (const [id, a] of ammo) {
    row([make('td', 'read-ammo', `${ITEMS[id].name}（${a.pen}）`), ...classes.map((c) => {
      const r = armorResult(a.pen, c);
      const pct = Math.round((r.factor ?? 0) * 100);
      return r.bounce ? make('td', 'read-bad', '彈開') : r.flat !== undefined ? make('td', 'read-bad', '1 點') : make('td', pct >= 90 ? 'read-good' : pct >= 60 ? 'read-ok' : 'read-bad', `${pct}%`);
    })]);
  }
  wrap.append(table);
  box.append(wrap);
  const gear = (cat) => Object.entries(GEAR).filter(([id]) => ITEMS[id].cat === cat && !ITEMS[id].zombieOnly).sort((a, b) => a[1].cls - b[1].cls).map(([id, g]) => `${g.cls} 級 ${ITEMS[id].name}`).join('、');
  p(`防彈衣：${gear('armor')}。`);
  p(`頭盔：${gear('helmet')}。`);
  p(K`口徑：${Object.values(CALIBERS).join('、')}。槍只能用自己口徑的子彈，按 T 換子彈種類。靶場的假人可以按 F 換 1～6 級的防彈衣，拿來試。`);
  h('流血和治療');
  p(`中彈可能會流血：護甲擋完還有 ${BLEED.min} 點以上的傷害才會，傷害越高越容易。流血的時候每 3 秒掉 1 點生命。`);
  p(K`能止血的：${Object.keys(MEDS).filter((id) => MEDS[id].stopBleed).map((id) => ITEMS[id].name).join('、')}。按 H 自動挑最適合的，4～8 是快捷欄。`);
  p(`身體中彈、護甲擋完還有 ${FRACTURE.min} 點以上的傷害，可能會骨折。腳骨折不能跑，手骨折開槍會不準，要用夾板治。`);
  h('投擲物');
  p(K('G 手榴彈、V 閃光彈、X 汽油彈、B 煙霧彈：按住是拔插銷、舉起來準備，放開才往看的地方丟；點一下就是準備好直接丟。還沒丟出去之前按{aim}可以收回來，東西不會少。閃光彈自己看到也會白掉，背對著比較輕。'));
  h('偷偷摸摸');
  p(K('蹲下（C）、趴下（Z）、不動，都比較慢被發現，開槍也比較穩。準星旁邊的弧線指著正在注意你的人。'));
  p(`近戰從背後砍沒發現你的敵人，傷害 ×${BACKSTAB.mult}（Boss ×${BACKSTAB.boss}）。`);
  p('消音槍、弩的聲音很小。敵人倒地有聲音，旁邊的同伴會過來看。');
  return box;
}
