// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  BoxGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Quaternion,
  TorusGeometry,
  Float32BufferAttribute,
  Vector2,
  Vector3,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { loadModelPieces } from '../assets/modelPack.js';
import { loadTexture } from '../assets/textures.js';
import { a5, seededRandom } from '../audio/audioEngine.js';
import { mergeGeometries } from '../core/geometry.js';
import { C5, S5, canvasTexture } from '../core/input.js';
import { ROAD_GRID_NODES, h7, o7, p7 } from './layout.js';
import { MeshBatcher, l9 } from '../core/meshBatch.js';
import { T9, _9, aS, eS, f9, g9, h9, iS, m9, nS, oS, p9, rS, tS, v9, w9 } from './buildingKit.js';
import { Garage } from './garageBuilding.js';
import { xC } from '../traffic/laneNetwork.js';
import { bT, vT, yT } from '../ui/mapDrawing.js';
import { vA } from '../vehicles/vehiclePhysics.js';
import { EA, TA } from '../render/water.js';
import { TerrainStreamer, ej, tj, vj, yj } from './terrain.js';
import { surfaceTextures, tiled } from '../render/surfaceTextures.js';
import { onFrame } from '../render/frameHooks.js';
export async function buildWorld(e, t, n, r) {
  let i = () => new Promise((e) => setTimeout(e, 16)),
    a = new vA(),
    o = (function () {
      let e = (e) => new MeshStandardMaterial({ vertexColors: !0, ...e }),
        sm = surfaceTextures(),
        t = (t, n, r) => {
          let i = (function (e, t) {
            let n = seededRandom(t + 99),
              r = canvasTexture(512, 512, t, (e) => {
                ((e.fillStyle = `#000`), e.fillRect(0, 0, 512, 512));
              }),
              i = r.getContext(`2d`);
            return {
              map: S5(
                canvasTexture(512, 512, t, (t, r, a, o) => {
                  const base = e === `glass` ? `#8298a8` : e === `modern` ? `#e7e2d8` : `#efe9dd`;
                  (t.fillStyle = base), t.fillRect(0, 0, r, a);
                  if (e !== `glass`) {
                    C5(t, r, a, o, 6500, [`rgba(0,0,0,0.05)`, `rgba(255,255,255,0.24)`, `rgba(120,100,70,0.04)`]);
                    for (let s = 0; s < 14; s++) {
                      let x = o() * r, w = 2 + o() * 10, h = a * (0.35 + o() * 0.6), g = t.createLinearGradient(0, 0, 0, h);
                      (g.addColorStop(0, `rgba(60,55,45,${0.03 + o() * 0.04})`), g.addColorStop(1, `rgba(60,55,45,0)`), (t.fillStyle = g), t.fillRect(x, 0, w, h));
                    }
                    t.fillStyle = `rgba(20,18,16,0.10)`;
                    for (let f = 0; f < 4; f++) t.fillRect(0, f * 128 + 9, r, 5);
                  }
                  for (let row = 0; row < 4; row++)
                    for (let col = 0; col < 4; col++) {
                      let s = col * 128, c = row * 128, l = s + 34.56, u = c + 23.04, d = 58.88, f = 79.36;
                      (e === `modern` && ((l = s + 10.24), (d = 107.52), (u = c + 25.6), (f = 71.68)),
                        e === `glass` && ((l = s + 4), (u = c + 6), (d = 120), (f = 106)));
                      // cast shadow and reveal
                      (t.fillStyle = `rgba(18,20,24,0.25)`), t.fillRect(l - 7, u - 5, d + 14, f + 15);
                      if (e === `classic`) {
                        (t.fillStyle = `#d8d0c2`), t.fillRect(l - 11, u - 14, d + 22, f + 26);
                        (t.fillStyle = `rgba(30,26,20,0.16)`), t.fillRect(l - 11, u + f + 8, d + 22, 4);
                      }
                      (t.fillStyle = e === `modern` ? `#33373c` : `#454a50`), t.fillRect(l - 4, u - 4, d + 8, f + 8);
                      let p = t.createLinearGradient(l, u, l + d, u + f);
                      (p.addColorStop(0, e === `glass` ? `#24607c` : `#1d2a37`),
                        p.addColorStop(0.42, e === `glass` ? `#74abc5` : `#58748c`),
                        p.addColorStop(0.7, e === `glass` ? `#397490` : `#394f62`),
                        p.addColorStop(1, `#141e28`),
                        (t.fillStyle = p),
                        t.fillRect(l, u, d, f));
                      // diagonal sky reflection inside the pane
                      (t.save(), t.beginPath(), t.rect(l, u, d, f), t.clip(),
                        (t.fillStyle = `rgba(205,228,240,${e === `glass` ? 0.19 : 0.11})`),
                        t.beginPath(), t.moveTo(l, u + f * 0.8), t.lineTo(l + d * 0.58, u), t.lineTo(l + d * 0.8, u), t.lineTo(l, u + f * 0.98), t.closePath(), t.fill(), t.restore());
                      // mullions
                      (t.fillStyle = `rgba(225,228,226,0.72)`);
                      if (e === `glass`) {
                        for (let k = 1; k < 4; k++) t.fillRect(l + (d / 4) * k - 1.5, u, 3, f);
                        for (let k = 1; k < 3; k++) t.fillRect(l, u + (f / 3) * k - 1.5, d, 3);
                      } else if (e === `modern`) {
                        t.fillRect(l + d * 0.5 - 1.5, u, 3, f);
                        t.fillRect(l, u + f * 0.62 - 1.5, d, 3);
                      } else {
                        t.fillRect(l + d / 2 - 1.5, u, 3, f);
                        t.fillRect(l, u + f * 0.36 - 1.5, d, 3);
                      }
                      // sill / ledge
                      if (e === `classic`) {
                        (t.fillStyle = `rgba(0,0,0,0.28)`), t.fillRect(l - 10, u + f + 11, d + 20, 4);
                        (t.fillStyle = `#e8e2d6`), t.fillRect(l - 12, u + f + 4, d + 24, 8);
                      } else if (e !== `glass`) {
                        (t.fillStyle = `rgba(0,0,0,0.24)`), t.fillRect(l - 5, u + f + 7, d + 10, 4);
                        (t.fillStyle = `#c9c3b7`), t.fillRect(l - 6, u + f + 3, d + 12, 5);
                      }
                      // occasional drawn curtain / blind
                      o() < 0.32 &&
                        e !== `glass` &&
                        ((t.fillStyle = `rgba(236,224,200,0.78)`), t.fillRect(l, u, d, f * (0.18 + o() * 0.3)));
                      // lit windows feed the emissive map (keep one n() call per window)
                      n() < 0.42 &&
                        ((i.fillStyle = [`#ffd9a0`, `#ffc877`, `#fff0d0`, `#cfe2ff`][Math.floor(n() * 4)]),
                        i.fillRect(l, u, d, f));
                    }
                  if (e === `modern`) {
                    (t.fillStyle = `rgba(0,0,0,0.14)`);
                    for (let k = 0; k < 4; k++) t.fillRect(0, k * 128, r, 6);
                    for (let k = 0; k < 4; k++) t.fillRect(k * 128, 0, 5, a);
                  }
                  if (e === `glass`) {
                    (t.fillStyle = `rgba(255,255,255,0.06)`), t.fillRect(0, 0, r, 6), t.fillRect(0, a - 8, r, 8);
                  }
                }),
              ),
              lights: S5(r),
            };
          })(t, n);
          return e({ map: i.map, emissiveMap: i.lights, emissive: 0xffffff, emissiveIntensity: 0, ...r });
        },
        n = { polygonOffset: !0, polygonOffsetFactor: -2, polygonOffsetUnits: -2 },
        r = (e, t, n) => ({ normalMap: loadTexture(e, t), normalScale: new Vector2(n, n) }),
        i = S5(
          canvasTexture(128, 128, 1, (e) => {
            let t = e.createRadialGradient(64, 64, 0, 64, 64, 64);
            (t.addColorStop(0, `rgba(255,255,255,1)`),
              t.addColorStop(0.55, `rgba(255,255,255,0.45)`),
              t.addColorStop(1, `rgba(255,255,255,0)`),
              (e.fillStyle = t),
              e.fillRect(0, 0, 128, 128));
          }),
          !0,
          !1,
        ),
        a = {
          classic: t(`classic`, 3, {
            roughness: 0.96,
            roughnessMap: tiled(sm.stuccoRoughness, 2, 2),
            normalMap: tiled(sm.stuccoNormal, 3, 3),
            normalScale: new Vector2(0.34, 0.34),
            envMapIntensity: 0.85,
          }),
          modern: t(`modern`, 5, {
            roughness: 0.92,
            roughnessMap: tiled(sm.stuccoRoughness, 2, 2),
            normalMap: tiled(sm.stuccoNormal, 3, 3),
            normalScale: new Vector2(0.28, 0.28),
            envMapIntensity: 0.9,
          }),
          glassTower: t(`glass`, 9, { roughness: 0.075, metalness: 0.72, envMapIntensity: 1.55 }),
          plain: e({ roughness: 0.84, envMapIntensity: 0.7 }),
          metal: e({ roughness: 0.32, metalness: 0.88, envMapIntensity: 1.25 }),
          glass: e({ roughness: 0.055, metalness: 0.72, color: 9417928, envMapIntensity: 1.5 }),
          roof: e({
            map: S5(
              canvasTexture(256, 256, 31, (e, t, n, r) => {
                ((e.fillStyle = `#d8d0c8`), e.fillRect(0, 0, t, n));
                for (let t = 0; t < 16; t++)
                  for (let n = 0; n < 17; n++) {
                    let i = 170 + r() * 70;
                    ((e.fillStyle = `rgb(${i},${i},${i})`),
                      e.beginPath(),
                      e.roundRect(n * 16 - (t % 2) * 8, t * 16, 15, 17, [0, 0, 7, 7]),
                      e.fill(),
                      (e.fillStyle = `rgba(0,0,0,0.25)`),
                      e.fillRect(n * 16 - (t % 2) * 8, t * 16, 15, 3));
                  }
              }),
            ),
            roughness: 0.98,
            roughnessMap: tiled(sm.roofRoughness, 1, 1),
            normalMap: tiled(sm.roofNormal, 1, 1),
            normalScale: new Vector2(0.42, 0.42),
            envMapIntensity: 0.55,
          }),
          paver: e({
            map: (function (e, t, n) {
              return S5(
                canvasTexture(256, 256, n, (n, r, i, a) => {
                  ((n.fillStyle = t), n.fillRect(0, 0, r, i));
                  let o = r / 4;
                  for (let row = 0; row < 4; row++)
                    for (let col = -1; col < 4; col++) {
                      let off = row % 2 ? o / 2 : 0,
                        x = col * o + off,
                        y = row * o,
                        shade = 178 + Math.floor(a() * 22);
                      ((n.fillStyle = `rgb(${shade + 5},${shade + 1},${shade - 11})`),
                        n.beginPath(),
                        n.roundRect(x + 2, y + 2, o - 4, o - 4, 3),
                        n.fill(),
                        (n.fillStyle = `rgba(255,255,255,${0.045 + a() * 0.05})`),
                        n.fillRect(x + 4, y + 4, o - 8, 2),
                        (n.fillStyle = `rgba(0,0,0,${0.035 + a() * 0.06})`),
                        n.fillRect(x + 4, y + o - 8, o - 8, 3));
                      if (a() < 0.16) {
                        let g = n.createRadialGradient(x + o * 0.5, y + o * 0.5, 0, x + o * 0.5, y + o * 0.5, o * 0.5);
                        (g.addColorStop(0, `rgba(66,54,40,${0.08 + a() * 0.1})`),
                          g.addColorStop(1, `rgba(66,54,40,0)`),
                          (n.fillStyle = g),
                          n.fillRect(x + 2, y + 2, o - 4, o - 4));
                      }
                    }
                  C5(n, r, i, a, 3200, [`rgba(0,0,0,0.10)`, `rgba(255,255,255,0.10)`], 1.2);
                }),
              );
            })(`#bdb5a6`, `#8d867a`, 51),
            roughness: 0.96,
            roughnessMap: tiled(sm.paverRoughness, 2, 2),
            ...n,
            ...r(`sidewalkNormal`, 1, 0.6),
            envMapIntensity: 0.55,
          }),
          road: e({
            map: S5(
              canvasTexture(512, 512, 11, (e, t, n, r) => {
                ((e.fillStyle = `#34363a`), e.fillRect(0, 0, t, n));
                for (let i = 0; i < 18; i++) {
                  let x = r() * t, y = r() * n, rad = 60 + r() * 130, v = r() > 0.5 ? `255,255,255` : `0,0,0`,
                    g = e.createRadialGradient(x, y, 0, x, y, rad);
                  (g.addColorStop(0, `rgba(${v},${0.02 + r() * 0.025})`),
                    g.addColorStop(1, `rgba(${v},0)`),
                    (e.fillStyle = g),
                    e.fillRect(x - rad, y - rad, rad * 2, rad * 2));
                }
                // aggregate
                C5(e, t, n, r, 48000, [`#25272a`, `#3d3f43`, `#4b4d51`, `#2d2f33`, `#55575a`], 1.6);
                // worn wheel paths (two lanes)
                for (let u of [0.27, 0.73]) {
                  let g = e.createLinearGradient((u - 0.085) * t, 0, (u + 0.085) * t, 0);
                  (g.addColorStop(0, `rgba(210,210,210,0)`),
                    g.addColorStop(0.5, `rgba(210,210,210,0.055)`),
                    g.addColorStop(1, `rgba(210,210,210,0)`),
                    (e.fillStyle = g),
                    e.fillRect((u - 0.085) * t, 0, 0.17 * t, n));
                }
                // dirty gutters near both kerbs
                let gl = e.createLinearGradient(0, 0, 34, 0);
                (gl.addColorStop(0, `rgba(14,14,16,0.30)`), gl.addColorStop(1, `rgba(14,14,16,0)`),
                  (e.fillStyle = gl), e.fillRect(0, 0, 34, n));
                let gr = e.createLinearGradient(t, 0, t - 34, 0);
                (gr.addColorStop(0, `rgba(14,14,16,0.30)`), gr.addColorStop(1, `rgba(14,14,16,0)`),
                  (e.fillStyle = gr), e.fillRect(t - 34, 0, 34, n));
                // hairline cracks
                (e.strokeStyle = `rgba(12,12,14,0.32)`), (e.lineWidth = 1.1);
                for (let c = 0; c < 5; c++) {
                  let x = 40 + r() * (t - 80);
                  e.beginPath();
                  e.moveTo(x, 0);
                  for (let y = 32; y <= n; y += 32) e.lineTo(x + (r() - 0.5) * 20, y);
                  e.stroke();
                }
                // lane markings with worn edges
                ((e.fillStyle = `#d6d4cb`),
                  e.fillRect(14, 0, 7, n),
                  e.fillRect(t - 21, 0, 7, n),
                  e.fillRect(t / 2 - 4, 0, 8, n * 0.42),
                  C5(e, t, n, r, 2800, [`rgba(52,54,58,0.45)`, `rgba(90,90,90,0.18)`], 1.4));
              }),
            ),
            roughness: 0.94,
            roughnessMap: tiled(sm.asphaltRoughness, 4, 4),
            ...n,
            ...r(`asphaltNormal`, 4, 0.55),
            envMapIntensity: 0.75,
          }),
          asphalt: e({
            map: S5(
              canvasTexture(256, 256, 12, (e, t, n, r) => {
                ((e.fillStyle = `#34363a`), e.fillRect(0, 0, t, n));
                for (let i = 0; i < 10; i++) {
                  let x = r() * t, y = r() * n, rad = 30 + r() * 80, v = r() > 0.5 ? `255,255,255` : `0,0,0`,
                    g = e.createRadialGradient(x, y, 0, x, y, rad);
                  (g.addColorStop(0, `rgba(${v},${0.025 + r() * 0.03})`),
                    g.addColorStop(1, `rgba(${v},0)`),
                    (e.fillStyle = g),
                    e.fillRect(x - rad, y - rad, rad * 2, rad * 2));
                }
                (C5(e, t, n, r, 17000, [`#25272a`, `#3d3f43`, `#4b4d51`, `#2d2f33`, `#55575a`], 1.6),
                  (e.strokeStyle = `rgba(12,12,14,0.30)`),
                  (e.lineWidth = 1),
                  C5(e, t, n, r, 1200, [`rgba(52,54,58,0.35)`, `rgba(88,88,90,0.18)`], 1.2));
                for (let c = 0; c < 3; c++) {
                  let x = 20 + r() * (t - 40);
                  e.beginPath();
                  e.moveTo(x, 0);
                  for (let y = 24; y <= n; y += 24) e.lineTo(x + (r() - 0.5) * 12, y);
                  e.stroke();
                }
              }),
            ),
            roughness: 0.95,
            roughnessMap: tiled(sm.asphaltRoughness, 4, 4),
            ...n,
            ...r(`asphaltNormal`, 4, 0.5),
            envMapIntensity: 0.7,
          }),
          concrete: e({
            map: S5(
              canvasTexture(512, 512, 21, (e, t, n, r) => {
                ((e.fillStyle = `#9a9a98`), e.fillRect(0, 0, t, n));
                for (let i = 0; i < 180; i++) {
                  let i = r() * t,
                    a = r() * n,
                    o = 10 + r() * 60,
                    s = e.createRadialGradient(i, a, 0, i, a, o);
                  (s.addColorStop(0, `rgba(${r() > 0.5 ? `255,255,255` : `40,40,40`},0.07)`),
                    s.addColorStop(1, `rgba(128,128,128,0)`),
                    (e.fillStyle = s),
                    e.fillRect(i - o, a - o, o * 2, o * 2));
                }
                (C5(e, t, n, r, 9e3, [`rgba(0,0,0,0.18)`, `rgba(255,255,255,0.14)`], 1),
                  (e.strokeStyle = `rgba(40,40,40,0.32)`),
                  (e.lineWidth = 2.5),
                  e.strokeRect(0, 0, t, n),
                  e.beginPath(),
                  e.moveTo(t / 2, 0),
                  e.lineTo(t / 2, n),
                  e.moveTo(0, n / 2),
                  e.lineTo(t, n / 2),
                  e.stroke(),
                  (e.strokeStyle = `rgba(225,225,222,0.18)`),
                  (e.lineWidth = 1),
                  e.strokeRect(3, 3, t - 6, n - 6));
              }),
            ),
            roughness: 0.96,
            roughnessMap: tiled(sm.concreteRoughness, 1, 1),
            ...r(`concreteNormal`, 1.5, 0.55),
            envMapIntensity: 0.55,
          }),
          lamp: e({ roughness: 0.4, emissive: 0xffd9a0, emissiveIntensity: 0.05 }),
          carpaint: e({ roughness: 0.24, metalness: 0.55, envMapIntensity: 1.1, side: 2 }),
          water: e({ roughness: 0.05, metalness: 0.3, transparent: !0, opacity: 0.85 }),
          window: l9({ roughness: 0.08, metalness: 0.6, envMapIntensity: 1.3 }),
          neon: l9({ roughness: 0.4 }),
        },
        o = new MeshBasicMaterial({
          map: i,
          color: 0xffc987,
          transparent: !0,
          opacity: 0,
          depthWrite: !1,
          blending: 2,
          polygonOffset: !0,
          polygonOffsetFactor: -6,
          polygonOffsetUnits: -6,
        });
      return {
        materials: a,
        glow: i,
        pool: o,
        setNight(e) {
          ((a.classic.emissiveIntensity = e * 1.25),
            (a.modern.emissiveIntensity = e * 1.15),
            (a.glassTower.emissiveIntensity = e * 0.9),
            (a.lamp.emissiveIntensity = 0.05 + e * 3.5),
            (a.window.emissiveIntensity = e * 0.95),
            (a.neon.emissiveIntensity = 0.3 + e * 1.9),
            (o.opacity = e * 0.34));
        },
      };
    })(),
    s = new MeshBatcher(),
    c = [],
    l = { batch: s, world: t, scene: e, signs: c, lampPositions: [] };
  await i();
  let u = new TerrainStreamer(
    e,
    t,
    a,
    S5(
      canvasTexture(256, 256, 7, (e, t, n, r) => {
        let i = e.createImageData(t, n);
        for (let e = 0; e < n; e++)
          for (let a = 0; a < t; a++) {
            let o = a / t,
              s = e / n,
              c = (t, n) => a5((a + t) / 22, (e + n) / 22, 4),
              l = c(0, 0) * (1 - o) * (1 - s) + c(-t, 0) * o * (1 - s) + c(0, -n) * (1 - o) * s + c(-t, -n) * o * s,
              u = Math.max(0, Math.min(255, 150 + l * 150 + (r() - 0.5) * 50));
            i.data.set([u, u, u, 255], (e * t + a) * 4);
          }
        e.putImageData(i, 0, 0);
      }),
      !1,
    ),
  );
  (await i(),
    (function (e, t, n) {
      let r = [],
        i = (e, n, i, a = !0) => {
          (a && r.push(n.clone()), t.add(e, n, i));
        },
        a = (e, t, n, r, i, a) => {
          let o = e.points.slice(i, a + 1),
            s = (e) => o.map((t) => new Vector3(t.x - t.tz * e, t.y + r, t.z + t.tx * e));
          return { a: s(t), b: s(n), v: o.map((e) => e.s / 12) };
        };
      for (let t of e.roads)
        for (let e = 0; e < t.points.length - 1; e += 50) {
          let n = Math.min(t.points.length - 1, e + 50),
            r = a(t, -6, 6, t.def.id === `hill` ? 0.045 : EA, e, n);
          if ((i(`road`, tj(r.a, r.b, r.v, 0, 1)), !t.def.sidewalk))
            for (let r of [-1, 1]) {
              let o = a(t, r < 0 ? -7.6 : 6, r < 0 ? -6 : 7.6, 0.02, e, n);
              i(`asphalt`, tj(o.a, o.b, o.v, 0, 0.14), `#a79c88`, !1);
            }
          else
            for (let r of [-1, 1]) {
              let o = r * 6,
                s = r * 9,
                c = a(t, Math.min(o, s), Math.max(o, s), 0.17, e, n);
              i(
                `paver`,
                tj(
                  c.a,
                  c.b,
                  c.v.map((e) => e * 4),
                  0,
                  1,
                ),
              );
              let l = a(t, o, o, 0.17, e, n).a,
                u = a(t, o, o, EA, e, n).a;
              i(`plain`, r < 0 ? tj(l, u, c.v, 0, 1) : tj(u, l, c.v, 0, 1), `#c9c4ba`, !1);
            }
        }
      let o = (e, t, n, r, a, o, s, c = 3, l = !0) => {
        let u = new PlaneGeometry(r - t, a - n);
        (u.rotateX(-Math.PI / 2), u.translate((t + r) / 2, o, (n + a) / 2));
        let d = u.getAttribute(`uv`);
        for (let e = 0; e < d.count; e++) d.setXY(e, (d.getX(e) * (r - t)) / c, (d.getY(e) * (a - n)) / c);
        i(e, u, s, l);
      };
      for (let e of ROAD_GRID_NODES) {
        let { x: t, z: n } = e,
          r = 3 + EA;
        o(`asphalt`, t - 6, n - 6, t + 6, n + 6, r, void 0, 12);
        for (let e of [-1, 1])
          for (let i of [-1, 1])
            o(
              `paver`,
              t + Math.min(e * 6, e * 9),
              n + Math.min(i * 6, i * 9),
              t + Math.max(e * 6, e * 9),
              n + Math.max(i * 6, i * 9),
              r + ej,
            );
        let i = [
          { open: e.open.n, x0: -6, z0: -9, x1: 6, z1: -6, alongX: !0 },
          { open: e.open.s, x0: -6, z0: 6, x1: 6, z1: 9, alongX: !0 },
          { open: e.open.w, x0: -9, z0: -6, x1: -6, z1: 6, alongX: !1 },
          { open: e.open.e, x0: 6, z0: -6, x1: 9, z1: 6, alongX: !1 },
        ];
        for (let a of i)
          if (!a.open) o(`paver`, t + a.x0, n + a.z0, t + a.x1, n + a.z1, r + ej);
          else if (
            (o(`asphalt`, t + a.x0, n + a.z0, t + a.x1, n + a.z1, r, void 0, 12),
            xC(ROAD_GRID_NODES.indexOf(e)) !== `roundabout`)
          )
            for (let e = -5.3; e < 5.5; e += 1.35)
              a.alongX
                ? o(`plain`, t + e, n + a.z0 + 0.4, t + e + 0.6, n + a.z1 - 0.4, r + 0.012, `#d8d6cc`, 3, !1)
                : o(`plain`, t + a.x0 + 0.4, n + e, t + a.x1 - 0.4, n + e + 0.6, r + 0.012, `#d8d6cc`, 3, !1);
      }
      for (let e of r) {
        let t = e.getAttribute(`position`).array,
          r = e.index ? new Uint32Array(e.index.array) : Uint32Array.from({ length: t.length / 3 }, (e, t) => t);
        (n.createCollider(
          RAPIER.ColliderDesc.trimesh(new Float32Array(t), r, RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(0.8),
        ),
          e.dispose());
      }
    })(a, s, t),
    (function (e) {
      let t = seededRandom(2024),
        n = (t, n, r = 0) => new p9(e.batch, t, 3, n, r),
        r = Math.PI;
      for (let [i, a, o] of [
        [-420, -250, `house`],
        [-230, -90, `flat`],
        [-70, 70, `office`],
        [90, 230, `flat`],
        [250, 420, `house`],
      ])
        for (let [s, c] of [
          [987, r],
          [1053, 0],
        ]) {
          if (o === `office`) {
            if (c === 0) continue;
            (rS(e, n(-36, 1020, 0), t, 30, 34), rS(e, n(36, 1018, 0), t, 26, 30));
            continue;
          }
          let r = i + 4;
          for (; r < a - 12;) {
            let i = Math.min(o === `house` ? 9 + t() * 4 : 18 + t() * 10, a - 4 - r);
            if (i < 8) break;
            (o === `house` ? nS(e, n(r + i / 2, s, c), t, i - 0.6, 11) : tS(e, n(r + i / 2, s, c), t, i - 1.5, 16),
              (r += i));
          }
        }
      for (let r of [-392, -346, -300]) iS(e, n(r, 1142, 0), t, 20 + t() * 5, 30);
      for (let i of [-386, -340, -293]) nS(e, n(i, 1102, r), t, 16, 11);
      let i = -418;
      for (let [t, n] of [
        [`hotelA`, `VELA SUITES`],
        [`plaza`, `CORAL COURT`],
        [`hotelB`, `SOLANO`],
        [`club`, `CLUB HALCYON`],
        [`hotelA`, `THE SEAGRASS`],
        [`hotelB`, `CASA LUMEN`],
        [`plaza`, `AZURE HOUSE`],
        [`club`, `NEON TIDE`],
      ]) {
        let r = loadModelPieces(t).size.x;
        (oS(e, t, i + r / 2, 3, 1171, n), (i += r + 4.6) < -260 && h9.palms.push([i - 2.3, 1181]));
      }
      ((function (e, t, n, r, i) {
        let a = 6 * v9;
        t.box(`modern`, r, a, i, 0, a / 2, 0, `#f6efe2`, _9);
        for (let e = 1; e <= 6; e++) t.box(`plain`, 59.4, 0.24, 25.4, 0, e * v9, 0, e === 6 ? `#d9b36c` : `#fbf8f0`);
        (t.box(`modern`, 10, 24.200000000000003, 3, 0, 12.100000000000001, i / 2 - 0.6, `#efd9c4`, _9),
          t.box(`plain`, 11, 0.4, 4, 0, 24.300000000000004, i / 2 - 0.6, `#d9b36c`),
          t.box(`plain`, 12, 0.3, 6, 0, 4, 15, `#24466e`));
        for (let e of [-5.6, 5.6]) t.geo(`metal`, new CylinderGeometry(0.16, 0.16, 4, 8), e, 2, 17.6, `#d9b36c`);
        (eS(t, n, 56, 12.02),
          w9(e, `HOTEL MIRAMAR`, 13, t.x + Math.sin(t.yaw) * 13, t.y + a + 3.4, t.z + Math.cos(t.yaw) * 13, t.yaw),
          T9(e, t, r, a, i));
      })(e, n(-160, 1126, 0), t, 58, 24),
        aS(e, n(-216, 1172, 0), t, 24, 22, `GELATERIA LUNA`),
        aS(e, n(-104, 1172, 0), t, 24, 22, `THE BOATHOUSE`),
        aS(e, n(-52, 1121, r), t, 24, 22, `CAFE MARINA`),
        tS(e, n(40, 1106, r), t, 38, 14),
        aS(e, n(48, 1166, 0), t, 26, 30, `OSTERIA SOLE`),
        [`SURF SUPPLY`, `BLUE ANCHOR`, `PALM GRILL`, `SALT & LIME`].forEach((r, i) =>
          aS(e, n(270 + i * 40, 1166, 0), t, 30, 32, r),
        ));
      for (let i of [272, 312, 352, 392]) nS(e, n(i, 1104, r), t, 15, 12);
      for (let [r, i] of [
        [-200, 915],
        [-160, 915],
        [20, 916],
        [70, 912],
        [130, 918],
        [190, 915],
      ])
        nS(e, n(r, i, 0), t, 11 + t() * 3, 10);
    })(l),
    (function (e) {
      let t = seededRandom(77),
        n = (t, n, r, i, a, o, s = `#ffffff`, c = 4) => {
          let l = new PlaneGeometry(i - n, a - r).rotateX(-Math.PI / 2);
          l.translate((n + i) / 2, m9 + o, (r + a) / 2);
          let u = l.getAttribute(`uv`);
          for (let e = 0; e < u.count; e++) u.setXY(e, (u.getX(e) * (i - n)) / c, (u.getY(e) * (a - r)) / c);
          e.batch.add(t, l, s);
        },
        r = (e, t, r, i, a = 0.05) => n(`plain`, e - r / 2, t - i / 2, e + r / 2, t + i / 2, a, `#d8d6cc`),
        i = [`#c9ccd0`, `#1d2126`, `#8c1f24`, `#1f4a7a`, `#e7e4dc`, `#4d5a44`, `#b7782a`, `#5a616a`],
        a = [`pico`, `pico`, `marlin`, `ridgeback`, `corsair`, `dockhand`],
        o = (o, s, c, l, u) => {
          n(`asphalt`, o, s, c, l, 0.03, `#ffffff`, 12);
          let d =
            l - s > 15
              ? [
                  { z: s + 3, yaw: Math.PI },
                  { z: l - 3, yaw: 0 },
                ]
              : [{ z: (s + l) / 2, yaw: 0 }];
          for (let n of d)
            for (let s = o + 2; s <= c - 2; s += 3) {
              (r(s - 1.5, n.z, 0.1, 5.2), s + 3 > c - 2 && r(s + 1.5, n.z, 0.1, 5.2));
              let o = s >= 112 && s <= 122 && Math.abs(n.z - 1102) < 1;
              (o && r(s, n.z + 1.8, 1.6, 0.3, 0.052),
                t() < u &&
                  !o &&
                  g9(
                    e,
                    a[Math.floor(t() * a.length)],
                    i[Math.floor(t() * i.length)],
                    s,
                    n.z,
                    n.yaw + (t() - 0.5) * 0.04,
                  ));
            }
        },
        s = (e, n, r) => {
          for (let i = e; i < n; i += 1.3) h9.bushes.push([i, r + (t() - 0.5) * 0.2]);
        },
        c = (e, n, r, i, a, o) => {
          for (let s = 0; s < o; s++) e.push([n + t() * (i - n), r + t() * (a - r)]);
        };
      for (let [e, t] of [
        [-231, -89],
        [89, 231],
      ]) {
        (n(`paver`, e, 995, t, 1045, 0.02, `#e8ddca`),
          o(e + 16, 1009, t - 16, 1031, 0.55),
          s(e + 16, t - 16, 1004),
          s(e + 16, t - 16, 1036));
        for (let n = 1e3; n <= 1040; n += 10) h9.oaks.push([e + 8, n], [t - 8, n]);
      }
      n(`paver`, -71, 969, 71, 1071, 0.02, `#cfd3d6`);
      for (let e of [-64, -8, 8, 64]) for (let t = 980; t <= 1062; t += 16) h9.palms.push([e, t]);
      (o(-60, 1048, -20, 1060, 0.7), o(18, 1048, 60, 1060, 0.6));
      for (let [e, n] of [
        [-418, -251],
        [251, 418],
      ]) {
        for (let r = e + 12; r < n; r += 14)
          for (let e = 999; e < 1042; e += 1.4) h9.bushes.push([r + (t() - 0.5) * 0.3, e]);
        (s(e, n, 1020), c(h9.oaks, e + 4, 1e3, n - 4, 1040, 22));
      }
      (n(`paver`, -419, 1157, -253, 1191, 0.022, `#efe2cc`),
        c(h9.bushes, -416, 1112, -258, 1124, 40),
        n(`paver`, -231, 1140, -89, 1191, 0.02, `#eadfcb`),
        o(-228, 1089, -192, 1112, 0.6),
        o(-128, 1089, -92, 1112, 0.5),
        s(-228, -92, 1144));
      for (let e = -188; e <= -130; e += 9) h9.palms.push([e, 1152]);
      (n(`paver`, -71, 1089, 71, 1191, 0.02, `#f0e4cf`), o(-30, 1092, 14, 1104, 0.6));
      for (let [t, n] of [
        [-16, 1140],
        [16, 1140],
        [-16, 1168],
        [16, 1168],
        [-26, 1154],
        [26, 1154],
      ])
        (new p9(e.batch, t, m9, n).box(`concrete`, 4, 0.55, 4, 0, 0.27, 0, `#d8d2c6`),
          f9(e.world, t, m9 + 0.28, n, 2, 0.28, 2),
          h9.palms.push([t, n]));
      (o(262, 1118, 410, 1142, 0.5), c(h9.palms, 252, 1184, 418, 1189, 10));
      let l = p7;
      (n(`concrete`, 98, 1089, 222, 1191, 0.025, `#b9bcbf`, 6),
        o(100, 1096, 134, 1108, 0.5),
        o(186, 1096, 220, 1108, 0.4));
      for (let e of [103, 217]) for (let t = 1120; t <= 1180; t += 12) h9.palms.push([e, t]);
      s(98, 222, 1090.5);
      for (let e of [-1, 1]) r(l.x + l.doorX + e * 5.8, 1168, 0.16, 42, 0.04);
      let u = new p9(e.batch, l.x + 32, m9, 1184);
      (u.box(`metal`, 1.6, 7, 0.5, 0, 3.5, 0, `#14222f`),
        u.box(`lamp`, 1.3, 0.25, 0.55, 0, 6.4, 0, `#8fd8ff`),
        u.box(`plain`, 1.65, 0.5, 0.52, 0, 5.6, 0, `#c9473d`),
        f9(e.world, l.x + 32, m9 + 3.5, 1184, 0.8, 3.5, 0.25));
    })(l),
    await i());
  let d = new Garage(l);
  return (
    (function (e, t, n) {
      let { batch: r, world: i, scene: a } = e,
        o = seededRandom(555),
        s = [],
        c = (e, n, a) => {
          let o = t.heightAt(e, n),
            c = new p9(r, e, o, n, a);
          (c.geo(`metal`, new CylinderGeometry(0.08, 0.14, 6, 8), 0, 3, 0, `#2f363b`),
            c.box(`metal`, 0.1, 0.1, 1.6, 0, 6, 0.75, `#2f363b`),
            c.box(`metal`, 0.5, 0.18, 0.7, 0, 5.98, 1.55, `#2f363b`),
            c.box(`lamp`, 0.36, 0.06, 0.55, 0, 5.87, 1.55, `#fff1d6`),
            f9(i, e, o + 1.5, n, 0.13, 1.5, 0.13),
            s.push([e + Math.sin(a) * 2.2, o + 0.2, n + Math.cos(a) * 2.2]));
        },
        l = (e, n) => {
          let a = t.heightAt(e, n);
          for (let t of loadModelPieces(`lamp`).pieces)
            for (let i of t.parts) {
              let o = i.geometry.clone().translate(t.pivot.x + e, t.pivot.y + a, t.pivot.z + n);
              i.cls === `lamp` ? r.add(`lamp`, o, `#fff1d6`) : r.addColored(`plain`, o);
            }
          (f9(i, e, a + 1.5, n, 0.13, 1.5, 0.13), s.push([e, a + 0.2, n]));
        },
        u = (e) => ![-240, -80, 80, 240].some((t) => Math.abs(e - t) < 11);
      for (let e = -404; e <= 404; e += 33)
        u(e) &&
          (Math.abs(e - p7.x) > 24 && c(e, 1192.4, 0),
          l(e + 12, 1209.3),
          Math.abs(e) < 232 && (c(e, 1087.6, Math.PI), c(e + 8, 952.4, 0)));
      for (let e of [-240, -80, 80, 240]) for (let t of [1005, 1045, 1125, 1160]) c(e + 7.6, t, -Math.PI / 2);
      let d = (e, t, n, a) => {
        let o = new BoxGeometry(t - e, 0.5, a - n),
          s = o.getAttribute(`uv`);
        for (let r = 0; r < s.count; r++) s.setXY(r, s.getX(r) * ((t - e) / 4), s.getY(r) * ((a - n) / 4));
        (o.translate((e + t) / 2, 2.81, (n + a) / 2),
          r.add(`paver`, o, `#f3e6d2`),
          f9(i, (e + t) / 2, 2.81, (n + a) / 2, (t - e) / 2, 0.25, (a - n) / 2));
      };
      for (let e = o7.x0; e < o7.x1; e += 70) d(e, Math.min(e + 70, o7.x1), 1211, o7.z1);
      let f = [-300, -200, -60, 60, 200, 330];
      for (let e = o7.x0; e < o7.x1; e += 2.5) {
        if (f.some((t) => Math.abs(e + 1.25 - t) < 6)) continue;
        let t = new p9(r, e + 1.25, 3, o7.z1 - 0.3);
        (t.box(`metal`, 0.08, 1.05, 0.08, -1.25, 0.55, 0, `#e8ecee`),
          t.box(`metal`, 2.5, 0.07, 0.09, 0, 1.07, 0, `#e8ecee`),
          t.box(`metal`, 2.5, 0.04, 0.04, 0, 0.62, 0, `#c9d0d4`));
      }
      for (let e = -396; e < 400; e += 31) {
        let t = new p9(r, e, 3.06, 1228.5);
        (t.box(`plain`, 2, 0.09, 0.55, 0, 0.45, 0, `#8a5f38`), t.box(`plain`, 2, 0.45, 0.08, 0, 0.8, -0.28, `#8a5f38`));
        for (let e of [-0.85, 0.85]) t.box(`metal`, 0.08, 0.45, 0.5, e, 0.22, 0, `#30363a`);
        t.geo(`metal`, new CylinderGeometry(0.28, 0.24, 0.8, 10), 2, 0.4, 0, `#3b5a52`);
      }
      let p = [`#c9473d`, `#f0b23a`, `#2a7a8c`, `#f2efe6`, `#3a67a8`];
      for (let e = 0; e < 70; e++) {
        let n = -300 + o() * 600,
          i = 1245 + o() * 34,
          a = t.heightAt(n, i);
        if (a < 0.7 || Math.abs(n + 200) < 12) continue;
        let s = new p9(r, n, a, i, (o() - 0.5) * 0.5);
        (s.geo(`metal`, new CylinderGeometry(0.04, 0.04, 2.4, 6), 0, 1.2, 0, `#d8dcde`),
          s.geo(`plain`, new ConeGeometry(1.5, 0.5, 10, 1, !0), 0, 2.45, 0, p[e % p.length]));
        for (let t of [-1, 1]) {
          s.box(`plain`, 0.65, 0.1, 1.5, t, 0.3, 0.3, `#efe9dc`);
          let n = new BoxGeometry(0.65, 0.1, 0.75).rotateX(0.75);
          s.geo(`plain`, n, t, 0.55, -0.7, p[(e + 2) % p.length]);
        }
      }
      let m = new p9(r, 70, t.heightAt(70, 1270), 1270);
      for (let e of [-1.1, 1.1]) for (let t of [-1.1, 1.1]) m.box(`plain`, 0.16, 3, 0.16, e, 1.5, t, `#e9e2d2`);
      (m.box(`plain`, 3, 0.16, 3, 0, 3, 0, `#c9473d`),
        m.box(`plain`, 2.4, 1.7, 2, 0, 3.95, -0.3, `#f2efe6`),
        m.box(`plain`, 3.4, 0.18, 3.4, 0, 5, 0, `#c9473d`));
      let h = -200,
        g = 1382;
      for (let e = o7.z1; e < g; e += 1.2)
        new p9(r, h, 2.9, e + 0.6).box(`plain`, 8, 0.2, 1.12, 0, 0, 0, o() < 0.5 ? `#9a744e` : `#8a6744`);
      f9(i, h, 2.85, (o7.z1 + g) / 2, 4, 0.15, (g - o7.z1) / 2);
      for (let e = 1244; e <= g; e += 9)
        for (let t of [-3.8, 3.8])
          (new p9(r, h + t, 0, e).geo(`plain`, new CylinderGeometry(0.25, 0.28, 8, 8), 0, -1.2, 0, `#5b4532`),
            new p9(r, h + t, 3, e).box(`plain`, 0.16, 1.1, 0.16, 0, 0.55, 0, `#d9d2c2`));
      for (let e of [-3.8, 3.8])
        (new p9(r, h + e, 3, 1313).box(`plain`, 0.1, 0.1, 138, 0, 1.08, 0, `#d9d2c2`),
          f9(i, h + e, 3.55, 1313, 0.12, 0.55, 69));
      (f9(i, h, 3.55, g, 4, 0.55, 0.15), new p9(r, h, 3, g).box(`plain`, 8, 0.12, 0.12, 0, 1.08, 0, `#d9d2c2`));
      let _ = new p9(r, 0, 3, 1154);
      (_.geo(`concrete`, new CylinderGeometry(5, 5.3, 0.7, 24), 0, 0.35, 0, `#d8d2c6`),
        _.geo(`water`, new CylinderGeometry(4.5, 4.5, 0.1, 24), 0, 0.72, 0, `#3aa6b8`),
        _.geo(`concrete`, new CylinderGeometry(0.5, 0.8, 2.6, 12), 0, 1.6, 0, `#e2ddd1`),
        _.geo(`concrete`, new CylinderGeometry(1.8, 0.7, 0.4, 20), 0, 2.9, 0, `#e2ddd1`),
        f9(i, 0, 3.6, 1154, 3.6, 0.6, 3.6),
        f9(i, 0, 3.6, 1154, 3.6, 0.6, 3.6, Math.PI / 4));
      let v = vT(2.45) - 28,
        y = Math.cos(2.45) * v,
        b = Math.sin(2.45) * v,
        x = t.heightAt(y, b),
        S = new p9(r, y, x - 0.5, b);
      for (let e = 0; e < 6; e++)
        S.geo(
          `plain`,
          new CylinderGeometry(3.2 - (e + 1) * 0.24, 3.2 - e * 0.24, 4, 20),
          0,
          2 + e * 4,
          0,
          e % 2 ? `#b8352e` : `#f2efe6`,
        );
      (S.geo(`metal`, new CylinderGeometry(2.5, 2.5, 0.3, 20), 0, 24.2, 0, `#2f363b`),
        S.geo(`lamp`, new CylinderGeometry(1.2, 1.2, 1.8, 14), 0, 25.3, 0, `#fff3c8`),
        S.geo(`metal`, new ConeGeometry(1.9, 1.6, 20), 0, 27, 0, `#2f363b`),
        f9(i, y, x + 6, b, 2.6, 6, 2.6));
      let C = t.heightAt(-556, -438),
        w = new p9(r, -556, C, -438);
      w.geo(`concrete`, new CylinderGeometry(7, 8.5, 4, 24), 0, -1.85, 0, `#c9c1b2`);
      let T = new CircleGeometry(12, 32).rotateX(-Math.PI / 2),
        E = T.getAttribute(`position`);
      for (let e = 0; e < E.count; e++) {
        let n = E.getX(e) - 545,
          r = E.getZ(e) - 444;
        E.setXYZ(e, n, t.heightAt(n, r) + 0.03, r);
      }
      r.add(`asphalt`, T, `#b7ab93`);
      for (let e = 0; e < Math.PI * 2; e += 0.3)
        w.box(`metal`, 0.09, 1.1, 0.09, Math.cos(e) * 6.6, 0.7, Math.sin(e) * 6.6, `#e2e6e8`);
      (w.geo(`metal`, new TorusGeometry(6.6, 0.06, 6, 48).rotateX(Math.PI / 2), 0, 1.25, 0, `#e2e6e8`),
        w9(e, `HILLSIDE VIEWPOINT`, 6, -556, C + 2.4, -444.4, 0));
      let D = [`#a8432f`, `#2e5f86`, `#3c7052`, `#b98a2e`, `#8a8f94`];
      for (let e = 0; e < 46; e++) {
        let n = 945 + (e % 6) * 17 + o() * 2,
          a = 80 + Math.floor(e / 6) * 19,
          s = t.heightAt(n, a),
          c = 1 + Math.floor(o() * 3);
        for (let e = 0; e < c; e++)
          new p9(r, n, s + e * 2.65, a).box(`metal`, 12.2, 2.6, 2.5, 0, 1.3, 0, D[Math.floor(o() * D.length)]);
        f9(i, n, s + c * 1.33, a, 6.1, c * 1.33, 1.25);
      }
      let O = new p9(r, 1052, t.heightAt(1052, 150), 150);
      for (let e of [-6, 6]) for (let t of [-9, 9]) O.box(`metal`, 0.9, 24, 0.9, e, 12, t, `#d99a21`);
      (O.box(`metal`, 14, 1.4, 1.4, 0, 24, -9, `#d99a21`),
        O.box(`metal`, 14, 1.4, 1.4, 0, 24, 9, `#d99a21`),
        O.box(`metal`, 1.6, 1.6, 40, 0, 25, 4, `#d99a21`));
      for (const [x, y, z] of s) e.lampPositions.push({ x, y: y + 5.0, z });
      let k = new InstancedMesh(new PlaneGeometry(13, 13).rotateX(-Math.PI / 2), n.pool, s.length);
      (s.forEach(([e, t, n], r) => k.setMatrixAt(r, new Matrix4().makeTranslation(e, t, n))),
        k.computeBoundingSphere(),
        (k.renderOrder = 1),
        a.add(k));
    })(l, a, o),
    s.build(e, o),
    (function () {
      // Bounded shadowless street-light pool around the active camera.
      const LAMP_POOL = 5, LAMP_INTENSITY = 60, positions = l.lampPositions, lights = [];
      for (let j = 0; j < LAMP_POOL; j++) {
        const light = new PointLight(0xffd7a5, 0, 30, 2);
        e.add(light);
        lights.push(light);
      }
      let frame = 0, night = 0;
      const last = new Vector3(1e9, 0, 0);
      onFrame((state) => {
        const eye = state.camera?.position ?? state.focus;
        if (!eye) return;
        night = state.night;
        frame++;
        const moved = eye.distanceToSquared(last) > 16;
        if (frame % 12 !== 0 && !moved) {
          for (const light of lights) light.intensity = night * LAMP_INTENSITY;
          return;
        }
        last.copy(eye);
        const nearest = positions
          .map((p) => ({ p, d: (p.x - eye.x) * (p.x - eye.x) + (p.z - eye.z) * (p.z - eye.z) }))
          .sort((a, b) => a.d - b.d)
          .slice(0, LAMP_POOL);
        for (let j = 0; j < LAMP_POOL; j++) {
          const light = lights[j];
          if (nearest[j]) {
            light.position.set(nearest[j].p.x, nearest[j].p.y, nearest[j].p.z);
            light.intensity = night * LAMP_INTENSITY;
          } else light.intensity = 0;
        }
      });
    })(),
    await i(),
    (function (e, t, n, r) {
      let i = seededRandom(99),
        a = S5(
          canvasTexture(256, 256, 41, (e, t, n, r) => {
            for (let i = 0; i < 620; i++) {
              let i = r() * Math.PI * 2,
                a = Math.sqrt(r()) * t * 0.45,
                o = t / 2 + Math.cos(i) * a,
                s = n / 2 + Math.sin(i) * a;
              (e.save(), e.translate(o, s), e.rotate(r() * Math.PI * 2));
              let c = 24 + r() * 26 - (s / n) * 8;
              ((e.fillStyle = `hsl(${80 + r() * 35},${40 + r() * 25}%,${c}%)`),
                e.beginPath(),
                e.ellipse(0, 0, 10 + r() * 8, 4 + r() * 3, 0, 0, Math.PI * 2),
                e.fill(),
                e.restore());
            }
          }),
          !0,
          !1,
        ),
        o = (e) => new MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.5, ...e }),
        fol = surfaceTextures(),
        s = { alphaTest: 0.45, side: 2 },
        c = o({ vertexColors: !0, side: 2, roughness: 0.87, envMapIntensity: 0.55 }),
        leafMat = (e = {}) =>
          o({
            map: a,
            ...s,
            normalMap: tiled(fol.foliageNormal, 2, 2),
            normalScale: new Vector2(0.5, 0.5),
            roughness: 0.88,
            roughnessMap: tiled(fol.foliageRoughness, 2, 2),
            envMapIntensity: 0.4,
            ...e,
          }),
        pineGeom = (seed, tiers, baseRadius, step, spread) => {
          let rng = seededRandom(seed),
            geoms = [];
          for (let n = 0; n < tiers; n++) {
            let cone = new ConeGeometry(
                Math.max(1.1, baseRadius - n * (baseRadius / (tiers + 2))),
                step * 1.15,
                10,
                2,
                !0,
              ),
              pos = cone.getAttribute(`position`),
              colors = new Float32Array(pos.count * 3);
            for (let k = 0; k < pos.count; k++) {
              let yy = pos.getY(k);
              if (yy < 0) {
                let f = spread + rng() * spread * 0.75;
                pos.setXYZ(k, pos.getX(k) * f, yy + (rng() - 0.5) * 0.5, pos.getZ(k) * f);
              }
              let lift = Math.max(0, Math.min(1, (pos.getY(k) + step) / (step * 2.2)));
              let shade = 0.66 + 0.5 * lift + (rng() - 0.5) * 0.16;
              colors[k * 3] = shade * 0.9;
              colors[k * 3 + 1] = shade;
              colors[k * 3 + 2] = shade * 0.8;
            }
            cone.setAttribute(`color`, new Float32BufferAttribute(colors, 3));
            cone.translate(0, 2.2 + n * step * 0.6, 0);
            cone.computeVertexNormals();
            geoms.push(cone);
          }
          return mergeGeometries(geoms);
        },
        l = (e) => ({
          g: mergeGeometries(
            loadModelPieces(e).pieces.flatMap((e) =>
              e.parts.filter((e) => !0).map((t) => t.geometry.clone().translate(e.pivot.x, e.pivot.y, e.pivot.z)),
            ),
          ),
          m: c,
          shadow: !0,
        }),
        u = {
          palmTall: l(`palmTall`),
          palmLean: l(`palmLean`),
          palmGroup: l(`palmGroup`),
          palmTrunk: {
            g: (function () {
              let e = new CylinderGeometry(0.16, 0.3, 8, 7, 8);
              e.translate(0, 4, 0);
              let t = e.getAttribute(`position`);
              for (let e = 0; e < t.count; e++) {
                let n = t.getY(e),
                  r = 1 + (Math.round(n * 1.5) % 2) * 0.12;
                t.setXYZ(e, t.getX(e) * r + (n / 8) ** 2 * 1.1, n, t.getZ(e) * r);
              }
              return (e.computeVertexNormals(), e);
            })(),
            m: o({ color: 9139029 }),
            shadow: !0,
          },
          palmLeaves: {
            g: (function () {
              let e = [];
              for (let t = 0; t < 11; t++) {
                let n = new PlaneGeometry(4.4, 1.5, 6, 2);
                (n.rotateX(-Math.PI / 2), n.translate(2.2, 0, 0));
                let r = n.getAttribute(`position`),
                  i = t % 2 ? 1.5 : 0.7;
                for (let e = 0; e < r.count; e++) {
                  let t = r.getX(e) / 4.4;
                  r.setY(e, i * t * 1.6 - t * t * 2.6 - Math.abs(r.getZ(e)) * 0.42);
                }
                (n.rotateY((t / 11) * Math.PI * 2), n.translate(1.1, 8, 0), n.computeVertexNormals(), e.push(n));
              }
              return mergeGeometries(e);
            })(),
            m: o({
              ...leafMat(),
              map: S5(
                canvasTexture(512, 160, 43, (e, t, n, r) => {
                  for (let i = 8; i < t - 10; i += 6) {
                    let a = i / t,
                      o = Math.sin(Math.min(1, a * 1.15 + 0.1) * Math.PI) * n * 0.47 + 5;
                    for (let t of [-1, 1])
                      ((e.strokeStyle = `hsl(${78 + r() * 28},${45 + r() * 20}%,${22 + r() * 18}%)`),
                        (e.lineWidth = 4.5),
                        e.beginPath(),
                        e.moveTo(i, n / 2),
                        e.quadraticCurveTo(i + 16, n / 2 + t * o * 0.5, i + 34 + r() * 8, n / 2 + t * o),
                        e.stroke());
                  }
                  ((e.strokeStyle = `#8a8a46`),
                    (e.lineWidth = 5),
                    e.beginPath(),
                    e.moveTo(0, n / 2),
                    e.lineTo(t - 6, n / 2),
                    e.stroke());
                }),
                !0,
                !1,
              ),
              ...s,
            }),
            shadow: !0,
          },
          oakTrunk: {
            g: new CylinderGeometry(0.18, 0.34, 3.4, 7).translate(0, 1.7, 0),
            m: o({ color: 6047026 }),
            shadow: !0,
          },
          oakLeavesA: { g: yj(seededRandom(3), 38, 2.7, 2.2, 4.6, 2.2), m: leafMat(), shadow: !0 },
          oakLeavesB: { g: yj(seededRandom(13), 30, 3.05, 2.35, 4.1, 2.45), m: leafMat(), shadow: !0 },
          pineA: { g: pineGeom(5, 6, 2.5, 2.3, 0.7), m: o({ color: 3362865, vertexColors: !0, side: 2, flatShading: !0, roughness: 0.9, envMapIntensity: 0.3 }), shadow: !0 },
          pineB: { g: pineGeom(15, 7, 2.25, 2.05, 0.65), m: o({ color: 3551269, vertexColors: !0, side: 2, flatShading: !0, roughness: 0.9, envMapIntensity: 0.3 }), shadow: !0 },
          bushA: { g: yj(seededRandom(4), 12, 0.9, 0.55, 0.55, 1.1), m: leafMat(), shadow: !1 },
          bushB: { g: yj(seededRandom(14), 16, 0.78, 0.5, 0.62, 1.0), m: leafMat(), shadow: !1 },
          rock: {
            g: (function () {
              let e = seededRandom(8),
                t = new IcosahedronGeometry(1, 1),
                n = t.getAttribute(`position`),
                r = new Map();
              for (let t = 0; t < n.count; t++) {
                let i = `${n.getX(t).toFixed(3)},${n.getY(t).toFixed(3)},${n.getZ(t).toFixed(3)}`,
                  a = r.get(i);
                (a === void 0 && r.set(i, (a = 0.65 + e() * 0.65)),
                  n.setXYZ(t, n.getX(t) * a, n.getY(t) * a * 0.7, n.getZ(t) * a));
              }
              return (t.computeVertexNormals(), t);
            })(),
            m: o({ color: 8485488, roughness: 1, flatShading: !0 }),
            shadow: !0,
          },
        },
        d = new Map(),
        f = (e, t, n, r, a, o, s = 0.18) => {
          let c = `${e}:${Math.floor(t / vj)}:${Math.floor(r / vj)}`,
            l = d.get(c);
          l || d.set(c, (l = { kind: e, list: [] }));
          let u = new Matrix4().compose(
              new Vector3(t, n, r),
              new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), o),
              new Vector3(a, a, a),
            ),
            f = 1 - s + i() * s * 2;
          l.list.push({ m: u, c: new Color(f * (1 + (i() - 0.5) * s), f, f * (1 - s / 2)) });
        },
        p = (e, n, r, i) => {
          t.createCollider(RAPIER.ColliderDesc.cylinder(1.5, i).setTranslation(e, n + 1.5, r));
        },
        m = (e, t, a = !1) => {
          let o = n.heightAt(e, t),
            s = 0.8 + i() * 0.35,
            c = i() * Math.PI * 2;
          if (r) {
            let n = a
              ? [`palmTall`, `palmLean`, `palmGroup`][Math.floor(i() * 3)]
              : i() < 0.22
                ? [`palmLean`, `palmGroup`][Math.floor(i() * 2)]
                : `palmTall`;
            f(n, e, o - 0.1, t, s * (n === `palmGroup` ? 0.72 : 0.85), c, 0.1);
          } else (f(`palmTrunk`, e, o - 0.1, t, s, c, 0.12), f(`palmLeaves`, e, o - 0.1, t, s, c));
          p(e, o, t, 0.28 * s);
        },
        h = (e, t, r) => {
          let a = n.heightAt(e, t),
            o = 0.75 + i() * 0.6,
            s = i() * Math.PI * 2;
          (f(`oakTrunk`, e, a - 0.15, t, o, s, 0.1),
            f(i() < 0.45 ? `oakLeavesB` : `oakLeavesA`, e, a - 0.15, t, o, s, 0.24),
            r && p(e, a, t, 0.3 * o));
        };
      for (let e = o7.x0 + 6; e < o7.x1; e += 17)
        Math.abs(e + 200) > 12 && m(e + (i() - 0.5) * 4, 1231 + (i() - 0.5) * 2);
      for (let e = -405; e < 420; e += 22)
        [-240, -80, 80, 240].some((t) => Math.abs(e - t) < 13) ||
          (e > p7.x - 45 && e < p7.x + 45) ||
          (m(e, 1190.2), h(e, 1070.4, !0), h(e, 969.8, !0));
      for (let [e, t] of h9.oaks) h(e, t, !0);
      for (let [e, t] of h9.palms) m(e, t);
      for (let [e, t] of h9.bushes) f(i() < 0.5 ? `bushB` : `bushA`, e, n.heightAt(e, t) - 0.1, t, 0.75 + i() * 0.25, i() * 6, 0.2);
      for (let e = 0; e < 90; e++) {
        let e = -640 + i() * 1280,
          t = 1242 + i() * 50,
          r = yT(e, t);
        r > 28 && r < 80 && Math.abs(e + 200) > 14 && Math.abs(e) > 40 && n.roadDistance(e, t) > 14 && m(e, t, !0);
      }
      let g = 0,
        _ = 0,
        v = 0;
      for (let e = 0; e < 6e4 && (g < 4200 || _ < 2600 || v < 900); e++) {
        let e = (i() - 0.5) * 3200,
          t = (i() - 0.5) * 3200,
          r = yT(e, t);
        if (r < 4 || (Math.abs(e) < 455 && t > 895)) continue;
        let a = n.roadDistance(e, t);
        if (a < 10 || h7.some((n) => Math.hypot(e - n.x, t - n.z) < 20) || (e > 930 && e < 1060 && t > 60 && t < 250))
          continue;
        let o = bT(e, t),
          s = n.heightAt(e, t);
        r < 45
          ? o < 0.3 && v < 900 && (f(`rock`, e, s, t, 0.6 + i() ** 2 * 3.2, i() * 6, 0.2), v++)
          : (o > 0.4 && r < 75) ||
            (a5(e * 0.0055 + 11, t * 0.0055, 3) > 0.04 && g < 4200
              ? (s > 26 || a5(e * 0.003, t * 0.003 + 8, 2) > 0.1
                  ? (f(i() < 0.45 ? `pineB` : `pineA`, e, s - 0.3, t, 0.65 + i() * 0.75, i() * 6, 0.22), a < 14 && p(e, s, t, 0.35))
                  : h(e, t, a < 14),
                g++)
              : i() < 0.08 && g < 4200
                ? (h(e, t, a < 14), g++)
                : _ < 2600 && (f(i() < 0.5 ? `bushB` : `bushA`, e, s - 0.1, t, 0.5 + i() * 0.9, i() * 6, 0.25), _++));
      }
      for (let { kind: t, list: n } of d.values()) {
        let r = u[t],
          i = new InstancedMesh(r.g, r.m, n.length);
        (n.forEach((e, t) => {
          (i.setMatrixAt(t, e.m), i.setColorAt(t, e.c));
        }),
          (i.castShadow = r.shadow),
          (i.receiveShadow = t === `rock`),
          i.computeBoundingSphere(),
          e.add(i));
      }
    })(e, t, a, r),
    await i(),
    {
      ground: a,
      kit: o,
      terrain: u,
      ocean: new TA(e, n),
      garage: d,
      setNight(e) {
        o.setNight(e);
        for (let t of c) t.emissiveIntensity = 0.1 + e * 0.9;
      },
      diagnostics() {
        return { lampPositions: l.lampPositions.length, practicalLights: 5, batches: s.buckets?.size ?? 0 };
      },
    }
  );
}
