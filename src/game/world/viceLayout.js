// Vice Coast: the Cybercab Robotaxi city, placed east of Bayside Island and joined by a causeway.
// Pure layout data and geometry tests (no rendering), shared by terrain, roads, traffic, map and HUD.
// Coordinates: "local" = Cybercab source metres; "world" = local + (VICE.ox, VICE.oz).
export const VICE = { ox: 2450, oz: 25 };

const COLUMNS = [-725, -625, -525, -425, -325, -225, -125, 0]; // local x of the avenues, west to east
const ROWS = [-440, -300, -212.5, -125, -33.3, 58.3, 150, 240, 330, 440]; // local z of the streets
const AVENUES = ['Jefferson', 'Meridian', 'West Downtown', 'Bayshore', 'Washington', 'Alton Road', 'Collier Avenue', 'Ocean Drive'];
const CAUSEWAY_ROW = 3; // local z -125 → world z -100, level with the island's East Shore

export const VICE_LAND = { x0: -810, x1: 112, z0: -556, z1: 556 }; // local; beach east of x = 14
export const ISLAND_JUNCTION = { x: 1110, z: -100 }; // T-junction cut into the Island Ring Road

const wx = (x) => x + VICE.ox;
const wz = (z) => z + VICE.oz;

function boxSignedDistance(x, z, x0, x1, z0, z1) {
  const dx = Math.max(x0 - x, x - x1);
  const dz = Math.max(z0 - z, z - z1);
  return dx > 0 || dz > 0 ? -Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) : -Math.max(dx, dz);
}

/** Distance to the Vice Coast shoreline: positive on land, negative on water. */
export function viceShore(x, z) {
  const city = boxSignedDistance(x, z, wx(VICE_LAND.x0), wx(VICE_LAND.x1), wz(VICE_LAND.z0), wz(VICE_LAND.z1));
  const causeway = boxSignedDistance(x, z, 1080, wx(VICE_LAND.x0) + 20, ISLAND_JUNCTION.z - 34, ISLAND_JUNCTION.z + 34);
  return Math.max(city, causeway);
}

export const onViceBeach = (x, z) => x > wx(16) && viceShore(x, z) > 0;
export const inViceCity = (x, z) =>
  x >= wx(VICE_LAND.x0) && x <= wx(14) && z >= wz(VICE_LAND.z0) && z <= wz(VICE_LAND.z1);

