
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
  const ins = [profile.insReturn?.length ? `保險送回來 ${profile.insReturn.length} 件，在商人那裡領：${names(profile.insReturn)}` : '', note].filter(Boolean).join('。');
  if (profile.insReturn?.length) return `${ins}${aidReady(profile) ? '。免費補給也可以領' : ''}`;
  if (aidReady(profile)) return `${note ? `${note}。` : ''}商人那邊可以領免費補給：${AID_TEXT}`;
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
    if (tokens !== null) note = settleLate(profile, tokens);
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
export function settleLate(profile, tokens) {
  const lost = tokens === 'all' ? [] : (profile.insured ?? []).filter((d) => !Array.isArray(tokens) || !tokens.includes(d.ins));
  settleInsurance(profile, tokens);
  return lost.length ? `保險沒送回來的：${names(lost)}（被隊友拿走了，或是沒來得及收）` : '';
}
const names = (list) => list.map((d) => ITEMS[d.id]?.name ?? d.id).join('、');
export function claimText(was, left, inv, had) {
  const bag = inv.filter((it) => !had.has(it.uid));
  const rest = was.map((d) => d.id);
  for (const d of [...bag, ...left]) {
    const i = rest.indexOf(d.id);
    if (i >= 0) rest.splice(i, 1);
  }
  const part = (title, list) => (list.length ? `${title}：${names(list)}` : '');
  return ['領回來了', part('放進背包', bag), part('放進倉庫（背包滿了）', rest.map((id) => ({ id }))), part('都放不下，下次再領', left)].filter(Boolean).join('。');
}
export const insuredOn = (p) => carried(p).map((it) => it.ins).filter(Boolean);
