
export const FACTIONS = [
  { id: 'rail', name: '鐵道工會', color: '#d8903e', who: '鐵路技師、司爐、鐵匠' },
  { id: 'caravan', name: '商隊', color: '#d8c452', who: '商人' },
  { id: 'militia', name: '自警團', color: '#80b060', who: '獵人、退伍軍人' },
  { id: 'shelter', name: '避難所', color: '#6eaad8', who: '醫生、小孩、老奶奶' },
  { id: 'cult', name: '霧之教團', color: '#a894c8', who: '教徒（拉攏教團，其他陣營都會降）' },
];
export const FAC_IDS = FACTIONS.map((f) => f.id);
export const FAC_NAME = Object.fromEntries(FACTIONS.map((f) => [f.id, f.name]));
export const AFF = {
  min: -100,
  max: 100,
  deliver: 10,
  die: -15,
  buy: 2,
  cultSpill: 0.5,
  hostile: -50,
  cold: -20,
  friendly: 20,
  ally: 50,
  price: { cold: 1.2, friendly: 0.9 },
  gift: 0.35,
  quarrel: { chance: 0.5, side: 15, leave: 0.5, mediate: 15 },
  help: {
    n: 2, max: 2, every: 1.2, range: 13, dmg: 30, weapon: 'pistol_old',
    look: { rail: 'pass_tech', caravan: 'tmerc', militia: 'pass_hunter', shelter: 'pass_nurse', cult: 'tcult' },
    spots: [{ x: 26.5, y: 20.5 }, { x: 33.5, y: 23.5 }, { x: 19.5, y: 21.5 }, { x: 13.5, y: 22.5 }],
  },
  gifts: {
    rail: { text: '鐵道工會的人送來一箱零件和一袋煤', parts: 12, fuel: 1 },
    caravan: { text: '商隊送來一袋零件', parts: 20 },
    militia: { text: '自警團送來子彈和一箱砲塔彈藥', ammo: 20, tammo: 1 },
    shelter: { text: '避難所送來一包藥（放在生活車廂的地上）', items: [['med_firstaid', 1], ['med_bandage', 2]] },
    cult: { text: '霧之教團替你們祈禱：霧的祝福（下一個有殭屍的站殭屍少一些）', bless: true },
  },
};
export const TIERS = ['hostile', 'cold', 'neutral', 'friendly', 'ally'];
export const TIER_NAMES = { hostile: '敵對', cold: '冷淡', neutral: '普通', friendly: '友好', ally: '盟友' };
export function cleanAff(v) {
  return FAC_IDS.map((_, i) => (Array.isArray(v) && Number.isFinite(v[i]) ? Math.max(AFF.min, Math.min(AFF.max, Math.round(v[i]))) : 0));
}
export function affOf(run, f) {
  const v = run?.aff?.[FAC_IDS.indexOf(f)];
  return Number.isFinite(v) ? v : 0;
}
export function tierOf(v) {
  if (v <= AFF.hostile) return 'hostile';
  if (v <= AFF.cold) return 'cold';
  if (v >= AFF.ally) return 'ally';
  if (v >= AFF.friendly) return 'friendly';
  return 'neutral';
}
export function tierFor(run, f) {
  return tierOf(affOf(run, f));
}
export function friendlyTo(run, f) {
  const t = tierFor(run, f);
  return t === 'friendly' || t === 'ally';
}
export function priceMul(run, f) {
  if (!f || !FAC_IDS.includes(f)) return 1;
  const t = tierFor(run, f);
  return t === 'hostile' || t === 'cold' ? AFF.price.cold : t === 'friendly' || t === 'ally' ? AFF.price.friendly : 1;
}
export function priceOf(run, f, base) {
  return Math.max(0, Math.round(base * priceMul(run, f)));
}
export function allyCount(run) {
  return FAC_IDS.filter((f) => tierFor(run, f) === 'ally').length;
}
