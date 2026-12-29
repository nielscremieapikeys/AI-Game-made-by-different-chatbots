export interface VehicleInput {
  readonly throttle: number;
  readonly brake: number;
  readonly steering: number;
  readonly handbrake: boolean;
  readonly reset: boolean;
}

export type VehicleGear = 'P' | 'R' | 'N' | 'D';

export interface VehicleTelemetry {
  readonly speedMps: number;
  readonly speedKph: number;
  readonly gear: VehicleGear;
  readonly steering: number;
}

export interface VehicleSpecification {
  readonly massKg: number;
  readonly engineForceN: number;
  readonly brakeForceN: number;
  readonly maxForwardSpeedMps: number;
  readonly maxReverseSpeedMps: number;
  readonly wheelbaseM: number;
  readonly lateralGrip: number;
}

export const DEFAULT_VEHICLE_SPEC: VehicleSpecification = {
  massKg: 1120,
  engineForceN: 11800,
  brakeForceN: 19500,
  maxForwardSpeedMps: 52,
  maxReverseSpeedMps: 9,
  wheelbaseM: 2.7,
  lateralGrip: 4.2
};