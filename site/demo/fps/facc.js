
import { ATTACHMENTS } from '../../src/data/items.js';
import { attEffects, attFits, weaponSlots } from '../../src/data/attachments.js';
import { GUNPLAY } from './fdata.js';
function filled(inst, share) {
  let all = 0;
  let got = 0;
  for (const slot of weaponSlots(inst.id)) {
    const k = share[slot];
    if (!k) continue;
    all += k;
    const id = inst.att?.[slot];
    if (id) got += k * (slot === 'sight' && !ATTACHMENTS[id].fx.aimRange && attFits(inst.id, 'att_scope') ? GUNPLAY.dotShare : 1);
  }
  return all > 0 ? got / all : 1;
}
export function accuracy(inst, def, { plain = false, pellets = def.pellets } = {}) {
  const G = GUNPLAY;
  const rare = G.raritySpread[def.rarity] ?? 1;
  const many = pellets > 1;
  let [hip, aim] = [def.spread, def.aimSpread];
  if (def.type !== 'sniper' && !plain) {
    const fx = attEffects(inst);
    const loose = (k, share) => k - (k - 1) * filled(inst, share);
    hip *= loose(many ? G.loose.pellet : G.loose.hip, G.share.hip) / fx.spread;
    aim *= loose(many ? G.loose.pellet : G.loose.aim, many ? G.share.hip : G.share.aim) / fx.aimSpread;
  }
  return { hip: hip * (many ? G.pellet : G.hip) * rare, aim: aim * (many ? G.pellet : G.aim) * rare };
}
export function best(inst, def) {
  if (def.type === 'sniper') return null;
  const fx = attEffects(inst);
  return accuracy({ id: inst.id }, { ...def, spread: def.spread / fx.spread, aimSpread: def.aimSpread / fx.aimSpread }, { plain: true });
}
