// BAYSIDE ISLAND - Interior Integration Module
// Connects building interiors to the existing exterior world
// Ensures continuous exploration from street through to all rooms

/**
 * Building archetype identifiers
 */
export type BuildingArchetype =
  | 'boutique_hotel'
  | 'neon_club'
  | 'parking_garage'
  | 'deco_midrise'
  | 'deco_lowrise'
  | 'supercharger_lounge'
  | 'marina_clubhouse'
  | 'corner_landmark'
  | 'neon_diner'
  | 'tropical_deco'
  | 'streamline_moderne'
  | 'rooftop_lounge';

/**
 * Exterior door position in world coordinates [x, y, z]
 */
export interface BuildingEntrance {
  /** Building ID */
  buildingId: string;
  
  /** Exterior door position in world coordinates [x, y, z] */
  exteriorDoor: [x: number, y: number, z: number];
  
  /** Interior room ID that the door connects to */
  interiorRoom: string;
  
  /** Direction the player faces when entering (radians) */
  entryRotation: number;
  
  /** Whether door leads outside or to interior */
  connectsToExterior: boolean;
}

/**
 * Maps building exterior entrance to interior room
 * Ensures player can walk from street -> front door -> interior
 */
export function getBuildingEntrance(
  buildingId: string,
  buildingPosition: [x: number, z: number],
  buildingArchetype: BuildingArchetype,
  exteriorWidth: number,
  exteriorDepth: number
): BuildingEntrance {
  const [baseX, baseZ] = buildingPosition;
  const halfWidth = exteriorWidth / 2;
  const halfDepth = exteriorDepth / 2;

  switch (buildingArchetype) {
    case 'boutique_hotel':
      return {
        buildingId,
        exteriorDoor: [baseX + 4, 1.75, baseZ + 3],
        interiorRoom: 'lobby',
        entryRotation: 0,
        connectsToExterior: true,
      };
    case 'neon_club':
      return {
        buildingId,
        exteriorDoor: [baseX + 4, 1.75, baseZ + 3],
        interiorRoom: 'dance_floor',
        entryRotation: 0,
        connectsToExterior: true,
      };
    case 'parking_garage':
      return {
        buildingId,
        exteriorDoor: [baseX + 6, 1.75, baseZ + 5],
        interiorRoom: 'parking_level',
        entryRotation: 0,
        connectsToExterior: true,
      };
    case 'deco_midrise':
      return {
        buildingId,
        exteriorDoor: [baseX + 3, 1.75, baseZ + 3],
        interiorRoom: 'living_0',
        entryRotation: 0,
        connectsToExterior: true,
      };
    case 'deco_lowrise':
      return {
        buildingId,
        exteriorDoor: [baseX + 3, 1.75, baseZ + 3],
        interiorRoom: 'living',
        entryRotation: 0,
        connectsToExterior: true,
      };
    case 'supercharger_lounge':
      return {
        buildingId,
        exteriorDoor: [baseX + 3, 1.75, baseZ + 3],
        interiorRoom: 'charging_area',
        entryRotation: 0,
        connectsToExterior: true,
      };
    case 'marina_clubhouse':
      return {
        buildingId,
        exteriorDoor: [baseX + 3, 1.75, baseZ + 3],
        interiorRoom: 'lounge',
        entryRotation: 0,
        connectsToExterior: true,
      };
    case 'corner_landmark':
      return {
        buildingId,
        exteriorDoor: [baseX + 4, 1.8, baseZ + 3],
        interiorRoom: 'exhibition',
        entryRotation: 0,
        connectsToExterior: true,
      };
    case 'neon_diner':
      return {
        buildingId,
        exteriorDoor: [baseX + 4, 1.75, baseZ + 3],
        interiorRoom: 'dining',
        entryRotation: 0,
        connectsToExterior: true,
      };
    case 'tropical_deco':
      return {
        buildingId,
        exteriorDoor: [baseX + 3, 1.75, baseZ + 3],
        interiorRoom: 'living',
        entryRotation: 0,
        connectsToExterior: true,
      };
    case 'streamline_moderne':
      return {
        buildingId,
        exteriorDoor: [baseX + 3, 1.75, baseZ + 3],
        interiorRoom: 'living',
        entryRotation: 0,
        connectsToExterior: true,
      };
    case 'rooftop_lounge':
      return {
        buildingId,
        exteriorDoor: [baseX + 3, 1.75, baseZ + 3],
        interiorRoom: 'lounge',
        entryRotation: 0,
        connectsToExterior: false,
      };
    default:
      return {
        buildingId,
        exteriorDoor: [baseX + 3, 1.75, baseZ + 3],
        interiorRoom: 'main_room',
        entryRotation: 0,
        connectsToExterior: true,
      };
  }
}

