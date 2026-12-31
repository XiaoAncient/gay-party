import { attValue } from '../data/attachments.js';
import { ITEMS, AMMO, GEAR, WEAPONS } from '../data/items.js';
import { Rng } from './rng.js';
import { makeItem, addItem, capacity, sameStack } from './inventory.js';
import { putInStash } from './containers.js';
import { isFree, slotsLeft } from './stash.js';
export const SELL_RATE = { valuable: 1, material: 1, default: 0.45 };
export const STOCK_TABLE = [
  ...['ammo_9mm', 'ammo_45', 'ammo_12g'].map((id) => ({ id, chance: 1, n: [60, 120], markup: 1.6 })),
  ...['ammo_556', 'ammo_762'].map((id) => ({ id, chance: 0.9, n: [40, 90], markup: 1.6 })),
  { id: 'ammo_308', chance: 0.6, n: [10, 25], markup: 1.8 },
  { id: 'ammo_bolt', chance: 0.6, n: [10, 20], markup: 1.8 },
  ...['ammo_9mm_ap', 'ammo_45_ap', 'ammo_12g_ap', 'ammo_556_ap', 'ammo_762_ap'].map((id) => ({ id, chance: 0.6, n: [20, 40], markup: 2 })),
  { id: 'ammo_308_ap', chance: 0.4, n: [5, 12], markup: 2.2 },
  { id: 'ammo_bolt_ap', chance: 0.4, n: [5, 10], markup: 2.2 },
  ...['ammo_9mm_hap', 'ammo_45_hap', 'ammo_12g_hap', 'ammo_556_hap', 'ammo_762_hap'].map((id) => ({ id, chance: 0.35, n: [5, 15], markup: 3 })),
  { id: 'ammo_308_hap', chance: 0.2, n: [2, 5], markup: 3.5 },
  { id: 'med_bandage', chance: 1, n: [5, 10], markup: 1.5 },
  { id: 'med_regen', chance: 0.75, n: [1, 2], markup: 1.6 },
  { id: 'med_firstaid', chance: 0.8, n: [2, 4], markup: 1.6 },
  { id: 'med_military', chance: 0.4, n: [1, 2], markup: 2.2 },
  { id: 'repair_armor', chance: 0.7, n: [1, 3], markup: 1.8 },
  { id: 'repair_helmet', chance: 0.6, n: [1, 3], markup: 1.8 },
  { id: 'repair_armor_mil', chance: 0.3, n: [1, 1], markup: 2.4 },
  { id: 'med_energy', chance: 0.7, n: [2, 4], markup: 1.6 },
  { id: 'med_adrenaline', chance: 0.3, n: [1, 2], markup: 2.2 },
  { id: 'throw_smoke', chance: 0.5, n: [1, 3], markup: 1.8 },
  { id: 'throw_frag', chance: 0.3, n: [1, 2], markup: 2.2 },
  { id: 'pistol_old', chance: 1, n: [1, 2], markup: 1.5 },
  { id: 'shotgun_double', chance: 0.8, n: [1, 2], markup: 1.5 },
  { id: 'pistol_service', chance: 0.6, n: [1, 1], markup: 1.8 },
  { id: 'smg_worn', chance: 0.6, n: [1, 1], markup: 1.8 },
  { id: 'pistol_revolver', chance: 0.5, n: [1, 1], markup: 1.8 },
  { id: 'rifle_carbine', chance: 0.4, n: [1, 1], markup: 2 },
  { id: 'smg_45', chance: 0.4, n: [1, 1], markup: 2 },
  { id: 'pistol_silenced', chance: 0.1, n: [1, 1], markup: 2.5 },
  { id: 'sniper_single', chance: 0.3, n: [1, 1], markup: 2 },
  { id: 'melee_machete', chance: 0.4, n: [1, 1], markup: 1.8 },
  { id: 'armor_cloth', chance: 1, n: [1, 2], markup: 1.5 },
  { id: 'armor_police', chance: 0.6, n: [1, 1], markup: 1.8 },
  { id: 'armor_military', chance: 0.25, n: [1, 1], markup: 2.4 },
  { id: 'helmet_hard', chance: 1, n: [1, 2], markup: 1.5 },
  { id: 'helmet_police', chance: 0.5, n: [1, 1], markup: 1.8 },
  { id: 'bag_small', chance: 1, n: [1, 1], markup: 1.5 },
  { id: 'bag_hiking', chance: 0.5, n: [1, 1], markup: 1.8 },
  { id: 'key_radar', chance: 0.2, n: [1, 1], markup: 1.8 },
  { id: 'key_bunker', chance: 0.2, n: [1, 1], markup: 1.8 },
  { id: 'key_sanatorium', chance: 0.2, n: [1, 1], markup: 1.8 },
  { id: 'key_magazine', chance: 0.2, n: [1, 1], markup: 1.8 },
  { id: 'key_tunnel', chance: 0.35, n: [1, 1], markup: 1.6 },
  { id: 'med_splint', chance: 1, n: [3, 6], markup: 1.3 },
  { id: 'med_morphine', chance: 0.6, n: [1, 2], markup: 1.5 },
  { id: 'throw_flash', chance: 0.5, n: [1, 2], markup: 1.7 },
  { id: 'throw_molotov', chance: 0.5, n: [1, 2], markup: 1.7 },
  { id: 'att_grip', chance: 0.6, n: [1, 2], markup: 1.4 },
  { id: 'att_light', chance: 0.5, n: [1, 1], markup: 1.4 },
  { id: 'att_reddot', chance: 0.35, n: [1, 1], markup: 1.5 },
  { id: 'att_brake', chance: 0.25, n: [1, 1], markup: 1.6 },
  { id: 'pistol_45', chance: 0.35, n: [1, 1], markup: 1.8 },
  { id: 'shotgun_police', chance: 0.2, n: [1, 1], markup: 2.2 },
  { id: 'ammo_40mm', chance: 0.3, n: [3, 8], markup: 2.5 },
  { id: 'key_armory', chance: 0.2, n: [1, 1], markup: 1.8 },
  { id: 'key_pharmacy', chance: 0.2, n: [1, 1], markup: 1.8 },
  { id: 'key_subway', chance: 0.3, n: [1, 1], markup: 1.6 },
  { id: 'loot_cloth', chance: 0.8, n: [3, 8], markup: 1.5 },
  { id: 'loot_alcohol', chance: 0.5, n: [1, 3], markup: 1.6 },
  { id: 'att_headlamp', chance: 0.5, n: [1, 1], markup: 1.4 },
];
export const AID = { gun: 'pistol_old', ammo: 'ammo_9mm', rounds: 16, med: 'med_bandage', meds: 3, splint: 'med_splint', splints: 1 };
export const AID_TEXT = '老舊手槍、16 發 9mm、3 個繃帶、1 個夾板';
export const AID_MIN_RAID = 180;
export function aidReady(profile) {
  return profile.aidOk === true;
}
export function aidAfterRaid(profile, { died = false, extracted = false, seconds = 0 } = {}) {
  if (died || extracted || seconds >= AID_MIN_RAID) profile.aidOk = true;
}
export function claimAid(world, profile) {
  const p = world.player;
  const stash = world.stash;
  if (!aidReady(profile)) return '補給已經領過了。打完下一局（被打死、撤離，或待滿 3 分鐘）再來領';
  const mag = Math.min(WEAPONS[AID.gun].mag, AID.rounds);
  const gun = makeItem(world, AID.gun, 1);
  gun.mag = mag;
  gun.ammoId = AID.ammo;
  const items = [gun, makeItem(world, AID.ammo, AID.rounds - mag), makeItem(world, AID.med, AID.meds), makeItem(world, AID.splint, AID.splints)];
  items.sort((a, b) => isFree(a.id) - isFree(b.id));
  const bag = Math.max(0, capacity(p) - p.inv.length);
  const slotN = items.filter((it) => !isFree(it.id)).length;
  const box = stash ? Math.max(0, slotsLeft(stash, AID.gun)) : 0;
  const boxFree = stash ? Math.max(0, slotsLeft(stash, AID.ammo)) : 0;
  if (slotN > bag + box || items.length - slotN > Math.max(0, bag - slotN) + boxFree) return '背包和倉庫都滿了';
  for (const it of items) if (addItem(world, p, it) > 0) putInStash(stash, it);
  if (stash) stash.revealed = stash.items.length;
  profile.aidOk = false;
  return null;
}
export function aidLimit() {
  const s = STOCK_TABLE.find((x) => x.id === AID.gun);
  return Math.ceil(ITEMS[AID.gun].value * (s ? s.markup : 1.5));
}
export function buyPack(id) {
  return AMMO[id] ? Math.min(20, ITEMS[id].stack) : 1;
}
export function sellPrice(it) {
  const d = ITEMS[it.id];
  let v = d.value * (it.n || 1);
  if ((d.cat === 'armor' || d.cat === 'helmet') && it.max) v *= Math.max(0.1, it.dur / GEAR[it.id].dur);
  if (it.aff) v *= 1 + 0.12 * it.aff.reduce((sum, a) => sum + a.t, 0);
  v += attValue(it);
  if (d.cat === 'weapon' && it.mag) v += (AMMO[it.ammoId]?.value ?? 0) * it.mag;
  return Math.max(1, Math.floor(v * (SELL_RATE[d.cat] ?? SELL_RATE.default)));
}
export function rollStock(seed) {
  const rng = new Rng(seed >>> 0);
  const stock = [];
  for (const s of STOCK_TABLE) {
    if (!rng.chance(s.chance)) continue;
    const n = rng.int(s.n[0], s.n[1]);
    stock.push({ id: s.id, n, price: Math.ceil(ITEMS[s.id].value * s.markup) });
  }
  return stock;
}
export function refreshTrader(profile) {
  if (!profile.trader || profile.trader.raids !== profile.stats.raids) {
    profile.trader = { stock: rollStock(0x7ade + profile.stats.raids * 7919 + profile.stats.extracts * 31), raids: profile.stats.raids };
  }
  return profile.trader;
}
export function buy(world, p, stash, profile, index) {
  const entry = profile.trader?.stock[index];
  if (!entry || entry.n <= 0) return '賣完了';
  const qty = Math.min(buyPack(entry.id), entry.n);
  const cost = entry.price * qty;
  if (profile.money < cost) return '錢不夠';
  const it = makeItem(world, entry.id, qty);
  it.n = qty;
  if (ITEMS[entry.id].cat === 'weapon') it.mag = 0;
  const left = addItem(world, p, it);
  if (left > 0) {
    if (!stash || slotsLeft(stash, entry.id) <= 0) {
      takeBack(p, it, qty - left);
      return '背包和倉庫都滿了';
    }
    const rest = makeItem(world, entry.id, left);
    rest.n = left;
    if (ITEMS[entry.id].cat === 'weapon') rest.mag = 0;
    stash.items.push(rest);
    stash.revealed = stash.items.length;
  }
  profile.money -= cost;
  entry.n -= qty;
  return null;
}
function takeBack(p, it, n) {
  let need = n;
  for (let i = p.inv.length - 1; i >= 0 && need > 0; i--) {
    const s = p.inv[i];
    if (!sameStack(s, it)) continue;
    const k = Math.min(s.n, need);
    s.n -= k;
    need -= k;
    if (s.n <= 0) p.inv.splice(i, 1);
  }
}
export function sell(p, stash, profile, uid) {
  for (const list of [p.inv, stash ? stash.items : []]) {
    const i = list.findIndex((s) => s.uid === uid);
    if (i < 0) continue;
    const got = sellPrice(list[i]);
    list.splice(i, 1);
    if (stash && list === stash.items) stash.revealed = stash.items.length;
    profile.money += got;
    return got;
  }
  return 0;
}
export { capacity };
