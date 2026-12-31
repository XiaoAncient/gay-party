
export const UPGRADES = {
  pockets: {
    name: '縫紉桌', what: '口袋格數', unit: '格',
    desc: '把衣服改出更多口袋。背包以外的基本格數增加。',
    levels: [
      { money: 3000, mats: { loot_tape: 2, loot_screws: 3 }, bonus: 2 },
      { money: 9000, mats: { loot_tape: 3, loot_hide: 2 }, bonus: 4 },
      { money: 20000, mats: { loot_tape: 4, loot_hide: 4, loot_radio: 1 }, bonus: 6 },
    ],
  },
  stamina: {
    name: '健身角', what: '體力、體力回復', unit: '秒',
    desc: '每天在安全屋裡練一下。能連續奔跑的時間變長，跑完喘得比較快。',
    levels: [
      { money: 2500, mats: { loot_screws: 4 }, bonus: 1, regen: 0.1 },
      { money: 8000, mats: { loot_screws: 6, loot_battery: 2 }, bonus: 2, regen: 0.2 },
      { money: 18000, mats: { loot_screws: 8, loot_battery: 3, loot_hide: 2 }, bonus: 3, regen: 0.3 },
      { money: 30000, mats: { loot_screws: 10, loot_battery: 4, loot_hide: 3 }, bonus: 4, regen: 0.45 },
      { money: 45000, mats: { loot_screws: 12, loot_battery: 5, loot_hide: 3, loot_radio: 2 }, bonus: 5, regen: 0.6 },
    ],
  },
  health: {
    name: '藥櫃', what: '最大生命', unit: '點',
    desc: '存一些補品、維他命，身體變得比較耐打。升滿總共 200 點生命。',
    levels: [
      { money: 5000, mats: { loot_tape: 2, loot_battery: 1 }, bonus: 10 },
      { money: 9000, mats: { loot_radio: 1, loot_hide: 2 }, bonus: 20 },
      { money: 14000, mats: { loot_tape: 3, loot_battery: 2 }, bonus: 35 },
      { money: 19000, mats: { loot_radio: 2, loot_hide: 2 }, bonus: 55 },
      { money: 25000, mats: { loot_battery: 3, loot_screws: 5, loot_hide: 2 }, bonus: 75 },
      { money: 32000, mats: { loot_radio: 2, loot_tape: 4, loot_hide: 3 }, bonus: 100 },
    ],
  },
  stash: {
    name: '倉庫擴建', what: '倉庫格數', unit: '格',
    desc: '在臥室加幾個櫃子。倉庫放得下更多東西。',
    levels: [
      { money: 2000, mats: { loot_screws: 3, loot_tape: 1 }, bonus: 20 },
      { money: 6000, mats: { loot_screws: 6, loot_tape: 2 }, bonus: 40 },
      { money: 14000, mats: { loot_screws: 10, loot_tape: 3, loot_battery: 2 }, bonus: 60 },
      { money: 26000, mats: { loot_screws: 12, loot_tape: 4, loot_battery: 3, loot_radio: 1 }, bonus: 90 },
      { money: 45000, mats: { loot_screws: 15, loot_tape: 5, loot_radio: 3 }, bonus: 120 },
    ],
  },
};
UPGRADES.stamina.labels = ['還沒練', ...UPGRADES.stamina.levels.map((l) => `+${l.bonus} 秒、回復快 ${Math.round(l.regen * 100)}%`)];
UPGRADES.secure = {
  name: '安全包', what: '安全包格數', unit: '格', base: 1,
  desc: '貼身的小袋子：裡面的東西死了、失蹤也帶得出去。只放得下小東西（貴重品、素材、鑰匙、醫療、彈藥、投擲物、修理工具）。',
  levels: [
    { money: 4000, mats: { loot_tape: 2, loot_screws: 3 }, bonus: 1 },
    { money: 12000, mats: { loot_tape: 3, loot_hide: 2 }, bonus: 2 },
    { money: 26000, mats: { loot_tape: 4, loot_hide: 3, loot_radio: 1 }, bonus: 3 },
    { money: 48000, mats: { loot_hide: 4, loot_radio: 2, loot_battery: 3 }, bonus: 4 },
  ],
};
UPGRADES.reloader = {
  name: '裝彈台', what: '做得出的子彈', unit: '階',
  desc: '在工作間架一台裝彈機，自己壓子彈。裝彈台幾級，就做得出幾階的子彈（工作檯的「做子彈」分頁）。',
  labels: ['還不能做', '一階（普通彈）', '一～二階（加穿甲彈）', '一～三階（加高穿甲彈）'],
  levels: [
    { money: 2500, mats: { loot_screws: 3, loot_battery: 1 }, bonus: 1 },
    { money: 9000, mats: { loot_screws: 6, loot_battery: 2 }, bonus: 2 },
    { money: 20000, mats: { loot_screws: 8, loot_battery: 3, loot_radio: 2 }, bonus: 3 },
  ],
};
UPGRADES.tools = {
  name: '工具組', what: '分解、修理',
  desc: '一整套好用的扳手、螺絲起子、鉗子。分解拆得出比較多素材，工作檯修理也比較省錢。',
  labels: ['分解拿回賣價的 50%', '分解拿回 65%、修理費少 15%', '分解拿回 80%、修理費少 30%'],
  levels: [
    { money: 3500, mats: { loot_screws: 5, loot_tape: 2 }, bonus: 1 },
    { money: 12000, mats: { loot_screws: 8, loot_battery: 2, loot_radio: 1 }, bonus: 2 },
  ],
};
UPGRADES.broker = {
  name: '保險顧問', what: '裝備保險',
  desc: '請商人那邊管保險的人喝幾杯。可以多保幾件，保費也算你便宜一點。',
  labels: ['最多保 3 件、保費 15%', '最多保 4 件、保費 12%', '最多保 5 件、保費 10%'],
  levels: [
    { money: 8000, mats: { loot_cigs: 5, loot_liquor: 2 }, bonus: 1 },
    { money: 25000, mats: { loot_liquor: 3, loot_pocketwatch: 1 }, bonus: 2 },
  ],
};
UPGRADES.intel = {
  name: '情報桌', what: '情報',
  desc: '收音機、地圖、一疊打聽來的消息。出發前就知道隨機的撤離點這一局開不開（單人），小地圖上標出值錢的箱子。',
  labels: ['還沒有', '出發前知道隨機撤離點開不開（單人）、小地圖標出保險箱', '再標出武器箱、藏匿點'],
  levels: [
    { money: 6000, mats: { loot_radio: 1, loot_battery: 2 }, bonus: 1 },
    { money: 16000, mats: { loot_radio: 3, loot_battery: 4 }, bonus: 2 },
  ],
};
UPGRADES.attach = {
  name: '配件台', what: '槍的配件',
  desc: '一張有虎鉗和小工具的桌子。可以在槍上裝、拆配件（工作檯的「配件」分頁）；升級之後還能自己做配件。',
  labels: ['還沒有', '裝、拆配件', '再做得出普通配件（前握把、戰術燈、紅點瞄準器、制退器）', '再做得出進階配件（紅外線指示器、加長彈匣、狙擊鏡）'],
  levels: [
    { money: 4000, mats: { loot_screws: 4, loot_tape: 2 }, bonus: 1 },
    { money: 10000, mats: { loot_screws: 6, loot_battery: 2, loot_radio: 1 }, bonus: 2 },
    { money: 22000, mats: { loot_radio: 3, loot_battery: 3, loot_core: 1 }, bonus: 3 },
  ],
};
export const MEDBAY_REPAIR = [0, 0.15, 0.3, 0.5];
UPGRADES.medbay = {
  name: '醫療站', what: '回來時修護甲',
  desc: '一張病床、一些工具。撤離成功回到安全屋時，身上和背包裡的防彈衣、頭盔自動修一點（不會降低最大耐久）；也可以在工作檯的「做醫療品」分頁自己做醫療品。',
  labels: ['還沒有', '回來修護甲最大耐久的 15%；做得出繃帶、夾板', '修 30%；再做得出再生針、鎮痛針、能量飲料、急救包', '修 50%；再做得出軍用醫療包、腎上腺素、護體針、專注針、手術包（續命針做不出來）'],
  levels: [
    { money: 5000, mats: { loot_tape: 3, med_bandage: 3 }, bonus: 1 },
    { money: 12000, mats: { loot_tape: 4, med_firstaid: 2, loot_battery: 2 }, bonus: 2 },
    { money: 24000, mats: { loot_tape: 4, med_military: 2, loot_radio: 2 }, bonus: 3 },
  ],
};
export const UPGRADE_KEYS = Object.keys(UPGRADES);
export function cleanUpgrades(raw) {
  const out = {};
  for (const k of UPGRADE_KEYS) {
    const v = raw && typeof raw === 'object' ? raw[k] : 0;
    out[k] = Number.isInteger(v) ? Math.max(0, Math.min(UPGRADES[k].levels.length, v)) : 0;
  }
  return out;
}
export function upgradeBonus(levels, key) {
  const n = cleanUpgrades(levels)[key];
  return n > 0 ? UPGRADES[key].levels[n - 1].bonus : 0;
}
export function perksOf(levels) {
  const n = cleanUpgrades(levels).stamina;
  const staminaRegen = n > 0 ? UPGRADES.stamina.levels[n - 1].regen ?? 0 : 0;
  return { pockets: upgradeBonus(levels, 'pockets'), stamina: upgradeBonus(levels, 'stamina'), staminaRegen, health: upgradeBonus(levels, 'health'), secure: upgradeBonus(levels, 'secure') };
}
