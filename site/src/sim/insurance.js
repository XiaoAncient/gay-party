import { ITEMS } from '../data/items.js';
import { addItem } from './inventory.js';
import { putInStash } from './containers.js';
import { buildStash, dumpItems } from './profile.js';
import { upgradeBonus } from '../data/upgrades.js';
import { attValue } from '../data/attachments.js';
export const INSURANCE = { max: 3, rate: 0.15, min: 50, wear: 0.8 };
export const BROKER = [{ max: 3, rate: 0.15 }, { max: 4, rate: 0.12 }, { max: 5, rate: 0.1 }];
export const INS_CAP = 5;
function broker(profile) {
  return BROKER[profile ? upgradeBonus(profile.upgrades, 'broker') : 0] ?? BROKER[0];
}
export function insMax(profile) {
  return broker(profile).max;
}
export function insRate(profile) {
  return broker(profile).rate;
}
const CATS = new Set(['weapon', 'melee', 'armor', 'helmet', 'backpack']);
const TOKEN = /^[\w-]{1,32}$/;
export function insurable(it) {
  return Boolean(it) && CATS.has(ITEMS[it.id]?.cat);
}
export function premium(it, profile) {
  const d = ITEMS[it.id];
  const aff = 1 + 0.12 * (it.aff ?? []).reduce((s, a) => s + a.t, 0);
  return Math.max(INSURANCE.min, Math.round((d.value * aff + attValue(it)) * insRate(profile)));
}
export function carried(p) {
  return [...p.weapons, p.melee, p.armor, p.helmet, p.backpack, ...p.inv].filter(Boolean);
}
export function insuredCount(p) {
  return carried(p).filter((it) => it.ins).length;
}
export function validToken(t) {
  return typeof t === 'string' && TOKEN.test(t);
}
export function insure(world, profile, uid) {
  const p = world.player;
  const it = carried(p).find((s) => s.uid === uid);
  if (!it || !insurable(it)) return '只能保身上的槍、近戰武器、防彈衣、頭盔、背包';
  if (it.ins) return '已經保過了';
  if (insuredCount(p) >= insMax(profile)) return `最多只能保 ${insMax(profile)} 件`;
  const cost = premium(it, profile);
  if (profile.money < cost) return '錢不夠';
  profile.money -= cost;
  it.ins = `r${profile.stats.raids}-${world.nextUid++}`;
  return null;
}
export function uninsure(world, profile, uid) {
  const it = carried(world.player).find((s) => s.uid === uid);
  if (!it || !it.ins) return '這件沒有保險';
  delete it.ins;
  profile.money += premium(it, profile);
  return null;
}
export function departInsurance(profile) {
  const L = profile.loadout;
  const all = [...L.weapons, L.melee, L.armor, L.helmet, L.backpack, ...L.inv].filter(Boolean);
  profile.insured = all.filter((d) => validToken(d.ins)).slice(0, insMax(profile)).map((d) => ({ ...d, ...(d.att ? { att: { ...d.att } } : {}) }));
}
export function settleInsurance(profile, tokens) {
  const list = profile.insured ?? [];
  const back = tokens === 'all' ? list : list.filter((d) => Array.isArray(tokens) && tokens.includes(d.ins));
  const empty = ({ ins, ...rest }) => {
    const out = rest.mag !== undefined ? { ...rest, mag: 0 } : rest;
    return out.dur > 0 ? { ...out, dur: Math.max(0.1, Math.round(out.dur * INSURANCE.wear * 10) / 10) } : out;
  };
  profile.insReturn = [...(profile.insReturn ?? []), ...back.map(empty)].slice(0, 20);
  profile.insured = [];
  return back.length;
}
export function clearIns(profile) {
  const L = profile.loadout;
  for (const d of [...L.weapons, L.melee, L.armor, L.helmet, L.backpack, ...L.inv, ...(L.secure ?? []), ...profile.stash]) if (d) delete d.ins;
}
export function claimInsurance(world, profile) {
  const p = world.player;
  const items = buildStash(world, profile.insReturn ?? []);
  if (!items.length) return '沒有東西可以領';
  const left = [];
  for (const it of items) if (addItem(world, p, it) > 0 && !(world.stash && putInStash(world.stash, it))) left.push(it);
  if (world.stash) world.stash.revealed = world.stash.items.length;
  profile.insReturn = dumpItems(left);
  return left.length ? '背包和倉庫放不下，剩下的下次再領' : null;
}
