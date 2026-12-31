import { PLAYER } from '../config.js';
import { climbTarget, craneTarget } from './trainmapfx.js';
import { ITEMS, RARITY, AMMO } from '../data/items.js';
import { CONTAINERS, NPC_CARRY, AMMO_ROLL, EXTRA_LOOT, SITE_LOOT, EXTRA_DROPS, ATT_LOOSE, ATT_FOUND_GUN, ATT_NPC, ATT_RARITY, EXTRA_GEAR, FIND_LOOT, FIND_SITE, FIND_DROPS, SITE_REPLACE, GUNBOX_RARITY, FIND_WEAPON_MUL, MED_LOOT, MED_SITE, MED_DROPS, NEEDLE_MIX, NEEDLE_DROPS, NEEDLE_LOOT, NEEDLE_SITE, SEWER_LOOT, MAP_FINDS, SEWER_FINDS, GOLD_FINDS, GOLD_AMMO, GOLD_AMMO_N } from '../data/loot.js';
import { ENEMIES } from '../data/enemies.js';
import { inSewer } from './zones.js';
import { ATTACHMENTS } from '../data/items.js';
import { attFits } from '../data/attachments.js';
import { B, CONTAINER_KIND, REACH_BLOCK } from './tiles.js';
import { castRayMask, angleDiff } from './visibility.js';
import { makeItem, sameStack } from './inventory.js';
import { emitNoise } from './noise.js';
import { lockAt, keyFor } from './doors.js';
import { AFFIX_CATS, FOUND_AFFIX_CHANCE, rollAffixes } from '../data/affixes.js';
import { weaponStats } from './stats.js';
import { zombieTargetAt, fuelPct, FUEL_ASK, upgradePrice, turretLevel } from './zombies.js';
import { heistTargets } from './heist.js';
import { inTrain } from './trainloot.js';
import { PASS_TYPES } from '../data/trainpass.js';
import { TURRET_FIX, FLAME_FIX, FLAME_FUEL, TURRET_MAX_LV } from '../data/asylum.js';
import { slotsLeft } from './stash.js';
const reachRay = { dist: 0, tx: 0, ty: 0, hit: false };
const POOLS = {};
for (const d of Object.values(ITEMS)) if (!d.special && !d.noPool) (POOLS[d.cat] ??= []).push(d);
export function pickWeighted(rng, table) {
  const entries = Object.entries(table).filter(([, w]) => w > 0);
  let r = rng.float() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of entries) {
    r -= w;
    if (r < 0) return k;
  }
  return entries[entries.length - 1][0];
}
export function rollItem(world, rng, cats, rarityTable) {
  const pool = POOLS[pickWeighted(rng, cats)];
  const byRarity = {};
  for (const d of pool) (byRarity[d.rarity] ??= []).push(d);
  const table = {};
  for (const [r, w] of Object.entries(rarityTable)) if (byRarity[r] && w > 0) table[r] = w;
  const list = Object.keys(table).length ? byRarity[pickWeighted(rng, table)] : pool;
  const d = list[Math.floor(rng.float() * list.length)];
  const it = makeItem(world, d.id, 1);
  if (d.cat === 'ammo') {
    const [lo, hi] = AMMO_ROLL[d.caliber] ?? AMMO_ROLL.default;
    it.n = rng.int(lo, hi);
  }
  else if (d.cat === 'valuable' || d.cat === 'material') it.n = rng.int(1, Math.max(1, Math.ceil(d.stack / 3)));
  if (AFFIX_CATS.includes(d.cat) && rng.chance(FOUND_AFFIX_CHANCE)) it.aff = rollAffixes(rng, d.cat, d.rarity, 1, { 1: 70, 2: 30 }, d.id);
  if (d.cat === 'weapon') it.mag = rng.int(0, weaponStats(it).mag);
  else if (it.max) it.dur = Math.round(it.max * rng.range(0.4, 1));
  return it;
}
function rollContents(world, rng, kind, sewer = false) {
  const t = CONTAINERS[kind];
  if (rng.chance(t.empty * (sewer ? SEWER_LOOT.emptyMul : 1))) return [];
  const n = rng.int(t.count[0], t.count[1] + (sewer ? SEWER_LOOT.extra : 0));
  const rarity = sewer ? (kind === 'safe' ? SEWER_LOOT.safe : SEWER_LOOT.rarity) : containerRarity(world, kind);
  const items = [];
  for (let i = 0; i < n; i++) items.push(rollItem(world, rng, i === 0 && t.first ? { [t.first]: 1 } : t.cats, rarity));
  return items;
}
export function containerRarity(world, kind) {
  return (kind === 'gunbox' && GUNBOX_RARITY[world.mapId]) || CONTAINERS[kind].rarity;
}
export function addContainer(world, c) {
  c.id = world.nextContainerId++;
  c.revealed = c.revealed ?? 0;
  c.searchT = 0;
  world.containers.push(c);
  world.containerById.set(c.id, c);
  if (c.tile !== undefined) world.containerAt.set(c.tile, c);
  return c;
}
function pickAttachment(rng, fits = () => true, minRarity = null) {
  const order = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
  const ids = Object.keys(ATTACHMENTS).filter((id) => !ATTACHMENTS[id].noPool && fits(id) && (!minRarity || order.indexOf(ATTACHMENTS[id].rarity) >= order.indexOf(minRarity)));
  const total = ids.reduce((s, id) => s + (ATT_RARITY[ATTACHMENTS[id].rarity] ?? 0), 0);
  if (total <= 0) return null;
  let r = rng.next() * total;
  for (const id of ids) {
    r -= ATT_RARITY[ATTACHMENTS[id].rarity] ?? 0;
    if (r < 0) return id;
  }
  return ids[ids.length - 1];
}
function fitRandom(rng, gun) {
  const id = pickAttachment(rng, (a) => attFits(gun.id, a) && !gun.att?.[ATTACHMENTS[a].slot]);
  if (id) gun.att = { ...gun.att, [ATTACHMENTS[id].slot]: id };
}
export function rollAttachments(world, rng) {
  for (const c of world.containers) {
    if (c.tile === undefined) continue;
    for (const it of c.items) if (ITEMS[it.id].cat === 'weapon' && rng.chance(ATT_FOUND_GUN)) fitRandom(rng, it);
    const loose = ATT_LOOSE[c.kind] ?? 0;
    if (loose > 0 && rng.chance(loose)) {
      const id = pickAttachment(rng, undefined, c.kind === 'safe' ? 'rare' : null);
      if (id) c.items.push(makeItem(world, id, 1));
    }
  }
  for (const e of world.entities) {
    const t = e.kind === 'npc' ? ATT_NPC[e.type] : null;
    const gun = t ? e.weapons?.[0] : null;
    if (!gun || !rng.chance(t.chance)) continue;
    const n = rng.int(1, t.max);
    for (let i = 0; i < n; i++) fitRandom(rng, gun);
    gun.mag = weaponStats(gun).mag;
  }
}
export function rollCraftLoot(world, rng) {
  const roll = (list, out) => {
    for (const r of list ?? []) {
      if (!rng.chance(r.chance)) continue;
      out.push(makeItem(world, r.id, rng.int(r.n[0], r.n[1])));
    }
  };
  const sites = (world.buildings ?? []).filter((b) => Object.hasOwn(SITE_LOOT, b.name));
  for (const c of world.containers) {
    if (c.tile === undefined) continue;
    roll(EXTRA_LOOT[c.kind], c.items);
    const b = sites.find((s) => c.x > s.x && c.x < s.x + s.w && c.y > s.y && c.y < s.y + s.h);
    if (b) roll(SITE_LOOT[b.name][c.kind], c.items);
  }
  for (const e of world.entities) {
    if (e.kind === 'npc' && EXTRA_DROPS[e.type]) roll(EXTRA_DROPS[e.type], (e.carry ??= []));
  }
}
export function rollExtraGear(world, rng) {
  for (const c of world.containers) {
    if (c.tile === undefined) continue;
    for (const r of EXTRA_GEAR[c.kind] ?? []) {
      if (!rng.chance(r.chance)) continue;
      const n = rng.int(r.n[0], r.n[1]);
      c.items.push(makeItem(world, r.id, n));
    }
  }
}
export function rollNewFinds(world, rng) {
  const mul = FIND_WEAPON_MUL[world.mapId] ?? 1;
  const roll = (list, out, inBox = true, weaponMul = 1) => {
    for (const r of list ?? []) {
      if (!rng.chance(r.chance * (ITEMS[r.id].cat === 'weapon' ? weaponMul : 1))) continue;
      const d = ITEMS[r.id];
      const it = makeItem(world, r.id, rng.int(r.n[0], r.n[1]));
      if (d.cat === 'weapon') {
        if (rng.chance(FOUND_AFFIX_CHANCE)) it.aff = rollAffixes(rng, 'weapon', d.rarity, 1, { 1: 70, 2: 30 }, d.id);
        it.mag = rng.int(0, weaponStats(it).mag);
        if (inBox && rng.chance(ATT_FOUND_GUN)) fitRandom(rng, it);
      }
      out.push(it);
    }
  };
  const replace = (rule) => {
    const out = [];
    const one = (p) => roll([{ ...p, chance: 1 }], out);
    let r = rng.float();
    const hit = rule.pick.find((p) => (r -= p.chance) < 0);
    one(hit ?? rule.plain[rng.int(0, rule.plain.length - 1)]);
    if (rule.extra && rng.chance(0.5)) one(rule.extra[rng.int(0, rule.extra.length - 1)]);
    return out;
  };
  const sites = (world.buildings ?? []).filter((b) => Object.hasOwn(FIND_SITE, b.name) || Object.hasOwn(SITE_REPLACE, b.name));
  for (const c of world.containers) {
    if (c.tile === undefined) continue;
    const b = sites.find((s) => c.x > s.x && c.x < s.x + s.w && c.y > s.y && c.y < s.y + s.h);
    const rule = b && SITE_REPLACE[b.name]?.[c.kind];
    if (rule) {
      c.items = replace(rule);
      continue;
    }
    roll(FIND_LOOT[c.kind], c.items, true, mul);
    if (b) roll(FIND_SITE[b.name]?.[c.kind], c.items);
  }
  for (const e of world.entities) {
    if (e.kind === 'npc' && FIND_DROPS[e.type]) roll(FIND_DROPS[e.type], (e.carry ??= []), false);
  }
}
export function rollMedMats(world, rng) {
  const roll = (list, out) => {
    for (const r of list ?? []) {
      if (!rng.chance(r.chance)) continue;
      out.push(makeItem(world, r.id, rng.int(r.n[0], r.n[1])));
    }
  };
  const sites = (world.buildings ?? []).filter((b) => Object.hasOwn(MED_SITE, b.name));
  for (const c of world.containers) {
    if (c.tile === undefined) continue;
    roll(MED_LOOT[c.kind], c.items);
    const b = sites.find((s) => c.x > s.x && c.x < s.x + s.w && c.y > s.y && c.y < s.y + s.h);
    if (b) roll(MED_SITE[b.name][c.kind], c.items);
  }
  for (const e of world.entities) {
    if (e.kind === 'npc' && MED_DROPS[e.type]) roll(MED_DROPS[e.type], (e.carry ??= []));
  }
}
export function rollNeedles(world, rng) {
  const pick = (mix) => {
    const w = NEEDLE_MIX[mix];
    let x = rng.float() * Object.values(w).reduce((sum, v) => sum + v, 0);
    for (const [id, v] of Object.entries(w)) if ((x -= v) < 0) return id;
    return Object.keys(w)[0];
  };
  const roll = (r, out) => {
    if (!r || !rng.chance(r.chance)) return;
    const n = rng.int(r.n[0], r.n[1]);
    for (let i = 0; i < n; i++) {
      const id = pick(r.mix);
      const same = out.find((it) => it && it.id === id && it.n < (ITEMS[id].stack ?? 1));
      if (same) same.n++;
      else out.push(makeItem(world, id, 1));
    }
  };
  const sites = (world.buildings ?? []).filter((b) => Object.hasOwn(NEEDLE_SITE, b.name) || Object.hasOwn(SITE_REPLACE, b.name));
  for (const c of world.containers) {
    if (c.tile === undefined) continue;
    const b = sites.find((q) => c.x > q.x && c.x < q.x + q.w && c.y > q.y && c.y < q.y + q.h);
    if (b && SITE_REPLACE[b.name]?.[c.kind]) continue;
    roll(NEEDLE_LOOT[c.kind], c.items);
    if (b) roll(NEEDLE_SITE[b.name]?.[c.kind], c.items);
  }
  for (const e of world.entities) {
    if (e.kind === 'npc' && Object.hasOwn(NEEDLE_DROPS, e.type)) roll(NEEDLE_DROPS[e.type], (e.carry ??= []));
  }
}
export function setupContainers(world, rng) {
  const map = world.map;
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      const kind = CONTAINER_KIND[map.getBlock(x, y)];
      if (!kind || inSewer(world, x + 0.5, y + 0.5)) continue;
      addContainer(world, { kind, x: x + 0.5, y: y + 0.5, tile: y * map.w + x, items: rollContents(world, rng, kind) });
    }
  }
}
export function setupSewerContainers(world, rng, goldRng) {
  const map = world.map;
  const list = [];
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      const kind = CONTAINER_KIND[map.getBlock(x, y)];
      if (!kind || !inSewer(world, x + 0.5, y + 0.5)) continue;
      list.push(addContainer(world, { kind, x: x + 0.5, y: y + 0.5, tile: y * map.w + x, items: rollContents(world, rng, kind, true) }));
    }
  }
  if (list.length) rollExtras(world, rng, { containers: list, gold: false });
  const wh = (world.buildings ?? []).filter((b) => b.name === 'sewer_warehouse');
  for (const c of list) {
    const extra = [...(SEWER_FINDS[c.kind] ?? []), ...(wh.some((b) => c.x > b.x && c.x < b.x + b.w && c.y > b.y && c.y < b.y + b.h) ? SEWER_FINDS.warehouse : [])];
    for (const r of extra) if (rng.chance(r.chance)) c.items.push(makeItem(world, r.id, rng.int(r.n[0], r.n[1])));
  }
  if (list.length && goldRng) rollGoldFinds(extrasView(world, [], list), goldRng);
}
export function rollGoldFinds(world, rng) {
  const give = (r, out) => {
    if (!rng.chance(r.chance)) return;
    if (r.id === 'gold_ammo') {
      const id = GOLD_AMMO[rng.int(0, GOLD_AMMO.length - 1)];
      out.push(makeItem(world, id, rng.int(GOLD_AMMO_N[id][0], GOLD_AMMO_N[id][1])));
    } else out.push(makeItem(world, r.id, rng.int(r.n[0], r.n[1])));
  };
  const sites = (world.buildings ?? []).filter((b) => Object.hasOwn(SITE_REPLACE, b.name));
  for (const c of world.containers) {
    if (c.tile === undefined) continue;
    if (sites.some((q) => SITE_REPLACE[q.name][c.kind] && c.x > q.x && c.x < q.x + q.w && c.y > q.y && c.y < q.y + q.h)) continue;
    for (const r of (inSewer(world, c.x, c.y) ? GOLD_FINDS.sewer : GOLD_FINDS.loot)[c.kind] ?? []) give(r, c.items);
  }
  for (const e of world.entities) {
    if (e.kind !== 'npc' || e.dead) continue;
    const list = ENEMIES[e.type]?.boss ? GOLD_FINDS.boss : e.type === 'elite' ? GOLD_FINDS.elite : null;
    for (const r of list ?? []) give(r, (e.carry ??= []));
  }
}
export function rollMapFinds(world, rng) {
  const table = MAP_FINDS[world.mapId];
  if (!table) return;
  const sites = (world.buildings ?? []).filter((b) => Object.hasOwn(SITE_REPLACE, b.name));
  for (const c of world.containers) {
    if (c.tile === undefined || !table[c.kind] || inSewer(world, c.x, c.y)) continue;
    if (sites.some((q) => SITE_REPLACE[q.name][c.kind] && c.x > q.x && c.x < q.x + q.w && c.y > q.y && c.y < q.y + q.h)) continue;
    for (const r of table[c.kind]) if (rng.chance(r.chance)) c.items.push(makeItem(world, r.id, rng.int(r.n[0], r.n[1])));
  }
}
export function restockContainers(world, rng) {
  const list = [];
  for (const c of world.containers) {
    if (c.tile === undefined || !Object.hasOwn(CONTAINERS, c.kind)) continue;
    c.items = rollContents(world, rng, c.kind);
    c.revealed = 0;
    c.searchT = 0;
    list.push(c);
  }
  rollExtras(world, rng, { containers: list });
  return list.length;
}
function extrasView(world, entities, containers) {
  return Object.create(world, {
    entities: { value: entities },
    containers: { value: containers },
    nextUid: { get: () => world.nextUid, set: (v) => { world.nextUid = v; } },
  });
}
export function rollExtras(world, rng, { entities = [], containers = [], gold = true } = {}) {
  const view = extrasView(world, entities, containers);
  for (const pass of [rollAttachments, rollCraftLoot, rollExtraGear, rollNewFinds, rollMedMats, rollNeedles, rollMapFinds]) pass(view, rng);
  if (gold) rollGoldFinds(view, rng);
}
export function rollNpcCarry(world, rng, ammoId, table = NPC_CARRY) {
  const items = ammoId ? [makeItem(world, ammoId, rng.int(6, 20))] : [];
  const n = rng.int(table.count[0], table.count[1]);
  for (let i = 0; i < n; i++) items.push(rollItem(world, rng, table.cats, table.rarity));
  return items;
}
export function makeCorpseContainer(world, e) {
  const items = [];
  for (const w of e.weapons) if (w) items.push(w);
  if (e.melee) items.push(e.melee);
  if (e.armor) items.push(e.armor);
  if (e.helmet) items.push(e.helmet);
  if (e.backpack) items.push(e.backpack);
  items.push(...(e.inv ?? []), ...(e.carry ?? []));
  return addContainer(world, { kind: 'corpse', entityId: e.id, x: e.x, y: e.y, items, name: e.name });
}
export function putInStash(stash, it) {
  const d = ITEMS[it.id];
  let free = 0;
  for (const s of stash.items) if (sameStack(s, it) && d.stack > 1) free += d.stack - s.n;
  const slots = slotsLeft({ items: stash.items, capacity: stash.capacity ?? MAX_CONTAINER_ITEMS }, it.id);
  if (free < it.n && slots <= 0) return false;
  let left = it.n;
  for (const s of stash.items) {
    if (left <= 0 || !sameStack(s, it) || d.stack <= 1) continue;
    const k = Math.min(left, d.stack - s.n);
    s.n += k;
    left -= k;
  }
  if (left > 0) {
    it.n = left;
    stash.items.push(it);
  }
  stash.revealed = stash.items.length;
  return true;
}
export const MAX_CONTAINER_ITEMS = 48;
export const MAX_PILES = 300;
export function dropToGround(world, x, y, item) {
  let pile = null;
  let piles = 0;
  for (const c of world.containers) {
    if (c.kind !== 'pile') continue;
    piles++;
    if (!pile && c.items.length < MAX_CONTAINER_ITEMS && Math.hypot(c.x - x, c.y - y) < 0.8) pile = c;
  }
  if (!pile && piles >= MAX_PILES) return null;
  if (!pile) pile = addContainer(world, { kind: 'pile', x, y, items: [] });
  pile.items.push(item);
  pile.revealed = pile.items.length;
  return pile;
}
export function containerName(c) {
  if (c.kind === 'corpse') return `${c.name}的屍體`;
  if (c.kind === 'pile') return '地上的東西';
  if (c.kind === 'stashbox') return '倉庫';
  if (c.kind === 'tlocker') return '倉庫車廂的置物櫃';
  if (c.kind === 'tbox') return '雜物箱';
  if (c.kind === 'cargo') return '貨物箱';
  return CONTAINERS[c.kind]?.name ?? '箱子';
}
function reachable(world, p, x, y, tx, ty) {
  const dx = x - p.x;
  const dy = y - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return true;
  const r = castRayMask(world.map, REACH_BLOCK, p.x, p.y, dx / d, dy / d, d, reachRay);
  return !r.hit || (r.tx === tx && r.ty === ty);
}
export function canReach(world, p, c) {
  const tx = c.tile !== undefined ? c.tile % world.map.w : -9999;
  const ty = c.tile !== undefined ? Math.floor(c.tile / world.map.w) : -9999;
  return reachable(world, p, c.x, c.y, tx, ty);
}
export function findInteractable(world, p) {
  const map = world.map;
  const cx = Math.floor(p.x);
  const cy = Math.floor(p.y);
  let best = null;
  let bestScore = Infinity;
  const consider = (target, x, y, tx, ty, range, bias = 0) => {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d > range || !reachable(world, p, x, y, tx, ty)) return;
    const facing = Math.cos(angleDiff(Math.atan2(y - p.y, x - p.x), p.angle));
    const score = d - facing * 0.5 + bias;
    if (score < bestScore) {
      bestScore = score;
      best = target;
    }
  };
  for (let y = cy - 2; y <= cy + 2; y++) {
    for (let x = cx - 2; x <= cx + 2; x++) {
      const b = map.getBlock(x, y);
      if (b === B.DOOR || b === B.DOOR_OPEN) consider({ kind: 'door', x, y, open: b === B.DOOR_OPEN }, x + 0.5, y + 0.5, x, y, PLAYER.interactRange);
      if (b === B.LOCKED && !(world.hs && (p.hsMasked || world.hs.alarm))) {
        const lock = lockAt(world, x, y);
        consider({ kind: 'locked', x, y, lock, key: keyFor(p, lock)?.id ?? null }, x + 0.5, y + 0.5, x, y, PLAYER.interactRange);
      }
      if (b === B.GENERATOR && !world.zm) consider({ kind: 'generator', x, y, started: world.raid ? world.raid.generatorAt >= 0 : false }, x + 0.5, y + 0.5, x, y, PLAYER.interactRange);
      if (b === B.ENTRANCE || b === B.STAIRS || b === B.MANHOLE || b === B.MANHOLE_LOCKED) {
        const portal = world.portalAt?.get(y * map.w + x);
        const lock = b === B.MANHOLE_LOCKED ? { locked: true, key: keyFor(p, portal?.lock)?.id ?? null } : {};
        if (portal) consider({ kind: 'portal', portal, x, y, ...lock }, x + 0.5, y + 0.5, x, y, PLAYER.interactRange + 0.3);
      }
      if (b === B.BENCH) consider({ kind: 'bench', x, y }, x + 0.5, y + 0.5, x, y, PLAYER.interactRange + 0.3);
      if ((b === B.BREAKER || b === B.BREAKER_ON) && world.raid) consider({ kind: 'breaker', x, y, on: b === B.BREAKER_ON }, x + 0.5, y + 0.5, x, y, PLAYER.interactRange);
      if (b === B.RELOADER && !world.safehouse) consider({ kind: 'reloader', x, y }, x + 0.5, y + 0.5, x, y, PLAYER.interactRange + 0.3);
      if (b === B.EXIT) consider({ kind: 'exit', x, y }, x + 0.5, y + 0.5, x, y, PLAYER.interactRange + 0.3);
      if (b === B.MAPTABLE) consider({ kind: 'read', what: 'maps', x, y }, x + 0.5, y + 0.5, x, y, PLAYER.interactRange + 0.3);
      if (b === B.BOARD) consider({ kind: 'read', what: 'guide', x, y }, x + 0.5, y + 0.5, x, y, PLAYER.interactRange + 0.3);
      if (world.zm) {
        const z = zombieTargetAt(world, p, x, y, b);
        if (z) consider(z, x + 0.5, y + 0.5, x, y, PLAYER.interactRange + 0.2);
      }
      const c = map.inBounds(x, y) ? world.containerAt.get(y * map.w + x) : null;
      if (c) consider({ kind: 'container', c }, c.x, c.y, x, y, PLAYER.interactRange);
    }
  }
  for (const c of world.containers) {
    if (c.tile !== undefined || !c.items.length) continue;
    consider({ kind: 'container', c }, c.x, c.y, -9999, -9999, 1.3);
  }
  for (const k of world.zm?.turrets ?? []) {
    if (k.train) continue;
    const tkind = k.kind === 'flame' ? 'flame' : 'mg';
    if (k.broken) consider({ kind: 'zfix', id: k.id, x: k.x - 0.5, y: k.y - 0.5, price: tkind === 'flame' ? FLAME_FIX : TURRET_FIX, owner: k.owner, tkind }, k.x, k.y, -9999, -9999, 1.5, 1);
    else if (tkind === 'flame' && fuelPct(k) <= FUEL_ASK) consider({ kind: 'zfuel', id: k.id, x: k.x - 0.5, y: k.y - 0.5, price: FLAME_FUEL, owner: k.owner, fuel: fuelPct(k) / 100 }, k.x, k.y, -9999, -9999, 1.5, 1);
    else if (turretLevel(k) < TURRET_MAX_LV) consider({ kind: 'zup', id: k.id, x: k.x - 0.5, y: k.y - 0.5, price: upgradePrice(k), owner: k.owner, tkind, level: turretLevel(k) }, k.x, k.y, -9999, -9999, 1.5, 1);
  }
  if (world.hs) for (const t of heistTargets(world, p)) consider(t, t.cx, t.cy, t.tx, t.ty, t.range, t.bias ?? 0);
  if (world.zm?.train) {
    for (const e of world.entities) {
      if (!e.tpass || e.dead) continue;
      const P = e.tpass;
      if (PASS_TYPES[P.t]?.trouble) continue;
      consider({ kind: 'tpass', id: e.id, x: e.x - 0.5, y: e.y - 0.5, t: P.t, s: P.s, lead: P.lead, dest: P.dest, move: Boolean(P.move) }, e.x, e.y, -9999, -9999, 1.8, P.s === 'aboard' ? 1.2 : 0);
      if (P.move && P.lead === p.id && inTrain(p, world)) consider({ kind: 'tsit', id: e.id, x: p.x - 0.5, y: p.y - 0.5, t: P.t }, p.x, p.y, -9999, -9999, 1, 1.6);
    }
    const cl = climbTarget(world, p);
    if (cl) consider({ kind: 'tclimb', ...cl }, cl.x + 0.5, cl.y + 0.5, -9999, -9999, 1.6, 0.4);
    const K = craneTarget(world, p);
    if (K) consider({ kind: 'tcrane', x: K.booth.x, y: K.booth.y }, K.booth.x + 0.5, K.booth.y + 0.5, -9999, -9999, 1.8);
  }
  for (const e of world.entities) {
    if (e.kind === 'merchant') consider({ kind: 'trader', x: e.x - 0.5, y: e.y - 0.5, id: e.id }, e.x, e.y, -9999, -9999, 2.8);
  }
  return best;
}
export function searchTick(world, p, c, dt) {
  if (c.revealed >= c.items.length) return;
  if (c.searchTick === world.tick) return;
  c.searchTick = world.tick;
  if (world.zm?.train && ((p.tfin ?? 0) & 4)) {
    const best = c.items.slice(c.revealed).reduce((b, it) => (RARITY[ITEMS[it.id].rarity].reveal > RARITY[ITEMS[b.id].rarity].reveal ? it : b));
    c.revealed = c.items.length;
    c.searchT = 0;
    emitNoise(world, c.x, c.y, 5, 'search', p.id);
    world.events.push({ type: 'reveal', id: p.id, rarity: ITEMS[best.id].rarity });
    return;
  }
  c.searchT += dt * (p.searchMul ?? 1);
  const it = c.items[c.revealed];
  if (c.searchT < RARITY[ITEMS[it.id].rarity].reveal) return;
  c.searchT = 0;
  c.revealed++;
  emitNoise(world, c.x, c.y, 5, 'search', p.id);
  world.events.push({ type: 'reveal', id: p.id, rarity: ITEMS[it.id].rarity });
}
export function isAmmo(id) {
  return Boolean(AMMO[id]);
}
