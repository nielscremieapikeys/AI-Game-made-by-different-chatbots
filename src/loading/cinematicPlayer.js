import * as THREE from 'three';
import { CINEMATIC_SCENES, getCinematicFrame, getCinematicDiagnostics } from './cinematicTimeline.js';

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function createResources() {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const instances = new Set();
  const cache = new Map();
  const geometry = (key, factory) => {
    if (!cache.has(key)) {
      const value = factory();
      cache.set(key, value);
      geometries.add(value);
    }
    return cache.get(key);
  };
  return {
    box: () => geometry('box', () => new THREE.BoxGeometry(1, 1, 1)),
    sphere: () => geometry('sphere', () => new THREE.SphereGeometry(1, 12, 8)),
    cylinder: () => geometry('cylinder', () => new THREE.CylinderGeometry(1, 1, 1, 10)),
    plane: () => geometry('plane', () => new THREE.PlaneGeometry(1, 1)),
    geometry,
    trackTexture(texture) { textures.add(texture); },
    trackInstance(item) { instances.add(item); },
    material(color, options = {}) {
      const material = new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.08, ...options });
      materials.add(material);
      return material;
    },
    basic(color, options = {}) {
      const material = new THREE.MeshBasicMaterial({ color, ...options });
      materials.add(material);
      return material;
    },
    shader(options) {
      const material = new THREE.ShaderMaterial(options);
      materials.add(material);
      return material;
    },
    dispose() {
      for (const item of instances) item.dispose?.();
      for (const material of materials) material.dispose();
      for (const texture of textures) texture.dispose();
      for (const item of geometries) item.dispose();
      instances.clear();
      textures.clear();
      materials.clear();
      geometries.clear();
      cache.clear();
    },
  };
}

function makeDataTexture(resources, data, size, { repeat = [1, 1], colorSpace = THREE.SRGBColorSpace } = {}) {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = colorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  resources.trackTexture(texture);
  return texture;
}

function colorBytes(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function facadeTextures(resources, base, night, seed) {
  const size = 128;
  const albedo = new Uint8Array(size * size * 4);
  const emissive = new Uint8Array(size * size * 4);
  const random = seeded(seed);
  const baseColor = colorBytes(base);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4;
      const noise = (random() - 0.5) * 18;
      const cell = Math.floor(x / 24) * 17 + Math.floor(y / 32) * 31 + seed;
      const lit = ((cell * 1664525 + 1013904223) >>> 0) / 4294967296 > 0.32;
      const window = lit && x % 24 >= 5 && x % 24 <= 17 && y % 32 >= 7 && y % 32 <= 22;
      const floorLine = y % 32 < 2;
      const windowColor = night ? [255, 211, 137] : [83, 119, 137];
      const color = window ? windowColor : baseColor;
      const shade = floorLine ? -24 : noise;
      albedo[index] = Math.max(0, Math.min(255, color[0] + shade));
      albedo[index + 1] = Math.max(0, Math.min(255, color[1] + shade));
      albedo[index + 2] = Math.max(0, Math.min(255, color[2] + shade));
      albedo[index + 3] = 255;
      const glow = window && night ? 1 : 0;
      emissive[index] = glow ? 255 : 0;
      emissive[index + 1] = glow ? 174 : 0;
      emissive[index + 2] = glow ? 80 : 0;
      emissive[index + 3] = 255;
    }
  }
  return {
    map: makeDataTexture(resources, albedo, size),
    emissiveMap: makeDataTexture(resources, emissive, size),
  };
}

function surfaceTexture(resources, base, kind, seed, repeat = [1, 1]) {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const random = seeded(seed);
  const color = colorBytes(base);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4;
      let shade = (random() - 0.5) * (kind === 'asphalt' ? 34 : 22);
      if (kind === 'paver' && (x % 32 < 2 || y % 32 < 2)) shade -= 38;
      if (kind === 'asphalt' && random() < 0.012) shade -= 48;
      data[index] = Math.max(0, Math.min(255, color[0] + shade));
      data[index + 1] = Math.max(0, Math.min(255, color[1] + shade));
      data[index + 2] = Math.max(0, Math.min(255, color[2] + shade));
      data[index + 3] = 255;
    }
  }
  return makeDataTexture(resources, data, size, { repeat });
}

function addGround(scene, resources, color, seed) {
  const material = resources.material(0xffffff, {
    map: surfaceTexture(resources, color, 'ground', seed, [24, 24]),
    roughness: 0.96,
  });
  groundPlane(scene, resources, material, [500, 500], [0, -0.12, 0]);
}

