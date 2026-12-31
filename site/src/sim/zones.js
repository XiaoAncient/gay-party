
export function zoneOf(world, x, y) {
  const g = world.zoneGrid;
  if (!g) return 0;
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= world.map.w || ty >= world.map.h) return 0;
  return g[ty * world.map.w + tx];
}
export function outsidePos(world, x, y) {
  const z = zoneOf(world, x, y);
  if (!z) return { x, y };
  const a = world.zones[z - 1].anchor;
  return { x: a.x, y: a.y };
}
export function buildZoneGrid(map, zones) {
  if (!zones || !zones.length) return null;
  const g = new Uint8Array(map.w * map.h);
  zones.forEach((z, i) => {
    for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) g[y * map.w + x] = i + 1;
  });
  return g;
}
export function inSewer(world, x, y) {
  const z = zoneOf(world, x, y);
  return z > 0 && world.zones[z - 1]?.building === 'sewer';
}
