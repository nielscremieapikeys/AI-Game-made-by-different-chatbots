// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  Color,
  DepthTexture,
  ColorManagement,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  RawShaderMaterial,
  SRGBColorSpace,
  ShaderMaterial,
  Timer,
  UniformsUtils,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three';
import { CD, ED, RenderPassBase, TD } from '../traffic/pedestrians.js';
import { __bsGfx } from '../game/visualExtras.js';
import { AmbientOcclusionPass } from './ambientOcclusion.js';
import { GodRaysPass } from './godRays.js';
import { normalizeGodRayLevel } from './godRayModel.js';
import { AdaptiveResolutionController } from './performanceScaling.js';
export var eO = class {
  constructor(e) {
    this._mesh = new Mesh(ED, e);
  }
  dispose() {
    this._mesh.geometry.dispose();
  }
  render(e) {
    e.render(this._mesh, TD);
  }
  get material() {
    return this._mesh.material;
  }
  set material(e) {
    this._mesh.material = e;
  }
};
var tO = class extends RenderPassBase {
  constructor(e, t = `tDiffuse`) {
    (super(),
      (this.textureID = t),
      (this.uniforms = null),
      (this.material = null),
      e instanceof ShaderMaterial
        ? ((this.uniforms = e.uniforms), (this.material = e))
        : e &&
          ((this.uniforms = UniformsUtils.clone(e.uniforms)),
          (this.material = new ShaderMaterial({
            name: e.name === void 0 ? `unspecified` : e.name,
            defines: Object.assign({}, e.defines),
            uniforms: this.uniforms,
            vertexShader: e.vertexShader,
            fragmentShader: e.fragmentShader,
          }))),
      (this._fsQuad = new eO(this.material)));
  }
  render(e, t, n) {
    (this.uniforms[this.textureID] && (this.uniforms[this.textureID].value = n.texture),
      (this._fsQuad.material = this.material),
      this.renderToScreen
        ? e.setRenderTarget(null)
        : (e.setRenderTarget(t), this.clear && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil)),
      this._fsQuad.render(e));
  }
  dispose() {
    (this.material.dispose(), this._fsQuad.dispose());
  }
};
var nO = class extends RenderPassBase {
  constructor(e, t) {
    (super(), (this.scene = e), (this.camera = t), (this.clear = !0), (this.needsSwap = !1), (this.inverse = !1));
  }
  render(e, t, n) {
    let r = e.getContext(),
      i = e.state,
      a,
      o;
    (i.buffers.color.setMask(!1),
      i.buffers.depth.setMask(!1),
      i.buffers.color.setLocked(!0),
      i.buffers.depth.setLocked(!0),
      this.inverse ? ((a = 0), (o = 1)) : ((a = 1), (o = 0)),
      i.buffers.stencil.setTest(!0),
      i.buffers.stencil.setOp(r.REPLACE, r.REPLACE, r.REPLACE),
      i.buffers.stencil.setFunc(r.ALWAYS, a, 0xffffffff),
      i.buffers.stencil.setClear(o),
      i.buffers.stencil.setLocked(!0),
      e.setRenderTarget(n),
      this.clear && e.clear(),
      e.render(this.scene, this.camera),
      e.setRenderTarget(t),
      this.clear && e.clear(),
      e.render(this.scene, this.camera),
      i.buffers.color.setLocked(!1),
      i.buffers.depth.setLocked(!1),
      i.buffers.color.setMask(!0),
      i.buffers.depth.setMask(!0),
      i.buffers.stencil.setLocked(!1),
      i.buffers.stencil.setFunc(r.EQUAL, 1, 0xffffffff),
      i.buffers.stencil.setOp(r.KEEP, r.KEEP, r.KEEP),
      i.buffers.stencil.setLocked(!0));
  }
};
var rO = class extends RenderPassBase {
  constructor() {
    (super(), (this.needsSwap = !1));
  }
  render(e) {
    (e.state.buffers.stencil.setLocked(!1), e.state.buffers.stencil.setTest(!1));
  }
};
var EffectComposer = class {
  constructor(e, t) {
    if (((this.renderer = e), (this._pixelRatio = e.getPixelRatio()), t === void 0)) {
      let n = e.getSize(new Vector2());
      ((this._width = n.width),
        (this._height = n.height),
        (t = new WebGLRenderTarget(this._width * this._pixelRatio, this._height * this._pixelRatio, {
          type: HalfFloatType,
        })),
        (t.texture.name = `EffectComposer.rt1`));
    } else ((this._width = t.width), (this._height = t.height));
    ((this.renderTarget1 = t),
      (this.renderTarget2 = t.clone()),
      (this.renderTarget2.texture.name = `EffectComposer.rt2`),
      (this.writeBuffer = this.renderTarget1),
      (this.readBuffer = this.renderTarget2),
      (this.renderToScreen = !0),
      (this.passes = []),
      (this.copyPass = new tO(CD)),
      (this.copyPass.material.blending = 0),
      (this.timer = new Timer()));
  }
  swapBuffers() {
    let e = this.readBuffer;
    ((this.readBuffer = this.writeBuffer), (this.writeBuffer = e));
  }
  addPass(e) {
    (this.passes.push(e), e.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio));
  }
  insertPass(e, t) {
    (this.passes.splice(t, 0, e), e.setSize(this._width * this._pixelRatio, this._height * this._pixelRatio));
  }
  removePass(e) {
    let t = this.passes.indexOf(e);
    t !== -1 && this.passes.splice(t, 1);
  }
  isLastEnabledPass(e) {
    for (let t = e + 1; t < this.passes.length; t++) if (this.passes[t].enabled) return !1;
    return !0;
  }
  render(e) {
    (this.timer.update(), e === void 0 && (e = this.timer.getDelta()));
    let t = this.renderer.getRenderTarget(),
      n = !1;
    for (let t = 0, r = this.passes.length; t < r; t++) {
      let r = this.passes[t];
      if (r.enabled !== !1) {
        if (
          ((r.renderToScreen = this.renderToScreen && this.isLastEnabledPass(t)),
          r.render(this.renderer, this.writeBuffer, this.readBuffer, e, n),
          r.needsSwap)
        ) {
          if (n) {
            let t = this.renderer.getContext(),
              n = this.renderer.state.buffers.stencil;
            (n.setFunc(t.NOTEQUAL, 1, 0xffffffff),
              this.copyPass.render(this.renderer, this.writeBuffer, this.readBuffer, e),
              n.setFunc(t.EQUAL, 1, 0xffffffff));
          }
          this.swapBuffers();
        }
        nO !== void 0 && (r instanceof nO ? (n = !0) : r instanceof rO && (n = !1));
      }
    }
    this.renderer.setRenderTarget(t);
  }
  reset(e) {
    if (e === void 0) {
      let t = this.renderer.getSize(new Vector2());
      ((this._pixelRatio = this.renderer.getPixelRatio()),
        (this._width = t.width),
        (this._height = t.height),
        (e = this.renderTarget1.clone()).setSize(this._width * this._pixelRatio, this._height * this._pixelRatio));
    }
    (this.renderTarget1.dispose(),
      this.renderTarget2.dispose(),
      (this.renderTarget1 = e),
      (this.renderTarget2 = e.clone()),
      (this.writeBuffer = this.renderTarget1),
      (this.readBuffer = this.renderTarget2));
  }
  setSize(e, t) {
    ((this._width = e), (this._height = t));
    let n = this._width * this._pixelRatio,
      r = this._height * this._pixelRatio;
    (this.renderTarget1.setSize(n, r), this.renderTarget2.setSize(n, r));
    for (let e = 0; e < this.passes.length; e++) this.passes[e].setSize(n, r);
  }
  setPixelRatio(e) {
    ((this._pixelRatio = e), this.setSize(this._width, this._height));
  }
  dispose() {
    for (const pass of this.passes) pass.dispose?.();
    this.passes.length = 0;
    (this.renderTarget1.depthTexture?.dispose(),
      this.renderTarget2.depthTexture?.dispose(),
      this.renderTarget1.dispose(),
      this.renderTarget2.dispose(),
      this.copyPass.dispose());
  }
};
var aO = {
  name: `OutputShader`,
  uniforms: {
    tDiffuse: { value: null },
    toneMappingExposure: { value: 1 },
    // Light shafts from GodRaysPass; inert while uShaftsOn is 0.
    tShafts: { value: null },
    tShaftDepth: { value: null },
    uShaftTexel: { value: new Vector2(1, 1) },
    uShaftRange: { value: new Vector2(0.15, 6000) },
    uShaftColor: { value: new Vector3(1, 1, 1) },
    uShaftsOn: { value: 0 },
  },
  vertexShader: `
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
  fragmentShader: `

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		uniform highp sampler2D tShafts;
		uniform highp sampler2D tShaftDepth;
		uniform vec2 uShaftTexel;
		uniform vec2 uShaftRange;
		uniform vec3 uShaftColor;
		uniform float uShaftsOn;

		// Depth-aware 2x2 upsample of the half-resolution shafts, so roof lines and
		// trunks stay sharp against the glow.
		vec3 lightShafts() {
			float depth = texture2D( tShaftDepth, vUv ).x;
			float z = uShaftRange.x * uShaftRange.y / ( uShaftRange.y - depth * ( uShaftRange.y - uShaftRange.x ) );
			vec2 grid = vUv / uShaftTexel - 0.5;
			vec2 base = floor( grid );
			vec2 f = grid - base;
			float sum = 0.0;
			float total = 0.0;
			for ( int i = 0; i < 4; i ++ ) {
				vec2 corner = vec2( mod( float( i ), 2.0 ), floor( float( i ) / 2.0 ) );
				vec2 s = texture2D( tShafts, ( base + corner + 0.5 ) * uShaftTexel ).rg;
				vec2 bilinear = mix( 1.0 - f, f, corner );
				float w = bilinear.x * bilinear.y * ( max( 0.0, 1.0 - abs( s.g - z ) / ( 0.05 * z + 0.25 ) ) + 0.001 );
				sum += s.r * w;
				total += w;
			}
			float shaft = total > 0.0 ? sum / total : 0.0;
			// Soft shoulder: strong beams never clip into a flat white wedge.
			return uShaftColor * ( shaft / ( 1.0 + 0.6 * shaft ) );
		}

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );
			// A restrained saturation lift gives sunlit materials a little more colour
			// without shifting the hue balance or flattening the filmic highlights.
			float sceneLuma = dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
			gl_FragColor.rgb = mix( vec3( sceneLuma ), gl_FragColor.rgb, 1.035 );

			// tone mapping

			if ( uShaftsOn > 0.5 ) gl_FragColor.rgb += lightShafts();

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

			// Fine screen-space dither removes 8-bit banding in smooth sky gradients.
			float ditherNoise = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) + fract( sin( dot( gl_FragCoord.xy + 17.0, vec2( 39.346, 11.135 ) ) ) * 43758.5453 ) - 1.0;
			gl_FragColor.rgb += ditherNoise / 255.0;

		}`,
};
var oO = class extends RenderPassBase {
  constructor() {
    (super(),
      (this.isOutputPass = !0),
      (this.uniforms = UniformsUtils.clone(aO.uniforms)),
      (this.material = new RawShaderMaterial({
        name: aO.name,
        uniforms: this.uniforms,
        vertexShader: aO.vertexShader,
        fragmentShader: aO.fragmentShader,
      })),
      (this._fsQuad = new eO(this.material)),
      (this._outputColorSpace = null),
      (this._toneMapping = null));
  }
  render(e, t, n) {
    ((this.uniforms.tDiffuse.value = n.texture),
      (this.uniforms.toneMappingExposure.value = e.toneMappingExposure),
      (this._outputColorSpace !== e.outputColorSpace || this._toneMapping !== e.toneMapping) &&
        ((this._outputColorSpace = e.outputColorSpace),
        (this._toneMapping = e.toneMapping),
        (this.material.defines = {}),
        ColorManagement.getTransfer(this._outputColorSpace) === `srgb` && (this.material.defines.SRGB_TRANSFER = ``),
        this._toneMapping === 1
          ? (this.material.defines.LINEAR_TONE_MAPPING = ``)
          : this._toneMapping === 2
            ? (this.material.defines.REINHARD_TONE_MAPPING = ``)
            : this._toneMapping === 3
              ? (this.material.defines.CINEON_TONE_MAPPING = ``)
              : this._toneMapping === 4
                ? (this.material.defines.ACES_FILMIC_TONE_MAPPING = ``)
                : this._toneMapping === 6
                  ? (this.material.defines.AGX_TONE_MAPPING = ``)
                  : this._toneMapping === 7
                    ? (this.material.defines.NEUTRAL_TONE_MAPPING = ``)
                    : this._toneMapping === 5 && (this.material.defines.CUSTOM_TONE_MAPPING = ``),
        (this.material.needsUpdate = !0)),
      this.renderToScreen === !0
        ? e.setRenderTarget(null)
        : (e.setRenderTarget(t), this.clear && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil)),
      this._fsQuad.render(e));
  }
  dispose() {
    (this.material.dispose(), this._fsQuad.dispose());
  }
};
var sO = class extends RenderPassBase {
  constructor(e, t, n = null, r = null, i = null) {
    (super(),
      (this.scene = e),
      (this.camera = t),
      (this.overrideMaterial = n),
      (this.clearColor = r),
      (this.clearAlpha = i),
      (this.clear = !0),
      (this.clearDepth = !1),
      (this.needsSwap = !1),
      (this.isRenderPass = !0),
      (this._oldClearColor = new Color()));
  }
  render(e, t, n) {
    let r = e.autoClear,
      i,
      a;
    ((e.autoClear = !1),
      this.overrideMaterial !== null &&
        ((a = this.scene.overrideMaterial), (this.scene.overrideMaterial = this.overrideMaterial)),
      this.clearColor !== null &&
        (e.getClearColor(this._oldClearColor), e.setClearColor(this.clearColor, e.getClearAlpha())),
      this.clearAlpha !== null && ((i = e.getClearAlpha()), e.setClearAlpha(this.clearAlpha)),
      this.clearDepth == 1 && e.clearDepth(),
      e.setRenderTarget(this.renderToScreen ? null : n),
      this.clear === !0 && e.clear(e.autoClearColor, e.autoClearDepth, e.autoClearStencil),
      e.render(this.scene, this.camera),
      this.clearColor !== null && e.setClearColor(this._oldClearColor),
      this.clearAlpha !== null && e.setClearAlpha(i),
      this.overrideMaterial !== null && (this.scene.overrideMaterial = a),
      (e.autoClear = r));
  }
};
var cO = {
  name: `LuminosityHighPassShader`,
  uniforms: {
    tDiffuse: { value: null },
    luminosityThreshold: { value: 1 },
    smoothWidth: { value: 1 },
    defaultColor: { value: new Color(0) },
    defaultOpacity: { value: 0 },
  },
  vertexShader: `

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
  fragmentShader: `

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			texel.r = (texel.r >= 0.0 && texel.r <= 65504.0) ? texel.r : 0.0;
			texel.g = (texel.g >= 0.0 && texel.g <= 65504.0) ? texel.g : 0.0;
			texel.b = (texel.b >= 0.0 && texel.b <= 65504.0) ? texel.b : 0.0;
			texel.a = (texel.a >= 0.0 && texel.a <= 1.0) ? texel.a : 1.0;

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`,
};
var UnrealBloomPass = class e extends RenderPassBase {
  constructor(e, t = 1, n, r) {
    (super(),
      (this.strength = t),
      (this.radius = n),
      (this.threshold = r),
      (this.resolution = e === void 0 ? new Vector2(256, 256) : new Vector2(e.x, e.y)),
      (this.clearColor = new Color(0, 0, 0)),
      (this.needsSwap = !1),
      (this.renderTargetsHorizontal = []),
      (this.renderTargetsVertical = []),
      (this.nMips = 5));
    let i = Math.round(this.resolution.x / 2),
      a = Math.round(this.resolution.y / 2);
    ((this.renderTargetBright = new WebGLRenderTarget(i, a, { type: HalfFloatType, depthBuffer: !1 })),
      (this.renderTargetBright.texture.name = `UnrealBloomPass.bright`),
      (this.renderTargetBright.texture.generateMipmaps = !1));
    for (let e = 0; e < this.nMips; e++) {
      let t = new WebGLRenderTarget(i, a, { type: HalfFloatType, depthBuffer: !1 });
      ((t.texture.name = `UnrealBloomPass.h` + e),
        (t.texture.generateMipmaps = !1),
        this.renderTargetsHorizontal.push(t));
      let n = new WebGLRenderTarget(i, a, { type: HalfFloatType, depthBuffer: !1 });
      ((n.texture.name = `UnrealBloomPass.v` + e),
        (n.texture.generateMipmaps = !1),
        this.renderTargetsVertical.push(n),
        (i = Math.round(i / 2)),
        (a = Math.round(a / 2)));
    }
    let o = cO;
    ((this.highPassUniforms = UniformsUtils.clone(o.uniforms)),
      (this.highPassUniforms.luminosityThreshold.value = r),
      (this.highPassUniforms.smoothWidth.value = 0.01),
      (this.materialHighPassFilter = new ShaderMaterial({
        uniforms: this.highPassUniforms,
        vertexShader: o.vertexShader,
        fragmentShader: o.fragmentShader,
      })),
      (this.separableBlurMaterials = []));
    let s = [6, 10, 14, 18, 22];
    ((i = Math.round(this.resolution.x / 2)), (a = Math.round(this.resolution.y / 2)));
    for (let e = 0; e < this.nMips; e++)
      (this.separableBlurMaterials.push(this._getSeparableBlurMaterial(s[e])),
        (this.separableBlurMaterials[e].uniforms.invSize.value = new Vector2(1 / i, 1 / a)),
        (i = Math.round(i / 2)),
        (a = Math.round(a / 2)));
    ((this.compositeMaterial = this._getCompositeMaterial(this.nMips)),
      (this.compositeMaterial.uniforms.blurTexture1.value = this.renderTargetsVertical[0].texture),
      (this.compositeMaterial.uniforms.blurTexture2.value = this.renderTargetsVertical[1].texture),
      (this.compositeMaterial.uniforms.blurTexture3.value = this.renderTargetsVertical[2].texture),
      (this.compositeMaterial.uniforms.blurTexture4.value = this.renderTargetsVertical[3].texture),
      (this.compositeMaterial.uniforms.blurTexture5.value = this.renderTargetsVertical[4].texture),
      (this.compositeMaterial.uniforms.bloomStrength.value = t),
      (this.compositeMaterial.uniforms.bloomRadius.value = 0.1));
    let c = [1, 0.8, 0.6, 0.4, 0.2];
    ((this.compositeMaterial.uniforms.bloomFactors.value = c),
      (this.bloomTintColors = [
        new Vector3(1, 1, 1),
        new Vector3(1, 1, 1),
        new Vector3(1, 1, 1),
        new Vector3(1, 1, 1),
        new Vector3(1, 1, 1),
      ]),
      (this.compositeMaterial.uniforms.bloomTintColors.value = this.bloomTintColors),
      (this.copyUniforms = UniformsUtils.clone(CD.uniforms)),
      (this.blendMaterial = new ShaderMaterial({
        uniforms: this.copyUniforms,
        vertexShader: CD.vertexShader,
        fragmentShader: CD.fragmentShader,
        premultipliedAlpha: !0,
        blending: 2,
        depthTest: !1,
        depthWrite: !1,
        transparent: !0,
      })),
      (this._oldClearColor = new Color()),
      (this._oldClearAlpha = 1),
      (this._basic = new MeshBasicMaterial()),
      (this._fsQuad = new eO(null)));
  }
  dispose() {
    for (let e = 0; e < this.renderTargetsHorizontal.length; e++) this.renderTargetsHorizontal[e].dispose();
    for (let e = 0; e < this.renderTargetsVertical.length; e++) this.renderTargetsVertical[e].dispose();
    this.renderTargetBright.dispose();
    for (let e = 0; e < this.separableBlurMaterials.length; e++) this.separableBlurMaterials[e].dispose();
    (this.materialHighPassFilter.dispose(),
      this.compositeMaterial.dispose(),
      this.blendMaterial.dispose(),
      this._basic.dispose(),
      this._fsQuad.dispose());
  }
  setSize(e, t) {
    let n = Math.round(e / 2),
      r = Math.round(t / 2);
    this.renderTargetBright.setSize(n, r);
    for (let e = 0; e < this.nMips; e++)
      (this.renderTargetsHorizontal[e].setSize(n, r),
        this.renderTargetsVertical[e].setSize(n, r),
        (this.separableBlurMaterials[e].uniforms.invSize.value = new Vector2(1 / n, 1 / r)),
        (n = Math.round(n / 2)),
        (r = Math.round(r / 2)));
  }
  render(t, n, r, i, a) {
    (t.getClearColor(this._oldClearColor), (this._oldClearAlpha = t.getClearAlpha()));
    let o = t.autoClear;
    ((t.autoClear = !1),
      t.setClearColor(this.clearColor, 0),
      a && t.state.buffers.stencil.setTest(!1),
      this.renderToScreen &&
        ((this._fsQuad.material = this._basic),
        (this._basic.map = r.texture),
        t.setRenderTarget(null),
        t.clear(),
        this._fsQuad.render(t)),
      (this.highPassUniforms.tDiffuse.value = r.texture),
      (this.highPassUniforms.luminosityThreshold.value = this.threshold),
      (this._fsQuad.material = this.materialHighPassFilter),
      t.setRenderTarget(this.renderTargetBright),
      t.clear(),
      this._fsQuad.render(t));
    let s = this.renderTargetBright;
    for (let n = 0; n < this.nMips; n++)
      ((this._fsQuad.material = this.separableBlurMaterials[n]),
        (this.separableBlurMaterials[n].uniforms.colorTexture.value = s.texture),
        (this.separableBlurMaterials[n].uniforms.direction.value = e.BlurDirectionX),
        t.setRenderTarget(this.renderTargetsHorizontal[n]),
        t.clear(),
        this._fsQuad.render(t),
        (this.separableBlurMaterials[n].uniforms.colorTexture.value = this.renderTargetsHorizontal[n].texture),
        (this.separableBlurMaterials[n].uniforms.direction.value = e.BlurDirectionY),
        t.setRenderTarget(this.renderTargetsVertical[n]),
        t.clear(),
        this._fsQuad.render(t),
        (s = this.renderTargetsVertical[n]));
    ((this._fsQuad.material = this.compositeMaterial),
      (this.compositeMaterial.uniforms.bloomStrength.value = this.strength),
      (this.compositeMaterial.uniforms.bloomRadius.value = this.radius),
      (this.compositeMaterial.uniforms.bloomTintColors.value = this.bloomTintColors),
      t.setRenderTarget(this.renderTargetsHorizontal[0]),
      t.clear(),
      this._fsQuad.render(t),
      (this._fsQuad.material = this.blendMaterial),
      (this.copyUniforms.tDiffuse.value = this.renderTargetsHorizontal[0].texture),
      a && t.state.buffers.stencil.setTest(!0),
      this.renderToScreen ? t.setRenderTarget(null) : t.setRenderTarget(r),
      this._fsQuad.render(t),
      t.setClearColor(this._oldClearColor, this._oldClearAlpha),
      (t.autoClear = o));
  }
  _getSeparableBlurMaterial(e) {
    let t = [],
      n = e / 3;
    for (let r = 0; r < e; r++) t.push((0.39894 * Math.exp((-0.5 * r * r) / (n * n))) / n);
    let r = [],
      i = [];
    for (let n = 1; n < e; n += 2) {
      let a = t[n],
        o = n + 1 < e ? t[n + 1] : 0,
        s = a + o;
      (r.push((n * a + (n + 1) * o) / s), i.push(s));
    }
    return new ShaderMaterial({
      defines: { KERNEL_PAIRS: r.length },
      uniforms: {
        colorTexture: { value: null },
        invSize: { value: new Vector2(0.5, 0.5) },
        direction: { value: new Vector2(0.5, 0.5) },
        centerWeight: { value: t[0] },
        gaussianOffsets: { value: r },
        gaussianWeights: { value: i },
      },
      vertexShader: `

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,
      fragmentShader: `

				#include <common>

				varying vec2 vUv;

				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float centerWeight;
				uniform float gaussianOffsets[KERNEL_PAIRS];
				uniform float gaussianWeights[KERNEL_PAIRS];

				void main() {

					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * centerWeight;

					for ( int i = 0; i < KERNEL_PAIRS; i ++ ) {

						vec2 uvOffset = direction * invSize * gaussianOffsets[ i ];
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += ( sample1 + sample2 ) * gaussianWeights[ i ];

					}

					gl_FragColor = vec4( diffuseSum, 1.0 );

				}`,
    });
  }
  _getCompositeMaterial(e) {
    return new ShaderMaterial({
      defines: { NUM_MIPS: e },
      uniforms: {
        blurTexture1: { value: null },
        blurTexture2: { value: null },
        blurTexture3: { value: null },
        blurTexture4: { value: null },
        blurTexture5: { value: null },
        bloomStrength: { value: 1 },
        bloomFactors: { value: null },
        bloomTintColors: { value: null },
        bloomRadius: { value: 0 },
      },
      vertexShader: `

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,
      fragmentShader: `

				varying vec2 vUv;

				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor( const in float factor ) {

					float mirrorFactor = 1.2 - factor;
					return mix( factor, mirrorFactor, bloomRadius );

				}

				void main() {

					// 3.0 for backwards compatibility with previous alpha-based intensity
					vec3 bloom = 3.0 * bloomStrength * (
						lerpBloomFactor( bloomFactors[ 0 ] ) * bloomTintColors[ 0 ] * texture2D( blurTexture1, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 1 ] ) * bloomTintColors[ 1 ] * texture2D( blurTexture2, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 2 ] ) * bloomTintColors[ 2 ] * texture2D( blurTexture3, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 3 ] ) * bloomTintColors[ 3 ] * texture2D( blurTexture4, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 4 ] ) * bloomTintColors[ 4 ] * texture2D( blurTexture5, vUv ).rgb
					);

					float bloomAlpha = max( bloom.r, max( bloom.g, bloom.b ) );
					gl_FragColor = vec4( bloom, bloomAlpha );

				}`,
    });
  }
};
((UnrealBloomPass.BlurDirectionX = new Vector2(1, 0)), (UnrealBloomPass.BlurDirectionY = new Vector2(0, 1)));
export var uO = class {
  canvas;
  scene;
  camera;
  gl;
  composer = null;
  ao = null;
  quality = `high`;
  resolutionScale = new AdaptiveResolutionController();
  lastRenderAt = 0;
  renderPixelRatio = 1;
  nightLevel = 0;
  godRaysLevel = `high`;
  lightShafts = null;
  lightShaftsSupported = true;
  constructor(e, t, n) {
    ((this.canvas = e),
      (this.scene = t),
      (this.camera = n),
      (this.gl = new WebGLRenderer({ canvas: e, antialias: !0, powerPreference: `high-performance` })),
      (this.gl.outputColorSpace = SRGBColorSpace),
      (this.gl.toneMapping = 4),
      (this.gl.toneMappingExposure = 0.92),
      (this.gl.shadowMap.enabled = !0),
      (this.gl.shadowMap.type = 1),
      addEventListener(`resize`, () => this.resize()),
      e.addEventListener(`webglcontextlost`, (e) => e.preventDefault()));
  }
  setQuality(e) {
    // Every tier renders through the post chain so the GTAO pass can run before
    // bloom and output. Low/medium skip bloom but keep AO, tone mapping and grading.
    const nextQuality = [`low`, `medium`, `high`].includes(e) ? e : `high`;
    if (this.quality !== nextQuality) this.resolutionScale.reset();
    this.quality = nextQuality;
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.ao = null;
      this.lightShafts = null;
    }
    const tier = this.quality;
    const samples = tier === `low` ? 2 : 4;
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples });
    const composer = new EffectComposer(this.gl, target);
    const ao = new AmbientOcclusionPass(this.camera, tier);
    ao.scene = this.scene;
    ao.setSize(1, 1);
    composer.addPass(new sO(this.scene, this.camera));
    composer.addPass(ao);
    this.passOrder = [`scene`, `ao`];
    if (tier === `high`) {
      composer.addPass(new UnrealBloomPass(new Vector2(innerWidth, innerHeight), 0.18, 0.35, 4.5));
      this.passOrder.push(`bloom`);
    }
    composer.addPass(new oO());
    this.passOrder.push(`output`);
    // Both ping-pong targets need a depth texture because the scene pass writes
    // into readBuffer, which alternates after each swapping pass.
    const depthA = new DepthTexture(1, 1);
    const depthB = new DepthTexture(1, 1);
    (depthA.name = `sceneDepthA`), (depthB.name = `sceneDepthB`);
    composer.renderTarget1.depthTexture = depthA;
    composer.renderTarget2.depthTexture = depthB;
    this.composer = composer;
    this.ao = ao;
    this.installLightShafts();
    __bsGfx(this);
    this.setNight(this.nightLevel);
    this.resize();
  }
  performanceDiagnostics() {
    return {
      ...this.resolutionScale.diagnostics(),
      quality: this.quality,
      renderPixelRatio: this.renderPixelRatio,
      devicePixelRatio: globalThis.devicePixelRatio || 1,
      drawCalls: this.gl.info.render.calls,
      triangles: this.gl.info.render.triangles,
      geometries: this.gl.info.memory.geometries,
      textures: this.gl.info.memory.textures,
    };
  }
  aoDiagnostics() {
    if (!this.ao) return {
      enabled: false, technique: `GTAO`, quality: this.quality,
      passOrder: [], composer: false, fullWidth: 0, fullHeight: 0, aoWidth: 0, aoHeight: 0,
    };
    return {
      ...this.ao.diagnostics(),
      composer: !!this.composer,
      passOrder: this.passOrder ? [...this.passOrder] : [],
    };
  }
  // God rays read the scene colour and depth straight after the scene pass (before the
  // AO pass swaps the ping-pong buffers); the OutputPass adds them after AO and bloom.
  // Low graphics keeps the painted sky bands instead.
  installLightShafts() {
    const extensions = this.gl.extensions;
    this.lightShaftsSupported =
      extensions.has('EXT_color_buffer_float') || extensions.has('EXT_color_buffer_half_float');
    if (!this.lightShaftsSupported || this.quality === `low`) return;
    const passes = this.composer.passes;
    this.lightShafts = new GodRaysPass(this.camera, passes[passes.length - 1].uniforms);
    this.lightShafts.setLevel(this.lightShaftLevel());
    const scene = passes.findIndex((pass) => pass.isRenderPass);
    this.composer.insertPass(this.lightShafts, scene + 1);
    this.passOrder.splice(scene + 1, 0, `godRays`);
  }
  // The volume march needs the sharper PCF cascades of high graphics.
  lightShaftLevel() {
    return this.quality === `medium` && this.godRaysLevel === `high` ? `low` : this.godRaysLevel;
  }
  setGodRays(level) {
    this.godRaysLevel = normalizeGodRayLevel(level);
    this.lightShafts?.setLevel(this.lightShaftLevel());
  }
  updateLightShafts(input) {
    this.lightShafts?.update(input);
  }
  // The painted sky bands stay only where real light shafts cannot run (low graphics
  // or an unsupported GPU); 'off' removes both.
  skyShaftFallback() {
    if (this.godRaysLevel === 'off') return 0;
    return this.lightShafts && !this.lightShafts.failed ? 0 : 1;
  }
  godRayDiagnostics() {
    return {
      level: this.godRaysLevel,
      effectiveLevel: this.lightShafts ? this.lightShaftLevel() : null,
      supported: this.lightShaftsSupported,
      installed: !!this.lightShafts,
      skyFallback: this.skyShaftFallback(),
      passOrder: this.passOrder ? [...this.passOrder] : [],
      pass: this.lightShafts?.diagnostics() ?? null,
    };
  }
  setNight(level) {
    this.nightLevel = Math.max(0, Math.min(1, Number(level) || 0));
    const bloom = this.composer?.passes.find((pass) => pass instanceof UnrealBloomPass);
    if (!bloom) return;
    // Keep daylight highlights controlled; let practical lights and neon bloom
    // more naturally after dark without turning the whole image into a haze.
    bloom.threshold = 4.5 - this.nightLevel * 2.1;
    bloom.strength = 0.18 + this.nightLevel * 0.13;
  }
  bloomDiagnostics() {
    const bloom = this.composer?.passes.find((pass) => pass instanceof UnrealBloomPass);
    return bloom ? {
      enabled: true,
      threshold: bloom.threshold,
      strength: bloom.strength,
      nightLevel: this.nightLevel,
    } : { enabled: false, threshold: null, strength: null, nightLevel: this.nightLevel };
  }
  resize() {
    const baseRatio = Math.min(globalThis.devicePixelRatio || 1, this.quality === `high` ? 1.5 : this.quality === `medium` ? 1.25 : 1);
    const e = Math.max(0.5, baseRatio * this.resolutionScale.scale);
    const t = this.canvas.clientWidth || innerWidth;
    const n = this.canvas.clientHeight || innerHeight;
    this.renderPixelRatio = e;
    (this.gl.setPixelRatio(e),
      this.gl.setSize(t, n, !1),
      this.composer?.setPixelRatio(e),
      this.composer?.setSize(t, n),
      (this.camera.aspect = t / n),
      this.camera.updateProjectionMatrix());
  }
  render() {
    const now = performance.now();
    if (this.lastRenderAt > 0 && this.resolutionScale.sample(now - this.lastRenderAt)) this.resize();
    this.lastRenderAt = now;
    this.composer ? this.composer.render() : this.gl.render(this.scene, this.camera);
  }
};
export var dO = `
uniform vec3 uSunDir;
uniform vec3 uMoonDir;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform vec3 uGroundColor;
uniform float uNight;
uniform float uDaylight;
uniform float uTurbidity;
uniform float uHaze;
uniform float uRayleigh;
uniform float uMieG;

const vec3 SKY_LUMA = vec3(0.2126, 0.7152, 0.0722);

// Relative optical air mass (Kasten & Young 1989). Rays at or below the horizon are
// clamped to the horizon value so twilight extinction stays finite and red-shifted.
float skyAirMass(float cosZenith) {
  float c = clamp(cosZenith, 0.0, 1.0);
  float zDeg = degrees(acos(c));
  float m = 1.0 / (max(c, 0.0) + 0.50572 * pow(max(96.07995 - zDeg, 0.001), -1.6364));
  return clamp(m, 1.0, 42.0);
}

float skyPhaseRayleigh(float mu) {
  return 0.0596831 * (1.0 + mu * mu);
}

float skyPhaseMie(float mu, float g) {
  float g2 = g * g;
  float denom = max(1.0 + g2 - 2.0 * g * mu, 0.0001);
  return (1.0 - g2) / (12.5663706 * denom * sqrt(denom));
}

// Single-scattering tint and relative sun transmittance along one view ray.
// The JavaScript mirror lives in skyModel.js (skyScattering) and drives the fog colour.
vec3 skyScattering(vec3 d, out vec3 sunTransmittance) {
  vec3 betaR = vec3(0.046, 0.108, 0.265) * uRayleigh;
  vec3 betaM = vec3(0.017, 0.019, 0.022) * uTurbidity;
  vec3 beta = betaR + betaM;
  float mSun = skyAirMass(uSunDir.y);
  float mView = skyAirMass(d.y);
  sunTransmittance = exp(-beta * mSun);
  vec3 viewTransmittance = exp(-beta * mView);
  float mu = dot(d, uSunDir);
  float phaseR = skyPhaseRayleigh(mu);
  float phaseM = skyPhaseMie(mu, clamp(uMieG, 0.0, 0.95));
  vec3 scatter = (betaR * phaseR + betaM * phaseM) / beta;
  // A small twilight residual keeps the warm horizon band alive while the sun is just below it.
  vec3 twilight = 0.055 * vec3(1.0, 0.45, 0.18) * uTurbidity;
  return scatter * (1.0 - viewTransmittance) * (sunTransmittance + twilight);
}

// Artistic keyframe gradient shaped by physical Rayleigh/Mie scattering.
// Shared by the sky dome and the ocean shader (water reflections call skyBase).
vec3 skyBase(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  float mu = max(dot(d, uSunDir), 0.0);
  float muPow = max(mu, 0.0001);

  // 1. Artist-graded keyframe gradient along the view elevation.
  vec3 palette = mix(uHorizon, uZenith, pow(max(up, 0.0001), 0.44));

  // 2. Physically shaped chroma: Rayleigh zenith, Mie forward scatter, sun-path reddening.
  vec3 sunTransmittance;
  vec3 phys = skyScattering(d, sunTransmittance) * 15.0;
  float palLum = dot(palette, SKY_LUMA);
  float physLum = max(dot(phys, SKY_LUMA), 0.0001);
  vec3 physTint = phys * (palLum / physLum);
  vec3 col = mix(palette, physTint, clamp(uRayleigh * 0.42 * (1.0 - uNight * 0.85), 0.0, 0.6));

  // 3. Warm forward-scattering glow around the sun (the solar disc is added by the dome).
  col += uSunColor * (pow(muPow, 9.0) * 0.18 + pow(muPow, 220.0) * 0.9);

  // 4. Luminous horizon haze band that melts into the scene fog.
  vec3 hazeCol = mix(uHorizon, vec3(dot(uHorizon, SKY_LUMA)), 0.25) + uSunColor * pow(muPow, 6.0) * 0.22;
  float horizonBand = exp(-up * mix(9.0, 4.0, clamp(uHaze, 0.0, 1.0)));
  col = mix(col, hazeCol, clamp(horizonBand * uHaze * 0.55, 0.0, 0.8));

  // 5. Below the eye line the dome falls to the ground-bounce colour used by PMREM.
  col = mix(col, uGroundColor, smoothstep(0.0, 0.4, -d.y));
  return col;
}
`;
export var fO = `
${dO}
uniform float uTime;
uniform float uCloud;
uniform float uDisc;
uniform float uCloudCoverage;
uniform float uOvercast;
uniform float uFlash;
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
uniform vec3 uCloudRim;
uniform vec3 uCloudMoon;
uniform float uCloudLayers;
uniform float uCloudOctaves;
uniform float uCirrusOctaves;
uniform float uStormOctaves;
uniform float uCloudSelfShadow;
uniform float uSkyShafts;
// Module 13: wind-driven drift, crepuscular rays and fog near the horizon.
uniform vec2 uCloudDrift;
uniform float uShafts;
uniform float uCloudRays;
uniform float uMist;
uniform vec3 uFogTint;
varying vec3 vDir;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float hash3(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.07 + vec2(3.1, 7.7); a *= 0.5; } return s; }
// Quality-scaled cloud octave budget: constant loop bound with a uniform break,
// so low/medium/high never need a separate shader compilation.
float cloudLookup(vec2 p, float octaves) {
  float a = 0.56, s = 0.0, norm = 0.0;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= octaves) break;
    s += a * noise(p);
    norm += a;
    p = p * 2.03 + vec2(11.7, 5.3);
    a *= 0.5;
  }
  return s / max(norm, 0.0001);
}
float cloudFbm(vec2 p) { return cloudLookup(p, uCloudOctaves); }

// Round, sub-cell jittered stars. Empty cells cost a single hash and return early.
float starLayer(vec3 d, float scale, float threshold, float size, float seed) {
  vec3 q = d * scale;
  vec3 cell = floor(q);
  float present = hash3(cell + seed);
  if (present < threshold) return 0.0;
  vec3 jitter = vec3(hash3(cell + seed + 13.1), hash3(cell + seed + 47.3), hash3(cell + seed + 91.7)) - 0.5;
  float dist = length(fract(q) - 0.5 - jitter * 0.6);
  float radius = size * (0.35 + 0.65 * hash3(cell + seed + 5.5));
  float core = 1.0 - smoothstep(0.0, radius, dist);
  return core * core * (0.5 + 0.5 * hash3(cell + seed + 23.9));
}

void main() {
  vec3 d = normalize(vDir);
  vec3 col = skyBase(d);
  float s = max(dot(d, uSunDir), 0.0);

  // Atmospheric sun shafts: narrow angular bands radiate from the sun and
  // fade into the sky haze. They stay in the sky dome, so geometry correctly
  // occludes them and the effect also contributes to the environment map.
  vec3 sunReference = abs(uSunDir.y) > 0.94 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec3 sunRight = normalize(cross(sunReference, uSunDir));
  vec3 sunUp = normalize(cross(uSunDir, sunRight));
  float sunAngle = acos(clamp(s, 0.0, 1.0));
  float sunAzimuth = atan(dot(d, sunUp), dot(d, sunRight));
  float sunRayNoise = noise(d.xz * 72.0 + vec2(uTime * 0.004, -uTime * 0.003));
  float sunRayBands = pow(max(0.0001, 0.5 + 0.5 * cos(sunAzimuth * 18.0 + sunRayNoise * 2.2)), 10.0);
  float sunRayFalloff = (1.0 - smoothstep(0.035, 0.68, sunAngle)) * smoothstep(0.035, 0.12, sunAngle);
  float sunShafts = sunRayBands * sunRayFalloff * smoothstep(0.015, 0.18, d.y) * smoothstep(0.06, 0.5, uCloud);
  float hazeVariation = 0.55 + 0.45 * noise(d.xz * 9.0 + vec2(uTime * 0.0015, -uTime * 0.001));
  // uSkyShafts is 0 while GodRaysPass draws real shafts (Graphics Module 1).
  col += uSunColor * sunShafts * hazeVariation * (1.0 - uNight) * (1.0 - uOvercast * 0.8) * uShafts * 0.26 * uSkyShafts;

  // Anti-aliased solar disc; hidden once the sun is below the horizon.
  float sunVisible = smoothstep(-0.035, 0.015, uSunDir.y);
  col += uSunColor * smoothstep(0.99955, 0.9998, s) * 14.0 * uDisc * sunVisible;

  // Moon disc and halo: a soft night key light that sits behind the cloud deck.
  float moonMu = max(dot(d, uMoonDir), 0.0);
  float moonUp = smoothstep(-0.04, 0.05, uMoonDir.y);
  float moonDisc = smoothstep(0.99962, 0.99984, moonMu);
  float moonHalo = pow(max(moonMu, 0.0001), 700.0) * 0.5 + pow(max(moonMu, 0.0001), 36.0) * 0.05;
  vec3 moonTint = vec3(0.72, 0.82, 1.0);
  col += moonTint * (moonDisc * 2.6 + moonHalo) * uNight * (1.0 - uOvercast * 0.75) * moonUp;

  if (d.y > 0.0) {
    float cloudCover = 0.0;
    // PMREM environment-map renders use uDisc = 0. Give reflections a cheap
    // two-sample cloud deck with the same coverage and colours as the visible sky;
    // reserve the layered, warped cloud field for the player camera.
    if (uDisc < 0.5) {
      vec2 envUv = d.xz / max(d.y + 0.24, 0.24) * 0.82;
      float envCloud = smoothstep(uCloud - 0.1, uCloud + 0.2, noise(envUv));
      envCloud = max(envCloud, smoothstep(uCloud - 0.02, uCloud + 0.26, noise(envUv * 2.37 + vec2(3.1, -1.7))) * 0.6);
      float envHorizonFade = smoothstep(0.012, 0.22, d.y);
      vec3 envCloudCol = mix(uCloudShade, uCloudLit, 0.45 + 0.55 * d.y);
      envCloudCol += uCloudRim * pow(s, 5.0) * 0.6 + uCloudMoon * pow(moonMu, 4.0) * 0.5;
      envCloudCol = mix(envCloudCol, uHorizon, (1.0 - envHorizonFade) * 0.4 + 0.08);
      cloudCover = envCloud * envHorizonFade * 0.62;
      col = mix(col, envCloudCol, cloudCover);
    } else {
      float cloudHorizonFade = smoothstep(0.012, 0.22, d.y);
      float cloudZenithFade = 1.0 - smoothstep(0.88, 0.995, d.y) * 0.24;
      vec3 horizonVeil = mix(uHorizon, vec3(dot(uHorizon, SKY_LUMA)), 0.2);
      float moonFace = pow(moonMu, 5.0);

      // Layer 1 - high cirrus streaks; rotated and stretched so it never lines up with the cumulus grid.
      vec2 cirrusUv = d.xz / max(d.y + 0.32, 0.32);
      cirrusUv = mat2(0.82, -0.57, 0.57, 0.82) * cirrusUv;
      cirrusUv = cirrusUv * vec2(1.05, 2.45) + vec2(uTime * 0.0016, -uTime * 0.0009) + vec2(2.7, -1.3) + uCloudDrift * 0.35;
      float cirrusWarp = noise(cirrusUv * vec2(0.7, 0.45) + vec2(1.7, 4.1));
      float cirrusShape = cloudLookup(cirrusUv + vec2(cirrusWarp - 0.5, 0.0) * 0.6, uCirrusOctaves);
      cirrusShape *= 0.72 + 0.28 * noise(cirrusUv * 3.7 + vec2(uTime * 0.002, 0.0));
      float cirrusLow = mix(0.62, 0.44, uCloudCoverage);
      float cirrusHigh = mix(0.88, 0.64, uCloudCoverage);
      float cirrusMask = smoothstep(cirrusLow, cirrusHigh, cirrusShape);
      float cirrusCover = cloudHorizonFade * cirrusMask * (0.34 + 0.24 * uCloudCoverage);
      vec3 cirrusCol = mix(uCloudShade, uCloudLit, 0.72 + 0.28 * cirrusShape);
      cirrusCol += uCloudRim * pow(s, 4.0) * 0.8 + uCloudMoon * moonFace * 0.55;
      cirrusCol = mix(cirrusCol, horizonVeil, (1.0 - cloudHorizonFade) * 0.45 + 0.12);
      col = mix(col, cirrusCol, cirrusCover);
      cloudCover = cirrusCover * 0.8;

      // Layer 2 - warped, multi-scale cumulus / altocumulus masses with soft edges.
      vec2 cloudUv = d.xz / max(d.y + 0.24, 0.24);
      cloudUv = cloudUv * 1.18 + vec2(uTime * 0.0025, -uTime * 0.0007) + uCloudDrift;
      float cloudWarpA = noise(cloudUv * 0.44 + vec2(4.3, 1.7));
      float cloudWarpB = noise(cloudUv * 0.44 + vec2(-2.8, 8.1));
      vec2 cloudP = cloudUv + (vec2(cloudWarpA, cloudWarpB) - 0.5) * 0.72;
      float cloudMass = cloudFbm(cloudP * 1.28);
      float cloudPuffs = cloudFbm(cloudP * 2.55 + vec2(uTime * 0.0015, -uTime * 0.002));
      float cloudShape = cloudMass * 0.72 + cloudPuffs * 0.28;
      float cloudSoft = mix(0.13, 0.08, uOvercast);
      float cloudDensity = smoothstep(uCloud - cloudSoft, uCloud + 0.16, cloudShape);
      float cloudCore = smoothstep(uCloud + 0.04, uCloud + 0.34, cloudShape);
      float cloudBody = cloudDensity * cloudHorizonFade * cloudZenithFade * 0.94;

      // Directional self-shadowing toward the sun for bright rims and shaded cores.
      float sunFacing = 0.0;
      if (uCloudSelfShadow > 0.5) {
        vec2 sunShift = uSunDir.xz * min(0.28 / max(uSunDir.y + 0.3, 0.3), 0.85);
        float towardSun = cloudLookup(cloudP + sunShift, min(uCloudOctaves, 2.0));
        sunFacing = clamp(towardSun - cloudShape, 0.0, 1.0);
      }
      float cloudTop = smoothstep(0.36, 0.76, cloudPuffs * 0.56 + cloudMass * 0.44);
      // High sun lights cloud tops; deep cores and thick overcast stay shaded.
      float lightDepth = cloudCore * mix(0.5, 0.95, uOvercast) * (1.0 - 0.45 * cloudTop) + sunFacing * 1.5;
      float lightTransmit = exp(-lightDepth * 2.1);
      float cloudLight = clamp(lightTransmit * (0.55 + 0.45 * cloudTop) + (1.0 - cloudCore) * 0.32, 0.0, 1.0);
      vec3 cloudUnderside = uCloudShade * (1.0 - 0.18 * uOvercast);
      vec3 cloudLit = uCloudLit * (0.82 + 0.18 * cloudTop);
      vec3 cloudCol = mix(cloudUnderside, cloudLit, cloudLight);
      float edgeThin = 1.0 - cloudCore;
      cloudCol += uCloudRim * pow(s, 6.0) * (0.18 + 0.72 * edgeThin);
      cloudCol += uCloudRim * pow(s, 24.0) * 0.55;
      cloudCol += uCloudMoon * moonFace * (0.32 + 0.5 * edgeThin);
      cloudCol = mix(cloudCol, horizonVeil, (1.0 - cloudHorizonFade) * 0.5);
      col = mix(col, cloudCol, cloudBody);
      cloudCover = cloudBody;

      // Layer 3 - low fast storm deck during rain; independent projection, scale and speed.
      if (uCloudLayers > 2.5 && uOvercast > 0.04) {
        vec2 stormUv = d.xz / max(d.y + 0.085, 0.085);
        stormUv = mat2(0.866, 0.5, -0.5, 0.866) * stormUv * 0.62 + vec2(-uTime * 0.0052, uTime * 0.0021) + vec2(7.1, 3.4) + uCloudDrift * 2.2;
        float stormWarp = noise(stormUv * 0.6 + vec2(2.2, -4.6));
        float stormShape = cloudLookup(stormUv * vec2(1.0, 1.35) + vec2(stormWarp - 0.5, 0.0) * 0.55, uStormOctaves);
        float stormThreshold = mix(0.86, 0.30, smoothstep(0.05, 0.95, uOvercast));
        float stormBody = smoothstep(stormThreshold, stormThreshold + 0.24, stormShape) * smoothstep(0.02, 0.35, uOvercast);
        float stormHorizonFade = smoothstep(0.008, 0.16, d.y);
        vec3 stormCol = mix(uCloudShade * 0.70, uCloudLit * 0.72, 0.25 + 0.35 * (stormShape - stormThreshold) + uFlash * 0.5);
        stormCol += uCloudMoon * moonFace * 0.3;
        stormCol = mix(stormCol, horizonVeil * 0.85, (1.0 - stormHorizonFade) * 0.45 + 0.08);
        float stormCover = stormBody * stormHorizonFade * 0.86;
        col = mix(col, stormCol, clamp(stormCover, 0.0, 1.0));
        cloudCover = max(cloudCover, stormCover * 0.92);
      }
    }

    // Crepuscular rays: a few density samples between the view ray and the sun tell how
    // much light reaches this part of the haze through gaps in the moving cumulus.
    float raySun = max(dot(d, uSunDir), 0.0);
    if (uCloudRays > 0.5 && uDisc > 0.5 && raySun > 0.72 && uSunDir.y > 0.02 && uShafts > 0.01) {
      float covered = 0.0;
      for (int i = 0; i < 8; i++) {
        if (float(i) >= uCloudRays) break;
        vec3 rd = normalize(mix(d, uSunDir, (float(i) + 0.5) / uCloudRays));
        vec2 rayUv = rd.xz / max(rd.y + 0.24, 0.24) * 1.18 + vec2(uTime * 0.0025, -uTime * 0.0007) + uCloudDrift;
        covered += smoothstep(uCloud - 0.12, uCloud + 0.16, noise(rayUv * 1.28));
      }
      float open = 1.0 - covered / uCloudRays;
      float glow = smoothstep(0.72, 0.99, raySun) * max(open - 0.35, 0.0) * smoothstep(0.02, 0.2, d.y);
      col += uSunColor * glow * uShafts * (1.0 - uNight) * (1.0 - uOvercast) * 0.16;
    }

    // Lightning flash lights the cloud deck and the haze below it.
    col += vec3(0.62, 0.72, 0.92) * uFlash * (0.10 + 0.55 * cloudCover) * smoothstep(-0.02, 0.3, d.y);

    // Night stars, occluded by the combined cloud coverage of every layer.
    if (uNight > 0.01 && uDisc > 0.5) {
      float starFade = smoothstep(0.55, 0.95, uNight) * (1.0 - smoothstep(0.03, 0.45, uOvercast)) * (1.0 - cloudCover) * smoothstep(0.04, 0.28, d.y);
      if (starFade > 0.001) {
        float starFar = starLayer(d, 430.0, 0.9970, 0.42, 0.0);
        float starNear = starLayer(d, 215.0, 0.9974, 0.34, 37.0);
        vec3 starCell = floor(d * 430.0);
        float starSeed = hash(starCell.xz + starCell.y * 17.0);
        float starTone = 0.72 + 0.28 * hash(starCell.yz + starCell.x * 11.0);
        float starTwinkle = 0.78 + 0.22 * sin(uTime * (0.8 + starSeed * 2.4) + starSeed * 6.28318);
        float starWarm = hash(floor(d * 215.0).xz + 5.0);
        vec3 starColor = mix(vec3(0.74, 0.82, 1.0), vec3(1.0, 0.90, 0.78), starWarm);
        col += starColor * (starFar + starNear * 1.6) * starTone * starTwinkle * starFade * 1.8;
      }
    }
  }
  // Ground fog swallows the horizon and thins towards the zenith.
  col = mix(col, uFogTint, uMist * (1.0 - smoothstep(0.02, 0.6, d.y) * 0.65));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Fine screen-space dither removes 8-bit banding in smooth linear sky gradients.
  if (uDisc > 0.5) {
    float skyDither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) + fract(sin(dot(gl_FragCoord.xy + 17.0, vec2(39.346, 11.135))) * 43758.5453) - 1.0;
    gl_FragColor.rgb = clamp(gl_FragColor.rgb + skyDither / 255.0, 0.0, 1.0);
  }
}`;
// Keyframes now live in the pure skyModel.js module (9 profiles, blue hour included).
// Re-exported as pO so existing imports and profiling tools keep working.
export { SKY_PROFILES as pO } from './skyModel.js';
