// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { PerspectiveCamera, Vector3 } from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { e5, t5, wx } from '../audio/audioEngine.js';
import { mC } from '../garage/garageUi.js';
export var ChaseCamera = class {
  camera = new PerspectiveCamera(62, 1, 0.15, 6e3);
  yaw = 0;
  orbit = 0;
  pitch = 0.24;
  zoom = 1;
  idle = 9;
  distance = 7.4;
  look = new Vector3();
  snapNext = !0;
  snap(e) {
    ((this.yaw = e), (this.orbit = 0), (this.snapNext = !0));
  }
  update(e, t, n, r, i, a, o, s, c, l) {
    if (
      (t.dragging &&
        (t.dragX || t.dragY) &&
        ((this.orbit -= t.dragX * 0.005),
        (this.pitch = wx(this.pitch + t.dragY * 0.003, -0.02, 0.95)),
        (this.idle = 0)),
      (this.idle += e),
      t.wheel && (this.zoom = wx(this.zoom + t.wheel * 0.08, 0.7, 1.8)),
      o)
    )
      ((this.yaw += this.orbit), (this.orbit = 0));
    else {
      this.idle > 1.6 && Math.abs(i) > 1.5 && (this.orbit = t5(this.orbit) * (1 - e5(2.2, e)));
      let t = i < -3 ? r + Math.PI : r;
      this.yaw += t5(t - this.yaw) * (this.snapNext ? 1 : e5(4.2, e));
    }
    let u = this.yaw + this.orbit,
      d = wx(Math.abs(i) / 60, 0, 1),
      f = (o ? 3.6 : mC[a] * (1 + d * 0.18)) * this.zoom;
    s && (f = Math.min(f, o ? 3.6 : 6.8));
    let p = n.clone();
    ((p.y += o ? 1.45 : 1.25 + a * 0.15),
      this.snapNext ? this.look.copy(p) : this.look.lerp(p, e5(o ? 14 : 22, e)),
      this.look.distanceTo(p) > 0.9 && this.look.sub(p).setLength(0.9).add(p));
    let m = new Vector3(-Math.sin(u) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(u) * Math.cos(this.pitch)),
      h = c.castRay(
        new RAPIER.Ray(this.look, m),
        f + 0.3,
        !0,
        RAPIER.QueryFilterFlags.EXCLUDE_SENSORS |
          RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC |
          RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC,
        void 0,
        void 0,
        l ?? void 0,
      ),
      g = h ? Math.max(0.9, h.timeOfImpact - 0.3) : f;
    (this.snapNext || g < this.distance ? (this.distance = g) : (this.distance += (g - this.distance) * e5(3, e)),
      this.camera.position.copy(this.look).addScaledVector(m, this.distance),
      this.camera.lookAt(this.look));
    let _ = 60 + d * 16;
    ((this.camera.fov += (_ - this.camera.fov) * e5(3, e)), this.camera.updateProjectionMatrix(), (this.snapNext = !1));
  }
  showcase(e, t, n, r, i) {
    (t.dragging ? (r.value -= t.dragX * 0.006) : (r.value += e * 0.12),
      (this.zoom = wx(this.zoom + t.wheel * 0.08, 0.7, 1.4)));
    let a = 7.2 * this.zoom,
      o = new Vector3(n.x + Math.sin(r.value) * a, n.y + 2.1, n.z + Math.cos(r.value) * a);
    (this.camera.position.lerp(o, e5(6, e)), (this.camera.fov = 48));
    let s = new Vector3(Math.cos(r.value), 0, -Math.sin(r.value));
    (this.camera.lookAt(n.x + s.x * i, n.y + 0.6, n.z + s.z * i),
      this.camera.updateProjectionMatrix(),
      (this.snapNext = !0));
  }
};
