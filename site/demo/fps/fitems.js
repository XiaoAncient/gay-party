
import { ITEMS, MELEE, VALUABLES } from '../../src/data/items.js';
export const CASE = {
  id: 'loot_gabenbox',
  safe: 0.2,
  key: 5000,
  gift: 1,
  rare: 0.03,
  rares: { melee_butterfly: 8, melee_karambit: 8, melee_m9: 12, melee_skeleton: 12, melee_flip: 15, melee_shadow: 15, melee_bowie: 15, melee_kukri: 15 },
  junk: { melee_butter: 40, melee_cutter: 35, melee_fruit: 25 },
};
const { damage, windup, recover, reach, arc, bleed, noise } = MELEE.melee_knife;
const SAME = { type: 'knife', damage, windup, recover, reach, arc, bleed, noise, special: true, noPool: true, cased: true };
const rare = (name, value, desc) => ({ name, rarity: 'legendary', value, desc, ...SAME });
const junk = (name, value, desc) => ({ name, rarity: 'common', value, desc, ...SAME });
export const KNIVES = {
  melee_butterfly: rare('蝴蝶刀', 60000, '兩片刀柄甩開來像翅膀，刀身從金色一路漸層到紫色。打起來和生鏽小刀一樣，但是沒有人會注意到這件事。'),
  melee_karambit: rare('爪刀', 60000, '食指穿過刀環，刀身彎得像爪子，紅黑色的紋路每一把都不一樣。打起來和生鏽小刀一樣。'),
  melee_m9: rare('M9 刺刀', 40000, '翡翠綠的刀身、一整排鋸齒刀背。本來是裝在步槍上的，現在裝在你的自尊心上。打起來和生鏽小刀一樣。'),
  melee_skeleton: rare('骷髏匕首', 40000, '刀柄鏤空到只剩骨架，刀尾的環上刻著一顆骷髏。打起來和生鏽小刀一樣。'),
  melee_flip: rare('折疊刀', 30000, '虎紋的金色刀身，拇指一推就彈出來。打起來和生鏽小刀一樣。'),
  melee_shadow: rare('暗影雙匕', 30000, '一手一把，刀刃從指縫中間伸出來，邊緣泛著紫光。打起來和生鏽小刀一樣，雖然你有兩把。'),
  melee_bowie: rare('鮑伊獵刀', 30000, '又長又寬，鹿角的柄，燒成藍色和金色的刀身。打起來和生鏽小刀一樣。'),
  melee_kukri: rare('廓爾喀刀', 30000, '往前彎的大馬士革鋼，黃銅的箍環，刀根有一個小缺口。打起來和生鏽小刀一樣。'),
  melee_butter: junk('塑膠奶油刀', 5, '早餐店送的。花了五千塊，它還彎了一下。'),
  melee_cutter: junk('斷掉的美工刀', 12, '只剩兩節刀片。G胖謝謝你的支持。'),
  melee_fruit: junk('生鏽的水果刀', 20, '上面還黏著一張蘋果的貼紙。至少有纏膠帶。'),
};
export const RARES = Object.keys(CASE.rares);
export const JUNK = Object.keys(CASE.junk);
VALUABLES[CASE.id] = {
  name: 'G胖的私密箱箱', rarity: 'epic', stack: 1, value: 800, icon: 'drive', noPool: true, special: true,
  desc: 'G胖本人封的箱，貼著「私密，不要看」，貼紙背面寫「要看五千」。帶回安全屋，對它按右鍵或找商人，花 5,000 元買鑰匙打開。裡面是什麼？他說他也忘了。',
};
ITEMS[CASE.id] = { id: CASE.id, cat: 'valuable', ...VALUABLES[CASE.id] };
for (const [id, m] of Object.entries(KNIVES)) {
  MELEE[id] = m;
  ITEMS[id] = { id, cat: 'melee', stack: 1, ...m };
}
