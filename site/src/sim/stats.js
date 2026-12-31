import { WEAPONS, MELEE, GEAR } from '../data/items.js';
import { affixValue } from '../data/affixes.js';
import { ATT_SLOTS, attEffects } from '../data/attachments.js';
const cache = new WeakMap();
const hasAtt = (inst) => Boolean(inst.att) && ATT_SLOTS.some((s) => inst.att[s]);
function cached(inst, build) {
  const key = `${(inst.aff ?? []).map((a) => a.k + a.t).join(',')}|${inst.att ? ATT_SLOTS.map((s) => inst.att[s] ?? '').join(',') : ''}|${papLevel(inst)}`;
  const c = cache.get(inst);
  if (c && c.key === key) return c.def;
  const def = build();
  cache.set(inst, { key, def });
  return def;
}
export function weaponStats(inst) {
  const base = WEAPONS[inst.id];
  if ((!inst.aff || !inst.aff.length) && !hasAtt(inst) && !papLevel(inst)) return base;
  return cached(inst, () => papStats(inst, base, () => {
    const v = (k) => affixValue(inst, k) / 100;
    const fx = attEffects(inst);
    const more = (p) => (p > 0 ? Math.max(1, Math.round(base.mag * p)) : 0);
    return {
      ...base,
      recoil: base.recoil * (1 - v('steady')) * fx.recoil,
      spread: base.spread * (1 - v('accurate')) * fx.spread,
      aimSpread: base.aimSpread * (1 - v('accurate')) * fx.aimSpread,
      reload: base.reload * (1 - v('quick')) * fx.reload,
      mag: base.mag + more(v('extended')) + more(fx.magPct / 100),
      damage: base.damage * (1 + v('heavy')) * fx.damage,
      noise: base.noise * (1 - v('quiet')) * fx.noise,
      hsBonus: v('deadeye'),
      sup: fx.sup,
      laser: fx.laser,
      aimMoveMul: fx.aimMove,
      aimRangeMul: fx.aimRange,
      viewMul: fx.view,
      coneMul: fx.cone,
      noticedMul: fx.noticed,
    };
  }));
}
export const PAP = [
  { damage: 2, mag: 1.5, pen: 2, pierce: 1, rpm: 1, reload: 1, name: '（強化）', ammoBox: 2, wall: 3 },
  { damage: 3, mag: 2, pen: 3, pierce: 2, rpm: 1.2, reload: 0.75, name: '（強化 II）', color: '#ff7a3a', ammoBox: 3, wall: 4 },
];
export function papLevel(v) {
  const x = v && typeof v === 'object' ? v.pap : v;
  return x === true ? 1 : Number.isInteger(x) ? Math.max(0, Math.min(PAP.length, x)) : 0;
}
export function papOf(v) {
  const lv = papLevel(v);
  return lv ? PAP[lv - 1] : null;
}
export function papText(level) {
  const k = PAP[level - 1];
  if (!k) return '';
  const out = [`傷害 ×${k.damage}`, `彈匣和備彈 ×${k.mag}`, `穿甲 +${k.pen}`];
  if (k.rpm !== 1) out.push(`射速 +${Math.round((k.rpm - 1) * 100)}%`);
  if (k.reload !== 1) out.push(`換彈快 ${Math.round((1 - k.reload) * 100)}%`);
  out.push(`會穿透的槍多穿 ${k.pierce} 隻`);
  return out.join('、');
}
function papStats(inst, base, build) {
  const s = build();
  const k = papOf(inst);
  if (!k) return s;
  return {
    ...s,
    damage: s.damage * k.damage,
    direct: base.direct ? base.direct * k.damage : base.direct,
    mag: Math.ceil(s.mag * k.mag),
    rpm: s.rpm * k.rpm,
    reload: s.reload * k.reload,
    penBonus: (base.penBonus ?? 0) + k.pen,
    pierce: base.pierce ? base.pierce + k.pierce : base.pierce,
    name: base.name + k.name,
    rarity: 'legendary',
    papColor: k.color,
  };
}
export function meleeStats(inst) {
  const base = MELEE[inst.id];
  if (!inst.aff || !inst.aff.length) return base;
  return cached(inst, () => {
    const v = (k) => affixValue(inst, k) / 100;
    const fast = (1 - v('swift')) * (1 - v('t_light'));
    const t = (k) => affixValue(inst, k);
    return {
      ...base,
      damage: base.damage * (1 + v('sharp')) * (1 + v('t_sharp')),
      windup: base.windup * fast,
      recover: base.recover * fast,
      bleed: Math.min(1, base.bleed * (1 + v('bleeder'))),
      reach: base.reach + t('t_long'),
      arc: base.arc + t('t_wide'),
      cleave: (base.cleave ?? 1) + (t('t_wide') ? 1 : 0),
      knock: (base.knock ?? 0) + t('t_weight'),
      weight: t('t_weight') > 0,
      burn: Math.min(1, (base.burn ?? 0) + v('t_oil')),
      slow: Math.max(base.slow ?? 0, t('t_hook')),
      sneak: t('t_assassin') || base.sneak,
    };
  });
}
export function armorSpeedMul(armor) {
  const mul = GEAR[armor.id].speedMul ?? 1;
  return 1 - (1 - mul) * (1 - affixValue(armor, 'light') / 100);
}
export function wearMul(gear) {
  return 1 - affixValue(gear, 'sturdy') / 100;
}
export function bleedMul(gear) {
  return 1 - affixValue(gear, 'padded') / 100;
}
