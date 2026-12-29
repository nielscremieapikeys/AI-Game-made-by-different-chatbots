/**
 * Shared vehicle contracts for the unified game.
 *
 * Source-specific measurements are preserved in source records. Runtime
 * adapters convert them into VehicleMotionProfile without pretending that
 * similarly named source fields are physically identical.
 */

export type DriveLayout = "FWD" | "RWD" | "AWD";
export type VehicleCategory =
  | "Sports"
  | "Supercar"
  | "Classic"
  | "Hatchback"
  | "SUV"
  | "Pickup"
  | "Robotaxi"
  | "Police"
  | "Other";

export type VehicleSourceKind = "bayside-html" | "cybercab-fase3" | "cybercab-v0.54.0";

export interface VehicleSource {
  readonly kind: VehicleSourceKind;
  readonly archivePath: string;
  readonly sourceRecord: string;
  readonly evidence: "direct-source-data" | "shared-build-preset";
}

export interface VehicleChassis {
  readonly massKg: number;
  readonly lengthM: number;
  readonly widthM: number;
  readonly heightM?: number;
  readonly wheelbaseM: number;
  readonly trackWidthM: number;
  readonly wheelRadiusM: number;
  readonly wheelWidthM: number;
  readonly centerOfMassHeightM?: number;
}

export interface BaysideHandlingData {
  readonly drivetrain: "fwd" | "rwd" | "awd";
  readonly torqueNm: number;
  readonly redlineRpm: number;
  readonly gearRatios: readonly number[];
  readonly finalDrive: number;
  readonly brakeForceN: number;
  readonly maxSteerRad: number;
  /** Original Bayside tuning value. It is not assumed to be a measured tyre μ. */
  readonly gripFactor: number;
  readonly dragFactor: number;
  readonly suspensionSpringStiffness: number;
  readonly suspensionTravelM: number;
}

export interface VehicleDefinitionBase {
  readonly id: string;
  readonly displayName: string;
  readonly category: VehicleCategory;
  readonly priceCredits?: number;
  readonly chassis: VehicleChassis;
  readonly source: VehicleSource;
  readonly assetKey?: string;
}

export interface BaysideVehicleDefinition extends VehicleDefinitionBase {
  readonly source: VehicleSource & { readonly kind: "bayside-html" };
  readonly baysideHandling: BaysideHandlingData;
  readonly cybercabPresetId?: never;
}

export interface CybercabVehicleDefinition extends VehicleDefinitionBase {
  readonly source: VehicleSource & {
    readonly kind: "cybercab-fase3" | "cybercab-v0.54.0";
  };
  /**
   * Cybercab archives contain the same 105-file runtime build. This points to
   * one tuning preset, not a claim that the preset is a unique 3D model.
   */
  readonly cybercabPresetId: "sportsCar" | "suv" | "policeInterceptor";
  readonly baysideHandling?: never;
}

export type VehicleDefinition = BaysideVehicleDefinition | CybercabVehicleDefinition;

export interface VehicleMotionProfile {
  readonly vehicleId: string;
  readonly massKg: number;
  readonly wheelbaseM: number;
  readonly maxAccelerationMps2: number;
  readonly maxBrakeDecelerationMps2: number;
  readonly maxSpeedMps: number;
  readonly maxReverseSpeedMps: number;
  readonly maxSteerAngleRad: number;
  readonly minHighSpeedSteerAngleRad: number;
  readonly speedForMinSteerMps: number;
  readonly steerCurveExponent: number;
  readonly steeringRateRadPerSec: number;
  readonly yawResponse: number;
  readonly lateralGripMps2: number;
  readonly rollingResistanceCoefficient: number;
  readonly dragCoefficient: number;
  readonly frontalAreaM2: number;
  readonly airDensityKgM3: number;
  readonly handbrakeGripMultiplier: number;
  readonly calibration: "source-tuning-adapted" | "provisional-bayside-adapter";
}

export type VehicleInputSource = "player" | "traffic-ai" | "robotaxi-autonomy" | "replay";

export interface VehicleControlInput {
  readonly throttle: number;
  readonly brake: number;
  /** -1 = left, +1 = right. */
  readonly steer: number;
  readonly handbrake: number;
  readonly reverse: boolean;
  readonly source: VehicleInputSource;
}

export interface VehicleMotionState {
  readonly position: { readonly x: number; readonly z: number };
  /** Heading is around +Y; zero points along the project's local -Z forward axis. */
  readonly headingRad: number;
  /** Signed speed: positive is forward (-Z at heading zero), negative is reverse. */
  readonly speedMps: number;
  readonly yawRateRadPerSec: number;
  readonly steeringAngleRad: number;
  readonly elapsedSeconds: number;
  readonly inputSource: VehicleInputSource;
}

export interface VehicleStepResult {
  readonly state: VehicleMotionState;
  readonly telemetry: {
    readonly longitudinalAccelerationMps2: number;
    readonly lateralAccelerationMps2: number;
    readonly speedKph: number;
    readonly appliedSteerRad: number;
    readonly gripLimitMps2: number;
  };
}
