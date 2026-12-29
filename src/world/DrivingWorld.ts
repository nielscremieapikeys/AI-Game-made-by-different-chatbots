import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

type PhysicsWorld = InstanceType<typeof RAPIER.World>;

interface DistrictDefinition {
  readonly name: string;
  readonly centerX: number;
  readonly centerZ: number;
  readonly radius: number;
  readonly buildingColor: number;
  readonly minHeight: number;
  readonly maxHeight: number;
}

const DISTRICTS: readonly DistrictDefinition[] = [
  { name: 'Central District', centerX: 0, centerZ: 0, radius: 500, buildingColor: 0x8795a2, minHeight: 34, maxHeight: 125 },
  { name: 'Old Quay', centerX: -850, centerZ: 250, radius: 480, buildingColor: 0xb59b7b, minHeight: 12, maxHeight: 38 },
  { name: 'Hillside', centerX: -820, centerZ: -820, radius: 470, buildingColor: 0x9b9d83, minHeight: 10, maxHeight: 34 },
  { name: 'East Port', centerX: 850, centerZ: 250, radius: 480, buildingColor: 0x8c969d, minHeight: 18, maxHeight: 55 },
  { name: 'Oceanfront', centerX: 50, centerZ: 1040, radius: 390, buildingColor: 0xc3b89f, minHeight: 10, maxHeight: 30 }
];

export class DrivingWorld {
  constructor(
    private readonly scene: THREE.Scene,
    private readonly physics: PhysicsWorld
  ) {
    this.createWaterAndIsland();
    this.createRoadNetwork();
    this.createDistricts();
    this.createVegetation();
  }

  getDistrictName(position: THREE.Vector3): string {
    let nearest: DistrictDefinition | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (const district of DISTRICTS) {
      const distance = Math.hypot(
        position.x - district.centerX,
        position.z - district.centerZ
      );
      if (distance < nearestDistance) {
        nearest = district;
        nearestDistance = distance;
      }
    }

    if (nearest && nearestDistance <= nearest.radius) return nearest.name;
    return 'Island Ring Road';
  }

  private createWaterAndIsland(): void {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(5200, 5200),
      new THREE.MeshPhysicalMaterial({
        color: 0x246b83,
        roughness: 0.22,
        metalness: 0.12,
        clearcoat: 0.8,
        clearcoatRoughness: 0.18
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -1.05;
    water.receiveShadow = true;
    this.scene.add(water);

    const island = new THREE.Mesh(
      new THREE.CircleGeometry(1450, 160),
      new THREE.MeshStandardMaterial({
        color: 0x657d5d,
        roughness: 0.96
      })
    );
    island.rotation.x = -Math.PI / 2;
    island.position.y = 0.012;
    island.receiveShadow = true;
    island.castShadow = false;
    this.scene.add(island);

    const beach = new THREE.Mesh(
      new THREE.TorusGeometry(1418, 24, 8, 160),
      new THREE.MeshStandardMaterial({ color: 0xc9b58e, roughness: 0.9 })
    );
    beach.rotation.x = Math.PI / 2;
    beach.position.y = 0.035;
    this.scene.add(beach);

    const floorBody = this.physics.createRigidBody(
      RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.22, 0)
    );
    this.physics.createCollider(
      RAPIER.ColliderDesc.cylinder(0.22, 1450).setFriction(0.95),
      floorBody
    );
  }

  private createRoadNetwork(): void {
    const mainRoads: ReadonlyArray<readonly [number, number, number, number]> = [
      [-1280, 0, 1280, 0],
      [0, -1280, 0, 1280],
      [-900, -900, 900, -900],
      [-900, 900, 900, 900],
      [-900, -900, -900, 900],
      [900, -900, 900, 900],
      [-1100, 250, -560, 250],
      [-850, -820, -850, -260],
      [560, 250, 1120, 250],
      [850, -260, 850, 820],
      [-360, 1040, 470, 1040],
      [50, 900, 50, 1290]
    ];

    for (const [x1, z1, x2, z2] of mainRoads) {
      this.addRoadSegment(x1, z1, x2, z2, 30);
    }

    for (let offset = -360; offset <= 360; offset += 180) {
      if (offset !== 0) {
        this.addRoadSegment(-480, offset, 480, offset, 16);
        this.addRoadSegment(offset, -480, offset, 480, 16);
      }
    }

    this.addRoadMarkings();
  }

  private addRoadSegment(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    width: number
  ): void {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const length = Math.hypot(dx, dz);
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(length, 0.09, width),
      new THREE.MeshStandardMaterial({
        color: 0x30363b,
        roughness: 0.93,
        metalness: 0.02
      })
    );
    road.position.set((x1 + x2) / 2, 0.07, (z1 + z2) / 2);
    road.rotation.y = -Math.atan2(dz, dx);
    road.receiveShadow = true;
    road.castShadow = false;
    this.scene.add(road);
  }

