
import { DEATHS, springTo } from './fbody.js';
import { sightOf } from './fmodel.js';
import { Hands, inHurry, raiseAct, raiseKind } from './fhold.js';
import { Fallen } from './fdown.js';
import { Medic } from './fmed.js';
import { Hurler } from './fhurl.js';
import { DOORS, DT, HOME, MOUSE, MOVES, NIGHT, PING_UI, PLACES, TUNE, TUNE_INFO, QUALITY, SCHOOL, SPAWN_FIGHT, TEST, ZOMB } from './fdata.js';
import { createWorld, createSafe, createZombies, createSchool, createTest, easy, facingThing, respawn, schoolRetry, step, emptyCmd, dirOf, eyeOf, gunOf, lampOf, PITCH_MAX } from './fsim.js';
import { rayBody, rayWorld } from './fray.js';
import { seenFrom } from './fstack.js';
import { View, zoomFov } from './fdraw.js';
import { loadAll } from './fassets.js';
import { Sfx } from './faudio.js';
import { Ambience } from './fambience.js';
import { MouseFilter, edgeOf, lockMouse, rawMouse, splitMoves } from './fmouse.js';
import { Watch } from './fwatch.js';
import { ZombieHud, ZombieShow } from './fzhud.js';
import { quakeOf } from './fbossfx.js';
import { quakeOfOffice } from './fotfx.js';
import { Ripples } from './fripple.js';
import { Marks, Numbers, choiceOf, pointAt } from './fmarks.js';
import { TEXT, FpsGuide } from './fguide.js';
import { aidReady } from '../../src/sim/trader.js';
import { Spot } from './fspot.js';
import { Tips } from './ftips.js';
import { Hud, clock } from './fhud.js';
import { Bag } from './fbag.js';
import { pic } from './ficons.js';
import { Shop, chartOf } from './fshop.js';
import { Slots, fileUse } from './fsave.js';
import { SlotCards } from './fslots.js';
import { LESSONS, SchoolGuide, graduate, needSchool, skipSchool } from './fschool.js';
import { depart, gearText, greeting, importSave, insuredOn, intelText, keepSecure, load, passOk, randomSeed, resume, settle, settleLate, undepart } from './fcamp.js';
import { CATS, call } from './ftest.js';
import { inSewer } from '../../src/sim/zones.js';
import { lightOf } from '../../src/sim/light.js';
import { makeItem } from '../../src/sim/inventory.js';
import { cleanQuickbar } from '../../src/sim/profile.js';
import { ITEMS, WEAPONS } from '../../src/data/items.js';
import { NOISE } from '../../src/config.js';
import { skipToRound } from '../../src/sim/zombies.js';
import { MAPS } from '../../src/data/maps.js';
import { upgradeBonus } from '../../src/data/upgrades.js';
import { syncProfile } from '../../src/sim/safehouse.js';
import { K, actionOf, changed, codeOf, same, setBinds } from './fkeys.js';
import { KeyMenu, relabel } from './fkeyui.js';
const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const num = (k, d) => (q.has(k) && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : d);
const AUTO = q.has('auto');
const KEY = 'fpsDemo2';
const HOME_SHOT = AUTO && q.has('home');
const tune = { ...TUNE };
let quality = 'high';
const guided = { guide: true, guideSafe: false, guideRaid: false, guideSafeSteps: '', guideRaidSteps: '', guideTips: '' };
let dummy = 0;
let place = PLACES[0];
let quickbar = cleanQuickbar(null);
try {
  const old = JSON.parse(localStorage.getItem('fpsDemo1') || '{}');
  delete old.view;
  const s = { ...old, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  if (QUALITY[s.quality]) quality = s.quality;
  setBinds(s.binds);
  if (PLACES.includes(s.place)) place = s.place;
  if (Number.isInteger(s.dummy) && s.dummy >= 0 && s.dummy <= 6) dummy = s.dummy;
  for (const k of ['guideSafe', 'guideRaid']) if (typeof s[k] === 'boolean') guided[k] = s[k];
  for (const k of ['guideSafeSteps', 'guideRaidSteps', 'guideTips']) if (/^[01]{0,12}$/.test(s[k] ?? '')) guided[k] = s[k] ?? '';
  for (const k of Object.keys(TUNE)) if (Number.isFinite(s[k])) tune[k] = Math.max(TUNE_INFO[k][0], Math.min(TUNE_INFO[k][1], s[k]));
} catch {
}
const cv = $('cv');
let view;
$('go').disabled = true;
try {
  const assets = await loadAll((n, all) => ($('go').textContent = `載入中 ${Math.floor((n / all) * 100)}%`));
  $('go').textContent = '準備中…';
  await new Promise((ok) => setTimeout(ok, 30));
  view = new View(cv, assets, QUALITY[q.get('q')] ? q.get('q') : quality);
  $('go').textContent = '讀取存檔…';
} catch (err) {
  $('msg').textContent = `開不起來：${err.message}`;
  $('go').textContent = '開不起來';
  throw err;
}
const sfx = new Sfx();
sfx.fetchAll();
const ambience = new Ambience(sfx);
const watch = new Watch($('watch'));
const zhud = new ZombieHud($('zm'), $('behind'));
const zshow = new ZombieShow();
const ripples = new Ripples($('ripples'));
const marks = new Marks($('pings'), $('wheel'));
const numbers = new Numbers($('numbers'));
const guide = new FpsGuide($('guide'), guided, () => save());
const lessons = new SchoolGuide($('guide'), $('tip'));
const spot = new Spot($('spot'));
const tips = new Tips($('tip'), guided, () => save());
const hud = new Hud();
const inv = new Bag($('inv'));
inv.say = (text) => hud.say(text, '', 1.6);
inv.quick = {
  get: () => bar(),
  set: (list) => {
    if (w?.test || w?.school || w?.horde) testQuick = cleanQuickbar(list);
    else if (profile) {
      profile.quickbar = cleanQuickbar(list);
      keep();
    } else quickbar = cleanQuickbar(list);
  },
  use: (k) => quickUse(k),
};
let testQuick = null;
const bar = () => ((w?.test || w?.school || w?.horde) && testQuick) || (profile?.quickbar ?? quickbar);
const shop = new Shop($('shop'));
shop.onSay = (bad) => sfx.ui(bad);
shop.onCase = (what) => (what === 'save' ? keep(true) : sfx.crate(what));
inv.onCase = () => {
  inv.closeAll();
  shop.show('case');
};
shop.onField = (a) => inv.queue.push(a);
const OWN = location.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(location.hostname) && !window.claude;
async function ownApi(path, body) {
  const res = await fetch(path, body === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}
const served = OWN && !AUTO && (await fetch('/api/fps/save').then((r) => r.status !== 404 && r.status !== 501, () => true));
const slots = new Slots({ storage: safeStorage(), use: served ? fileUse(ownApi) : window.claude?.use ? (n) => window.claude.use(n) : null });
let store = slots.store;
const ROOMS = !served && !AUTO && !window.claude && document.documentElement.dataset.online === '1'
  ? { ...(OWN && q.has('broker') ? { url: q.get('broker'), ice: [] } : {}) } : null;
let online = null;
let pending = false;
let spect = false;
let profile = null;
let kept = '';
let keepT = 0;
let homeNote = '';
let w = null;
let playing = false;
let yaw = 0;
let pitch = 0;
let acc = 0;
let last = performance.now();
let bob = 0;
let strides = 0;
const feel = { lower: 0, lowerV: 0, run: 0, runV: 0, move: 0, moveV: 0, strafe: 0, strafeV: 0, sx: 0, sxV: 0, sy: 0, syV: 0, hit: 0, hitV: 0, fall: 0, fallV: 0 };
let oldYaw = 0;
let oldPitch = 0;
let climb = [0, 0];
const medic = new Medic();
const fallen = new Fallen();
const hands = new Hands();
const hurler = new Hurler();
let bomb = null;
let callT = 2.5;
let uiOpen = false;
let frames = 0;
let fpsT = 0;
let slow = 0;
const keys = new Set();
const NONE = { jump: false, lamp: false, ping: null, fire: false, crouch: false, prone: false, use: false, reload: false, ammo: false, heal: false, throw: null, stow: false, place: false, slot: -1 };
const once = { ...NONE };
let knob = null;
const knobKey = (t) => `${t.kind}${t.x},${t.y}${Boolean(t.open)}`;
const held = (id) => keys.has(codeOf(id));
let mark = null;
let tried = false;
let free = false;
let locking = false;
let ended = false;
let lockWhy = '';
const mouse = new MouseFilter();
let edge = [0, 0];
function safeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
const itemOf = (p) => {
  if (p.slot === 2) return p.melee ? { kind: 'melee', id: p.melee.id, it: p.melee } : null;
  const it = p.weapons[p.slot];
  return it ? { kind: 'gun', id: it.id, att: it.att ?? null, it } : null;
};
function keep(now = false) {
  if (!profile) return;
  if (w?.safehouse) syncProfile(w, profile);
  const s = JSON.stringify(profile);
  if (s === kept && !now) return;
  kept = s;
  store.put(profile, now);
}
let invited = false;
function goHome(note = '') {
  const p = w?.player;
  const from = w && (w.test || w.horde || w.school || p?.result?.extracted || (p && !p.dead && !p.result)) ? 'door' : 'bed';
  enter(createSafe(profile, randomSeed(), { tune, cls: dummy, from }));
  const s = note || (online?.invite && !invited ? K`朋友在等你：走到有綠色牌子的門按 F，選「組隊一起進去」（房號 ${online.invite}）` : greeting(profile, homeNote));
  invited = true;
  homeNote = '';
  if (s) hud.say(s, '', 5);
  if (!AUTO) keep(true);
}
function goRaid() {
  syncProfile(w, profile);
  const seed = depart(profile);
  store.backup({ ...profile, inRaid: false });
  const at = MAPS[place].spawns.find((s) => s.id === q.get('spawn')) ?? null;
  const { loadout, upgrades } = JSON.parse(JSON.stringify(profile));
  const raid = createWorld(num('seed', seed), { tune, map: place, loadout, upgrades, at });
  raid.intel = upgradeBonus(profile.upgrades, 'intel');
  enter(raid);
  keep(true);
}
const testGear = () => (profile ? { ...JSON.parse(JSON.stringify({ loadout: profile.loadout, upgrades: profile.upgrades })) } : {});
function goTest() {
  if (w?.safehouse && profile) {
    syncProfile(w, profile);
    keep(true);
  }
  if (!w?.test) testQuick = [...bar()];
  enter(createTest(num('seed', randomSeed()), { tune, cls: dummy, ...testGear() }));
  hud.say(K('測試房間：按 P 打開面板。東西帶不出去，存檔不會變'), '', 5);
}
function testAgain() {
  respawn(w, testGear());
  settleIn();
  hud.say('重來了。屍體在原地，東西可以去撿回來', '', 3);
}
function goSchool() {
  if (w?.safehouse && profile) {
    syncProfile(w, profile);
    keep(true);
  }
  testQuick = [...bar()];
  enter(createSchool(num('seed', randomSeed()), { tune }));
}
function goZombies() {
  if (w?.safehouse && profile) {
    syncProfile(w, profile);
    keep(true);
  }
  if (!w?.horde) testQuick = [...bar()];
  enter(createZombies(num('seed', randomSeed()), { tune }));
  hud.say(K('殭屍從窗戶爬進來：站在窗邊按住 F 釘木板，打殭屍拿分數'), '', 6);
}
function schoolBack() {
  schoolRetry(w);
  settleIn();
  hud.say('重來：從這一段的開頭開始，東西都還在', '', 3);
}
function schoolDone() {
  const got = graduate(profile, w);
  guided.guideRaidSteps = TEXT.raid.steps.map((_, i) => (i > 1 || guided.guideRaidSteps[i] === '1' ? '1' : '0')).join('');
  save();
  keep(true);
  return got;
}
function goOnline(c, { back }) {
  if (c.world.horde) {
    syncProfile(w, profile);
    keep(true);
    testQuick = [...bar()];
    enter(c.world);
    hud.say(K('一起撐下去：站在窗邊按住 F 釘木板，打殭屍拿分數。連線中遊戲不會暫停'), '', 6);
    return;
  }
  syncProfile(w, profile);
  depart(profile);
  store.backup({ ...profile, inRaid: false });
  const raid = c.world;
  raid.intel = upgradeBonus(profile.upgrades, 'intel');
  enter(raid);
  keep(true);
  hud.say(back ? '回到隊伍了：你在隊友旁邊' : '連線中：遊戲不會暫停', 'good', 3);
}
function offline(c, { reason, insBack, res }) {
  if (pending) {
    pending = false;
    homeNote = settleLate(profile, reason === 'lost' ? 'all' : insBack);
    keep(true);
  }
  if (c.world.horde) {
    spect = false;
    if (w !== c.world || ended) return;
    if (!c.mirror.ready) return goHome('連線中斷了，這一場沒有開始');
    w.player.result ??= { title: reason === 'lost' ? '連線中斷了' : ROOMS ? '房主關掉房間了' : '伺服器關了', reason: '這一場到這裡結束。你的存檔沒有變。' };
    return finish(0);
  }
  if (spect) return endWatch('這一局結束了。');
  if (w !== c.world || ended) return;
  const p = w.player;
  if (!c.mirror.ready) {
    undepart(profile);
    goHome('連線中斷了，這一局沒有開始');
    return;
  }
  if (p.result || p.dead) {
    over(insBack);
    return finish(0);
  }
  const lost = '身上的東西都沒了。';
  if (reason === 'raid' && res === 'd') p.result = { title: '這一局結束了', reason: `你在最後幾秒死了或失蹤了：${lost}` };
  else if (reason === 'lost') p.result = { title: '連線中斷了', reason: `和${ROOMS ? '房主' : '伺服器'}的連線斷了，這一局算失蹤：${lost}` };
  else p.result = { extracted: true, extract: '', time: w.time, note: reason === 'raid' ? '這一局結束了，你帶著身上的東西離開' : `${ROOMS ? '房主關掉房間了' : '伺服器關了'}，你帶著身上的東西離開` };
  over(reason === 'lost' ? undefined : insBack);
  finish(0);
}
async function quitOnline() {
  spect = false;
  const c = online?.c;
  if (!c) return;
  if (pending) {
    const late = new Promise((ok) => setTimeout(ok, 2300, 'all'));
    const back = c.mirror?.ready && c.ws?.readyState !== 1 && !c.insBack ? 'all' : await Promise.race([c.claim(), late]);
    if (pending) {
      pending = false;
      homeNote = settleLate(profile, back);
    }
  }
  if (online.c === c) online.leave();
}
function hordeWatch() {
  const p = w.player;
  const wait = w.horde && w.net && p.dead && !p.result && !ended && w.zm.state !== 'over';
  if (wait && !spect && playing && w.time - p.deathTime > ZOMB.watch && mates().length) {
    spect = true;
    pitch = -0.12;
    online.c.watch(0);
  } else if (spect && w.horde && !p.dead) {
    spect = false;
    settleIn();
  }
}
function endWatch(msg = '') {
  spect = false;
  menu(true, msg);
  document.exitPointerLock?.();
}
$('spect').addEventListener('click', async () => {
  if (!online?.c) return;
  spect = true;
  pitch = -0.12;
  online.c.watch(0);
  if (await lockMouse(cv)) menu(false);
});
const mates = () => (w?.net && online?.c ? w.team.filter((m) => m.id !== w.player.id && m.state < 2) : []);
function newGame() {
  if (q.has('school')) {
    w = createSchool(num('seed', 7), { tune });
    if (q.has('x')) Object.assign(w.player, { x: num('x', 0), y: num('y', 0), px: num('x', 0), py: num('y', 0) });
  } else if (q.has('zombies')) {
    w = createZombies(num('seed', 7), { tune });
    if (q.has('zround')) skipToRound(w, num('zround', 1));
    if (q.has('x')) Object.assign(w.player, { x: num('x', 0), y: num('y', 0), px: num('x', 0), py: num('y', 0) });
    w.see = q.has('see');
  } else if (q.has('testroom')) {
    w = createTest(num('seed', 7), { tune, cls: num('cls', dummy) });
    if (q.has('x')) Object.assign(w.player, { x: num('x', 0), y: num('y', 0), px: num('x', 0), py: num('y', 0) });
    w.test.frozen = true;
    w.test.see = q.has('see');
    for (const type of (q.get('call') ?? '').split(',')) call(w, type);
  } else if (HOME_SHOT) {
    profile = load(null);
    profile.money = num('money', profile.money);
    for (const s of (q.get('up') ?? '').split(',').filter(Boolean)) profile.upgrades[s.split(':')[0]] = Number(s.split(':')[1]);
    w = createSafe(profile, num('seed', 7), { tune, cls: num('cls', dummy), from: q.get('from') ?? 'bed' });
    if (q.has('x')) Object.assign(w.player, { x: num('x', 0), y: num('y', 0), px: num('x', 0), py: num('y', 0) });
  } else {
    const map = PLACES.includes(q.get('map')) ? q.get('map') : PLACES[0];
    const s = [...MAPS[map].spawns, ...(map === PLACES[0] ? [SPAWN_FIGHT] : [])].find((x) => x.id === q.get('spawn'));
    w = createWorld(num('seed', Math.floor(Math.random() * 1e9)), { tune, map, at: q.has('x') ? { x: num('x', 0), y: num('y', 0) } : s ?? null });
  }
  stage();
  enter(w);
}
function enter(world) {
  w = world;
  const p = w.player;
  view.setWorld(w);
  view.prepare(p.x, p.y, far(), 4000);
  hud.reset(w);
  watch.reset();
  zhud.reset();
  zshow.reset(w);
  ripples.reset();
  marks.reset();
  numbers.reset();
  settleIn();
  ended = false;
}
function settleIn() {
  yaw = q.has('yaw') ? (num('yaw', -90) * Math.PI) / 180 : w.player.angle;
  pitch = (num('pitch', 0) * Math.PI) / 180;
  mark = null;
  inv.closeAll();
  inv.drain();
  shop.close();
  $('deploy').hidden = true;
  for (const k in feel) feel[k] = 0;
  climb = [0, 0];
  hands.reset();
  medic.reset();
  fallen.reset();
  bob = strides = 0;
  hurler.reset();
  bomb = null;
  oldYaw = yaw;
  oldPitch = pitch;
}
const far = () => (w.safehouse ? HOME.view : tune.view);
function resize() {
  const k = Math.min(window.devicePixelRatio || 1, 2560 / Math.max(1, innerWidth)) * QUALITY[view?.quality ?? quality].scale;
  cv.width = Math.max(1, Math.round(innerWidth * k));
  cv.height = Math.max(1, Math.round(innerHeight * k));
}
addEventListener('resize', resize);
resize();
function save() {
  try {
    const { guide: _, ...steps } = guided;
    localStorage.setItem(KEY, JSON.stringify({ ...tune, quality, place, dummy, ...steps, binds: changed() }));
  } catch {
  }
}
for (const [k, o] of Object.entries(QUALITY)) $('quality').add(new Option(o.name, k));
$('quality').value = quality;
$('quality').addEventListener('change', () => {
  quality = $('quality').value;
  view.setQuality(quality);
  resize();
  save();
});
for (const [k, [lo, hi, st, name]] of Object.entries(TUNE_INFO)) {
  const row = document.createElement('div');
  row.className = 'row';
  const label = document.createElement('label');
  const input = document.createElement('input');
  const out = document.createElement('output');
  const toggle = lo === 0 && hi === 1 && st === 1;
  Object.assign(input, toggle ? { type: 'checkbox', id: `t_${k}`, checked: tune[k] > 0 } : { type: 'range', id: `t_${k}`, min: lo, max: hi, step: st, value: tune[k] });
  label.htmlFor = input.id;
  label.textContent = name;
  out.textContent = toggle ? '' : tune[k];
  input.addEventListener('input', () => {
    tune[k] = toggle ? Number(input.checked) : Number(input.value);
    if (!toggle) out.textContent = tune[k];
    save();
  });
  row.append(label, input, out);
  $('tune').append(row);
}
const words = () => ['manual', 'noaid'].forEach((id) => relabel($(id)));
words();
new KeyMenu($('binds'), () => {
  save();
  words();
});
$('reguide').addEventListener('click', () => {
  guide.reset();
  tune.guide = 1;
  $('t_guide').checked = true;
  save();
  $('reguide').textContent = '好了，回到遊戲就會出現';
});
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(JSON.stringify(tune));
    $('copy').textContent = '複製好了';
  } catch {
    $('copy').textContent = JSON.stringify(tune);
  }
});
function menu(on, msg = '') {
  playing = !on;
  $('menu').hidden = !on;
  document.body.style.cursor = on ? '' : 'none';
  if (on) $('msg').textContent = msg;
  $('go').textContent = ended ? '回安全屋' : w ? '繼續' : '開始';
  $('again').hidden = !w || w.safehouse || ended;
  $('again').textContent = w?.test ? '離開測試房間' : w?.horde ? '離開殭屍模式' : w?.school ? '離開教學' : '放棄這一局';
  $('retest').hidden = !(w?.test || w?.school || w?.horde) || (ended ? !w.horde : Boolean(w?.net));
  $('retest').textContent = w?.horde ? (ended ? w.net ? '回房間再玩一次' : '再玩一次' : '殭屍模式重新開始') : w?.school ? '教學重新開始' : '測試房間重新開始';
  $('spect').hidden = !(ended && w?.player.dead && mates().length);
  armed = '';
  $('result').hidden = !ended;
  if (on) saveInfo();
  keys.clear();
  dropBomb();
  mark = null;
  acc = 0;
}
async function start() {
  if (locking || (!profile && !AUTO)) return;
  locking = true;
  sfx.unlock();
  $('msg').textContent = '準備中…';
  const lock = lockMouse(cv);
  if (ended) await quitOnline();
  if (!w || ended) goHome(w ? '' : firstNote);
  lockWhy = await lock;
  locking = false;
  if (!lockWhy) return;
  free = true;
  if (/sandbox/i.test(lockWhy)) lockWhy = '這個網頁不給鎖';
  await document.documentElement.requestFullscreen?.().catch(() => {});
  menu(false);
}
async function relock() {
  if (locking || document.pointerLockElement === cv) return;
  locking = true;
  try {
    await cv.requestPointerLock();
  } catch {
  }
  locking = false;
}
function mouseFor(ui) {
  uiOpen = ui;
  mouseHeld(0);
  document.body.style.cursor = ui || !playing ? '' : 'none';
  edge = [0, 0];
  if (ui) return void document.exitPointerLock?.();
  if (AUTO || !playing || document.pointerLockElement === cv) return;
  if (!free) {
    free = true;
    lockWhy = '剛關掉面板，點一下畫面就會鎖住';
  }
  relock();
}
$('go').addEventListener('click', start);
addEventListener('pointerdown', () => sfx.unlock(), { once: true });
let armed = '';
let firstNote = '';
function twice(id, ask) {
  if (armed === id) {
    armed = '';
    return true;
  }
  armed = id;
  $(id).textContent = ask;
  return false;
}
$('again').addEventListener('click', () => {
  if (w.test) {
    goHome('離開了測試房間');
    return start();
  }
  if (w.horde) {
    const { net } = w;
    goHome('離開療養院了');
    if (net) quitOnline();
    return start();
  }
  if (w.school) {
    goHome('離開教學了。下次從出發的門可以再玩，也可以按「跳過教學」');
    return start();
  }
  if (!twice('again', '身上的東西會全部不見，再按一次放棄')) return;
  const p = w.player;
  if (!p.result) p.result = { killer: '', weapon: '', title: '你放棄了這一局', reason: '身上的東西都沒了。' };
  over(w.net && online?.c ? null : undefined);
  finish(0);
  quitOnline();
});
$('retest').addEventListener('click', async () => {
  if (w.horde && w.net) {
    const { at } = online;
    await quitOnline();
    goHome();
    await start();
    askDeploy();
    return online.join(at.s, { room: at.room });
  }
  if (w.horde) goZombies();
  else if (w.school) goSchool();
  else goTest();
  start();
});
const when = (t) => new Date(t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
const inRaid = () => Boolean(profile?.inRaid || pending || (w && !w.safehouse && !ended));
const cards = new SlotCards($('slots3'), slots, {
  pick: (n) => pickSlot(n),
  rename: (n, text) => (keep(), slots.rename(n, text), saveInfo(`第 ${n} 格改叫「${slots.at(n).info().name}」了。`)),
  copy(n) {
    keep();
    const to = slots.copy(n);
    saveInfo(to ? `複製到第 ${to} 格了。` : '沒有空的格子可以放複本，先刪掉一格。');
  },
  erase: (n) => slots.erase(n) && saveInfo(`第 ${n} 格刪掉了。按「開新的」之後，可以從下面的備份換回來。`),
});
function saveInfo(msg = '') {
  $('where').textContent = store.where;
  $('savemsg').textContent = msg;
  cards.draw(inRaid());
  if (!profile) return;
  const s = profile.stats;
  $('stats').textContent = `${profile.money.toLocaleString()} 元　倉庫 ${profile.stash.length} 件　出發 ${s.raids} 次、撤離 ${s.extracts} 次、沒回來 ${s.deaths} 次　打倒 ${s.kills} 個敵人`;
  const raid = inRaid();
  for (const id of ['import', 'fresh', 'restore']) $(id).disabled = raid;
  $('fresh').textContent = '重新開始';
  $('restore').textContent = '換回這一份';
  const list = store.backups();
  $('backrow').hidden = !list.length;
  $('backup').replaceChildren(...list.map((b, i) => new Option(`${when(b.at)}　${(JSON.parse(b.data).money ?? 0).toLocaleString()} 元`, String(i))));
}
for (const s of slots.list) s.onWhere = () => s === store && ($('where').textContent = store.where);
let picking = false;
async function pickSlot(n) {
  if (picking || locking || inRaid() || n === slots.n) return;
  picking = true;
  if (w || store.rec) keep(true);
  $('go').disabled = true;
  await quitOnline();
  store = slots.use(n);
  profile = null;
  w = null;
  ended = false;
  kept = '';
  hands.reset();
  $('savemsg').textContent = '讀取中…';
  await openSave();
  picking = false;
  if (!profile) return;
  keep(true);
  menu(true);
  saveInfo(`現在用第 ${n} 格「${store.info().name}」。`);
}
function swap(next, msg) {
  keep();
  store.backup(profile);
  profile = next;
  w = null;
  ended = false;
  firstNote = '';
  keep(true);
  menu(true);
  saveInfo(msg);
}
$('export').addEventListener('click', async () => {
  keep();
  const data = JSON.stringify(profile);
  const d = new Date();
  const filename = `fps-save-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
  try {
    if (window.claude?.use) {
      const downloads = await Promise.race([window.claude.use('downloads'), new Promise((ok) => setTimeout(ok, 5000, null))]);
      if (!downloads) throw new Error('這裡不能下載');
      await downloads.save({ filename, data });
    } else {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([data], { type: 'application/json' })), download: filename });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
    saveInfo('匯出好了。');
  } catch {
    $('dump').hidden = false;
    $('dump').value = data;
    $('dump').select();
    saveInfo('這裡不能下載檔案。把下面的文字全部複製起來，存成 .json 檔，之後可以匯入。');
  }
});
$('import').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  const f = $('file').files[0];
  $('file').value = '';
  if (!f) return;
  const next = f.size < 1 << 20 ? importSave(await f.text()) : null;
  if (!next) return saveInfo('這個檔案不是存檔。');
  swap(next, '匯入好了。原本的存檔留在下面的備份裡。');
});
$('fresh').addEventListener('click', () => {
  if (twice('fresh', '倉庫、錢全部重來，再按一次')) swap(load(null), '重新開始了。原本的存檔留在下面的備份裡。');
});
$('restore').addEventListener('click', () => {
  const b = store.backups()[Number($('backup').value)];
  if (!b || !twice('restore', '現在的會變成備份，再按一次')) return;
  const next = importSave(b.data);
  if (next) swap(next, '換回來了。');
});
async function openOnline() {
  try {
    const net = await import('./fnet.js');
    chaseCam = net.chaseCam;
    $('leave').textContent = '自己出發';
    $('zombiego').textContent = '自己玩殭屍模式';
    $('zombienote').textContent += '要和朋友一起玩（最多 4 個人），在「和朋友一起玩」的房間裡按「殭屍模式」。';
    $('netkeys').hidden = false;
    $('roominfo').hidden = !ROOMS;
    online = net.setup($('netbox'), {
      tune, place: () => place, storage: safeStorage(), gear: () => (syncProfile(w, profile), JSON.parse(JSON.stringify({ loadout: profile.loadout, upgrades: profile.upgrades }))),
      enter: goOnline, ended: offline, rooms: ROOMS, dropped: () => hud.say('連線斷了，確認房主還在不在…', 'bad', 12),
    });
    if (online.invite) $('msg').textContent = K`朋友邀請你一起玩（房號 ${online.invite}）。按「開始」，走到有綠色牌子的門按 F。`;
  } catch (err) {
    console.error('連線的功能載入不了', err);
  }
}
let chaseCam = null;
async function openSave() {
  const got = await store.open();
  if (got.unsure) {
    $('go').hidden = true;
    $('unsure').hidden = false;
    saveInfo();
    openRest();
    $('msg').textContent = served ? '讀不到「文件」資料夾裡的存檔。請確認黑色視窗還開著，沒有別的程式正在用存檔。' : '讀不到你 Claude 帳號裡的存檔，可能是網路太慢。';
    return;
  }
  useSave(got.data);
  openRest();
}
let rested = false;
async function openRest() {
  if (rested) return;
  rested = true;
  await Promise.all(slots.list.filter((s) => s !== store).map((s) => s.open().catch(() => {})));
  if (!cards.naming) cards.draw(inRaid());
}
function useSave(data) {
  profile = load(data);
  firstNote = resume(profile);
  $('unsure').hidden = true;
  $('go').hidden = false;
  $('go').disabled = false;
  $('go').textContent = '開始';
  if (firstNote) keep(true);
  saveInfo();
}
$('retry').addEventListener('click', () => {
  $('msg').textContent = '再讀一次…';
  $('unsure').hidden = true;
  openSave();
});
$('temp').addEventListener('click', () => {
  store.playTemp();
  $('msg').textContent = `先用新的存檔玩，只存在這個瀏覽器。下次讀得到${served ? '「文件」資料夾' : '帳號'}裡的存檔，會用回${served ? '那一份' : '帳號的'}。`;
  useSave(null);
});
addEventListener('pagehide', () => {
  keep();
  slots.flush();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sfx.ctx?.suspend();
  else sfx.ctx?.resume();
  if (!document.hidden) return;
  keep();
  slots.flush();
});
function showPlace() {
  const d = MAPS[place];
  for (const b of $('places').children) b.classList.toggle('on', b.dataset.map === place);
  $('about').textContent = `${d.desc}\n一局 ${Math.round(d.raidTime / 60)} 分鐘，走到開著的撤離點站滿 8 秒就能離開。從哪裡開始每次不一樣。`;
  $('intel').textContent = intelText(profile, place);
  $('chart').replaceChildren(chartOf(place));
}
for (const id of PLACES) {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: MAPS[id].name });
  b.dataset.map = id;
  b.addEventListener('click', () => {
    if (online?.c) return;
    place = id;
    save();
    showPlace();
    online?.refresh();
  });
  $('places').append(b);
}
function askDeploy() {
  syncProfile(w, profile);
  $('gear').textContent = gearText(profile);
  $('noaid').hidden = !aidReady(profile) || w.player.weapons.some(Boolean);
  $('schoolnote').hidden = $('skip').hidden = !needSchool(profile);
  $('schoolgo').hidden = needSchool(profile);
  showPlace();
  keep();
  $('deploy').hidden = false;
  online?.open();
}
let unlocked = false;
function openTest() {
  if (online?.c) return void ($('passmsg').textContent = '先離開組隊的房間');
  $('passmsg').textContent = '';
  if (unlocked) return enterTest();
  $('pass').hidden = !$('pass').hidden;
  if (!$('pass').hidden) $('passbox').focus();
}
function enterTest() {
  $('passbox').value = '';
  noDeploy();
  $('load').hidden = false;
  setTimeout(() => {
    goTest();
    $('load').hidden = true;
    last = performance.now();
  }, 60);
}
$('testgo').addEventListener('click', openTest);
$('zombiego').addEventListener('click', () => {
  if (online?.c) return void ($('passmsg').textContent = '先離開組隊的房間');
  leave(goZombies);
});
$('pass').addEventListener('submit', (e) => {
  e.preventDefault();
  if (online?.c) return void ($('passmsg').textContent = '先離開組隊的房間');
  unlocked = passOk($('passbox').value);
  sfx.ui(!unlocked);
  if (unlocked) return enterTest();
  $('passmsg').textContent = '密碼不對';
  $('passbox').select();
});
function noDeploy() {
  $('deploy').hidden = true;
  $('pass').hidden = true;
  $('passmsg').textContent = '';
  online?.close();
}
$('stay').addEventListener('click', noDeploy);
$('leave').addEventListener('click', () => leave(needSchool(profile) ? goSchool : goRaid));
$('skip').addEventListener('click', () => {
  skipSchool(profile);
  leave(goRaid);
});
$('schoolgo').addEventListener('click', () => {
  if (online?.c) return void ($('passmsg').textContent = '先離開組隊的房間');
  leave(goSchool);
});
function leave(go) {
  noDeploy();
  $('load').hidden = false;
  setTimeout(() => {
    go();
    $('load').hidden = true;
    last = performance.now();
  }, 60);
}
let rawOn = false;
let rawTry = false;
let rawBad = false;
async function goRaw() {
  rawOn = rawTry = true;
  rawOn = await rawMouse(cv);
  rawTry = false;
  if (!rawOn) rawBad = true;
  if (document.pointerLockElement !== cv && playing && !uiOpen) {
    free = true;
    relock();
  }
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== cv) rawOn = false;
  if (document.pointerLockElement === cv) {
    free = false;
    edge = [0, 0];
    mouse.reset(1);
    if (!playing) menu(false);
    if (tune.raw && !rawOn && !rawBad) goRaw();
  } else if (rawTry) rawBad = true;
  else if (spect && playing) endWatch();
  else if (!AUTO && playing && !uiOpen && !ended) menu(true, pauseText());
});
document.addEventListener('fullscreenchange', () => {
  if (free && playing && !document.fullscreenElement) menu(true, pauseText());
});
addEventListener('keydown', (e) => {
  if (!playing || e.repeat) return;
  const act = actionOf(e.code);
  if (spect) {
    if (e.code === 'Escape') endWatch();
    else if (act === 'left' || e.code === 'ArrowLeft') online.c?.watch(-1);
    else if (act === 'right' || e.code === 'ArrowRight') online.c?.watch(1);
    return;
  }
  if (e.target.matches?.('input') && e.code !== 'Escape') return;
  if (e.code === 'Escape' && inv.open) return inv.closeAll();
  if (panel()) {
    if (!shuts(e.code, act)) return;
    e.preventDefault();
    return closePanel();
  }
  if (free && e.code === 'Escape') return menu(true, pauseText());
  if ((act || /^(Key[A-Z]|Digit\d|Space|Tab|Shift|Arrow)/.test(e.code)) && !e.ctrlKey) e.preventDefault();
  if (inv.open && (e.code === 'ControlLeft' || e.code === 'ShiftLeft')) return;
  keys.add(same(e.code));
  press(act ?? (e.code === 'KeyI' ? 'bag' : null));
});
const shuts = (code, act) => code === 'Escape' || act === 'bag' || act === 'use' || (code === 'KeyI' && !act) || (act === 'panel' && shop.mode === 'test');
function closePanel() {
  shop.close();
  noDeploy();
}
const SLOT = { slot1: 0, slot2: 1, slot3: 2 };
function press(act) {
  if (act === 'bag') return inv.toggle();
  if (act === 'use') {
    if (inv.open && w.player.looting === null) return inv.closeAll();
    const t = inv.open ? null : facingThing(w, w.player);
    if (t?.kind === 'reloader') return shop.show('reload', t);
    if (easy(t) && !held('sprint')) knob = { t: 0, at: knobKey(t), open: t.open, kind: t.kind, done: false };
    else once.use = true;
  }
  if (act === 'panel' && w.test && !w.player.dead) {
    inv.closeAll();
    return shop.show('test');
  }
  if (act === 'fire' && !inv.open) once.fire = true;
  if (act === 'ping' && !inv.open && !w.player.dead) mark = { at: pointAt(w, dirOf(yaw + w.player.kickYaw, pitch + w.player.kick)), t: 0, dx: 0, dy: 0, open: false };
  if (act === 'jump') once.jump = true;
  if (act === 'lamp') once.lamp = true;
  if (act === 'look' && !inv.open) hands.look();
  if (act === 'guide') (w.school ? lessons : guide).toggle();
  if (act === 'crouch') once.crouch = true;
  if (act === 'prone') once.prone = true;
  if (act === 'reload') once.reload = true;
  if (act === 'ammo') once.ammo = true;
  if (act === 'heal') once.heal = true;
  if (act === 'smoke' && w.horde) once.place = true;
  const boom = { frag: 'frag', flash: w.horde ? 'decoy' : 'flash', molotov: 'molotov', smoke: 'smoke' }[act];
  if (boom && !inv.open && !(w.horde && boom === 'smoke')) {
    once.throw = boom;
    bomb = { act, kind: boom };
  }
  if (act in SLOT) once.slot = SLOT[act];
  else if (act === 'quick4' && w.horde && w.player.weapons[2]) once.slot = 3;
  else if (/^quick/.test(act)) quickUse(Number(act.slice(5)) - 4);
}
function release(act) {
  if (act === bomb?.act) bomb = null;
  if (act === 'ping' && mark) {
    if (!uiOpen) once.ping = { k: mark.open ? choiceOf(mark.dx, mark.dy) : 'spot', ...mark.at };
    mark = null;
  }
  if (act !== 'use' || !knob) return;
  if (knob.t < DOORS.tap && !knob.done) once.use = true;
  knob = null;
}
function quickUse(k) {
  const id = bar()[k];
  const p = w.player;
  if (!id || p.dead) return;
  const it = p.inv.find((s) => s.id === id);
  if (!it) return hud.say(`背包裡沒有${ITEMS[id].name}`, '', 1.4);
  inv.queue.push({ op: 'use', uid: it.uid });
}
addEventListener('keyup', (e) => {
  keys.delete(same(e.code));
  release(actionOf(e.code));
});
addEventListener('blur', () => {
  keys.clear();
  dropBomb();
  edge = [0, 0];
  knob = null;
});
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' || !playing || uiOpen || (!free && document.pointerLockElement !== cv) || (w.player.dead && !spect)) return;
  edge = free ? edgeOf(e.clientX, e.clientY, innerWidth, innerHeight) : [0, 0];
  const zoom = Math.tan((nowFov() * Math.PI) / 360) / Math.tan((tune.fov * Math.PI) / 360);
  const k = 0.0022 * tune.sens * zoom;
  let [mx, my] = [0, 0];
  for (const q of splitMoves(e)) {
    const [x, y] = mouse.take(q.movementX, q.movementY, q.timeStamp, innerWidth, innerHeight);
    mx += x;
    my += y;
  }
  if (mark) {
    mark.dx += mx;
    mark.dy += my;
    if (mark.open) return void (edge = [0, 0]);
  }
  yaw += mx * k;
  pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, pitch - my * k));
});
document.documentElement.addEventListener('mouseleave', (e) => {
  mouse.reset(1);
  if (free && playing && !uiOpen) edge = edgeOf(e.clientX, e.clientY, innerWidth, innerHeight, true);
});
const BITS = [[1, 'Mouse0'], [2, 'Mouse2'], [4, 'Mouse1'], [8, 'Mouse3'], [16, 'Mouse4']];
function mouseHeld(bits) {
  for (const [bit, code] of BITS) bits & bit ? keys.add(code) : keys.delete(code);
}
addEventListener('mousedown', (e) => {
  if (!playing) return;
  if (e.button > 0) e.preventDefault();
  const act = actionOf(`Mouse${e.button}`);
  if (uiOpen) {
    if (e.button === 0 || e.button === 2 || spect) return;
    if (panel()) shuts('', act) && closePanel();
    else if (inv.open && (act === 'bag' || act === 'use')) press(act);
    return;
  }
  mouseHeld(e.buttons);
  if (free && lockWhy !== '這個網頁不給鎖') relock();
  if (!spect) press(act);
});
addEventListener('mouseup', (e) => {
  if (playing && e.button > 2) e.preventDefault();
  mouseHeld(uiOpen ? 0 : e.buttons);
  release(actionOf(`Mouse${e.button}`));
});
addEventListener('wheel', (e) => {
  if (!playing || uiOpen || !e.deltaY) return;
  const p = w.player;
  const has = [p.weapons[0], p.weapons[1], p.melee];
  for (let i = 1, k = p.slot; i < 3; i++) {
    k = (k + Math.sign(e.deltaY) + 3) % 3;
    if (has[k]) return void (once.slot = k);
  }
}, { passive: true });
function dropBomb() {
  bomb = null;
  if (w?.player.windup) once.stow = true;
}
const turning = (code) => (keys.has(code) && !actionOf(code) ? 1 : 0);
function command() {
  const c = emptyCmd();
  c.fwd = (held('fwd') ? 1 : 0) - (held('back') ? 1 : 0);
  c.side = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
  c.sprint = held('sprint');
  c.aiming = held('aim') && !uiOpen;
  c.fire = held('fire') && !uiOpen;
  c.firePressed = once.fire;
  c.jump = once.jump;
  c.lamp = once.lamp;
  c.ping = once.ping;
  c.crouch = once.crouch;
  c.prone = once.prone;
  c.lean = (held('leanR') ? 1 : 0) - (held('leanL') ? 1 : 0);
  c.use = once.use;
  c.useHeld = held('use');
  c.ease = Boolean(knob && !knob.done && knob.t >= DOORS.tap);
  c.reload = once.reload;
  c.ammo = once.ammo;
  c.heal = once.heal;
  c.throw = once.throw ?? bomb?.kind ?? null;
  c.stow = once.stow;
  if (w.player.windup && (inv.open || uiOpen)) Object.assign(c, { throw: null, stow: true });
  c.slot = once.slot;
  c.place = once.place;
  c.actions = inv.drain();
  if (panel() && shop.mode !== 'reload') Object.assign(c, { fwd: 0, side: 0, lean: 0, sprint: false, fire: false, firePressed: false, use: false, useHeld: false, jump: false });
  c.yaw = yaw;
  c.pitch = pitch;
  c.show = showing;
  Object.assign(once, NONE);
  return c;
}
const running = () => playing || Boolean(w?.net && online?.c);
const pauseText = () => (w?.net ? `連線中，遊戲不會暫停。${w.hostNote ? `\n${w.hostNote}` : ''}` : '暫停中。');
let showing = null;
const panel = () => shop.open || !$('deploy').hidden;
const smooth = (v) => v * v * (3 - 2 * v);
const nowAim = () => {
  const p = w.player;
  const k = running() ? Math.min(1, acc / DT) : 1;
  return p.was ? p.was.aim + (p.aim - p.was.aim) * k : p.aim;
};
const nowFov = () => zoomFov(tune.fov, itemOf(w.player), smooth(nowAim()));
let shutT = 9;
function onEvent(e) {
  if (w.horde && e.type === 'spot') return;
  view.onEvent(e);
  sfx.onEvent(e, w);
  ambience.onEvent(e, w);
  if (tune.numbers) numbers.add(e);
  if (e.type === 'ping') marks.handle([e], w);
  if (e.type === 'shot' && e.me && w.safehouse) tried = true;
  if (e.type === 'dummy') {
    dummy = e.cls;
    save();
  }
  hud.onEvent(e, w);
  zhud.onEvent(e, w);
  zshow.onEvent(e, w);
  const quake = tune.shake ? quakeOf(e, w.player) || quakeOfOffice(e, w.player) : 0;
  if (quake) {
    feel.hitV += (Math.random() < 0.5 ? 1 : -1) * 1.5 * quake;
    feel.fallV += 0.9 * quake;
  }
  if (e.type === 'hurt' && tune.shake) feel.hitV += (Math.sin(e.from - yaw) >= 0 ? 1 : -1) * 0.55;
  if (e.type === 'portal' && e.me) {
    const at = w.portals.find((o) => Math.hypot(o.ax - w.player.x, o.ay - w.player.y) < 0.6);
    yaw = oldYaw = at ? Math.atan2(at.ay - at.y - 0.5, at.ax - at.x - 0.5) : w.player.angle;
    pitch = oldPitch = 0;
    climb = [0, 0];
    shutT = 0;
  }
  if (e.type === 'heard') tune.ripples && ripples.hear(w, e, yaw, nowFov());
  else if (e.type === 'step' && e.me && !e.echo) strides++;
  else if (e.type === 'spot') watch.spotted(e.id);
  else if (e.type === 'ui' && w.safehouse) {
    if (e.ui === 'exit') askDeploy();
    else shop.show(e.ui === 'trader' ? 'trade' : e.ui, e.what);
  } else if (e.type === 'zover') finish(2600);
  else if ((e.type === 'win' || e.type === 'lose') && !w.test && !w.horde && !(w.school && e.type === 'lose')) {
    over();
    finish(e.type === 'win' ? 1200 : 2200);
  }
}
function over(tokens) {
  if (!profile || !profile.inRaid || w.safehouse) return;
  shop.talk.raid(Boolean(w.player.result?.extracted), w.kills);
  if (w.net && tokens === undefined) tokens = w.player.dead && online?.c ? null : insuredOn(w.player);
  pending = Boolean(w.net) && tokens === null && w.player.result?.extracted !== true;
  homeNote = settle(profile, w, w.net ? tokens : 'all');
  keep(true);
}
function finish(ms) {
  const world = w;
  setTimeout(() => {
    if (w !== world || ended) return;
    ended = true;
    spect = false;
    free = false;
    inv.closeAll();
    shop.close();
    document.exitPointerLock?.();
    const p = w.player;
    const o = p.result ?? {};
    const el = (tag, text, cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
    const rows = [];
    const stat = el('div', '', 'stat');
    const put = (name, value) => {
      const box = el('span', name);
      box.prepend(el('b', String(value)));
      stat.append(box);
    };
    if (o.extracted) {
      const items = [...p.weapons, p.melee, p.armor, p.helmet, p.backpack, ...p.inv, ...(p.secure ?? [])].filter(Boolean);
      const worth = (it) => ITEMS[it.id].value * (it.n || 1);
      const top = [...items].sort((a, b) => worth(b) - worth(a)).slice(0, 12);
      if (w.school) {
        const got = schoolDone();
        rows.push(el('h2', '教學完成'), el('p', got.length ? `搜到的東西放進倉庫了：${got.map((g) => `${ITEMS[g.id].name}${g.n > 1 ? ` ${g.n}` : ''}`).join('、')}。借你的槍還給教練了。` : '東西上次就拿過了，這次只是練習。'),
          el('p', '接下來從出發的門去真的地圖：帶進去的東西死了就沒了，時間到之前要撤離。'));
      } else rows.push(el('h2', '撤離成功'), el('p', o.note ?? `從${o.extract}離開`));
      put('花的時間', clock(o.time - (w.since ?? 0)));
      if (!w.school) {
        put('帶出來的東西', `${items.length} 件`);
        put('總價值（元）', items.reduce((n, it) => n + worth(it), 0).toLocaleString());
      }
      const list = el('div', '', 'loot');
      for (const it of top) {
        const box = el('div', '', `cell r-${ITEMS[it.id].rarity}`);
        box.title = ITEMS[it.id].name;
        box.append(pic(it.id, ITEMS[it.id].name) ?? '', el('span', ITEMS[it.id].name, 'nm'));
        if (it.n > 1) box.append(el('span', String(it.n), 'n'));
        list.append(box);
      }
      rows.push(stat, ...(w.school ? [] : [list]));
    } else {
      rows.push(el('h2', o.title ?? '你死了'), el('p', o.reason ?? (o.weapon ? `${o.killer}用${o.weapon}打倒了你，身上的東西都沒了。` : `${o.killer || '敵人'}，身上的東西都沒了。`)), stat);
      put('撐了多久', clock(w.time - (w.since ?? 0)));
    }
    if (w.horde) {
      put('回合', w.zm.over?.round ?? w.zm.round);
      put('總分', (p.zearned ?? 0).toLocaleString());
    }
    if (w.horde && w.net && w.zm.players?.length > 1) {
      const team = el('div', '', 'zteam');
      for (const m of [...w.zm.players].sort((a, b) => b.kills - a.kills)) team.append(el('b', m.name), el('span', `打倒 ${m.kills} 隻`), el('span', `剩 ${m.pts.toLocaleString()} 分`));
      rows.push(team);
    }
    put('打倒', w.kills);
    put('爆頭', w.heads);
    put('開槍', w.shots);
    put('打中', w.hits);
    $('result').className = o.extracted ? 'good' : 'bad';
    $('result').replaceChildren(...rows);
    if (w.net && o.extracted) quitOnline();
    menu(true, w.net && p.dead && w.rejoinKey && mates().length ? '隊友還在裡面：回安全屋重新整裝，再從出發的門選「回到隊伍」。' : '');
  }, AUTO ? 0 : ms);
}
function stats(real) {
  frames++;
  fpsT += real;
  if (fpsT <= 0.5) return;
  const fps = frames / fpsT;
  slow = fps < 30 && quality !== 'low' ? slow + fpsT : 0;
  $('fps').textContent = `${slow > 4 ? '畫面有點慢：按 Esc 可以把畫質調低\n' : ''}${fps < 10 ? fps.toFixed(1) : Math.round(fps)} FPS　${Math.round(view.drawn / 1000)}k 面\n${view.gpu}${free && !uiOpen ? `\n滑鼠沒有鎖住，滑到畫面邊邊會繼續轉\n原因：${lockWhy.slice(-90)}` : mouse.blocked ? `\n擋掉滑鼠亂跳 ${mouse.blocked} 次` : ''}`;
  frames = 0;
  fpsT = 0;
}
const autoEnd = num('t', Infinity);
function autoCmd() {
  const c = command();
  c.aiming = q.has('aim');
  c.fire = c.firePressed = q.has('fire');
  c.crouch = q.has('crouch') && w.time === 0;
  c.prone = q.has('prone') && w.time === 0;
  c.lamp = q.has('dark') && w.time === 0;
  c.jump = q.has('jump') && w.time === 0;
  c.lean = num('lean', 0);
  c.fwd = num('fwd', 0);
  c.slot = q.has('slot') && w.time === 0 ? num('slot', 0) : -1;
  return c;
}
function laserAt(p) {
  const cw = gunOf(p);
  if (!cw?.def.laser || p.dead || p.sprinting) return null;
  const from = eyeOf(p);
  const d = dirOf(yaw + p.kickYaw, pitch + p.kick);
  let far = Math.max(NIGHT.range, lampOf(p, w).range);
  far = Math.min(far, rayWorld(w, from, d, far, 'bullet')?.t ?? far);
  for (const e of w.pals ? [...w.enemies, ...w.pals] : w.enemies) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < far + 1) far = Math.min(far, rayBody(e, from, d, far)?.t ?? far);
  far -= 0.02;
  return [from.x + d.x * far, from.z + d.z * far, from.y + d.y * far];
}
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.max(0, (now - last) / 1000);
  const dt = Math.min(0.1, real);
  last = now;
  if (!w) return void ambience.update(null, { on: false, dt: 0, volume: tune.volume, ambience: tune.ambience, music: tune.music });
  if (w.test && w.player.dead && w.time - w.player.deathTime > TEST.again) testAgain();
  if (w.school && w.player.dead && w.time - w.player.deathTime > SCHOOL.again) schoolBack();
  hordeWatch();
  const p = w.player;
  const on = running();
  if (on) {
    acc += dt;
    if (playing && !uiOpen && (!p.dead || spect)) {
      const [ex, ey] = free ? edge : [0, 0];
      const zoom = nowFov() / tune.fov;
      yaw += (ex + turning('ArrowRight') - turning('ArrowLeft')) * MOUSE.turn[0] * zoom * dt;
      pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, pitch - (ey + turning('ArrowDown') - turning('ArrowUp')) * MOUSE.turn[1] * zoom * dt));
    }
    while (acc >= DT) {
      acc -= DT;
      if (w.time >= autoEnd) break;
      const c = AUTO ? autoCmd() : command();
      if (w.net) w.net.step(c);
      else step(w, c);
      climb[0] += p.turn[0];
      climb[1] += p.turn[1];
      p.turn[0] = p.turn[1] = 0;
      for (const e of w.out.splice(0)) onEvent(e);
    }
    const k = 1 - Math.exp(-45 * dt);
    pitch = Math.min(PITCH_MAX, pitch + climb[0] * k);
    yaw += climb[1] * k;
    climb = climb.map((v) => v * (1 - k));
    const sp = Math.hypot(p.x - p.px, p.y - p.py) / DT;
    const side = ((p.y - p.py) * Math.cos(yaw) - (p.x - p.px) * Math.sin(yaw)) / DT;
    springTo(feel, 'move', p.dead ? 0 : Math.min(1, sp / 3.5), 11, 1, dt);
    if (feel.move > 0.02) bob += ((Math.PI * sp) / NOISE.stride) * dt + (Math.PI * (strides + 0.5 + (p.stepAcc ?? 0) / NOISE.stride) - bob) * Math.min(1, dt * 6);
    springTo(feel, 'run', p.sprinting ? 1 : 0, 12, 1, dt);
    springTo(feel, 'lower', p.vault ? 1 : p.stanceT > 0.12 ? 0.7 : 0, 13, 1, dt);
    springTo(feel, 'strafe', Math.max(-1, Math.min(1, side / 3.5)), 9, 1, dt);
    const rate = (v) => Math.tanh(v / Math.max(dt, 1 / 240) / 9) * 0.6;
    springTo(feel, 'sx', rate(yaw - oldYaw), 11, 1, dt);
    springTo(feel, 'sy', rate(pitch - oldPitch), 11, 1, dt);
    springTo(feel, 'hit', 0, 14, 0.5, dt);
    springTo(feel, 'fall', p.dead ? 0.7 : 0, 5, 0.8, dt);
  }
  if (mark && on) {
    mark.t += dt;
    if (uiOpen || p.dead) mark = null;
    else if (!mark.open && mark.t > PING_UI.hold) Object.assign(mark, { open: true, dx: 0, dy: 0 });
  }
  shutT += on ? dt : 0;
  watch.update(w, yaw, on ? dt : 0);
  zhud.update(w, yaw, nowFov(), on ? dt : 0);
  zshow.update(w, on ? dt : 0);
  ripples.update(p, { yaw, pitch, fov: nowFov(), w: innerWidth, h: innerHeight }, on ? dt : 0);
  sfx.steps = tune.steps;
  const seat = spect ? w.byId.get(w.watch?.id) ?? null : null;
  sfx.listen(w, yaw, watch.top, on ? dt : 0, seat);
  ambience.update(w, { on: !ended || spect, dt: on ? dt : 0, volume: tune.volume, ambience: tune.ambience, music: tune.music });
  oldYaw = yaw;
  oldPitch = pitch;
  view.prepare((seat ?? p).x, (seat ?? p).y, far(), 4);
  const alpha = on ? Math.min(1, acc / DT) : 1;
  const was = p.was ?? p;
  const mid = (k) => was[k] + (p[k] - was[k]) * alpha;
  const item = itemOf(p);
  const step1 = on ? dt : 0;
  if (AUTO && !q.has('live')) hands.pose(item);
  const { shown, down } = hands.swap(item, step1);
  let raise = hands.raise(step1, inHurry(p, held('fire') || Boolean(p.windup)));
  if (hands.cut) sfx.unraise();
  if (raise?.start) sfx.raise(shown, raise);
  if (q.has('raise')) raise = { kind: raiseKind(shown), act: q.get('look') ?? raiseAct(shown), len: 1.5, a: num('raise', 0.5), b: num('check', 0), w: 1 };
  const same = shown?.it === item?.it;
  const cure = medic.step(p.dead || p.downed ? null : p.using, step1);
  if (AUTO && q.has('med')) Object.assign(cure, { stow: 1, heal: { id: q.get('med'), b: num('b', 0.5), k: num('k', 1) } });
  const fell = fallen.step(p, on ? (Math.hypot(p.x - p.px, p.y - p.py) / DT) * dt : 0, step1, (held('fire') || held('aim')) || p.reloadT > 0 || p.fireCd > 0, Boolean(w.horde));
  showing = raise && !cure.heal && !fell.stow ? { act: hands.draw?.from === 0 ? 'look' : 'draw', t: raise.b * raise.len, len: Math.max(0.1, raise.len), quick: Boolean(hands.draw?.hurry), empty: shown?.kind === 'gun' && !(shown.it.mag > 0) } : null;
  const fix = { reload: q.has('reload') ? num('reload', 0.5) : undefined, empty: q.has('empty'), press: q.has('press'), cycle: q.has('cycle') ? num('cycle', 0.5) : undefined };
  const act = hands.of(p, same ? item : null, step1, on ? Math.max(0, DT - acc) : 0, fix);
  const scoped = item?.kind === 'gun' && sightOf(item.id, item.att).scoped && p.aim > 0.95 && same;
  const sw = hands.swing(p, step1, on ? DT - acc : 0);
  const hurl = hurler.step(p.dead || p.downed ? null : p.windup, step1, on ? acc : 0);
  if (hurl.cue) sfx.fx(hurl.cue, { wet: 0.02 });
  if (q.has('hurl')) Object.assign(hurl, { stow: 1, arm: { kind: q.get('throw') ?? 'frag', u: Math.min(1, num('hurl', 0.5)), out: num('hurl', 0.5) > 1 ? num('hurl', 0.5) - 1 : -1, k: 1 } });
  const fov = nowFov();
  const cam = seat ? chaseCam(seat, alpha, yaw, pitch, (from, d, far) => rayWorld(w, from, d, far, 'bullet')?.t) : null;
  view.render({
    cam, seat,
    yaw, pitch, alpha, item: shown, aim: nowAim(), bright: tune.bright, kick: mid('kick'), kickYaw: mid('kickYaw'), push: mid('push'), sway: [feel.sx, feel.sy], strafe: feel.strafe, breath: Math.sin(w.time * 1.6),
    shut: Math.min(1, 0.02 + (shutT / 0.35) ** 2), nvg: !seat && !p.dead && inSewer(w, p.x, p.y) && lightOf(p) === 'nvg',
    roll: fell.roll * tune.shake + feel.fall + feel.hit * 0.12 + feel.strafe * 0.008, dt: on ? dt : 0, fov, far: far(), bob, move: feel.move, shake: tune.shake, run: Math.max(0, Math.min(1, feel.run)), lower: Math.max(down, feel.lower, fell.stow, cure.stow * cure.stow * (3 - 2 * cure.stow), hurl.stow), raise, heal: cure.heal, hurl: hurl.arm, ...act,
    swing: q.has('swing') ? { t: num('swing', 0.4), windup: 0.4, recover: 0.6 } : sw, laser: laserAt(p), hideGun: p.dead || (scoped && !fell.pose),
    down: fell.pose, dip: fell.dip, side: p.helper ? Math.atan2(p.helper.y - p.y, p.helper.x - p.x) - yaw : 0,
  });
  const eye = view.at;
  const from = (o) => seenFrom(w, o, seat ?? p);
  marks.show(seat ?? p, eye, mark, on ? dt : 0, from);
  numbers.show(eye, on ? dt : 0, from);
  online?.pals.show(w.net && online.c && (playing || !ended) ? w : null, { at: eye, alpha, rtt: online.c?.rtt, spect, seat });
  hud.pings = marks.list;
  guided.guide = tune.guide > 0;
  guide.update(playing ? dt : 0, {
    context: ended || w.test || w.school || w.horde ? null : w.safehouse ? 'safe' : 'raid', visible: playing && !uiOpen && !p.dead && !AUTO,
    lootingStash: Boolean(w.safehouse && w.stash && p.looting === w.stash.id), lootingAny: !w.safehouse && p.looting !== null, invOpen: inv.open && p.looting === null,
    shop: shop.open ? shop.mode : null, deploy: !$('deploy').hidden, aid: profile ? !aidReady(profile) : shop.open, rangeShot: tried, extracting: p.extractT > 0 || Boolean(p.result?.extracted),
  });
  if (guide.context) lessons.off();
  else lessons.update(w, playing && !uiOpen && !p.dead && !p.result && !ended);
  tips.update(playing ? dt : 0, { w, p, yaw, fov, top: watch.top, red: watch.red.size }, guided.guide && !guide.hiddenByUser && !w.safehouse && !w.test && !w.school && !w.horde && playing && !ended && !uiOpen && !p.dead && !p.downed && !spect && !AUTO);
  spot.update(playing ? dt : 0, { w, guide: w.school ? lessons : guide, view: eye, busy: (held('fire') || held('aim')) || spect || Boolean(tips.now), on: tune.spot > 0 });
  $('shop').classList.toggle('want-aid', guided.guide && guide.wantAid);
  inv.update(w);
  if (shop.open) shop.update(w, profile);
  if (w.merchant && playing && !uiOpen && (callT -= on ? dt : 0) <= 0 && Math.hypot(w.merchant.x - p.x, w.merchant.y - p.y) < 6) {
    callT = 16 + Math.random() * 14;
    hud.caption(w.merchant.id, `商人：${shop.talk.call()}`, 3.4);
  }
  if ((inv.open || panel()) !== uiOpen) {
    mouseFor(!uiOpen);
    if (playing && (inv.open || bagWas)) sfx.bag(inv.open, inv.open && w.player.looting !== null ? w.containerById.get(w.player.looting)?.kind : 'bag');
    bagWas = inv.open;
  }
  if (profile && !AUTO && on && (keepT += dt) > 1) {
    keepT = 0;
    if (w.safehouse || keepSecure(profile, p)) keep();
  }
  const target = uiOpen ? null : facingThing(w, p);
  if (knob) {
    if (on) knob.t += dt;
    if (!easy(target) || knobKey(target) !== knob.at) knob.done = true;
  }
  const ease = knob && !knob.done && knob.t >= DOORS.tap ? { k: Math.min(1, knob.t / DOORS.hold), text: knob.open ? '慢慢關門' : '慢慢開門' } : null;
  hud.update(w, { yaw, fov, item, scoped, target, quick: bar(), money: profile?.money, dt: on ? dt : 0, ease });
  stats(on ? Math.min(5, real) : 0);
}
let bagWas = false;
requestAnimationFrame(frame);
function stage() {
  const p = w.player;
  const att = Object.fromEntries((q.get('att') ?? '').split(',').filter(Boolean).map((s) => s.split(':')));
  if (WEAPONS[q.get('gun')]) {
    const it = makeItem(w, q.get('gun'));
    if (Object.keys(att).length) it.att = att;
    p.weapons[0] = it;
    p.inv.push(makeItem(w, it.ammoId, 60));
  }
  for (const s of (q.get('give') ?? '').split(',').filter(Boolean)) {
    const [id, n] = s.split(':');
    if (!ITEMS[id]) continue;
    const it = makeItem(w, id, Number(n) || 1);
    const { cat } = ITEMS[id];
    if (cat === 'armor' || cat === 'helmet' || cat === 'backpack' || cat === 'melee') p[cat] = it;
    else p.inv.push(it);
  }
  if (q.has('slot')) p.slot = num('slot', 0);
  p.held = `${p.slot}:${(p.slot === 2 ? p.melee : p.weapons[p.slot])?.uid ?? ''}`;
  if (!q.has('foe')) return;
  const a = q.has('yaw') ? (num('yaw', -90) * Math.PI) / 180 : p.angle;
  const e = w.enemies.find((x) => x.type === (q.get('kind') ?? 'scav'));
  for (const x of w.enemies) if (x !== e) w.byId.delete(x.id);
  w.entities = [p, e];
  w.count = -1;
  w.enemies = [e];
  const d = dirOf(a, 0);
  Object.assign(e, { x: p.x + d.x * num('foe', 8), y: p.y + d.y * num('foe', 8), angle: a + Math.PI + (num('foeyaw', 0) * Math.PI) / 180, state: q.get('state') ?? 'combat', frozen: !q.has('live') });
  Object.assign(e, { px: e.x, py: e.y, pangle: e.angle });
  if (q.has('foelie')) e.down = e.prone = true;
  if (q.has('foelean')) Object.assign(e, { leanOff: num('foelean', 0.42), leanDrop: MOVES.leanDrop });
  if (q.has('foecharge')) e.charge = { phase: q.get('foecharge'), t: 0, dx: 1, dy: 0 };
  if (q.has('foelunge')) e.lunge = num('foelunge', 0.3);
  if (WEAPONS[q.get('foegun')]) e.weapons = [makeItem(w, q.get('foegun')), null];
  if (q.has('foehp')) e.hp = e.maxHp = num('foehp', 80);
  if (DEATHS[q.get('die')]) Object.assign(e, { dead: true, frozen: false, deadT: num('dt', 5) - num('t', 0), death: { type: q.get('die'), yaw: e.yaw, from: e.yaw, side: 1, gone: (q.get('gone') ?? '').split(',').filter(Boolean) } });
}
if (AUTO) {
  newGame();
  menu(false);
  if (q.has('bag')) inv.toggle();
  if (q.has('stash')) w.player.looting = w.stash.id;
  if (q.has('testpanel')) {
    shop.show('test');
    if (['items', 'enemies', 'self'].includes(q.get('testpanel'))) shop.tests.tab = q.get('testpanel');
    if (CATS.some(([id]) => id === q.get('cat'))) shop.tests.cat = q.get('cat');
  }
  if (q.has('shop')) shop.show(...({ trade: ['trade'], bench: ['bench'], maps: ['read', 'maps'], guide: ['read', 'guide'] }[q.get('shop')] ?? ['trade']));
  if (q.has('tab')) shop.tab = q.get('tab');
  if (q.has('deploy')) askDeploy();
} else {
  if (served || ROOMS) await openOnline();
  openSave();
}
if (AUTO || q.has('debug')) window.fpsDemo = { get w() { return w; }, get online() { return online; }, view, sfx, ambience, marks, numbers, guide, spot, hud, hands, q, inv, shop, store, get profile() { return profile; } };
