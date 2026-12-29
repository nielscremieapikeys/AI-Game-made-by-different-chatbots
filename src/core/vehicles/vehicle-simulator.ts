import type {
  CybercabVehicleDefinition,
  VehicleControlInput,
  VehicleDefinition,
  VehicleMotionProfile,
  VehicleMotionState,
  VehicleStepResult,
} from "../../contracts/vehicle.js";
import { CYBERCAB_PRESETS } from "../../world/cybercab-presets.js";

const GRAVITY_MPS2 = 9.80665;
const KMH_PER_MPS = 3.6;
const TAU = Math.PI * 2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function finiteOrZero(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function wrapAngle(angleRad: number): number {
  let wrapped = (angleRad + Math.PI) % TAU;
  if (wrapped < 0) wrapped += TAU;
  return wrapped - Math.PI;
}

function kmhToMps(valueKph: number): number {
  return valueKph / KMH_PER_MPS;
}

function degreesToRadians(valueDeg: number): number {
  return (valueDeg * Math.PI) / 180;
}

/** Convert source vehicle tuning into the first shared motion-profile shape. */
export function createVehicleMotionProfile(vehicle: VehicleDefinition): VehicleMotionProfile {
  if (vehicle.source.kind === "bayside-html" && vehicle.baysideHandling !== undefined) {
    const handling = vehicle.baysideHandling;
    const chassis = vehicle.chassis;
    const firstGear = handling.gearRatios[0] ?? 1;
    const highestGear = handling.gearRatios.at(-1) ?? 1;
    const maxSpeedMps =
      (handling.redlineRpm * TAU * chassis.wheelRadiusM) /
      (60 * handling.finalDrive * highestGear);
    const gripLimit = handling.gripFactor * GRAVITY_MPS2;
    const torqueLimitedAcceleration =
      (handling.torqueNm * firstGear * handling.finalDrive) /
      (chassis.wheelRadiusM * chassis.massKg);

    return {
      vehicleId: vehicle.id,
      massKg: chassis.massKg,
      wheelbaseM: chassis.wheelbaseM,
      maxAccelerationMps2: Math.min(torqueLimitedAcceleration, gripLimit),
      maxBrakeDecelerationMps2: handling.brakeForceN / chassis.massKg,
      maxSpeedMps,
      maxReverseSpeedMps: 9.5,
      maxSteerAngleRad: handling.maxSteerRad,
      minHighSpeedSteerAngleRad: handling.maxSteerRad * 0.2,
      speedForMinSteerMps: maxSpeedMps * 0.72,
      steerCurveExponent: 1.65,
      steeringRateRadPerSec: 3.2,
      yawResponse: 10,
      lateralGripMps2: gripLimit,
      rollingResistanceCoefficient: 0.015,
      dragCoefficient: handling.dragFactor,
      frontalAreaM2: chassis.widthM * 1.35,
      airDensityKgM3: 1.225,
      handbrakeGripMultiplier: 0.5,
      calibration: "provisional-bayside-adapter",
    };
  }

  const cybercab = vehicle as CybercabVehicleDefinition;
  const tuning = CYBERCAB_PRESETS[cybercab.cybercabPresetId].threejs;
  const { chassis, tires, steering, powertrain, aero } = tuning;
  const lateralGripMps2 = tires.frictionCoefficient * GRAVITY_MPS2;
  const maxAccelerationMps2 = powertrain.peakTorqueNm / chassis.wheelRadiusM / chassis.massKg;
  const maxBrakeDecelerationMps2 =
    powertrain.brakeTorqueNm / chassis.wheelRadiusM / chassis.massKg;

  return {
    vehicleId: vehicle.id,
    massKg: chassis.massKg,
    wheelbaseM: chassis.wheelbaseM,
    maxAccelerationMps2: Math.min(maxAccelerationMps2, lateralGripMps2),
    maxBrakeDecelerationMps2: Math.min(maxBrakeDecelerationMps2, lateralGripMps2),
    maxSpeedMps: kmhToMps(powertrain.topSpeedKmh),
    maxReverseSpeedMps: kmhToMps(powertrain.reverseTopSpeedKmh),
    maxSteerAngleRad: degreesToRadians(steering.maxSteerAngleLowSpeedDeg),
    minHighSpeedSteerAngleRad: degreesToRadians(steering.minSteerAngleHighSpeedDeg),
    speedForMinSteerMps: kmhToMps(steering.speedForMinSteerKmh),
    steerCurveExponent: steering.steerCurveExponent,
    steeringRateRadPerSec: degreesToRadians(steering.steerRateDegPerSec),
    yawResponse: 12,
    lateralGripMps2,
    rollingResistanceCoefficient: tires.rollingResistance,
    dragCoefficient: aero.dragCoefficient,
    frontalAreaM2: aero.frontalAreaM2,
    airDensityKgM3: aero.airDensity,
    handbrakeGripMultiplier: tires.handbrakeRearLateralGripMultiplier,
    calibration: "source-tuning-adapted",
  };
}

export function createInitialVehicleMotionState(
  inputSource: VehicleControlInput["source"] = "player",
): VehicleMotionState {
  return {
    position: { x: 0, z: 0 },
    headingRad: 0,
    speedMps: 0,
    yawRateRadPerSec: 0,
    steeringAngleRad: 0,
    elapsedSeconds: 0,
    inputSource,
  };
}

function sanitiseInput(input: VehicleControlInput): VehicleControlInput {
  return {
    throttle: clamp(finiteOrZero(input.throttle), 0, 1),
    brake: clamp(finiteOrZero(input.brake), 0, 1),
    steer: clamp(finiteOrZero(input.steer), -1, 1),
    handbrake: clamp(finiteOrZero(input.handbrake), 0, 1),
    reverse: input.reverse,
    source: input.source,
  };
}

/**
 * Deterministic first-pass bicycle/longitudinal vehicle model.
 * This is not yet a replacement for the Cybercab four-wheel suspension,
 * nonlinear tyre, collision and damage systems. Those source capabilities
 * remain in the integration matrix for later porting.
 */
export function stepVehicle(
  profile: VehicleMotionProfile,
  state: VehicleMotionState,
  rawInput: VehicleControlInput,
  deltaSeconds: number,
): VehicleStepResult {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0 || deltaSeconds > 0.1) {
    throw new RangeError("Vehicle step delta must be greater than 0 and at most 0.1 seconds.");
  }

  const input = sanitiseInput(rawInput);
  const speedBefore = state.speedMps;
  const speedMagnitude = Math.abs(speedBefore);
  const direction = input.reverse ? -1 : 1;

  const driveAcceleration =
    profile.maxAccelerationMps2 * input.throttle * (1 - input.brake) * direction;
  const brakingDirection = Math.abs(speedBefore) > 0.05 ? -Math.sign(speedBefore) : -direction;
  const brakeAcceleration =
    profile.maxBrakeDecelerationMps2 * input.brake * brakingDirection;

  const rollingAcceleration =
    speedMagnitude > 0.01
      ? -Math.sign(speedBefore) * profile.rollingResistanceCoefficient * GRAVITY_MPS2
      : 0;
  const aerodynamicForceN =
    0.5 * profile.airDensityKgM3 * profile.dragCoefficient * profile.frontalAreaM2 * speedBefore * speedMagnitude;
  const aerodynamicAcceleration = -aerodynamicForceN / profile.massKg;
  const longitudinalAcceleration =
    driveAcceleration + brakeAcceleration + rollingAcceleration + aerodynamicAcceleration;

  let speedAfter = speedBefore + longitudinalAcceleration * deltaSeconds;
  if (input.brake > 0 && Math.sign(speedBefore) !== Math.sign(speedAfter) && speedMagnitude > 0.01) {
    speedAfter = 0;
  }
  if (Math.abs(speedAfter) < 0.01 && input.throttle === 0) speedAfter = 0;
  speedAfter = clamp(speedAfter, -profile.maxReverseSpeedMps, profile.maxSpeedMps);

  const speedRatio = clamp(speedMagnitude / Math.max(profile.speedForMinSteerMps, 0.1), 0, 1);
  const speedSteerRange = profile.maxSteerAngleRad - profile.minHighSpeedSteerAngleRad;
  const allowedSteerAngle =
    profile.minHighSpeedSteerAngleRad +
    speedSteerRange * Math.pow(1 - speedRatio, profile.steerCurveExponent);
  const steeringTarget = input.steer * allowedSteerAngle;
  const steeringDelta = clamp(
    steeringTarget - state.steeringAngleRad,
    -profile.steeringRateRadPerSec * deltaSeconds,
    profile.steeringRateRadPerSec * deltaSeconds,
  );
  const steeringAngle = state.steeringAngleRad + steeringDelta;

  const gripMultiplier = 1 - input.handbrake * (1 - profile.handbrakeGripMultiplier);
  const gripLimit = profile.lateralGripMps2 * gripMultiplier;
  const rawYawRateTarget =
    speedAfter === 0 ? 0 : -(speedAfter / profile.wheelbaseM) * Math.tan(steeringAngle);
  const yawRateLimit = gripLimit / Math.max(Math.abs(speedAfter), 1);
  const yawRateTarget = clamp(rawYawRateTarget, -yawRateLimit, yawRateLimit);
  const yawAlpha = 1 - Math.exp(-profile.yawResponse * deltaSeconds);
  const yawRate = state.yawRateRadPerSec + (yawRateTarget - state.yawRateRadPerSec) * yawAlpha;
  const headingDelta = yawRate * deltaSeconds;
  const headingRad = wrapAngle(state.headingRad + headingDelta);
  const averageHeading = state.headingRad + headingDelta * 0.5;
  const averageSpeed = (speedBefore + speedAfter) * 0.5;

  // Local -Z is forward; positive steering input turns toward local +X (right).
  const position = {
    x: state.position.x - Math.sin(averageHeading) * averageSpeed * deltaSeconds,
    z: state.position.z - Math.cos(averageHeading) * averageSpeed * deltaSeconds,
  };
  const lateralAcceleration = Math.abs(averageSpeed * yawRate);

  return {
    state: {
      position,
      headingRad,
      speedMps: speedAfter,
      yawRateRadPerSec: yawRate,
      steeringAngleRad: steeringAngle,
      elapsedSeconds: state.elapsedSeconds + deltaSeconds,
      inputSource: input.source,
    },
    telemetry: {
      longitudinalAccelerationMps2: longitudinalAcceleration,
      lateralAccelerationMps2: lateralAcceleration,
      speedKph: speedAfter * KMH_PER_MPS,
      appliedSteerRad: steeringAngle,
      gripLimitMps2: gripLimit,
    },
  };
}

