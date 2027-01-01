// GLSL for the reflection system and the small helpers that splice it into
// three.js physically based materials with `onBeforeCompile`.
import { Material, Matrix4, ShaderChunk, Vector4 } from 'three';
import { ROAD_MIRROR_HEIGHT } from './config.js';

/** Uniform objects shared by every patched material, so one write updates all of them. */
export function createReflectionUniforms() {
  return {
    uBsProbe: { value: null },
    uBsProbeSphere: { value: new Vector4(0, 0, 0, 1) }, // xyz capture centre, w influence radius
    uBsProbeProxy: { value: 28 },
    uBsProbeOn: { value: 0 },
    uBsHistory: { value: null },
    uBsPrevViewProj: { value: new Matrix4() },
    uBsSsrOn: { value: 0 },
    uBsSsrSteps: { value: 28 },
    uBsRippleOn: { value: 0 },
    uBsMirrorY: { value: ROAD_MIRROR_HEIGHT },
  };
}

// The single environment lookup inside three's getIBLRadiance().
const RADIANCE_SAMPLE =
  /(vec4 envMapColor = textureLod\( envMap, envMapRotation \* reflectVec, roughnessToMip\( roughness \) \);\s*)return envMapColor\.rgb \* envMapIntensity;/;

// Blends the local probe over the sky environment near the point it was
// captured from, with a sphere-proxy parallax correction close to that point.
const PROBE_PARS = /* glsl */ `
#ifdef ENVMAP_TYPE_PMREM
uniform samplerCube uBsProbe;
uniform vec4 uBsProbeSphere;
uniform float uBsProbeProxy;
uniform float uBsProbeOn;
vec3 bsProbeRadiance( const in vec3 sky, const in vec3 direction, const in float roughness ) {
	if ( uBsProbeOn <= 0.0 || ! gl_FrontFacing ) return sky;
	vec3 offset = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz - uBsProbeSphere.xyz;
	float reach = length( offset );
	float weight = uBsProbeOn * ( 1.0 - smoothstep( uBsProbeSphere.w * 0.4, uBsProbeSphere.w, reach ) );
	if ( weight <= 0.0 ) return sky;
	vec3 lookup = direction;
	float c = reach * reach - uBsProbeProxy * uBsProbeProxy;
	if ( c < 0.0 ) {
		float b = dot( offset, direction );
		vec3 proxyHit = offset + direction * ( sqrt( b * b - c ) - b );
		lookup = mix( normalize( proxyHit ), direction, smoothstep( 0.5 * uBsProbeProxy, uBsProbeProxy, reach ) );
	}
	return mix( sky, textureLod( uBsProbe, lookup, roughnessToMip( roughness ) ).rgb, weight );
}
#endif
`;

/** Returns the patched chunk, or null when three.js no longer matches the expected code. */
export function patchEnvmapChunk(chunk) {
  if (!RADIANCE_SAMPLE.test(chunk) || !chunk.includes('vec3 getIBLIrradiance(')) return null;
  return chunk
    .replace('vec3 getIBLIrradiance(', `${PROBE_PARS}\n\tvec3 getIBLIrradiance(`)
    .replace(RADIANCE_SAMPLE, '$1return bsProbeRadiance( envMapColor.rgb * envMapIntensity, reflectVec, roughness );');
}

let patchedEnvmapChunk;
let warnedAboutChunk = false;

/** Adds the probe lookup to a material's shader. Returns false if it could not. */
export function injectProbe(shader, uniforms) {
  if (patchedEnvmapChunk === undefined) patchedEnvmapChunk = patchEnvmapChunk(ShaderChunk.envmap_physical_pars_fragment);
  const include = '#include <envmap_physical_pars_fragment>';
  if (!patchedEnvmapChunk || !shader.fragmentShader.includes(include)) {
    if (!warnedAboutChunk) {
      warnedAboutChunk = true;
      console.warn('Reflections: the three.js environment shader changed; local probe reflections are off.');
    }
    return false;
  }
  shader.uniforms.uBsProbe = uniforms.uBsProbe;
  shader.uniforms.uBsProbeSphere = uniforms.uBsProbeSphere;
  shader.uniforms.uBsProbeProxy = uniforms.uBsProbeProxy;
  shader.uniforms.uBsProbeOn = uniforms.uBsProbeOn;
  shader.fragmentShader = shader.fragmentShader.replace(include, patchedEnvmapChunk);
  return true;
}

