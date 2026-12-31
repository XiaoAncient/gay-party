
import { ITEMS } from '../../src/data/items.js';
import { CASE } from './fitems.js';
import { REEL, casesOf, keyPrice, openCase, openNo, reelAt, reelOf } from './fcase.js';
import { pic } from './ficons.js';
const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
const any = (list) => list[Math.floor(Math.random() * list.length)];
export const INTRO = [
  '箱子上寫「私密」，還上了鎖，結果被隨便丟在別人家的保險箱裡。G胖對私密的理解和一般人不一樣。',
  '裡面可能是傳說中的寶刀，也可能是早餐店的餐具。兩種都收五千塊，這就是公平。',
  '箱子免費，鑰匙五千。仔細想想，你買的其實是那把鑰匙。',
  '搖一搖有聲音，聞一聞有銅臭味。專家建議不要開，專家自己開了四十箱。',
  '本產品不能退、不能換、不能哭。哭了也不能退。',
  '底部有一行小字：「第三代鑰匙尚未推出，請先使用第二代。」',
];
export const GIFT = 'G胖說見面就是有緣，這一箱他請客，鑰匙也免費。他很少請客，上一次是夏天特賣。下一把就要五千了。';
export const REMARK = {
  rare: ['……你先不要動。我開店十幾年，第一次看到有人開出來。', '這個箱子是真的有刀！我以為G胖在騙人！', '拿好。出門之前去我這邊保個險，拜託你。'],
  free: ['免費的，不要嫌。', '第一箱都是這樣的，讓你知道不要期待。', '不用錢還這個表情？你下一箱要五千。'],
  junk: ['五千塊。我這邊奶油刀一把五塊。', '再一箱就中了。每個人都這樣說。', '沒關係，你買到的是期待的感覺。', '我是賣鑰匙的，我覺得這個箱子非常好。', '恭喜，你離稀有刀又近了……沒有，機率不會累積。', '你有沒有想過，那五千塊可以買防彈衣？'],
};
export class CaseView {
  constructor({ cell, say, sound, done }) {
    Object.assign(this, { cell, say, sound, done });
    this.el = make('div', 'case-wrap');
    this.el.addEventListener('mousedown', (e) => {
      const b = e.target.closest('button');
      if (b?.dataset.do === 'open') this.open();
      else if (b?.dataset.do === 'back') this.back?.();
      else if (this.spin && e.target.closest('.case-reel')) this.spin.t0 = -1e9;
    });
    this.reset();
  }
  reset() {
    this.spin = null;
    this.got = null;
    this.sig = '';
    this.intro = any(INTRO);
  }
  open() {
    if (this.spin) return;
    const { world: w, profile } = this;
    const r = openCase(w, profile);
    if (r.no) return this.say(r.no, true);
    this.done?.();
    this.got = null;
    this.say('');
    this.spin = { ...r, t0: performance.now(), off: Math.random() * 0.8 - 0.4, at: 0 };
    this.sig = '';
    this.draw();
    this.sound?.('key');
  }
  update(world, profile) {
    this.world = world;
    this.profile = profile;
    const sig = JSON.stringify([casesOf(world).length, profile.money, profile.gift, Boolean(this.spin), this.got?.id]);
    if (sig !== this.sig) {
      this.sig = sig;
      this.draw();
    }
    const s = this.spin;
    if (!s) return;
    const t = (performance.now() - s.t0) / 1000;
    const x = reelAt(t, s.off);
    this.strip.style.transform = `translateX(calc(var(--w) * ${-(x + 0.5)}))`;
    const at = Math.floor(x + 0.5);
    if (at !== s.at) {
      s.at = at;
      this.sound?.('tick');
    }
    if (t < REEL.time + 0.35) return;
    this.spin = null;
    this.got = s;
    const { name } = ITEMS[s.id];
    this.say(`${s.rare ? '稀有！' : ''}開到「${name}」，放進${s.inBag ? '背包' : '倉庫'}了`);
    this.sound?.(s.rare ? 'rare' : 'junk');
  }
  draw() {
    const { world: w, profile, spin, got } = this;
    const n = casesOf(w).length;
    const no = openNo(w, profile);
    const stage = make('div', 'case-stage');
    if (spin) {
      const reel = make('div', 'case-reel');
      this.strip = make('div', 'case-strip');
      this.strip.append(...(spin.list ??= reelOf(spin.id)).map((id) => (id in CASE.rares ? make('div', 'cell case-secret', '？') : this.cell({ id, n: 1 }, {}))));
      reel.append(this.strip, make('i', 'case-pin'));
      stage.append(reel, make('p', 'case-note', '點一下轉盤，直接看結果'));
    } else if (got) {
      const d = ITEMS[got.id];
      stage.classList.add('won', `r-${d.rarity}`);
      stage.append(pic(got.id, d.name) ?? '', make('b', 'case-name', d.name), make('p', 'case-desc', d.desc), make('p', 'case-says', `商人：「${(got.line ??= any(got.rare ? REMARK.rare : got.free ? REMARK.free : REMARK.junk))}」`));
    } else {
      const d = ITEMS[CASE.id];
      stage.append(pic(CASE.id, d.name) ?? '', make('b', 'case-name', d.name), make('p', 'case-desc', profile.gift > 0 && n ? GIFT : this.intro));
    }
    const btns = make('div', 'case-btns');
    const go = make('button', 'go', keyPrice(profile) ? `買鑰匙開箱（${CASE.key.toLocaleString()} 元）` : '免費開箱（G胖請客）');
    go.dataset.do = 'open';
    go.disabled = Boolean(spin || no);
    const back = make('button', 'back', '回去買賣');
    back.dataset.do = 'back';
    btns.append(go, back, make('span', 'case-left', no && !spin ? no : `還有 ${n} 箱`));
    const left = make('div', 'case-main');
    left.append(stage, btns);
    this.el.replaceChildren(left);
  }
}
