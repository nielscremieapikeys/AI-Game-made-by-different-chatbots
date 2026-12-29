import * as THREE from 'three';

interface WheelView {
  readonly mesh: THREE.Mesh;
  readonly front: boolean;
  readonly side: number;
}

export class VehicleView {
  readonly group = new THREE.Group();
  private readonly wheels: WheelView[] = [];

  constructor(scene: THREE.Scene) {
    const bodyMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x243f59,
      metalness: 0.76,
      roughness: 0.26,
      clearcoat: 0.95,
      clearcoatRoughness: 0.15
    });
    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x192a34,
      metalness: 0.3,
      roughness: 0.12,
      transmission: 0.12,
      transparent: true,
      opacity: 0.94
    });
    const rubberMaterial = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.93 });
    const rimMaterial = new THREE.MeshStandardMaterial({ color: 0x9ca6ad, metalness: 0.85, roughness: 0.24 });

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.92, 0.58, 4.12),
      bodyMaterial
    );
    chassis.position.y = 0.02;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.group.add(chassis);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.54, 0.62, 1.95),
      glassMaterial
    );
    cabin.position.set(0, 0.57, -0.12);
    cabin.castShadow = true;
    this.group.add(cabin);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 0.9), bodyMaterial);
    hood.position.set(0, 0.31, -1.42);
    this.group.add(hood);

    const headlightMaterial = new THREE.MeshStandardMaterial({
      color: 0xe7f0e2,
      emissive: 0xdde8dd,
      emissiveIntensity: 1.4
    });
    for (const x of [-0.62, 0.62]) {
      const light = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.12, 0.035),
        headlightMaterial
      );
      light.position.set(x, 0.12, -2.08);
      this.group.add(light);
    }

    for (const side of [-1, 1]) {
      for (const z of [-1.34, 1.35]) {
        const wheel = new THREE.Group();
        wheel.position.set(side * 0.99, -0.19, z);
        const tyre = new THREE.Mesh(
          new THREE.CylinderGeometry(0.43, 0.43, 0.31, 20),
          rubberMaterial
        );
        tyre.rotation.z = Math.PI / 2;
        tyre.castShadow = true;
        wheel.add(tyre);

        const rim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.23, 0.23, 0.325, 16),
          rimMaterial
        );
        rim.rotation.z = Math.PI / 2;
        wheel.add(rim);
        this.group.add(wheel);
        this.wheels.push({ mesh: wheel as unknown as THREE.Mesh, front: z < 0, side });
      }
    }

    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    scene.add(this.group);
  }

  update(
    position: THREE.Vector3,
    rotation: THREE.Quaternion,
    speedMps: number,
    steering: number,
    deltaSeconds: number
  ): void {
    this.group.position.copy(position);
    this.group.quaternion.copy(rotation);

    for (const wheel of this.wheels) {
      const wheelGroup = wheel.mesh as unknown as THREE.Group;
      wheelGroup.rotation.x += (speedMps / 0.43) * deltaSeconds;
      if (wheel.front) {
        wheelGroup.rotation.y = steering * 0.34;
      }
    }
  }
}