/** Smoothstep helper local to layout calculations (no rendering imports). */
function smooth(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Ground height of the Vice landmass and causeway. */
export function viceHeight(x, z) {
  const d = viceShore(x, z);
  if (d <= 0) return Math.max(-22, d * 0.12);
  const ramp = x > wx(14) ? 60 : 8; // gentle beach on the ocean side, quay wall elsewhere
  let h = Math.min(3, (d / ramp) * 3);
  // Subtle natural coastal berm/dune undulations on open Vice Beach sand only.
  // Keep seawall (lx <= 22), waterline (d <= 8), and Marina pier approach flat.
  const lx = x - VICE.ox;
  const lz = z - VICE.oz;
  if (lx > 22 && d > 8 && d < 58) {
    const inlandFade = smooth(22, 34, lx);
    const shoreFade = smooth(8, 20, d) * (1 - smooth(42, 58, d));
    const marinaClear = smooth(14, 30, Math.abs(lz + 30));
    const berm =
      Math.sin(lz * 0.041 + lx * 0.029) * 0.24 +
      Math.sin(lz * 0.097 - lx * 0.063 + 1.4) * 0.12 +
      Math.cos(lx * 0.13 + lz * 0.021) * 0.07;
    h = Math.max(0.05, Math.min(3.0, h + berm * inlandFade * shoreFade * marinaClear));
  }
  return h;
}

const junctions = [];
const roads = [];
const road = (id, name, a, b, extra = {}) =>
  roads.push({ id, name, points: [a, b], sidewalk: true, startHeight: 3, endHeight: 3, ...extra });

const RETURN_STREET_X = -65.492;
ROWS.forEach((z, row) => {
  for (let i = 0; i < COLUMNS.length - 1; i++) {
    const name = `Vice ${row + 1}${['st', 'nd', 'rd'][row] ?? 'th'} Street`;
    if ((row === 0 || row === ROWS.length - 1) && i === 6) {
      // Split the north/south cross streets so the source return street joins
      // the road graph at both ends instead of touching the middle of a lane.
      road(`vc_h${row}_${i}_west`, name,
        [wx(COLUMNS[i]) + 9, wz(z)], [wx(RETURN_STREET_X) - 9, wz(z)]);
      road(`vc_h${row}_${i}_east`, name,
        [wx(RETURN_STREET_X) + 9, wz(z)], [wx(COLUMNS[i + 1]) - 9, wz(z)]);
    } else {
      road(`vc_h${row}_${i}`, name,
        [wx(COLUMNS[i]) + 9, wz(z)], [wx(COLUMNS[i + 1]) - 9, wz(z)]);
    }
  }
});
COLUMNS.forEach((x, col) => {
  for (let i = 0; i < ROWS.length - 1; i++)
    road(`vc_v${col}_${i}`, AVENUES[col], [wx(x), wz(ROWS[i]) + 9], [wx(x), wz(ROWS[i + 1]) - 9]);
});
// The recovered Cybercab source has a second carriageway behind the hotels.
// This is the centreline shared by the two long return-street curb zones.
road('vc_return_street', 'Hotel Return Street',
  [wx(RETURN_STREET_X), wz(-431)], [wx(RETURN_STREET_X), wz(431)], {
    speedLimit: 30,
  });
road('causeway', 'Vice Causeway', [ISLAND_JUNCTION.x + 9, ISLAND_JUNCTION.z], [wx(COLUMNS[0]) - 9, ISLAND_JUNCTION.z], {
  sidewalk: false,
});

COLUMNS.forEach((x, col) =>
  ROWS.forEach((z, row) =>
    junctions.push({
      x: wx(x),
      z: wz(z),
      open: {
        n: row > 0,
        s: row < ROWS.length - 1,
        e: col < COLUMNS.length - 1,
        w: col > 0 || row === CAUSEWAY_ROW,
      },
    }),
  ),
);
junctions.push({ x: ISLAND_JUNCTION.x, z: ISLAND_JUNCTION.z, open: { n: true, s: true, e: true, w: false } });
junctions.push(
  { x: wx(RETURN_STREET_X), z: wz(440), open: { n: true, s: false, e: true, w: true } },
  { x: wx(RETURN_STREET_X), z: wz(-440), open: { n: false, s: true, e: true, w: true } },
);

export const VICE_ROADS = roads;
export const VICE_JUNCTIONS = junctions;

/** Junctions with traffic lights, as "x,z" keys. */
export const VICE_SIGNALS = junctions
  .filter((j) => {
    const col = COLUMNS.findIndex((x) => wx(x) === j.x);
    const row = ROWS.findIndex((z) => wz(z) === j.z);
    return [1, 4, 6, 7].includes(col) && [1, 3, 6, 8].includes(row);
  })
  .map((j) => `${j.x},${j.z}`);

export const VICE_DISCOVERIES = [
  { id: 'vicebeach', name: 'Vice Beach', x: wx(40), z: wz(60), radius: 45, reward: 2500 },
  { id: 'vicewest', name: 'Vice Causeway Gate', x: wx(COLUMNS[0]), z: ISLAND_JUNCTION.z, radius: 30, reward: 1500 },
];

// [id, name, row, column segment, side] — curb spots for the robotaxi, on the lane beside the kerb.
export const VICE_PLACES = [
  ['vc_ocean_s', 'Vice Ocean Drive South', 1, 6, 1],
  ['vc_ocean_n', 'Vice Ocean Drive North', 8, 6, -1],
  ['vc_collier', 'Collier Avenue Hotels', 4, 5, 1],
  ['vc_alton', 'Alton Road Market', 6, 4, -1],
  ['vc_washington', 'Washington Clubs', 2, 3, 1],
  ['vc_downtown', 'West Downtown', 7, 1, -1],
  ['vc_gate', 'Vice Causeway Gate', 3, 0, 1],
].map(([id, name, row, seg, side]) => ({
  id,
  name,
  x: (wx(COLUMNS[seg]) + wx(COLUMNS[seg + 1])) / 2,
  z: wz(ROWS[row]) + 3 * side,
}));
