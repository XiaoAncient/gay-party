import { ITEMS, AMMO, GEAR, itemDef, defaultAmmo } from '../data/items.js';
import { TAL_FINAL } from '../data/trainmeta.js';
export const BASE_SLOTS = 8;
export function makeItem(world, id, n = 1) {
  const d = itemDef(id);
  const it = { uid: world.nextUid++, id, n: Math.max(1, Math.min(n, d.stack)) };
  if (d.cat === 'weapon') {
    it.n = 1;
    it.mag = d.mag;
    it.ammoId = defaultAmmo(d.caliber);
  }
  if (d.cat === 'armor' || d.cat === 'helmet') {
    it.cls = d.cls;
    it.dur = d.dur;
    it.max = d.dur;
  }
  return it;
}
export const SECURE_BASE = 1;
export const SECURE_MAX = 5;
export const SECURE_CATS = ['valuable', 'material', 'key', 'med', 'ammo', 'throw', 'repair'];
export function secureSlots(e) {
  if (e.noSecure) return 0;
  return Math.min(SECURE_MAX, SECURE_BASE + (e.secureBonus || 0));
}
export function canSecure(id) {
  return Object.hasOwn(ITEMS, id) && SECURE_CATS.includes(ITEMS[id].cat);
}
export function carries(e, id) {
  return (e.inv ?? []).some((s) => s.id === id) || (e.secure ?? []).some((s) => s.id === id);
}
export function addToList(world, list, cap, it) {
  const d = ITEMS[it.id];
  let left = it.n;
  if (d.stack > 1) {
    for (const s of list) {
      if (!sameStack(s, it) || s.n >= d.stack) continue;
      const k = Math.min(d.stack - s.n, left);
      s.n += k;
      left -= k;
      if (left === 0) break;
    }
  }
  let first = true;
  while (left > 0 && list.length < cap) {
    const k = Math.min(d.stack, left);
    if (first && k === it.n) {
      list.push(it);
      return 0;
    }
    list.push({ ...it, uid: world.nextUid++, n: k });
    first = false;
    left -= k;
  }
  it.n = left;
  return left;
}
export function sameStack(a, b) {
  return a.id === b.id;
}
const SORT_CATS = ['weapon', 'melee', 'armor', 'helmet', 'backpack', 'attachment', 'ammo', 'med', 'throw', 'repair', 'key', 'valuable', 'material'];
const SORT_RARITY = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
export function sortItems(list) {
  const out = [];
  const stacks = new Map();
  for (const it of list) {
    const max = ITEMS[it.id].stack ?? 1;
    if (max <= 1) out.push(it);
    else {
      if (!stacks.has(it.id)) stacks.set(it.id, []);
      stacks.get(it.id).push(it);
    }
  }
  for (const [id, group] of stacks) {
    const max = ITEMS[id].stack;
    let total = group.reduce((n, s) => n + s.n, 0);
    for (const s of group) {
      if (total <= 0) break;
      s.n = Math.min(max, total);
      total -= s.n;
      out.push(s);
    }
  }
  const key = (it) => {
    const d = ITEMS[it.id];
    const c = SORT_CATS.indexOf(d.cat);
    return [c < 0 ? 99 : c, SORT_RARITY.indexOf(d.rarity), -d.value, it.id];
  };
  out.sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] < kb[i] ? -1 : 1;
    return b.n - a.n;
  });
  return out;
}
export function extraSlots(it) {
  if (!it || !GEAR[it.id]) return 0;
  return GEAR[it.id].slots ?? GEAR[it.id].pouch ?? 0;
}
export function capacity(e) {
  return BASE_SLOTS + (e.pocketBonus || 0) + extraSlots(e.backpack) + extraSlots(e.armor);
}
export function bagFree(e, id) {
  return ((e?.tfin ?? 0) & 8) !== 0 && Object.hasOwn(ITEMS, id) && ITEMS[id].cat !== 'material';
}
export function bagUsed(e) {
  let n = 0;
  for (const s of e.inv) if (!bagFree(e, s.id)) n++;
  return n;
}
export function bagSlotsLeft(e, id) {
  if (!bagFree(e, id)) return capacity(e) - bagUsed(e);
  return TAL_FINAL.freeBag - (e.inv.length - bagUsed(e));
}
export function bagRoom(e, id) {
  const max = ITEMS[id].stack ?? 1;
  let room = Math.max(0, bagSlotsLeft(e, id)) * max;
  if (max > 1) for (const s of e.inv) if (s.id === id) room += Math.max(0, max - s.n);
  return room;
}
export function bagCost(e, it) {
  return it && !bagFree(e, it.id) ? 1 : 0;
}
export function addItem(world, e, it) {
  const d = ITEMS[it.id];
  let left = it.n;
  if (d.stack > 1) {
    for (const s of e.inv) {
      if (!sameStack(s, it) || s.n >= d.stack) continue;
      const k = Math.min(d.stack - s.n, left);
      s.n += k;
      left -= k;
      if (left === 0) break;
    }
  }
  let first = true;
  while (left > 0 && bagSlotsLeft(e, it.id) > 0) {
    const k = Math.min(d.stack, left);
    if (first && k === it.n) {
      e.inv.push(it);
      return 0;
    }
    e.inv.push({ ...it, uid: world.nextUid++, n: k });
    first = false;
    left -= k;
  }
  it.n = left;
  return left;
}
export function ammoCount(e, caliber) {
  if (e.infiniteAmmo) return Infinity;
  let n = 0;
  for (const s of e.inv) if (AMMO[s.id] && AMMO[s.id].caliber === caliber) n += s.n;
  return n;
}
function hasAmmo(e, ammoId) {
  return e.inv.some((s) => s.id === ammoId && s.n > 0);
}
export function pickAmmoType(e, caliber, preferred) {
  if (e.infiniteAmmo) return preferred;
  if (preferred && hasAmmo(e, preferred)) return preferred;
  let best = null;
  for (const s of e.inv) {
    const a = AMMO[s.id];
    if (!a || a.caliber !== caliber || s.n <= 0) continue;
    if (!best || a.pen > AMMO[best].pen) best = s.id;
  }
  return best;
}
export function ammoTypes(e, caliber) {
  const set = new Set();
  for (const s of e.inv) if (AMMO[s.id] && AMMO[s.id].caliber === caliber && s.n > 0) set.add(s.id);
  return [...set].sort((a, b) => AMMO[a].pen - AMMO[b].pen);
}
export function takeAmmo(e, ammoId, n) {
  let got = 0;
  for (let i = e.inv.length - 1; i >= 0 && got < n; i--) {
    const s = e.inv[i];
    if (s.id !== ammoId) continue;
    const k = Math.min(s.n, n - got);
    s.n -= k;
    got += k;
    if (s.n === 0) e.inv.splice(i, 1);
  }
  return got;
}
export function roomCount(list, cap, id) {
  const max = ITEMS[id].stack ?? 1;
  let room = Math.max(0, cap - list.length) * max;
  if (max > 1) for (const s of list) if (s.id === id) room += Math.max(0, max - s.n);
  return room;
}
export function findByUid(e, uid) {
  return e.inv.findIndex((s) => s.uid === uid);
}
export function consumeOne(e, uid) {
  const i = findByUid(e, uid);
  if (i < 0) return false;
  e.inv[i].n -= 1;
  if (e.inv[i].n <= 0) e.inv.splice(i, 1);
  return true;
}
