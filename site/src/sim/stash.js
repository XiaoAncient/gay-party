import { ITEMS } from '../data/items.js';
export const FREE_CATS = ['ammo', 'valuable', 'med'];
export const FREE_STACKS = 200;
export function isFree(id) {
  return Object.hasOwn(ITEMS, id) && FREE_CATS.includes(ITEMS[id].cat);
}
export function usedSlots(items) {
  let n = 0;
  for (const s of items) if (s && !isFree(s.id)) n++;
  return n;
}
export function freeStacks(items) {
  let n = 0;
  for (const s of items) if (s && isFree(s.id)) n++;
  return n;
}
export function slotsLeft(stash, id) {
  return isFree(id) ? FREE_STACKS - freeStacks(stash.items) : (stash.capacity ?? 60) - usedSlots(stash.items);
}
export function stashRoom(stash, id) {
  const max = ITEMS[id].stack ?? 1;
  let room = Math.max(0, slotsLeft(stash, id)) * max;
  if (max > 1) for (const s of stash.items) if (s.id === id) room += Math.max(0, max - s.n);
  return room;
}
export function hasRoomFor(c, id, cap) {
  if (c.kind === 'stashbox') return slotsLeft(c, id) > 0;
  return c.items.length < cap;
}