export interface FixedStepAdvanceResult {
  readonly steps: number;
  readonly interpolationAlpha: number;
  readonly clampedFrameSeconds: number;
  readonly droppedAccumulatorSeconds: number;
}

/** Fixed-step runner using the source project's 120 Hz / 0.1 s / 12-step limits. */
export class FixedStepVehicleRunner {
  readonly fixedDeltaSeconds: number;
  readonly maxFrameDeltaSeconds: number;
  readonly maxSubSteps: number;
  private accumulatorSeconds = 0;

  constructor(options: {
    readonly fixedStepHz?: number;
    readonly maxFrameDeltaSeconds?: number;
    readonly maxSubSteps?: number;
  } = {}) {
    const fixedStepHz = options.fixedStepHz ?? 120;
    this.maxFrameDeltaSeconds = options.maxFrameDeltaSeconds ?? 0.1;
    this.maxSubSteps = options.maxSubSteps ?? 12;
    if (!Number.isFinite(fixedStepHz) || fixedStepHz <= 0) {
      throw new RangeError("fixedStepHz must be positive.");
    }
    if (!Number.isFinite(this.maxFrameDeltaSeconds) || this.maxFrameDeltaSeconds <= 0) {
      throw new RangeError("maxFrameDeltaSeconds must be positive.");
    }
    if (!Number.isInteger(this.maxSubSteps) || this.maxSubSteps < 1) {
      throw new RangeError("maxSubSteps must be a positive integer.");
    }
    this.fixedDeltaSeconds = 1 / fixedStepHz;
  }