// Rain ripples and screen-space tracing for wet ground. `wetHash`, `wetNoise`
// and the weather uniforms are declared by Weather.wetten.
const WET_PARS = /* glsl */ `
uniform float uBsSsrOn;
uniform sampler2D uBsHistory;
uniform mat4 uBsPrevViewProj;
uniform int uBsSsrSteps;
uniform float uBsRippleOn;
uniform float uBsMirrorY;

// Expanding rings from raindrops: two offset grids with one drop per cell.
vec2 bsRainRipple( vec2 p, float time ) {
	vec2 slope = vec2( 0.0 );
	for ( int layer = 0; layer < 2; layer ++ ) {
		vec2 q = p * ( layer == 0 ? 2.6 : 3.7 ) + float( layer ) * 31.7;
		vec2 cell = floor( q );
		float seed = wetHash( cell + 3.1 );
		vec2 away = fract( q ) - 0.3 - 0.4 * vec2( wetHash( cell + 17.0 ), wetHash( cell + 41.0 ) );
		float dist = length( away );
		float phase = fract( time * ( 1.2 + 0.6 * seed ) + seed * 7.0 );
		float gap = dist - phase * 0.24;
		slope += away / max( dist, 0.001 ) * sin( gap * 55.0 ) * ( 1.0 - smoothstep( 0.0, 0.06, abs( gap ) ) ) * ( 1.0 - phase );
	}
	return slope;
}

// Marches the reflected ray through the previous frame's depth, reprojected
// into that frame's view, so nothing from the frame being drawn is needed.
vec4 bsTraceReflection( vec3 origin, vec3 direction, float roughness, vec3 toCamera ) {
	if ( direction.y < 0.01 || roughness > 0.6 ) return vec4( 0.0 );
	// Rays that return toward the viewer would need surfaces the camera never saw.
	float facing = 1.0 - smoothstep( 0.2, 0.7, dot( direction, toCamera ) );
	if ( facing <= 0.0 ) return vec4( 0.0 );
	float jitter = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
	float travel = 0.25 + jitter * 0.35;
	float stride = 0.35;
	float previous = 0.0;
	for ( int i = 0; i < 32; i ++ ) {
		if ( i >= uBsSsrSteps || travel > 90.0 ) break;
		vec4 clip = uBsPrevViewProj * vec4( origin + direction * travel, 1.0 );
		if ( clip.w < 0.2 ) break;
		vec2 uv = clip.xy / clip.w * 0.5 + 0.5;
		if ( any( lessThan( uv, vec2( 0.0 ) ) ) || any( greaterThan( uv, vec2( 1.0 ) ) ) ) break;
		float surface = textureLod( uBsHistory, uv, 0.0 ).a;
		float behind = clip.w - surface;
		if ( behind > 0.0 && behind < 0.5 + stride * 1.2 + surface * 0.02 ) {
			float lo = previous;
			float hi = travel;
			for ( int k = 0; k < 5; k ++ ) {
				float mid = 0.5 * ( lo + hi );
				vec4 m = uBsPrevViewProj * vec4( origin + direction * mid, 1.0 );
				if ( m.w > textureLod( uBsHistory, m.xy / m.w * 0.5 + 0.5, 0.0 ).a ) hi = mid;
				else lo = mid;
			}
			vec4 found = uBsPrevViewProj * vec4( origin + direction * hi, 1.0 );
			vec2 at = found.xy / found.w * 0.5 + 0.5;
			vec2 border = smoothstep( vec2( 0.0 ), vec2( 0.08 ), at ) * ( 1.0 - smoothstep( vec2( 0.92 ), vec2( 1.0 ), at ) );
			float confidence = border.x * border.y * facing
				* ( 1.0 - smoothstep( 55.0, 90.0, hi ) )
				* ( 1.0 - smoothstep( 0.35, 0.6, roughness ) );
			float lod = clamp( roughness * clamp( hi / 8.0, 0.2, 1.0 ) * 7.0, 0.0, 4.0 );
			vec2 smear = vec2( 0.0, 0.003 + roughness * 0.03 );
			vec3 colour = textureLod( uBsHistory, at, lod ).rgb * 0.5
				+ textureLod( uBsHistory, at + smear, lod ).rgb * 0.25
				+ textureLod( uBsHistory, at - smear, lod ).rgb * 0.25;
			return vec4( min( colour, vec3( 8.0 ) ), confidence );
		}
		previous = travel;
		travel += stride;
		stride *= 1.16;
	}
	return vec4( 0.0 );
}
`;

