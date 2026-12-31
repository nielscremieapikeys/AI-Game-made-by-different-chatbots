// BAYSIDE - Central PBR material library (Graphics Module 6).
// One cache + disposal path for all procedural PBR materials. Presets describe
// surface types; materials can be created (owned) or existing materials can be
// enhanced in place so the world keeps its hand-authored maps/emissive layers.
import {
  Color,
  DoubleSide,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Vector2,
} from 'three';
import { createPbrTextureSet, PBR_TEXTURE_REPEAT } from './pbrTextures.js';

export const PBR_QUALITY_NAMES = ['low', 'medium', 'high'];

// Resolution / filtering / detail tiers. Texture size stays a power of two so
// WebGL2 mip generation is complete and RepeatWrapping has no seams.
export const PBR_QUALITY = {
  low: { name: 'low', textureSize: 128, anisotropy: 4, detail: 'base maps only' },
  medium: { name: 'medium', textureSize: 256, anisotropy: 8, detail: 'normal + roughness variation' },
  high: { name: 'high', textureSize: 512, anisotropy: 16, detail: 'full grain, wear and micro detail' },
};

const BASE_MAPS = ['normal', 'roughness', 'metalness'];

// Preset fields:
//   type          procedural texture family (see pbrTextures.js)
//   roughness / metalness / color / envMapIntensity / normalScale
//   maps          which maps a created material gets (enhance defaults to BASE_MAPS)
//   physical      extra MeshPhysicalMaterial parameters (turns on physical)
//   albedo: false to ignore the generated albedo map
//   clearcoatNormal: route the generated normal map to clearcoatNormalMap
export const PBR_PRESETS = {
  asphalt: { type: 'asphalt', roughness: 0.9, metalness: 0, normalScale: 0.65, envMapIntensity: 0.8 },
  concrete: { type: 'concrete', roughness: 0.88, metalness: 0, normalScale: 0.5, envMapIntensity: 0.8 },
  paver: { type: 'paver', roughness: 0.9, metalness: 0, normalScale: 0.55, envMapIntensity: 0.8 },
  stucco: { type: 'stucco', roughness: 0.86, metalness: 0, normalScale: 0.4, envMapIntensity: 0.75 },
  plaster: { type: 'stucco', roughness: 0.8, metalness: 0, normalScale: 0.25, envMapIntensity: 0.65 },
  roofTile: { type: 'roofTile', roughness: 0.78, metalness: 0, normalScale: 0.65, envMapIntensity: 0.7 },
  brick: { type: 'brick', roughness: 0.86, metalness: 0, normalScale: 0.65, envMapIntensity: 0.65 },
  stone: { type: 'stone', roughness: 0.72, metalness: 0, normalScale: 0.55, envMapIntensity: 0.85 },
  ceramic: { type: 'ceramic', roughness: 0.3, metalness: 0, normalScale: 0.3, envMapIntensity: 0.9 },
  facadePanel: { type: 'paintedMetal', roughness: 0.42, metalness: 0.55, normalScale: 0.2, envMapIntensity: 1.0 },
  paintedMetal: { type: 'paintedMetal', roughness: 0.36, metalness: 0.55, normalScale: 0.2, envMapIntensity: 1.05 },
  plastic: { type: 'paintedMetal', roughness: 0.62, metalness: 0, normalScale: 0.14, envMapIntensity: 0.55 },
  brushedSteel: { type: 'brushedMetal', roughness: 0.34, metalness: 0.92, normalScale: 0.3, envMapIntensity: 1.15 },
  aluminium: { type: 'brushedMetal', roughness: 0.42, metalness: 0.86, color: 0xd5d9dc, normalScale: 0.25, envMapIntensity: 1.1 },
  chrome: { type: 'brushedMetal', roughness: 0.1, metalness: 1, color: 0xf0f2f3, normalScale: 0.08, envMapIntensity: 1.35 },
  brass: { type: 'brushedMetal', roughness: 0.24, metalness: 1, color: 0xd7ae62, normalScale: 0.12, envMapIntensity: 1.25 },
  rust: { type: 'rust', roughness: 0.82, metalness: 0.45, normalScale: 0.75, envMapIntensity: 0.7, color: 0xffffff },
  wood: { type: 'wood', roughness: 0.68, metalness: 0, normalScale: 0.5, envMapIntensity: 0.6, color: 0x9a6f48 },
  timber: { type: 'wood', roughness: 0.76, metalness: 0, normalScale: 0.55, envMapIntensity: 0.55, color: 0x70513b },
  plank: { type: 'wood', roughness: 0.72, metalness: 0, normalScale: 0.55, envMapIntensity: 0.55, color: 0x8b674b },
  darkWood: { type: 'wood', roughness: 0.84, metalness: 0, normalScale: 0.55, envMapIntensity: 0.5, color: 0x3e3029 },
  walnut: { type: 'wood', roughness: 0.6, metalness: 0, normalScale: 0.5, envMapIntensity: 0.6, color: 0x4a2f1f },
  deck: { type: 'wood', roughness: 0.78, metalness: 0, normalScale: 0.5, envMapIntensity: 0.55, color: 0xb9a68c },
  bark: { type: 'bark', roughness: 0.94, metalness: 0, normalScale: 0.8, envMapIntensity: 0.45, color: 0x6a5238 },
  foliage: { type: 'foliage', roughness: 0.8, metalness: 0, normalScale: 0.45, envMapIntensity: 0.5, color: 0x4e7d33 },
  rock: { type: 'rock', roughness: 0.94, metalness: 0, normalScale: 0.9, envMapIntensity: 0.55, color: 0x8a8478 },
  sand: { type: 'sand', roughness: 0.86, metalness: 0, normalScale: 0.5, envMapIntensity: 0.55 },
  gravel: { type: 'gravel', roughness: 0.9, metalness: 0, normalScale: 0.7, envMapIntensity: 0.5 },
  rubber: { type: 'rubber', roughness: 0.94, metalness: 0, normalScale: 0.5, envMapIntensity: 0.4, color: 0x191a1c },
  leather: { type: 'leather', roughness: 0.62, metalness: 0, normalScale: 0.5, envMapIntensity: 0.6, color: 0x4a3628 },
  fabric: { type: 'fabric', roughness: 0.93, metalness: 0, normalScale: 0.55, envMapIntensity: 0.45 },
  glass: {
    type: null,
    roughness: 0.06,
    metalness: 0,
    envMapIntensity: 1.35,
    physical: {
      transparent: true,
      opacity: 0.38,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      ior: 1.5,
      reflectivity: 0.6,
      depthWrite: false,
    },
  },
  water: {
    type: null,
    roughness: 0.08,
    metalness: 0,
    envMapIntensity: 1.2,
    physical: { clearcoat: 1, clearcoatRoughness: 0.06, ior: 1.33 },
  },
  carPaint: {
    type: 'carPaint',
    roughness: 0.32,
    metalness: 0.05,
    normalScale: 0.06,
    envMapIntensity: 1.15,
    maps: ['normal'],
    clearcoatNormal: true,
    physical: { clearcoat: 1, clearcoatRoughness: 0.09 },
  },
};

