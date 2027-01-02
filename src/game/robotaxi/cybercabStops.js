import sourceStops from '../../world/data/cybercab/robotaxi-stops.json' with { type: 'json' };
import sourceCurbZones from '../../world/data/cybercab/curb-pickup-zones.json' with { type: 'json' };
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


const toWorldPolyline = (points = []) => points.map(toWorldPoint);

/**
 * Source-authored curb pickup/drop-off areas, transformed into the shared
 * Vice Coast world. Keep both curb and sidewalk polylines: vehicle routing
 * targets the curb; passengers wait on the sidewalk side.
 */
export const CYBERCAB_CURB_ZONES = sourceCurbZones.map((source) => ({
  ...source,
  startPos: toWorldPoint(source.startPos),
  endPos: toWorldPoint(source.endPos),
  curbPoints: toWorldPolyline(source.curbPoints),
  sidewalkPoints: toWorldPolyline(source.sidewalkPoints),
}));

const projectOnSegment = (x, z, a, b) => {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lengthSq = dx * dx + dz * dz;
  const t = lengthSq > 0
    ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lengthSq))
    : 0;
  const point = { x: a.x + dx * t, y: a.y + (b.y - a.y) * t, z: a.z + dz * t };
  return {
    point,
    t,
    distance: Math.hypot(x - point.x, z - point.z),
  };
};

/**
 * Resolve an arbitrary on-foot position to the closest source-authored curb
 * bay. Returns null when no legal source curb is within maxDistance.
 */
export const nearestCybercabCurbPlace = (x, z, maxDistance = 32) => {
  let best = null;

  for (const zone of CYBERCAB_CURB_ZONES) {
    for (let i = 1; i < zone.curbPoints.length; i++) {
      const projection = projectOnSegment(x, z, zone.curbPoints[i - 1], zone.curbPoints[i]);
      const equalDistance = best && Math.abs(projection.distance - best.distance) < 1e-6;
      if (best && (
        projection.distance > best.distance + 1e-6 ||
        (equalDistance && zone.lengthMeters >= best.zone.lengthMeters)
      )) continue;
      const sidewalkA = zone.sidewalkPoints[i - 1];
      const sidewalkB = zone.sidewalkPoints[i];
      const sidewalk = {
        x: sidewalkA.x + (sidewalkB.x - sidewalkA.x) * projection.t,
        y: sidewalkA.y + (sidewalkB.y - sidewalkA.y) * projection.t,
        z: sidewalkA.z + (sidewalkB.z - sidewalkA.z) * projection.t,
      };
      best = { zone, ...projection, sidewalk, segmentIndex: i - 1 };
    }
  }

  if (!best || best.distance > maxDistance) return null;
  const { zone, point, sidewalk, distance, segmentIndex } = best;
  return {
    id: `cybercab_curb_${zone.id}`,
    name: zone.name,
    x: point.x,
    z: point.z,
    heading: zone.headingRad,
    kind: 'curb',
    town: true,
    curbPickupZoneId: zone.id,
    curbPickupZone: zone,
    curbPosition: point,
    sidewalkPosition: sidewalk,
    curbDistance: distance,
    sourceRoadId: zone.roadId,
    sourceTrafficRule: zone.trafficRule,
    sourceSegmentIndex: segmentIndex,
    passengerWaitArea: {
      center: sidewalk,
      rotationY: zone.headingRad,
    },
  };
};
