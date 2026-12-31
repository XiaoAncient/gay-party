import { GameMap } from './map.js';
import { B } from './tiles.js';
import { TEMPLATES, stampTemplate } from './templates.js';
import { createWorld, addMerchant, addTarget } from './world.js';
import { addContainer } from './containers.js';
import { buildStash, dumpItems, dumpLoadout, stashSlots } from './profile.js';
export function createSafehouse(profile, seed = 1) {
  const map = new GameMap(30, 18);
  const fp = stampTemplate(map, TEMPLATES.safehouse, 2, 1);
  const world = createWorld(seed, { map, spawn: { x: fp.x + 4.5, y: fp.y + 8.5 }, npcSpawns: [] }, { loadout: profile.loadout, upgrades: profile.upgrades });
  world.raid = null;
  world.safehouse = true;
  world.player.name = '你';
  world.player.angle = world.player.pangle = 0;
  for (let i = 0; i < map.block.length; i++) {
    const x = i % map.w;
    const y = Math.floor(i / map.w);
    if (map.block[i] === B.STASHBOX) {
      const items = buildStash(world, profile.stash);
      world.stash = addContainer(world, { kind: 'stashbox', x: x + 0.5, y: y + 0.5, tile: i, items, revealed: items.length, capacity: stashSlots(profile), merge: true });
    }
  }
  const counter = [...map.block.keys()].filter((i) => map.block[i] === B.COUNTER);
  const mid = counter[Math.floor(counter.length / 2)];
  world.merchant = addMerchant(world, (mid % map.w) + 0.5, Math.floor(mid / map.w) - 0.5);
  const r = TEMPLATES.safehouse.range;
  world.range = { x0: fp.x + r.x, y0: fp.y + r.y, x1: fp.x + r.x + r.w, y1: fp.y + r.y + r.h };
  world.targets = TEMPLATES.safehouse.targets.map((t) => addTarget(world, fp.x + t.x, fp.y + t.y, t.armor));
  return world;
}
export function syncProfile(world, profile) {
  profile.loadout = dumpLoadout(world.player);
  profile.stash = dumpItems(world.stash.items);
  return profile;
}
