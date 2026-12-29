# Cybercab source-data extraction

- Source: \`Cybercab-Robotaxi-v0.54.0-production.zip!/assets/index-ZQQV1x2t.js\`
- Bundle size: 6,956,119 bytes
- Extracted JSON.parse datasets: 22
- Extraction is static: the JavaScript application bundle is not executed.
- World layout: \`cybercab.oceanDriveLayout\` version \`1.1.0\`.
- Units: metres; axes: right +X, up +Y, forward +Z; right-handed.

## Schema bindings

| World field | Bundle variable | Extracted here |
|---|---|---|
| \`roads\` | \`Vm\` | no - JavaScript object literal, not a JSON.parse string |
| \`sidewalks\` | \`qm\` | yes |
| \`buildings\` | \`Jm\` | yes |
| \`palmTrees\` | \`Xm\` | yes |
| \`streetLamps\` | \`jm\` | yes |
| \`beachWall\` | \`Zm\` | yes |
| \`beachOcean\` | \`$m\` | yes |
| \`robotaxiStops\` | \`eb\` | no - JavaScript object literal, not a JSON.parse string |
| \`streetFurniture\` | \`tb\` | yes |
| \`expansionSockets\` | \`rb\` | no - JavaScript object literal, not a JSON.parse string |
| \`expansionConnectors\` | \`ib\` | no - JavaScript object literal, not a JSON.parse string |
| \`trafficRule\` | \`sb\` | no - JavaScript object literal, not a JSON.parse string |
| \`trafficLightPoles\` | \`ab\` | no - JavaScript object literal, not a JSON.parse string |
| \`curbPickupZones\` | \`ob\` | yes |

## Extracted datasets

| Variable | Inferred role | Type | Records / keys | First-record fields |
|---|---|---|---:|---|
| \`$m\` | sand, dune vegetation, waterline, ocean and lifeguard tower settings | object | 5 | sand, duneVegetation, waterline, ocean, lifeguardTowers |
| \`Cb\` | building records, archetypes, entrances, footprints and interior metadata | array | 368 | id, name, blockId, archetype, position, rotationY, footprint, height, floors, floorHeight, colorScheme, entrance |
| \`FF\` | interior template definitions, rooms, walls, navigation and collision bounds | array | 10 | templateId, name, compatibleInteriorType, anchorBuildingIds, bounds, floors, atmosphereNote, rooms, walls, glassPartitions, counters, verticalCirculation |
| \`Gb\` | traffic-signal pole/head placement records | array | 312 | id, intersectionId, approach, position, baseElevationY, surfaceType, poleHeightMeters, mountHeightMeters, headingRad |
| \`Ib\` | district polygons, area, building membership and use | array | 79 | id, name, polygon, areaSquareMeters, buildingIds, use |
| \`Jm\` | base building definitions referenced by the Ocean Drive world schema | array | 14 | id, name, archetype, position, rotationY, footprint, height, floors, floorHeight, colorScheme, facadeLighting, signage |
| \`Kb\` | street furniture placement records | array | 928 | id, kind, position, rotationY, baseElevationY, surfaceType, variant, color |
| \`Lb\` | marina / harbour compound definition | object | 14 | id, name, deckPolygon, deckY, lengthMeters, widthMeters, promenade, docks, berths, lights, clubhouseBuildingId, robotaxiStopId |
| \`Ob\` | palm / foliage placement records | array | 1347 | id, species, position, height, scale, rotationY, leanRad, leanDirRad, placement, baseElevationY, surfaceType |
| \`Pb\` | road definitions with points, lanes, widths, speed limits and connections | array | 27 | id, name, roadClass, points, laneCount, laneWidth, carriagewayWidth, speedLimitKph, oneWay, nodeIds, connectsToOceanDrive, lengthMeters |
| \`Rb\` | signalised intersection definitions and phase timing | array | 79 | id, name, type, position, roadIds, approaches, stopLines, signalHeads, crosswalks, phases, cycleSeconds, offsetSeconds |
| \`Sb\` | sidewalk polygon segments linked to roads | array | 312 | id, roadId, side, polygon, widthMeters |
| \`Tb\` | streetlamp placement and lighting records | array | 995 | id, style, position, rotationY, baseElevationY, surfaceType, poleHeightMeters, emitterHeightMeters, lightHeight, colorTemperatureK, lightColor, intensityLumens |
| \`Ub\` | crosswalk geometry and markings | array | 316 | id, intersectionId, crosses, side, a, b, center, widthMeters, lengthMeters, stripeWidthMeters, stripeGapMeters, style |
| \`Xm\` | palm tree placements referenced by the Ocean Drive world schema | array | 355 | id, species, position, height, scale, rotationY, leanRad, leanDirRad, placement, baseElevationY, surfaceType |
| \`Zm\` | beach-wall geometry/configuration | object | 5 | height, thickness, lateralOffset, segments, openings |
| \`ez\` | vehicle tuning presets (sports car, SUV, police interceptor) | object | 3 | sportsCar, suv, policeInterceptor |
| \`jm\` | streetlamp placements referenced by the Ocean Drive world schema | array | 237 | id, style, position, rotationY, baseElevationY, surfaceType, poleHeightMeters, emitterHeightMeters, lightHeight, colorTemperatureK, lightColor, intensityLumens |
| \`kb\` | road-linked spatial objects / intersection references | array | 126 | id, kind, position, roadIds, intersectionId |
| \`ob\` | Robotaxi curb pickup/dropoff zones | array | 12 | id, roadId, name, startPos, endPos, curbPoints, sidewalkPoints, headingRad, lengthMeters, trafficRule |
| \`qm\` | sidewalk / frontage bands referenced by the Ocean Drive world schema | array | 8 | id, name, kind, side, splineSide, startDistance, endDistance, curbOffset, outerOffset, width, surfaceY, bands |
| \`tb\` | crosswalk, street-item and vista-point world metadata | object | 3 | crosswalks, items, vistaPoints |

## Integration note

The embedded data uses +Z as forward. The unified runtime currently uses vehicle-local -Z. Convert coordinates and headings at the data boundary and test the conversion before rendering or simulation.

Variables in the schema binding table that are not extracted are ordinary JavaScript object/array literals rather than JSON.parse strings. They remain discoverable in the source bundle and must not be silently represented as empty data.
