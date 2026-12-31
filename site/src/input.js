import { VIEW_W, VIEW_H } from './config.js';
import { emptyInput } from './sim/world.js';
const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyE', 'KeyR', 'KeyQ', 'KeyH', 'KeyT',
  'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Space', 'Tab', 'F3', 'Backquote', 'KeyG', 'KeyV', 'KeyX', 'KeyF', 'KeyZ', 'KeyI', 'KeyB', 'KeyM',
]);
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
const WHEEL_DELAY = 0.22;
const WHEEL_DEAD = 10;
export const WHEEL_DIRS = ['warn', 'help', 'ask', 'loot'];
const SCROLL_STEP = 50;
const SCROLL_GAP = 0.09;
export function nextSlot(cur, dir, has) {
  for (let k = 1; k <= 3; k++) {
    const s = (((cur + dir * k) % 3) + 3) % 3;
    if (has(s)) return s;
  }
  return -1;
}
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.active = false;
    this.uiOpen = false;
    this.uiBlocksInteract = false;
    this.holdFire = false;
    this.sensitivity = 1;
    this.locked = false;
    this.onLockChange = null;
    this.keep = null;
    this.lockFails = 0;
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === this.canvas;
      if (was && !this.locked) this.keep = { x: this.mouse.x, y: this.mouse.y };
      if (!was && this.locked) {
        this.lockFails = 0;
        if (this.keep) {
          this.mouse.x = this.keep.x;
          this.mouse.y = this.keep.y;
          this.mouse.inside = true;
          this.keep = null;
        }
      }
      if (this.onLockChange) this.onLockChange(this.locked);
    });
    document.addEventListener('pointerlockerror', () => {
      this.lockFails++;
      this.keep = null;
    });
    this.down = new Set();
    this.pressed = new Set();
    this.buttons = 0;
    this.mouse = { x: VIEW_W / 2, y: VIEW_H / 2, inside: false };
    this.pingHold = null;
    this.scrollAcc = 0;
    this.scrollSteps = 0;
    this.scrollAt = 0;
    window.addEventListener('keydown', (e) => {
      if (this.active && GAME_KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => {
      this.down.clear();
      this.buttons = 0;
      this.pingHold = null;
    });
    window.addEventListener('mousemove', (e) => {
      this.buttons = e.buttons;
      if (this.pingHold && !this.pingHold.up && (e.buttons & 4) === 0) this.pingHold = null;
      if (this.locked) this.moveLocked(e);
      else if (!this.active || !this.keep) this.updateMouse(e);
    });
    window.addEventListener(
      'mousedown',
      (e) => {
        this.buttons = e.buttons;
        if (!this.active || this.uiOpen) return;
        e.preventDefault();
        if (!this.locked && !this.keep) this.updateMouse(e);
        if (e.button === 0) this.pressed.add('Mouse0');
        if (e.button === 1 && !this.pingHold) this.pingHold = { t0: performance.now(), x: this.mouse.x, y: this.mouse.y, dx: 0, dy: 0, up: false };
      },
      true,
    );
    window.addEventListener('mouseup', (e) => {
      this.buttons = e.buttons;
      if (e.button === 1 && this.pingHold && !this.pingHold.up) Object.assign(this.pingHold, { up: true, upAt: performance.now() });
    });
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener(
      'wheel',
      (e) => {
        if (!this.active || this.uiOpen || e.ctrlKey) return;
        e.preventDefault();
        if (this.pingHold && !this.pingHold.up) return;
        const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 300 : e.deltaY;
        if (!Number.isFinite(dy) || dy === 0) return;
        if (Math.sign(dy) !== Math.sign(this.scrollAcc)) this.scrollAcc = 0;
        this.scrollAcc += dy;
        const now = performance.now() / 1000;
        if (Math.abs(this.scrollAcc) < SCROLL_STEP || now - this.scrollAt < SCROLL_GAP) return;
        this.scrollAt = now;
        this.scrollSteps = Math.max(-3, Math.min(3, this.scrollSteps + Math.sign(this.scrollAcc)));
        this.scrollAcc = 0;
      },
      { passive: false },
    );
    document.documentElement.addEventListener('mouseleave', () => {
      this.mouse.inside = false;
    });
  }
  moveLocked(e) {
    const r = this.canvas.getBoundingClientRect();
    if (Math.abs(e.movementX) > r.width / 2 || Math.abs(e.movementY) > r.height / 2) return;
    const k = (this.sensitivity * VIEW_W) / r.width;
    if (this.wheelOpen()) {
      this.pingHold.dx = clamp(this.pingHold.dx + e.movementX * k, -60, 60);
      this.pingHold.dy = clamp(this.pingHold.dy + e.movementY * k, -60, 60);
      return;
    }
    this.mouse.x = clamp(this.mouse.x + e.movementX * k, 0, VIEW_W - 1);
    this.mouse.y = clamp(this.mouse.y + e.movementY * k, 0, VIEW_H - 1);
    this.mouse.inside = true;
  }
  get lockUsable() {
    return Boolean(this.canvas.requestPointerLock) && this.lockFails < 2;
  }
  requestLock(restore = true) {
    if (!restore) this.keep = null;
    if (this.locked || !this.canvas.requestPointerLock) return;
    try {
      const r = this.canvas.requestPointerLock();
      if (r && r.catch) r.catch(() => {});
    } catch {
    }
  }
  releaseLock() {
    if (this.locked) document.exitPointerLock();
  }
  consume(code) {
    this.pressed.delete(code);
  }
  updateMouse(e) {
    const r = this.canvas.getBoundingClientRect();
    this.mouse.x = clamp(((e.clientX - r.left) * VIEW_W) / r.width, 0, VIEW_W - 1);
    this.mouse.y = clamp(((e.clientY - r.top) * VIEW_H) / r.height, 0, VIEW_H - 1);
    this.mouse.inside = true;
  }
  releaseAll() {
    this.down.clear();
    this.pressed.clear();
    this.buttons = 0;
    this.pingHold = null;
    this.scrollAcc = 0;
    this.scrollSteps = 0;
  }
  wheelOpen() {
    const h = this.pingHold;
    return Boolean(h) && !h.up && (performance.now() - h.t0) / 1000 >= WHEEL_DELAY;
  }
  wheelChoice() {
    const h = this.pingHold;
    if (!h) return 'spot';
    const dx = this.locked ? h.dx : this.mouse.x - h.x;
    const dy = this.locked ? h.dy : this.mouse.y - h.y;
    if (Math.hypot(dx, dy) < WHEEL_DEAD) return 'spot';
    const a = Math.atan2(dy, dx);
    return WHEEL_DIRS[((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4];
  }
  pingWheel() {
    return this.wheelOpen() ? { x: this.pingHold.x, y: this.pingHold.y, sel: this.wheelChoice() } : null;
  }
  takePressed() {
    const p = this.pressed;
    this.pressed = new Set();
    return p;
  }
  suppressFireUntilRelease() {
    this.holdFire = true;
    this.pressed.delete('Mouse0');
  }
  command(renderer, pressed, currentSlot, has = () => true) {
    const d = this.down;
    const cmd = emptyInput();
    if (this.holdFire && (this.buttons & 3) === 0) this.holdFire = false;
    const mouseOk = !this.uiOpen && !this.holdFire;
    cmd.moveX = (d.has('KeyD') ? 1 : 0) - (d.has('KeyA') ? 1 : 0);
    cmd.moveY = (d.has('KeyS') ? 1 : 0) - (d.has('KeyW') ? 1 : 0);
    cmd.sprint = d.has('ShiftLeft') || d.has('ShiftRight');
    cmd.aiming = mouseOk && (this.buttons & 2) !== 0;
    cmd.fireHeld = mouseOk && (this.buttons & 1) !== 0;
    cmd.firePressed = mouseOk && pressed.has('Mouse0');
    cmd.crouchPressed = pressed.has('KeyC');
    cmd.interactPressed = !this.uiBlocksInteract && pressed.has('KeyE');
    cmd.interactHeld = !this.uiBlocksInteract && d.has('KeyE');
    cmd.reloadPressed = pressed.has('KeyR');
    cmd.ammoPressed = pressed.has('KeyT');
    cmd.healPressed = pressed.has('KeyH');
    cmd.placePressed = !this.uiOpen && pressed.has('KeyB');
    cmd.maskPressed = !this.uiOpen && pressed.has('KeyM');
    const h = this.pingHold;
    if (h && !Number.isFinite(h.wx)) {
      const m = renderer.screenToWorld(h.x, h.y);
      h.wx = m.x;
      h.wy = m.y;
    }
    if (h && h.up) {
      const quick = (h.upAt - h.t0) / 1000 < WHEEL_DELAY;
      if (!this.uiOpen) cmd.ping = { k: quick ? 'spot' : this.wheelChoice(), x: h.wx, y: h.wy };
      this.pingHold = null;
    }
    if (pressed.has('Digit1')) cmd.slot = 0;
    else if (pressed.has('Digit2')) cmd.slot = 1;
    else if (pressed.has('Digit3')) cmd.slot = 2;
    else if (pressed.has('KeyQ')) cmd.slot = currentSlot === 0 ? 1 : 0;
    else if (this.scrollSteps !== 0 && !this.uiOpen) {
      const s = nextSlot(currentSlot, Math.sign(this.scrollSteps), has);
      if (s >= 0 && s !== currentSlot) cmd.slot = s;
    }
    this.scrollSteps = 0;
    cmd.quick = -1;
    for (let k = 0; k < 5; k++) if (pressed.has(`Digit${k + 4}`)) cmd.quick = k;
    if (!this.uiOpen) {
      if (pressed.has('KeyG')) cmd.throw = 'frag';
      else if (pressed.has('KeyF')) cmd.throw = 'smoke';
      else if (pressed.has('KeyV')) cmd.throw = 'flash';
      else if (pressed.has('KeyX')) cmd.throw = 'molotov';
      else if (pressed.has('KeyZ')) cmd.throw = 'decoy';
    }
    if (!this.uiOpen) {
      const m = renderer.screenToWorld(this.mouse.x, this.mouse.y);
      cmd.aimX = m.x;
      cmd.aimY = m.y;
    }
    return cmd;
  }
}
