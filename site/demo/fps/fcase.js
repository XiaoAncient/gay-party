
import { Rng } from '../../src/sim/rng.js';
import { makeItem } from '../../src/sim/inventory.js';
import { slotsLeft } from '../../src/sim/stash.js';
import { CASE } from './fitems.js';
export function hideCases(w, seed) {
  const rng = new Rng((seed ^ 0x6abe) >>> 0);
  for (const c of w.containers) if (c.kind === 'safe' && c.tile !== undefined && rng.chance(CASE.safe)) c.items.push(makeItem(w, CASE.id));
}
const pick = (table, r) => {
  let k = r * Object.values(table).reduce((a, b) => a + b, 0);
  for (const [id, n] of Object.entries(table)) if ((k -= n) < 0) return id;
  return Object.keys(table).at(-1);
};
export function rollCase(rnd = Math.random) {
  const rare = rnd() < CASE.rare;
  return { rare, id: pick(rare ? CASE.rares : CASE.junk, rnd()) };
}
export const oddsOf = (id) => (id in CASE.rares ? CASE.rare * CASE.rares[id] : (1 - CASE.rare) * CASE.junk[id]) / 100;
export const casesOf = (w) => [w.player.inv, w.stash?.items ?? []].flatMap((list) => list.filter((it) => it?.id === CASE.id).map((it) => ({ it, list })));
export const keyPrice = (profile) => (profile.gift > 0 ? 0 : CASE.key);
export function openNo(w, profile) {
  const [one] = casesOf(w);
  if (!w.safehouse || !w.stash) return '要在安全屋才能開';
  if (!one) return '沒有箱子。地圖上的保險箱裡偶爾會有';
  if (keyPrice(profile) > profile.money) return `錢不夠，鑰匙一把 ${CASE.key.toLocaleString()} 元`;
  if (one.list !== w.player.inv && slotsLeft(w.stash, 'melee_knife') <= 0) return '倉庫滿了，刀沒有地方放';
  return null;
}
export function openCase(w, profile, rnd) {
  const no = openNo(w, profile);
  if (no) return { no };
  const [{ it, list }] = casesOf(w);
  const free = profile.gift > 0;
  profile.money -= keyPrice(profile);
  if (free) profile.gift--;
  const { id, rare } = rollCase(rnd);
  const knife = makeItem(w, id);
  list.splice(list.indexOf(it), 1, knife);
  w.stash.revealed = w.stash.items.length;
  return { id, rare, free, knife, inBag: list === w.player.inv };
}
export const REEL = { n: 46, stop: 40, time: 6.2, pass: [[6, 14], [17, 25], [28, 35]] };
export function reelOf(id, rnd = Math.random) {
  const list = Array.from({ length: REEL.n }, (_, i) => (i === REEL.stop ? id : pick(CASE.junk, rnd())));
  for (const [from, to] of REEL.pass) list[from + Math.floor(rnd() * (to - from + 1))] = pick(CASE.rares, rnd());
  return list;
}
export function reelAt(t, off = 0) {
  const u = Math.min(1, Math.max(0, t / REEL.time));
  return 2 + (REEL.stop + off - 2) * (1 - (1 - u) ** 4);
}
