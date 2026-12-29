// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { createSave } from '../world/layout.js';
import { validateSave } from '../economy/save.js';
import { _O, gO, hO } from '../render/dayNight.js';
export var SaveStore = class {
  db = null;
  chain = Promise.resolve();
  warning = ``;
  async load() {
    try {
      let e = indexedDB.open(hO, 1);
      ((e.onupgradeneeded = () => e.result.createObjectStore(gO)), (this.db = await _O(e)));
      let t = await _O(this.db.transaction(gO).objectStore(gO).get(`current`));
      if (t === void 0) return createSave();
      let n = validateSave(t);
      if (n.ok) return n.data;
      (await this.put(`backup-${Date.now()}`, t),
        (this.warning = `Your save could not be read (${n.reason}). A backup was kept and a new game started.`));
    } catch (e) {
      ((this.warning = `Browser storage is unavailable, so progress will not be kept after closing the game.`),
        console.warn(e));
    }
    return createSave();
  }
  put(e, t) {
    if (!this.db) return Promise.resolve();
    let n = this.db.transaction(gO, `readwrite`);
    return (
      n.objectStore(gO).put(t, e),
      new Promise((e, t) => {
        ((n.oncomplete = () => e()), (n.onerror = () => t(n.error)));
      })
    );
  }
  save(e) {
    let t = structuredClone(e);
    return (
      (this.chain = this.chain.then(() => this.put(`current`, t)).catch((e) => console.error(`Save failed`, e))),
      this.chain
    );
  }
};
