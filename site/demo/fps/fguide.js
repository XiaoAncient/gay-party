
import { Guide, GUIDES } from '../../src/ui/guide.js';
import { K, keysVer } from './fkeys.js';
export const TEXT = {
  safe: {
    title: '新手指引：安全屋',
    intro: GUIDES.safe.intro,
    steps: [
      '臥室的倉庫箱按 F：存放東西',
      'Tab 打開背包，看看身上的東西',
      '大廳的商人按 F：按「領取」拿免費補給，也能買賣東西',
      '工作間的工作檯按 F：修理、改造、配件、分解、升級',
      '靶場：按 1 拿槍，開一槍試試（不耗子彈），按 F 換假人的防彈衣',
      '有綠色牌子的門按 F 出發',
    ],
  },
  raid: {
    title: '新手指引：地圖裡',
    intro: GUIDES.raid.intro,
    steps: [
      '右上角：小地圖、剩餘時間（綠色箭頭＝開著的撤離點）',
      '時間下面：撤離點的距離和狀態（隨機、火車、發電機、鑰匙）',
      '箱子、櫃子、屍體按 F 搜刮（會發出聲音）',
      'Tab 背包，H 快速治療（流血要止血）',
      '準星旁邊的弧線：白色剛看到你、黃色過來找、紅色發現了；圈圈和小三角＝聽到的聲音',
      '撤離點在地上有綠色的圈，走進去站滿 8 秒就撤離',
    ],
  },
};
const NEXT = 3;
const make = (tag, cls, text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
export class FpsGuide extends Guide {
  constructor(root, settings, save) {
    super(root, settings, save);
    this.root.remove();
    this.root = root;
  }
  update(dt, c) {
    super.update(dt, { ...c, shop: c.shop === 'bench' ? 'bench' : c.aid ? 'trade' : null });
  }
  reset() {
    this.settings.guideTips = '';
    super.reset();
  }
  get wantAid() {
    return this.context === 'safe' && !this.done[2];
  }
  render() {
    const sig = [this.context, this.done, this.current, this.finishT > 0, this.hiddenByUser, keysVer()].join('|');
    if (sig === this.sig) return;
    this.sig = sig;
    const g = TEXT[this.context];
    this.root.classList.toggle('mini', this.hiddenByUser);
    if (this.hiddenByUser) return this.root.replaceChildren(make('div', 'foot', K('新手指引（按 O 顯示）')));
    const n = this.done.filter(Boolean).length;
    const end = this.finishT > 0;
    this.root.replaceChildren(make('div', 'title', `${g.title}　${end ? '完成！' : `${n}/${g.steps.length}`}`));
    if (end) return;
    const list = make('ol', '');
    const left = g.steps.map((s, i) => [s, i]).filter(([, i]) => !this.done[i]).slice(0, NEXT);
    list.append(...left.map(([s, i]) => make('li', i === this.current ? 'now' : '', K(s))));
    this.root.append(make('div', 'intro', g.intro), list, make('div', 'foot', K('O 藏起來')));
  }
}
