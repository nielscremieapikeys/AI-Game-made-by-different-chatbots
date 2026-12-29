// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import {
  Color,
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
    (this.renderTarget1.dispose(), this.renderTarget2.dispose(), this.copyPass.dispose());
  }
};
var aO = {
  name: `OutputShader`,
  uniforms: { tDiffuse: { value: null }, toneMappingExposure: { value: 1 } },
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

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );
			// A restrained saturation lift gives sunlit materials a little more colour
			// without shifting the hue balance or flattening the filmic highlights.
			float sceneLuma = dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
			gl_FragColor.rgb = mix( vec3( sceneLuma ), gl_FragColor.rgb, 1.035 );

			// tone mapping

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
  quality = `high`;
  nightLevel = 0;
  constructor(e, t, n) {
    ((this.canvas = e),
      (this.scene = t),
      (this.camera = n),
      (this.gl = new WebGLRenderer({ canvas: e, antialias: !0, powerPreference: `high-performance` })),
      (this.gl.outputColorSpace = SRGBColorSpace),
      (this.gl.toneMapping = 4),
      (this.gl.toneMappingExposure = 0.92),
      (this.gl.shadowMap.enabled = !0),
      (this.gl.shadowMap.type = 2),
      addEventListener(`resize`, () => this.resize()),
      e.addEventListener(`webglcontextlost`, (e) => e.preventDefault()));
  }
  setQuality(e) {
    if (((this.quality = e), this.composer?.dispose(), (this.composer = null), e === `high`)) {
      let e = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
      ((this.composer = new EffectComposer(this.gl, e)),
        this.composer.addPass(new sO(this.scene, this.camera)),
        this.composer.addPass(new UnrealBloomPass(new Vector2(innerWidth, innerHeight), 0.18, 0.35, 4.5)),
        this.composer.addPass(new oO()),
        __bsGfx(this),
        this.setNight(this.nightLevel));
    }
    this.resize();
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
    let e = Math.min(devicePixelRatio, this.quality === `high` ? 1.5 : this.quality === `medium` ? 1.25 : 1),
      t = this.canvas.clientWidth || innerWidth,
      n = this.canvas.clientHeight || innerHeight;
    (this.gl.setPixelRatio(e),
      this.gl.setSize(t, n, !1),
      this.composer?.setPixelRatio(e),
      this.composer?.setSize(t, n),
      (this.camera.aspect = t / n),
      this.camera.updateProjectionMatrix());
  }
  render() {
    this.composer ? this.composer.render() : this.gl.render(this.scene, this.camera);
  }
};
export var dO = `
uniform vec3 uSunDir;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
vec3 skyBase(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(max(up, 0.0001), 0.52));
  float s = max(dot(d, uSunDir), 0.0);
  col += uSunColor * (pow(max(s, 0.0001), 9.0) * 0.18 + pow(max(s, 0.0001), 220.0) * 0.9);
  col = mix(col, uHorizon * 0.55, smoothstep(0.0, -0.25, d.y));
  return col;
}
`;
export var fO = `
${dO}
uniform float uTime;
uniform float uNight;
uniform float uCloud;
uniform float uDisc;
varying vec3 vDir;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.07; a *= 0.5; } return s; }
float cloudFbm(vec2 p) { float a = 0.56, s = 0.0; for (int i = 0; i < 3; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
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
  col += uSunColor * sunShafts * hazeVariation * (1.0 - uNight) * 0.26;

  col += uSunColor * smoothstep(0.99955, 0.9998, s) * 14.0 * uDisc;
  if (d.y > 0.0) {
    float cloudCover = 0.0;
    // PMREM environment-map renders use uDisc = 0. Give reflections a cheap
    // broad cloud layer; reserve the warped, multi-scale field for the player
    // camera, where its detail is visible at full screen size.
    if (uDisc < 0.5) {
      vec2 envUv = d.xz / max(d.y + 0.24, 0.24) * 0.82;
      float envCloud = smoothstep(uCloud - 0.1, uCloud + 0.2, noise(envUv));
      vec3 envCloudCol = mix(uHorizon * 0.72 + uSunColor * 0.12, uZenith * 0.72 + uHorizon * 0.18, d.y);
      cloudCover = envCloud * smoothstep(0.012, 0.22, d.y) * 0.55;
      col = mix(col, envCloudCol, cloudCover);
    } else {
    // A warped, multi-scale cloud field makes rounded cumulus masses instead of
    // long stretched bands. The projection is clamped near the horizon to avoid
    // the hard, smeared edge that appears during heavy weather.
    vec2 cloudUv = d.xz / max(d.y + 0.24, 0.24);
    cloudUv = cloudUv * 1.18 + vec2(uTime * 0.0025, -uTime * 0.0007);
    // Use a lightweight three-octave cloud field for the player camera.
    // PMREM reflections use the cheaper single-noise path above.
    float cloudWarpA = noise(cloudUv * 0.44 + vec2(4.3, 1.7));
    float cloudWarpB = noise(cloudUv * 0.44 + vec2(-2.8, 8.1));
    vec2 cloudP = cloudUv + (vec2(cloudWarpA, cloudWarpB) - 0.5) * 0.72;
    float cloudMass = cloudFbm(cloudP * 1.28);
    float cloudPuffs = cloudFbm(cloudP * 2.55 + vec2(uTime * 0.0015, -uTime * 0.002));
    float cloudShape = cloudMass * 0.72 + cloudPuffs * 0.28;
    float cloudBody = smoothstep(uCloud - 0.13, uCloud + 0.16, cloudShape);
    float cloudHorizonFade = smoothstep(0.012, 0.22, d.y);
    float cloudZenithFade = 1.0 - smoothstep(0.88, 0.995, d.y) * 0.24;
    cloudCover = cloudBody * cloudHorizonFade * cloudZenithFade * 0.92;
    float cloudTop = smoothstep(0.36, 0.76, cloudPuffs * 0.56 + cloudMass * 0.44);
    vec3 cloudUnderside = mix(uHorizon * 0.52 + uZenith * 0.07, uHorizon * 0.38 + uZenith * 0.22, uNight);
    vec3 cloudLit = mix(vec3(0.82, 0.88, 0.96), uHorizon * 0.65 + uSunColor * 0.7, uNight);
    cloudLit += uSunColor * pow(max(s, 0.0001), 4.0) * 0.2 * (1.0 - uNight);
    vec3 cloudCol = mix(cloudUnderside, cloudLit, cloudTop);
    col = mix(col, cloudCol, cloudCover);
    }
    vec3 q = floor(d * 560.0);
    float starSeed = hash(q.xy + q.z * 17.0);
    float star = step(0.99845, starSeed);
    float starTone = 0.72 + 0.28 * hash(q.yz + q.x * 11.0);
    float starTwinkle = 0.78 + 0.22 * sin(uTime * (0.8 + starSeed * 2.4) + starSeed * 6.28318);
    col += vec3(0.76, 0.84, 1.0) * star * starTone * starTwinkle * uNight * (1.0 - cloudCover) * smoothstep(0.04, 0.28, d.y);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export var pO = [
  { e: -1, zenith: `#050a18`, horizon: `#111b34`, sun: `#000000`, light: 0, hemi: 0.75 },
  { e: -0.16, zenith: `#0a1430`, horizon: `#232d52`, sun: `#1a0a05`, light: 0, hemi: 0.7 },
  { e: 0, zenith: `#27416e`, horizon: `#e08a5c`, sun: `#ff7b33`, light: 0.7, hemi: 0.55 },
  { e: 0.2, zenith: `#3f74b8`, horizon: `#f0c49a`, sun: `#ffb566`, light: 2.6, hemi: 0.75 },
  { e: 0.5, zenith: `#2f6fc4`, horizon: `#c4dcee`, sun: `#ffe6bd`, light: 3.2, hemi: 0.95 },
  { e: 1, zenith: `#1f62bd`, horizon: `#b6d6f0`, sun: `#fff4e0`, light: 3.4, hemi: 1.05 },
];
