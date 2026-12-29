import type {
  BaysideVehicleDefinition,
  CybercabVehicleDefinition,
  VehicleDefinition,
  VehicleMotionProfile,
} from "../contracts/vehicle.js";
import { CYBERCAB_PRESETS } from "./cybercab-presets.js";

const BAYSIDE_ARCHIVE = "archive/Bayside Island Garage Edition.html";
const CYBERCAB_PRODUCTION_ARCHIVE = "archive/Cybercab-Robotaxi-v0.54.0-production.zip";

/**
 * Eight source-defined Bayside garage vehicles. Values are copied from the
 * original catalogue n7 in the embedded HTML. No inferred top-speed or
 * horsepower values are invented here.
 */
export const BAYSIDE_VEHICLES = [
  {
    id: "marlin",
    displayName: "Marlin GT",
    category: "Sports",
    priceCredits: 52_000,
    chassis: { massKg: 1420, lengthM: 4.45, widthM: 1.9, wheelbaseM: 2.62, trackWidthM: 1.6, wheelRadiusM: 0.34, wheelWidthM: 0.26, centerOfMassHeightM: 0.42 },
    source: { kind: "bayside-html", archivePath: BAYSIDE_ARCHIVE, sourceRecord: "n7[id=marlin]", evidence: "direct-source-data" },
    baysideHandling: { drivetrain: "rwd", torqueNm: 430, redlineRpm: 7200, gearRatios: [3.6, 2.2, 1.55, 1.18, 0.95, 0.78], finalDrive: 3.7, brakeForceN: 15_000, maxSteerRad: 0.58, gripFactor: 1.75, dragFactor: 0.42, suspensionSpringStiffness: 34, suspensionTravelM: 0.16 },
  },
  {
    id: "stiletto",
    displayName: "Stiletto R",
    category: "Supercar",
    priceCredits: 185_000,
    chassis: { massKg: 1510, lengthM: 4.55, widthM: 2.0, wheelbaseM: 2.68, trackWidthM: 1.68, wheelRadiusM: 0.35, wheelWidthM: 0.31, centerOfMassHeightM: 0.36 },
    source: { kind: "bayside-html", archivePath: BAYSIDE_ARCHIVE, sourceRecord: "n7[id=stiletto]", evidence: "direct-source-data" },
    baysideHandling: { drivetrain: "awd", torqueNm: 700, redlineRpm: 8500, gearRatios: [3.3, 2.15, 1.6, 1.27, 1.03, 0.86, 0.72], finalDrive: 3.6, brakeForceN: 20_000, maxSteerRad: 0.55, gripFactor: 2.05, dragFactor: 0.4, suspensionSpringStiffness: 42, suspensionTravelM: 0.12 },
  },
  {
    id: "corsair",
    displayName: "Quayside Corsair 68",
    category: "Classic",
    priceCredits: 28_000,
    chassis: { massKg: 1620, lengthM: 4.95, widthM: 1.88, wheelbaseM: 2.9, trackWidthM: 1.56, wheelRadiusM: 0.35, wheelWidthM: 0.23, centerOfMassHeightM: 0.5 },
    source: { kind: "bayside-html", archivePath: BAYSIDE_ARCHIVE, sourceRecord: "n7[id=corsair]", evidence: "direct-source-data" },
    baysideHandling: { drivetrain: "rwd", torqueNm: 440, redlineRpm: 5600, gearRatios: [2.8, 1.75, 1.25, 1.0, 0.82], finalDrive: 3.3, brakeForceN: 11_000, maxSteerRad: 0.56, gripFactor: 1.45, dragFactor: 0.58, suspensionSpringStiffness: 24, suspensionTravelM: 0.22 },
  },
  {
    id: "pico",
    displayName: "Pico Hatch",
    category: "Hatchback",
    priceCredits: 14_000,
    chassis: { massKg: 1080, lengthM: 3.8, widthM: 1.74, wheelbaseM: 2.45, trackWidthM: 1.5, wheelRadiusM: 0.31, wheelWidthM: 0.2, centerOfMassHeightM: 0.48 },
    source: { kind: "bayside-html", archivePath: BAYSIDE_ARCHIVE, sourceRecord: "n7[id=pico]", evidence: "direct-source-data" },
    baysideHandling: { drivetrain: "fwd", torqueNm: 200, redlineRpm: 6500, gearRatios: [3.7, 2.05, 1.4, 1.05, 0.85], finalDrive: 3.9, brakeForceN: 9500, maxSteerRad: 0.62, gripFactor: 1.55, dragFactor: 0.45, suspensionSpringStiffness: 30, suspensionTravelM: 0.18 },
  },
  {
    id: "ridgeback",
    displayName: "Ridgeback 4x4",
    category: "SUV",
    priceCredits: 46_000,
    chassis: { massKg: 2250, lengthM: 4.75, widthM: 2.04, wheelbaseM: 2.85, trackWidthM: 1.68, wheelRadiusM: 0.41, wheelWidthM: 0.29, centerOfMassHeightM: 0.66 },
    source: { kind: "bayside-html", archivePath: BAYSIDE_ARCHIVE, sourceRecord: "n7[id=ridgeback]", evidence: "direct-source-data" },
    baysideHandling: { drivetrain: "awd", torqueNm: 560, redlineRpm: 5800, gearRatios: [4.2, 2.5, 1.7, 1.27, 1.0, 0.8], finalDrive: 3.7, brakeForceN: 17_000, maxSteerRad: 0.58, gripFactor: 1.5, dragFactor: 0.75, suspensionSpringStiffness: 28, suspensionTravelM: 0.26 },
  },
  {
    id: "dockhand",
    displayName: "Dockhand Pickup",
    category: "Pickup",
    priceCredits: 32_000,
    chassis: { massKg: 2050, lengthM: 5.3, widthM: 1.98, wheelbaseM: 3.3, trackWidthM: 1.66, wheelRadiusM: 0.39, wheelWidthM: 0.27, centerOfMassHeightM: 0.6 },
    source: { kind: "bayside-html", archivePath: BAYSIDE_ARCHIVE, sourceRecord: "n7[id=dockhand]", evidence: "direct-source-data" },
    baysideHandling: { drivetrain: "rwd", torqueNm: 500, redlineRpm: 5200, gearRatios: [4.0, 2.35, 1.55, 1.15, 0.85], finalDrive: 3.9, brakeForceN: 15_000, maxSteerRad: 0.56, gripFactor: 1.45, dragFactor: 0.8, suspensionSpringStiffness: 30, suspensionTravelM: 0.22 },
  },
  {
    id: "aurora",
    displayName: "Aurora Cab",
    category: "SUV",
    priceCredits: 58_000,
    chassis: { massKg: 1900, lengthM: 4.65, widthM: 1.94, wheelbaseM: 2.85, trackWidthM: 1.62, wheelRadiusM: 0.36, wheelWidthM: 0.26, centerOfMassHeightM: 0.4 },
    source: { kind: "bayside-html", archivePath: BAYSIDE_ARCHIVE, sourceRecord: "n7[id=aurora]", evidence: "direct-source-data" },
    baysideHandling: { drivetrain: "awd", torqueNm: 400, redlineRpm: 18_000, gearRatios: [1.0], finalDrive: 9.0, brakeForceN: 17_000, maxSteerRad: 0.6, gripFactor: 1.7, dragFactor: 0.4, suspensionSpringStiffness: 32, suspensionTravelM: 0.16 },
  },
  {
    id: "comet",
    displayName: "Comet 08 Roadster",
    category: "Sports",
    priceCredits: 74_000,
    chassis: { massKg: 1240, lengthM: 3.95, widthM: 1.82, wheelbaseM: 2.35, trackWidthM: 1.5, wheelRadiusM: 0.32, wheelWidthM: 0.24, centerOfMassHeightM: 0.38 },
    source: { kind: "bayside-html", archivePath: BAYSIDE_ARCHIVE, sourceRecord: "n7[id=comet]", evidence: "direct-source-data" },
    baysideHandling: { drivetrain: "rwd", torqueNm: 370, redlineRpm: 16_000, gearRatios: [1.0], finalDrive: 8.2, brakeForceN: 13_500, maxSteerRad: 0.6, gripFactor: 1.85, dragFactor: 0.36, suspensionSpringStiffness: 36, suspensionTravelM: 0.14 },
  },
] as const satisfies readonly BaysideVehicleDefinition[];

