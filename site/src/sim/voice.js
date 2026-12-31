import { ENEMIES } from '../data/enemies.js';
import { linesOf } from '../data/voices.js';
import { hash2 } from './rng.js';
export const SAY = { cd: 3.5, hurtCd: 2, hurtChance: 0.6 };
const FORCE = new Set(['die', 'frag', 'flash', 'molotov', 'push', 'pie', 'train', 'crash', 'harmony', 'meeting', 'turn', 'leave', 'retire', 'blame', 'dudu', 'lcd', 'cheer', 'shift', 'bye', 'lamp', 'fine', 'redo', 'escort', 'getout', 'okay', 'radio']);
export function say(world, e, key, chance = 1) {
  if (!e || e.kind !== 'npc' || ((world.zm || e.horde) && !e.ot)) return false;
  const def = ENEMIES[e.type];
  if (!def || def.silent) return false;
  const list = linesOf(e.type, key, def.beast === true);
  if (!list) return false;
  const roll = hash2(e.id, world.tick, key.length * 131 + key.charCodeAt(0));
  if (chance < 1 && roll >= chance) return false;
  if (key === 'hurt') {
    if (world.time - (e.hurtSayAt ?? -99) < SAY.hurtCd) return false;
    e.hurtSayAt = world.time;
  } else if (!FORCE.has(key) && world.time - (e.sayAt ?? -99) < SAY.cd) return false;
  e.sayAt = world.time;
  const v = Math.floor(hash2(world.tick, e.id, 77) * list.length);
  world.events.push({ type: 'say', id: e.id, kind: e.type, line: key, v, x: e.x, y: e.y });
  return true;
}
