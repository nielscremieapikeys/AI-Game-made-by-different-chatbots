import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import {
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
} from 'three';
import {
  PBR_PRESETS,
  PBR_QUALITY,
  PBR_QUALITY_NAMES,
  PbrMaterialLibrary,
  pbrLibrary,
} from '../src/game/render/pbrMaterials.js';
import {
  PBR_TEXTURE_REPEAT,
  PBR_TEXTURE_TYPES,
  createPbrTextureSet,
  pbrTextureKinds,
} from '../src/game/render/pbrTextures.js';

const ALBEDO_TYPES = new Set(['brick', 'stone', 'rust', 'wood', 'ceramic', 'sand', 'gravel']);

test('PBR texture sets are deterministic tileable data textures with correct colour spaces', () => {
  const a = createPbrTextureSet('asphalt', 64, { anisotropy: 8 });
  const b = createPbrTextureSet('asphalt', 64, { anisotropy: 8 });
  assert.deepEqual([...a.maps.roughness.image.data].slice(0, 2000), [...b.maps.roughness.image.data].slice(0, 2000));
  assert.deepEqual([...a.maps.normal.image.data], [...b.maps.normal.image.data]);

  for (const type of PBR_TEXTURE_TYPES) {
    const set = createPbrTextureSet(type, 32, { anisotropy: 4 });
    const kinds = pbrTextureKinds(type);
    assert.deepEqual(Object.keys(set.maps).sort(), [...kinds].sort(), `${type} map kinds`);
    assert.deepEqual(set.repeat, PBR_TEXTURE_REPEAT[type], `${type} repeat`);
    for (const [kind, tex] of Object.entries(set.maps)) {
      assert.equal(tex.wrapS, RepeatWrapping, `${type}:${kind} wrapS`);
      assert.equal(tex.wrapT, RepeatWrapping, `${type}:${kind} wrapT`);
      assert.equal(tex.generateMipmaps, true, `${type}:${kind} mipmaps`);
      assert.equal(tex.minFilter, LinearMipmapLinearFilter, `${type}:${kind} minFilter`);
      assert.equal(tex.magFilter, LinearFilter, `${type}:${kind} magFilter`);
      assert.equal(tex.anisotropy, 4, `${type}:${kind} anisotropy`);
      assert.equal(tex.repeat.x, PBR_TEXTURE_REPEAT[type][0]);
      assert.equal(tex.repeat.y, PBR_TEXTURE_REPEAT[type][1]);
      assert.equal(tex.image.width, 32);
      assert.equal(tex.image.height, 32);
      assert.equal(tex.image.data.length, 32 * 32 * 4);
      if (kind === 'albedo') {
        assert.equal(tex.colorSpace, SRGBColorSpace, `${type}:albedo must be sRGB`);
        assert.equal(ALBEDO_TYPES.has(type), true, `${type} should only have albedo when expected`);
      } else {
        assert.equal(tex.colorSpace, NoColorSpace, `${type}:${kind} must be linear data`);
      }
      // Every channel should carry meaningful variation, not a flat placeholder.
      let min = 255;
      let max = 0;
      for (let i = kind === 'normal' ? 0 : 0; i < tex.image.data.length; i += 4) {
        const v = tex.image.data[i];
        if (v < min) min = v;
        if (v > max) max = v;
      }
      assert.ok(max - min > 10, `${type}:${kind} R channel should vary (${min}..${max})`);
      tex.dispose();
    }
  }
  for (const tex of a.textures) tex.dispose();
  for (const tex of b.textures) tex.dispose();
});

test('PBR roughness maps are seamless across the tile boundary and normals are unit-ish tangent vectors', () => {
  for (const type of ['asphalt', 'concrete', 'paver', 'stucco', 'brick', 'wood', 'brushedMetal', 'fabric']) {
    const size = 64;
    const set = createPbrTextureSet(type, size, { anisotropy: 8 });
    const data = set.maps.roughness.image.data;
    let seam = 0;
    let inner = 0;
    for (let y = 0; y < size; y += 1) {
      seam += Math.abs(data[(y * size) * 4] - data[(y * size + size - 1) * 4]);
      for (let x = 0; x < size - 1; x += 1) {
        inner += Math.abs(data[(y * size + x) * 4] - data[(y * size + x + 1) * 4]);
      }
    }
    seam /= size;
    inner /= size * (size - 1);
    assert.ok(seam <= inner * 2 + 2, `${type} roughness seam (${seam.toFixed(2)}) should match interior steps (${inner.toFixed(2)})`);

    const normal = set.maps.normal.image.data;
    let blueDominant = 0;
    for (let i = 0; i < normal.length; i += 4) {
      assert.equal(normal[i + 3], 255);
      if (normal[i + 2] > 127) blueDominant += 1;
    }
    assert.ok(blueDominant / (size * size) > 0.95, `${type} normal map should point mostly out of the surface`);
    for (const tex of set.textures) tex.dispose();
  }
});

