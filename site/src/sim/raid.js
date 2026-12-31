import { EXTRACTS, RAID_TIME, EXTRACT_HOLD, GENERATOR_WARMUP } from '../data/raid.js';
import { carries } from './inventory.js';
import { useUpKey } from './doors.js';
import { ITEMS } from '../data/items.js';
import { B, BLOCK_INFO } from './tiles.js';
import { lineClear } from './visibility.js';
const EXTRACT_WALL = Uint8Array.from(BLOCK_INFO, (_, i) => (i === B.WALL || i === B.CAVE || i === B.LOCKED || i === B.DOOR || i === B.ROOF || i === B.VOID || i === B.ENTRANCE ? 1 : 0));
import { Rng } from './rng.js';
import { emitNoise } from './noise.js';
import { mapDef } from '../data/maps.js';
import { breakerHint } from './power.js';
import { inSewer } from './zones.js';
export function extractDefs(world) {
  return world.mapDef ? world.mapDef.extracts : EXTRACTS;
}
export function raidTime(world) {
  return world.mapDef ? world.mapDef.raidTime : RAID_TIME;
}
function rollExtracts(seed, defs) {
  const rng = new Rng((seed + 555) >>> 0);
  return defs.map((e) => e.type !== 'random' || rng.chance(e.chance));
}
export function previewExtracts(seed, mapId) {
  const defs = mapDef(mapId).extracts;
  const on = rollExtracts(seed, defs);
  return defs.map((e, i) => ({ id: e.id, name: e.name, open: on[i], random: e.type === 'random' })).filter((e) => e.random);
}
export function setupRaid(world) {
  const on = rollExtracts(world.seed, extractDefs(world));
  world.raid = {
    extracts: extractDefs(world).map((e, i) => ({ id: e.id, enabled: on[i], open: false })),
    generatorAt: -1,
    powerAt: -1,
    pullId: null,
    pull: 0,
    humT: 0,
    clockAt: 0,
  };
}
export const TIMED_OPEN = 300;
function clockAt(world) {
  return world.raid?.clockAt ?? 0;
}
export function raidElapsed(world) {
  return world.time - clockAt(world);
}
export function timeLeft(world) {
  return Math.max(0, raidTime(world) - raidElapsed(world));
}
export function raidEndAt(world) {
  return clockAt(world) + raidTime(world);
}
export function clockReset(world) {
  return clockAt(world) > 0;
}
export function generatorPos(world) {
  const e = extractDefs(world).find((x) => x.generator);
  return e ? e.generator : null;
}
function isOpen(world, def, st) {
  switch (def.type) {
    case 'always':
    case 'key':
      return true;
    case 'random':
      return st.enabled;
    case 'train':
      return def.windows.some(([a, b]) => raidElapsed(world) >= a && raidElapsed(world) < b);
    case 'generator':
      return world.raid.generatorAt >= 0 && world.time - world.raid.generatorAt >= GENERATOR_WARMUP;
    case 'power':
      return (world.raid.powerAt ?? -1) >= 0;
    case 'timed':
      return timeLeft(world) <= TIMED_OPEN;
    default:
      return false;
  }
}
export function extractStatus(world, i) {
  const def = extractDefs(world)[i];
  const st = world.raid.extracts[i];
  if (st.open && def.type === 'key' && world.player && !carries(world.player, def.key)) return { state: 'wait', needKey: true };
  if (st.open) {
    const t = raidElapsed(world);
    const w = def.type === 'train' ? def.windows.find(([a, b]) => t >= a && t < b) : null;
    return { state: 'open', left: w ? w[1] - t : null };
  }
  if (!st.enabled) return { state: 'closed' };
  if (def.type === 'train') {
    const t = raidElapsed(world);
    const next = def.windows.find(([a]) => a > t);
    if (!next) return { state: 'closed' };
    return { state: next[0] - t <= 60 ? 'soon' : 'wait', at: next[0] + clockAt(world) };
  }
  if (def.type === 'timed') {
    const at = raidEndAt(world) - TIMED_OPEN;
    return { state: at - world.time <= 60 ? 'soon' : 'wait', at };
  }
  if (def.type === 'power') return { state: 'wait' };
  if (def.type === 'generator') {
    if (world.raid.generatorAt < 0) return { state: 'wait' };
    return { state: 'soon', left: GENERATOR_WARMUP - (world.time - world.raid.generatorAt) };
  }
  return { state: 'closed' };
}
export function startGenerator(world, p) {
  if (world.raid.generatorAt >= 0) {
    world.events.push({ type: 'notice', id: p.id, text: '發電機已經在運轉了' });
    return;
  }
  world.raid.generatorAt = world.time;
  world.raid.humT = 0;
  world.events.push({ type: 'generatorStart', id: p.id });
  world.events.push({ type: 'notice', id: p.id, text: `發電機啟動了，${GENERATOR_WARMUP} 秒後流籠可以用` });
}
export function updateRaid(world, dt) {
  const raid = world.raid;
  if (!raid) return;
  if (!clockReset(world) && world.zones && timeLeft(world) > 0 && world.players.some((p) => !p.dead && !p.result && inSewer(world, p.x, p.y))) raid.clockAt = world.time;
  extractDefs(world).forEach((def, i) => {
    const st = raid.extracts[i];
    const open = isOpen(world, def, st);
    if (open === st.open) return;
    st.open = open;
    world.events.push({ type: open ? 'extractOpen' : 'extractClose', extract: def.id, kind: def.type, x: def.x, y: def.y });
    if (open && def.type === 'train') emitNoise(world, def.x, def.y, 60, 'whistle', -1);
    if (open && def.type === 'timed') emitNoise(world, def.x, def.y, 40, 'whistle', -1);
  });
  const g = generatorPos(world);
  if (g && raid.generatorAt >= 0) {
    raid.humT -= dt;
    if (raid.humT <= 0) {
      raid.humT = 2;
      emitNoise(world, g.x + 0.5, g.y + 0.5, world.time - raid.generatorAt < GENERATOR_WARMUP ? 32 : 18, 'generator', -1);
    }
  }
  for (const p of world.players) updatePlayerRaid(world, raid, p, dt);
}
function updatePlayerRaid(world, raid, p, dt) {
  if (p.dead || p.result) return;
  if (p.downed) {
    p.extractT = 0;
    if (timeLeft(world) <= 0) timeOut(world, p);
    return;
  }
  let inside = null;
  extractDefs(world).forEach((def, i) => {
    if (Math.hypot(p.x - def.x, p.y - def.y) > def.radius || !lineClear(world.map, EXTRACT_WALL, def.x, def.y, p.x, p.y)) return;
    if (!raid.extracts[i].open) {
      if (def.type === 'power' && raid.extracts[i].enabled && p.keyNotice !== def.id) {
        p.keyNotice = def.id;
        world.events.push({ type: 'notice', id: p.id, text: `排水口的閘門沒有電：要先到抽水站拉電閘（在下水道的${breakerHint(world)}）` });
      }
      return;
    }
    if (def.type === 'key' && !carries(p, def.key)) {
      if (p.keyNotice !== def.id) {
        p.keyNotice = def.id;
        world.events.push({ type: 'notice', id: p.id, text: `鎖住了，要「${ITEMS[def.key]?.name ?? '鑰匙'}」才能從這裡撤離` });
      }
      return;
    }
    inside = def;
  });
  if (!inside && p.keyNotice && !extractDefs(world).some((d) => d.id === p.keyNotice && Math.hypot(p.x - d.x, p.y - d.y) <= d.radius)) p.keyNotice = null;
  if (inside) {
    if (p.extractId !== inside.id) {
      p.extractId = inside.id;
      p.extractT = 0;
    }
    p.extractT += dt;
    if (p.extractT >= EXTRACT_HOLD) {
      if (inside.type === 'key') {
        const key = [...p.inv, ...(p.secure ?? [])].find((s) => s.id === inside.key);
        if (key) useUpKey(world, p, key);
      }
      p.result = { extracted: true, extract: inside.name, extractId: inside.id, time: world.time };
      p.blind = null;
      p.burn = null;
      p.using = null;
      world.events.push({ type: 'extracted', id: p.id, extract: inside.id });
    }
  } else {
    p.extractT = 0;
    p.extractId = null;
  }
  if (timeLeft(world) <= 0 && !p.result) timeOut(world, p);
}
function timeOut(world, p) {
  p.hp = 0;
  p.downed = null;
  p.dead = true;
  p.bleeding = false;
  p.fracture = null;
  p.blind = null;
  p.burn = null;
  p.using = null;
  p.deathTime = world.time;
  p.deathAngle = p.angle + Math.PI;
  p.result = { killer: '', weapon: '', rarity: 'common', title: '你失蹤了', reason: '時間到了，你迷失在霧裡。身上的東西都沒了。' };
  world.events.push({ type: 'death', id: p.id, by: -1, x: p.x, y: p.y, angle: p.deathAngle, gibbed: false });
}