function box(parent, resources, material, size, position, rotation = null) {
  const mesh = new THREE.Mesh(resources.box(), material);
  mesh.scale.set(size[0], size[1], size[2]);
  mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

function sphere(parent, resources, material, size, position) {
  const mesh = new THREE.Mesh(resources.sphere(), material);
  mesh.scale.set(size[0], size[1], size[2]);
  mesh.position.set(position[0], position[1], position[2]);
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, resources, material, radius, height, position, rotation = null) {
  const mesh = new THREE.Mesh(resources.cylinder(), material);
  mesh.scale.set(radius, height, radius);
  mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

function groundPlane(parent, resources, material, size, position, rotation = [-Math.PI / 2, 0, 0]) {
  const mesh = new THREE.Mesh(resources.plane(), material);
  mesh.scale.set(size[0], size[1], 1);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

function makeSky(scene, resources, { top, bottom, sun, direction = [0.4, 0.7, -0.5] }) {
  const geometry = resources.geometry('sky', () => new THREE.SphereGeometry(450, 24, 12));
  const material = resources.shader({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(top) },
      bottomColor: { value: new THREE.Color(bottom) },
      sunColor: { value: new THREE.Color(sun) },
      sunDirection: { value: new THREE.Vector3(...direction).normalize() },
    },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDirection;
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform vec3 sunColor;
      uniform vec3 sunDirection;
      void main() {
        float height = clamp(vDirection.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 color = mix(bottomColor, topColor, pow(height, 0.82));
        float sunAmount = max(dot(normalize(vDirection), normalize(sunDirection)), 0.0);
        color += sunColor * (pow(sunAmount, 420.0) * 2.2 + pow(sunAmount, 14.0) * 0.12);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -20;
  scene.add(mesh);
  return mesh;
}

function makeOcean(scene, resources, { color = 0x17485d, shallow = 0x4b9bad, y = -0.35 } = {}) {
  const geometry = resources.geometry('ocean', () => new THREE.PlaneGeometry(650, 650, 28, 28));
  const material = resources.shader({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(color) },
      uShallow: { value: new THREE.Color(shallow) },
    },
    vertexShader: `
      uniform float uTime;
      varying float vWave;
      varying vec2 vPosition;
      void main() {
        vec3 p = position;
        float wave = sin(p.x * 0.075 + uTime * 1.15) * 0.42
          + sin(p.y * 0.11 - uTime * 0.82) * 0.22
          + sin((p.x + p.y) * 0.04 + uTime * 0.55) * 0.16;
        p.z += wave;
        vWave = wave;
        vPosition = p.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform float uTime;
      varying float vWave;
      varying vec2 vPosition;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float broad = sin(vPosition.x * 0.055 + uTime * 0.7) * 0.28;
        float crossWave = sin(vPosition.y * 0.083 - uTime * 0.62 + sin(vPosition.x * 0.025) * 2.0) * 0.2;
        float detail = (noise(vPosition * 0.12 + vec2(uTime * 0.12, -uTime * 0.08)) - 0.5) * 0.42;
        float height = broad + crossWave + detail + vWave * 0.08;
        vec3 color = mix(uDeep, uShallow, clamp(0.43 + height * 0.3, 0.0, 1.0));
        float curvedGlint = sin(vPosition.x * 0.16 + sin(vPosition.y * 0.06) * 2.4 - vPosition.y * 0.11 + uTime * 1.4);
        float glint = pow(max(0.0, curvedGlint), 28.0);
        color += vec3(0.42, 0.68, 0.72) * glint * 0.07;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  scene.add(mesh);
  return { mesh, update: (time) => { material.uniforms.uTime.value = time; } };
}

function makeRoad(scene, resources, { width = 14, length = 260, x = 0, z = 0, night = false } = {}) {
  const group = new THREE.Group();
  const road = resources.material(0xffffff, {
    map: surfaceTexture(resources, night ? 0x111a25 : 0x303941, 'asphalt', night ? 91 : 37, [3, 24]),
    roughness: night ? 0.2 : 0.86,
    metalness: night ? 0.55 : 0.05,
  });
  const sidewalk = resources.material(0xffffff, {
    map: surfaceTexture(resources, night ? 0x27313b : 0x8b8d87, 'paver', night ? 92 : 38, [2, 32]),
    roughness: 0.9,
  });
  const paint = resources.material(night ? 0xc4c6b5 : 0xe7e1c9, { emissive: night ? 0x373528 : 0x000000, emissiveIntensity: night ? 0.3 : 0 });
  box(group, resources, road, [width, 0.16, length], [x, 0, z]);
  box(group, resources, sidewalk, [3, 0.28, length], [x - width / 2 - 1.5, 0.12, z]);
  box(group, resources, sidewalk, [3, 0.28, length], [x + width / 2 + 1.5, 0.12, z]);
  for (let line = -length / 2 + 8; line < length / 2; line += 12) {
    box(group, resources, paint, [0.16, 0.025, 5], [x, 0.1, z + line]);
  }
  for (let stripe = -4; stripe <= 4; stripe += 1) {
    box(group, resources, paint, [1.1, 0.03, 3.2], [x + stripe * 1.35, 0.11, z + length * 0.28]);
  }
  scene.add(group);
  return group;
}

function makeBuilding(scene, resources, {
  x, z, width = 8, height = 18, depth = 8, color = 0x66727a, night = false, seed = 1,
}) {
  const group = new THREE.Group();
  const random = seeded(seed);
  const facade = facadeTextures(resources, color, night, seed);
  const body = resources.material(0xffffff, {
    map: facade.map,
    emissiveMap: night ? facade.emissiveMap : null,
    emissive: night ? 0xffffff : 0x000000,
    emissiveIntensity: night ? 0.42 : 0.08,
    roughness: 0.78,
    metalness: 0.08,
  });
  const windowMaterial = resources.material(night ? 0xffd58a : 0x8fb5c4, {
    emissive: night ? 0xffb44f : 0x284a5a,
    emissiveIntensity: night ? 1.0 : 0.25,
    roughness: 0.28,
  });
  const roof = resources.material(0x303a43, { roughness: 0.85 });
  box(group, resources, body, [width, height, depth], [0, height / 2, 0]);
  box(group, resources, roof, [width + 0.5, 0.5, depth + 0.5], [0, height + 0.25, 0]);
  const columns = Math.max(2, Math.floor(width / 2.2));
  const rows = Math.max(2, Math.floor(height / 3.2));
  const windows = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      if (random() < 0.18) continue;
      const wx = -width / 2 + 1 + column * ((width - 2) / Math.max(1, columns - 1));
      const wy = 2 + row * ((height - 3) / Math.max(1, rows - 1));
      windows.push([wx, wy, depth / 2 + 0.04]);
    }
  }
  if (windows.length) {
    const windowBatch = new THREE.InstancedMesh(resources.box(), windowMaterial, windows.length);
    const transform = new THREE.Object3D();
    windows.forEach(([wx, wy, wz], index) => {
      transform.position.set(wx, wy, wz);
      transform.scale.set(0.72, 0.85, 0.06);
      transform.updateMatrix();
      windowBatch.setMatrixAt(index, transform.matrix);
    });
    windowBatch.instanceMatrix.needsUpdate = true;
    resources.trackInstance(windowBatch);
    group.add(windowBatch);
  }
  if (night) {
    const neon = resources.basic([0xff6f91, 0x69d9ff, 0xf4c76b][seed % 3], { toneMapped: false });
    box(group, resources, neon, [width * 0.65, 0.22, 0.12], [0, height * 0.72, depth / 2 + 0.12]);
    box(group, resources, neon, [0.16, height * 0.42, 0.14], [width * 0.34, height * 0.46, depth / 2 + 0.14]);
  }
  group.position.set(x, 0, z);
  scene.add(group);
  return group;
}

function makeCar(scene, resources, { color = 0xc75b4d, x = 0, z = 0, heading = 0, night = false } = {}) {
  const group = new THREE.Group();
  const paint = resources.material(color, { roughness: 0.28, metalness: 0.5 });
  const glass = resources.material(0x172b3a, { roughness: 0.18, metalness: 0.35 });
  const rubber = resources.material(0x11151a, { roughness: 0.95 });
  const headlight = resources.basic(night ? 0xfff1c4 : 0xe8f4ff, { toneMapped: false });
  const taillight = resources.basic(0xff5148, { toneMapped: false });
  box(group, resources, paint, [1.8, 0.48, 4.1], [0, 0.48, 0]);
  box(group, resources, glass, [1.45, 0.52, 1.85], [0, 0.94, 0.15]);
  box(group, resources, paint, [1.5, 0.18, 1.65], [0, 1.22, 0.15]);
  const wheels = [];
  for (const wx of [-0.93, 0.93]) {
    for (const wz of [-1.25, 1.25]) {
      wheels.push(cylinder(group, resources, rubber, 0.34, 0.22, [wx, 0.3, wz], [0, 0, Math.PI / 2]));
    }
  }
  box(group, resources, headlight, [0.42, 0.18, 0.06], [-0.55, 0.55, -2.08]);
  box(group, resources, headlight, [0.42, 0.18, 0.06], [0.55, 0.55, -2.08]);
  box(group, resources, taillight, [0.38, 0.16, 0.06], [-0.55, 0.52, 2.08]);
  box(group, resources, taillight, [0.38, 0.16, 0.06], [0.55, 0.52, 2.08]);
  group.position.set(x, 0, z);
  group.rotation.y = heading;
  scene.add(group);
  return { group, wheels };
}

function spinWheels(car, time, speed) {
  for (const wheel of car.wheels) wheel.rotation.x = time * speed;
}

function makePerson(scene, resources, { x = 0, z = 0, color = 0xd8b48c, heading = 0 } = {}) {
  const group = new THREE.Group();
  const cloth = resources.material(color, { roughness: 0.9 });
  const skin = resources.material(0xc98e6b, { roughness: 0.85 });
  const dark = resources.material(0x24303a, { roughness: 0.9 });
  cylinder(group, resources, cloth, 0.22, 0.72, [0, 0.88, 0]);
  sphere(group, resources, skin, [0.22, 0.25, 0.22], [0, 1.42, 0]);
  const leftLeg = box(group, resources, dark, [0.16, 0.62, 0.18], [-0.13, 0.32, 0]);
  const rightLeg = box(group, resources, dark, [0.16, 0.62, 0.18], [0.13, 0.32, 0]);
  const leftArm = box(group, resources, cloth, [0.13, 0.58, 0.15], [-0.34, 0.9, 0]);
  const rightArm = box(group, resources, cloth, [0.13, 0.58, 0.15], [0.34, 0.9, 0]);
  group.position.set(x, 0, z);
  group.rotation.y = heading;
  scene.add(group);
  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

function makeLamp(scene, resources, { x, z, night = false, light = false }) {
  const group = new THREE.Group();
  const metal = resources.material(0x26333c, { roughness: 0.55, metalness: 0.65 });
  const glow = resources.basic(night ? 0xffd58a : 0xd8e5df, { toneMapped: false });
  cylinder(group, resources, metal, 0.09, 4.4, [0, 2.2, 0]);
  box(group, resources, metal, [0.8, 0.1, 0.12], [0.32, 4.35, 0]);
  box(group, resources, glow, [0.38, 0.12, 0.25], [0.65, 4.25, 0]);
  if (light && night) {
    const point = new THREE.PointLight(0xffc777, 18, 24, 2);
    point.position.set(0.65, 4.1, 0);
    group.add(point);
  }
  group.position.set(x, 0, z);
  scene.add(group);
  return group;
}

function makeCloud(scene, resources, { x, y, z, scale = 1, opacity = 0.32 }) {
  const group = new THREE.Group();
  const material = resources.basic(0xf4f1e8, { transparent: true, opacity, depthWrite: false });
  sphere(group, resources, material, [5 * scale, 1.3 * scale, 2.2 * scale], [0, 0, 0]);
  sphere(group, resources, material, [3.4 * scale, 1.8 * scale, 2 * scale], [-3 * scale, 0.3 * scale, 0]);
  sphere(group, resources, material, [3.8 * scale, 1.5 * scale, 2.1 * scale], [3.2 * scale, 0.1 * scale, 0]);
  group.position.set(x, y, z);
  group.userData.baseX = x;
  scene.add(group);
  return group;
}

function addLights(scene, { night = false, sun = 0xffe0b0 } = {}) {
  const hemisphere = new THREE.HemisphereLight(night ? 0x536b9a : 0xb9d9ef, night ? 0x101522 : 0x6c7155, night ? 1.15 : 1.5);
  scene.add(hemisphere);
  const directional = new THREE.DirectionalLight(sun, night ? 1.1 : 2.4);
  directional.position.set(-35, 60, 25);
  scene.add(directional);
  if (night) scene.add(new THREE.AmbientLight(0x26344f, 0.45));
  return { hemisphere, directional };
}

function cameraLook(camera, position, target) {
  camera.position.set(position[0], position[1], position[2]);
  camera.lookAt(target[0], target[1], target[2]);
}

function makeTree(scene, resources, { x, y, z, scale, trunk, leaves }) {
  const group = new THREE.Group();
  cylinder(group, resources, trunk, 0.18 * scale, 2.2 * scale, [0, 1.1 * scale, 0]);
  sphere(group, resources, leaves, [1.4 * scale, 1.8 * scale, 1.4 * scale], [0, 2.8 * scale, 0]);
  sphere(group, resources, leaves, [1.0 * scale, 1.3 * scale, 1.0 * scale], [0.6 * scale, 3.4 * scale, 0]);
  group.position.set(x, y, z);
  scene.add(group);
  return group;
}

function makeIslandScene(resources, finale = false) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(finale ? 0x8aa5ac : 0xa6b6b2, finale ? 0.0018 : 0.0022);
  makeSky(scene, resources, {
    top: finale ? 0x284c70 : 0x397ea9,
    bottom: finale ? 0xe2a66f : 0xb9d4dc,
    sun: 0xffd39a,
    direction: finale ? [-0.5, 0.25, -0.8] : [0.4, 0.45, -0.8],
  });
  addLights(scene, { sun: 0xffd0a0 });
  const ocean = makeOcean(scene, resources, { color: finale ? 0x173e59 : 0x1c5b70, shallow: 0x69b5b4, y: -1.2 });
  const sand = resources.material(0xc7ad7d, { roughness: 0.95 });
  const grass = resources.material(finale ? 0x405f4c : 0x567554, { roughness: 0.92 });
  const rock = resources.material(0x5c6663, { roughness: 0.96 });
  const islandGeometry = resources.geometry('island', () => new THREE.CylinderGeometry(64, 88, 9, 28));
  const island = new THREE.Mesh(islandGeometry, grass);
  island.position.set(0, -1.5, finale ? -85 : -95);
  island.scale.z = 0.68;
  scene.add(island);
  const beach = new THREE.Mesh(resources.geometry('beach', () => new THREE.CylinderGeometry(72, 94, 3, 28)), sand);
  beach.position.set(island.position.x, -5.2, island.position.z);
  beach.scale.z = 0.7;
  scene.add(beach);
  for (let index = 0; index < 3; index += 1) {
    const hill = new THREE.Mesh(resources.sphere(), grass);
    hill.scale.set(22 + index * 5, 7 + index * 2, 16 + index * 3);
    hill.position.set(index % 2 ? 31 : -29, 1.5, island.position.z + 8 - index * 17);
    scene.add(hill);
  }
  const trunk = resources.material(0x59442f, { roughness: 0.95 });
  const leaves = resources.material(finale ? 0x294b3c : 0x3f6948, { roughness: 0.9 });
  const natureRandom = seeded(finale ? 192 : 117);
  for (let index = 0; index < 22; index += 1) {
    const angle = natureRandom() * Math.PI * 2;
    const radius = 25 + natureRandom() * 30;
    makeTree(scene, resources, {
      x: Math.cos(angle) * radius,
      y: 3,
      z: island.position.z + Math.sin(angle) * radius * 0.55,
      scale: 1.1 + natureRandom() * 1.1,
      trunk,
      leaves,
    });
  }
  box(scene, resources, rock, [4, 0.12, 65], [0, 3.06, island.position.z + 5]);
  const cityMaterial = resources.material(0x52616a, { roughness: 0.7, metalness: 0.18 });
  const windowMaterial = resources.material(0xf2c77e, { emissive: 0xd28b3e, emissiveIntensity: finale ? 1.2 : 0.35, roughness: 0.3 });
  const random = seeded(finale ? 91 : 17);
  for (let index = 0; index < 15; index += 1) {
    const height = 8 + random() * 28;
    const width = 5 + random() * 7;
    const x = -48 + random() * 96;
    const z = island.position.z - 12 + random() * 42;
    box(scene, resources, cityMaterial, [width, height, width], [x, height / 2 + 2, z]);
    box(scene, resources, windowMaterial, [width * 0.65, 0.35, 0.08], [x, height * 0.7, z + width / 2 + 0.05]);
  }
  const clouds = [
    makeCloud(scene, resources, { x: -90, y: 62, z: -130, scale: 1.5 }),
    makeCloud(scene, resources, { x: 65, y: 78, z: -170, scale: 1.1, opacity: 0.24 }),
    makeCloud(scene, resources, { x: 10, y: 48, z: -220, scale: 1.8, opacity: 0.22 }),
  ];
  const boats = [];
  if (finale) {
    for (let index = 0; index < 2; index += 1) {
      const boat = new THREE.Group();
      box(boat, resources, rock, [3, 0.8, 8], [0, 0, 0]);
      box(boat, resources, cityMaterial, [2, 1.4, 3], [0, 1.1, 0]);
      boat.position.set(index ? 75 : -72, -0.3, -15 + index * 35);
      boat.userData.baseZ = boat.position.z;
      scene.add(boat);
      boats.push(boat);
    }
  }
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 1000);
  return {
    scene,
    camera,
    update(time, duration) {
      ocean.update(time);
      const t = Math.min(1, time / duration);
      clouds.forEach((cloud, index) => { cloud.position.x = cloud.userData.baseX + Math.sin(time * 0.08 + index) * 2; });
      boats.forEach((boat, index) => { boat.position.z = boat.userData.baseZ + Math.sin(time * 0.25 + index) * 2; });
      if (finale) {
        cameraLook(camera, [Math.sin(t * Math.PI) * 18, 48 + t * 92, 125 + t * 145], [0, 4, -85]);
      } else {
        cameraLook(camera, [Math.sin(t * Math.PI) * 18, 48 - t * 8, 135 - t * 40], [0, 8, -95]);
      }
    },
  };
}

function makeCityScene(resources) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xb5c3c2, 0.0028);
  makeSky(scene, resources, { top: 0x6b9fbd, bottom: 0xd4e1df, sun: 0xffd39a, direction: [0.5, 0.5, -0.6] });
  addLights(scene);
  addGround(scene, resources, 0x4c5a50, 11);
  makeRoad(scene, resources, { width: 15, length: 280 });
  const colors = [0xb87962, 0x6e8790, 0xc2a46f, 0x7e6f83, 0x5f7c74, 0xa26f5e, 0x77869a, 0xb08b70];
  for (let index = 0; index < 8; index += 1) {
    const side = index % 2 ? 1 : -1;
    makeBuilding(scene, resources, {
      x: side * (18 + (index % 3) * 5), z: -112 + Math.floor(index / 2) * 60, width: 10, height: 14 + (index % 4) * 5,
      depth: 10, color: colors[index], seed: index + 4,
    });
  }
  const cars = [
    makeCar(scene, resources, { color: 0xc95f4e, x: -3.5, z: -80, heading: Math.PI }),
    makeCar(scene, resources, { color: 0x4c8ea6, x: 3.5, z: 45 }),
    makeCar(scene, resources, { color: 0xd2b05f, x: -3.5, z: 85, heading: Math.PI }),
  ];
  const people = [
    makePerson(scene, resources, { x: -11, z: -35, color: 0xd56f61 }),
    makePerson(scene, resources, { x: 11, z: 15, color: 0x5b8fb0, heading: Math.PI }),
    makePerson(scene, resources, { x: -11, z: 65, color: 0xd1b46a }),
    makePerson(scene, resources, { x: 11, z: -75, color: 0x8c6ca0, heading: Math.PI }),
  ];
  for (const z of [-90, -30, 30, 90]) {
    makeLamp(scene, resources, { x: -10, z, light: false });
    makeLamp(scene, resources, { x: 10, z: z + 15, light: false });
  }
  const trunk = resources.material(0x59442f, { roughness: 0.95 });
  const leaves = resources.material(0x3f6948, { roughness: 0.9 });
  for (const [x, z] of [[-12, -75], [12, -35], [-12, 15], [12, 55], [-12, 95]]) {
    makeTree(scene, resources, { x, y: 0, z, scale: 1.15, trunk, leaves });
  }
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 1000);
  return {
    scene,
    camera,
    update(time, duration) {
      const t = time / duration;
      cars.forEach((car, index) => {
        const direction = index === 1 ? 1 : -1;
        const speed = 10 + index * 2;
        const raw = direction > 0 ? time * speed : -time * speed;
        car.group.position.z = ((raw + 140 + index * 37) % 280 + 280) % 280 - 140;
        spinWheels(car, time, 8);
      });
      people.forEach((person, index) => {
        const direction = index % 2 ? 1 : -1;
        person.group.position.z = ((direction * time * (1.2 + index * 0.15) + 120 + index * 31) % 240 + 240) % 240 - 120;
        const swing = Math.sin(time * 5 + index) * 0.35;
        person.leftLeg.rotation.x = swing;
        person.rightLeg.rotation.x = -swing;
        person.leftArm.rotation.x = -swing;
        person.rightArm.rotation.x = swing;
      });
      cameraLook(camera, [0, 5.5, 92 - t * 75], [0, 2.2, -30 - t * 45]);
    },
  };
}

function makeWaterfrontScene(resources) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x9fb9bd, 0.0024);
  makeSky(scene, resources, { top: 0x5b91b1, bottom: 0xc4d9d7, sun: 0xffd09a, direction: [0.7, 0.35, -0.5] });
  addLights(scene, { sun: 0xffc58e });
  const ocean = makeOcean(scene, resources, { color: 0x165069, shallow: 0x65b5b6, y: -0.7 });
  const sand = resources.material(0xc9ae7e, { roughness: 0.95 });
  const seawall = resources.material(0x7d8580, { roughness: 0.88 });
  box(scene, resources, sand, [104, 0.8, 290], [-38, -0.4, 0]);
  box(scene, resources, seawall, [6, 0.18, 290], [8, 0.02, 0]);
  box(scene, resources, seawall, [2, 1.4, 290], [11, 0.25, 0]);
  makeRoad(scene, resources, { width: 14, length: 280, x: -5 });
  const colors = [0xd18b72, 0x6d9ca1, 0xd1b47a, 0x8b7894];
  for (let index = 0; index < 5; index += 1) {
    makeBuilding(scene, resources, { x: -42, z: -105 + index * 51, width: 13, height: 12 + index * 3, depth: 12, color: colors[index % colors.length], seed: index + 20 });
  }
  const trunk = resources.material(0x59442f, { roughness: 0.95 });
  const leaves = resources.material(0x3f6948, { roughness: 0.9 });
  for (const z of [-90, -30, 30, 90]) {
    makeTree(scene, resources, { x: -20, y: 0, z, scale: 1.25, trunk, leaves });
  }
  const car = makeCar(scene, resources, { color: 0xd45f4f, x: -8, z: -80, heading: Math.PI });
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  return {
    scene,
    camera,
    update(time, duration) {
      ocean.update(time);
      car.group.position.z = ((140 - time * 13) % 280 + 280) % 280 - 140;
      spinWheels(car, time, -10);
      const t = time / duration;
      cameraLook(camera, [28 - t * 8, 10 + Math.sin(t * Math.PI) * 3, car.group.position.z + 32], [-4, 1.5, car.group.position.z - 18]);
    },
  };
}

function makeNightScene(resources) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x101827, 0.0026);
  makeSky(scene, resources, { top: 0x101a38, bottom: 0x354466, sun: 0x91a9e8, direction: [-0.4, 0.65, -0.5] });
  addLights(scene, { night: true, sun: 0x8ba5e8 });
  addGround(scene, resources, 0x151d2a, 12);
  makeRoad(scene, resources, { width: 16, length: 280, night: true });
  const colors = [0x263446, 0x3b2d46, 0x253e4c, 0x493443, 0x263b3d, 0x343c58];
  for (let index = 0; index < 10; index += 1) {
    const side = index % 2 ? 1 : -1;
    makeBuilding(scene, resources, {
      x: side * (19 + (index % 3) * 5), z: -125 + Math.floor(index / 2) * 60,
      width: 11, height: 18 + (index % 4) * 7, depth: 11, color: colors[index % colors.length], night: true, seed: index + 40,
    });
  }
  const reflectionColors = [0xff6f91, 0x69d9ff, 0xf4c76b, 0xff6f91, 0x69d9ff];
  const reflections = [];
  reflectionColors.forEach((color, index) => {
    const material = resources.basic(color, { transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const strip = groundPlane(scene, resources, material, [1.8 + index % 2, 26], [(index % 2 ? 1 : -1) * (3 + index), 0.14, -80 + index * 37]);
    reflections.push(strip);
  });
  const cars = [
    makeCar(scene, resources, { color: 0x6d8fa8, x: -4, z: -60, heading: Math.PI, night: true }),
    makeCar(scene, resources, { color: 0xb64e62, x: 4, z: 60, night: true }),
    makeCar(scene, resources, { color: 0xd0a45c, x: -4, z: 110, heading: Math.PI, night: true }),
  ];
  makeLamp(scene, resources, { x: -11, z: -45, night: true, light: true });
  makeLamp(scene, resources, { x: 11, z: 45, night: true, light: true });
  const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 1000);
  return {
    scene,
    camera,
    update(time, duration) {
      cars.forEach((car, index) => {
        const direction = index === 1 ? 1 : -1;
        car.group.position.z = ((direction * time * (11 + index) + 140 + index * 43) % 280 + 280) % 280 - 140;
        spinWheels(car, time, direction * (8 + index));
      });
      reflections.forEach((strip, index) => { strip.material.opacity = 0.24 + 0.16 * (0.5 + 0.5 * Math.sin(time * 1.4 + index)); });
      const t = time / duration;
      cameraLook(camera, [0, 5.5 + Math.sin(t * Math.PI) * 2, 100 - t * 85], [0, 4, -35 - t * 35]);
    },
  };
}

function makeStreetLifeScene(resources) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xc2b6a4, 0.003);
  makeSky(scene, resources, { top: 0x7599ac, bottom: 0xd9d7c4, sun: 0xffd09a, direction: [-0.5, 0.5, -0.6] });
  addLights(scene, { sun: 0xffc58e });
  addGround(scene, resources, 0x6f7166, 13);
  makeRoad(scene, resources, { width: 12, length: 220 });
  const storefront = resources.material(0x9b5e4e, { roughness: 0.75 });
  const awning = resources.material(0x3c7c78, { roughness: 0.8 });
  const gold = resources.basic(0xffd58a, { toneMapped: false });
  for (let index = 0; index < 4; index += 1) {
    const side = index % 2 ? 1 : -1;
    const z = -70 + Math.floor(index / 2) * 80;
    makeBuilding(scene, resources, { x: side * 17, z, width: 12, height: 10 + index * 2, depth: 10, color: index % 2 ? 0xb9836c : 0x718b91, seed: index + 70 });
    box(scene, resources, storefront, [8, 3.2, 0.3], [side * 17, 1.8, z + (side > 0 ? -5.1 : 5.1)]);
    box(scene, resources, awning, [9, 0.25, 2.4], [side * 17, 3.7, z + (side > 0 ? -6.2 : 6.2)], [side * 0.12, 0, 0]);
    box(scene, resources, gold, [5, 0.12, 0.12], [side * 17, 4.2, z + (side > 0 ? -5.4 : 5.4)]);
  }
  const tables = [];
  for (let index = 0; index < 4; index += 1) {
    const table = new THREE.Group();
    cylinder(table, resources, resources.material(0x6b4c38, { roughness: 0.8 }), 0.8, 0.12, [0, 0.8, 0]);
    cylinder(table, resources, resources.material(0x3d4448, { metalness: 0.5 }), 0.08, 0.8, [0, 0.4, 0]);
    table.position.set(index % 2 ? 10 : -10, 0, -45 + index * 30);
    scene.add(table);
    tables.push(table);
  }
  const people = [
    makePerson(scene, resources, { x: -8, z: -35, color: 0xd56f61 }),
    makePerson(scene, resources, { x: 8, z: 5, color: 0x5b8fb0, heading: Math.PI }),
    makePerson(scene, resources, { x: -8, z: 45, color: 0xd1b46a }),
  ];
  const car = makeCar(scene, resources, { color: 0x5b8ea6, x: 3, z: -70 });
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 1000);
  return {
    scene,
    camera,
    update(time, duration) {
      const t = time / duration;
      people.forEach((person, index) => {
        person.group.position.z = -70 + ((time * (1.1 + index * 0.2) + index * 45) % 150);
        const swing = Math.sin(time * 4.5 + index) * 0.3;
        person.leftLeg.rotation.x = swing;
        person.rightLeg.rotation.x = -swing;
      });
      car.group.position.z = -110 + ((time * 9) % 220);
      spinWheels(car, time, 8);
      tables.forEach((table, index) => { table.rotation.y = Math.sin(time * 0.3 + index) * 0.03; });
      const angle = t * Math.PI * 0.8 - 0.5;
      cameraLook(camera, [Math.sin(angle) * 1.5, 5 + Math.sin(t * Math.PI) * 2, Math.cos(angle) * 32], [0, 2.5, 0]);
    },
  };
}

function createScenes(resources) {
  return [
    makeIslandScene(resources),
    makeCityScene(resources),
    makeWaterfrontScene(resources),
    makeNightScene(resources),
    makeStreetLifeScene(resources),
    makeIslandScene(resources, true),
  ];
}

const TRANSITION_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
const TRANSITION_FRAGMENT = `
  uniform sampler2D tA;
  uniform sampler2D tB;
  uniform float uMix;
  varying vec2 vUv;
  void main() {
    vec3 a = texture2D(tA, vUv).rgb;
    vec3 b = texture2D(tB, vUv).rgb;
    gl_FragColor = vec4(mix(a, b, uMix), 1.0);
  }
`;

export class CinematicPlayer {
  constructor(canvas, { onSceneChange = () => {} } = {}) {
    if (!canvas) throw new Error('Cinematic canvas is missing');
    this.canvas = canvas;
    this.onSceneChange = onSceneChange;
    this.resources = createResources();
    this.disposed = false;
    this.raf = null;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.5));
      this.scenes = createScenes(this.resources);
      this.targetA = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true, stencilBuffer: false });
      this.targetB = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true, stencilBuffer: false });
      this.transitionScene = new THREE.Scene();
      this.transitionCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.transitionMaterial = this.resources.shader({
        uniforms: { tA: { value: this.targetA.texture }, tB: { value: this.targetB.texture }, uMix: { value: 0 } },
        vertexShader: TRANSITION_VERTEX,
        fragmentShader: TRANSITION_FRAGMENT,
        depthTest: false,
        depthWrite: false,
      });
      this.transitionQuad = new THREE.Mesh(resourcesGeometry(this.resources), this.transitionMaterial);
      this.transitionQuad.frustumCulled = false;
      this.transitionScene.add(this.transitionQuad);
      this.elapsed = 0;
      this.lastTimestamp = null;
      this.activeIndex = -1;
      this.frameCount = 0;
      this.motionScale = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.35 : 1;
      this.onResize = () => this.resize();
      this.onVisibility = () => { this.lastTimestamp = null; };
      globalThis.addEventListener?.('resize', this.onResize);
      globalThis.document?.addEventListener?.('visibilitychange', this.onVisibility);
      this.resize();
      this.tick = this.tick.bind(this);
    } catch (error) {
      if (this.onResize) globalThis.removeEventListener?.('resize', this.onResize);
      if (this.onVisibility) globalThis.document?.removeEventListener?.('visibilitychange', this.onVisibility);
      this.targetA?.dispose();
      this.targetB?.dispose();
      this.resources.dispose();
      this.renderer?.dispose?.();
      this.renderer?.forceContextLoss?.();
      this.disposed = true;
      throw error;
    }
  }

  start() {
    if (this.disposed) return this;
    this.raf = requestFrame(this.tick);
    return this;
  }

  resize() {
    if (this.disposed) return;
    const width = this.canvas.clientWidth || globalThis.innerWidth || 960;
    const height = this.canvas.clientHeight || globalThis.innerHeight || 540;
    this.renderer.setSize(width, height, false);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.targetA.setSize(size.x, size.y);
    this.targetB.setSize(size.x, size.y);
    for (const { camera } of this.scenes) {
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
    }
  }

  tick(timestamp) {
    if (this.disposed) return;
    if (this.lastTimestamp === null) this.lastTimestamp = timestamp;
    const delta = Math.min(0.05, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;
    if (!globalThis.document?.hidden) this.elapsed += delta * this.motionScale;
    const frame = getCinematicFrame(this.elapsed);
    const current = this.scenes[frame.index];
    const next = this.scenes[frame.nextIndex];
    current.update(frame.localTime, frame.scene.duration);
    if (frame.index !== this.activeIndex) {
      this.activeIndex = frame.index;
      this.onSceneChange({ ...frame.scene, index: frame.index });
    }
    if (frame.transition.active) {
      next.update(frame.nextLocalTime, CINEMATIC_SCENES[frame.nextIndex].duration);
      this.renderTransition(current, next, frame.transition.mix);
    } else {
      this.renderer.setRenderTarget(null);
      this.renderer.render(current.scene, current.camera);
    }
    this.frameCount += 1;
    this.raf = requestFrame(this.tick);
  }

  renderTransition(current, next, mix) {
    this.renderer.setRenderTarget(this.targetA);
    this.renderer.render(current.scene, current.camera);
    this.renderer.setRenderTarget(this.targetB);
    this.renderer.render(next.scene, next.camera);
    this.transitionMaterial.uniforms.uMix.value = mix;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.transitionScene, this.transitionCamera);
  }

  getDiagnostics() {
    return {
      ...getCinematicDiagnostics(this.elapsed),
      frames: this.frameCount,
      disposed: this.disposed,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.raf !== null) cancelFrame(this.raf);
    globalThis.removeEventListener?.('resize', this.onResize);
    globalThis.document?.removeEventListener?.('visibilitychange', this.onVisibility);
    this.targetA.dispose();
    this.targetB.dispose();
    this.resources.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
  }
}

function resourcesGeometry(resources) {
  return resources.geometry('transition-quad', () => new THREE.PlaneGeometry(2, 2));
}

function requestFrame(callback) {
  if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(callback);
  return setTimeout(() => callback(performance.now()), 16);
}

function cancelFrame(handle) {
  if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(handle);
  else clearTimeout(handle);
}

export function startCinematic(canvas, options) {
  const player = new CinematicPlayer(canvas, options);
  player.start();
  return player;
}
