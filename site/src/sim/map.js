import { B, F, SOLID, OPAQUE } from './tiles.js';
export class GameMap {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.floor = new Uint8Array(w * h).fill(F.GRASS);
    this.block = new Uint8Array(w * h).fill(B.NONE);
    this.changes = [];
    this.miniChanges = [];
    this.trackChanges = false;
    this.rev = 0;
  }
  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  getFloor(x, y) {
    return this.inBounds(x, y) ? this.floor[y * this.w + x] : F.GRASS;
  }
  getBlock(x, y) {
    return this.inBounds(x, y) ? this.block[y * this.w + x] : B.WALL;
  }
  setFloor(x, y, f) {
    if (this.inBounds(x, y)) this.floor[y * this.w + x] = f;
  }
  setBlock(x, y, b) {
    if (!this.inBounds(x, y)) return;
    const i = y * this.w + x;
    if (this.block[i] === b) return;
    this.block[i] = b;
    this.rev++;
    if (this.trackChanges) {
      this.changes.push(i);
      if (this.miniChanges.length < 4096) this.miniChanges.push(i);
    }
  }
  isSolid(x, y) {
    return !this.inBounds(x, y) || SOLID[this.block[y * this.w + x]] === 1;
  }
  isOpaque(x, y) {
    return !this.inBounds(x, y) || OPAQUE[this.block[y * this.w + x]] === 1;
  }
  maskAt(mask, x, y) {
    return !this.inBounds(x, y) || mask[this.block[y * this.w + x]] === 1;
  }
}
