import { ITEMS, WEAPONS, AMMO, GEAR } from '../data/items.js';
import { cleanAffixes } from '../data/affixes.js';
import { cleanAttachments } from '../data/attachments.js';
import { weaponStats } from './stats.js';
import { makeItem, BASE_SLOTS, SECURE_BASE, SECURE_MAX, SECURE_CATS } from './inventory.js';
export const STARTER_LOADOUT = {
  weapons: [{ id: 'smg_worn' }, { id: 'pistol_old' }],
  melee: { id: 'melee_knife' },
  armor: { id: 'armor_cloth' },
  helmet: null,
  backpack: { id: 'bag_small' },
  inv: [{ id: 'ammo_9mm_ap', n: 60 }, { id: 'ammo_9mm', n: 20 }, { id: 'med_bandage', n: 2 }, { id: 'med_firstaid', n: 1 }],
  secure: [],
};
const MAX_INV = 64;
function isObj(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}
function int(v, lo, hi, dflt) {
  return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : dflt;
}
export function cleanItem(raw, cats) {
  if (!isObj(raw) || typeof raw.id !== 'string' || !Object.hasOwn(ITEMS, raw.id)) return null;
  const d = ITEMS[raw.id];
  if (d.zombieOnly) return null;
  if (cats && !cats.includes(d.cat)) return null;
  const it = { id: raw.id, n: int(raw.n, 1, d.stack ?? 1, 1) };
  if (typeof raw.ins === 'string' && /^[\w-]{1,32}$/.test(raw.ins) && !(d.stack > 1)) it.ins = raw.ins;
  const aff = cleanAffixes(raw.aff, d.cat, d.rarity, raw.id);
  if (aff) it.aff = aff;
  if (d.cat === 'weapon') {
    const att = cleanAttachments(raw.att, raw.id);
    if (att) it.att = att;
    const w = weaponStats(it);
    it.n = 1;
    it.mag = int(raw.mag, 0, w.mag, w.mag);
    const ammo = typeof raw.ammoId === 'string' && Object.hasOwn(AMMO, raw.ammoId) ? AMMO[raw.ammoId] : null;
    if (ammo && ammo.caliber === w.caliber) it.ammoId = raw.ammoId;
  }
  if (d.cat === 'armor' || d.cat === 'helmet') {
    const full = GEAR[raw.id].dur;
    it.max = int(raw.max, 1, full, full);
    it.dur = Number.isFinite(raw.dur) ? Math.max(0, Math.min(it.max, Math.round(raw.dur * 10) / 10)) : it.max;
    const att = d.cat === 'helmet' ? cleanAttachments(raw.att, raw.id) : undefined;
    if (att) it.att = att;
  }
  return it;
}
export function sanitizeLoadout(raw, pocketBonus = 0, secureBonus = 0) {
  const r = isObj(raw) ? raw : {};
  const weapons = Array.isArray(r.weapons) ? r.weapons.slice(0, 2) : [];
  const out = {
    weapons: [cleanItem(weapons[0], ['weapon']), cleanItem(weapons[1], ['weapon'])],
    melee: cleanItem(r.melee, ['melee']),
    armor: cleanItem(r.armor, ['armor']),
    helmet: cleanItem(r.helmet, ['helmet']),
    backpack: cleanItem(r.backpack, ['backpack']),
    inv: [],
  };
  const cap = BASE_SLOTS + (Number.isInteger(pocketBonus) ? Math.max(0, Math.min(20, pocketBonus)) : 0) + (out.backpack ? GEAR[out.backpack.id].slots : 0) + (out.armor ? GEAR[out.armor.id].pouch ?? 0 : 0);
  const inv = Array.isArray(r.inv) ? r.inv.slice(0, MAX_INV) : [];
  for (const raw2 of inv) {
    if (out.inv.length >= cap) break;
    const it = cleanItem(raw2);
    if (it) out.inv.push(it);
  }
  const secCap = Math.min(SECURE_MAX, SECURE_BASE + (Number.isInteger(secureBonus) ? Math.max(0, secureBonus) : 0));
  out.secure = [];
  for (const raw2 of Array.isArray(r.secure) ? r.secure.slice(0, SECURE_MAX * 2) : []) {
    if (out.secure.length >= secCap) break;
    const it = cleanItem(raw2, SECURE_CATS);
    if (it) out.secure.push(it);
  }
  let ins = 0;
  for (const it of [...out.weapons, out.melee, out.armor, out.helmet, out.backpack, ...out.inv]) if (it && it.ins && ++ins > 5) delete it.ins;
  for (const it of out.secure) delete it.ins;
  return out;
}
export function buildLoadout(world, data) {
  const make = (d) => {
    if (!d) return null;
    const it = makeItem(world, d.id, d.n);
    if (d.mag !== undefined) it.mag = d.mag;
    if (d.ammoId) it.ammoId = d.ammoId;
    if (d.max !== undefined) it.max = d.max;
    if (d.dur !== undefined) it.dur = d.dur;
    if (d.aff) it.aff = d.aff.map((a) => ({ ...a }));
    if (d.att) it.att = { ...d.att };
    if (d.ins) it.ins = d.ins;
    return it;
  };
  return {
    weapons: [make(data.weapons[0]), make(data.weapons[1])],
    melee: make(data.melee),
    armor: make(data.armor),
    helmet: make(data.helmet),
    backpack: make(data.backpack),
    inv: data.inv.map(make),
    secure: (data.secure ?? []).map(make),
  };
}
export function dumpLoadout(p) {
  const dump = (it) => {
    if (!it) return null;
    const d = { id: it.id, n: it.n };
    if (it.mag !== undefined) d.mag = it.mag;
    if (it.ammoId) d.ammoId = it.ammoId;
    if (it.max !== undefined) d.max = it.max;
    if (it.dur !== undefined) d.dur = Math.round(it.dur * 10) / 10;
    if (it.aff && it.aff.length) d.aff = it.aff.map((a) => ({ k: a.k, t: a.t }));
    if (it.att && Object.keys(it.att).length) d.att = { ...it.att };
    if (it.ins) d.ins = it.ins;
    return d;
  };
  return {
    weapons: [dump(p.weapons[0]), dump(p.weapons[1])],
    melee: dump(p.melee),
    armor: dump(p.armor),
    helmet: dump(p.helmet),
    backpack: dump(p.backpack),
    inv: p.inv.map(dump),
    secure: (p.secure ?? []).map(dump),
  };
}