  private addRoadMarkings(): void {
    const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xd8d4c6 });
    for (let x = -1180; x <= 1180; x += 48) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(20, 0.015, 0.35), lineMaterial);
      line.position.set(x, 0.125, 0);
      this.scene.add(line);
    }
    for (let z = -1180; z <= 1180; z += 48) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.015, 20), lineMaterial);
      line.position.set(0, 0.125, z);
      this.scene.add(line);
    }
  }

  private createDistricts(): void {
    for (let districtIndex = 0; districtIndex < DISTRICTS.length; districtIndex += 1) {
      const district = DISTRICTS[districtIndex];
      let seed = 1207 + districtIndex * 7919;

      const random = (): number => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      for (let row = -2; row <= 2; row += 1) {
        for (let column = -2; column <= 2; column += 1) {
          if (row === 0 || column === 0) continue;

          const x = district.centerX + column * 112 + (random() - 0.5) * 24;
          const z = district.centerZ + row * 112 + (random() - 0.5) * 24;
          const width = 48 + random() * 24;
          const depth = 48 + random() * 30;
          const height = district.minHeight + random() * (district.maxHeight - district.minHeight);

          this.addBuilding(
            x,
            z,
            width,
            height,
            depth,
            district.buildingColor,
            random() * Math.PI * 0.08
          );
        }
      }
    }
  }

  private addBuilding(
    x: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    color: number,
    rotationY: number
  ): void {
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.78,
        metalness: 0.08
      })
    );
    building.position.set(x, height / 2, z);
    building.rotation.y = rotationY;
    building.castShadow = true;
    building.receiveShadow = true;
    this.scene.add(building);

    const fixedBody = this.physics.createRigidBody(
      RAPIER.RigidBodyDesc.fixed()
        .setTranslation(x, height / 2, z)
        .setRotation({
          x: 0,
          y: Math.sin(rotationY / 2),
          z: 0,
          w: Math.cos(rotationY / 2)
        })
    );

    this.physics.createCollider(
      RAPIER.ColliderDesc.cuboid(width / 2, height / 2, depth / 2).setFriction(0.8),
      fixedBody
    );
  }

  private createVegetation(): void {
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x65503a, roughness: 1 });
    const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x3f6849, roughness: 1 });

    const treePositions: ReadonlyArray<readonly [number, number]> = [
      [-1250, -300], [-1200, -440], [-1180, 420], [-1080, 650],
      [1180, -350], [1220, -500], [1240, 450], [1120, 680],
      [-500, -1230], [-300, -1270], [300, -1240], [550, -1160],
      [-520, 1260], [-300, 1280], [520, 1220], [700, 1120]
    ];

    for (const [x, z] of treePositions) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.8, 8, 7),
        trunkMaterial
      );
      trunk.position.set(x, 4, z);
      trunk.castShadow = true;
      this.scene.add(trunk);

      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(9, 23, 8),
        leafMaterial
      );
      crown.position.set(x, 18, z);
      crown.castShadow = true;
      this.scene.add(crown);
    }
  }
}