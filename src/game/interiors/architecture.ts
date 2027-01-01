// BAYSIDE ISLAND - Photorealistic Building Interiors
// Core architecture types, standards, and interior generation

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

// ============================================================
// MATERIAL STANDARDS - PBR Physically-Based Rendering
// ============================================================

export const MATERIAL_STANDARDS = {
  floor: {
    hardwood: { roughness: 0.3, metalness: 0.0 },
    concrete: { roughness: 0.4, metalness: 0.0 },
    tile: { roughness: 0.5, metalness: 0.0 },
    carpet: { roughness: 0.7, metalness: 0.0 },
    marble: { roughness: 0.2, metalness: 0.0 },
  },
  wall: {
    plaster: { roughness: 0.7, metalness: 0.1 },
    paneling: { roughness: 0.6, metalness: 0.15 },
    brick: { roughness: 0.8, metalness: 0.2 },
    stone: { roughness: 0.6, metalness: 0.15 },
    wallpaper: { roughness: 0.5, metalness: 0.0 },
    tile: { roughness: 0.5, metalness: 0.0 },
    concrete: { roughness: 0.4, metalness: 0.0 },
  },
  ceiling: {
    plaster: { roughness: 0.8, metalness: 0.0 },
    tile: { roughness: 0.7, metalness: 0.0 },
    gypsum: { roughness: 0.85, metalness: 0.0 },
    concrete: { roughness: 0.4, metalness: 0.0 },
  },
};

// ============================================================
// LIGHTING STANDARDS
// ============================================================

export const LIGHTING_STANDARDS = {
  ambient: 0.25,
  naturalLightIntensity: 1.0,
  artificialLight: {
    ceilingLight: {
      brightness: 1.5,
      colorTemperature: 4000,
      type: 'surface' as 'surface' | 'point' | 'directional',
    },
    tableLight: {
      brightness: 2.0,
      colorTemperature: 2700,
      type: 'point',
    },
    wallSconce: {
      brightness: 1.0,
      colorTemperature: 3000,
      type: 'point',
    },
  },
  areaLights: {
    kitchen: 2.2,
    bathroom: 1.9,
    living: 1.6,
    bedroom: 1.3,
    shop: 2.5,
    office: 1.8,
  },
};

// ============================================================
// BUILDING DATA INTERFACES
// ============================================================

export interface WindowDef {
  id: string;
  position: [x: number, y: number, z: number];
  size: [width: number, height: number];
  heightFromFloor: number;
}

export interface DoorDef {
  id: string;
  name: string;
  position: [x: number, y: number, z: number];
  size: [width: number, height: number];
  direction: 'north' | 'south' | 'east' | 'west';
  connectsTo: string; // room ID or 'exterior'
}

export interface FixtureDef {
  id: string;
  name: string;
  type: 'appliance' | 'furniture' | 'decoration' | 'lighting';
  position: [x: number, y: number, z: number];
  size: [width: number, height: number, depth: number];
  rotation: number;
}

export interface RoomDef {
  id: string;
  name: string;
  type: 'living' | 'bedroom' | 'bathroom' | 'kitchen' | 'hallway' | 'office' | 'reception' | 'meeting' | 'shop_floor' | 'checkout' | 'storage' | 'back_office' | 'staff_area' | 'workshop' | 'warehouse' | 'equipment' | 'other';
  area: number;
  dimensions: [width: number, depth: number];
  position: [x: number, y: number, z: number];
  size: [width: number, height: number, depth: number];
  doors: DoorDef[];
  windows: WindowDef[];
  fixtures: FixtureDef[];
  floorMaterial: keyof typeof MATERIAL_STANDARDS.floor;
  wallMaterial: keyof typeof MATERIAL_STANDARDS.wall;
  ceilingMaterial: keyof typeof MATERIAL_STANDARDS.ceiling;
}

export interface CorridorDef {
  id: string;
  name: string;
  startRoom: string;
  endRoom: string;
  path: [x: number, y: number, z: number][];
  length: number;
}

export interface StaircaseDef {
  id: string;
  name: string;
  fromRoom: string;
  toRoom: string;
  position: [x: number, y: number, z: number];
  size: [width: number, depth: number, height: number];
  direction: 'up' | 'down';
}

export interface ElevatorDef {
  id: string;
  name: string;
  position: [x: number, y: number, z: number];
  size: [width: number, depth: number, height: number];
  floors: string[];
}

export interface BuildingInterior {
  buildingId: string;
  archetype: BuildingArchetype;
  rooms: RoomDef[];
  corridors: CorridorDef[];
  staircases: StaircaseDef[];
  elevators: ElevatorDef[];
  totalArea: number;
  exteriorDimensions: [width: number, depth: number, height: number];
}

// ============================================================
// BUILDING ID GENERATION
// ============================================================

export function generateBuildingId(archetype: BuildingArchetype, index: number): string {
  return `${archetype}_${index}_building`;
}

// ============================================================
// ARCHETYPE-BASED INTERIOR GENERATION
// ============================================================

