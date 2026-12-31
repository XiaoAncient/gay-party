
export const GUIDES = {
  safe: {
    title: '新手指引：安全屋',
    intro: '這裡很安全。帶進地圖的東西死了就沒了，倉庫裡的不會。',
    steps: [
      { text: '左邊臥室的倉庫箱按 E：存放東西', done: (c) => c.lootingStash },
      { text: 'Tab 打開背包，看看身上的東西', done: (c) => c.invOpen },
      { text: '大廳的商人按 E：賣貴重品、買子彈繃帶', done: (c) => c.shop === 'trade' },
      { text: '工作間的工作檯按 E：修理、改造、配件、分解、升級', done: (c) => c.shop === 'bench' },
      { text: '南邊的靶場：可以試槍（不耗子彈）', done: (c) => c.rangeShot },
      { text: '東邊的門按 E 出發', done: (c) => c.deploy },
    ],
  },
  raid: {
    title: '新手指引：地圖裡',
    intro: '搜刮值錢的東西，時間到之前撤離。死了東西會留在屍體上。',
    steps: [
      { text: '右上角：剩餘時間、小地圖（中間是你，綠色箭頭＝開著的撤離點）', done: (c) => c.shownFor > 9 },
      { text: '小地圖下面：撤離點的距離和狀態（隨機、火車、發電機、鑰匙）', done: (c) => c.shownFor > 8 },
      { text: '箱子、櫃子、屍體按 E 搜刮（會發出聲音）', done: (c) => c.lootingAny },
      { text: 'Tab 背包，H 快速治療（流血要止血）', done: (c) => c.invOpen },
      { text: '敵人頭上 ？＝起疑、！＝發現你；圈圈＝聽到的聲音', done: (c) => c.shownFor > 10 },
      { text: '撤離點在地上有綠色的圈，走進去站滿 8 秒就撤離', done: (c) => c.extracting },
    ],
  },
};
const FLAG = { safe: 'guideSafe', raid: 'guideRaid' };
const STEPS = { safe: 'guideSafeSteps', raid: 'guideRaidSteps' };
const SHOW_NEXT = 3;
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
export class Guide {
  constructor(parent, settings, save) {
    this.settings = settings;
    this.save = save;
    this.root = el('div', 'guide');
    this.root.hidden = true;
    parent.append(this.root);
    this.context = null;
    this.done = [];
    this.current = -1;
    this.shownFor = 0;
    this.finishT = 0;
    this.hiddenByUser = false;
    this.sig = '';
  }
  reset() {
    this.settings.guide = true;
    for (const k of ['guideSafe', 'guideRaid', 'guideDeploy']) this.settings[k] = false;
    for (const k of Object.values(STEPS)) this.settings[k] = '';
    this.save();
    this.context = null;
    this.hiddenByUser = false;
  }
  toggle() {
    if (!this.context) return;
    this.hiddenByUser = !this.hiddenByUser;
    this.sig = '';
  }
  loadSteps(context) {
    const saved = String(this.settings[STEPS[context]] ?? '');
    return GUIDES[context].steps.map((_, i) => saved[i] === '1');
  }
  saveSteps() {
    this.settings[STEPS[this.context]] = this.done.map((d) => (d ? '1' : '0')).join('');
    this.save();
  }
  update(dt, c) {
    const want = this.settings.guide && c.context && (!this.settings[FLAG[c.context]] || this.finishT > 0) ? c.context : null;
    if (want !== this.context) {
      this.context = want;
      this.done = want ? this.loadSteps(want) : [];
      this.current = this.done.indexOf(false);
      this.shownFor = 0;
      this.finishT = 0;
      this.hiddenByUser = false;
      this.sig = '';
    }
    if (!this.context) {
      this.root.hidden = true;
      return;
    }
    const g = GUIDES[this.context];
    const showing = c.visible && !this.hiddenByUser;
    if (this.finishT > 0) {
      if (showing) this.finishT -= dt;
      if (this.finishT <= 0) {
        this.context = null;
        this.root.hidden = true;
        return;
      }
    } else {
      if (showing) this.shownFor += dt;
      let changed = false;
      g.steps.forEach((s, i) => {
        if (!this.done[i] && s.done({ ...c, shownFor: i === this.current ? this.shownFor : 0 })) {
          this.done[i] = true;
          changed = true;
        }
      });
      if (changed) this.saveSteps();
      const next = this.done.indexOf(false);
      if (next !== this.current) {
        this.current = next;
        this.shownFor = 0;
      }
      if (next < 0) {
        this.settings[FLAG[this.context]] = true;
        this.save();
        this.finishT = 3;
      }
    }
    this.root.hidden = !c.visible;
    this.render(g);
  }
  render(g) {
    const sig = JSON.stringify([this.context, this.done, this.current, this.finishT > 0, this.hiddenByUser]);
    if (sig === this.sig) return;
    this.sig = sig;
    const box = this.root;
    box.replaceChildren();
    box.classList.toggle('mini', this.hiddenByUser);
    if (this.hiddenByUser) {
      box.append(el('div', 'guide-foot', '新手指引（按 I 顯示）'));
      return;
    }
    const total = g.steps.length;
    const doneN = this.done.filter(Boolean).length;
    box.append(el('div', 'guide-title', this.finishT > 0 ? `${g.title}　完成！` : `${g.title}　${doneN}/${total}`));
    if (this.finishT > 0) return;
    box.append(el('div', 'guide-intro', g.intro));
    const list = el('ol', 'guide-steps');
    let shown = 0;
    g.steps.forEach((s, i) => {
      if (this.done[i] || shown >= SHOW_NEXT) return;
      list.append(el('li', i === this.current ? 'now' : '', s.text));
      shown++;
    });
    box.append(list);
    box.append(el('div', 'guide-foot', 'I 藏起來'));
  }
}
