
import { clockReset, extractDefs, extractStatus, timeLeft } from '../../src/sim/raid.js';
import { BREAKER, breakerHint, sewerPowered } from '../../src/sim/power.js';
import { inSewer, zoneOf } from '../../src/sim/zones.js';
import { floorOf, streetPos } from './fstack.js';
import { nextPortal } from '../../src/sim/portals.js';
import { lightOf } from '../../src/sim/light.js';
import { EXTRACT_HOLD } from '../../src/data/raid.js';
import { containerName } from '../../src/sim/containers.js';
import { carries } from '../../src/sim/inventory.js';
import { throwableOf } from '../../src/sim/throwables.js';
import { OVERDOSE } from '../../src/sim/stims.js';
import { ITEMS, MEDS, RARITY, WEAPONS } from '../../src/data/items.js';
import { ENEMIES } from '../../src/data/enemies.js';
import { PLAYER } from '../../src/config.js';
import { InkMap } from './fmap.js';
import { bearing } from './fwatch.js';
import { gunOf, placeName, spreadOf } from './fsim.js';
import { roundText, stuckText, zombiePrompt, zombieToast } from './fzhud.js';
import { PAP } from '../../src/sim/stats.js';
import { ZM } from '../../src/sim/zombies.js';
import { HIT, LOW, RELOAD, SAY, SCHOOL } from './fdata.js';
import { PING_STYLE } from '../../src/render/pings.js';
import { pic } from './ficons.js';
import { K, keyOf, keysVer, pressed } from './fkeys.js';
const $ = (id) => document.getElementById(id);
const lockKeyName = (lock) => Object.values(ITEMS).find((d) => d.cat === 'key' && d.lock === lock)?.name ?? '鑰匙';
const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
export const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
export const THROW_KEYS = [['frag', 'frag', '手榴彈'], ['flash', 'flash', '閃光彈'], ['molotov', 'molotov', '汽油彈'], ['smoke', 'smoke', '煙霧彈'], ['decoy', 'flash', '誘餌娃娃']];
const SLOT_KEYS = ['slot1', 'slot2', 'slot3', 'quick4'];
const DIRS = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];
export function promptText(t, w) {
  if (!t) return '';
  if (t.kind[0] === 'z') return zombiePrompt(t, w);
  if (t.kind === 'door') return t.open ? K('F　關門（按住：慢慢關，沒有聲音）') : K('F　開門（按住：慢慢開，沒有聲音）');
  if (t.kind === 'locked' && t.lock === SCHOOL.lock) return '先把這一段做完，門就會開';
  if (t.kind === 'locked') return t.key ? K`F　開鎖（${ITEMS[t.key].name}；按住：慢慢開，沒有聲音）` : `鎖住了：要「${lockKeyName(t.lock)}」`;
  if (t.kind === 'generator') return t.started ? '發電機運轉中' : K('F　啟動發電機（很吵）');
  if (t.kind === 'container') return t.c.kind === 'stashbox' ? K('F　打開倉庫') : K`F　搜索 ${containerName(t.c)}`;
  if (t.kind === 'breaker') return t.on ? '電閘拉下來了（下水道有電）' : K('按住 F　拉電閘（3 秒，很大聲）');
  if (t.kind === 'portal' && t.locked) return t.key ? K`F　打開人孔蓋下去（${ITEMS[t.key].name}，用掉）` : `人孔蓋鎖住了：要「${lockKeyName(t.portal.lock)}」`;
  if (t.kind === 'portal') return K`F　${t.portal.zone === 0 ? '進入' : ''}${t.portal.label}${t.portal.kind === 'door' ? '（按住：慢慢開，沒有聲音）' : ''}`;
  if (t.kind === 'reloader') return K('F　裝彈台（用身上的火藥做子彈）');
  if (t.kind === 'trader') return K('F　和商人說話、交易');
  if (t.kind === 'bench') return K('F　工作檯（修理・改造・配件・做子彈・分解・升級）');
  if (t.kind === 'dummy') return K`F　換假人的防彈衣：現在 ${t.cls ? `${t.cls} 級` : '沒穿'}（Shift＋F 往回）`;
  if (t.kind === 'exit') return K('F　出發');
  if (t.kind === 'read') return t.what === 'maps' ? K('F　看地圖') : K('F　看牆上的筆記（基礎知識）');
  return '';
}
export function wayTo(w, p, e) {
  const from = zoneOf(w, p.x, p.y);
  const to = zoneOf(w, e.x, e.y);
  const [here, there] = [floorOf(w, p.x, p.y), floorOf(w, e.x, e.y)];
  if (here && there && here.stack === there.stack && here.f !== there.f) {
    const hop = nextPortal(w, from, to);
    if (hop) return { x: hop.ax - p.x, y: hop.ay - p.y };
  }
  if (from === to) return { x: e.x - p.x, y: e.y - p.y };
  const a = streetPos(w, p.x, p.y);
  const b = streetPos(w, e.x, e.y);
  return { x: b.x - a.x, y: b.y - a.y };
}
function manholeDist(w, p) {
  const a = streetPos(w, p.x, p.y);
  return Math.min(...w.portals.filter((q) => q.kind === 'manhole' && q.zone === 0).map((q) => Math.hypot(q.ax - a.x, q.ay - a.y)));
}
export function extractInfo(w, i) {
  const p = w.player;
  const e = extractDefs(w)[i];
  const s = extractStatus(w, i);
  const go = wayTo(w, p, e);
  const d = e.via === 'sewer' && !inSewer(w, p.x, p.y) ? `在下水道裡（人孔 ${Math.round(manholeDist(w, p))} m）` : `${Math.round(Math.hypot(go.x, go.y))} m`;
  const key = `要「${ITEMS[e.key]?.name ?? '鑰匙'}」`;
  let text = '';
  if (s.state === 'open') text = s.left !== null ? `${d}　剩 ${Math.ceil(s.left)} 秒` : e.type === 'key' ? `${d}（有鑰匙）` : d;
  else if (s.state === 'closed') text = e.type === 'random' ? '這一局沒開' : '今天沒有了';
  else if (e.type === 'train') text = `${clock(s.at - w.time)} 後${e.arrive ?? '進站'}`;
  else if (e.type === 'timed') text = `${clock(s.at - w.time)} 後直升機來`;
  else if (e.type === 'generator') text = s.state === 'soon' ? `暖機中 ${Math.ceil(s.left)} 秒` : '要先啟動發電機';
  else if (e.type === 'power') text = '要先到抽水站拉電閘';
  else if (e.type === 'key') text = carries(p, e.key) ? `${d}（有鑰匙）` : key;
  return { name: e.name, state: s.state, text };
}
export function toastOf(e, w) {
  if (w.horde && e.type[0] === 'z') return zombieToast(e, w);
  const def = (id) => extractDefs(w).find((q) => q.id === id);
  if (e.type === 'notice') return e.me ? [pressed(e.text), '', 1.8] : null;
  if (e.type === 'extractOpen') {
    const q = def(e.extract);
    if (e.kind === 'train') return [`${q?.name ?? '火車'}${q?.arrive ?? '進站'}了！停 60 秒`, 'good', 3];
    if (e.kind === 'generator') return ['流籠可以用了', 'good', 2.5];
    if (e.kind === 'timed') return [`直升機來了！${q?.name ?? ''}可以撤離`, 'good', 3];
  }
  if (e.type === 'powerOn') return [e.me ? '電閘拉下來了！下水道有電了，排水口開了' : '下水道來電了！排水口（E7）開了', 'good', 3.5];
  if (e.type === 'extractClose') return e.kind === 'train' ? [`${def(e.extract)?.name ?? '火車'}開走了`, '', 2] : e.kind === 'timed' ? ['直升機飛走了', '', 2.5] : null;
  if (e.type === 'hit') return e.mine && e.crit ? ['背刺！', 'warn', 1.2] : e.me && e.head ? ['頭部中彈', 'bad', 1.2] : null;
  if (e.type === 'throw' && !e.me && (e.kind === 'frag' || e.kind === 'molotov') && Math.hypot(e.x - w.player.x, e.y - w.player.y) < 22) return [e.kind === 'frag' ? '小心！有人丟手榴彈' : '小心！有人丟汽油彈', 'warn', 1.8];
  const who = () => w.byId.get(e.id)?.name ?? w.team?.find((m) => m.id === e.id)?.name ?? '隊友';
  if (w.horde && !w.pve && e.type === 'downed') return ['倒下了：自救中…（能力飲料都沒了）', 'warn', 3];
  if (w.horde && !w.pve && e.type === 'revived') return ['自救：你自己站起來了（能力飲料都沒了）', 'good', 3];
  if (e.type === 'downed') return e.me ? ['你倒地了！等隊友來扶', 'bad', 3] : [K`${who()}倒地了！快去扶他（按住 F）`, 'bad', 3];
  if (e.type === 'revived') return [e.me ? '隊友把你扶起來了' : `${who()}站起來了`, 'good', 2];
  if (e.type === 'join' && !e.me) return [`${e.name || '有人'}加入了`, '', 2.5];
  if (e.type === 'leave' && !e.me) return [`${who()}離開了`, '', 2.5];
  if (e.type === 'kill' && !e.me && w.pals?.some((q) => q.id === e.id)) return [`${who()}死了`, 'bad', 3];
  if (!e.me) return null;
  if (e.type === 'alerted') return [`你已被${ENEMIES[e.beast]?.name ?? '牠'}察覺！`, 'bad', 3];
  if (e.type === 'stimEnd') {
    const side = MEDS[e.item]?.side;
    return side ? [`${ITEMS[e.item].name}的藥效過了：${side.name} ${side.time} 秒`, 'warn', 2.5] : null;
  }
  return {
    bleedStart: [K('開始流血（按 H 治療）'), 'bad', 1.8], fracture: [e.limb === 'arm' ? '手骨折了！開槍會不準（用夾板治）' : '腳骨折了！不能跑（用夾板治）', 'warn', 2.2],
    boneFixed: ['骨折固定好了', 'good', 1.6], burnStart: ['身上著火了！', 'warn', 1.6], extinguish: ['火熄了', 'good', 1.4],
    armorBreak: [e.head ? '頭盔被打壞了！' : '防彈衣被打壞了！', 'warn', 2],
  }[e.type] ?? null;
}
export const lowOf = (p) => (p.dead ? 0 : p.hp / p.maxHp < LOW.quarter ? 2 : p.hp / p.maxHp < LOW.half ? 1 : 0);
export function ammoLine(p, cw) {
  if (!cw) return { mag: '', spare: '', name: '', rarity: '' };
  const { ammoId, mag } = cw.inst;
  const n = p.infiniteAmmo ? '∞' : p.inv.reduce((k, it) => k + (it.id === ammoId ? it.n : 0), 0);
  return { mag: String(mag), spare: `/ ${n}`, name: ITEMS[ammoId]?.name ?? '', rarity: ITEMS[ammoId]?.rarity ?? '' };
}
const MARKS = ['block', 'hit', 'head', 'kill'];
export function markOf(e) {
  if (!e.mine) return null;
  if (e.type === 'kill') return 'kill';
  if (e.type !== 'hit' || e.fire) return null;
  return e.bounced ? 'block' : e.head ? 'head' : 'hit';
}
export class Hud {
  constructor() {
    this.last = {};
    this.map = new InkMap($('map'));
    this.ticks = Array.from({ length: 24 }, (_, i) => {
      const el = make('i', i % 3 === 0 ? 'big' : '', i % 3 === 0 ? DIRS[i / 3] : String(i * 15));
      $('compass').append(el);
      return el;
    });
    this.pingEls = Array.from({ length: 3 }, () => {
      const el = make('i', 'ping', '◆');
      $('compass').append(el);
      return el;
    });
    this.pings = [];
    this.low = 0;
    this.reset(null);
  }
  reset(w) {
    this.last = {};
    $('range').textContent = '';
    this.feed = [];
    this.subs = [];
    this.toast = null;
    this.low = 0;
    this.markT = 0;
    this.markAge = 9;
    this.markOn = 'hit';
    this.hurtT = 0;
    this.hurtFrom = 0;
    if (!w) return;
    for (const id of ['map', 'time', 'exits']) $(id).hidden = Boolean(w.safehouse);
    $('cash').hidden = !w.safehouse;
    if (!w.safehouse) this.map.setWorld(w);
    this.exits = (w.safehouse ? [] : extractDefs(w)).map((e) => {
      const mark = make('i', 'exit', '▼');
      $('compass').append(mark);
      return { e, mark, row: make('div') };
    });
    $('exits').replaceChildren(...this.exits.map((x) => x.row));
    for (const m of $('compass').querySelectorAll('.exit')) if (!this.exits.some((x) => x.mark === m)) m.remove();
  }
  set(key, v, fn) {
    if (this.last[key] === v) return;
    this.last[key] = v;
    fn(v);
  }
  text(id, v) {
    this.set(id, v, () => ($(id).textContent = v));
  }
  say(text, kind = '', t = 1.8) {
    this.toast = { text, kind, t };
  }
  onEvent(e, w) {
    const p = w.player;
    const s = toastOf(e, w);
    if (s) this.say(...s);
    if (e.type === 'alerted' && e.me) {
      this.hurtT = 1;
      this.hurtFrom = null;
    }
    const mark = markOf(e);
    if (mark && (this.markT <= 0 || MARKS.indexOf(mark) >= MARKS.indexOf(this.markOn))) {
      this.markOn = mark;
      this.markAge = 0;
      this.markT = this.markLen = HIT.mark[mark];
      $('mark').className = mark;
    }
    if (e.type === 'hurt') {
      this.hurtFrom = e.from;
      this.hurtT = 1;
    } else if (e.type === 'kill' && e.mine) {
      this.feed.unshift({ t: 6, s: `${e.head ? '爆頭！' : ''}打倒${e.name}${e.gun ? `　${WEAPONS[e.gun].name}` : ''}　${Math.round(e.dist)} 公尺` });
    } else if (e.type === 'kill' && !e.me && w.pals?.some((q) => q.id === e.by)) {
      this.feed.unshift({ t: 5, s: `${w.byId.get(e.by).name}${e.head ? '爆頭' : ''}打倒${e.name}${e.gun ? `　${WEAPONS[e.gun].name}` : ''}` });
    } else if (e.type === 'say' && e.text && Math.hypot(e.x - p.x, e.y - p.y) <= SAY.text) {
      const who = w.byId.get(e.id)?.name ?? '';
      this.caption(e.id, `${who}（${bearing(Math.atan2(e.y - p.y, e.x - p.x) - this.yaw)}）：${e.text}`);
    }
  }
  caption(id, s, t = 2.4) {
    this.subs = [...this.subs.filter((q) => q.id !== id), { id, t, s }].slice(-3);
  }
  range(w) {
    const e = w.targets?.[0];
    if (!e || w.time - e.lastHitTime > 1.6) return '';
    return `${e.armor ? `${e.armor.cls} 級防彈衣` : '沒有防彈衣'}　傷害 ${Math.round(e.recentDmg * 10) / 10}　距離 ${Math.round(Math.hypot(e.x - w.player.x, e.y - w.player.y))} 公尺`;
  }
  update(w, v) {
    const p = w.player;
    this.yaw = v.yaw;
    const { dt } = v;
    const show = (id, on) => this.set(`show_${id}`, Boolean(on), (q) => ($(id).hidden = !q));
    const gap = Math.max(3, ((Math.tan((spreadOf(w, p) * Math.PI) / 360) / Math.tan((v.fov * Math.PI) / 360)) * innerWidth) / 2);
    $('cross').style.setProperty('--gap', `${gap.toFixed(1)}px`);
    show('cross', (p.aim <= 0.6 || RELOAD.pair.includes(v.item?.id)) && !p.dead && v.item?.kind === 'gun');
    show('dot', !p.dead && v.item?.kind !== 'gun');
    show('scope', v.scoped);
    this.markT -= dt;
    this.markAge += dt;
    $('mark').style.opacity = this.markT <= 0 ? 0 : Math.min(1, (this.markT / this.markLen) * 2);
    if (this.markT > 0) $('mark').style.transform = `scale(${(1 + HIT.pop * Math.exp(-this.markAge * 26)).toFixed(3)})`;
    this.hurtT = Math.max(0, this.hurtT - dt);
    $('hurt').style.opacity = Math.max(this.hurtT * 0.7, p.dead ? 0.8 : (1 - p.hp / p.maxHp) * 0.45);
    show('arrow', this.hurtT > 0 && this.hurtFrom !== null);
    if (this.hurtT > 0) $('arrow').style.transform = `rotate(${this.hurtFrom - v.yaw}rad)`;
    const blind = p.blind?.t > 0 ? Math.min(1, p.blind.t / Math.min(1.5, p.blind.max)) : 0;
    this.set('blind', blind.toFixed(2), (q) => ($('blind').style.opacity = q));
    const low = lowOf(p);
    if (low > this.low && !w.safehouse && !p.downed && !p.dead) this.say(low === 2 ? K('生命危險！快治療（H）') : '生命低於一半！', 'bad', 2.2);
    this.low = low;
    show('crit', low === 2);
    this.text('hp', String(Math.ceil(p.hp)));
    this.text('pose', [p.prone ? '趴' : p.crouching ? '蹲' : '', p.lamp === false && !w.safehouse ? '燈關著' : ''].filter(Boolean).join('　'));
    $('hpbar').style.width = `${(p.hp / p.maxHp) * 100}%`;
    $('stbar').style.width = `${Math.min(100, (p.stamina / (p.staminaMax ?? PLAYER.staminaMax)) * 100)}%`;
    const worn = [p.helmet, p.armor].filter(Boolean).map((it) => `${ITEMS[it.id].name} ${Math.ceil(it.dur)}/${Math.round(it.max)}`);
    this.text('worn', worn.join('\n'));
    const bone = [p.fracture?.leg ? '腳骨折（不能跑）' : '', p.fracture?.arm ? '手骨折（開槍不準）' : ''].filter(Boolean).join('、');
    const ill = [p.bleeding ? K('流血中　按 H 治療') : '', bone && `${bone}　用夾板治療`, p.burn ? '著火了' : ''].filter(Boolean);
    this.text('ill', ill.join('\n'));
    const good = (p.stims ?? []).map((s) => `${ITEMS[s.id]?.name ?? ''} ${Math.ceil(s.t)} 秒`);
    const bad = (p.sides ?? []).map((s) => `${s.id === 'overdose' ? OVERDOSE.name : MEDS[s.id]?.side?.name ?? ''} ${Math.ceil(s.t)} 秒`);
    this.text('stimgood', good.join('\n'));
    this.text('stimbad', bad.join('\n'));
    const cw = gunOf(p);
    const held = p.slot === 2 ? p.melee : p.weapons[p.slot];
    this.set('gun', held ? `${held.id}|${held.pap ?? 0}` : '', (v) => {
      const [id, pap] = v.split('|');
      $('gun').textContent = id ? `${ITEMS[id].name}${PAP[pap - 1]?.name ?? ''}` : '空手';
      $('gun').style.color = id ? PAP[pap - 1]?.color ?? RARITY[ITEMS[id].rarity].color : '';
    });
    const { mag, spare, name, rarity } = ammoLine(p, cw);
    this.text('mag', mag);
    this.set('dry', mag === '0', (q) => $('mag').classList.toggle('dry', q));
    this.text('all', spare);
    this.text('loading', cw && p.reloadT > 0 ? (p.press ? K('壓子彈中　R 停') : '換彈中') : '');
    this.set('ammoid', `${name}|${rarity}`, () => {
      $('ammoid').textContent = name;
      $('ammoid').style.color = rarity ? RARITY[rarity].color : '';
    });
    this.set('slots', [p.weapons[0]?.id, p.weapons[1]?.id, p.melee?.id, p.weapons[2]?.id, p.slot, keysVer()].join(), () => {
      $('slots').replaceChildren(...[p.weapons[0], p.weapons[1], p.melee, ...(p.weapons[2] ? [p.weapons[2]] : [])].map((it, i) => make('i', `${i === p.slot ? 'on' : ''}${it ? '' : ' none'}`, `${keyOf(SLOT_KEYS[i])} ${it ? ITEMS[it.id].name : ['主武器', '副武器', '近戰'][i]}`)));
    });
    const bombs = THROW_KEYS.map(([k, key, name]) => [keyOf(key), name, p.inv.reduce((n, it) => n + (throwableOf({ inv: [it] }, k) ? it.n : 0), 0)]).filter(([, , n]) => n);
    this.text('bombs', bombs.map(([key, name, n]) => `${key} ${name} ${n}`).join('　'));
    const quick = v.quick.map((id, i) => [id, i, id ? p.inv.reduce((n, it) => n + (it.id === id ? it.n : 0), 0) : 0]).filter(([id, i, n]) => id && n && !(i === 0 && p.weapons[2]));
    this.set('quick', `${quick.join('|')}|${keysVer()}`, () => {
      $('quick').replaceChildren(...quick.map(([id, i, n]) => {
        const box = make('span', `r-${ITEMS[id].rarity}`);
        box.append(make('b', '', keyOf(`quick${i + 4}`)), pic(id, ITEMS[id].name) ?? '', make('em', '', String(n)));
        return box;
      }));
    });
    const inside = p.extractT > 0 && !p.dead ? extractDefs(w).find((e) => e.id === p.extractId) : null;
    const job = inside ? [`撤離中　${inside.name}`, p.extractT / EXTRACT_HOLD, 'out'] : p.using ? [`使用 ${ITEMS[p.using.id].name}`, p.using.t / p.using.total, ''] : p.zrepairT > 0 ? ['釘木板', p.zrepairT / ZM.repairTime, ''] : w.raid?.pullId === p.id && w.raid.pull > 0 ? ['拉電閘', w.raid.pull / BREAKER.time, ''] : p.downed?.self ? ['自救中…　還可以用手槍開槍', p.downed.revive ?? 0, 'out'] : v.ease ? [v.ease.text, v.ease.k, ''] : null;
    show('job', job);
    if (job) {
      this.text('jobname', job[0]);
      $('jobbar').style.width = `${Math.min(100, job[1] * 100)}%`;
      this.set('jobkind', job[2], (q) => ($('job').className = q));
    }
    if (w.safehouse) {
      this.text('cash', `${(v.money ?? 0).toLocaleString()} 元`);
      this.text('range', this.range(w));
    } else this.raid(w);
    if (w.test) this.text('range', this.range(w));
    this.ruler((((v.yaw * 180) / Math.PI + 90) % 360 + 360) % 360, p, w);
    this.text('place', placeName(w));
    const age = (list) => {
      for (const s of list) s.t -= dt;
      return list.filter((s) => s.t > 0);
    };
    this.feed = age(this.feed).slice(0, 5);
    this.subs = age(this.subs);
    this.text('feed', this.feed.map((f) => f.s).join('\n'));
    this.text('subs', this.subs.map((s) => s.s).join('\n'));
    if (this.toast && (this.toast.t -= dt) <= 0) this.toast = null;
    this.text('toast', this.toast?.text ?? '');
    this.set('toastkind', this.toast?.kind ?? '', (q) => ($('toast').className = q));
    this.text('hint', p.dead ? '' : (w.horde && stuckText(p)) || promptText(v.target, w));
    this.set('hintlow', v.target?.kind === 'dummy', (q) => $('hint').classList.toggle('low', q));
  }
  raid(w) {
    if (w.horde) {
      this.text('time', roundText(w));
      return this.map.draw(w, this.pings);
    }
    if (w.test) {
      const on = [w.test.god && '無敵', w.test.ammo && '子彈無限', w.test.see && '全亮'].filter(Boolean).join('、');
      this.text('time', K`測試房間　P 打開面板${on ? `\n${on}` : ''}`);
      return this.map.draw(w, this.pings);
    }
    if (w.school) {
      this.text('time', '新手教學　沒有時間限制');
      return this.map.draw(w, this.pings);
    }
    const left = Math.ceil(timeLeft(w));
    if (w.zones) this.sewer(w, left);
    this.text('time', `剩餘 ${clock(left)}`);
    this.set('low', left <= 180, (q) => $('time').classList.toggle('low', q));
    this.set('warn5', left <= 300, (q) => q && left > 0 && this.say('剩下 5 分鐘', 'warn', 2.5));
    this.set('warn1', left <= 60, (q) => q && left > 0 && this.say('剩下 1 分鐘！', 'bad', 2.5));
    if (w.tick % 15 === 0 || this.last.exits === undefined) {
      this.last.exits = w.tick;
      this.exits.forEach((x, i) => {
        const q = extractInfo(w, i);
        x.state = q.state;
        x.row.className = q.state;
        x.row.replaceChildren(make('b', '', q.name), make('span', '', q.text));
      });
    }
    this.map.draw(w, this.pings);
  }
  sewer(w, left) {
    const p = w.player;
    const alive = !p.dead && !p.result;
    const unlit = alive && inSewer(w, p.x, p.y) && !sewerPowered(w);
    const dark = unlit && lightOf(p) === 'dark';
    const fresh = unlit && this.last.unlit !== true;
    const reset = clockReset(w);
    const note = reset && this.last.sewerClock !== true && w.time - w.raid.clockAt < 3 && alive
      ? `${inSewer(w, p.x, p.y) ? '進了下水道' : '有人進了下水道'}：這一局的時間重新計算，還有 ${clock(left)}（一局只算一次）` : '';
    this.set('sewerClock', reset, (q) => q && note && !fresh && this.say(note, 'good', 4));
    this.set('sewerDark', dark, (q) => q && !fresh && this.say('下水道太暗了：拿裝了戰術燈的槍、頭盔裝頭燈，或戴夜視儀才看得清楚', 'warn', 4));
    this.set('unlit', unlit, (q) => q && this.say(`${note ? `${note}\n` : ''}${dark ? '下水道太暗了，要有燈或夜視儀。' : ''}排水口沒有電：要先到抽水站拉電閘（在下水道的${breakerHint(w)}）`, 'warn', 5.5));
  }
  ruler(deg, p, w) {
    const put = (el, a, k = 1) => {
      const d = ((a - deg + 540) % 360) - 180;
      el.style.transform = `translateX(calc(${(d * 3.6).toFixed(1)}px - 50%))`;
      el.style.opacity = Math.max(0, 1 - (Math.abs(d) / 62) ** 2) * k;
    };
    this.ticks.forEach((el, i) => put(el, i * 15));
    for (const x of this.exits) {
      const on = x.state === 'open' || x.state === 'soon';
      const go = wayTo(w, p, x.e);
      put(x.mark, (Math.atan2(go.y, go.x) * 180) / Math.PI + 90 + 360, on ? 1 : 0);
      x.mark.classList.toggle('soon', x.state === 'soon');
    }
    this.pingEls.forEach((el, i) => {
      const q = this.pings[i];
      this.set(`ping${i}`, q?.k ?? '', (k) => (el.style.color = PING_STYLE[k]?.color ?? ''));
      put(el, q ? (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI + 90 + 360 : 0, q ? 1 : 0);
    });
    this.text('deg', String(Math.round(deg) % 360));
  }
}
