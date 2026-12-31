import { MEDS, REPAIR, REPAIR_MAX_LOSS, ITEMS, TTOOLS } from '../data/items.js';
import { toolBlock, applyTool } from './traintools.js';
import { findByUid, consumeOne } from './inventory.js';
import { PLAYER } from '../config.js';
import { inject } from './stims.js';
export const BLEED_RATE = 1 / 3;
export function startUse(world, p, uid) {
  const i = findByUid(p, uid);
  if (i < 0 || p.using) return false;
  const id = p.inv[i].id;
  const m = MEDS[id] ?? REPAIR[id] ?? TTOOLS[id];
  if (!m) return false;
  if (TTOOLS[id]) {
    const why = toolBlock(world, p, id);
    if (why) return notice(world, p, why);
  }
  if (REPAIR[id]) {
    const gear = p[m.target];
    const what = m.target === 'armor' ? '防彈衣' : '頭盔';
    if (!gear) return notice(world, p, `沒有穿戴${what}`);
    if (gear.dur >= gear.max) return notice(world, p, `${what}不需要修理`);
  }
  if (MEDS[id] && !healsHp(m)) {
    if (m.fixBone && !m.stopBleed && !p.fracture) return notice(world, p, '沒有骨折');
    if (m.stopBleed && !m.fixBone && !p.bleeding) return notice(world, p, '沒有流血');
  }
  p.using = { uid, id, t: 0, total: m.use };
  p.reloadT = 0;
  world.events.push({ type: 'useStart', id: p.id, item: p.inv[i].id });
  return true;
}
function notice(world, p, text) {
  world.events.push({ type: 'notice', id: p.id, text });
  return false;
}
function repairGear(world, p, r) {
  const gear = p[r.target];
  if (!gear || gear.dur >= gear.max) return false;
  const add = Math.min(r.amount, gear.max - gear.dur);
  gear.dur += add;
  gear.max = Math.max(1, gear.max - Math.max(1, Math.round(add * REPAIR_MAX_LOSS)));
  gear.dur = Math.min(gear.dur, gear.max);
  world.events.push({ type: 'repaired', id: p.id, item: gear.id, dur: gear.dur, max: gear.max });
  return true;
}
export function cancelUse(p) {
  p.using = null;
}
function healsHp(m) {
  return (m.heal ?? 0) + (m.regen ?? 0) > 0;
}
export function quickHealChoice(p) {
  const meds = p.inv.filter((s) => MEDS[s.id] && !MEDS[s.id].boost && !MEDS[s.id].stim);
  if (!meds.length) return null;
  const hpLost = p.maxHp - p.hp;
  if (p.bleeding && hpLost < 30) {
    const bandage = meds.find((s) => s.id === 'med_bandage') ?? meds.find((s) => MEDS[s.id].stopBleed && !healsHp(MEDS[s.id]));
    if (bandage) return bandage.uid;
  }
  if (!p.bleeding && p.fracture) {
    const splint = meds.find((s) => MEDS[s.id].fixBone);
    if (splint) return splint.uid;
  }
  if (hpLost < 1 && !p.bleeding) return null;
  const usable = meds.filter((s) => healsHp(MEDS[s.id]) || (p.bleeding && MEDS[s.id].stopBleed));
  if (!usable.length) return p.fracture ? meds.find((s) => MEDS[s.id].fixBone)?.uid ?? null : null;
  const score = (s) => {
    const m = MEDS[s.id];
    const heal = (m.heal ?? 0) + (m.regen ?? 0);
    const fit = -Math.abs(Math.min(heal, 100) - hpLost) - m.use * 2;
    return p.bleeding && !m.stopBleed ? fit - 1000 : fit;
  };
  return usable.reduce((a, b) => (score(b) > score(a) ? b : a)).uid;
}
export function updateMedical(world, p, dt) {
  if (p.using) {
    p.using.t += dt;
    if (p.using.t >= p.using.total) {
      const m = MEDS[p.using.id];
      const r = REPAIR[p.using.id];
      if (TTOOLS[p.using.id]) {
        if (findByUid(p, p.using.uid) >= 0 && applyTool(world, p, p.using.id)) consumeOne(p, p.using.uid);
        p.using = null;
      } else if (r) {
        const gear = p[r.target];
        if (gear && gear.dur < gear.max && findByUid(p, p.using.uid) >= 0 && consumeOne(p, p.using.uid)) repairGear(world, p, r);
        p.using = null;
      } else if (consumeOne(p, p.using.uid)) {
        if (m.stim) inject(world, p, p.using.id);
        else applyMed(world, p, m);
        world.events.push({ type: 'healed', id: p.id, item: p.using.id });
      }
      p.using = null;
    }
  }
  if (p.boost) {
    p.boost.t -= dt;
    if (p.boost.t <= 0) p.boost = null;
  }
  if (p.regen) {
    const k = Math.min(dt, p.regen.t);
    p.hp = Math.max(p.hp, Math.min(p.regen.cap ?? p.maxHp, p.maxHp, p.hp + p.regen.rate * k));
    p.regen.t -= dt;
    if (p.regen.t <= 0) p.regen = null;
  }
}
function applyMed(world, p, m) {
  if (m.heal) p.hp = Math.min(p.maxHp, p.hp + m.heal);
  if (m.stamina) {
    p.stamina = p.staminaMax ?? PLAYER.staminaMax;
    p.exhausted = false;
  }
  if (m.boost) p.boost = { t: m.boost.time, free: Boolean(m.boost.free), regen: m.boost.regen ?? 1 };
  if (m.regen) {
    const left = p.regen ? p.regen.rate * p.regen.t : 0;
    const cap = m.capHp && !(left > 0 && p.regen.cap === undefined) ? m.capHp : undefined;
    p.regen = { rate: (m.regen + left) / m.regenTime, t: m.regenTime, ...(cap ? { cap } : {}) };
  }
  if (m.stopBleed && p.bleeding) {
    p.bleeding = false;
    world.events.push({ type: 'bleedStop', id: p.id });
  }
  if (m.fixBone && p.fracture) {
    p.fracture = null;
    world.events.push({ type: 'boneFixed', id: p.id });
  }
}
export function medName(id) {
  return ITEMS[id]?.name ?? '';
}
