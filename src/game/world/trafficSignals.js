// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
} from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { mergeGeometries } from '../core/geometry.js';
import { ROAD_GRID_NODES } from './layout.js';
import { VICE, VICE_JUNCTIONS, VICE_SIGNALS } from './viceLayout.js';
import SUPPLEMENTAL_POLES from '../../world/data/cybercab/expansion-traffic-light-poles.json';
import { SC, wC, xC } from '../traffic/laneNetwork.js';
import { bD, yD } from '../traffic/trafficCars.js';
export var TrafficSignals = class {
  signs;
  signals;
  lamps = new Map();
  viceSignalHeads = 0;
  viceCrosswalkApproaches = 0;
  mappedSupplementalPoles = 0;
  constructor(e, t, n, r) {
        const supplementalByArm = new Map();
    const groupedPoles = new Map();
    for (const pole of SUPPLEMENTAL_POLES) {
      if (!groupedPoles.has(pole.intersectionId)) groupedPoles.set(pole.intersectionId, []);
      groupedPoles.get(pole.intersectionId).push(pole);
    }
    for (const poles of groupedPoles.values()) {
      const centreX = poles.reduce((sum, pole) => sum + pole.position.x, 0) / poles.length;
      const centreZ = poles.reduce((sum, pole) => sum + pole.position.z, 0) / poles.length;
      const worldX = VICE.ox + centreX;
      const worldZ = VICE.oz + centreZ;
      const node = VICE_JUNCTIONS.reduce((nearest, candidate) => {
        const current = Math.hypot(candidate.x - worldX, candidate.z - worldZ);
        return !nearest || current < nearest.distance ? { candidate, distance: current } : nearest;
      }, null);
      if (!node || node.distance > 12) continue;
      const junction = ROAD_GRID_NODES.indexOf(node.candidate);
      if (junction < 0) continue;
      for (const pole of poles) {
        const arm = pole.approach.toLowerCase();
        if (!['n', 's', 'e', 'w'].includes(arm)) continue;
        supplementalByArm.set(`${junction}:${arm}`, {
          id: pole.id,
          x: VICE.ox + pole.position.x,
          z: VICE.oz + pole.position.z,
          poleHeight: pole.poleHeightMeters,
          mountHeight: pole.mountHeightMeters,
        });
      }
    }
    this.mappedSupplementalPoles = supplementalByArm.size;
    let i = (function (e, supplementalByArm) {
      let t = [],
        n = [];
      ROAD_GRID_NODES.forEach((e, r) => {
        [`n`, `s`, `e`, `w`].forEach((i) => {
          if (!e.open[i]) return;
          let [a, o] = yD[i],
            s = (t) => [e.x + a * t + o * 7.2, e.z + o * t - a * 7.2],
            c = Math.atan2(a, o),
            l = SC(r, i);
          if (l === `signal`) {
            const sourcePole = supplementalByArm.get(`${r}:${i}`);
            const [e, t] = sourcePole ? [sourcePole.x, sourcePole.z] : s(9.6);
            n.push({
              junction: r,
              arm: i,
              x: e,
              z: t,
              poleHeight: sourcePole?.poleHeight ?? 3.6,
              mountHeight: sourcePole?.mountHeight ?? 3.9,
              sourcePoleId: sourcePole?.id ?? null,
            });
          }
          if (l === `stop`) {
            let [e, n] = s(10.5);
            t.push({ type: `stop`, x: e, z: n, heading: c });
          }
          if (l === `yield`) {
            let [e, n] = s(13);
            t.push({ type: `roundabout`, x: e, z: n, heading: c });
          }
          if (l === `none` && xC(r) === `plain`) {
            let [e, n] = s(11);
            t.push({ type: `crossing`, x: e, z: n, heading: c });
          }
        });
      });
      let r = (n, r, i, a) => {
        let o = e.roads.find((e) => e.def.id === n),
          s = o.points[r < 0 ? o.points.length + r : r],
          c = i ? 1 : -1;
        t.push({
          type: a,
          x: s.x - s.tz * 7.6 * c,
          z: s.z + s.tx * 7.6 * c,
          heading: Math.atan2(-s.tx * c, -s.tz * c),
        });
      };
      return (
        r(`ring_a`, 6, !0, `limit70`),
        r(`ring_b`, -7, !1, `limit70`),
        r(`ring_a`, 3, !1, `limit50`),
        r(`ring_b`, -4, !0, `limit50`),
        r(`hill`, 6, !0, `limit50`),
        t.push(
          { type: `limit50`, x: -247.2, z: 1209, heading: -Math.PI / 2 },
          { type: `limit50`, x: 247.2, z: 1191, heading: Math.PI / 2 },
        ),
        { signs: t, signals: n }
      );
    })(n, supplementalByArm);
    ((this.signs = i.signs), (this.signals = i.signals));
    let a = [],
      o = [],
      s = [],
      c = [],
      l = (e, r, i) => {
        let o = n.heightAt(e, r);
        return (
          a.push(new CylinderGeometry(0.06, 0.08, i, 8).translate(e, o + i / 2 + 0.1, r)),
          t.createCollider(RAPIER.ColliderDesc.cylinder(i / 2, 0.09).setTranslation(e, o + i / 2, r)),
          o
        );
      },
      u = new Map(),
      d = new PlaneGeometry(0.8, 0.8);
    for (let t of this.signs) {
      let n = l(t.x, t.z, 2.3),
        r = u.get(t.type);
      r ||
        u.set(
          t.type,
          (r = new MeshStandardMaterial({ map: bD(t.type), transparent: !0, alphaTest: 0.5, roughness: 0.5 })),
        );
      let i = new Mesh(d, r);
      (i.position.set(t.x + Math.sin(t.heading) * 0.09, n + 2.55, t.z + Math.cos(t.heading) * 0.09),
        (i.rotation.y = t.heading),
        e.add(i));
    }
    let f = new Map();
    for (let e of this.signals) {
      const base = l(e.x, e.z, e.poleHeight ?? 3.6);
      const [n, r] = yD[e.arm];
      const i = Math.atan2(n, r);
      const mountHeight = e.mountHeight ?? 3.9;
      a.push(new BoxGeometry(0.42, 1.15, 0.32).rotateY(i).translate(e.x, base + mountHeight, e.z));
      [`red`, `amber`, `green`].forEach((colour, index) => {
        const key = `${e.junction}:${e.arm === `n` || e.arm === `s` ? `n` : `e`}:${colour}`;
        const geometry = new CircleGeometry(0.13, 16).rotateY(i)
          .translate(e.x + n * 0.17, base + mountHeight + 0.35 - index * 0.34, e.z + r * 0.17);
        (f.get(key) ?? f.set(key, []).get(key)).push(geometry);
      });
      if (e.sourcePoleId) this.mappedSupplementalPoles++;
    }
    for (let [t, n] of f) {
      let r = new MeshStandardMaterial({
        color: 1710618,
        emissive: { red: 0xff2a1e, amber: 0xffb000, green: 2023546 }[t.split(`:`)[2]],
        emissiveIntensity: 0.05,
      });
      (this.lamps.set(t, r), e.add(new Mesh(mergeGeometries(n), r)));
    }
    // Zebra crossings on every approach of the Cybercab's 16 signalised junctions.
    // The existing lane controller and signal-cycle state remain authoritative.
    const viceSignalKeys = new Set(VICE_SIGNALS);
    for (const node of VICE_JUNCTIONS) {
      if (!viceSignalKeys.has(`${node.x},${node.z}`)) continue;
      for (const arm of [`n`, `s`, `e`, `w`]) {
        if (!node.open[arm]) continue;
        const [dx, dz] = yD[arm];
        const heading = Math.atan2(dx, dz);
        const centreX = node.x + dx * 6.4;
        const centreZ = node.z + dz * 6.4;
        for (let stripe = 0; stripe < 6; stripe++) {
          const geometry = new PlaneGeometry(6.7, 0.34).rotateX(-Math.PI / 2);
          geometry.translate(0, 0, (stripe - 2.5) * 0.62);
          o.push(geometry.rotateY(heading).translate(centreX, 3.068, centreZ));
        }
        this.viceCrosswalkApproaches++;
      }
    }
    this.viceSignalHeads = this.signals.filter((signal) => {
      const node = ROAD_GRID_NODES[signal.junction];
      return node && viceSignalKeys.has(`${node.x},${node.z}`);
    }).length;
    for (let e of r.lanes) {
      if (!e.end || e.end.control === `none`) continue;
      let t = e.pts[e.pts.length - 1],
        n = e.pts[e.pts.length - 2],
        r = Math.atan2(t[0] - n[0], t[1] - n[1]),
        i = e.end.control === `yield`;
      for (let e of i ? [-2, -1, 0, 1, 2] : [0]) {
        let n = new PlaneGeometry(i ? 0.7 : 5.4, 0.35).rotateX(-Math.PI / 2);
        (n.translate(e * 1.15, 0, -0.25), o.push(n.rotateY(r).translate(t[0], 3.065, t[1])));
      }
    }
    ROAD_GRID_NODES.forEach((e, n) => {
      if (xC(n) === `roundabout`) {
        (s.push(new CylinderGeometry(3.8, 3.8 + 0.15, 0.3, 32).translate(e.x, 3.19, e.z)),
          c.push(
            new SphereGeometry(3.8 - 0.6, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2)
              .scale(1, 0.3, 1)
              .translate(e.x, 3.33, e.z),
          ),
          t.createCollider(RAPIER.ColliderDesc.cylinder(0.2, 3.8).setTranslation(e.x, 3.2, e.z)));
        for (let t = 0; t < 24; t++) {
          let n = new PlaneGeometry(0.16, 0.8).rotateX(-Math.PI / 2).rotateY((t / 24) * Math.PI * 2 + Math.PI / 2),
            r = (t / 24) * Math.PI * 2;
          o.push(n.translate(e.x + Math.sin(r) * (3.8 + 0.6), 3.065, e.z + Math.cos(r) * (3.8 + 0.6)));
        }
      }
    });
    let p = (t, n, r) => {
      if (!t.length) return;
      let i = new Mesh(mergeGeometries(t), n);
      ((i.castShadow = r), (i.receiveShadow = !0), e.add(i));
    };
    (p(a, new MeshStandardMaterial({ color: 3159869, metalness: 0.7, roughness: 0.45 }), !0),
      p(
        o,
        new MeshStandardMaterial({
          color: 0xe4e1d6,
          roughness: 0.8,
          polygonOffset: !0,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        }),
        !1,
      ),
      p(s, new MeshStandardMaterial({ color: 0xcfc8ba, roughness: 0.85 }), !0),
      p(c, new MeshStandardMaterial({ color: 5208636, roughness: 0.95 }), !1));
  }
  diagnostics() {
    return {
      totalSignalHeads: this.signals.length,
      viceSignalJunctions: VICE_SIGNALS.length,
      viceSignalHeads: this.viceSignalHeads,
      supplementalSourcePoles: SUPPLEMENTAL_POLES.length,
      mappedSupplementalPoles: this.mappedSupplementalPoles,
      viceCrosswalkApproaches: this.viceCrosswalkApproaches,
      viceCrosswalkStripes: this.viceCrosswalkApproaches * 6,
    };
  }
  update(e) {
    for (let [t, n] of this.lamps) {
      let [r, i, a] = t.split(`:`);
      n.emissiveIntensity = wC(e, Number(r), i) === a ? 2.6 : 0.05;
    }
  }
};
