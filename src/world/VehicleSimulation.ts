import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {
  DEFAULT_VEHICLE_SPEC,
  type VehicleInput,
  type VehicleSpecification,
  type VehicleTelemetry
} from '../contracts/vehicle';

type PhysicsWorld = InstanceType<typeof RAPIER.World>;
type PhysicsBody = InstanceType<typeof RAPIER.RigidBody>;

export class VehicleSimulation {
  readonly body: PhysicsBody;
  private readonly spawnPosition: THREE.Vector3;
  private readonly specification: VehicleSpecification;
  private lastSteering = 0;

  constructor(
    physicsWorld: PhysicsWorld,
    spawnPosition: THREE.Vector3,
    specification: VehicleSpecification = DEFAULT_VEHICLE_SPEC
  ) {
    this.spawnPosition = spawnPosition.clone();
    this.specification = specification;

    const bodyDescription = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawnPosition.x, spawnPosition.y, spawnPosition.z)
      .setLinearDamping(0.035)
      .setAngularDamping(1.65);

    this.body = physicsWorld.createRigidBody(bodyDescription);

    const chassisCollider = RAPIER.ColliderDesc
      .cuboid(0.98, 0.43, 2.08)
      .setDensity(specification.massKg / (8 * 0.98 * 0.43 * 2.08))
      .setFriction(0.82)
      .setRestitution(0.02);

    physicsWorld.createCollider(chassisCollider, this.body);
  }

  step(input: VehicleInput, dt: number): void {
    if (input.reset) {
      this.reset();
      return;
    }

    const rotation = this.body.rotation();
    const orientation = new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(orientation).normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(orientation).normalize();

    const velocity = this.body.linvel();
    const planarVelocity = new THREE.Vector3(velocity.x, 0, velocity.z);
    const forwardSpeed = planarVelocity.dot(forward);
    const lateralSpeed = planarVelocity.dot(right);

    // S brakes while moving in either direction and becomes reverse near a standstill.
    // Throttle first brakes reverse motion before accelerating forward.
    if (input.brake > 0) {
      if (Math.abs(forwardSpeed) > 0.3) {
        const brakingImpulse = Math.min(
          Math.abs(forwardSpeed) * this.specification.massKg,
          this.specification.brakeForceN * input.brake * dt
        );
        const brakingDirection = -Math.sign(forwardSpeed);
        this.body.applyImpulse({
          x: forward.x * brakingImpulse * brakingDirection,
          y: 0,
          z: forward.z * brakingImpulse * brakingDirection
        }, true);
      } else {
        const reverseImpulse = input.brake * this.specification.engineForceN * 0.48 * dt;
        this.body.applyImpulse({
          x: -forward.x * reverseImpulse,
          y: 0,
          z: -forward.z * reverseImpulse
        }, true);
      }
    } else if (input.throttle > 0) {
      if (forwardSpeed < -0.3) {
        const brakingImpulse = Math.min(
          Math.abs(forwardSpeed) * this.specification.massKg,
          this.specification.brakeForceN * input.throttle * dt
        );
        this.body.applyImpulse({
          x: forward.x * brakingImpulse,
          y: 0,
          z: forward.z * brakingImpulse
        }, true);
      } else {
        const engineImpulse = input.throttle * this.specification.engineForceN * dt;
        this.body.applyImpulse({
          x: forward.x * engineImpulse,
          y: 0,
          z: forward.z * engineImpulse
        }, true);
      }
    }

    // Quadratic aerodynamic drag, applied along the vehicle's forward axis.
    const dragImpulse = 0.38 * forwardSpeed * Math.abs(forwardSpeed) * dt;
    this.body.applyImpulse({
      x: -forward.x * dragImpulse,
      y: 0,
      z: -forward.z * dragImpulse
    }, true);

    const grip = input.handbrake
      ? this.specification.lateralGrip * 0.16
      : this.specification.lateralGrip;
    const lateralImpulse = lateralSpeed * this.specification.massKg * Math.min(grip * dt, 1);
    this.body.applyImpulse({
      x: -right.x * lateralImpulse,
      y: 0,
      z: -right.z * lateralImpulse
    }, true);

    const speedFactor = THREE.MathUtils.clamp(Math.abs(forwardSpeed) / 5, 0, 1);
    const steeringDirection = -input.steering * Math.sign(forwardSpeed || 1);
    const steeringTorque = steeringDirection * 1450 * speedFactor * dt;
    this.body.applyTorqueImpulse({ x: 0, y: steeringTorque, z: 0 }, true);

    const angularVelocity = this.body.angvel();
    this.body.setAngvel({
      x: 0,
      y: angularVelocity.y * 0.975,
      z: 0
    }, true);

    const currentVelocity = this.body.linvel();
    const currentForwardSpeed = new THREE.Vector3(
      currentVelocity.x,
      0,
      currentVelocity.z
    ).dot(forward);

    if (currentForwardSpeed > this.specification.maxForwardSpeedMps) {
      this.clampForwardSpeed(forward, this.specification.maxForwardSpeedMps);
    } else if (currentForwardSpeed < -this.specification.maxReverseSpeedMps) {
      this.clampForwardSpeed(forward, -this.specification.maxReverseSpeedMps);
    }

    this.lastSteering = input.steering;
  }

  getPosition(): THREE.Vector3 {
    const position = this.body.translation();
    return new THREE.Vector3(position.x, position.y, position.z);
  }

  getRotation(): THREE.Quaternion {
    const rotation = this.body.rotation();
    return new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);
  }

  getTelemetry(): VehicleTelemetry {
    const rotation = this.getRotation();
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(rotation);
    const velocity = this.body.linvel();
    const speedMps = new THREE.Vector3(velocity.x, 0, velocity.z).dot(forward);

    let gear: VehicleTelemetry['gear'] = 'D';
    if (Math.abs(speedMps) < 0.15) gear = 'P';
    else if (speedMps < 0) gear = 'R';

    return {
      speedMps,
      speedKph: Math.abs(speedMps) * 3.6,
      gear,
      steering: this.lastSteering
    };
  }

  reset(): void {
    this.body.setTranslation({
      x: this.spawnPosition.x,
      y: this.spawnPosition.y,
      z: this.spawnPosition.z
    }, true);
    this.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.lastSteering = 0;
  }

  private clampForwardSpeed(forward: THREE.Vector3, limit: number): void {
    const velocity = this.body.linvel();
    const planarVelocity = new THREE.Vector3(velocity.x, 0, velocity.z);
    const forwardSpeed = planarVelocity.dot(forward);
    const lateral = planarVelocity.clone().addScaledVector(forward, -forwardSpeed);
    const clamped = lateral.addScaledVector(forward, limit);
    this.body.setLinvel({ x: clamped.x, y: velocity.y, z: clamped.z }, true);
  }
}