export const CYBERCAB_VEHICLES = [
  {
    id: "cybercab-sport-preset",
    displayName: "Cybercab Platform - Sports preset",
    category: "Sports",
    chassis: { massKg: CYBERCAB_PRESETS.sportsCar.threejs.chassis.massKg, lengthM: CYBERCAB_PRESETS.sportsCar.threejs.chassis.lengthM, widthM: CYBERCAB_PRESETS.sportsCar.threejs.chassis.widthM, heightM: CYBERCAB_PRESETS.sportsCar.threejs.chassis.heightM, wheelbaseM: CYBERCAB_PRESETS.sportsCar.threejs.chassis.wheelbaseM, trackWidthM: CYBERCAB_PRESETS.sportsCar.threejs.chassis.trackWidthM, wheelRadiusM: CYBERCAB_PRESETS.sportsCar.threejs.chassis.wheelRadiusM, wheelWidthM: CYBERCAB_PRESETS.sportsCar.threejs.chassis.wheelWidthM, centerOfMassHeightM: CYBERCAB_PRESETS.sportsCar.threejs.chassis.centerOfMassHeightM },
    source: { kind: "cybercab-v0.54.0", archivePath: CYBERCAB_PRODUCTION_ARCHIVE, sourceRecord: "assets/index-ZQQV1x2t.js:ez.sportsCar", evidence: "direct-source-data" },
    assetKey: "studio-assets/models/cybercab/tesla_cybercab.glb",
    cybercabPresetId: "sportsCar",
  },
  {
    id: "cybercab-suv-preset",
    displayName: "Cybercab Platform - SUV preset",
    category: "SUV",
    chassis: { massKg: CYBERCAB_PRESETS.suv.threejs.chassis.massKg, lengthM: CYBERCAB_PRESETS.suv.threejs.chassis.lengthM, widthM: CYBERCAB_PRESETS.suv.threejs.chassis.widthM, heightM: CYBERCAB_PRESETS.suv.threejs.chassis.heightM, wheelbaseM: CYBERCAB_PRESETS.suv.threejs.chassis.wheelbaseM, trackWidthM: CYBERCAB_PRESETS.suv.threejs.chassis.trackWidthM, wheelRadiusM: CYBERCAB_PRESETS.suv.threejs.chassis.wheelRadiusM, wheelWidthM: CYBERCAB_PRESETS.suv.threejs.chassis.wheelWidthM, centerOfMassHeightM: CYBERCAB_PRESETS.suv.threejs.chassis.centerOfMassHeightM },
    source: { kind: "cybercab-v0.54.0", archivePath: CYBERCAB_PRODUCTION_ARCHIVE, sourceRecord: "assets/index-ZQQV1x2t.js:ez.suv", evidence: "direct-source-data" },
    assetKey: "studio-assets/models/cybercab/tesla_cybercab.glb",
    cybercabPresetId: "suv",
  },
  {
    id: "cybercab-police-preset",
    displayName: "Cybercab Platform - Police preset",
    category: "Police",
    chassis: { massKg: CYBERCAB_PRESETS.policeInterceptor.threejs.chassis.massKg, lengthM: CYBERCAB_PRESETS.policeInterceptor.threejs.chassis.lengthM, widthM: CYBERCAB_PRESETS.policeInterceptor.threejs.chassis.widthM, heightM: CYBERCAB_PRESETS.policeInterceptor.threejs.chassis.heightM, wheelbaseM: CYBERCAB_PRESETS.policeInterceptor.threejs.chassis.wheelbaseM, trackWidthM: CYBERCAB_PRESETS.policeInterceptor.threejs.chassis.trackWidthM, wheelRadiusM: CYBERCAB_PRESETS.policeInterceptor.threejs.chassis.wheelRadiusM, wheelWidthM: CYBERCAB_PRESETS.policeInterceptor.threejs.chassis.wheelWidthM, centerOfMassHeightM: CYBERCAB_PRESETS.policeInterceptor.threejs.chassis.centerOfMassHeightM },
    source: { kind: "cybercab-v0.54.0", archivePath: CYBERCAB_PRODUCTION_ARCHIVE, sourceRecord: "assets/index-ZQQV1x2t.js:ez.policeInterceptor", evidence: "direct-source-data" },
    assetKey: "studio-assets/models/cybercab/tesla_cybercab.glb",
    cybercabPresetId: "policeInterceptor",
  },
] as const satisfies readonly CybercabVehicleDefinition[];

export const VEHICLE_CATALOG: readonly VehicleDefinition[] = [...BAYSIDE_VEHICLES, ...CYBERCAB_VEHICLES];

export function getVehicleDefinition(vehicleId: string): VehicleDefinition | undefined {
  return VEHICLE_CATALOG.find((vehicle) => vehicle.id === vehicleId);
}

export function assertUniqueVehicleIds(vehicles: readonly VehicleDefinition[] = VEHICLE_CATALOG): void {
  const ids = new Set<string>();
  for (const vehicle of vehicles) {
    if (ids.has(vehicle.id)) {
      throw new Error("Duplicate vehicle id: " + vehicle.id);
    }
    ids.add(vehicle.id);
  }
}

assertUniqueVehicleIds();
