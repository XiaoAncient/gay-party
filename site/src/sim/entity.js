
export function combatant(fields) {
  return {
    vx: 0,
    vy: 0,
    dead: false,
    slot: 0,
    fireCd: 0,
    reloadT: 0,
    bloom: 0,
    aimError: 0,
    armor: null,
    helmet: null,
    melee: null,
    swing: null,
    lastHitBy: -1,
    lastHitTime: -1,
    lastHitFrom: null,
    recentDmg: 0,
    recentT: -1,
    deathAngle: 0,
    gibbed: false,
    stepAcc: 0,
    blindT: 0,
    ...fields,
  };
}
export function sameTeam(world, a, b) {
  if (!a || !b || a.kind !== 'player' || b.kind !== 'player') return false;
  if (a === b || world.coop) return true;
  return a.team !== null && a.team !== undefined && a.team === b.team;
}
export function hasTeam(world, p) {
  return Boolean(world.coop) || (p && p.team !== null && p.team !== undefined);
}
export function addEntity(world, e) {
  e.id = world.nextId++;
  e.px = e.x;
  e.py = e.y;
  e.pangle = e.angle;
  world.entities.push(e);
  world.byId.set(e.id, e);
  return e;
}
