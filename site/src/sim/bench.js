import { ITEMS } from '../data/items.js';
import { benchRepairCost, benchRepair, AMMO_RECIPES, ATT_RECIPES, MED_RECIPES, DISMANTLE, DISMANTLE_ITEMS, DISMANTLE_RATE, REPAIR_DISCOUNT } from '../data/workbench.js';
import { attFits, attList, itemSlots } from '../data/attachments.js';
import { AMMO } from '../data/items.js';
import { upgradeBonus, UPGRADES } from '../data/upgrades.js';
import { AFFIX_CATS, REROLL_COST, REFINE_COST, rollAffixes } from '../data/affixes.js';
import { weaponStats } from './stats.js';
import { makeItem, addItem, capacity, roomCount } from './inventory.js';
import { putInStash } from './containers.js';
import { cancelUse } from './medical.js';
import { isFree, usedSlots, freeStacks, stashRoom, FREE_STACKS } from './stash.js';
import { sellPrice } from './trader.js';
export function repairables(p, stash) {
  const out = [];
  const add = (it, where) => {
    if (it && (ITEMS[it.id].cat === 'armor' || ITEMS[it.id].cat === 'helmet')) out.push({ it, where });
  };
  add(p.armor, '身上');
  add(p.helmet, '身上');
  for (const it of p.inv) add(it, '背包');
  for (const it of stash ? stash.items : []) add(it, '倉庫');
  return out;
}
export function countMaterial(p, stash, id) {
  let n = 0;
  for (const s of [...p.inv, ...(stash ? stash.items : [])]) if (s.id === id) n += s.n;
  return n;
}
export function takeMaterial(p, stash, id, n) {
  let need = n;
  for (const list of [p.inv, stash ? stash.items : []]) {
    for (let i = list.length - 1; i >= 0 && need > 0; i--) {
      const s = list[i];
      if (s.id !== id) continue;
      const k = Math.min(s.n, need);
      s.n -= k;
      need -= k;
      if (s.n <= 0) list.splice(i, 1);
    }
  }
  if (stash) stash.revealed = stash.items.length;
}
export function repairDiscount(profile) {
  return REPAIR_DISCOUNT[upgradeBonus(profile.upgrades, 'tools')] ?? 0;
}
export function repairAtBench(p, stash, profile, uid) {
  const entry = repairables(p, stash).find((r) => r.it.uid === uid);
  if (!entry) return '找不到這件東西';
  const it = entry.it;
  const cost = benchRepairCost(it, repairDiscount(profile));
  if (cost.points <= 0) return '不需要修理';
  if (profile.money < cost.money) return '錢不夠';
  for (const [id, n] of Object.entries(cost.materials)) {
    if (countMaterial(p, stash, id) < n) return `${ITEMS[id].name}不夠`;
  }
  profile.money -= cost.money;
  for (const [id, n] of Object.entries(cost.materials)) takeMaterial(p, stash, id, n);
  benchRepair(it);
  return null;
}
function dismantleRecipe(it) {
  const d = ITEMS[it.id];
  if (!d) return null;
  if (Object.hasOwn(DISMANTLE_ITEMS, it.id)) return DISMANTLE_ITEMS[it.id];
  return Object.hasOwn(DISMANTLE, d.cat) ? DISMANTLE[d.cat] : null;
}
export function dismantlables(p, stash) {
  const out = [];
  for (const it of p.inv) if (dismantleRecipe(it)) out.push({ it, where: '背包' });
  for (const it of stash ? stash.items : []) if (dismantleRecipe(it)) out.push({ it, where: '倉庫' });
  return out;
}
export function dismantleRate(profile) {
  return DISMANTLE_RATE[upgradeBonus(profile.upgrades, 'tools')] ?? DISMANTLE_RATE[0];
}
export function dismantleMaterials(it, profile) {
  const recipe = dismantleRecipe(it);
  if (!recipe) return [];
  const one = ITEMS[it.id]?.cat === 'ammo' ? {} : { n: 1 };
  const total = sellPrice({ ...it, ...one, mag: 0, att: undefined }) * dismantleRate(profile);
  const out = [];
  let used = 0;
  let carry = 0;
  recipe.forEach(([id, share], i) => {
    const v = ITEMS[id].value;
    const pot = i === recipe.length - 1 ? total - used : total * share + carry;
    const n = Math.max(0, Math.min(ITEMS[id].stack ?? 1, Math.floor(pot / v)));
    carry = pot - n * v;
    used += n * v;
    if (n > 0) out.push({ id, n });
  });
  return out;
}
export function dismantleUses(it, profile) {
  const n = it.n || 1;
  if (n <= 1) return n;
  if (ITEMS[it.id]?.cat !== 'ammo') return 1;
  const count = (m) => m.reduce((s, g) => s + g.n, 0);
  const want = count(dismantleMaterials(it, profile));
  if (!want) return n;
  let lo = 1;
  let hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (count(dismantleMaterials({ ...it, n: mid }, profile)) >= want) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
function fitsAll(p, stash, outs, freed, freedId) {
  let bag = capacity(p) - p.inv.length + (freed === 'inv' ? 1 : 0);
  const boxes = { slot: 0, free: 0 };
  if (stash) {
    boxes.slot = (stash.capacity ?? 60) - usedSlots(stash.items);
    boxes.free = FREE_STACKS - freeStacks(stash.items);
    if (freed === 'stash') boxes[isFree(freedId) ? 'free' : 'slot']++;
  }
  for (const { id, n } of outs) {
    const k = isFree(id) ? 'free' : 'slot';
    const max = ITEMS[id].stack ?? 1;
    let left = n;
    const partial = (list) => (max > 1 ? list.reduce((s, x) => s + (x.id === id ? Math.max(0, max - x.n) : 0), 0) : 0);
    left -= Math.min(left, partial(p.inv));
    while (left > 0 && bag > 0) {
      left -= Math.min(left, max);
      bag--;
    }
    if (stash) left -= Math.min(left, partial(stash.items));
    while (left > 0 && boxes[k] > 0) {
      left -= Math.min(left, max);
      boxes[k]--;
    }
    if (left > 0) return false;
  }
  return true;
}
export function dismantleAt(world, profile, uid) {
  const p = world.player;
  const stash = world.stash;
  const entry = dismantlables(p, stash).find((r) => r.it.uid === uid);
  if (!entry) return { err: '找不到這件東西（身上裝備的要先卸到背包）' };
  const it = entry.it;
  if (it.ins) return { err: '保了險的東西不能拆（先到商人那裡取消保險）' };
  const mats = dismantleMaterials(it, profile);
  if (!mats.length) return { err: '太便宜了，拆不出東西' };
  const used = dismantleUses(it, profile);
  const left = (it.n || 1) - used;
  const outs = [...mats];
  if (ITEMS[it.id].cat === 'weapon' && it.mag > 0 && it.ammoId && ITEMS[it.ammoId]) outs.push({ id: it.ammoId, n: it.mag });
  for (const a of attList(it)) outs.push({ id: a.id, n: 1 });
  if (!fitsAll(p, stash, outs, left > 0 ? null : entry.where === '背包' ? 'inv' : 'stash', it.id)) return { err: '背包和倉庫都放不下拆出來的東西' };
  const list = entry.where === '背包' ? p.inv : stash.items;
  if (left > 0) it.n = left;
  else list.splice(list.indexOf(it), 1);
  let toStash = false;
  for (const { id, n } of outs) {
    const max = ITEMS[id].stack ?? 1;
    for (let left = n; left > 0; ) {
      const k = Math.min(left, max);
      const part = makeItem(world, id, k);
      part.n = k;
      const rest = addItem(world, p, part);
      if (rest > 0 && stash) {
        part.n = rest;
        putInStash(stash, part);
        toStash = true;
      }
      left -= k;
    }
  }
  if (stash) stash.revealed = stash.items.length;
  return { got: mats, toStash, used, left };
}
export function attachLevel(profile) {
  return upgradeBonus(profile.upgrades, 'attach');
}
export function attachGuns(p, stash) {
  const out = [];
  const add = (it, where) => {
    if (it && itemSlots(it.id).length) out.push({ it, where });
  };
  for (const w of p.weapons) add(w, '身上');
  add(p.helmet, '頭上');
  for (const it of p.inv) add(it, '背包');
  for (const it of stash ? stash.items : []) add(it, '倉庫');
  return out;
}
export function looseAttachments(p, stash) {
  const out = {};
  for (const s of [...p.inv, ...(stash ? stash.items : [])]) if (ITEMS[s.id]?.cat === 'attachment') out[s.id] = (out[s.id] ?? 0) + s.n;
  return out;
}
function modTarget(world, profile, gunUid) {
  if (attachLevel(profile) < 1) return { err: `要先蓋${UPGRADES.attach.name}（到「升級安全屋」分頁）` };
  const entry = attachGuns(world.player, world.stash).find((r) => r.it.uid === gunUid);
  if (!entry) return { err: '找不到這件東西' };
  if (entry.it.ins) return { err: '保了險的東西不能改配件（先到商人那裡取消保險）' };
  return { gun: entry.it };
}
function magOverflow(gun, att) {
  const max = weaponStats({ id: gun.id, aff: gun.aff, att }).mag;
  return Math.max(0, (gun.mag ?? 0) - max);
}
function giveBack(world, id) {
  const it = makeItem(world, id, 1);
  if (addItem(world, world.player, it) > 0 && world.stash) putInStash(world.stash, it);
}
export function attachTo(world, profile, gunUid, attId) {
  const p = world.player;
  const stash = world.stash;
  const { gun, err } = modTarget(world, profile, gunUid);
  if (err) return err;
  if (!attFits(gun.id, attId)) return ITEMS[gun.id].cat === 'helmet' ? '頭盔裝不上這個配件' : '這把槍裝不上這個配件';
  if (countMaterial(p, stash, attId) < 1) return '背包和倉庫裡沒有這個配件';
  const slot = ITEMS[attId].slot;
  const old = gun.att?.[slot] ?? null;
  if (old === attId) return '已經裝著一樣的了';
  const next = { ...gun.att, [slot]: attId };
  const extra = gun.ammoId ? magOverflow(gun, next) : 0;
  const outs = [...(old ? [{ id: old, n: 1 }] : []), ...(extra > 0 ? [{ id: gun.ammoId, n: extra }] : [])];
  const freed = p.inv.some((s) => s.id === attId) ? 'inv' : 'stash';
  if (outs.length && !fitsAll(p, stash, outs, freed, attId)) return '背包和倉庫都放不下換下來的東西';
  takeMaterial(p, stash, attId, 1);
  gun.att = next;
  if (old) giveBack(world, old);
  fixMag(world, gun);
  return null;
}
export function detachFrom(world, profile, gunUid, slot) {
  const p = world.player;
  const stash = world.stash;
  const { gun, err } = modTarget(world, profile, gunUid);
  if (err) return err;
  const old = itemSlots(gun.id).includes(slot) ? gun.att?.[slot] : null;
  if (!old) return '這一格沒有配件';
  const next = { ...gun.att };
  delete next[slot];
  const extra = gun.ammoId ? magOverflow(gun, next) : 0;
  const outs = [{ id: old, n: 1 }, ...(extra > 0 ? [{ id: gun.ammoId, n: extra }] : [])];
  if (!fitsAll(p, stash, outs, null)) return '背包和倉庫都放不下拆下來的東西';
  if (Object.keys(next).length) gun.att = next;
  else delete gun.att;
  giveBack(world, old);
  fixMag(world, gun);
  return null;
}
export function craftAttachment(world, profile, id) {
  const p = world.player;
  const stash = world.stash;
  const r = Object.hasOwn(ATT_RECIPES, id) ? ATT_RECIPES[id] : null;
  if (!r || ITEMS[id]?.cat !== 'attachment') return { err: '沒有這個配方' };
  const lv = attachLevel(profile);
  if (lv <= 0) return { err: `要先蓋${UPGRADES.attach.name}（到「升級安全屋」分頁）` };
  if (lv < r.lv) return { err: `${UPGRADES.attach.name}要升到 ${r.lv} 級` };
  if (!roomForN(p, stash, id, 1)) return { err: '背包和倉庫都放不下' };
  const err = pay(p, stash, profile, r);
  if (err) return { err };
  const it = makeItem(world, id, 1);
  const left = addItem(world, p, it);
  if (left > 0) putInStash(stash, it);
  return { toStash: left > 0 };
}
export function affixables(p, stash) {
  const out = [];
  const add = (it, where) => {
    if (it && AFFIX_CATS.includes(ITEMS[it.id].cat)) out.push({ it, where });
  };
  for (const w of p.weapons) add(w, '身上');
  add(p.melee, '身上');
  add(p.armor, '身上');
  add(p.helmet, '身上');
  for (const it of p.inv) add(it, '背包');
  for (const it of stash ? stash.items : []) add(it, '倉庫');
  return out;
}
function pay(p, stash, profile, cost) {
  if (profile.money < cost.money) return '錢不夠';
  for (const [id, n] of Object.entries(cost.mats)) {
    if (countMaterial(p, stash, id) < n) return `${ITEMS[id].name}不夠`;
  }
  profile.money -= cost.money;
  for (const [id, n] of Object.entries(cost.mats)) takeMaterial(p, stash, id, n);
  return null;
}
function roomForN(p, stash, id, n) {
  let room = roomCount(p.inv, capacity(p), id);
  if (stash) room += stashRoom(stash, id);
  return room >= n;
}
export function reloaderLevel(profile) {
  return upgradeBonus(profile.upgrades, 'reloader');
}
export function craftAmmo(world, profile, id) {
  const p = world.player;
  const stash = world.stash;
  const r = Object.hasOwn(AMMO_RECIPES, id) ? AMMO_RECIPES[id] : null;
  if (!r || !AMMO[id]) return { err: '沒有這個配方' };
  const lv = reloaderLevel(profile);
  if (lv <= 0) return { err: `要先蓋${UPGRADES.reloader.name}（到「升級安全屋」分頁）` };
  if (lv < AMMO[id].tier) return { err: `${UPGRADES.reloader.name}要升到 ${AMMO[id].tier} 級` };
  if (!roomForN(p, stash, id, r.n)) return { err: '背包和倉庫都放不下' };
  const err = pay(p, stash, profile, r);
  if (err) return { err };
  const it = makeItem(world, id, r.n);
  it.n = r.n;
  const left = addItem(world, p, it);
  if (left > 0) putInStash(stash, it);
  return { n: r.n, toStash: left > 0 };
}
export function medbayLevel(profile) {
  return upgradeBonus(profile.upgrades, 'medbay');
}
export function craftMed(world, profile, id) {
  const p = world.player;
  const stash = world.stash;
  const r = Object.hasOwn(MED_RECIPES, id) ? MED_RECIPES[id] : null;
  if (!r || ITEMS[id]?.cat !== 'med') return { err: '沒有這個配方' };
  const lv = medbayLevel(profile);
  if (lv <= 0) return { err: `要先蓋${UPGRADES.medbay.name}（到「升級安全屋」分頁）` };
  if (lv < r.lv) return { err: `${UPGRADES.medbay.name}要升到 ${r.lv} 級` };
  if (!roomForN(p, stash, id, r.n)) return { err: '背包和倉庫都放不下' };
  const err = pay(p, stash, profile, r);
  if (err) return { err };
  if (p.using && !p.inv.some((s) => s.uid === p.using.uid)) cancelUse(p);
  const it = makeItem(world, id, r.n);
  it.n = r.n;
  const left = addItem(world, p, it);
  if (left > 0) putInStash(stash, it);
  return { n: r.n, toStash: left > 0 };
}
export function rerollAffixes(world, profile, uid) {
  const p = world.player;
  const entry = affixables(p, world.stash).find((r) => r.it.uid === uid);
  if (!entry) return '找不到這件東西';
  if (entry.it.ins) return '保了險的東西不能改造（先到商人那裡取消保險）';
  const d = ITEMS[entry.it.id];
  if (!roomForMag(world, entry.it)) return '背包和倉庫都滿了，放不下彈匣裡的子彈';
  const err = pay(p, world.stash, profile, REROLL_COST[d.rarity]);
  if (err) return err;
  entry.it.aff = rollAffixes(world.rng, d.cat, d.rarity, undefined, undefined, entry.it.id);
  fixMag(world, entry.it);
  return null;
}
export function refineAffixes(world, profile, uid) {
  const p = world.player;
  const entry = affixables(p, world.stash).find((r) => r.it.uid === uid);
  if (!entry) return '找不到這件東西';
  const it = entry.it;
  if (it.ins) return '保了險的東西不能改造（先到商人那裡取消保險）';
  if (!it.aff || !it.aff.length) return '沒有詞條，先改造';
  if (it.aff.every((a) => a.t >= 3)) return '已經是最高階了';
  const err = pay(p, world.stash, profile, REFINE_COST);
  if (err) return err;
  it.aff = it.aff.map((a) => ({ k: a.k, t: 3 }));
  fixMag(world, it);
  return null;
}
function roomForMag(world, it) {
  if (ITEMS[it.id].cat !== 'weapon' || !it.mag || !it.ammoId) return true;
  return roomForN(world.player, world.stash, it.ammoId, it.mag);
}
function fixMag(world, it) {
  if (ITEMS[it.id].cat !== 'weapon') return;
  const max = weaponStats(it).mag;
  const extra = (it.mag ?? 0) - max;
  if (extra > 0 && it.ammoId) {
    const back = makeItem(world, it.ammoId, extra);
    back.n = extra;
    const left = addItem(world, world.player, back);
    if (left > 0 && !(world.stash && putInStash(world.stash, back))) return;
  }
  it.mag = Math.min(it.mag ?? 0, max);
}