  advance(frameDeltaSeconds: number, step: (fixedDeltaSeconds: number) => void): FixedStepAdvanceResult {
    if (!Number.isFinite(frameDeltaSeconds) || frameDeltaSeconds < 0) {
      throw new RangeError("frameDeltaSeconds must be a finite non-negative value.");
    }
    const acceptedFrameSeconds = Math.min(frameDeltaSeconds, this.maxFrameDeltaSeconds);
    this.accumulatorSeconds += acceptedFrameSeconds;

    let steps = 0;
    while (
      this.accumulatorSeconds + Number.EPSILON >= this.fixedDeltaSeconds &&
      steps < this.maxSubSteps
    ) {
      step(this.fixedDeltaSeconds);
      this.accumulatorSeconds -= this.fixedDeltaSeconds;
      steps += 1;
    }

    let droppedAccumulatorSeconds = 0;
    const maximumRetained = this.fixedDeltaSeconds * this.maxSubSteps;
    if (this.accumulatorSeconds > maximumRetained) {
      droppedAccumulatorSeconds = this.accumulatorSeconds - maximumRetained;
      this.accumulatorSeconds = maximumRetained;
    }

    return {
      steps,
      interpolationAlpha: clamp(this.accumulatorSeconds / this.fixedDeltaSeconds, 0, 1),
      clampedFrameSeconds: frameDeltaSeconds - acceptedFrameSeconds,
      droppedAccumulatorSeconds,
    };
  }

  reset(): void {
    this.accumulatorSeconds = 0;
  }
}
