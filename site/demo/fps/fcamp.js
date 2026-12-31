
import { newProfile, sanitizeProfile, ensureBasics, emptyLoadout, dumpLoadout, dumpItems, loadoutValue } from '../../src/sim/profile.js';
import { refreshTrader, aidReady, aidAfterRaid, AID_TEXT } from '../../src/sim/trader.js';
import { carried, departInsurance, settleInsurance, clearIns } from '../../src/sim/insurance.js';
import { medbayRepair } from '../../src/sim/upgrades.js';
import { UPGRADES, upgradeBonus } from '../../src/data/upgrades.js';
import { previewExtracts } from '../../src/sim/raid.js';
import { CASE } from './fitems.js';
import { TEST } from './fdata.js';
import { ITEMS } from '../../src/data/items.js';
export const randomSeed = () => (crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff) || 1;
export function passHash(s) {
  let h = 0x811c9dc5;
  for (const c of `mist-forest-fps-test:${s.trim()}`) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return h;
}
export const passOk = (s) => typeof s === 'string' && s.length <= 32 && passHash(s) === TEST.pass;
function lean(profile) {
  delete profile.heist;
  delete profile.train;
  return profile;
}
const tidy = (profile) => {
  ensureBasics(profile);
  refreshTrader(profile);
  return lean(profile);
};
function welcome(profile, { gift, school } = {}) {
  if (['done', 'skip'].includes(school)) profile.school = school;
  profile.gift = Number.isInteger(gift) && gift >= 0 && gift <= CASE.gift ? gift : CASE.gift;
  if (gift === undefined) profile.stash.push({ id: CASE.id, n: 1 });
  return profile;
}
export const load = (raw) => tidy(welcome(raw ? sanitizeProfile(raw) : newProfile(), raw ?? {}));
export function importSave(text) {
  try {
    const raw = JSON.parse(text);
    if (!raw || typeof raw !== 'object' || !Number.isInteger(raw.version) || typeof raw.loadout !== 'object' || !Array.isArray(raw.stash)) return null;
    return tidy(welcome({ ...sanitizeProfile(raw), inRaid: false }, raw));
  } catch {
    return null;
  }
}
export function resume(profile) {
  if (!profile.inRaid) return '';
  profile.inRaid = false;
  profile.loadout = emptyLoadout(profile.loadout.secure);
  profile.stats.deaths++;
  settleInsurance(profile, 'all');
  clearIns(profile);
  tidy(profile);
  return profile.loadout.secure.length ? '上一局沒有正常結束，身上的東西遺失了（安全包裡的還在）' : '上一局沒有正常結束，身上的東西遺失了';
}
export function greeting(profile, note = '') {
  if (profile.gift > 0 && profile.stash.some((it) => it.id === CASE.id)) return `見面禮：倉庫裡有一箱「${ITEMS[CASE.id].name}」，鑰匙免費，找商人按「開箱」${aidReady(profile) ? '。免費補給也可以領' : ''}`;
  if (aidReady(profile)) return `商人那邊可以領免費補給：${AID_TEXT}`;
  if (profile.insReturn?.length) return '保險送回來的東西在商人那裡，記得去領';
  return note;
}
export function seedOf(profile) {
  profile.nextSeed ||= randomSeed();
  return profile.nextSeed;
}
export function intelText(profile, map = 'forest') {
  const u = UPGRADES.intel;
  if (upgradeBonus(profile.upgrades, 'intel') <= 0) return `蓋了${u.name}（工作檯的「升級安全屋」），出發前就知道隨機的撤離點這一局開不開`;
  return `${u.name}：${previewExtracts(seedOf(profile), map).map((e) => `${e.id} ${e.name}${e.open ? '會開' : '不開'}`).join('、')}`;
}
export const gearText = (profile) => `身上的東西（價值 ${loadoutValue(profile.loadout).toLocaleString()} 元）會一起帶進去：撤離就帶回來，死了就沒了。倉庫裡的東西很安全。`;
export function depart(profile) {
  const seed = seedOf(profile);
  profile.nextSeed = randomSeed();
  departInsurance(profile);
  profile.inRaid = true;
  profile.stats.raids++;
  return seed;
}
export function keepSecure(profile, p) {
  if (!profile.inRaid || p.result?.extracted) return false;
  const now = dumpItems(p.secure ?? []);
  if (JSON.stringify(now) === JSON.stringify(profile.loadout.secure ?? [])) return false;
  profile.loadout.secure = now;
  return true;
}
export function settle(profile, w, tokens = 'all') {
  if (!profile.inRaid) return '';
  const p = w.player;
  const out = Boolean(p.result?.extracted);
  let note = '';
  profile.inRaid = false;
  profile.stats.kills += w.kills;
  if (out) {
    profile.loadout = dumpLoadout(p);
    const fixed = medbayRepair(profile);
    if (fixed) note = `醫療站把護甲修好了 ${fixed} 點`;
    profile.stats.extracts++;
    profile.insured = [];
  } else {
    profile.loadout = emptyLoadout(dumpItems(p.secure ?? []));
    profile.stats.deaths++;
    if (tokens !== null) settleInsurance(profile, tokens);
  }
  clearIns(profile);
  aidAfterRaid(profile, { extracted: out, died: p.dead === true && !out, seconds: w.time - (w.since ?? 0) });
  tidy(profile);
  return note;
}
export function undepart(profile) {
  if (!profile.inRaid) return;
  profile.inRaid = false;
  profile.stats.raids = Math.max(0, profile.stats.raids - 1);
  profile.insured = [];
}
export const settleLate = (profile, tokens) => settleInsurance(profile, tokens);
export const insuredOn = (p) => carried(p).map((it) => it.ins).filter(Boolean);
