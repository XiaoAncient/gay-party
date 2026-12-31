import { ITEMS, REMOVED_ITEMS, MEDS } from '../data/items.js';
import { STARTER_LOADOUT, sanitizeLoadout, cleanItem, buildLoadout, dumpLoadout } from './loadout.js';
import { makeItem } from './inventory.js';
import { cleanUpgrades, upgradeBonus } from '../data/upgrades.js';
import { isFree, FREE_STACKS } from './stash.js';
export const SAVE_VERSION = 1;
export const RANGE_ARMORS = [null, ...Object.keys(ITEMS).filter((id) => ITEMS[id].cat === 'armor' && !ITEMS[id].zombieOnly).sort((a, b) => ITEMS[a].cls - ITEMS[b].cls)];
export const RANGE_REFUND = 3000;
export const START_MONEY = 1500;
export const STASH_SLOTS = 60;
const MAX_STASH = 200;
export function stashSlots(profile) {
  return STASH_SLOTS + upgradeBonus(profile.upgrades, 'stash');
}
const MAX_MONEY = 1e9;
export const MIGRATIONS = {
  0: () => newProfile(),
};
export function newProfile() {
  return {
    version: SAVE_VERSION,
    money: START_MONEY,
    stash: [{ id: 'ammo_9mm', n: 60 }, { id: 'med_bandage', n: 3 }, { id: 'loot_tape', n: 1 }],
    loadout: JSON.parse(JSON.stringify(STARTER_LOADOUT)),
    stats: { raids: 0, extracts: 0, deaths: 0, kills: 0 },
    trader: null,
    inRaid: false,
    upgrades: cleanUpgrades(null),
    aidOk: true,
    quickbar: [...DEFAULT_QUICKBAR],
    nextSeed: 0,
    insured: [],
    insReturn: [],
  };
}
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const int = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d);
function refund(raw) {
  if (!isObj(raw) || typeof raw.id !== 'string' || Object.hasOwn(ITEMS, raw.id) || !Object.hasOwn(REMOVED_ITEMS, raw.id)) return 0;
  return REMOVED_ITEMS[raw.id] * int(raw.n, 1, 9999, 1);
}
export function sanitizeProfile(raw) {
  let r = isObj(raw) ? raw : null;
  if (!r) return newProfile();
  let v = int(r.version, 0, SAVE_VERSION, 0);
  while (v < SAVE_VERSION) {
    r = MIGRATIONS[v](r);
    v++;
  }
  let money = int(r.money, 0, MAX_MONEY, START_MONEY);
  if (isObj(r.upgrades) && Number.isInteger(r.upgrades.range) && r.upgrades.range >= 1) money = Math.min(MAX_MONEY, money + RANGE_REFUND);
  const upgrades = cleanUpgrades(r.upgrades);
  const slots = Math.min(MAX_STASH, stashSlots({ upgrades }));
  const stashRaw = Array.isArray(r.stash) ? r.stash.slice(0, (MAX_STASH + FREE_STACKS) * 2) : [];
  const stash = [];
  let used = 0;
  let free = 0;
  for (const it of stashRaw) {
    money += refund(it);
    const c = cleanItem(it);
    if (!c) continue;
    if (isFree(c.id) ? free++ < FREE_STACKS + slots : used++ < slots) stash.push(c);
  }
  const lr = isObj(r.loadout) ? r.loadout : {};
  for (const k of ['melee', 'armor', 'helmet', 'backpack']) money += refund(lr[k]);
  for (const it of [...(Array.isArray(lr.weapons) ? lr.weapons : []), ...(Array.isArray(lr.inv) ? lr.inv : []), ...(Array.isArray(lr.secure) ? lr.secure : [])]) money += refund(it);
  for (const it of Array.isArray(r.insReturn) ? r.insReturn.slice(0, 20) : []) money += refund(it);
  const st = isObj(r.stats) ? r.stats : {};
  const stats = {};
  for (const k of ['raids', 'extracts', 'deaths', 'kills']) stats[k] = int(st[k], 0, 1e7, 0);
  return {
    version: SAVE_VERSION,
    money: Math.min(MAX_MONEY, money),
    stash,
    loadout: sanitizeLoadout(r.loadout, upgradeBonus(upgrades, 'pockets'), upgradeBonus(upgrades, 'secure')),
    stats,
    trader: sanitizeTrader(r.trader),
    inRaid: r.inRaid === true,
    upgrades,
    aidOk: typeof r.aidOk === 'boolean' ? r.aidOk : int(r.aidRaid, -1, 1e7, -1) !== stats.raids,
    quickbar: cleanQuickbar(r.quickbar),
    nextSeed: Number.isInteger(r.nextSeed) && r.nextSeed > 0 && r.nextSeed <= 0x7fffffff ? r.nextSeed : 0,
    insured: (Array.isArray(r.insured) ? r.insured.slice(0, 5) : []).map((d) => cleanItem(d)).filter((d) => d && d.ins),
    insReturn: (Array.isArray(r.insReturn) ? r.insReturn.slice(0, 20) : []).map((d) => cleanItem(d)).filter(Boolean).map(({ ins, ...rest }) => rest),
  };
}
function sanitizeTrader(t) {
  if (!isObj(t) || !Array.isArray(t.stock)) return null;
  const stock = [];
  for (const s of t.stock.slice(0, 64)) {
    if (!isObj(s) || typeof s.id !== 'string' || !Object.hasOwn(ITEMS, s.id) || ITEMS[s.id].zombieOnly) continue;
    stock.push({ id: s.id, n: int(s.n, 0, 9999, 0), price: int(s.price, 1, MAX_MONEY, 1) });
  }
  return { stock, raids: int(t.raids, 0, 1e7, 0) };
}
export function ensureBasics(profile) {
  if (!profile.loadout.melee) profile.loadout.melee = { id: 'melee_knife', n: 1 };
  return profile;
}
export const QUICK_SLOTS = 5;
export const DEFAULT_QUICKBAR = ['med_bandage', 'med_regen', 'med_firstaid', 'med_military', 'med_surgery'];
const QUICK_RENAMED = { med_painkiller: 'med_regen', med_tourniquet: 'med_regen' };
export function cleanQuickbar(raw) {
  if (!Array.isArray(raw)) return [...DEFAULT_QUICKBAR];
  const out = [];
  for (let i = 0; i < QUICK_SLOTS; i++) {
    let id = raw[i];
    if (typeof id === 'string' && Object.hasOwn(QUICK_RENAMED, id)) id = QUICK_RENAMED[id];
    out.push(typeof id === 'string' && Object.hasOwn(MEDS, id) && !out.includes(id) ? id : null);
  }
  return out;
}
export function buildStash(world, stash) {
  return stash.map((d) => {
    const it = makeItem(world, d.id, d.n);
    if (d.mag !== undefined) it.mag = d.mag;
    if (d.ammoId) it.ammoId = d.ammoId;
    if (d.max !== undefined) it.max = d.max;
    if (d.dur !== undefined) it.dur = d.dur;
    if (d.aff) it.aff = d.aff.map((a) => ({ ...a }));
    if (d.att) it.att = { ...d.att };
    if (d.ins) it.ins = d.ins;
    return it;
  });
}
export function dumpItems(items) {
  return dumpLoadout({ weapons: [], inv: items }).inv;
}
export { buildLoadout, dumpLoadout };
export function loadoutValue(data) {
  const all = [...data.weapons, data.melee, data.armor, data.helmet, data.backpack, ...data.inv].filter(Boolean);
  return all.reduce((s, it) => s + ITEMS[it.id].value * (it.n || 1), 0);
}
export function emptyLoadout(secure = []) {
  return { weapons: [null, null], melee: { id: 'melee_knife', n: 1 }, armor: null, helmet: null, backpack: null, inv: [], secure: Array.isArray(secure) ? secure : [] };
}