export const PBR_FINISHES = {
  gloss: { roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.09, envMapIntensity: 1.15 },
  metallic: { roughness: 0.34, metalness: 0.72, clearcoat: 1, clearcoatRoughness: 0.09, envMapIntensity: 1.15 },
  matte: { roughness: 0.68, metalness: 0.15, clearcoat: 0, clearcoatRoughness: 0.4, envMapIntensity: 0.55 },
  pearl: {
    roughness: 0.22, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.03,
    sheen: 1, sheenColor: 0xbfe4ff, iridescence: 0.5, iridescenceIOR: 1.4, envMapIntensity: 1.15,
  },
};

function resolvePreset(name, options = {}) {
  const base = typeof name === 'string' ? PBR_PRESETS[name] : name;
  if (!base) throw new Error(`Unknown PBR preset: ${name}`);
  const { name: _ignoredName, ...rest } = options;
  const merged = { ...base, ...rest };
  // The preset key decides physical vs standard when no explicit physical block.
  if (options.physical) merged.physical = { ...(base.physical ?? {}), ...options.physical };
  return merged;
}

function serializeKey(value) {
  if (value === undefined) return 'undefined';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (value instanceof Color) return `#${value.getHexString()}`;
  if (Array.isArray(value)) return `[${value.map(serializeKey).join(',')}]`;
  return `{${Object.keys(value).sort().map((k) => `${k}:${serializeKey(value[k])}`).join(',')}}`;
}

export class PbrMaterialLibrary {
  constructor(quality = 'high') {
    this.quality = PBR_QUALITY[quality] ? quality : 'high';
    this.textureSets = new Map();
    this.materials = new Map();
    this.records = new Map();
    this.created = new Set();
    this.stats = { textureBuilds: 0, materialBuilds: 0, qualityChanges: 0 };
  }

