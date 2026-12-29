// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { seededRandom } from '../audio/audioEngine.js';
export var InputManager = class {
  held = new Set();
  pressed = new Set();
  dragX = 0;
  dragY = 0;
  wheel = 0;
  dragging = !1;
  onFirstGesture = null;
  constructor(e) {
    (addEventListener(`keydown`, (e) => {
      (this.gesture(),
        ((e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLSelectElement ||
          e.target instanceof HTMLTextAreaElement) &&
          e.code !== `Escape`) ||
          ((e.code === `Space` || e.code.startsWith(`Arrow`)) && e.preventDefault(),
          e.repeat || this.pressed.add(e.code),
          this.held.add(e.code)));
    }),
      addEventListener(`keyup`, (e) => this.held.delete(e.code)),
      addEventListener(`blur`, () => this.clear()),
      addEventListener(`pointerdown`, () => this.gesture()),
      e.addEventListener(`pointerdown`, (t) => {
        ((this.dragging = !0), e.setPointerCapture(t.pointerId));
      }),
      e.addEventListener(`pointerup`, () => {
        this.dragging = !1;
      }),
      e.addEventListener(`pointercancel`, () => {
        this.dragging = !1;
      }),
      e.addEventListener(`pointermove`, (e) => {
        this.dragging && ((this.dragX += e.movementX), (this.dragY += e.movementY));
      }),
      e.addEventListener(
        `wheel`,
        (e) => {
          (e.preventDefault(), (this.wheel += Math.sign(e.deltaY)));
        },
        { passive: !1 },
      ));
  }
  gesture() {
    (this.onFirstGesture?.(), (this.onFirstGesture = null));
  }
  down(...e) {
    return +!!e.some((e) => this.held.has(e));
  }
  get forward() {
    return this.down(`KeyW`, `ArrowUp`);
  }
  get back() {
    return this.down(`KeyS`, `ArrowDown`);
  }
  get steer() {
    return this.down(`KeyA`, `ArrowLeft`) - this.down(`KeyD`, `ArrowRight`);
  }
  get handbrake() {
    return this.held.has(`Space`);
  }
  get run() {
    return this.down(`ShiftLeft`, `ShiftRight`) === 1;
  }
  press(e) {
    this.pressed.add(e);
  }
  take(e) {
    return this.pressed.delete(e);
  }
  endFrame() {
    (this.pressed.clear(), (this.dragX = this.dragY = this.wheel = 0));
  }
  clear() {
    (this.held.clear(), (this.dragging = !1), this.endFrame());
  }
};
export function y5(e) {
  return {
    get balance() {
      return e.money;
    },
    trySpend(t) {
      return !Number.isInteger(t) || t < 0 || t > e.money ? !1 : ((e.money -= t), !0);
    },
    add(t) {
      Number.isFinite(t) && t > 0 && (e.money += Math.round(t));
    },
  };
}
export function b5(e, t, n) {
  n && (e.ledger.unshift({ label: t, amount: n, at: Date.now() }), (e.ledger.length = Math.min(e.ledger.length, 40)));
}
export function canvasTexture(e, t, n, r) {
  let i = document.createElement(`canvas`);
  return ((i.width = e), (i.height = t), r(i.getContext(`2d`), e, t, seededRandom(n)), i);
}
export function S5(e, t = !0, n = !0) {
  let r = new CanvasTexture(e);
  return (t && (r.colorSpace = SRGBColorSpace), n && (r.wrapS = r.wrapT = RepeatWrapping), (r.anisotropy = 8), r);
}
export function C5(e, t, n, r, i, a, o = 2) {
  for (let s = 0; s < i; s++)
    ((e.fillStyle = a[Math.floor(r() * a.length)]), e.fillRect(r() * t, r() * n, 1 + r() * o, 1 + r() * o));
}
