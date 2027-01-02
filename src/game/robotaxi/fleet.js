export const DEFAULT_ROBOTAXI_VEHICLE_ID = "bayside-pod";

export const ROBOTAXI_VEHICLES = Object.freeze([
  Object.freeze({
    id: "cybercab",
    name: "Cybercab",
    plate: "CYB-001",
    seats: 2,
    description: "Compact, purpose-built autonomous two-seater",
    modelKey: "cybercab",
    fareMultiplier: 0.9,
  }),
  Object.freeze({
    id: "bayside-pod",
    name: "Bayside Pod",
    plate: "BAY-001",
    seats: 4,
    description: "Roomier four-seat robotaxi",
    modelKey: "bayside-pod",
    fareMultiplier: 1,
  }),
]);

const VEHICLES_BY_ID = new Map(ROBOTAXI_VEHICLES.map((vehicle) => [vehicle.id, vehicle]));

export function getRobotaxiVehicle(vehicleId = DEFAULT_ROBOTAXI_VEHICLE_ID) {
  return VEHICLES_BY_ID.get(vehicleId) ?? VEHICLES_BY_ID.get(DEFAULT_ROBOTAXI_VEHICLE_ID);
}

export function calculateRobotaxiFare(distanceMeters, vehicleId = DEFAULT_ROBOTAXI_VEHICLE_ID) {
  const distance = Number.isFinite(distanceMeters) ? Math.max(0, distanceMeters) : 0;
  return Math.round((25 + distance * 0.2) * getRobotaxiVehicle(vehicleId).fareMultiplier);
}

export function estimateRobotaxiWaitMinutes(pickupDistanceMeters) {
  if (!Number.isFinite(pickupDistanceMeters) || pickupDistanceMeters < 0) return null;
  return Math.max(1, Math.ceil(pickupDistanceMeters / 8.5 / 60));
}

/**
 * Build the side-by-side booking quotes shown in the phone app.
 * Pickup distance is dispatch distance from a fleet staging point to the player;
 * trip distance is the passenger journey and is only known after a destination is chosen.
 */
export function getRobotaxiVehicleOptions(tripDistanceMeters = null, pickupDistanceMeters = null, fareFactor = 1) {
  const available = Number.isFinite(pickupDistanceMeters) && pickupDistanceMeters >= 0;
  const waitMinutes = available ? estimateRobotaxiWaitMinutes(pickupDistanceMeters) : null;
  const hasDestination = Number.isFinite(tripDistanceMeters) && tripDistanceMeters >= 0;

  return ROBOTAXI_VEHICLES.map((vehicle) => ({
    ...vehicle,
    available,
    pickupMetres: available ? Math.round(pickupDistanceMeters) : null,
    waitMinutes,
    fare: hasDestination ? Math.round(calculateRobotaxiFare(tripDistanceMeters, vehicle.id) * (Number.isFinite(fareFactor) ? fareFactor : 1)) : null,
  }));
}