  get tier() {
    return PBR_QUALITY[this.quality];
  }

  _textureSet(type) {
    if (!type) return null;
    const repeat = PBR_TEXTURE_REPEAT[type] ?? [1, 1];
    const key = `${type}:${this.quality}:${repeat[0]}x${repeat[1]}`;
    let set = this.textureSets.get(key);
    if (!set) {
      set = createPbrTextureSet(type, this.tier.textureSize, {
        anisotropy: this.tier.anisotropy,
        repeat,
      });
      this.textureSets.set(key, set);
      this.stats.textureBuilds += 1;
    }
    return set;
  }

  // Applies (or re-applies after a quality change) the PBR maps + factors of a
  // preset to a material. Existing hand-authored maps stay unless the record
  // explicitly owns albedo or the preset asks for a map.
  _applyRecord(material, record) {
    const { preset, maps } = record;
    const set = this._textureSet(preset.type);
    record.activeSet = set;
    const ns = preset.normalScale ?? 0.5;
    if (set) {
      if (maps.includes('normal') && set.maps.normal) {
        if (preset.clearcoatNormal) {
          material.clearcoatNormalMap = set.maps.normal;
          if (!material.clearcoatNormalScale) material.clearcoatNormalScale = new Vector2(ns, ns);
          else material.clearcoatNormalScale.set(ns, ns);
        } else {
          material.normalMap = set.maps.normal;
          if (!material.normalScale) material.normalScale = new Vector2(ns, ns);
          else material.normalScale.set(ns, ns);
        }
      }
      if (maps.includes('roughness') && set.maps.roughness) {
        material.roughnessMap = set.maps.roughness;
        if (record.applyFactors) material.roughness = preset.roughness;
      }
      if (maps.includes('metalness') && set.maps.metalness) {
        material.metalnessMap = set.maps.metalness;
        if (record.applyFactors) material.metalness = preset.metalness;
      }
      if (record.allowAlbedo && set.maps.albedo) material.map = set.maps.albedo;
    }
    if (record.applyFactors) {
      if (preset.envMapIntensity !== undefined && record.applyEnv) material.envMapIntensity = preset.envMapIntensity;
      if (maps.includes('metalness') && !set?.maps.metalness && preset.metalness !== undefined) {
        material.metalness = preset.metalness;
      }
    }
    material.userData.pbrPreset = record.presetName;
    material.userData.pbrType = preset.type ?? 'shader';
    material.userData.pbrQuality = this.quality;
    material.needsUpdate = true;
  }

  // Creates (or returns a cached) library-owned material for a surface preset.
  get(presetName, options = {}) {
    const preset = resolvePreset(presetName, options);
    const { name: _ignoredName, ...keyOptions } = options;
    const key = `${presetName}|${serializeKey(keyOptions)}|${serializeKey(preset)}`;
    let material = this.materials.get(key);
    if (material) return material;
    const params = {
      color: new Color(preset.color ?? 0xffffff),
      roughness: preset.roughness ?? 0.7,
      metalness: preset.metalness ?? 0,
      envMapIntensity: preset.envMapIntensity ?? 1,
    };
    if (preset.emissive !== undefined) params.emissive = new Color(preset.emissive);
    if (preset.emissiveIntensity !== undefined) params.emissiveIntensity = preset.emissiveIntensity;
    if (preset.side !== undefined) params.side = preset.side;
    if (preset.physical) Object.assign(params, preset.physical);
    // Car-paint finishes pass physical parameters (clearcoat, sheen, iridescence)
    // directly on the preset/options; explicit top-level values win over defaults.
    for (const field of [
      'clearcoat', 'clearcoatRoughness', 'sheen', 'sheenColor', 'sheenRoughness',
      'iridescence', 'iridescenceIOR', 'ior', 'reflectivity', 'transparent',
      'opacity', 'depthWrite', 'transmission', 'thickness', 'specularIntensity',
    ]) {
      if (preset[field] !== undefined) {
        params[field] = field === 'sheenColor' ? new Color(preset[field]) : preset[field];
      }
    }
    material = preset.physical ? new MeshPhysicalMaterial(params) : new MeshStandardMaterial(params);
    material.name = options.name ?? `pbr:${presetName}`;
    const maps = options.maps ?? preset.maps ?? BASE_MAPS;
    const record = {
      material,
      presetName: String(presetName),
      preset,
      maps,
      applyFactors: options.applyFactors !== false,
      applyEnv: options.applyEnv !== false,
      allowAlbedo: options.applyAlbedo ?? preset.albedo !== false,
    };
    this._applyRecord(material, record);
    this.records.set(material, record);
    this.created.add(material);
    this.materials.set(key, material);
    this.stats.materialBuilds += 1;
    return material;
  }

