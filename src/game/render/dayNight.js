// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { qualityPreset, qualityState } from './qualityPresets.js';
import {
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { Ex, Tx, wx } from '../audio/audioEngine.js';
import { runFrameHooks } from './frameHooks.js';
import { SKY_FRAGMENT, SKY_KEYS, MOON_DIRECTION } from './skyShader.js';
export var DayNightSky = class {
  scene;
  time = 16.4;
  dayMinutes = 24;
  night = 0;
  overcast = 0;
  flash = 0;
  envOvercast = 0;
  sunDir = new Vector3(0, 1, 0);
  uniforms = {
    uSunDir: { value: new Vector3(0, 1, 0) },
    uZenith: { value: new Color() },
    uHorizon: { value: new Color() },
    uSunColor: { value: new Color() },
    uTime: { value: 0 },
    uNight: { value: 0 },
    uCloud: { value: 0.5 },
    uDisc: { value: 1 },
    uMoonDir: { value: new Vector3(...MOON_DIRECTION).normalize() },
  };
  sun = new DirectionalLight(0xffffff, 3);
  hemi = new HemisphereLight(0xbfd8ff, 7036748, 1);
  dome;
  envScene = new Scene();
  pmrem;
  envTarget = null;
  envTime = -99;
  shadowExtent = 70;
  constructor(e, t) {
    this.scene = e;
    let n = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
      fragmentShader: SKY_FRAGMENT,
      side: 1,
      depthWrite: !1,
    });
    ((this.dome = new Mesh(new SphereGeometry(1e3, 32, 16), n)),
      (this.dome.frustumCulled = !1),
      (this.dome.renderOrder = -10),
      e.add(this.dome),
      this.envScene.add(new Mesh(this.dome.geometry, n)),
      (this.pmrem = new PMREMGenerator(t)),
      (this.sun.castShadow = !0),
      (this.sun.shadow.bias = -3e-4),
      (this.sun.shadow.normalBias = 0.045),
      this.setShadowQuality(2048),
      e.add(this.sun, this.sun.target, this.hemi),
      (e.fog = new FogExp2(0xbfd8ee, 3e-4)));
  }
  setShadowQuality(e) {
    if (((this.sun.castShadow = e > 0), e <= 0)) return;
    (this.sun.shadow.mapSize.set(e, e), this.sun.shadow.map?.dispose(), (this.sun.shadow.map = null));
    let t = this.sun.shadow.camera;
    ((t.left = t.bottom = -this.shadowExtent),
      (t.right = t.top = this.shadowExtent),
      (t.near = 1),
      (t.far = 500),
      t.updateProjectionMatrix());
  }
  update(e, t, n) {
    // Keep the shadow budget in sync with the active preset when Game.applySettings
    // only knows the low/medium/high mapping (ultra needs a 4096 map).
    let wantedShadow = qualityPreset(qualityState.name).shadowSize;
    if (wantedShadow > 0 && this.sun.shadow.mapSize.x !== wantedShadow) this.setShadowQuality(wantedShadow);
    else if (wantedShadow === 0 && this.sun.castShadow) this.sun.castShadow = false;
    this.dayMinutes > 0 && (this.time = (this.time + (e * 24) / (this.dayMinutes * 60)) % 24);
    let r = ((this.time - 6) / 12) * Math.PI,
      i = Math.sin(r) * 1.05;
    this.sunDir
      .set(Math.cos(r) * Math.cos(i), Math.sin(i), Math.max(0, Math.sin(r)) * Math.cos(i) * 0.85 + 0.12)
      .normalize();
    let a = Math.sin(i),
      o = 0;
    for (; o < SKY_KEYS.length - 2 && a > SKY_KEYS[o + 1].e;) o++;
    let s = SKY_KEYS[o],
      c = SKY_KEYS[o + 1],
      l = wx((a - s.e) / (c.e - s.e), 0, 1),
      u = (e, t, n) => n.set(e).lerp(new Color(t), l),
      d = this.uniforms;
    (u(s.zenith, c.zenith, d.uZenith.value),
      u(s.horizon, c.horizon, d.uHorizon.value),
      u(s.sun, c.sun, d.uSunColor.value),
      (this.night = 1 - Ex(-0.08, 0.14, a)));
    let f = this.overcast;
    for (let e of [d.uZenith.value, d.uHorizon.value, d.uSunColor.value]) {
      let t = e.r * 0.3 + e.g * 0.5 + e.b * 0.2;
      e.lerp(new Color(t * 0.72, t * 0.76, t * 0.83), f * 0.85);
    }
    ((d.uCloud.value = Tx(0.5, 0.06, f)),
      (d.uNight.value = this.night),
      (d.uTime.value += e),
      d.uSunDir.value.copy(this.sunDir));
    let p = a < -0.02,
      m = p ? new Vector3(...MOON_DIRECTION).normalize() : this.sunDir;
    (this.sun.color.copy(p ? new Color(`#9db4e4`) : d.uSunColor.value),
      (this.sun.intensity = (p ? 1.0 * Ex(-0.02, -0.16, a) : Tx(s.light, c.light, l)) * (1 - 0.72 * f)));
    let h = (this.shadowExtent * 2) / this.sun.shadow.mapSize.x,
      g = Math.round(n.x / h) * h,
      _ = Math.round(n.z / h) * h;
    (this.sun.target.position.set(g, n.y, _),
      this.sun.position.set(g, n.y, _).addScaledVector(m, 200),
      (this.hemi.intensity = Tx(s.hemi, c.hemi, l) * (1 - 0.08 * f) + this.flash * 2.6 + this.night * 0.34),
      this.hemi.color.copy(d.uZenith.value).lerp(new Color(`#bdd6ff`), 0.64),
      this.hemi.groundColor.copy(new Color(`#6b5b5c`)).lerp(new Color(`#2c303b`), this.night));
    let v = this.scene.fog;
    if (
      (v.color.copy(d.uHorizon.value).lerp(d.uZenith.value, 0.18),
      (v.density = Tx(3.2e-4, 0.0028, f) + this.night * 0.00022),
      this.dome.position.copy(t.position),
      Math.abs(this.time - this.envTime) > 0.25 || Math.abs(f - this.envOvercast) > 0.2)
    ) {
      ((this.envOvercast = f), (this.envTime = this.time));
      let e = this.envTarget;
      ((d.uDisc.value = 0),
        (this.envTarget = this.pmrem.fromScene(this.envScene, 0, 0.1, 2e3)),
        (d.uDisc.value = 1),
        (this.scene.environment = this.envTarget.texture),
        e?.dispose());
    }
    this.scene.environmentIntensity = Tx(0.88, 0.58, this.night);
    runFrameHooks({ camera: t, focus: n, night: this.night, sunDir: this.sunDir, time: this.time, overcast: f, sky: this });
  }
};
export var hO = `bayside-island-garage`;
export var gO = `save`;
export function _O(e) {
  return new Promise((t, n) => {
    ((e.onsuccess = () => t(e.result)), (e.onerror = () => n(e.error)));
  });
}
