// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  CanvasTexture,
  DepthTexture,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from 'three';
import { PLACES } from '../robotaxi/autopilot.js';
import { eO } from '../render/postprocessing.js';
export function __bsViz(g, d) {
  const W = 960,
    H = 600,
    F = 760,
    CX = 480,
    CY = 140,
    CH = 7.5,
    CD = 14,
    PITCH = 0.24,
    NEAR = 1.5;
  const cp = Math.cos(PITCH),
    sp = Math.sin(PITCH);
  const ego = d.ego,
    sh = Math.sin(ego.heading),
    ch = Math.cos(ego.heading);
  // world (x,z) -> car frame [right, forward]
  const loc = (x, z) => [-(x - ego.x) * ch + (z - ego.z) * sh, (x - ego.x) * sh + (z - ego.z) * ch];
  // car frame (right, up, forward) -> camera space
  const cam = (x, y, z) => [x, (y - CH) * cp + (z + CD) * sp, (z + CD) * cp - (y - CH) * sp];
  const scr = (c) => [CX + (F * c[0]) / c[2], CY - (F * c[1]) / c[2]];
  const clip = (pts) => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length],
        ai = a[2] >= NEAR,
        bi = b[2] >= NEAR;
      if (ai) out.push(a);
      if (ai !== bi) {
        const t = (NEAR - a[2]) / (b[2] - a[2]);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]);
      }
    }
    return out;
  };
  const poly = (pts3, fill, stroke, lw) => {
    const c = clip(pts3.map((p) => cam(p[0], p[1], p[2])));
    if (c.length < 3) return;
    g.beginPath();
    c.forEach((p, i) => {
      const s = scr(p);
      i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]);
    });
    g.closePath();
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = lw || 1;
      g.stroke();
    }
  };
  // flat strip along a polyline of car-frame points
  const strip = (pts, offset, width, y, fill, alphaAt) => {
    const sides = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = (b[1] - a[1]) / l,
        nz = -(b[0] - a[0]) / l;
      return [
        [p[0] + nx * (offset - width / 2), y, p[1] + nz * (offset - width / 2)],
        [p[0] + nx * (offset + width / 2), y, p[1] + nz * (offset + width / 2)],
      ];
    });
    for (let i = 0; i < sides.length - 1; i++) {
      if (alphaAt) g.globalAlpha = alphaAt(i / (sides.length - 1));
      poly([sides[i][0], sides[i][1], sides[i + 1][1], sides[i + 1][0]], fill, alphaAt ? null : fill, 1);
    }
    g.globalAlpha = 1;
  };
  const shade = (rgb, k) => `rgb(${rgb.map((v) => Math.min(255, Math.round(v * k))).join(',')})`;

  g.save();
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b0f15');
  bg.addColorStop(0.2, '#1a2028');
  bg.addColorStop(1, '#141920');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.lineJoin = 'round';

  // road surface (lanes plus junction connectors), then lane lines
  const lanes = d.lanes.map((l) => l.map((p) => loc(p[0], p[1])));
  const links = (d.lanes.links || []).map((l) => l.map((p) => loc(p[0], p[1])));
  for (const l of links) strip(l, 0, 3.6, 0, '#2a313b');
  for (const l of lanes) strip(l, 0, 3.6, 0, '#2a313b');
  for (const l of lanes) {
    strip(l, -1.75, 0.12, 0.01, '#77828f');
    strip(l, 1.75, 0.12, 0.01, '#77828f');
  }

  // planned route
  if (d.path.length > 1) {
    const path = [[0, 2.4], ...d.path.map((p) => loc(p[0], p[1]))];
    const col = d.status.mode === 'MANUAL' ? '#8b97a6' : '#2f86ff';
    strip(path, 0, 1.5, 0.03, col, (t) => 0.85 * Math.min(1, (1 - t) * 3));
  }

  // predicted movement of others
  g.fillStyle = 'rgba(160,180,205,0.55)';
  for (const o of [...d.vehicles, ...d.people]) {
    for (const p of (o.predict || []).slice(1)) {
      const q = loc(p[0], p[1]),
        c = cam(q[0], 0.05, q[1]);
      if (c[2] < NEAR) continue;
      const s = scr(c);
      g.beginPath();
      g.arc(s[0], s[1], Math.min(5, (F * 0.12) / c[2]), 0, Math.PI * 2);
      g.fill();
    }
  }

  // extruded side profile: [z, y, widthFactor]
  const prism = (pos, fwd, right, W2, prof, rgb) => {
    const pt = (z, y, x) => [pos[0] + right[0] * x + fwd[0] * z, y, pos[1] + right[1] * x + fwd[1] * z];
    let area = 0;
    prof.forEach((a, i) => {
      const b = prof[(i + 1) % prof.length];
      area += a[0] * b[1] - b[0] * a[1];
    });
    const faces = [];
    for (const side of [-1, 1])
      faces.push({ pts: prof.map((p) => pt(p[0], p[1], side * W2 * p[2])), n: [right[0] * side, 0, right[1] * side] });
    prof.forEach((a, i) => {
      const b = prof[(i + 1) % prof.length];
      let nz = b[1] - a[1],
        ny = -(b[0] - a[0]);
      if (area < 0) {
        nz = -nz;
        ny = -ny;
      }
      const l = Math.hypot(nz, ny) || 1;
      nz /= l;
      ny /= l;
      faces.push({
        pts: [
          pt(a[0], a[1], -W2 * a[2]),
          pt(a[0], a[1], W2 * a[2]),
          pt(b[0], b[1], W2 * b[2]),
          pt(b[0], b[1], -W2 * b[2]),
        ],
        n: [fwd[0] * nz, ny, fwd[1] * nz],
      });
    });
    for (const f of faces) {
      const m = f.pts.reduce(
        (s, p) => [s[0] + p[0] / f.pts.length, s[1] + p[1] / f.pts.length, s[2] + p[2] / f.pts.length],
        [0, 0, 0],
      );
      f.vis = f.n[0] * (0 - m[0]) + f.n[1] * (CH - m[1]) + f.n[2] * (-CD - m[2]) > 0;
      f.depth = cam(m[0], m[1], m[2])[2];
    }
    faces
      .filter((f) => f.vis)
      .sort((a, b) => b.depth - a.depth)
      .forEach((f) => {
        const col = shade(rgb, 0.62 + 0.38 * Math.max(0, f.n[1]) + 0.1 * Math.max(0, -f.n[2]));
        poly(f.pts, col, col, 0.8);
      });
  };

  const vehicle = (pos, fwd, right, half, rgb, braking) => {
    const big = half > 3,
      L = half,
      w = big ? 1.25 : 0.95;
    const at = (z, x) => [pos[0] + right[0] * x + fwd[0] * z, pos[1] + right[1] * x + fwd[1] * z];
    // soft contact shadow
    poly(
      [
        [L + 0.25, w + 0.2],
        [L + 0.25, -w - 0.2],
        [-L - 0.25, -w - 0.2],
        [-L - 0.25, w + 0.2],
      ].map(([z, x]) => {
        const p = at(z, x);
        return [p[0], 0.02, p[1]];
      }),
      'rgba(0,0,0,0.42)',
    );
    const wheels = [];
    for (const z of [-L * 0.62, L * 0.62])
      for (const x of [-w + 0.15, w - 0.15]) {
        const p = at(z, x);
        wheels.push({ p, depth: cam(p[0], 0.35, p[1])[2] });
      }
    const centre = cam(pos[0], 0.35, pos[1])[2];
    const wheel = (o) =>
      prism(
        o.p,
        fwd,
        right,
        0.14,
        [
          [-0.36, 0.14, 1],
          [-0.24, 0, 1],
          [0.24, 0, 1],
          [0.36, 0.14, 1],
          [0.36, 0.52, 1],
          [0.24, 0.68, 1],
          [-0.24, 0.68, 1],
          [-0.36, 0.52, 1],
        ],
        [22, 25, 30],
      );
    wheels.filter((o) => o.depth > centre).forEach(wheel);
    if (big) {
      prism(
        pos,
        fwd,
        right,
        w,
        [
          [-L, 0.45, 1],
          [L, 0.45, 1],
          [L, 2.5, 0.97],
          [L - 0.3, 2.9, 0.94],
          [-L, 2.9, 0.96],
        ],
        rgb,
      );
    } else {
      prism(
        pos,
        fwd,
        right,
        w,
        [
          [-L, 0.38, 0.92],
          [L * 0.9, 0.34, 0.9],
          [L, 0.55, 0.86],
          [L * 0.93, 0.76, 0.9],
          [L * 0.45, 0.96, 1],
          [-L * 0.85, 1.02, 1],
          [-L, 0.88, 0.93],
        ],
        rgb,
      );
      wheels.filter((o) => o.depth <= centre).forEach(wheel);
      // glasshouse and roof
      prism(
        pos,
        fwd,
        right,
        w,
        [
          [-L * 0.82, 1.0, 0.92],
          [L * 0.45, 0.96, 0.92],
          [L * 0.06, 1.43, 0.7],
          [-L * 0.38, 1.47, 0.7],
        ],
        [52, 62, 76],
      );
      prism(
        pos,
        fwd,
        right,
        w,
        [
          [-L * 0.38, 1.47, 0.7],
          [L * 0.06, 1.43, 0.7],
          [-L * 0.02, 1.49, 0.62],
          [-L * 0.3, 1.52, 0.62],
        ],
        rgb,
      );
    }
    if (big) wheels.filter((o) => o.depth <= centre).forEach(wheel);
    // tail lights, only when the rear faces the camera
    const rear = at(-L - 0.02, 0);
    if (-fwd[0] * -rear[0] + -fwd[1] * (-CD - rear[1]) > 0) {
      const panel = (x0, x1, y0, y1, fill) =>
        poly(
          [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
          ].map(([a, y]) => {
            const p = at(-L - 0.02, a);
            return [p[0], y, p[1]];
          }),
          fill,
        );
      panel(-w * 0.86, w * 0.86, 0.38, 0.56, '#20252c');
      panel(-w * 0.82, w * 0.82, 0.78, 0.84, braking ? '#ff3b30' : '#8e2a27');
      for (const x of [-w * 0.68, w * 0.68]) panel(x - 0.2, x + 0.2, 0.74, 0.88, braking ? '#ff3b30' : '#b0302b');
      if (!big) panel(-0.27, 0.27, 0.6, 0.72, '#d9dee5');
    }
  };

  const items = [];
  const add = (pos, draw) => {
    const depth = cam(pos[0], 0.8, pos[1])[2];
    if (depth > NEAR + 2) items.push({ depth, draw });
  };

  for (const v of d.vehicles) {
    const pos = loc(v.x, v.z),
      dh = v.heading - ego.heading;
    add(pos, () =>
      vehicle(
        pos,
        [-Math.sin(dh), Math.cos(dh)],
        [Math.cos(dh), Math.sin(dh)],
        v.half,
        v.blocking ? [255, 160, 40] : [150, 160, 174],
        v.braking,
      ),
    );
  }
  add([0, 0], () => vehicle([0, 0], [0, 1], [1, 0], ego.half || 2.3, [236, 240, 245], false));

  for (const person of d.people) {
    const pos = loc(person.x, person.z);
    add(pos, () => {
      const c = cam(pos[0], 0, pos[1]),
        k = F / c[2],
        col = person.blocking ? '#ffa628' : '#c3ccd8';
      const P = (y) => scr(cam(pos[0], y, pos[1]));
      const line = (a, b, w) => {
        g.lineWidth = w * k;
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
        g.stroke();
      };
      const feet = P(0),
        hip = P(0.82),
        neck = P(1.42),
        head = P(1.67);
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.beginPath();
      g.ellipse(feet[0], feet[1], 0.38 * k, 0.14 * k, 0, 0, Math.PI * 2);
      g.fill();
      g.lineCap = 'round';
      g.strokeStyle = col;
      line(hip, [feet[0] - 0.14 * k, feet[1]], 0.17);
      line(hip, [feet[0] + 0.14 * k, feet[1]], 0.17);
      line(hip, neck, 0.36);
      g.fillStyle = col;
      g.beginPath();
      g.arc(head[0], head[1], 0.17 * k, 0, Math.PI * 2);
      g.fill();
    });
  }

  for (const o of d.obstacles) {
    const pos = loc(o.x, o.z);
    add(pos, () =>
      prism(
        pos,
        [0, 1],
        [1, 0],
        0.3,
        [
          [-0.3, 0, 1],
          [0.3, 0, 1],
          [0.07, 0.8, 0.2],
          [-0.07, 0.8, 0.2],
        ],
        [255, 122, 45],
      ),
    );
  }

  const post = (pos, top) => {
    const a = scr(cam(pos[0], 0, pos[1])),
      b = scr(cam(pos[0], top, pos[1])),
      k = F / cam(pos[0], top, pos[1])[2];
    g.strokeStyle = '#66717f';
    g.lineWidth = Math.max(1.5, 0.12 * k);
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
    return { x: b[0], y: b[1], k };
  };
  for (const l of d.lights) {
    const pos = loc(l.x, l.z);
    add(pos, () => {
      const t = post(pos, 3.4),
        w = 0.46 * t.k,
        h = 1.25 * t.k;
      g.fillStyle = '#07090c';
      g.beginPath();
      g.roundRect(t.x - w / 2, t.y - h, w, h, w * 0.3);
      g.fill();
      ['red', 'amber', 'green'].forEach((state, i) => {
        const on = l.state === state,
          col = ['#ff453a', '#ffc02e', '#32e06a'][i],
          y = t.y - h + h * (0.2 + i * 0.3);
        g.save();
        if (on) {
          g.shadowColor = col;
          g.shadowBlur = 16;
        }
        g.fillStyle = on ? col : '#242a31';
        g.beginPath();
        g.arc(t.x, y, w * 0.3, 0, Math.PI * 2);
        g.fill();
        g.restore();
      });
    });
  }
  for (const s of d.signs) {
    const pos = loc(s.x, s.z);
    add(pos, () => {
      const t = post(pos, 2.2),
        r = 0.52 * t.k,
        stop = s.label === 'STOP',
        limit = /^\d+$/.test(s.label);
      g.beginPath();
      if (stop)
        for (let i = 0; i < 8; i++) {
          const a = Math.PI / 8 + (i * Math.PI) / 4;
          g.lineTo(t.x + r * Math.cos(a), t.y - r + r * Math.sin(a));
        }
      else g.arc(t.x, t.y - r, r, 0, Math.PI * 2);
      g.closePath();
      g.fillStyle = stop ? '#d8332a' : limit ? '#fff' : '#2f6fd6';
      g.fill();
      if (limit) {
        g.strokeStyle = '#d8332a';
        g.lineWidth = r * 0.24;
        g.stroke();
      }
      g.fillStyle = limit ? '#14171c' : '#fff';
      g.font = `700 ${r * (s.label.length > 2 ? 0.55 : 0.85)}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(s.label, t.x, t.y - r);
      g.textBaseline = 'alphabetic';
    });
  }

  items.sort((a, b) => b.depth - a.depth).forEach((i) => i.draw());

  // fade the far distance into the background
  const fog = g.createLinearGradient(0, 30, 0, 170);
  fog.addColorStop(0, 'rgba(14,18,25,1)');
  fog.addColorStop(1, 'rgba(14,18,25,0)');
  g.fillStyle = fog;
  g.fillRect(0, 0, W, 170);
  g.restore();
}
export function __bsGfx(renderer) {
  const composer = renderer.composer,
    out = composer.passes[composer.passes.length - 1];
  const scene = composer.readBuffer;
  const depth = new DepthTexture(1, 1);
  scene.depthTexture = depth;
  scene.dispose();
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { tDepth: { value: depth }, uProj: { value: [1, 1, 0.1, 1000] } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDepth; uniform float uProj[4]; uniform vec2 uTexel; varying vec2 vUv;
      vec3 posAt(vec2 uv) {
        uv = (floor(uv / uTexel) + 0.5) * uTexel;
        float d = texture2D(tDepth, uv).x;
        float z = uProj[2] * uProj[3] / (uProj[3] - d * (uProj[3] - uProj[2]));
        return vec3((uv * 2.0 - 1.0) * vec2(uProj[0], uProj[1]) * z, z);
      }
      void main() {
        vec3 P = posAt(vUv);
        if (P.z > 130.0) { gl_FragColor = vec4(1.0, P.z, 0.0, 1.0); return; }
        vec3 r = posAt(vUv + vec2(uTexel.x, 0.0)) - P, l = P - posAt(vUv - vec2(uTexel.x, 0.0));
        vec3 u = posAt(vUv + vec2(0.0, uTexel.y)) - P, b = P - posAt(vUv - vec2(0.0, uTexel.y));
        vec3 n = normalize(cross(abs(u.z) < abs(b.z) ? u : b, abs(r.z) < abs(l.z) ? r : l));
        float R = clamp(P.z * 0.12, 0.08, 1.1);
        vec2 ruv = min(vec2(R) / (2.0 * P.z * vec2(uProj[0], uProj[1])), vec2(0.12));
        vec2 cell = mod(floor(gl_FragCoord.xy), 4.0);
        float rot = 6.2831853 * (cell.x * 4.0 + cell.y) / 16.0;
        float occ = 0.0;
        for (int i = 0; i < 16; i++) {
          float t = (float(i) + 0.5) / 16.0, a = float(i) * 2.3999632 + rot;
          vec3 v = posAt(vUv + vec2(cos(a), sin(a)) * t * ruv) - P;
          float len = length(v) + 1e-4;
          occ += max(dot(n, v) / len - 0.1, 0.0) * (1.0 - smoothstep(R * 0.7, R * 1.8, len));
        }
        float ao = 1.0 - clamp(occ / 16.0 * 2.6, 0.0, 0.72);
        gl_FragColor = vec4(mix(ao, 1.0, smoothstep(70.0, 130.0, P.z)), P.z, 0.0, 1.0);
      }`,
  });
  material.uniforms.uTexel = { value: new Vector2(1, 1) };
  const quad = new eO(material);
  const pass = {
    enabled: true,
    needsSwap: false,
    renderToScreen: false,
    setSize(w, h) {
      const hw = Math.max(1, w >> 1),
        hh = Math.max(1, h >> 1);
      target.setSize(hw, hh);
      material.uniforms.uTexel.value.set(1 / w, 1 / h);
      out.uniforms.uAoTexel.value.set(1 / hw, 1 / hh);
    },
    render(gl) {
      const c = renderer.camera,
        p = c.projectionMatrix.elements;
      material.uniforms.uProj.value = [1 / p[0], 1 / p[5], c.near, c.far];
      gl.setRenderTarget(target);
      quad.render(gl);
    },
    dispose() {
      target.dispose();
      depth.dispose();
      material.dispose();
      quad.dispose();
    },
  };
  out.uniforms.tAO = { value: target.texture };
  out.uniforms.uAoTexel = { value: new Vector2(1, 1) };
  let f = out.material.fragmentShader;
  f = f.replace(
    'varying vec2 vUv;',
    `varying vec2 vUv;
    uniform sampler2D tAO; uniform vec2 uAoTexel;
    float softAO() {
      float zc = texture2D(tAO, vUv).g, sum = 0.0, total = 1e-4;
      for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) {
        vec2 s = texture2D(tAO, vUv + (vec2(float(x), float(y)) - 1.5) * uAoTexel).rg;
        float w = max(0.0, 1.0 - abs(s.g - zc) / (0.04 * zc + 0.15)) + 1e-4;
        sum += s.r * w; total += w;
      }
      return sum / total;
    }`,
  );
  f = f.replace('// tone mapping', 'gl_FragColor.rgb *= softAO();');
  const end = f.lastIndexOf('}');
  f =
    f.slice(0, end) +
    `
      vec3 col = clamp(gl_FragColor.rgb, 0.0, 1.0);
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.18);
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(lum), col, 1.1);
      col += vec3(0.014, 0.005, -0.012) * smoothstep(0.5, 1.0, lum) + vec3(-0.006, 0.0, 0.01) * (1.0 - smoothstep(0.0, 0.4, lum));
      col *= 1.0 - 0.2 * smoothstep(0.35, 0.95, length((vUv - 0.5) * vec2(1.0, 0.85)) * 1.3);
      gl_FragColor.rgb = col;
    ` +
    f.slice(end);
  out.material.fragmentShader = f;
  renderer.ao?.dispose();
  renderer.ao = pass;
  composer.insertPass(pass, 1);
}
var __bsShadowTex;
export function __bsBlob(model, spec) {
  if (!__bsShadowTex) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const g = c.getContext('2d');
    g.shadowColor = '#fff';
    g.shadowBlur = 22;
    g.shadowOffsetX = 1000;
    g.fillStyle = '#fff';
    g.beginPath();
    g.roundRect(26 - 1000, 34, 76, 188, 26);
    g.fill();
    __bsShadowTex = new CanvasTexture(c);
  }
  const mesh = new Mesh(
    new PlaneGeometry(spec.shape.width * 1.5, spec.shape.length * 1.3),
    new MeshBasicMaterial({
      map: __bsShadowTex,
      color: 0,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  mesh.renderOrder = 1;
  model.root.add(mesh);
}
export function __bsFsd(game) {
  if (game.mode !== 'drive') return game.hud.toast('Get into your car to start FSD.');
  const me = game.car.position,
    far = (p) => Math.hypot(p.x - me.x, p.z - me.z);
  if (game.nav && far(game.nav) > 40) return game.robotaxi.driveTo(game.nav);
  const spots = PLACES.filter((p) => p.kind === 'curb' && far(p) > 250).sort(() => Math.random() - 0.5);
  for (const spot of spots.slice(0, 5)) {
    if (game.robotaxi.driveTo(spot)) {
      game.hud.toast(`FSD: driving to ${spot.name}. Choose another place on your phone (P).`);
      return;
    }
  }
}