  // Enhances an existing material in place, preserving base colour, map,
  // emissiveMap, transparency and custom shader hooks. The library owns only
  // the generated maps, never the material itself.
  enhance(material, presetName, options = {}) {
    const preset = resolvePreset(presetName, options);
    const maps = options.maps ?? preset.maps ?? BASE_MAPS;
    const record = {
      material,
      presetName: String(presetName),
      preset,
      maps,
      applyFactors: options.applyFactors !== false,
      applyEnv: options.applyEnv !== false,
      allowAlbedo: options.applyAlbedo === true,
    };
    this._applyRecord(material, record);
    this.records.set(material, record);
    return material;
  }

  // Convenience factory for the existing vehicle paint cache.
  createCarPaint(color, finish = 'gloss') {
    const finishParams = PBR_FINISHES[finish] ?? PBR_FINISHES.gloss;
    return this.get('carPaint', {
      name: `paint:${finish}`,
      color,
      ...finishParams,
      side: DoubleSide,
    });
  }

  // Release a library-owned material without disturbing shared materials or
  // texture sets still used by other records. Enhanced user materials are not
  // owned by the library and are therefore refused.
  release(material) {
    if (!material || !this.created.has(material)) return false;
    this.records.delete(material);
    this.created.delete(material);
    for (const [key, cached] of this.materials) {
      if (cached === material) this.materials.delete(key);
    }
    material.dispose();
    const active = new Set();
    for (const record of this.records.values()) {
      if (record.activeSet) active.add(record.activeSet);
    }
    for (const [key, set] of [...this.textureSets]) {
      if (active.has(set)) continue;
      for (const texture of set.textures) texture.dispose();
      this.textureSets.delete(key);
    }
    return true;
  }

  // Switches all registered world/vehicle/interior materials to a new tier.
  // Every registered material is re-pointed at the new texture sets, then the
  // previous tier's sets are disposed immediately so GPU memory follows quality.
  // Library materials are shared, never cloned by consumers (see PBR_MATERIALS.md).
  setQuality(quality) {
    const next = PBR_QUALITY[quality] ? quality : 'high';
    if (next === this.quality) return this;
    this.quality = next;
    this.stats.qualityChanges += 1;
    const active = new Set();
    for (const record of this.records.values()) {
      this._applyRecord(record.material, record);
      if (record.activeSet) active.add(record.activeSet);
    }
    for (const [key, set] of [...this.textureSets]) {
      if (active.has(set)) continue;
      for (const texture of set.textures) texture.dispose();
      this.textureSets.delete(key);
    }
    return this;
  }

  diagnostics() {
    let bytes = 0;
    let textures = 0;
    const types = new Set();
    for (const set of this.textureSets.values()) {
      bytes += set.bytes;
      textures += set.textures.length;
      types.add(set.type);
    }
    const presetsUsed = new Set();
    let enhancedMaterials = 0;
    for (const record of this.records.values()) {
      presetsUsed.add(record.presetName);
      if (!this.created.has(record.material)) enhancedMaterials += 1;
    }
    return {
      module: 'PBR_MATERIALS',
      quality: this.quality,
      textureSize: this.tier.textureSize,
      anisotropy: this.tier.anisotropy,
      textureSets: this.textureSets.size,
      textures,
      textureBytes: bytes,
      textureMemoryMB: Math.round((bytes / (1024 * 1024)) * 100) / 100,
      createdMaterials: this.created.size,
      enhancedMaterials,
      materials: this.records.size,
      presetsUsed: [...presetsUsed].sort(),
      types: [...types].sort(),
      stats: { ...this.stats },
    };
  }

  dispose() {
    for (const set of this.textureSets.values()) {
      for (const texture of set.textures) texture.dispose();
    }
    this.textureSets.clear();
    for (const material of this.created) material.dispose();
    this.created.clear();
    this.materials.clear();
    this.records.clear();
  }
}

// Shared singleton used by the world, buildings, vehicles and interiors.
export const pbrLibrary = new PbrMaterialLibrary('high');