// Replaces the specular environment radiance of wet pixels, so the material's
// own BRDF weights the reflection by view angle and roughness.
const WET_RADIANCE = /* glsl */ `
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
if ( wetHere > 0.01 ) {
	// A water film reflects from its own surface, which is flat in puddles.
	vec3 bsSurface = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 bsFilm = normalize( mix( bsSurface, vec3( 0.0, 1.0, 0.0 ), puddle ) );
	float bsRain = uBsRippleOn * smoothstep( 0.05, 0.5, uRain ) * ( 1.0 - smoothstep( 6.0, 20.0, distance( cameraPosition, vWetPos ) ) );
	if ( bsRain > 0.0 ) {
		vec2 bsSlope = bsRainRipple( vWetPos.xz, uTime ) * 0.22 * bsRain;
		bsFilm = normalize( bsFilm + vec3( bsSlope.x, 0.0, bsSlope.y ) );
	}
	radiance = mix( radiance, getIBLRadiance( geometryViewDir, normalize( ( viewMatrix * vec4( bsFilm, 0.0 ) ).xyz ), material.roughness ), wetHere );
	vec3 bsEye = normalize( cameraPosition - vWetPos );
	float bsStrength = wetHere * mix( 0.85, 1.0, puddle );
	float bsPlanar = uMirror > 0.5 ? 1.0 - smoothstep( 0.12, 0.35, abs( vWetPos.y - uBsMirrorY ) ) : 0.0;
	if ( bsPlanar < 0.999 && uBsSsrOn > 0.5 ) {
		vec4 bsHit = bsTraceReflection( vWetPos + vec3( 0.0, 0.02, 0.0 ), reflect( - bsEye, bsFilm ), roughnessFactor, bsEye );
		radiance = mix( radiance, bsHit.rgb, bsHit.a * bsStrength );
	}
	if ( bsPlanar > 0.0 ) {
		vec4 bsProjected = uMirrorMatrix * vec4( vWetPos, 1.0 );
		vec2 bsChop = vec2( wetNoise( vWetPos.xz * 3.1 + uTime * 2.3 ), wetNoise( vWetPos.zx * 2.7 - uTime * 2.0 ) ) - 0.5;
		vec2 bsAt = bsProjected.xy / bsProjected.w + bsChop * mix( 0.03, 0.008, puddle ) * ( 0.3 + uRain ) + bsFilm.xz * 0.04;
		float bsLod = clamp( ( roughnessFactor - 0.06 ) * 9.0, 0.0, 5.0 );
		vec2 bsSmear = vec2( 0.0, 0.002 + roughnessFactor * 0.025 );
		vec3 bsMirrored = textureLod( uReflection, clamp( bsAt, 0.001, 0.999 ), bsLod ).rgb * 0.5
			+ textureLod( uReflection, clamp( bsAt + bsSmear, 0.001, 0.999 ), bsLod ).rgb * 0.25
			+ textureLod( uReflection, clamp( bsAt - bsSmear, 0.001, 0.999 ), bsLod ).rgb * 0.25;
		radiance = mix( radiance, bsMirrored, bsPlanar * bsStrength );
	}
}
#endif
`;

/**
 * Adds wet-ground reflections to a shader that already declares `wetHere`,
 * `puddle` and `vWetPos` (see Weather.wetten).
 */
export function injectWetReflections(shader, uniforms) {
  Object.assign(shader.uniforms, {
    uBsHistory: uniforms.uBsHistory,
    uBsPrevViewProj: uniforms.uBsPrevViewProj,
    uBsSsrOn: uniforms.uBsSsrOn,
    uBsSsrSteps: uniforms.uBsSsrSteps,
    uBsRippleOn: uniforms.uBsRippleOn,
    uBsMirrorY: uniforms.uBsMirrorY,
  });
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <lights_physical_pars_fragment>',
      `#include <lights_physical_pars_fragment>
${WET_PARS}`,
    )
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${WET_RADIANCE}`);
}

/**
 * Wraps a material's existing shader hook so it can be extended without
 * replacing it, keeping three.js program caching correct.
 */
export function extendMaterialShader(material, extend, cacheKeySuffix) {
  const originalCompile = material.onBeforeCompile;
  const originalKey = material.customProgramCacheKey;
  // The default cache key is the hook's source, which the wrapper would hide.
  const defaultKeySource =
    originalKey === Material.prototype.customProgramCacheKey ? originalCompile.toString() : null;
  material.onBeforeCompile = function onBeforeCompile(shader, renderer) {
    originalCompile.call(this, shader, renderer);
    extend(shader);
  };
  material.customProgramCacheKey = function customProgramCacheKey() {
    return `${defaultKeySource ?? originalKey.call(this)}|${cacheKeySuffix}`;
  };
  material.needsUpdate = true;
}