test('PBR texture types are deterministic across calls and different types differ', () => {
  const a = createPbrTextureSet('concrete', 32, { anisotropy: 4 });
  const b = createPbrTextureSet('concrete', 32, { anisotropy: 4 });
  const c = createPbrTextureSet('stucco', 32, { anisotropy: 4 });
  assert.deepEqual([...a.maps.roughness.image.data], [...b.maps.roughness.image.data]);
  assert.notDeepEqual([...a.maps.roughness.image.data], [...c.maps.roughness.image.data]);
  for (const set of [a, b, c]) for (const tex of set.textures) tex.dispose();
});

test('PBR presets cover every surface family and map to valid generated or shader materials', () => {
  assert.deepEqual(PBR_QUALITY_NAMES, ['low', 'medium', 'high']);
  assert.equal(PBR_QUALITY.low.textureSize, 128);
  assert.equal(PBR_QUALITY.medium.textureSize, 256);
  assert.equal(PBR_QUALITY.high.textureSize, 512);
  assert.ok(PBR_QUALITY.medium.anisotropy > PBR_QUALITY.low.anisotropy);
  assert.ok(PBR_QUALITY.high.anisotropy >= PBR_QUALITY.medium.anisotropy);
  for (const type of Object.values(PBR_PRESETS).map((p) => p.type)) {
    if (type !== null) assert.ok(PBR_TEXTURE_TYPES.includes(type), `preset type ${type} must exist`);
  }
  for (const needed of ['asphalt', 'concrete', 'brick', 'stucco', 'stone', 'roofTile', 'glass', 'chrome',
    'brushedSteel', 'rust', 'wood', 'bark', 'foliage', 'rock', 'sand', 'gravel', 'carPaint', 'rubber', 'leather', 'fabric']) {
    assert.ok(PBR_PRESETS[needed], `missing preset ${needed}`);
  }
  const lib = new PbrMaterialLibrary('low');
  const glass = lib.get('glass');
  assert.ok(glass instanceof MeshPhysicalMaterial);
  assert.equal(glass.transparent, true);
  assert.ok(glass.opacity < 0.6 && glass.opacity > 0.2);
  assert.ok(glass.clearcoat > 0.9);
  const paint = lib.createCarPaint(0xc92a1d, 'pearl');
  assert.ok(paint instanceof MeshPhysicalMaterial);
  assert.equal(paint.clearcoat, 1);
  assert.ok(paint.sheen > 0 && paint.iridescence > 0);
  assert.ok(paint.clearcoatNormalMap, 'car paint should use an orange-peel clearcoat normal map');
  assert.equal(paint.clearcoatNormalMap.colorSpace, NoColorSpace);
  const matte = lib.createCarPaint(0x223344, 'matte');
  assert.equal(matte.clearcoat, 0);
  assert.equal(matte.roughness, 0.68);
  const brick = lib.get('brick');
  assert.ok(brick instanceof MeshStandardMaterial);
  assert.equal(brick.map.colorSpace, SRGBColorSpace);
  assert.equal(brick.normalMap.colorSpace, NoColorSpace);
  assert.equal(brick.roughnessMap.colorSpace, NoColorSpace);
  const steel = lib.get('brushedSteel');
  assert.ok(steel.metalnessMap);
  assert.equal(steel.metalnessMap.colorSpace, NoColorSpace);
  assert.ok(steel.metalness > 0.9);
  assert.equal(lib.get('glass'), glass, 'same preset/options should return the cached material');
  lib.dispose();
});

