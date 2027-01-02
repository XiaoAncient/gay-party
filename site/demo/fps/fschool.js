
import { GameMap } from '../../src/sim/map.js';
import { B, F } from '../../src/sim/tiles.js';
import { addPlayer, addTarget, createWorld, removePlayer, spawnEnemy } from '../../src/sim/world.js';
import { enterCombat } from '../../src/sim/ai.js';
import { makeItem } from '../../src/sim/inventory.js';
import { dumpLoadout, stashSlots } from '../../src/sim/profile.js';
import { stashRoom } from '../../src/sim/stash.js';
import { AMMO, ITEMS, WEAPONS } from '../../src/data/items.js';
import { AWARE, DT, FREE_KIT, SCHOOL } from './fdata.js';
import { partsOf } from './ftips.js';
import { K, capped, keysVer } from './fkeys.js';
const W = 59;
const H = 40;
const EXIT = 'S1';
export const DEF = {
  id: 'school', name: '新手教學', w: W, h: H, spawns: [{ id: 'S0', x: 3, y: 7 }], raidTime: Infinity,
  extracts: [{ id: EXIT, name: '教學的出口', type: 'random', chance: 0, x: 8.5, y: 29.5, radius: 2.5 }],
};
export const AREAS = {
  range: { name: '靶場', at: [3.5, 7.5, 0], door: [23, 7] },
  woods: { name: '樹林', at: [25.5, 7.5, 0.35], door: [50, 19], foe: [43.5, 4.5, -0.75], guard: true },
  yard: { name: '空地', at: [50.5, 21.5, 2.2], door: [33, 29], foe: [42.5, 31.5, -0.9] },
  hut: { name: '倉庫', at: [31.5, 29.5, Math.PI], door: [18, 29] },
  exit: { name: '出口', at: [16.5, 29.5, Math.PI] },
};
export function generateSchool() {
  const map = new GameMap(W, H);
  const rect = (x0, y0, x1, y1, fn) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(x, y);
  };
  const floor = (x0, y0, x1, y1, f) => rect(x0, y0, x1, y1, (x, y) => map.setFloor(x, y, f));
  const wall = (x0, y0, x1, y1) => rect(x0, y0, x1, y1, (x, y) => map.setBlock(x, y, B.WALL));
  const put = (b, ...cells) => {
    for (const [x, y] of cells) map.setBlock(x, y, b);
  };
  wall(0, 0, W - 1, 0);
  wall(0, H - 1, W - 1, H - 1);
  wall(0, 0, 0, H - 1);
  wall(W - 1, 0, W - 1, H - 1);
  wall(0, 19, W - 1, 19);
  wall(23, 0, 23, 19);
  wall(33, 19, 33, H - 1);
  wall(18, 19, 18, H - 1);
  wall(18, 22, 33, 22);
  wall(18, 36, 33, 36);
  floor(1, 1, 22, 13, F.CONCRETE);
  put(B.BARRIER, [6, 3], [6, 4], [6, 10], [6, 11]);
  put(B.TREE, [3, 16], [8, 17], [14, 15], [19, 17]);
  floor(24, 6, 30, 8, F.DIRT);
  floor(29, 9, 31, 16, F.DIRT);
  floor(29, 15, 52, 17, F.DIRT);
  put(B.TREE, [27, 3], [32, 2], [36, 6], [34, 10], [39, 11], [46, 11], [52, 9], [55, 4], [55, 13], [26, 13], [40, 2], [49, 3]);
  put(B.BUSH, [35, 12], [36, 12], [37, 12], [42, 12], [43, 12], [44, 12], [49, 12], [50, 12]);
  put(B.ROCK, [32, 13], [47, 13]);
  put(B.BARRIER, [40, 13], [41, 13]);
  floor(34, 20, 57, 38, F.DIRT);
  floor(48, 20, 52, 24, F.GRAVEL);
  put(B.BARRIER, [47, 24], [48, 24], [49, 24], [50, 24], [44, 28], [44, 29], [40, 26], [41, 26]);
  put(B.ROCK, [53, 25]);
  put(B.TREE, [55, 31], [47, 35], [36, 22]);
  put(B.ROCK, [51, 33], [36, 28], [49, 21], [49, 22], [48, 22]);
  floor(19, 23, 32, 35, F.WOOD);
  put(B.WINDOW, [23, 36], [24, 36], [27, 22], [28, 22]);
  put(B.CRATE, [28, 34]);
  put(B.CABINET, [23, 24]);
  put(B.MEDBOX, [20, 33]);
  floor(9, 28, 17, 30, F.DIRT);
  put(B.TREE, [3, 23], [12, 22], [14, 35], [5, 36], [2, 31]);
  put(B.BUSH, [4, 26], [11, 34]);
  const locks = [];
  for (const { door } of Object.values(AREAS)) {
    if (!door) continue;
    put(B.LOCKED, door);
    locks.push({ x: door[0], y: door[1], lock: SCHOOL.lock });
  }
  const landmarks = Object.entries({ range: [11, 7], woods: [40, 10], yard: [45, 29], hut: [26, 29], exit: [8, 29] }).map(([k, [x, y]]) => ({ name: AREAS[k].name, x, y }));
  return { map, spawn: { x: 3.5, y: 7.5 }, npcSpawns: [], locks, landmarks };
}
export function schoolRoof() {
  const roof = new Uint8Array(W * H);
  for (let y = 22; y <= 36; y++) for (let x = 18; x <= 33; x++) roof[y * W + x] = 1;
  return roof;
}
const foe = (w) => w.byId.get(w.school.foe) ?? null;
const boxes = (w) => w.school.boxes.map((id) => w.containerById.get(id)).filter(Boolean);
const stops = (it) => ITEMS[it.id]?.stopBleed === true;
const held = (p, ok) => p.inv.reduce((n, it) => n + (ok(it) ? it.n : 0), 0);
export function mood(e) {
  if (!e || e.dead) return 'dead';
  if (e.hot) return 'red';
  if (e.seek) return 'lost';
  return e.heed >= AWARE.look ? 'yellow' : e.heed > 0.03 ? 'white' : 'calm';
}
const near = (p, [x, y], d) => Math.hypot(p.x - x - 0.5, p.y - y - 0.5) < d;
const SNEAK = {
  calm: ['蹲下，從他背後繞過去', '按 [C] 蹲著走比較安靜。躲在樹叢和石頭後面，走到南邊的門'],
  white: ['他好像看到什麼了', '準星旁邊的弧線指著他。停下來，躲到東西後面'],
  yellow: ['黃色：他起疑了，會過來看', '別開槍，躲到他看不到的地方，等弧線消失'],
  red: ['紅色：被發現了！', '躲到石頭後面打倒他。[{aim}] 瞄準、[{fire}] 開槍，打頭最痛'],
  lost: ['他看不到你了，還在找', '他會到你不見的地方附近找。換個位置，等他放棄，或趁機打倒他'],
};
const FIGHT = {
  calm: ['前面有人在看這邊', '先蹲在沙包後面。被看到的時候，準星旁邊的弧線會從白色變黃色、再變紅色'],
  white: ['白色：他剛看到你', '弧線滿了就會被發現。現在躲回去還來得及'],
  yellow: ['黃色：他起疑了', '他會過來看。躲好等他靠近，或先開槍'],
  red: ['紅色：被發現了！', '躲在沙包後面，用 [Q] [E] 探頭打，打頭最痛。打完一輪躲好按 [R] 換彈'],
  lost: ['他看不到你了，還在找', '他只知道你大概在哪裡。換個位置，從旁邊打他'],
};
const BRIEF = {
  calm: ['先認識警戒弧線，還不會打起來', '跟著黃色箭頭轉過去看他。敵人看到你的時候，準星旁邊會出現弧線，指著他在的方向'],
  white: ['1／3　白色：他看到一點影子', '弧線慢慢變滿，滿了就會被發現。這時候躲回去，弧線會慢慢消失'],
  yellow: ['2／3　黃色：他起疑了', '他會走過來看。別開槍，蹲下躲到他看不到的地方，等弧線退掉'],
  red: ['3／3　紅色：他發現你了！', '他會喊人、對你開槍。先躲到沙包後面，馬上就要開打了'],
};
export function briefing(w) {
  let t = w.school?.brief;
  if (!Number.isFinite(t)) return null;
  for (const q of SCHOOL.brief) {
    if (t < q[1]) return [...q, t];
    t -= q[1];
  }
  return null;
}
function show(w, e) {
  const s = w.school;
  const now = briefing(w);
  if (!now || !e || e.dead) {
    s.brief = null;
    s.briefed = true;
    if (e) e.frozen = false;
    return;
  }
  const { player: p } = w;
  const [kind, len, from, to, t] = now;
  const turn = Math.atan2(p.y - e.y, p.x - e.x) - e.angle;
  Object.assign(e, { frozen: true, vx: 0, vy: 0, angle: e.angle + Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.08, awareness: from + (to - from) * Math.min(1, t / (len * 0.8)) });
  if (kind === 'red' && e.state !== 'combat') {
    e.targetId = p.id;
    enterCombat(w, e, p);
  }
  s.brief += DT;
}
export const LESSONS = [
  { id: 'shoot', area: 'range', list: '打靶：{aim}瞄準、{fire}開槍', say: (w) => ['打中靶子', `[{aim}] 瞄準、[{fire}] 開槍。再打中 ${Math.max(0, SCHOOL.hits - w.school.hits)} 次`],
    done: (w) => w.school.hits >= SCHOOL.hits, at: ({ targets: [t] }) => ({ id: 'target', x: t.x, y: t.y, h: 1.4, r: 0.6 }) },
  { id: 'reload', area: 'range', list: '換彈：R', say: () => ['換彈', '按 [R]。真的打起來要先躲好再換，換到一半不能開槍'],
    done: (w) => w.school.loaded && !(w.player.reloadT > 0) },
  { id: 'sneak', area: 'woods', list: '潛行：不要被發現，走到南邊的門', at: (w) => doorAt(w.map.getBlock(...AREAS.range.door) === B.DOOR ? AREAS.range : AREAS.woods),
    say(w) {
      const p = w.player;
      if (p.x < 24) return ['門開了，慢慢開', '前面有一個人背對著你。按住 [F] 慢慢開門，沒有聲音；點一下 [F] 會馬上打開，但是附近的人聽得到'];
      const m = mood(foe(w));
      return m === 'calm' && (p.crouching || p.prone) ? ['慢慢走，別靠太近', '從樹叢南邊走過去。也可以繞到他背後，按 [3] 拿刀解決他'] : SNEAK[m] ?? SNEAK.calm;
    },
    done: (w) => ['dead', 'calm', 'white'].includes(mood(foe(w))) && (foe(w)?.dead || near(w.player, AREAS.woods.door, 4)) },
  { id: 'fight', area: 'yard', list: '被發現了：躲在東西後面打倒他', at: (w) => (w.player.y < 20 ? doorAt(AREAS.woods) : briefing(w) ? foeAt(foe(w)) : null),
    say: (w) => (w.player.y < 20 ? ['過去了！', '下一個躲不掉。開門走進去，先看教練介紹'] : BRIEF[briefing(w)?.[0]] ?? FIGHT[mood(foe(w))] ?? FIGHT.calm),
    done: (w) => mood(foe(w)) === 'dead' },
  { id: 'loot', area: 'hut', list: '搜刮：三個箱子都搜一搜', at: (w) => (w.player.x > 33 && w.map.getBlock(...AREAS.yard.door) === B.DOOR ? doorAt(AREAS.yard) : nextBox(w)),
    say(w) {
      const p = w.player;
      const s = w.school;
      if (p.x > 33.5) return ['打倒他了', '旁邊的倉庫開了，進去搜東西。屍體也可以按 [F] 搜'];
      const left = s.boxes.length - s.opened.length;
      if (left > 0) return [`搜箱子（還有 ${left} 個）`, '按 [F] 打開，點 [左鍵] 把東西拿進背包。搜的時候會發出聲音'];
      return held(p, stops) < 1 ? ['繃帶還在醫療櫃裡', '拿起來，下一步要用'] : ['多拿幾樣', '值錢的東西帶回去可以賣給商人'];
    },
    done: (w) => w.school.opened.length >= w.school.boxes.length && held(w.player, stops) > 0 && held(w.player, (it) => ITEMS[it.id].cat === 'valuable') > 0 },
  { id: 'heal', area: 'hut', list: '治療：H', say: (w) => (w.player.using ? ['包紮中', '走路可以，開槍、跑步會中斷'] : ['你流血了（練習用的）', '不止血會一直掉血。按 [H] 用繃帶包起來']),
    done: (w) => w.school.hurt && !w.player.bleeding && !w.player.using },
  { id: 'leave', area: 'exit', list: '撤離：在綠色的圈裡站滿 8 秒', at: (w) => (w.player.x > 18.5 ? doorAt(AREAS.hut) : { id: EXIT, x: DEF.extracts[0].x, y: DEF.extracts[0].y, h: 2, r: 1.2 }),
    say: (w) => (w.player.extractT > 0 ? ['不要走出去', '站滿 8 秒，背包裡的東西就帶得回家'] : ['撤離點開了', '走進地上綠色的圈。真的地圖有好幾個，還有時間限制，看右上角']),
    done: (w) => Boolean(w.player.result?.extracted) },
];
const foeAt = (e) => (e ? { id: 'foe', x: e.x, y: e.y, h: 1.9, r: 0.5 } : null);
const doorAt = (a) => ({ id: `d${a.door}`, x: a.door[0] + 0.5, y: a.door[1] + 0.5, h: 2, r: 0.6 });
function nextBox(w) {
  const p = w.player;
  const far = (c) => Math.hypot(c.x - p.x, c.y - p.y);
  const c = boxes(w).filter((q) => !w.school.opened.includes(q.id)).sort((a, b) => far(a) - far(b))[0] ?? boxes(w).find((q) => q.items.some(stops));
  return c ? { id: c.id, x: c.x, y: c.y, h: 1.2, r: 0.6 } : null;
}
export const lessonOf = (w) => LESSONS[w.school.n] ?? null;
const KIT = () => ({ ...JSON.parse(JSON.stringify(FREE_KIT)), inv: [{ id: FREE_KIT.weapons[0].ammoId, n: SCHOOL.ammo }] });
export function buildSchool(seed) {
  const w = createWorld(seed, generateSchool(), { def: DEF, loadout: KIT() });
  w.school = { n: 0, hits: 0, lastHit: -99, loaded: false, foe: null, boxes: [], opened: [], hurt: false, brief: null, briefed: false, area: 'range', kit: KIT() };
  w.pals = [];
  w.targets = SCHOOL.targets.map(([x, y]) => addTarget(w, x, y, null));
  for (const c of w.containers) if (SCHOOL.loot[c.kind]) w.school.boxes.push(c.id);
  fill(w);
  const p = w.player;
  p.angle = p.pangle = 0;
  return w;
}
function fill(w) {
  for (const c of boxes(w)) Object.assign(c, { items: SCHOOL.loot[c.kind].map(([id, n]) => makeItem(w, id, n)), revealed: 0, searchT: 0 });
  w.school.opened = [];
}
function bring(w, area) {
  const s = w.school;
  const old = foe(w);
  if (old && !old.dead) {
    w.entities.splice(w.entities.indexOf(old), 1);
    w.byId.delete(old.id);
  }
  s.foe = null;
  const at = AREAS[area].foe;
  if (!at) return;
  const e = spawnEnemy(w, 'scav', ...at);
  const gun = makeItem(w, SCHOOL.foe.gun);
  gun.ammoId = Object.keys(AMMO).find((id) => AMMO[id].caliber === WEAPONS[gun.id].caliber && AMMO[id].tier === 1);
  gun.mag = WEAPONS[gun.id].mag;
  Object.assign(e, { weapons: [gun], armor: null, helmet: null, hp: SCHOOL.foe.hp, maxHp: SCHOOL.foe.hp, skill: 'weak', inv: [], guard: Boolean(AREAS[area].guard), stateT: 999 });
  s.foe = e.id;
}
function openExit(w) {
  w.raid.extracts[0].enabled = true;
}
function unlock(w, area) {
  const { door } = AREAS[area];
  if (door && w.map.getBlock(...door) === B.LOCKED) {
    w.map.setBlock(...door, B.DOOR);
    w.out.push({ type: 'notice', to: w.player.id, text: '做完了，下一扇門開了' });
  }
}
export function teach(w) {
  const s = w.school;
  const p = w.player;
  if (!s || p.dead) return 0;
  for (const t of w.targets) {
    if (t.lastHitTime > s.lastHit) {
      s.hits++;
      s.lastHit = t.lastHitTime;
    }
  }
  if (p.reloadT > 0) s.loaded = true;
  if (p.looting !== null && s.boxes.includes(p.looting) && !s.opened.includes(p.looting)) s.opened.push(p.looting);
  const now = lessonOf(w);
  if (!now) return 0;
  if (now.area === 'hut' && p.bleeding) p.hp = Math.max(p.hp, SCHOOL.floor);
  if (now.area !== 'exit' && !p.reloadT && ammoLeft(p) < SCHOOL.low) {
    p.inv.push(Object.assign(makeItem(w, s.kit.inv[0].id, SCHOOL.ammo), { n: SCHOOL.ammo }));
    w.out.push({ type: 'notice', to: p.id, text: '子彈快沒了：教練再給你一盒' });
  }
  const e = foe(w);
  if (now.id === 'fight' && p.y > 20.5 && mood(e) === 'calm') Object.assign(e, { look: Math.atan2(p.y - e.y, p.x - e.x), lookT: 1 });
  if (now.id === 'fight' && p.y > 20.5 && !s.briefed) {
    s.brief ??= 0;
    show(w, e);
  }
  if (now.id === 'heal' && p.bleeding && !p.using && held(p, stops) < 1) {
    p.inv.push(makeItem(w, 'med_bandage', 1));
    w.out.push({ type: 'notice', to: p.id, text: '繃帶沒了：教練再給你一個' });
  }
  if (!now.done(w)) return 0;
  s.n++;
  const next = lessonOf(w);
  if (!next) return 1;
  if (next.area !== now.area) {
    unlock(w, now.area);
    s.area = next.area;
    s.kit = dumpLoadout(p);
    bring(w, next.area);
  }
  if (next.id === 'heal' && !p.bleeding) {
    p.hp = Math.min(p.hp, SCHOOL.cut);
    p.bleeding = true;
  }
  if (next.id === 'heal') s.hurt = true;
  if (next.id === 'leave') openExit(w);
  return 1;
}
function ammoLeft(p) {
  const g = p.weapons.find(Boolean);
  const cal = g && WEAPONS[g.id].caliber;
  return !g ? Infinity : g.mag + held(p, (it) => AMMO[it.id]?.caliber === cal);
}
export function schoolAgain(w) {
  const s = w.school;
  const old = w.player;
  const [x, y, a] = AREAS[s.area].at;
  w.pals.push(old);
  removePlayer(w, old.id);
  for (const c of w.containers.filter((q) => q.entityId === old.id)) {
    w.containers.splice(w.containers.indexOf(c), 1);
    w.containerById.delete(c.id);
  }
  const p = addPlayer(w, { spawn: { x, y }, name: old.name, loadout: s.kit });
  p.color = old.color;
  p.angle = p.pangle = a;
  w.player = p;
  s.brief = null;
  s.n = Math.min(s.n, LESSONS.findIndex((q) => q.area === s.area));
  if (s.area === 'hut') fill(w);
  bring(w, s.area);
  return p;
}
export const needSchool = (profile) => !profile.school;
export const skipSchool = (profile) => void (profile.school ||= 'skip');
export function graduate(profile, w) {
  const p = w.player;
  if (!p.result?.extracted || profile.school === 'done') return [];
  profile.school = 'done';
  const box = { items: profile.stash, capacity: stashSlots(profile) };
  const got = [];
  for (const [id, most] of Object.values(SCHOOL.loot).flat()) {
    let n = Math.min(most, held(p, (it) => it.id === id), stashRoom(box, id));
    if (n <= 0) continue;
    got.push({ id, n });
    const max = ITEMS[id].stack ?? 1;
    for (const it of profile.stash) {
      if (it.id !== id || max < 2 || n <= 0) continue;
      const k = Math.min(n, max - it.n);
      it.n += k;
      n -= k;
    }
    while (n > 0) {
      const k = Math.min(n, max);
      profile.stash.push({ id, n: k });
      n -= k;
    }
  }
  return got;
}
const make = (tag, cls, text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
export class SchoolGuide {
  constructor(root, tip) {
    Object.assign(this, { root, tip, context: null, current: -1, hiddenByUser: false, sig: '', line: '', step: '', at: 0 });
  }
  toggle() {
    this.hiddenByUser = !this.hiddenByUser;
  }
  off() {
    if (!this.context) return;
    this.context = null;
    this.sig = this.line = '';
    this.root.hidden = this.tip.hidden = true;
  }
  update(w, visible) {
    if (!w?.school) return this.off();
    this.context = 'school';
    const n = (this.current = w.school.n);
    this.root.hidden = this.tip.hidden = !visible || n >= LESSONS.length;
    if (this.root.hidden) return;
    const sig = `${n}${this.hiddenByUser}${keysVer()}`;
    if (sig !== this.sig) {
      this.line = '';
      this.sig = sig;
      this.root.classList.toggle('mini', this.hiddenByUser);
      if (this.hiddenByUser) this.root.replaceChildren(make('div', 'foot', K('新手教學（按 O 顯示）')));
      else {
        const list = make('ol', '');
        list.append(...LESSONS.slice(n, n + 3).map((q, i) => make('li', i ? '' : 'now', K(q.list))));
        this.root.replaceChildren(make('div', 'title', `新手教學　${n}/${LESSONS.length}`), make('div', 'intro', '死了會從這一段重來，裝備不會掉。'), list, make('div', 'foot', K('O 藏起來')));
      }
    }
    const [title, text] = LESSONS[n].say(w);
    const step = `${n}${briefing(w)?.[0] ?? ''}`;
    if (`${title}|${text}` === this.line || (step === this.step && w.time - this.at < SCHOOL.keep)) return;
    Object.assign(this, { step, at: w.time });
    this.line = `${title}|${text}`;
    const say = make('div', 'say');
    say.append(...partsOf(capped(text)).map(([k, q]) => (k ? make('kbd', '', q) : q)));
    this.tip.replaceChildren(make('b', '', title), say);
  }
}
