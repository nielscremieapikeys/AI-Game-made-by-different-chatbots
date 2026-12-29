import * as THREE from 'three';

export class SceneRenderer {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(68, 1, 0.1, 5000);
  readonly renderer: THREE.WebGLRenderer;

  constructor(canvas: HTMLCanvasElement) {
    this.scene.background = new THREE.Color(0x93afc2);
    this.scene.fog = new THREE.Fog(0x93afc2, 900, 3100);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const hemisphere = new THREE.HemisphereLight(0xdce9f0, 0x5b6255, 1.7);
    this.scene.add(hemisphere);

    const sun = new THREE.DirectionalLight(0xffedcf, 3.2);
    sun.position.set(-420, 760, 360);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -520;
    sun.shadow.camera.right = 520;
    sun.shadow.camera.top = 520;
    sun.shadow.camera.bottom = -520;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 1800;
    sun.shadow.normalBias = 0.035;
    this.scene.add(sun);
    this.scene.add(sun.target);

    this.camera.position.set(0, 6, 12);
    this.resize();
    window.addEventListener('resize', this.resize);
  }

  follow(
    targetPosition: THREE.Vector3,
    targetRotation: THREE.Quaternion,
    deltaSeconds: number
  ): void {
    const offset = new THREE.Vector3(0, 5.2, 10.5).applyQuaternion(targetRotation);
    const desiredPosition = targetPosition.clone().add(offset);
    const smoothing = 1 - Math.exp(-4.6 * deltaSeconds);
    this.camera.position.lerp(desiredPosition, smoothing);

    const lookTarget = targetPosition.clone().add(new THREE.Vector3(0, 1.1, 0));
    this.camera.lookAt(lookTarget);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    window.removeEventListener('resize', this.resize);
    this.renderer.dispose();
  }

  private readonly resize = (): void => {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  };
}