test('PBR library caches materials and textures, supports colour variants and re-applies quality tiers', () => {
  const lib = new PbrMaterialLibrary('low');
  const road = lib.get('asphalt', { name: 'road' });
  const roadAgain = lib.get('asphalt', { name: 'other-name' });
  assert.equal(road, roadAgain, 'name must not duplicate the cached material');
  const red = lib.get('asphalt', { color: 0x884422 });
  assert.notEqual(red, road);
  assert.equal(red.roughnessMap, road.roughnessMap, 'colour variants share the same texture maps');
  assert.equal(red.normalMap, road.normalMap);
  let diag = lib.diagnostics();
  assert.equal(diag.createdMaterials, 2);
  assert.equal(diag.textureSets, 1);
  assert.equal(diag.textureSize, 128);
  assert.equal(diag.anisotropy, 4);
  assert.equal(diag.stats.materialBuilds, 2);
  assert.equal(diag.stats.textureBuilds, 1);
  assert.ok(diag.textures >= 2);
  assert.ok(diag.textureMemoryMB > 0);
  const lowBytes = diag.textureBytes;

  // Enhance an existing material in place: base colour/map/emissive map stay.
  const baseMap = new Texture();
  const emissiveMap = new Texture();
  const base = new MeshStandardMaterial({ color: 0xabcdef, map: baseMap, emissiveMap, roughness: 0.5, metalness: 0 });
  lib.enhance(base, 'stucco', { maps: ['normal', 'roughness'] });
  assert.equal(base.map, baseMap, 'enhance must preserve the hand-authored albedo map');
  assert.equal(base.emissiveMap, emissiveMap, 'enhance must preserve night window emissive maps');
  assert.equal(base.color.getHex(), 0xabcdef);
  assert.ok(base.normalMap);
  assert.ok(base.roughnessMap);
  assert.equal(base.normalMap.colorSpace, NoColorSpace);
  assert.equal(base.userData.pbrPreset, 'stucco');
  assert.equal(base.userData.pbrQuality, 'low');

  // A second enhance with the same type shares generated textures.
  const base2 = new MeshStandardMaterial();
  lib.enhance(base2, 'stucco', { maps: ['normal', 'roughness'] });
  assert.equal(base2.normalMap, base.normalMap);
  assert.equal(lib.diagnostics().stats.textureBuilds, 2, 'asphalt + stucco texture sets only');

  // The previous tier's textures are disposed as soon as the switch is done.
  const lowSet = lib.textureSets.values().next().value;
  let disposedTextures = 0;
  for (const tex of lowSet.textures) {
    const original = tex.dispose.bind(tex);
    tex.dispose = () => { disposedTextures += 1; original(); };
  }
  lib.setQuality('medium');
  assert.equal(disposedTextures, lowSet.textures.length, 'low-tier texture set should be freed on switch');
  diag = lib.diagnostics();
  assert.equal(diag.quality, 'medium');
  assert.equal(diag.textureSize, 256);
  assert.equal(diag.anisotropy, 8);
  assert.equal(diag.textureSets, 2, 'only the current tier sets stay cached');
  assert.equal(road.roughnessMap.image.width, 256, 'created materials follow quality');
  assert.equal(base.normalMap.image.width, 256, 'enhanced materials follow quality');
  assert.equal(base2.normalMap.image.width, 256);
  assert.equal(base.userData.pbrQuality, 'medium');
  assert.ok(diag.textureBytes > lowBytes * 3.5, 'medium tier allocates more texture memory than low');
  const mediumBytes = diag.textureBytes;
  assert.equal(diag.stats.qualityChanges, 1);
  assert.equal(lib.setQuality('medium'), lib, 'same quality is a no-op');
  assert.equal(lib.diagnostics().stats.qualityChanges, 1);

  lib.setQuality('high');
  assert.equal(base.roughnessMap.image.width, 512);
  assert.equal(base.roughnessMap.anisotropy, 16);
  assert.equal(red.roughnessMap.image.width, 512);
  assert.ok(lib.diagnostics().textureBytes > mediumBytes * 3.5, 'high tier allocates more texture memory than medium');

  // Dispose frees generated textures and library-owned materials, not user materials.
  const highSet = lib.textureSets.values().next().value;
  let highDisposed = 0;
  for (const tex of highSet.textures) {
    const original = tex.dispose.bind(tex);
    tex.dispose = () => { highDisposed += 1; original(); };
  }
  let disposedMaterial = 0;
  const originalDispose = road.dispose.bind(road);
  road.dispose = () => { disposedMaterial += 1; originalDispose(); };
  lib.dispose();
  assert.equal(highDisposed, highSet.textures.length);
  assert.equal(disposedMaterial, 1);
  diag = lib.diagnostics();
  assert.equal(diag.textureSets, 0);
  assert.equal(diag.textures, 0);
  assert.equal(diag.createdMaterials, 0);
  assert.equal(diag.enhancedMaterials, 0);
  assert.equal(diag.materials, 0);
  // Reusable after dispose.
  const fresh = lib.get('concrete');
  assert.ok(fresh.roughnessMap && fresh.normalMap);
  lib.dispose();
});

