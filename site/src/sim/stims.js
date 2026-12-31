import { MEDS } from '../data/items.js';
import { PLAYER } from '../config.js';
import { dealDamage } from './combat.js';
export const OVERDOSE = { n: 3, time: 20, dps: 1, name: '打太多針' };
const OVERDOSE_DEF = { name: '打太多針', rarity: 'common' };
export function isNeedle(id) {
  return typeof id === 'string' && Object.hasOwn(MEDS, id) && Boolean(MEDS[id].stim);
}
export function stimMul(e, key) {
  let v = 1;
  for (const s of e.stims ?? []) v *= MEDS[s.id]?.stim?.[key] ?? 1;
  for (const s of e.sides ?? []) v *= MEDS[s.id]?.side?.[key] ?? 1;
  return v;
}
export function hasStim(e, flag) {
  for (const s of e.stims ?? []) if (MEDS[s.id]?.stim?.[flag]) return true;
  return false;
}
export function inject(world, e, id) {
  const m = isNeedle(id) ? MEDS[id] : null;
  if (!m || e.dead) return false;
  e.stims ??= [];
  e.sides ??= [];
  const cur = e.stims.find((s) => s.id === id);
  if (cur) {
    cur.t = m.stim.time;
    cur.n = (cur.n ?? 1) + 1;
  } else e.stims.push({ id, t: m.stim.time, n: 1 });
  if (m.heal) e.hp = Math.min(e.maxHp, e.hp + m.heal);
  if (m.stamina && e.kind === 'player') {
    e.stamina = staminaCap(e);
    e.exhausted = false;
  }
  if (m.stim.noBleed && e.bleeding) {
    e.bleeding = false;
    world.events.push({ type: 'bleedStop', id: e.id });
  }
  if (e.stims.length >= OVERDOSE.n) {
    const od = e.sides.find((s) => s.id === 'overdose');
    if (od) od.t = OVERDOSE.time;
    else e.sides.push({ id: 'overdose', t: OVERDOSE.time, tick: 0 });
    if (e.kind === 'player') world.events.push({ type: 'notice', id: e.id, text: `打太多針了：${OVERDOSE.time} 秒內每秒扣 ${OVERDOSE.dps} 生命` });
  }
  return true;
}
export function staminaCap(p) {
  return (p.staminaMax ?? PLAYER.staminaMax) * stimMul(p, 'staminaMax');
}
export function updateStims(world, e, dt) {
  if (!e.stims?.length && !e.sides?.length) return;
  if (e.dead) {
    e.stims = [];
    e.sides = [];
    return;
  }
  for (let i = e.stims.length - 1; i >= 0; i--) {
    const s = e.stims[i];
    const m = MEDS[s.id];
    if (m.stim.regen && !e.downed) e.hp = Math.min(e.maxHp, e.hp + m.stim.regen * Math.min(dt, s.t));
    s.t -= dt;
    if (s.t > 0) continue;
    e.stims.splice(i, 1);
    if (m.side) startSide(world, e, s.id, m.side, s.n ?? 1);
  }
  for (let i = e.sides.length - 1; i >= 0; i--) {
    const s = e.sides[i];
    if (s.id === 'overdose') {
      s.tick = (s.tick ?? 0) + dt;
      while (s.tick >= 1 && !e.dead) {
        s.tick -= 1;
        dealDamage(world, e, OVERDOSE.dps, { id: -7, kind: 'env', name: OVERDOSE.name, x: e.x, y: e.y, overdose: true }, OVERDOSE_DEF, { bleed: 0 });
      }
      if (e.dead) return;
    }
    s.t -= dt;
    if (s.t <= 0) e.sides.splice(i, 1);
  }
}
function startSide(world, e, id, side, n = 1) {
  const cur = e.sides.find((s) => s.id === id);
  if (cur) cur.t += side.time * n;
  else e.sides.push({ id, t: side.time * n });
  if (side.maxHp) {
    e.maxHp = Math.max(30, e.maxHp - side.maxHp * n);
    e.hp = Math.min(e.hp, e.maxHp);
  }
  if (e.kind === 'player') world.events.push({ type: 'stimEnd', id: e.id, item: id });
}
const MUL_NAMES = [['dmg', '受到的傷害'], ['speed', '移動速度'], ['spread', '開槍散佈'], ['reload', '換彈時間'], ['view', '看得到的範圍'], ['staminaRegen', '體力回復'], ['staminaMax', '體力上限']];
const pct = (v) => `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`;
export function stimText(m) {
  const s = m.stim;
  const f = m.side;
  const now = [m.heal ? `回復 ${m.heal} 生命` : '', m.stamina ? '體力回滿' : '', s.noBleed ? '止血' : ''].filter(Boolean);
  const eff = [
    s.regen ? `每秒回 ${s.regen} 生命` : '',
    s.noBleed ? '不會流血' : '',
    s.bone ? '骨折沒有影響（腳斷了也能跑、手斷了不會抖）' : '',
    s.free ? '跑不會累' : '',
    s.undying ? '生命不會掉到 1 以下（不會死、不會倒地）' : '',
    ...MUL_NAMES.filter(([k]) => s[k] !== undefined).map(([k, name]) => `${name} ${pct(s[k])}`),
  ].filter(Boolean);
  const bad = f ? [...MUL_NAMES.filter(([k]) => f[k] !== undefined).map(([k, name]) => `${name} ${pct(f[k])}`), f.maxHp ? `這一局剩下的時間生命上限 −${f.maxHp}` : ''].filter(Boolean) : [];
  return {
    now: now.length ? `打下去：${now.join('、')}` : '',
    effect: `${s.time} 秒內：${eff.join('、')}`,
    side: f ? `副作用（效果結束後 ${f.time} 秒，「${f.name}」）：${bad.join('、')}` : '',
  };
}
export const INJECT_TIME = 0.5;
export const NPC_STIMS = {
  merc: [{ id: 'med_regen', at: 0.5 }],
  elite: [{ id: 'med_regen', at: 0.55 }, { id: 'med_guard', at: 0.3 }],
  boss: [{ id: 'med_guard', at: 0.6 }, { id: 'med_regen', at: 0.35 }],
};
const NPC_PLAN = { merc: 'merc', elite: 'elite', boss: 'boss', foreman: 'boss', commander: 'boss', sniper: 'merc', sniperboss: 'boss' };
export function npcInject(world, e, dt) {
  if (e.injectT > 0) {
    e.injectT -= dt;
    if (e.injectT <= 0) inject(world, e, e.injectId);
    return true;
  }
  const plan = NPC_STIMS[NPC_PLAN[e.type]];
  if (!plan || (e.state !== 'combat' && e.state !== 'chase')) return false;
  const next = plan[e.injected ?? 0];
  if (!next || e.hp > e.maxHp * next.at) return false;
  e.injected = (e.injected ?? 0) + 1;
  e.injectId = next.id;
  e.injectT = INJECT_TIME;
  world.events.push({ type: 'inject', id: e.id, x: e.x, y: e.y });
  return true;
}
