
export const UPS = { pick4: { name: '出發獎勵四選一', cost: 60, desc: '出發準備的時候抽 4 張卡（原本 3 張）；房間裡有人解鎖就算' } };
export const UP_IDS = Object.keys(UPS);
export function cleanUps(v) {
  return Array.isArray(v) ? [...new Set(v.filter((id) => typeof id === 'string' && Object.hasOwn(UPS, id)))] : [];
}
export function unlockUp(save, id) {
  if (typeof id !== 'string' || !Object.hasOwn(UPS, id)) return '沒有這個升級';
  save.ups = cleanUps(save.ups);
  if (save.ups.includes(id)) return `${UPS[id].name}已經有了`;
  if ((save.miles ?? 0) < UPS[id].cost) return `要 ${UPS[id].cost} 里程（你有 ${save.miles ?? 0}）`;
  save.miles -= UPS[id].cost;
  save.ups.push(id);
  return null;
}
export const BLUEPRINTS = {
  hmg: { name: '重機槍塔', cost: 40, desc: '射得慢、一發很重，子彈穿過兩三隻殭屍、射得遠；轉得慢（一槍用 2 發砲塔子彈）' },
  sniper: { name: '狙擊塔', cost: 40, desc: '射程最遠，先打最硬的（Boss、精英、大隻的），打 Boss 不減半；一槍很慢（一槍用 3 發砲塔子彈）' },
  gren: { name: '榴彈塔', cost: 50, desc: '朝殭屍最擠的地方打榴彈（撞到就爆，一炸一片）；太近的不打。用砲彈箱（一發 1 顆），解鎖了這一趟才撿得到砲彈箱' },
  mortar: { name: '迫擊砲', cost: 60, desc: '越過牆、房子，砲彈落在殭屍最多的地方（地上先出現紅圈）；很遠也打得到，4 格內不打。用砲彈箱（一發 1 顆）' },
};
export const BP_IDS = Object.keys(BLUEPRINTS);
export function cleanBps(v) {
  return Array.isArray(v) ? [...new Set(v.filter((id) => typeof id === 'string' && Object.hasOwn(BLUEPRINTS, id)))] : [];
}
export function unlockBp(save, id) {
  if (typeof id !== 'string' || !Object.hasOwn(BLUEPRINTS, id)) return '沒有這張藍圖';
  save.bps = cleanBps(save.bps);
  if (save.bps.includes(id)) return `${BLUEPRINTS[id].name}的藍圖已經有了`;
  if ((save.miles ?? 0) < BLUEPRINTS[id].cost) return `要 ${BLUEPRINTS[id].cost} 里程（你有 ${save.miles ?? 0}）`;
  save.miles -= BLUEPRINTS[id].cost;
  save.bps.push(id);
  return null;
}
export const TALENT_NUM = 3;
export const TAL_FINAL = {
  regen: { wait: 3, every: 3, hp: 1 },
  stam: 0.1,
  freeBag: 24,
};
export const TALENTS = {
  hp: { name: '生命', per: 5, bit: 1, final: '自癒', finalText: `沒在流血、${TAL_FINAL.regen.wait} 秒沒被打，每 ${TAL_FINAL.regen.every} 秒回 ${TAL_FINAL.regen.hp} 生命（一分鐘 20），回到滿為止` },
  stam: { name: '耐力', per: 0.1, bit: 2, final: '越打越有力', finalText: `打死一隻殭屍，體力回 ${Math.round(TAL_FINAL.stam * 100)}%` },
  loot: { name: '搜刮', per: 0.1, bit: 4, final: '眼尖', finalText: '空的箱子遠遠就看得出來（變暗）；箱子一打開，裡面的東西馬上全部看到' },
  bag: { name: '背包', per: 1, bit: 8, final: '搬運工', finalText: `背包只有材料（煤袋、木板、零件、砲塔彈藥箱、布、釘子…）佔格子；子彈、藥、武器、手榴彈不佔（最多 ${TAL_FINAL.freeBag} 疊）` },
};
const NUM_TEXT = {
  hp: (n) => `生命上限 +${n * 5}`,
  stam: (n) => `體力上限 +${n * 10}%（跑得久、多揮幾下）`,
  loot: (n) => `搜箱子快 ${n * 10}%`,
  bag: (n) => `背包 +${n} 格`,
};
for (const [id, T] of Object.entries(TALENTS)) T.text = (n) => (n > TALENT_NUM ? `最終升級「${T.final}」：${T.finalText}` : NUM_TEXT[id](n));
export const TALENT_IDS = Object.keys(TALENTS);
export const TALENT_MAX = TALENT_NUM + 1;
export const TALENT_COST = [15, 30, 60, 120];
export function cleanTal(t) {
  const o = t && typeof t === 'object' && !Array.isArray(t) ? t : {};
  return Object.fromEntries(TALENT_IDS.map((id) => [id, Number.isInteger(o[id]) ? Math.max(0, Math.min(TALENT_MAX, o[id])) : 0]));
}
export function talentCost(tal, id) {
  if (!Object.hasOwn(TALENTS, id)) return null;
  const n = cleanTal(tal)[id];
  return n >= TALENT_MAX ? null : TALENT_COST[n];
}
export function learnTalent(save, id) {
  if (!Object.hasOwn(TALENTS, id)) return '沒有這個天賦';
  save.tal = cleanTal(save.tal);
  const cost = talentCost(save.tal, id);
  if (cost === null) return `${TALENTS[id].name}已經學滿了`;
  if ((save.miles ?? 0) < cost) return `要 ${cost} 里程（你有 ${save.miles ?? 0}）`;
  save.miles -= cost;
  save.tal[id]++;
  return null;
}
export function talentStats(tal) {
  const t = cleanTal(tal);
  const n = (id) => Math.min(TALENT_NUM, t[id]);
  return {
    hp: TALENTS.hp.per * n('hp'),
    stam: Math.round((1 + TALENTS.stam.per * n('stam')) * 100) / 100,
    search: Math.round((1 + TALENTS.loot.per * n('loot')) * 100) / 100,
    slots: TALENTS.bag.per * n('bag'),
    fin: TALENT_IDS.reduce((s, id) => s | (t[id] > TALENT_NUM ? TALENTS[id].bit : 0), 0),
  };
}
export const LOCOS = {
  steam: { name: '舊蒸汽車頭', short: '舊蒸汽', cost: 0, speed: 1, fuel: 1, boiler: 1, cars: 3, good: '一開始就有、最多加掛 3 節', bad: '沒有特別的' },
  light: { name: '輕便車頭', short: '輕便', cost: 30, speed: 1.25, fuel: 0.7, boiler: 0.8, cars: 1, good: '開得快（1.25 倍）、燃料省三成', bad: '鍋爐只有八成、只能加掛 1 節' },
  armored: { name: '裝甲車頭', short: '裝甲', cost: 50, speed: 0.85, fuel: 1.3, boiler: 1.5, cars: 2, bdmg: 0.8, good: '鍋爐 1.5 倍、鍋爐被打少兩成', bad: '開得慢（0.85 倍）、燃料多三成、最多 2 節' },
  diesel: { name: '柴油車頭', short: '柴油', cost: 60, speed: 1, fuel: 1, boiler: 1, cars: 4, chase: 1.5, arrive: 0.8, depart: 0.5, smoke: false, good: '不冒煙（車站引來的第一波少兩成）、起步快（開車倒數少一半）、最多加掛 4 節', bad: '很吵：開車的時候追上來的殭屍多五成' },
  crane: { name: '工程車頭', short: '工程', cost: 40, speed: 0.85, fuel: 1, boiler: 0.8, cars: 2, selfFix: 2, fix: 2, good: '開車的時候鍋爐自己慢慢修（每秒 2）、按 E 修鍋爐一次修兩倍（零件省一半）', bad: '開得慢（0.85 倍）、鍋爐只有八成、最多 2 節' },
  plow: { name: '破障車頭', short: '破障', cost: 50, speed: 1, fuel: 1.2, boiler: 1, cars: 3, plow: true, good: '前面的大犁：屍潮那一段也能換檔、快檔的時候樹枝打不掉木板', bad: '燃料多兩成' },
};
export const LOCO_IDS = Object.keys(LOCOS);
export function locoId(v) {
  return typeof v === 'string' && Object.hasOwn(LOCOS, v) ? v : 'steam';
}
export function locoOf(run) {
  return LOCOS[locoId(run?.loco)];
}
export function cleanLocos(v) {
  return Array.isArray(v) ? [...new Set(v.filter((id) => typeof id === 'string' && id !== 'steam' && Object.hasOwn(LOCOS, id)))] : [];
}
export function hasLoco(locos, id) {
  return id === 'steam' || (typeof id === 'string' && cleanLocos(locos).includes(id));
}
export function unlockLoco(save, id) {
  if (typeof id !== 'string' || !Object.hasOwn(LOCOS, id)) return '沒有這個車頭';
  save.locos = cleanLocos(save.locos);
  if (hasLoco(save.locos, id)) return `${LOCOS[id].name}已經有了`;
  const cost = LOCOS[id].cost;
  if ((save.miles ?? 0) < cost) return `要 ${cost} 里程（你有 ${save.miles ?? 0}）`;
  save.miles -= cost;
  save.locos.push(id);
  return null;
}
export const FOG = {
  max: 10, miles: 0.1, count: 1.1, mist: 1, bossHp: 1.2, parts: 10, tear: 1.1, fuel: 2, diff: 1, medEmpty: 0.5, nightEvery: 2,
  text: ['殭屍多一成', '霧一開始近一站', '精英、Boss 的血多兩成', '一開始零件少 10 個', '殭屍拆木板快一成', '一開始燃料少 2', '殭屍再強一級（走得快、拆木板快）', '醫療櫃更常是空的（三成 → 五成）', '晚上比較多（每兩欄一個晚上）', '終點站多一隻精英 Boss'],
};
export function cleanFog(v) {
  return Number.isInteger(v) ? Math.max(0, Math.min(FOG.max, v)) : 0;
}
export function fogLv(run) {
  return cleanFog(run?.fog);
}
export function fogMiles(run, n) {
  return Math.round(n * (1 + FOG.miles * fogLv(run)));
}