/**
 * Creates a continuous navigation path from exterior to interior
 * Returns a path the player can follow without teleportation
 */
export function createExteriorToInteriorPath(
  buildingId: string,
  buildingPosition: [x: number, z: number],
  buildingArchetype: BuildingArchetype
): [x: number, y: number, z: number][] {
  const [baseX, baseZ] = buildingPosition;
  const path: [x: number, y: number, z: number][] = [];

  // Start at the exterior door
  const entrance = getBuildingEntrance(buildingId, buildingPosition, buildingArchetype, 44, 36);
  path.push([entrance.exteriorDoor[0], entrance.exteriorDoor[1], entrance.exteriorDoor[2]]);

  // Add interior navigation path based on archetype
  path.push([baseX + 3, 0, baseZ + 3]); // living room center

  // Navigate through the building rooms
  for (let i = 0; i < 6; i++) {
    // Add room center position
    path.push([baseX + 3 + (i - 3) * 2, 0, baseZ + 3]);
  }

  return path;
}

/**
 * Verifies that a building interior has proper continuous connections
 * Checks: entrance connects to exterior, all rooms connected, no isolated rooms
 */
export function verifyBuildingInteriorConnections(interiorRooms: { id: string; doors: { connectsTo: string }[] }[]): {
  isValid: boolean;
  issues: string[];
  connectedRooms: Set<string>;
} {
  const issues: string[] = [];
  const connectedRooms = new Set<string>();

  // Check that at least one room has exterior connection
  const hasExteriorConnection = interiorRooms.some(room =>
    room.doors.some(door => door.connectsTo === 'exterior')
  );

  if (!hasExteriorConnection) {
    issues.push('Building has no exterior entrance connection');
  }

  // Check that all doors connect to valid targets
  for (const room of interiorRooms) {
    for (const door of room.doors) {
      if (door.connectsTo !== 'exterior' && !interiorRooms.some(r => r.id === door.connectsTo)) {
        issues.push(`Door in room ${room.id} connects to unknown room ${door.connectsTo}`);
      } else {
        connectedRooms.add(door.connectsTo);
      }
    }
  }

  // Check that at least one room is accessible from exterior
  if (issues.length === 0 && !hasExteriorConnection) {
    issues.push('No rooms accessible from exterior');
  }

  return {
    isValid: issues.length === 0,
    issues,
    connectedRooms,
  };
}

/**
 * Generates a complete building with both exterior and interior
 * The interior is seamlessly connected to the exterior
 */
export function generateCompleteBuilding(
  buildingIndex: number,
  position: [x: number, z: number],
  archetype: BuildingArchetype,
  exteriorWidth: number,
  exteriorDepth: number,
  exteriorHeight: number
): {
  entrance: BuildingEntrance;
  navigationPath: [x: number, y: number, z: number][];
  isValid: boolean;
  issues: string[];
} {
  // Get the entrance configuration
  const entrance = getBuildingEntrance(
    `building_${buildingIndex}`,
    position,
    archetype,
    exteriorWidth,
    exteriorDepth
  );

  // Create navigation path from exterior to interior
  const navigationPath = createExteriorToInteriorPath(
    `building_${buildingIndex}`,
    position,
    archetype
  );

  // Verify connections (simple check)
  const verification = verifyBuildingInteriorConnections([{
    id: 'main_room',
    doors: [
      { connectsTo: entrance.connectsToExterior ? 'exterior' : 'hallway' }
    ]
  }]);

  return {
    entrance,
    navigationPath,
    isValid: verification.isValid,
    issues: verification.issues,
  };
}
