import { CIRCLE_R } from './tiles.js';
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
export function resolveCircle(map, e, r) {
  const minX = Math.floor(e.x - r);
  const maxX = Math.floor(e.x + r);
  const minY = Math.floor(e.y - r);
  const maxY = Math.floor(e.y + r);
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      if (!map.isSolid(tx, ty)) continue;
      const cr = CIRCLE_R[map.getBlock(tx, ty)];
      if (cr > 0) {
        const dx = e.x - (tx + 0.5);
        const dy = e.y - (ty + 0.5);
        const rr = r + cr;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr) continue;
        const d = Math.sqrt(d2);
        if (d > 1e-9) {
          e.x += (dx / d) * (rr - d);
          e.y += (dy / d) * (rr - d);
        } else {
          e.x += rr;
        }
        continue;
      }
      const cx = clamp(e.x, tx, tx + 1);
      const cy = clamp(e.y, ty, ty + 1);
      const dx = e.x - cx;
      const dy = e.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      if (d2 > 1e-12) {
        const d = Math.sqrt(d2);
        const push = r - d;
        e.x += (dx / d) * push;
        e.y += (dy / d) * push;
      } else {
        const left = e.x - tx;
        const right = tx + 1 - e.x;
        const up = e.y - ty;
        const down = ty + 1 - e.y;
        const m = Math.min(left, right, up, down);
        if (m === left) e.x = tx - r;
        else if (m === right) e.x = tx + 1 + r;
        else if (m === up) e.y = ty - r;
        else e.y = ty + 1 + r;
      }
    }
  }
}
export function moveCircle(map, e, dx, dy, r) {
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / (r * 0.5)));
  const sx = dx / steps;
  const sy = dy / steps;
  for (let i = 0; i < steps; i++) {
    e.x += sx;
    settle(map, e, r);
    e.y += sy;
    settle(map, e, r);
  }
}
function settle(map, e, r) {
  for (let k = 0; k < 4; k++) {
    const x = e.x;
    const y = e.y;
    resolveCircle(map, e, r);
    if (e.x === x && e.y === y) return;
  }
}
export function circleOverlapsTile(x, y, r, tx, ty) {
  const dx = x - clamp(x, tx, tx + 1);
  const dy = y - clamp(y, ty, ty + 1);
  return dx * dx + dy * dy < r * r;
}
