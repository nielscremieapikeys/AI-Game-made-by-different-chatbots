import sourceStops from '../../world/data/cybercab/robotaxi-stops.json' with { type: 'json' };
import { VICE } from '../world/viceLayout.js';

const toWorldPoint = (point) => ({
  ...point,
  x: point.x + VICE.ox,
  z: point.z + VICE.oz,
});

const toWorldStop = (source) => ({
  id: `cybercab_${source.id}`,
  sourceStopId: source.id,
  name: source.name,
  x: source.position.x + VICE.ox,
  z: source.position.z + VICE.oz,
  kind: 'curb',
  town: true,
  zoneType: source.zoneType,
  heading: source.headingRad,
  laneId: source.laneId,
  splineSide: source.splineSide,
  splineT: source.splineT,
  sourceDistanceMeters: source.distanceMeters,
  sourcePosition: toWorldPoint(source.position),
  bayCenter: toWorldPoint(source.bayCenter),
  bayDimensions: { ...source.bayDimensions },
  passengerWaitArea: {
    ...source.passengerWaitArea,
    center: toWorldPoint(source.passengerWaitArea.center),
  },
  beaconColor: source.beaconColor,
  servesId: source.servesId ?? null,
});

/**
 * Source-authored Robotaxi stops, transformed from local Cybercab metres
 * into the shared Vice Coast world. The game and source both use +Z forward,
 * +Y up, so only the city placement offset is applied.
 */
export const CYBERCAB_ROBOTAXI_STOPS = sourceStops.map(toWorldStop);

/**
 * Place a Taxi Mode passenger at the source-authored waiting area when the
 * destination has one. Non-source destinations keep the existing lane-side
 * fallback pose.
 */
export const taxiPassengerSpawn = (place, laneSidePose) => {
  const waitArea = place?.passengerWaitArea;
  if (!waitArea?.center) return laneSidePose;
  return {
    x: waitArea.center.x,
    z: waitArea.center.z,
    heading: Number.isFinite(waitArea.rotationY)
      ? waitArea.rotationY
      : laneSidePose.heading,
  };
};

/** Prefer the source-defined bay centre for the vehicle route endpoint. */
export const robotaxiRouteTarget = (place) => place?.bayCenter
  ? { x: place.bayCenter.x, z: place.bayCenter.z }
  : { x: place.x, z: place.z };