test('PBR library singleton defaults to high and exposes diagnostics', () => {
  assert.equal(pbrLibrary.quality, 'high');
  const diag = pbrLibrary.diagnostics();
  assert.equal(diag.module, 'PBR_MATERIALS');
  assert.ok(Array.isArray(diag.presetsUsed));
});

test('world, building, vehicle and interior sources use the central PBR library', async () => {
  const read = (path) => fs.readFile(new URL(`../${path}`, import.meta.url), 'utf8');
  const [world, game, city, interiors, marina, car] = await Promise.all([
    read('src/game/world/buildWorld.js'),
    read('src/game/game/Game.js'),
    read('src/game/world/viceCity.js'),
    read('src/game/world/viceInteriors.js'),
    read('src/game/world/viceMarina.js'),
    read('src/game/vehicles/carVisual.js'),
  ]);
  assert.ok(world.includes("import { pbrLibrary } from '../src/game/render/pbrMaterials.js'"));
  for (const key of ['a.classic', 'a.modern', 'a.plain', 'a.roof', 'a.metal', 'a.paver', 'a.road', 'a.asphalt', 'a.concrete']) {
    assert.ok(world.includes(`pbrLibrary.enhance(${key},`), `${key} should be enhanced by the PBR library`);
  }
  for (const material of ['u.palmTrunk.m', 'u.palmLeaves.m', 'u.oakTrunk.m', 'u.oakLeaves.m', 'u.pine.m', 'u.bush.m', 'u.rock.m']) {
    assert.ok(world.includes(`pbrLibrary.enhance(${material},`), `${material} should use procedural PBR maps`);
  }
  // Existing material contracts asserted by earlier modules stay in place.
  assert.ok(world.includes('roughnessMap: loadTexture(`asphaltRoughness`, 4)'));
  assert.ok(world.includes('roughnessMap: q(52, 228, 34, 3600)'));
  assert.ok(world.includes('roughnessMap: q(53, 214, 42, 2400)'));
  assert.ok(world.includes('normalScale: new Vector2(n, n)'));

  assert.ok(game.includes('pbrLibrary.setQuality(this.save.settings.quality)'));
  assert.ok(game.includes('pbrLibrary.setQuality(t)'));
  assert.ok(game.includes('pbrDiagnostics: () => pbrLibrary.diagnostics()'));
  assert.ok(game.includes('result.pbr = pbrLibrary.diagnostics()'));
  assert.ok(city.includes('pbrLibrary.enhance(walls,'));
  assert.ok(city.includes('pbrLibrary.enhance(trimMaterial,'));
  assert.ok(city.includes('pbrLibrary.enhance(furnitureMaterial,'));
  // Interior system uses the kit's pbr() helper which calls pbrLibrary.get() for preset materials.
  // The main entry point (viceInteriors.js) imports createVenueKit from interiorKit.js
  // which imports and uses the central PBR library.
  assert.ok(interiors.includes("import { buildDoorway, buildShell, createVenueKit" ));
  // The actual material creation happens in interiorKit.js via pbrLibrary.get()
  const interiorKit = await read('src/game/world/interiorKit.js');
  assert.ok(interiorKit.includes("import { pbrLibrary } from '../src/game/render/pbrMaterials.js'"));
  assert.ok(interiorKit.includes('pbrLibrary.get('));
  for (const preset of ["'timber'", "'rust'", "'chrome'", "'paintedMetal'", "'glass'"]) {
    assert.ok(marina.includes(`pbrLibrary.get(${preset},`), `marina should create ${preset} from the library`);
  }
  assert.ok(car.includes('pbrLibrary.createCarPaint(e, t)'));
  for (const material of ['n9', 'r9', 'i9', 'a9', 'o9']) {
    assert.ok(car.includes(`pbrLibrary.enhance(${material},`), `${material} should be enhanced`);
  }
  assert.ok(car.includes("pbrLibrary.get('leather',"));
  assert.ok(car.includes("pbrLibrary.get('rubber'") === false, 'rubber is enhanced on r9, not duplicated');
});
