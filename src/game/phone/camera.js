// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { sE } from './phoneShell.js';
export var PhoneCamera = class {
  host;
  view = document.createElement(`canvas`);
  photos = (function () {
    try {
      let e = JSON.parse(localStorage.getItem(sE) ?? `[]`);
      return Array.isArray(e) ? e.filter((e) => typeof e == `string` && e.startsWith(`data:image/jpeg`)) : [];
    } catch {
      return [];
    }
  })();
  shoot = !1;
  shown = !1;
  last = 0;
  count = 0;
  constructor(e) {
    ((this.host = e), (this.view.width = 640), (this.view.height = 480), (this.view.className = `viewfinder`));
  }
  get list() {
    return this.photos;
  }
  save() {
    try {
      localStorage.setItem(sE, JSON.stringify(this.photos));
    } catch {
      this.host.toast(`Photo storage is full or unavailable.`);
    }
  }
  remove(e) {
    (this.photos.splice(e, 1), this.save());
  }
  afterRender(e) {
    if (!(this.shown && this.view.isConnected && this.view.offsetParent !== null) && !this.shoot) return;
    let t = performance.now();
    if (!this.shoot && t - this.last < 80) return;
    this.last = t;
    let n = this.view.getContext(`2d`),
      r = Math.min(e.width, (e.height * 4) / 3),
      i = (r * 3) / 4;
    (n.drawImage(e, (e.width - r) / 2, (e.height - i) / 2, r, i, 0, 0, 640, 480),
      this.shoot &&
        ((this.shoot = !1),
        this.photos.unshift(this.view.toDataURL(`image/jpeg`, 0.8)),
        (this.photos.length = Math.min(this.photos.length, 8)),
        this.save(),
        this.count++,
        this.host.toast(`Photo saved.`)));
  }
  signature() {
    return `${this.count}|${this.photos.length}`;
  }
  render() {
    this.shown = !0;
    let e = this.photos[0];
    return `<div class="page app cam"><div class="slot"></div><p class="centre">Move the camera with the mouse or C.</p>
      <div class="shutterbar">${e ? `<button class="thumb" data-a="open" data-v="photos" aria-label="Photos"><img alt="" src="${e}"></button>` : `<span></span>`}
      <button class="shutter" data-a="shoot" aria-label="Take photo"></button><span></span></div></div>`;
  }
  mounted(e) {
    e.querySelector(`.slot`)?.append(this.view);
  }
  action(e) {
    e === `shoot` && (this.shoot = !0);
  }
};