export function archetypeToInteriorDesign(
  archetype: BuildingArchetype,
  buildingIndex: number,
  position: [x: number, z: number],
  exteriorWidth: number,
  exteriorDepth: number,
  exteriorHeight: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  switch (archetype) {
    case 'boutique_hotel':
      return generateBoutiqueHotelInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    case 'neon_club':
      return generateNeonClubInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    case 'parking_garage':
      return generateParkingGarageInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    case 'deco_midrise':
      return generateDecoMidriseInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    case 'deco_lowrise':
      return generateDecoLowriseInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    case 'supercharger_lounge':
      return generateSuperchargerLoungeInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    case 'marina_clubhouse':
      return generateMarinaClubhouseInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    case 'corner_landmark':
      return generateCornerLandmarkInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    case 'neon_diner':
      return generateNeonDinerInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    case 'tropical_deco':
      return generateTropicalDecoInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    case 'streamline_moderne':
      return generateStreamlineModerneInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    case 'rooftop_lounge':
      return generateRooftopLoungeInterior(buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
    default:
      return generateGenericInterior(archetype, buildingIndex, [baseX, baseZ], exteriorWidth, exteriorDepth, exteriorHeight);
  }
}

function generateBoutiqueHotelInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const rooms: RoomDef[] = [
    // Lobby - the main entrance space
    {
      id: 'lobby',
      name: 'Lobby',
      type: 'living',
      area: 55,
      dimensions: [11, 5],
      position: [baseX + 4, 0, baseZ + 3],
      size: [11, 3.5, 5],
      doors: [
        {
          id: 'lobby_main',
          name: 'Main entrance door',
          position: [baseX + 4, 1.75, baseZ + 3],
          size: [1, 2.8],
          direction: 'south',
          connectsTo: 'exterior',
        },
        {
          id: 'lobby_to_hallway',
          name: 'Hallway door',
          position: [baseX + 4, 1.75, baseZ + 8],
          size: [1, 2.8],
          direction: 'south',
          connectsTo: 'hallway',
        },
      ],
      windows: [
        {
          id: 'lobby_window_1',
          position: [baseX + 2, 1.4, baseZ - 0.5],
          size: [2.5, 3],
          heightFromFloor: 1.4,
        },
        {
          id: 'lobby_window_2',
          position: [baseX + 8, 1.4, baseZ - 0.5],
          size: [2.5, 3],
          heightFromFloor: 1.4,
        },
      ],
      fixtures: [
        {
          id: 'front_desk',
          name: 'Front desk',
          type: 'furniture',
          position: [baseX + 4, 0.8, baseZ + 1.5],
          size: [2.5, 1, 1.5],
          rotation: 0,
        },
        {
          id: 'lobby_chandelier',
          name: 'Chandelier',
          type: 'lighting',
          position: [baseX + 4, 3.5, baseZ + 3],
          size: [1.5, 1.5, 1.5],
          rotation: 0,
        },
        {
          id: 'lobby_seating',
          name: 'Lobby seating area',
          type: 'furniture',
          position: [baseX + 1, 0.5, baseZ + 3],
          size: [3, 0.5, 2],
          rotation: 0,
        },
      ],
      floorMaterial: 'marble',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Hallway connecting rooms
    {
      id: 'hallway',
      name: 'Hallway',
      type: 'hallway',
      area: 22,
      dimensions: [3.5, 6.5],
      position: [baseX + 4, 0, baseZ + 12],
      size: [3.5, 2.8, 6.5],
      doors: [
        {
          id: 'hallway_to_lobby',
          name: 'Lobby door',
          position: [baseX + 4, 1.4, baseZ + 12],
          size: [1, 2.8],
          direction: 'north',
          connectsTo: 'lobby',
        },
        {
          id: 'hallway_to_room1',
          name: 'Room 1 door',
          position: [baseX + 1, 1.4, baseZ + 12],
          size: [1, 2.8],
          direction: 'west',
          connectsTo: 'room1',
        },
        {
          id: 'hallway_to_room2',
          name: 'Room 2 door',
          position: [baseX + 7, 1.4, baseZ + 12],
          size: [1, 2.8],
          direction: 'east',
          connectsTo: 'room2',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'hallway_lighting',
          name: 'Hallway lighting',
          type: 'lighting',
          position: [baseX + 4, 1.4, baseZ + 12],
          size: [1, 0.5, 1],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Bedrooms
    {
      id: 'room1',
      name: 'Master Bedroom',
      type: 'bedroom',
      area: 20,
      dimensions: [4.5, 4.5],
      position: [baseX + 1, 0, baseZ + 16],
      size: [4.5, 2.6, 4.5],
      doors: [
        {
          id: 'room1_to_hallway',
          name: 'Bedroom door',
          position: [baseX + 1, 1.4, baseZ + 16],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: 'hallway',
        },
      ],
      windows: [
        {
          id: 'room1_window',
          position: [baseX + 1, 1.3, baseZ + 20],
          size: [2, 2.5],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: 'bed1',
          name: 'King-size bed',
          type: 'furniture',
          position: [baseX + 1, 0.3, baseZ + 14.5],
          size: [2, 0.5, 2.2],
          rotation: 0,
        },
        {
          id: 'room1_dresser',
          name: 'Dresser',
          type: 'furniture',
          position: [baseX + 3.5, 0.8, baseZ + 16],
          size: [1.5, 0.8, 0.4],
          rotation: 0,
        },
        {
          id: 'room1_lighting',
          name: 'Bedside lighting',
          type: 'lighting',
          position: [baseX + 1, 2, baseZ + 14.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'hardwood',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    {
      id: 'room2',
      name: 'Guest Bedroom',
      type: 'bedroom',
      area: 16,
      dimensions: [4, 4],
      position: [baseX + 7, 0, baseZ + 16],
      size: [4, 2.4, 4],
      doors: [
        {
          id: 'room2_to_hallway',
          name: 'Bedroom door',
          position: [baseX + 7, 1.4, baseZ + 16],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'hallway',
        },
      ],
      windows: [
        {
          id: 'room2_window',
          position: [baseX + 7, 1.3, baseZ + 20],
          size: [2, 2.5],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: 'bed2',
          name: 'Queen-size bed',
          type: 'furniture',
          position: [baseX + 7, 0.3, baseZ + 14.5],
          size: [1.8, 0.5, 2],
          rotation: 0,
        },
        {
          id: 'room2_lighting',
          name: 'Bedside lighting',
          type: 'lighting',
          position: [baseX + 7, 2, baseZ + 14.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'hardwood',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Bathroom
    {
      id: 'bathroom',
      name: 'Bathroom',
      type: 'bathroom',
      area: 12,
      dimensions: [3.5, 3.5],
      position: [baseX + 5, 0, baseZ + 16],
      size: [3.5, 2.5, 3.5],
      doors: [
        {
          id: 'bathroom_to_hallway',
          name: 'Bathroom door',
          position: [baseX + 5, 1.4, baseZ + 16],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: 'hallway',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'vanity',
          name: 'Vanity sink',
          type: 'appliance',
          position: [baseX + 5, 0.8, baseZ + 14.5],
          size: [1.5, 0.8, 0.5],
          rotation: 0,
        },
        {
          id: 'toilet',
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 6.5, 0.8, baseZ + 14.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: 'shower',
          name: 'Shower enclosure',
          type: 'appliance',
          position: [baseX + 3.5, 0.8, baseZ + 12],
          size: [0.9, 2.2, 0.9],
          rotation: 0,
        },
        {
          id: 'bathroom_lighting',
          name: 'Bathroom lighting',
          type: 'lighting',
          position: [baseX + 5, 2, baseZ + 14.5],
          size: [1, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },

    // Kitchen
    {
      id: 'kitchen',
      name: 'Kitchen',
      type: 'kitchen',
      area: 25,
      dimensions: [5, 5],
      position: [baseX + 4, 0, baseZ + 7],
      size: [5, 2.8, 5],
      doors: [
        {
          id: 'kitchen_to_hallway',
          name: 'Kitchen door',
          position: [baseX + 4, 1.4, baseZ + 7],
          size: [1, 2.4],
          direction: 'north',
          connectsTo: 'hallway',
        },
      ],
      windows: [
        {
          id: 'kitchen_window',
          position: [baseX + 1, 1.3, baseZ + 3],
          size: [2, 2.5],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: 'kitchen_island',
          name: 'Kitchen island',
          type: 'furniture',
          position: [baseX + 4, 0.8, baseZ + 5],
          size: [2.5, 0.8, 2.5],
          rotation: 0,
        },
        {
          id: 'refrigerator',
          name: 'Refrigerator',
          type: 'appliance',
          position: [baseX + 1, 0.8, baseZ + 5.5],
          size: [0.8, 2.2, 0.6],
          rotation: 0,
        },
        {
          id: 'stove',
          name: 'Stove/cooktop',
          type: 'appliance',
          position: [baseX + 7, 0.8, baseZ + 5],
          size: [0.6, 0.8, 0.6],
          rotation: 0,
        },
        {
          id: 'kitchen_lighting',
          name: 'Kitchen lighting',
          type: 'lighting',
          position: [baseX + 4, 2.2, baseZ + 5],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: 'pendant_light',
          name: 'Pendant light over island',
          type: 'lighting',
          position: [baseX + 4, 1.5, baseZ + 5],
          size: [0.5, 1.2, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Storage
    {
      id: 'storage',
      name: 'Storage Closet',
      type: 'storage',
      area: 8,
      dimensions: [2, 4],
      position: [baseX + 9, 0, baseZ + 7],
      size: [2, 2.4, 4],
      doors: [
        {
          id: 'storage_to_kitchen',
          name: 'Storage door',
          position: [baseX + 9, 1.4, baseZ + 7],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'kitchen',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'storage_shelving',
          name: 'Shelving units',
          type: 'furniture',
          position: [baseX + 9, 1.2, baseZ + 7],
          size: [1.8, 2.2, 0.3],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },
  ];

  // Corridors connecting rooms
  const corridors: CorridorDef[] = [
    {
      id: 'corridor_lobby_hallway',
      name: 'Lobby to Hallway',
      startRoom: 'lobby',
      endRoom: 'hallway',
      path: [
        [baseX + 4, 0, baseZ + 3],
        [baseX + 4, 0, baseZ + 8],
      ],
      length: 5,
    },
    {
      id: 'corridor_hallway_room1',
      name: 'Hallway to Room 1',
      startRoom: 'hallway',
      endRoom: 'room1',
      path: [
        [baseX + 1, 0, baseZ + 12],
        [baseX + 1, 0, baseZ + 16],
      ],
      length: 4,
    },
    {
      id: 'corridor_hallway_room2',
      name: 'Hallway to Room 2',
      startRoom: 'hallway',
      endRoom: 'room2',
      path: [
        [baseX + 7, 0, baseZ + 12],
        [baseX + 7, 0, baseZ + 16],
      ],
      length: 4,
    },
    {
      id: 'corridor_hallway_bathroom',
      name: 'Hallway to Bathroom',
      startRoom: 'hallway',
      endRoom: 'bathroom',
      path: [
        [baseX + 5, 0, baseZ + 12],
        [baseX + 5, 0, baseZ + 16],
      ],
      length: 4,
    },
    {
      id: 'corridor_hallway_kitchen',
      name: 'Hallway to Kitchen',
      startRoom: 'hallway',
      endRoom: 'kitchen',
      path: [
        [baseX + 4, 0, baseZ + 12],
        [baseX + 4, 0, baseZ + 7],
      ],
      length: 5,
    },
    {
      id: 'corridor_hallway_storage',
      name: 'Hallway to Storage',
      startRoom: 'hallway',
      endRoom: 'storage',
      path: [
        [baseX + 4, 0, baseZ + 12],
        [baseX + 9, 0, baseZ + 7],
      ],
      length: 6.4,
    },
  ];

  // No staircases in single-story boutique hotel
  const staircases: StaircaseDef[] = [];

  // No elevators in this size building
  const elevators: ElevatorDef[] = [];

  return {
    buildingId: `boutique_hotel_${buildingIndex}_building`,
    archetype: 'boutique_hotel',
    rooms,
    corridors,
    staircases,
    elevators,
    totalArea: 193,
    exteriorDimensions: [width, depth, height],
  };
}

// Neon Club Interior
function generateNeonClubInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const rooms: RoomDef[] = [
    // Main dance floor area
    {
      id: 'dance_floor',
      name: 'Dance Floor',
      type: 'living',
      area: 80,
      dimensions: [10, 8],
      position: [baseX + 4, 0, baseZ + 4],
      size: [10, 3, 8],
      doors: [
        {
          id: 'dance_to_bar',
          name: 'Bar entrance',
          position: [baseX + 4, 1.5, baseZ + 9],
          size: [1, 2.4],
          direction: 'north',
          connectsTo: 'bar',
        },
      ],
      windows: [
        {
          id: 'dance_window_1',
          position: [baseX + 1, 1.5, baseZ - 0.5],
          size: [3, 3],
          heightFromFloor: 1.5,
        },
        {
          id: 'dance_window_2',
          position: [baseX + 9, 1.5, baseZ - 0.5],
          size: [3, 3],
          heightFromFloor: 1.5,
        },
      ],
      fixtures: [
        {
          id: 'neon_sign',
          name: 'Neon sign',
          type: 'decoration',
          position: [baseX + 4, 3, baseZ + 4],
          size: [4, 1, 1],
          rotation: 0,
        },
        {
          id: 'dance_lighting',
          name: 'Dance floor lighting',
          type: 'lighting',
          position: [baseX + 4, 1.8, baseZ + 4],
          size: [1, 0.5, 1],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Bar area
    {
      id: 'bar',
      name: 'Bar',
      type: 'living',
      area: 25,
      dimensions: [6, 4.2],
      position: [baseX + 4, 0, baseZ + 11],
      size: [6, 2.8, 4.2],
      doors: [
        {
          id: 'bar_to_dance',
          name: 'Dance floor entrance',
          position: [baseX + 4, 1.5, baseZ + 11],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: 'dance_floor',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'bar_counter',
          name: 'Bar counter',
          type: 'furniture',
          position: [baseX + 4, 0.8, baseZ + 10],
          size: [5, 0.8, 1.5],
          rotation: 0,
        },
        {
          id: 'bar_stools',
          name: 'Bar stools',
          type: 'furniture',
          position: [baseX + 4, 0.5, baseZ + 10.5],
          size: [5, 0.5, 0.5],
          rotation: 0,
        },
        {
          id: 'bar_lighting',
          name: 'Bar lighting',
          type: 'lighting',
          position: [baseX + 4, 1.8, baseZ + 10],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: 'neon_bar',
          name: 'Neon bar accents',
          type: 'decoration',
          position: [baseX + 4, 2.5, baseZ + 10],
          size: [2, 0.5, 0.3],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // VIP lounge area
    {
      id: 'vip_lounge',
      name: 'VIP Lounge',
      type: 'living',
      area: 30,
      dimensions: [6, 5],
      position: [baseX + 1, 0, baseZ + 14],
      size: [6, 2.8, 5],
      doors: [
        {
          id: 'vip_to_bar',
          name: 'Bar entrance',
          position: [baseX + 1, 1.5, baseZ + 14],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'bar',
        },
      ],
      windows: [
        {
          id: 'vip_window',
          position: [baseX + 1, 1.5, baseZ + 17.5],
          size: [2, 2.5],
          heightFromFloor: 1.5,
        },
      ],
      fixtures: [
        {
          id: 'vip_table',
          name: 'VIP table',
          type: 'furniture',
          position: [baseX + 1, 0.8, baseZ + 13],
          size: [2, 0.8, 2],
          rotation: 0,
        },
        {
          id: 'vip_lighting',
          name: 'VIP lighting',
          type: 'lighting',
          position: [baseX + 1, 1.8, baseZ + 13],
          size: [1, 0.5, 1],
          rotation: 0,
        },
      ],
      floorMaterial: 'hardwood',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Restroom
    {
      id: 'restroom',
      name: 'Restroom',
      type: 'bathroom',
      area: 15,
      dimensions: [4.5, 3.3],
      position: [baseX + 7, 0, baseZ + 14],
      size: [4.5, 2.5, 3.3],
      doors: [
        {
          id: 'restroom_to_vip',
          name: 'Restroom door',
          position: [baseX + 7, 1.4, baseZ + 14],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: 'vip_lounge',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'restroom_sink',
          name: 'Vanity sink',
          type: 'appliance',
          position: [baseX + 7, 0.8, baseZ + 12.5],
          size: [1, 0.6, 0.4],
          rotation: 0,
        },
        {
          id: 'restroom_toilet',
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 8.5, 0.8, baseZ + 12.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: 'restroom_lighting',
          name: 'Restroom lighting',
          type: 'lighting',
          position: [baseX + 7, 1.8, baseZ + 12.5],
          size: [1, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },

    // Coat check / storage
    {
      id: 'coat_check',
      name: 'Coat Check',
      type: 'storage',
      area: 6,
      dimensions: [2, 3],
      position: [baseX + 9, 0, baseZ + 11],
      size: [2, 2.2, 3],
      doors: [
        {
          id: 'coat_to_bar',
          name: 'Coat check door',
          position: [baseX + 9, 1.4, baseZ + 11],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'bar',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'coat_rack',
          name: 'Coat rack',
          type: 'furniture',
          position: [baseX + 9, 1, baseZ + 11],
          size: [1.8, 2, 0.3],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },
  ];

  // Corridors
  const corridors: CorridorDef[] = [
    {
      id: 'corridor_dance_bar',
      name: 'Dance Floor to Bar',
      startRoom: 'dance_floor',
      endRoom: 'bar',
      path: [
        [baseX + 4, 0, baseZ + 4],
        [baseX + 4, 0, baseZ + 11],
      ],
      length: 7,
    },
    {
      id: 'corridor_bar_vip',
      name: 'Bar to VIP Lounge',
      startRoom: 'bar',
      endRoom: 'vip_lounge',
      path: [
        [baseX + 4, 0, baseZ + 11],
        [baseX + 1, 0, baseZ + 14],
      ],
      length: 5.8,
    },
    {
      id: 'corridor_vip_restroom',
      name: 'VIP Lounge to Restroom',
      startRoom: 'vip_lounge',
      endRoom: 'restroom',
      path: [
        [baseX + 1, 0, baseZ + 14],
        [baseX + 7, 0, baseZ + 14],
      ],
      length: 6,
    },
    {
      id: 'corridor_bar_coat',
      name: 'Bar to Coat Check',
      startRoom: 'bar',
      endRoom: 'coat_check',
      path: [
        [baseX + 4, 0, baseZ + 11],
        [baseX + 9, 0, baseZ + 11],
      ],
      length: 5,
    },
  ];

  // No staircases in single-level club
  const staircases: StaircaseDef[] = [];

  // No elevators
  const elevators: ElevatorDef[] = [];

  return {
    buildingId: `neon_club_${buildingIndex}_building`,
    archetype: 'neon_club',
    rooms,
    corridors,
    staircases,
    elevators,
    totalArea: 171,
    exteriorDimensions: [width, depth, height],
  };
}

// Parking Garage Interior
function generateParkingGarageInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const rooms: RoomDef[] = [
    // Main parking level
    {
      id: 'parking_level',
      name: 'Parking Level',
      type: 'warehouse',
      area: 200,
      dimensions: [20, 10],
      position: [baseX + 6, 0, baseZ + 5],
      size: [20, 3.5, 10],
      doors: [
        {
          id: 'garage_main',
          name: 'Main garage entrance',
          position: [baseX + 6, 1.75, baseZ + 5],
          size: [3, 4],
          direction: 'south',
          connectsTo: 'exterior',
        },
        {
          id: 'garage_office',
          name: 'Office door',
          position: [baseX + 1, 1.75, baseZ + 5],
          size: [1.5, 2.4],
          direction: 'west',
          connectsTo: 'office',
        },
      ],
      windows: [
        {
          id: 'garage_window_1',
          position: [baseX + 1, 1.5, baseZ - 0.5],
          size: [2, 2.5],
          heightFromFloor: 1.5,
        },
        {
          id: 'garage_window_2',
          position: [baseX + 9, 1.5, baseZ - 0.5],
          size: [2, 2.5],
          heightFromFloor: 1.5,
        },
      ],
      fixtures: [
        {
          id: 'garage_lighting',
          name: 'Garage overhead lighting',
          type: 'lighting',
          position: [baseX + 6, 4, baseZ + 5],
          size: [1, 1, 1],
          rotation: 0,
        },
        {
          id: 'garage_signage',
          name: 'Directional signage',
          type: 'decoration',
          position: [baseX + 1, 2, baseZ + 5],
          size: [1, 0.5, 0.3],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'concrete',
      ceilingMaterial: 'concrete', // using concrete as ceiling since this is a garage
    },

    // Office
    {
      id: 'office',
      name: 'Office',
      type: 'office',
      area: 12,
      dimensions: [4, 3],
      position: [baseX + 1, 0, baseZ + 5],
      size: [4, 2.5, 3],
      doors: [
        {
          id: 'office_to_garage',
          name: 'Office door',
          position: [baseX + 1, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'parking_level',
        },
      ],
      windows: [
        {
          id: 'office_window',
          position: [baseX + 1, 1.3, baseZ + 7],
          size: [1.5, 2],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: 'office_desk',
          name: 'Desk',
          type: 'furniture',
          position: [baseX + 1, 0.8, baseZ + 4.5],
          size: [1.5, 0.8, 1.5],
          rotation: 0,
        },
        {
          id: 'office_chair',
          name: 'Chair',
          type: 'furniture',
          position: [baseX + 1, 0.5, baseZ + 4.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
        {
          id: 'office_lighting',
          name: 'Office lighting',
          type: 'lighting',
          position: [baseX + 1, 1.5, baseZ + 4.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Restroom
    {
      id: 'restroom',
      name: 'Restroom',
      type: 'bathroom',
      area: 8,
      dimensions: [3.5, 2.3],
      position: [baseX + 7, 0, baseZ + 5],
      size: [3.5, 2.2, 2.3],
      doors: [
        {
          id: 'restroom_to_office',
          name: 'Restroom door',
          position: [baseX + 7, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: 'office',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'restroom_sink',
          name: 'Sink',
          type: 'appliance',
          position: [baseX + 7, 0.7, baseZ + 4.5],
          size: [0.8, 0.5, 0.4],
          rotation: 0,
        },
        {
          id: 'restroom_toilet',
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 8, 0.7, baseZ + 4.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: 'restroom_lighting',
          name: 'Restroom lighting',
          type: 'lighting',
          position: [baseX + 7, 1.5, baseZ + 4.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },
  ];

  // Corridors
  const corridors: CorridorDef[] = [
    {
      id: 'corridor_office_garage',
      name: 'Office to Parking Level',
      startRoom: 'office',
      endRoom: 'parking_level',
      path: [
        [baseX + 1, 0, baseZ + 5],
        [baseX + 6, 0, baseZ + 5],
      ],
      length: 5,
    },
    {
      id: 'corridor_garage_restroom',
      name: 'Parking Level to Restroom',
      startRoom: 'parking_level',
      endRoom: 'restroom',
      path: [
        [baseX + 6, 0, baseZ + 5],
        [baseX + 7, 0, baseZ + 5],
      ],
      length: 1,
    },
  ];

  // No staircases in single-story garage (though multi-level would have them)
  const staircases: StaircaseDef[] = [];

  // No elevators in this implementation
  const elevators: ElevatorDef[] = [];

  return {
    buildingId: `parking_garage_${buildingIndex}_building`,
    archetype: 'parking_garage',
    rooms,
    corridors,
    staircases,
    elevators,
    totalArea: 225,
    exteriorDimensions: [width, depth, height],
  };
}

// Deco Midrise Interior (Art Deco style mid-rise)
function generateDecoMidriseInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const floors = Math.max(1, Math.floor(height / 3.5)); // Approximate floors

  const rooms: RoomDef[] = [];

  // Generate one set of rooms per floor (simplified for midrise)
  for (let f = 0; f < Math.min(floors, 4); f++) {
    const floorY = f * 3.5;

    // Living room per floor
    rooms.push({
      id: `living_${f}`,
      name: `Living Room ${f + 1}`,
      type: 'living',
      area: 25,
      dimensions: [5, 5],
      position: [baseX + 3, floorY, baseZ + 6],
      size: [5, 3, 5],
      doors: [
        {
          id: `living_hall_${f}`,
          name: 'Living room door',
          position: [baseX + 3, 1.5, baseZ + 6],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: `hallway_${f}`,
        },
      ],
      windows: [
        {
          id: `living_window_${f}`,
          position: [baseX + 1, 1.3, baseZ + 8.5],
          size: [2, 2.5],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: `living_lighting_${f}`,
          name: 'Living room lighting',
          type: 'lighting',
          position: [baseX + 3, 1.8, baseZ + 6],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: `living_lamp_${f}`,
          name: 'Floor lamp',
          type: 'furniture',
          position: [baseX + 1, 0.8, baseZ + 6],
          size: [0.5, 1.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'hardwood',
      wallMaterial: 'paneling',
      ceilingMaterial: 'plaster',
    });

    // Bedroom per floor
    rooms.push({
      id: `bedroom_${f}`,
      name: `Bedroom ${f + 1}`,
      type: 'bedroom',
      area: 16,
      dimensions: [4.5, 3.5],
      position: [baseX + 7, floorY, baseZ + 2],
      size: [4.5, 2.4, 3.5],
      doors: [
        {
          id: `bedroom_hall_${f}`,
          name: 'Bedroom door',
          position: [baseX + 7, 1.5, baseZ + 2],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: `hallway_${f}`,
        },
      ],
      windows: [
        {
          id: `bedroom_window_${f}`,
          position: [baseX + 7, 1.3, baseZ + 4],
          size: [2, 2.5],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: `bedroom_bed_${f}`,
          name: 'Bed',
          type: 'furniture',
          position: [baseX + 7, 0.3, baseZ + 3.5],
          size: [2, 0.5, 2.2],
          rotation: 0,
        },
        {
          id: `bedroom_lighting_${f}`,
          name: 'Bedroom lighting',
          type: 'lighting',
          position: [baseX + 7, 1.8, baseZ + 3.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'hardwood',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    });

    // Bathroom per floor
    rooms.push({
      id: `bathroom_${f}`,
      name: `Bathroom ${f + 1}`,
      type: 'bathroom',
      area: 10,
      dimensions: [3.5, 2.8],
      position: [baseX + 3, floorY, baseZ + 9],
      size: [3.5, 2.3, 2.8],
      doors: [
        {
          id: `bathroom_hall_${f}`,
          name: 'Bathroom door',
          position: [baseX + 3, 1.5, baseZ + 9],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: `hallway_${f}`,
        },
      ],
      windows: [],
      fixtures: [
        {
          id: `bathroom_sink_${f}`,
          name: 'Vanity sink',
          type: 'appliance',
          position: [baseX + 3, 0.8, baseZ + 8.5],
          size: [0.8, 0.5, 0.4],
          rotation: 0,
        },
        {
          id: `bathroom_toilet_${f}`,
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 4.5, 0.8, baseZ + 8.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: `bathroom_lighting_${f}`,
          name: 'Bathroom lighting',
          type: 'lighting',
          position: [baseX + 3, 1.5, baseZ + 8.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    });

    // Hallway per floor
    rooms.push({
      id: `hallway_${f}`,
      name: `Hallway ${f + 1}`,
      type: 'hallway',
      area: 15,
      dimensions: [3, 5],
      position: [baseX + 5, floorY, baseZ + 5],
      size: [3, 2.6, 5],
      doors: [
        {
          id: `hallway_living_${f}`,
          name: 'Hallway to living',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'north',
          connectsTo: `living_${f}`,
        },
        {
          id: `hallway_bedroom_${f}`,
          name: 'Hallway to bedroom',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: `bedroom_${f}`,
        },
        {
          id: `hallway_bathroom_${f}`,
          name: 'Hallway to bathroom',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: `bathroom_${f}`,
        },
      ],
      windows: [],
      fixtures: [
        {
          id: `hallway_lighting_${f}`,
          name: 'Hallway lighting',
          type: 'lighting',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 0.5, 1],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    });
  }

  // Corridors connecting floors via staircases
  const corridors: CorridorDef[] = [];
  const staircases: StaircaseDef[] = [];

  for (let f = 0; f < Math.min(floors - 1, 3); f++) {
    corridors.push({
      id: `corridor_stair_${f}`,
      name: 'Stairwell corridor',
      startRoom: `hallway_${f}`,
      endRoom: `hallway_${f + 1}`,
      path: [
        [baseX + 5, 0, baseZ + 5],
        [baseX + 5, -3.5, baseZ + 5],
      ],
      length: 3.5,
    });

    staircases.push({
      id: `stair_${f}`,
      name: `Staircase ${f + 1}`,
      fromRoom: `hallway_${f}`,
      toRoom: `hallway_${f + 1}`,
      position: [baseX + 5, -1.75, baseZ + 5],
      size: [1.5, 3, 3.5],
      direction: 'up',
    });
  }

  const totalArea = 200 + floors * 50;

  return {
    buildingId: `deco_midrise_${buildingIndex}_building`,
    archetype: 'deco_midrise',
    rooms,
    corridors,
    staircases,
    elevators: [],
    totalArea,
    exteriorDimensions: [width, depth, height],
  };
}

// Deco Lowrise Interior (Art Deco style low-rise)
function generateDecoLowriseInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const rooms: RoomDef[] = [
    // Main living area
    {
      id: 'living',
      name: 'Living Room',
      type: 'living',
      area: 30,
      dimensions: [6, 5],
      position: [baseX + 3, 0, baseZ + 4],
      size: [6, 3, 5],
      doors: [
        {
          id: 'living_to_hallway',
          name: 'Living room door',
          position: [baseX + 3, 1.5, baseZ + 4],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: 'hallway',
        },
      ],
      windows: [
        {
          id: 'living_window_1',
          position: [baseX + 1, 1.3, baseZ - 0.5],
          size: [2.5, 3],
          heightFromFloor: 1.3,
        },
        {
          id: 'living_window_2',
          position: [baseX + 5, 1.3, baseZ - 0.5],
          size: [2.5, 3],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: 'living_lighting',
          name: 'Living room lighting',
          type: 'lighting',
          position: [baseX + 3, 1.8, baseZ + 4],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: 'living_lamp',
          name: 'Art Deco floor lamp',
          type: 'furniture',
          position: [baseX + 1, 0.8, baseZ + 4],
          size: [0.5, 1.8, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'hardwood',
      wallMaterial: 'paneling',
      ceilingMaterial: 'plaster',
    },

    // Hallway
    {
      id: 'hallway',
      name: 'Hallway',
      type: 'hallway',
      area: 12,
      dimensions: [3, 4],
      position: [baseX + 5, 0, baseZ + 5],
      size: [3, 2.6, 4],
      doors: [
        {
          id: 'hallway_to_living',
          name: 'Hallway to living',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'north',
          connectsTo: 'living',
        },
        {
          id: 'hallway_to_bedroom',
          name: 'Hallway to bedroom',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: 'bedroom',
        },
        {
          id: 'hallway_to_bathroom',
          name: 'Hallway to bathroom',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'bathroom',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'hallway_lighting',
          name: 'Hallway lighting',
          type: 'lighting',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 0.5, 1],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Bedroom
    {
      id: 'bedroom',
      name: 'Bedroom',
      type: 'bedroom',
      area: 14,
      dimensions: [4, 3.5],
      position: [baseX + 7, 0, baseZ + 2],
      size: [4, 2.4, 3.5],
      doors: [
        {
          id: 'bedroom_to_hallway',
          name: 'Bedroom door',
          position: [baseX + 7, 1.4, baseZ + 2],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'hallway',
        },
      ],
      windows: [
        {
          id: 'bedroom_window',
          position: [baseX + 7, 1.3, baseZ + 4],
          size: [2, 2.5],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: 'bedroom_bed',
          name: 'Bed',
          type: 'furniture',
          position: [baseX + 7, 0.3, baseZ + 3],
          size: [2, 0.5, 2.2],
          rotation: 0,
        },
        {
          id: 'bedroom_lighting',
          name: 'Bedroom lighting',
          type: 'lighting',
          position: [baseX + 7, 1.8, baseZ + 3],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'hardwood',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Bathroom
    {
      id: 'bathroom',
      name: 'Bathroom',
      type: 'bathroom',
      area: 10,
      dimensions: [3.5, 2.8],
      position: [baseX + 3, 0, baseZ + 8],
      size: [3.5, 2.3, 2.8],
      doors: [
        {
          id: 'bathroom_to_hallway',
          name: 'Bathroom door',
          position: [baseX + 3, 1.4, baseZ + 8],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: 'hallway',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'bathroom_sink',
          name: 'Vanity sink',
          type: 'appliance',
          position: [baseX + 3, 0.8, baseZ + 7.5],
          size: [0.8, 0.5, 0.4],
          rotation: 0,
        },
        {
          id: 'bathroom_toilet',
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 4.5, 0.8, baseZ + 7.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: 'bathroom_lighting',
          name: 'Bathroom lighting',
          type: 'lighting',
          position: [baseX + 3, 1.5, baseZ + 7.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },
  ];

  // Corridors
  const corridors: CorridorDef[] = [
    {
      id: 'corridor_living_hallway',
      name: 'Living to Hallway',
      startRoom: 'living',
      endRoom: 'hallway',
      path: [
        [baseX + 3, 0, baseZ + 4],
        [baseX + 5, 0, baseZ + 5],
      ],
      length: 3.6,
    },
    {
      id: 'corridor_hallway_bedroom',
      name: 'Hallway to Bedroom',
      startRoom: 'hallway',
      endRoom: 'bedroom',
      path: [
        [baseX + 5, 0, baseZ + 5],
        [baseX + 7, 0, baseZ + 2],
      ],
      length: 3.8,
    },
    {
      id: 'corridor_hallway_bathroom',
      name: 'Hallway to Bathroom',
      startRoom: 'hallway',
      endRoom: 'bathroom',
      path: [
        [baseX + 5, 0, baseZ + 5],
        [baseX + 3, 0, baseZ + 8],
      ],
      length: 3,
    },
  ];

  // No stairs in lowrise (single story)
  const staircases: StaircaseDef[] = [];

  return {
    buildingId: `deco_lowrise_${buildingIndex}_building`,
    archetype: 'deco_lowrise',
    rooms,
    corridors,
    staircases,
    elevators: [],
    totalArea: 66,
    exteriorDimensions: [width, depth, height],
  };
}

// Supercharger Lounge Interior
function generateSuperchargerLoungeInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const rooms: RoomDef[] = [
    // Charging area
    {
      id: 'charging_area',
      name: 'Charging Area',
      type: 'living',
      area: 40,
      dimensions: [8, 5],
      position: [baseX + 3, 0, baseZ + 3],
      size: [8, 2.8, 5],
      doors: [
        {
          id: 'charging_to_exterior',
          name: 'Exterior entrance',
          position: [baseX + 3, 1.75, baseZ + 3],
          size: [1, 2.8],
          direction: 'south',
          connectsTo: 'exterior',
        },
      ],
      windows: [
        {
          id: 'charging_window_1',
          position: [baseX + 1, 1.5, baseZ - 0.5],
          size: [2, 2.5],
          heightFromFloor: 1.5,
        },
        {
          id: 'charging_window_2',
          position: [baseX + 7, 1.5, baseZ - 0.5],
          size: [2, 2.5],
          heightFromFloor: 1.5,
        },
      ],
      fixtures: [
        {
          id: 'charging_lighting',
          name: 'Charging area lighting',
          type: 'lighting',
          position: [baseX + 3, 1.5, baseZ + 3],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: 'charging_station',
          name: 'Supercharger station',
          type: 'appliance',
          position: [baseX + 3, 0.8, baseZ + 3.5],
          size: [2, 1, 2],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Lounge seating
    {
      id: 'lounge',
      name: 'Lounge Area',
      type: 'living',
      area: 30,
      dimensions: [6, 5],
      position: [baseX + 2, 0, baseZ + 9],
      size: [6, 2.8, 5],
      doors: [
        {
          id: 'lounge_to_charging',
          name: 'Charging area entrance',
          position: [baseX + 2, 1.5, baseZ + 9],
          size: [1, 2.4],
          direction: 'north',
          connectsTo: 'charging_area',
        },
      ],
      windows: [
        {
          id: 'lounge_window',
          position: [baseX + 2, 1.5, baseZ + 11.5],
          size: [2, 2.5],
          heightFromFloor: 1.5,
        },
      ],
      fixtures: [
        {
          id: 'lounge_seating',
          name: 'Lounge seating',
          type: 'furniture',
          position: [baseX + 2, 0.5, baseZ + 9],
          size: [3, 0.5, 2],
          rotation: 0,
        },
        {
          id: 'lounge_lighting',
          name: 'Lounge lighting',
          type: 'lighting',
          position: [baseX + 2, 1.8, baseZ + 9],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: 'charging_display',
          name: 'Charging status display',
          type: 'decoration',
          position: [baseX + 3, 2, baseZ + 3.5],
          size: [1, 0.5, 0.3],
          rotation: 0,
        },
      ],
      floorMaterial: 'carpet',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Restroom
    {
      id: 'restroom',
      name: 'Restroom',
      type: 'bathroom',
      area: 12,
      dimensions: [4, 3],
      position: [baseX + 8, 0, baseZ + 5],
      size: [4, 2.3, 3],
      doors: [
        {
          id: 'restroom_to_lounge',
          name: 'Restroom door',
          position: [baseX + 8, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: 'lounge',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'restroom_sink',
          name: 'Sink',
          type: 'appliance',
          position: [baseX + 8, 0.7, baseZ + 4.5],
          size: [0.8, 0.5, 0.4],
          rotation: 0,
        },
        {
          id: 'restroom_toilet',
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 9, 0.7, baseZ + 4.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: 'restroom_lighting',
          name: 'Restroom lighting',
          type: 'lighting',
          position: [baseX + 8, 1.5, baseZ + 4.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },
  ];

  // Corridors
  const corridors: CorridorDef[] = [
    {
      id: 'corridor_charging_lounge',
      name: 'Charging Area to Lounge',
      startRoom: 'charging_area',
      endRoom: 'lounge',
      path: [
        [baseX + 3, 0, baseZ + 3],
        [baseX + 3, 0, baseZ + 9],
      ],
      length: 6,
    },
    {
      id: 'corridor_lounge_restroom',
      name: 'Lounge to Restroom',
      startRoom: 'lounge',
      endRoom: 'restroom',
      path: [
        [baseX + 2, 0, baseZ + 9],
        [baseX + 8, 0, baseZ + 5],
      ],
      length: 5.7,
    },
  ];

  // No staircases in single-level lounge
  const staircases: StaircaseDef[] = [];

  // No elevators
  const elevators: ElevatorDef[] = [];

  return {
    buildingId: `supercharger_lounge_${buildingIndex}_building`,
    archetype: 'supercharger_lounge',
    rooms,
    corridors,
    staircases,
    elevators,
    totalArea: 82,
    exteriorDimensions: [width, depth, height],
  };
}

// Marina Clubhouse Interior
function generateMarinaClubhouseInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const rooms: RoomDef[] = [
    // Main lounge area
    {
      id: 'lounge',
      name: 'Club Lounge',
      type: 'living',
      area: 35,
      dimensions: [7, 5],
      position: [baseX + 3, 0, baseZ + 3],
      size: [7, 3, 5],
      doors: [
        {
          id: 'lounge_to_exterior',
          name: 'Main entrance',
          position: [baseX + 3, 1.75, baseZ + 3],
          size: [1, 2.8],
          direction: 'south',
          connectsTo: 'exterior',
        },
      ],
      windows: [
        {
          id: 'lounge_window_1',
          position: [baseX + 1, 1.5, baseZ - 0.5],
          size: [2.5, 3],
          heightFromFloor: 1.5,
        },
        {
          id: 'lounge_window_2',
          position: [baseX + 5, 1.5, baseZ - 0.5],
          size: [2.5, 3],
          heightFromFloor: 1.5,
        },
      ],
      fixtures: [
        {
          id: 'lounge_lighting',
          name: 'Lounge lighting',
          type: 'lighting',
          position: [baseX + 3, 1.8, baseZ + 3],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: 'lounge_fireplace',
          name: 'Stone fireplace',
          type: 'furniture',
          position: [baseX + 3, 0.8, baseZ + 3],
          size: [1.5, 0.6, 1.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'hardwood',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Bar area
    {
      id: 'bar',
      name: 'Bar',
      type: 'living',
      area: 18,
      dimensions: [5, 3.6],
      position: [baseX + 1, 0, baseZ + 7],
      size: [5, 2.8, 3.6],
      doors: [
        {
          id: 'bar_to_lounge',
          name: 'Bar entrance',
          position: [baseX + 1, 1.5, baseZ + 7],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'lounge',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'bar_counter',
          name: 'Bar counter',
          type: 'furniture',
          position: [baseX + 1, 0.8, baseZ + 6.5],
          size: [4, 0.8, 1.5],
          rotation: 0,
        },
        {
          id: 'bar_stools',
          name: 'Bar stools',
          type: 'furniture',
          position: [baseX + 1, 0.5, baseZ + 6.8],
          size: [4, 0.5, 0.5],
          rotation: 0,
        },
        {
          id: 'bar_lighting',
          name: 'Bar lighting',
          type: 'lighting',
          position: [baseX + 1, 1.8, baseZ + 6.5],
          size: [1, 0.5, 1],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Restroom
    {
      id: 'restroom',
      name: 'Restroom',
      type: 'bathroom',
      area: 10,
      dimensions: [3.5, 2.8],
      position: [baseX + 7, 0, baseZ + 5],
      size: [3.5, 2.3, 2.8],
      doors: [
        {
          id: 'restroom_to_bar',
          name: 'Restroom door',
          position: [baseX + 7, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: 'bar',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'restroom_sink',
          name: 'Sink',
          type: 'appliance',
          position: [baseX + 7, 0.8, baseZ + 4.5],
          size: [0.8, 0.5, 0.4],
          rotation: 0,
        },
        {
          id: 'restroom_toilet',
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 8, 0.8, baseZ + 4.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: 'restroom_lighting',
          name: 'Restroom lighting',
          type: 'lighting',
          position: [baseX + 7, 1.5, baseZ + 4.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },

    // Storage
    {
      id: 'storage',
      name: 'Storage',
      type: 'storage',
      area: 6,
      dimensions: [2, 3],
      position: [baseX + 9, 0, baseZ + 5],
      size: [2, 2.2, 3],
      doors: [
        {
          id: 'storage_to_bar',
          name: 'Storage door',
          position: [baseX + 9, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'bar',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'storage_shelving',
          name: 'Shelving',
          type: 'furniture',
          position: [baseX + 9, 1, baseZ + 5],
          size: [1.8, 2, 0.3],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },
  ];

  // Corridors
  const corridors: CorridorDef[] = [
    {
      id: 'corridor_lounge_bar',
      name: 'Lounge to Bar',
      startRoom: 'lounge',
      endRoom: 'bar',
      path: [
        [baseX + 3, 0, baseZ + 3],
        [baseX + 1, 0, baseZ + 7],
      ],
      length: 5.1,
    },
    {
      id: 'corridor_bar_restroom',
      name: 'Bar to Restroom',
      startRoom: 'bar',
      endRoom: 'restroom',
      path: [
        [baseX + 1, 0, baseZ + 7],
        [baseX + 7, 0, baseZ + 5],
      ],
      length: 5.7,
    },
    {
      id: 'corridor_restroom_storage',
      name: 'Restroom to Storage',
      startRoom: 'restroom',
      endRoom: 'storage',
      path: [
        [baseX + 7, 0, baseZ + 5],
        [baseX + 9, 0, baseZ + 5],
      ],
      length: 2,
    },
  ];

  // No staircases in single-level clubhouse
  const staircases: StaircaseDef[] = [];

  // No elevators
  const elevators: ElevatorDef[] = [];

  return {
    buildingId: `marina_clubhouse_${buildingIndex}_building`,
    archetype: 'marina_clubhouse',
    rooms,
    corridors,
    staircases,
    elevators,
    totalArea: 69,
    exteriorDimensions: [width, depth, height],
  };
}

// Corner Landmark Interior
function generateCornerLandmarkInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const rooms: RoomDef[] = [
    // Main exhibition hall
    {
      id: 'exhibition',
      name: 'Exhibition Hall',
      type: 'living',
      area: 45,
      dimensions: [9, 5],
      position: [baseX + 4, 0, baseZ + 3],
      size: [9, 3.2, 5],
      doors: [
        {
          id: 'exhibition_to_exterior',
          name: 'Main entrance',
          position: [baseX + 4, 1.8, baseZ + 3],
          size: [1.5, 2.8],
          direction: 'south',
          connectsTo: 'exterior',
        },
      ],
      windows: [
        {
          id: 'exhibition_window_1',
          position: [baseX + 1, 1.5, baseZ - 0.5],
          size: [3, 3],
          heightFromFloor: 1.5,
        },
        {
          id: 'exhibition_window_2',
          position: [baseX + 7, 1.5, baseZ - 0.5],
          size: [3, 3],
          heightFromFloor: 1.5,
        },
      ],
      fixtures: [
        {
          id: 'exhibition_lighting',
          name: 'Exhibition lighting',
          type: 'lighting',
          position: [baseX + 4, 1.8, baseZ + 3],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: 'exhibition_plinth',
          name: 'Display plinth',
          type: 'furniture',
          position: [baseX + 4, 0.5, baseZ + 3],
          size: [1, 0.3, 1],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'brick',
      ceilingMaterial: 'plaster',
    },

    // Office / information desk
    {
      id: 'office',
      name: 'Information Desk',
      type: 'office',
      area: 12,
      dimensions: [4, 3],
      position: [baseX + 9, 0, baseZ + 3],
      size: [4, 2.5, 3],
      doors: [
        {
          id: 'office_to_exhibition',
          name: 'Office door',
          position: [baseX + 9, 1.4, baseZ + 3],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: 'exhibition',
        },
      ],
      windows: [
        {
          id: 'office_window',
          position: [baseX + 9, 1.3, baseZ + 5],
          size: [1.5, 2],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: 'office_desk',
          name: 'Desk',
          type: 'furniture',
          position: [baseX + 9, 0.8, baseZ + 2.5],
          size: [1.5, 0.8, 1.5],
          rotation: 0,
        },
        {
          id: 'office_lighting',
          name: 'Office lighting',
          type: 'lighting',
          position: [baseX + 9, 1.5, baseZ + 2.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Restroom
    {
      id: 'restroom',
      name: 'Restroom',
      type: 'bathroom',
      area: 10,
      dimensions: [3.5, 2.8],
      position: [baseX + 5, 0, baseZ + 7],
      size: [3.5, 2.3, 2.8],
      doors: [
        {
          id: 'restroom_to_office',
          name: 'Restroom door',
          position: [baseX + 5, 1.4, baseZ + 7],
          size: [1, 2.4],
          direction: 'north',
          connectsTo: 'office',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'restroom_sink',
          name: 'Sink',
          type: 'appliance',
          position: [baseX + 5, 0.8, baseZ + 6.5],
          size: [0.8, 0.5, 0.4],
          rotation: 0,
        },
        {
          id: 'restroom_toilet',
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 6, 0.8, baseZ + 6.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: 'restroom_lighting',
          name: 'Restroom lighting',
          type: 'lighting',
          position: [baseX + 5, 1.5, baseZ + 6.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },

    // Storage
    {
      id: 'storage',
      name: 'Storage',
      type: 'storage',
      area: 8,
      dimensions: [2, 4],
      position: [baseX + 3, 0, baseZ + 9],
      size: [2, 2.4, 4],
      doors: [
        {
          id: 'storage_to_exhibition',
          name: 'Storage door',
          position: [baseX + 3, 1.4, baseZ + 9],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: 'exhibition',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'storage_shelving',
          name: 'Shelving units',
          type: 'furniture',
          position: [baseX + 3, 1.2, baseZ + 9],
          size: [1.8, 2, 0.3],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },
  ];

  // Corridors
  const corridors: CorridorDef[] = [
    {
      id: 'corridor_exhibition_office',
      name: 'Exhibition to Office',
      startRoom: 'exhibition',
      endRoom: 'office',
      path: [
        [baseX + 4, 0, baseZ + 3],
        [baseX + 9, 0, baseZ + 3],
      ],
      length: 5,
    },
    {
      id: 'corridor_office_restroom',
      name: 'Office to Restroom',
      startRoom: 'office',
      endRoom: 'restroom',
      path: [
        [baseX + 9, 0, baseZ + 3],
        [baseX + 5, 0, baseZ + 7],
      ],
      length: 5.7,
    },
    {
      id: 'corridor_restroom_storage',
      name: 'Restroom to Storage',
      startRoom: 'restroom',
      endRoom: 'storage',
      path: [
        [baseX + 5, 0, baseZ + 7],
        [baseX + 3, 0, baseZ + 9],
      ],
      length: 4,
    },
  ];

  // No staircases in single-level landmark
  const staircases: StaircaseDef[] = [];

  // No elevators
  const elevators: ElevatorDef[] = [];

  return {
    buildingId: `corner_landmark_${buildingIndex}_building`,
    archetype: 'corner_landmark',
    rooms,
    corridors,
    staircases,
    elevators,
    totalArea: 75,
    exteriorDimensions: [width, depth, height],
  };
}

// Neon Diner Interior
function generateNeonDinerInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const rooms: RoomDef[] = [
    // Main dining area
    {
      id: 'dining',
      name: 'Dining Area',
      type: 'living',
      area: 50,
      dimensions: [10, 5],
      position: [baseX + 4, 0, baseZ + 3],
      size: [10, 2.8, 5],
      doors: [
        {
          id: 'dining_to_exterior',
          name: 'Main entrance',
          position: [baseX + 4, 1.75, baseZ + 3],
          size: [1, 2.8],
          direction: 'south',
          connectsTo: 'exterior',
        },
      ],
      windows: [
        {
          id: 'dining_window_1',
          position: [baseX + 1, 1.5, baseZ - 0.5],
          size: [2.5, 3],
          heightFromFloor: 1.5,
        },
        {
          id: 'dining_window_2',
          position: [baseX + 5, 1.5, baseZ - 0.5],
          size: [2.5, 3],
          heightFromFloor: 1.5,
        },
        {
          id: 'dining_window_3',
          position: [baseX + 9, 1.5, baseZ - 0.5],
          size: [2.5, 3],
          heightFromFloor: 1.5,
        },
      ],
      fixtures: [
        {
          id: 'dining_lighting',
          name: 'Dining room lighting',
          type: 'lighting',
          position: [baseX + 4, 1.8, baseZ + 3],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: 'dining_neon_sign',
          name: 'Neon sign',
          type: 'decoration',
          position: [baseX + 4, 3, baseZ + 3],
          size: [3, 1, 1],
          rotation: 0,
        },
        {
          id: 'booth_seating',
          name: 'Booth seating',
          type: 'furniture',
          position: [baseX + 4, 0.5, baseZ + 3],
          size: [5, 0.5, 1.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Kitchen
    {
      id: 'kitchen',
      name: 'Kitchen',
      type: 'kitchen',
      area: 20,
      dimensions: [5, 4],
      position: [baseX + 4, 0, baseZ + 8],
      size: [5, 2.5, 4],
      doors: [
        {
          id: 'kitchen_to_dining',
          name: 'Kitchen door',
          position: [baseX + 4, 1.5, baseZ + 8],
          size: [1, 2.4],
          direction: 'north',
          connectsTo: 'dining',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'kitchen_island',
          name: 'Kitchen island',
          type: 'furniture',
          position: [baseX + 4, 0.8, baseZ + 6],
          size: [2.5, 0.8, 2],
          rotation: 0,
        },
        {
          id: 'kitchen_stove',
          name: 'Stove',
          type: 'appliance',
          position: [baseX + 1, 0.8, baseZ + 8],
          size: [0.6, 0.8, 0.6],
          rotation: 0,
        },
        {
          id: 'kitchen_refrigerator',
          name: 'Refrigerator',
          type: 'appliance',
          position: [baseX + 7, 0.8, baseZ + 8],
          size: [0.8, 2.2, 0.6],
          rotation: 0,
        },
        {
          id: 'kitchen_lighting',
          name: 'Kitchen lighting',
          type: 'lighting',
          position: [baseX + 4, 1.8, baseZ + 6],
          size: [1, 0.5, 1],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },

    // Restroom
    {
      id: 'restroom',
      name: 'Restroom',
      type: 'bathroom',
      area: 8,
      dimensions: [3, 2.7],
      position: [baseX + 7, 0, baseZ + 5],
      size: [3, 2.2, 2.7],
      doors: [
        {
          id: 'restroom_to_kitchen',
          name: 'Restroom door',
          position: [baseX + 7, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: 'kitchen',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'restroom_sink',
          name: 'Sink',
          type: 'appliance',
          position: [baseX + 7, 0.7, baseZ + 4.5],
          size: [0.8, 0.5, 0.4],
          rotation: 0,
        },
        {
          id: 'restroom_toilet',
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 8, 0.7, baseZ + 4.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: 'restroom_lighting',
          name: 'Restroom lighting',
          type: 'lighting',
          position: [baseX + 7, 1.5, baseZ + 4.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },

    // Counter / pickup area
    {
      id: 'counter',
      name: 'Counter / Pickup',
      type: 'living',
      area: 10,
      dimensions: [4, 2.5],
      position: [baseX + 1, 0, baseZ + 5],
      size: [4, 2.2, 2.5],
      doors: [
        {
          id: 'counter_to_kitchen',
          name: 'Counter door',
          position: [baseX + 1, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'kitchen',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'counter_display',
          name: 'Menu display',
          type: 'decoration',
          position: [baseX + 1, 0.8, baseZ + 5],
          size: [1.5, 0.5, 0.3],
          rotation: 0,
        },
        {
          id: 'counter_lighting',
          name: 'Counter lighting',
          type: 'lighting',
          position: [baseX + 1, 1.5, baseZ + 5],
          size: [1, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },
  ];

  // Corridors
  const corridors: CorridorDef[] = [
    {
      id: 'corridor_dining_kitchen',
      name: 'Dining to Kitchen',
      startRoom: 'dining',
      endRoom: 'kitchen',
      path: [
        [baseX + 4, 0, baseZ + 3],
        [baseX + 4, 0, baseZ + 8],
      ],
      length: 5,
    },
    {
      id: 'corridor_kitchen_counter',
      name: 'Kitchen to Counter',
      startRoom: 'kitchen',
      endRoom: 'counter',
      path: [
        [baseX + 4, 0, baseZ + 8],
        [baseX + 1, 0, baseZ + 5],
      ],
      length: 4.5,
    },
    {
      id: 'corridor_counter_restroom',
      name: 'Counter to Restroom',
      startRoom: 'counter',
      endRoom: 'restroom',
      path: [
        [baseX + 1, 0, baseZ + 5],
        [baseX + 7, 0, baseZ + 5],
      ],
      length: 6,
    },
  ];

  return {
    buildingId: `neon_diner_${buildingIndex}_building`,
    archetype: 'neon_diner',
    rooms,
    corridors,
    staircases: [],
    elevators: [],
    totalArea: 88,
    exteriorDimensions: [width, depth, height],
  };
}

// Tropical Deco Interior
function generateTropicalDecoInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const rooms: RoomDef[] = [
    // Main living area with tropical theme
    {
      id: 'living',
      name: 'Living Room',
      type: 'living',
      area: 35,
      dimensions: [7, 5],
      position: [baseX + 3, 0, baseZ + 3],
      size: [7, 3, 5],
      doors: [
        {
          id: 'living_to_exterior',
          name: 'Main entrance',
          position: [baseX + 3, 1.75, baseZ + 3],
          size: [1, 2.8],
          direction: 'south',
          connectsTo: 'exterior',
        },
      ],
      windows: [
        {
          id: 'living_window_1',
          position: [baseX + 1, 1.5, baseZ - 0.5],
          size: [3, 3],
          heightFromFloor: 1.5,
        },
        {
          id: 'living_window_2',
          position: [baseX + 5, 1.5, baseZ - 0.5],
          size: [3, 3],
          heightFromFloor: 1.5,
        },
      ],
      fixtures: [
        {
          id: 'living_lighting',
          name: 'Living room lighting',
          type: 'lighting',
          position: [baseX + 3, 1.8, baseZ + 3],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: 'tropical_plants',
          name: 'Tropical plants',
          type: 'decoration',
          position: [baseX + 1, 0.5, baseZ + 3],
          size: [1, 1.5, 1],
          rotation: 0,
        },
        {
          id: 'living_lamp',
          name: 'Tropical floor lamp',
          type: 'furniture',
          position: [baseX + 5, 0.8, baseZ + 3],
          size: [0.5, 1.8, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'hardwood',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Bedroom
    {
      id: 'bedroom',
      name: 'Bedroom',
      type: 'bedroom',
      area: 16,
      dimensions: [4.5, 3.5],
      position: [baseX + 7, 0, baseZ + 2],
      size: [4.5, 2.4, 3.5],
      doors: [
        {
          id: 'bedroom_to_hallway',
          name: 'Bedroom door',
          position: [baseX + 7, 1.4, baseZ + 2],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'hallway',
        },
      ],
      windows: [
        {
          id: 'bedroom_window',
          position: [baseX + 7, 1.3, baseZ + 4],
          size: [2, 2.5],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: 'bedroom_bed',
          name: 'Bed',
          type: 'furniture',
          position: [baseX + 7, 0.3, baseZ + 3.5],
          size: [2, 0.5, 2.2],
          rotation: 0,
        },
        {
          id: 'bedroom_lighting',
          name: 'Bedroom lighting',
          type: 'lighting',
          position: [baseX + 7, 1.8, baseZ + 3.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'hardwood',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Bathroom
    {
      id: 'bathroom',
      name: 'Bathroom',
      type: 'bathroom',
      area: 10,
      dimensions: [3.5, 2.8],
      position: [baseX + 3, 0, baseZ + 7],
      size: [3.5, 2.3, 2.8],
      doors: [
        {
          id: 'bathroom_to_hallway',
          name: 'Bathroom door',
          position: [baseX + 3, 1.4, baseZ + 7],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: 'hallway',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'bathroom_sink',
          name: 'Vanity sink',
          type: 'appliance',
          position: [baseX + 3, 0.8, baseZ + 6.5],
          size: [0.8, 0.5, 0.4],
          rotation: 0,
        },
        {
          id: 'bathroom_toilet',
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 4.5, 0.8, baseZ + 6.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: 'bathroom_lighting',
          name: 'Bathroom lighting',
          type: 'lighting',
          position: [baseX + 3, 1.5, baseZ + 6.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },

    // Hallway
    {
      id: 'hallway',
      name: 'Hallway',
      type: 'hallway',
      area: 12,
      dimensions: [3, 4],
      position: [baseX + 5, 0, baseZ + 5],
      size: [3, 2.6, 4],
      doors: [
        {
          id: 'hallway_to_living',
          name: 'Hallway to living',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'north',
          connectsTo: 'living',
        },
        {
          id: 'hallway_to_bedroom',
          name: 'Hallway to bedroom',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: 'bedroom',
        },
        {
          id: 'hallway_to_bathroom',
          name: 'Hallway to bathroom',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'bathroom',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'hallway_lighting',
          name: 'Hallway lighting',
          type: 'lighting',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 0.5, 1],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },
  ];

  // Corridors
  const corridors: CorridorDef[] = [
    {
      id: 'corridor_living_hallway',
      name: 'Living to Hallway',
      startRoom: 'living',
      endRoom: 'hallway',
      path: [
        [baseX + 3, 0, baseZ + 3],
        [baseX + 5, 0, baseZ + 5],
      ],
      length: 3.6,
    },
    {
      id: 'corridor_hallway_bedroom',
      name: 'Hallway to Bedroom',
      startRoom: 'hallway',
      endRoom: 'bedroom',
      path: [
        [baseX + 5, 0, baseZ + 5],
        [baseX + 7, 0, baseZ + 2],
      ],
      length: 3.8,
    },
    {
      id: 'corridor_hallway_bathroom',
      name: 'Hallway to Bathroom',
      startRoom: 'hallway',
      endRoom: 'bathroom',
      path: [
        [baseX + 5, 0, baseZ + 5],
        [baseX + 3, 0, baseZ + 7],
      ],
      length: 3,
    },
  ];

  return {
    buildingId: `tropical_deco_${buildingIndex}_building`,
    archetype: 'tropical_deco',
    rooms,
    corridors,
    staircases: [],
    elevators: [],
    totalArea: 61,
    exteriorDimensions: [width, depth, height],
  };
}

// Streamline Moderne Interior
function generateStreamlineModerneInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const rooms: RoomDef[] = [
    // Main living area with streamline moderne aesthetic
    {
      id: 'living',
      name: 'Living Room',
      type: 'living',
      area: 30,
      dimensions: [6, 5],
      position: [baseX + 3, 0, baseZ + 3],
      size: [6, 3, 5],
      doors: [
        {
          id: 'living_to_hallway',
          name: 'Living room door',
          position: [baseX + 3, 1.5, baseZ + 3],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: 'hallway',
        },
      ],
      windows: [
        {
          id: 'living_window_1',
          position: [baseX + 1, 1.3, baseZ - 0.5],
          size: [2.5, 3],
          heightFromFloor: 1.3,
        },
        {
          id: 'living_window_2',
          position: [baseX + 5, 1.3, baseZ - 0.5],
          size: [2.5, 3],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: 'living_lighting',
          name: 'Living room lighting',
          type: 'lighting',
          position: [baseX + 3, 1.8, baseZ + 3],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: 'streamline_lamp',
          name: 'Streamline Moderne lamp',
          type: 'furniture',
          position: [baseX + 5, 0.8, baseZ + 3],
          size: [1, 1.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Bedroom
    {
      id: 'bedroom',
      name: 'Bedroom',
      type: 'bedroom',
      area: 14,
      dimensions: [4, 3.5],
      position: [baseX + 7, 0, baseZ + 2],
      size: [4, 2.4, 3.5],
      doors: [
        {
          id: 'bedroom_to_hallway',
          name: 'Bedroom door',
          position: [baseX + 7, 1.4, baseZ + 2],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'hallway',
        },
      ],
      windows: [
        {
          id: 'bedroom_window',
          position: [baseX + 7, 1.3, baseZ + 4],
          size: [2, 2.5],
          heightFromFloor: 1.3,
        },
      ],
      fixtures: [
        {
          id: 'bedroom_bed',
          name: 'Bed',
          type: 'furniture',
          position: [baseX + 7, 0.3, baseZ + 3],
          size: [2, 0.5, 2.2],
          rotation: 0,
        },
        {
          id: 'bedroom_lighting',
          name: 'Bedroom lighting',
          type: 'lighting',
          position: [baseX + 7, 1.8, baseZ + 3],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Bathroom
    {
      id: 'bathroom',
      name: 'Bathroom',
      type: 'bathroom',
      area: 10,
      dimensions: [3.5, 2.8],
      position: [baseX + 3, 0, baseZ + 7],
      size: [3.5, 2.3, 2.8],
      doors: [
        {
          id: 'bathroom_to_hallway',
          name: 'Bathroom door',
          position: [baseX + 3, 1.4, baseZ + 7],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: 'hallway',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'bathroom_sink',
          name: 'Vanity sink',
          type: 'appliance',
          position: [baseX + 3, 0.8, baseZ + 6.5],
          size: [0.8, 0.5, 0.4],
          rotation: 0,
        },
        {
          id: 'bathroom_toilet',
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 4.5, 0.8, baseZ + 6.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: 'bathroom_lighting',
          name: 'Bathroom lighting',
          type: 'lighting',
          position: [baseX + 3, 1.5, baseZ + 6.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },

    // Hallway
    {
      id: 'hallway',
      name: 'Hallway',
      type: 'hallway',
      area: 12,
      dimensions: [3, 4],
      position: [baseX + 5, 0, baseZ + 5],
      size: [3, 2.6, 4],
      doors: [
        {
          id: 'hallway_to_living',
          name: 'Hallway to living',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'north',
          connectsTo: 'living',
        },
        {
          id: 'hallway_to_bedroom',
          name: 'Hallway to bedroom',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: 'bedroom',
        },
        {
          id: 'hallway_to_bathroom',
          name: 'Hallway to bathroom',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 2.4],
          direction: 'east',
          connectsTo: 'bathroom',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'hallway_lighting',
          name: 'Hallway lighting',
          type: 'lighting',
          position: [baseX + 5, 1.4, baseZ + 5],
          size: [1, 0.5, 1],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },
  ];

  // Corridors
  const corridors: CorridorDef[] = [
    {
      id: 'corridor_living_hallway',
      name: 'Living to Hallway',
      startRoom: 'living',
      endRoom: 'hallway',
      path: [
        [baseX + 3, 0, baseZ + 3],
        [baseX + 5, 0, baseZ + 5],
      ],
      length: 3.6,
    },
    {
      id: 'corridor_hallway_bedroom',
      name: 'Hallway to Bedroom',
      startRoom: 'hallway',
      endRoom: 'bedroom',
      path: [
        [baseX + 5, 0, baseZ + 5],
        [baseX + 7, 0, baseZ + 2],
      ],
      length: 3.8,
    },
    {
      id: 'corridor_hallway_bathroom',
      name: 'Hallway to Bathroom',
      startRoom: 'hallway',
      endRoom: 'bathroom',
      path: [
        [baseX + 5, 0, baseZ + 5],
        [baseX + 3, 0, baseZ + 7],
      ],
      length: 3,
    },
  ];

  return {
    buildingId: `streamline_moderne_${buildingIndex}_building`,
    archetype: 'streamline_moderne',
    rooms,
    corridors,
    staircases: [],
    elevators: [],
    totalArea: 56,
    exteriorDimensions: [width, depth, height],
  };
}

// Rooftop Lounge Interior
function generateRooftopLoungeInterior(
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  const rooms: RoomDef[] = [
    // Rooftop lounge main area
    {
      id: 'lounge',
      name: 'Rooftop Lounge',
      type: 'living',
      area: 40,
      dimensions: [8, 5],
      position: [baseX + 3, height - 0.5, baseZ + 3], // Elevated above ground
      size: [8, 3, 5],
      doors: [
        {
          id: 'lounge_to_stairs',
          name: 'Stair access',
          position: [baseX + 3, 1.5, baseZ + 3],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: 'stairs',
        },
      ],
      windows: [
        {
          id: 'lounge_window_1',
          position: [baseX + 1, 1.5, baseZ - 0.5],
          size: [3, 3],
          heightFromFloor: 1.5,
        },
        {
          id: 'lounge_window_2',
          position: [baseX + 5, 1.5, baseZ - 0.5],
          size: [3, 3],
          heightFromFloor: 1.5,
        },
      ],
      fixtures: [
        {
          id: 'lounge_lighting',
          name: 'Lounge lighting',
          type: 'lighting',
          position: [baseX + 3, 2, baseZ + 3],
          size: [1, 0.5, 1],
          rotation: 0,
        },
        {
          id: 'rooftop_fire_pit',
          name: 'Fire pit',
          type: 'decoration',
          position: [baseX + 3, 0.8, baseZ + 3],
          size: [2, 0.5, 2],
          rotation: 0,
        },
        {
          id: 'rooftop_bar',
          name: 'Rooftop bar',
          type: 'furniture',
          position: [baseX + 7, 0.8, baseZ + 3],
          size: [1.5, 0.8, 1.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },

    // Restroom (outdoor)
    {
      id: 'restroom',
      name: 'Restroom',
      type: 'bathroom',
      area: 8,
      dimensions: [3, 2.7],
      position: [baseX + 8, height - 0.5, baseZ + 5],
      size: [3, 2.2, 2.7],
      doors: [
        {
          id: 'restroom_to_lounge',
          name: 'Restroom door',
          position: [baseX + 8, 1.5, baseZ + 5],
          size: [1, 2.4],
          direction: 'west',
          connectsTo: 'lounge',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'restroom_sink',
          name: 'Sink',
          type: 'appliance',
          position: [baseX + 8, 0.8, baseZ + 4.5],
          size: [0.8, 0.5, 0.4],
          rotation: 0,
        },
        {
          id: 'restroom_toilet',
          name: 'Toilet',
          type: 'appliance',
          position: [baseX + 9, 0.8, baseZ + 4.5],
          size: [0.5, 0.5, 0.8],
          rotation: 0,
        },
        {
          id: 'restroom_lighting',
          name: 'Restroom lighting',
          type: 'lighting',
          position: [baseX + 8, 1.5, baseZ + 4.5],
          size: [0.5, 0.5, 0.5],
          rotation: 0,
        },
      ],
      floorMaterial: 'tile',
      wallMaterial: 'tile',
      ceilingMaterial: 'plaster',
    },

    // Storage
    {
      id: 'storage',
      name: 'Storage',
      type: 'storage',
      area: 5,
      dimensions: [2, 2.5],
      position: [baseX + 3, height - 0.5, baseZ + 8],
      size: [2, 2.2, 2.5],
      doors: [
        {
          id: 'storage_to_lounge',
          name: 'Storage door',
          position: [baseX + 3, 1.5, baseZ + 8],
          size: [1, 2.4],
          direction: 'south',
          connectsTo: 'lounge',
        },
      ],
      windows: [],
      fixtures: [
        {
          id: 'storage_shelving',
          name: 'Shelving',
          type: 'furniture',
          position: [baseX + 3, 1, baseZ + 8],
          size: [1.8, 1.8, 0.3],
          rotation: 0,
        },
      ],
      floorMaterial: 'concrete',
      wallMaterial: 'plaster',
      ceilingMaterial: 'plaster',
    },
  ];

  // Staircase connecting to exterior
  const staircases: StaircaseDef[] = [
    {
      id: 'stairs',
      name: 'Building Stairs',
      fromRoom: 'exterior',
      toRoom: 'lounge',
      position: [baseX + 3, 0, baseZ + 3],
      size: [1.5, 3, height],
      direction: 'up',
    },
  ];

  // Corridors
  const corridors: CorridorDef[] = [
    {
      id: 'corridor_lounge_restroom',
      name: 'Lounge to Restroom',
      startRoom: 'lounge',
      endRoom: 'restroom',
      path: [
        [baseX + 3, height - 0.5, baseZ + 3],
        [baseX + 8, height - 0.5, baseZ + 5],
      ],
      length: 6.4,
    },
    {
      id: 'corridor_lounge_storage',
      name: 'Lounge to Storage',
      startRoom: 'lounge',
      endRoom: 'storage',
      path: [
        [baseX + 3, height - 0.5, baseZ + 3],
        [baseX + 3, height - 0.5, baseZ + 8],
      ],
      length: 5,
    },
  ];

  return {
    buildingId: `rooftop_lounge_${buildingIndex}_building`,
    archetype: 'rooftop_lounge',
    rooms,
    corridors,
    staircases,
    elevators: [],
    totalArea: 53,
    exteriorDimensions: [width, depth, height],
  };
}

// Generic interior fallback
function generateGenericInterior(
  archetype: BuildingArchetype,
  buildingIndex: number,
  position: [x: number, z: number],
  width: number,
  depth: number,
  height: number
): BuildingInterior {
  const [baseX, baseZ] = position;

  return {
    buildingId: `${archetype}_${buildingIndex}_building`,
    archetype,
    rooms: [
      {
        id: 'main_room',
        name: 'Main Room',
        type: 'living',
        area: 20,
        dimensions: [5, 4],
        position: [baseX + 3, 0, baseZ + 3],
        size: [5, 2.8, 4],
        doors: [
          {
            id: 'main_to_exterior',
            name: 'Entrance',
            position: [baseX + 3, 1.5, baseZ + 3],
            size: [1, 2.4],
            direction: 'south',
            connectsTo: 'exterior',
          },
        ],
        windows: [
          {
            id: 'main_window',
            position: [baseX + 1, 1.3, baseZ - 0.5],
            size: [2, 2.5],
            heightFromFloor: 1.3,
          },
        ],
        fixtures: [
          {
            id: 'main_lighting',
            name: 'Main lighting',
            type: 'lighting',
            position: [baseX + 3, 1.5, baseZ + 3],
            size: [0.5, 0.5, 0.5],
            rotation: 0,
          },
        ],
        floorMaterial: 'concrete',
        wallMaterial: 'plaster',
        ceilingMaterial: 'plaster',
      },
    ],
    corridors: [],
    staircases: [],
    elevators: [],
    totalArea: 20,
    exteriorDimensions: [width, depth, height],
  };
}

// ============================================================
// BATCH PROCESSOR - Generate all building interiors
// ============================================================

export function loadBuildingData(viceJsonData: any): { archetype: BuildingArchetype; position: [x: number, z: number]; width: number; depth: number; height: number }[] {
  const buildings: {
    archetype: BuildingArchetype;
    position: [x: number, z: number];
    width: number;
    depth: number;
    height: number;
  }[] = [];

viceJsonData.buildings.forEach((b: any[], index: number) => {
    const lx = b[0];
    const lz = b[1];
    const rotationY = b[2];
    const w = b[3];
    const dpt = b[4];
    const h = b[5];
    const archetype = b[9];
    const pos: [x: number, z: number] = [lx, lz];

    buildings.push({
      archetype: archetype as BuildingArchetype,
      position: pos,
      width: w,
      depth: dpt,
      height: h,
    });
  });

  return buildings;
}

export function generateAllInteriors(viceJsonData: any): BuildingInterior[] {
  const buildings = loadBuildingData(viceJsonData);
  const interiors: BuildingInterior[] = [];

  buildings.forEach((b, index) => {
    const interior = archetypeToInteriorDesign(
      b.archetype,
      index,
      b.position,
      b.width,
      b.depth,
      b.height
    );
    interiors.push(interior);
  });

  return interiors;
}

export function generateInterior(archetype: BuildingArchetype, index: number, position: [x: number, z: number], width: number, depth: number, height: number): BuildingInterior {
  return archetypeToInteriorDesign(archetype, index, position, width, depth, height);
}
