// Composer pass that keeps the finished scene colour and linear depth for the
// next frame's screen-space reflection trace. It does not change the frame.
import {
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoBlending,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** Position and view direction of a camera, for camera-cut detection. */
export function cameraPose(camera) {
  const forward = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  return { position: camera.position.toArray(), forward: forward.toArray() };
}

export class HistoryPass {
  constructor(camera, uniforms) {
    this.camera = camera;
    this.uniforms = uniforms; // shared reflection uniforms
    this.enabled = true;
    this.needsSwap = false;
    this.renderToScreen = false;
    this.clear = false;
    this.valid = false;
    this.pose = null;
    this.target = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
    });
    this.material = new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      uniforms: {
        tColor: { value: null },
        tDepth: { value: null },
        uTexel: { value: new Vector2(1, 1) },
        uNear: { value: 0.15 },
        uFar: { value: 6000 },
      },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D tColor;
        uniform sampler2D tDepth;
        uniform vec2 uTexel;
        uniform float uNear;
        uniform float uFar;
        varying vec2 vUv;
        void main() {
          vec3 colour = texture2D( tColor, vUv ).rgb;
          if ( any( isnan( colour ) ) || any( isinf( colour ) ) ) colour = vec3( 0.0 );
          // Nearest of the four full-resolution samples behind this texel.
          vec2 o = uTexel * 0.5;
          float depth = min(
            min( texture2D( tDepth, vUv + vec2( -o.x, -o.y ) ).x, texture2D( tDepth, vUv + vec2( o.x, -o.y ) ).x ),
            min( texture2D( tDepth, vUv + vec2( -o.x, o.y ) ).x, texture2D( tDepth, vUv + vec2( o.x, o.y ) ).x ) );
          float linear = uNear * uFar / ( uFar - depth * ( uFar - uNear ) );
          gl_FragColor = vec4( clamp( colour, 0.0, 16.0 ), min( linear, 60000.0 ) );
        }`,
    });
    this.quad = new FullScreenQuad(this.material);
  }

  setSize(width, height) {
    const halfWidth = Math.max(1, width >> 1);
    const halfHeight = Math.max(1, height >> 1);
    if (this.target.width !== halfWidth || this.target.height !== halfHeight) {
      this.target.setSize(halfWidth, halfHeight);
      this.invalidate();
    }
    this.material.uniforms.uTexel.value.set(1 / width, 1 / height);
  }

  invalidate() {
    this.valid = false;
  }

  render(renderer, writeBuffer, readBuffer) {
    const depth = readBuffer.depthTexture;
    if (!depth) {
      this.invalidate();
      return;
    }
    const u = this.material.uniforms;
    u.tColor.value = readBuffer.texture;
    u.tDepth.value = depth;
    u.uNear.value = this.camera.near;
    u.uFar.value = this.camera.far;
    renderer.setRenderTarget(this.target);
    this.quad.render(renderer);
    // Remember the view this image was rendered from.
    this.uniforms.uBsPrevViewProj.value.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.uniforms.uBsHistory.value = this.target.texture;
    this.pose = cameraPose(this.camera);
    this.valid = true;
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
    this.quad.dispose();
  }
}
