import { ATTACHMENTS } from '../data/items.js';
import { currentWeapon } from './combat.js';
export function helmetAtt(p, slot) {
  const id = p?.helmet?.att?.[slot];
  return id && Object.hasOwn(ATTACHMENTS, id) ? ATTACHMENTS[id] : null;
}
export function lightOf(p) {
  if (!p) return 'dark';
  if (helmetAtt(p, 'nvg')) return 'nvg';
  if (helmetAtt(p, 'lamp')) return 'lamp';
  const cw = p.weapons ? currentWeapon(p) : null;
  return (cw?.def.viewMul ?? 1) > 1 ? 'lamp' : 'dark';
}
export function lampFx(p) {
  const cw = p?.weapons ? currentWeapon(p) : null;
  if (!helmetAtt(p, 'lamp') && (cw?.def.viewMul ?? 1) <= 1) return null;
  const fx = lightFx(p);
  return { view: fx.view, cone: fx.cone };
}
export function lightFx(p) {
  const cw = p?.weapons ? currentWeapon(p) : null;
  const lamp = helmetAtt(p, 'lamp')?.fx ?? {};
  return {
    view: Math.max(cw?.def.viewMul ?? 1, lamp.view ?? 1),
    cone: Math.max(cw?.def.coneMul ?? 1, lamp.cone ?? 1),
    noticed: Math.max(cw?.def.noticedMul ?? 1, lamp.noticed ?? 1),
  };
}
