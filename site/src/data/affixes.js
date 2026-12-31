import { GEAR, WEAPONS } from './items.js';
export const AFFIXES = {
  steady: { name: '穩定', cats: ['weapon'], values: [10, 20, 30], text: (v) => `後座力 −${v}%` },
  accurate: { name: '精準', cats: ['weapon'], values: [8, 15, 22], text: (v) => `散佈 −${v}%` },
  quick: { name: '快手', cats: ['weapon'], values: [10, 18, 26], text: (v) => `換彈時間 −${v}%` },
  extended: { name: '擴充彈匣', cats: ['weapon'], values: [15, 30, 50], text: (v) => `彈匣 +${v}%（至少多 1 發）` },
  heavy: { name: '重擊', cats: ['weapon'], values: [4, 8, 12], text: (v) => `傷害 +${v}%` },
  deadeye: { name: '神射', cats: ['weapon'], values: [2, 4, 6], text: (v) => `爆頭率 +${v}%` },
  quiet: { name: '消聲', cats: ['weapon'], values: [10, 20, 30], text: (v) => `槍聲範圍 −${v}%` },
  sharp: { name: '鋒利', cats: ['melee'], values: [6, 12, 18], text: (v) => `傷害 +${v}%` },
  swift: { name: '迅捷', cats: ['melee'], values: [8, 15, 22], text: (v) => `揮砍間隔 −${v}%` },
  bleeder: { name: '放血', cats: ['melee'], values: [10, 20, 30], text: (v) => `流血機率 +${v}%` },
  sturdy: { name: '耐磨', cats: ['armor', 'helmet'], values: [15, 30, 45], text: (v) => `磨損 −${v}%` },
  padded: { name: '緩衝', cats: ['armor', 'helmet'], values: [15, 30, 45], text: (v) => `中彈時流血的機率 −${v}%` },
  light: { name: '輕量', cats: ['armor'], values: [30, 60, 100], text: (v) => `移動減速 −${v}%` },
  t_sharp: { name: '磨利', cats: ['melee'], train: true, values: [20], text: (v) => `傷害 +${v}%` },
  t_long: { name: '加長', cats: ['melee'], train: true, values: [0.4], text: (v) => `距離 +${v} 格` },
  t_light: { name: '輕量', cats: ['melee'], train: true, values: [15], text: (v) => `揮得快 ${v}%` },
  t_weight: { name: '配重', cats: ['melee'], train: true, values: [1], text: (v) => `打退 +${v} 格，打中的殭屍愣住一下（不能接著拆窗）` },
  t_wide: { name: '寬刃', cats: ['melee'], train: true, values: [30], text: (v) => `揮砍角度 +${v}°、一下多打 1 隻` },
  t_oil: { name: '浸油', cats: ['melee'], train: true, values: [30], text: (v) => `${v}% 機率讓殭屍著火（燒 3 秒）` },
  t_hook: { name: '倒鉤', cats: ['melee'], train: true, values: [3], text: (v) => `打中的殭屍變慢 ${v} 秒` },
  t_assassin: { name: '暗殺', cats: ['melee'], train: true, values: [4], text: (v) => `偷襲沒發現你的殭屍：傷害 ×${v}（原本 ×3）` },
};
export const TRAIN_AFFIXES = Object.keys(AFFIXES).filter((k) => AFFIXES[k].train);
export const AFFIX_CATS = ['weapon', 'melee', 'armor', 'helmet'];
export const AFFIX_SLOTS = { common: 1, uncommon: 1, rare: 2, epic: 2, legendary: 2 };
export const AFFIX_TIER_WEIGHT = { 1: 60, 2: 30, 3: 10 };
export const FOUND_AFFIX_CHANCE = 0.15;
export const REROLL_COST = {
  common: { money: 500, mats: { loot_radio: 1 } },
  uncommon: { money: 1000, mats: { loot_radio: 1 } },
  rare: { money: 2200, mats: { loot_radio: 2 } },
  epic: { money: 4500, mats: { loot_radio: 3 } },
  legendary: { money: 9000, mats: { loot_radio: 4 } },
};
export const REFINE_COST = { money: 5000, mats: { loot_mistheart: 1 } };
export function affixesFor(cat, id) {
  const launcher = Boolean(id && WEAPONS[id]?.launcher);
  return Object.keys(AFFIXES).filter((k) => !AFFIXES[k].train && AFFIXES[k].cats.includes(cat) && (k !== 'light' || !id || (GEAR[id] && GEAR[id].speedMul < 1)) && !(launcher && (k === 'extended' || k === 'deadeye')));
}
export function cleanAffixes(raw, cat, rarity, id, allowTrain = false) {
  if (!Array.isArray(raw) || !AFFIX_CATS.includes(cat)) return undefined;
  const train = allowTrain && cat === 'melee' && raw.some((a) => a && typeof a.k === 'string' && AFFIXES[a.k]?.train);
  const allowed = train ? TRAIN_AFFIXES : affixesFor(cat, id);
  const out = [];
  const max = train ? 2 : AFFIX_SLOTS[rarity] ?? 1;
  for (const a of raw.slice(0, 4)) {
    if (!a || typeof a !== 'object' || typeof a.k !== 'string' || !Object.hasOwn(AFFIXES, a.k)) continue;
    if (!allowed.includes(a.k) || out.some((b) => b.k === a.k)) continue;
    if (!Number.isInteger(a.t) || a.t < 1 || a.t > AFFIXES[a.k].values.length) continue;
    out.push({ k: a.k, t: a.t });
    if (out.length >= max) break;
  }
  return out.length ? out : undefined;
}
export function affixValue(it, key) {
  if (!it || !it.aff) return 0;
  const a = it.aff.find((x) => x.k === key);
  return a ? AFFIXES[key].values[a.t - 1] : 0;
}
export function affixText(a) {
  const d = AFFIXES[a.k];
  if (d.train) return `${d.name}：${d.text(d.values[0])}`;
  return `${d.name} ${'I'.repeat(a.t)}：${d.text(d.values[a.t - 1])}`;
}
function pickTier(rng, table) {
  let r = rng.float() * Object.values(table).reduce((s, w) => s + w, 0);
  for (const [t, w] of Object.entries(table)) {
    r -= w;
    if (r < 0) return Number(t);
  }
  return 1;
}
export function rollAffixes(rng, cat, rarity, count = AFFIX_SLOTS[rarity] ?? 1, tiers = AFFIX_TIER_WEIGHT, id) {
  const pool = affixesFor(cat, id);
  const out = [];
  while (out.length < count && pool.length) {
    const k = pool.splice(Math.floor(rng.float() * pool.length), 1)[0];
    out.push({ k, t: pickTier(rng, tiers) });
  }
  return out;
}
