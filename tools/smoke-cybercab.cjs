const assert = require('node:assert/strict');

module.exports = async (page, out) => {
  const diagnostics = () => page.evaluate(() => window.bayside.vehicleDiagnostics());
  const state = () => page.evaluate(() => window.bayside.state());
  const pollUntil = async (read, predicate, description, timeout = 20000) => {
    const deadline = Date.now() + timeout;
    let latest = null;
    while (Date.now() < deadline) {
      latest = await read();
      if (predicate(latest)) return latest;
      await page.waitForTimeout(100);
    }
    throw new Error(`${description} timed out. Last observed state: ${JSON.stringify(latest)}`);
  };
  const clickDealerRow = async (id) => {
    await pollUntil(
      () => page.evaluate((vehicleId) => {
        const selector = `#garage button[data-a="dealer"][data-v="${vehicleId}"]`;
        const row = document.querySelector(selector);
        if (!row) return false;
        row.scrollIntoView({ block: 'center', inline: 'nearest' });
        row.click();
        return true;
      }, id),
      (clicked) => clicked === true,
      `dealer row ${id}`,
      20000,
    );
  };
  const capture = async (name) => {
    if (process.env.CAPTURE_SMOKE_SCREENSHOTS === '1') {
      await page.screenshot({ path: `${out}/${name}.png`, timeout: 90000 });
    }
  };
  const pumpFrames = async (count = 1) => {
    const manual = await page.evaluate(() => typeof window.__smokeFrame === 'function');
    if (manual) {
      await page.evaluate((frames) => {
        window.bayside.drawing(false);
        try {
          for (let index = 0; index < frames; index += 1) window.__smokeFrame();
        } finally {
          window.bayside.drawing(true);
        }
      }, count);
      return;
    }
    await page.evaluate((frames) => new Promise((resolve) => {
      const next = (remaining) => {
        if (remaining <= 0) {
          resolve();
          return;
        }
        requestAnimationFrame(() => next(remaining - 1));
      };
      next(frames);
    }), count);
  };

  await page.evaluate(() => window.bayside.play());
  await pollUntil(state, (value) => value.mode === 'drive', 'game to enter drive mode');
  await pumpFrames(1);

  // Graphics Module 8: vegetation is live, streamed, windy and wired to the existing palms.
  const vegetation = await page.evaluate(() => {
    window.bayside.renderSky();
    return window.bayside.vegetationDiagnostics();
  });
  assert.equal(vegetation.module, 'VEGETATION');
  assert.ok(vegetation.trees > 3000, `trees: ${vegetation.trees}`);
  assert.ok(Object.keys(vegetation.species).length >= 5, 'several tree species should be placed');
  assert.ok(vegetation.groundInstances > 500, `ground cover: ${vegetation.groundInstances}`);
  assert.ok(vegetation.hedges > 500 && vegetation.shrubs > 500);
  assert.ok(vegetation.palmMeshes > 0, 'palms should share the wind system');
  assert.ok(vegetation.wind.strength > 0.1);

  const surfaceMaterials = await page.evaluate(() => window.bayside.surfaceMaterialDiagnostics());
  for (const name of ['road', 'asphalt', 'paver', 'concrete']) {
    assert.equal(surfaceMaterials[name].hasRoughnessMap, true, `${name} should use a roughness map`);
    assert.equal(surfaceMaterials[name].hasNormalMap, true, `${name} should retain its normal map`);
    assert.equal(surfaceMaterials[name].roughnessColorSpace, '', `${name} roughness data must not be sRGB colour data`);
    assert.equal(surfaceMaterials[name].normalColorSpace, '', `${name} normal data must be linear`);
    assert.ok(surfaceMaterials[name].pbrPreset, `${name} should come from the Module 6 PBR library`);
    assert.ok(surfaceMaterials[name].roughnessSize >= 128, `${name} roughness texture should have a real data map`);
  }
  assert.deepEqual(surfaceMaterials.road.roughnessRepeat, [4, 4]);
  assert.deepEqual(surfaceMaterials.asphalt.roughnessRepeat, [4, 4]);
  // Graphics Module 6: central PBR library is active on the world materials.
  assert.equal(surfaceMaterials.pbr.module, 'PBR_MATERIALS');
  assert.equal(surfaceMaterials.pbr.quality, 'high');
  assert.ok(surfaceMaterials.pbr.enhancedMaterials >= 20, 'world, building, vegetation and interior materials should be enhanced');
  assert.ok(surfaceMaterials.pbr.createdMaterials > 0, 'marina, car and wheel materials should be library-owned');
  for (const preset of ['asphalt', 'stucco', 'roofTile', 'brushedSteel', 'bark', 'foliage', 'wood', 'glass', 'carPaint']) {
    assert.ok(surfaceMaterials.pbr.presetsUsed.includes(preset), `PBR preset ${preset} should be in use`);
  }

  const cybercabStops = await page.evaluate(() => window.bayside.cybercabStopDiagnostics());
  assert.equal(cybercabStops.count, 10, 'all source Cybercab Robotaxi stops should be selectable');
  assert.equal(cybercabStops.totemCount, 10,
    'every source Robotaxi waiting area should render its beacon-coloured pickup totem');
  assert.ok(
    cybercabStops.stops.every((stop) => stop.laneAccess && stop.laneDistance <= 120),
    `every source Robotaxi stop should snap to the Vice Coast road network: ${JSON.stringify(cybercabStops)}`,
  );
  for (const stopId of ['stop_04', 'stop_neon_club_dropoff', 'stop_08']) {
    const route = await page.evaluate((id) => window.bayside.cybercabStopDiagnostics(id).route, stopId);
    assert.ok(route?.routeable && route.metres > 0,
      `representative source Robotaxi route ${stopId} should be connected: ${JSON.stringify(route)}`);
  }
  const cybercabCurbs = await page.evaluate(() => window.bayside.cybercabCurbDiagnostics());
  assert.equal(cybercabCurbs.count, 12, 'all source curb pickup/drop-off zones should be imported');
  assert.ok(
    cybercabCurbs.zones.every((zone) => zone.laneAccess && zone.laneDistance <= 2),
    `all source curb zones should connect to the shared road graph: ${JSON.stringify(cybercabCurbs)}`,
  );
  for (const zoneId of ['od_curb_neon_club_dropoff', 'od_curb_bayside_diner', 'ret_curb_nb_01', 'ret_curb_sb_01']) {
    const route = await page.evaluate((id) => window.bayside.cybercabCurbDiagnostics(id).route, zoneId);
    assert.ok(route?.routeable && route.metres > 0 && route.selectedZoneId === zoneId,
      `source curb route ${zoneId} should reach its dedicated zone: ${JSON.stringify(route)}`);
  }

  await page.evaluate(() => window.bayside.openGarage());
  const garageOpened = await page.evaluate(() => ({
    diagnostics: window.bayside.garageDiagnostics(),
    element: !!document.querySelector('#garage:not([hidden])'),
  }));
  assert.equal(garageOpened.diagnostics.open, true,
    `garage state should open after the game enters drive mode: ${JSON.stringify(garageOpened)}`);
  assert.equal(garageOpened.element, true,
    `garage panel should be visible after opening: ${JSON.stringify(garageOpened)}`);
  await page.locator('#garage button[data-a="tab"][data-v="dealer"]').evaluate((element) => element.click());

  const expected = [
    ['cybercab-sport', 'aurum_cab', false],
    ['cybercab-suv', 'traffic_suv_coastal', false],
    ['cybercab-police', 'traffic_sedan_miami', true],
  ];

  for (const [id, assetName, police] of expected) {
    await clickDealerRow(id);
    const dealerState = await pollUntil(
      diagnostics,
      (vehicles) => vehicles.preview?.id === id
        && vehicles.preview.assetName === assetName
        && vehicles.preview.hasExternalModel,
      `Cybercab dealer preview ${id} (${assetName})`,
    );
    const preview = dealerState.preview;
    assert.equal(preview.id, id);
    assert.equal(preview.assetName, assetName);
    assert.equal(preview.hasExternalModel, true);
    assert.equal(preview.policeLightbar, police);
    await page.waitForTimeout(1200);
    await capture(`${id}-dealer`);
  }

  // Buy the affordable sports preset with the default fresh-save balance.
  await clickDealerRow('cybercab-sport');
  const buy = page.locator('#garage button[data-a="buy"]');
  await buy.waitFor({ state: 'visible' });
  assert.equal(await buy.isEnabled(), true, 'Aurum GT should be affordable in a fresh save');
  await buy.evaluate((element) => element.click());

  await page.waitForSelector('#garage button[data-a="drive"]');
  await page.locator('#garage button[data-a="drive"]').evaluate((element) => element.click());
  await pollUntil(
    diagnostics,
    (vehicles) => vehicles.player?.id === 'cybercab-sport'
      && vehicles.player.assetName === 'aurum_cab'
      && vehicles.player.hasExternalModel,
    'Aurum GT player model',
  );

  // Exercise the real on-foot -> vehicle -> on-foot -> vehicle animation flow.
  await page.evaluate(() => window.bayside.teleport(40, 1200, Math.PI / 2));
  assert.equal(
    await page.evaluate(() => window.bayside.prepareVehicleInteraction()),
    true,
    'a clear player-car door should be available for the interaction test',
  );
  await page.evaluate(() => window.bayside.key('KeyF'));
  let interaction = await page.evaluate(() => window.bayside.vehicleInteractionDiagnostics());
  assert.equal(interaction.mode, 'entering');
  assert.equal(interaction.transition?.kind, 'enter');
  assert.equal(interaction.personVisible, true);
  assert.equal(interaction.doorRigCount, 2);
  await page.evaluate(() => window.bayside.advance(0.22));
  interaction = await page.evaluate(() => window.bayside.vehicleInteractionDiagnostics());
  assert.ok(
    Math.abs(interaction.limbRotations[0][0] - interaction.limbRotations[1][0]) > 0.1,
    'player legs should alternate during the walk-up rather than slide rigidly to the door',
  );
  await page.evaluate(() => window.bayside.advance(0.33));
  interaction = await page.evaluate(() => window.bayside.vehicleInteractionDiagnostics());
  assert.ok(interaction.driverDoor > 0.75, 'driver door should open during entry');
  await capture('cybercab-entering');
  await page.evaluate(() => window.bayside.advance(1.6));
  interaction = await page.evaluate(() => window.bayside.vehicleInteractionDiagnostics());
  assert.equal(interaction.mode, 'drive', 'entry should finish in driving mode');
  assert.equal(interaction.personVisible, false, 'player avatar should move into the cabin');
  assert.ok(interaction.driverDoor < 0.01, 'driver door should close after entry');

  await page.evaluate(() => window.bayside.key('KeyF'));
  interaction = await page.evaluate(() => window.bayside.vehicleInteractionDiagnostics());
  assert.equal(interaction.mode, 'exiting');
  assert.equal(interaction.transition?.kind, 'exit');
  assert.equal(interaction.personVisible, true, 'avatar should appear seated during exit');
  await page.evaluate(() => window.bayside.advance(0.55));
  interaction = await page.evaluate(() => window.bayside.vehicleInteractionDiagnostics());
  assert.ok(interaction.driverDoor > 0.75, 'driver door should open during exit');
  await capture('cybercab-exiting');
  await page.evaluate(() => window.bayside.advance(1.5));
  interaction = await page.evaluate(() => window.bayside.vehicleInteractionDiagnostics());
  assert.equal(interaction.mode, 'foot', 'exit should finish in walking mode');
  assert.equal(interaction.personVisible, true, 'player should be outside the car after exit');
  assert.ok(interaction.driverDoor < 0.01, 'driver door should close after exit');

  assert.equal(
    await page.evaluate(() => window.bayside.prepareVehicleInteraction()),
    true,
    'player should be able to return to the driver door',
  );
  await page.evaluate(() => window.bayside.key('KeyF'));
  await page.evaluate(() => window.bayside.advance(2.1));
  assert.equal((await page.evaluate(() => window.bayside.state())).mode, 'drive',
    'player should be able to enter the car again after exiting');

  // Verify that the existing camera cycle exposes the driver cockpit and both hands.
  await page.evaluate(() => window.bayside.setting({ camera: 3 }));
  await pumpFrames(1);
  interaction = await page.evaluate(() => window.bayside.vehicleInteractionDiagnostics());
  assert.equal(interaction.driverHandsVisible, true, 'first-person should show the driver arms and hands');
  assert.equal(interaction.externalModelVisible, false, 'first-person should reveal the cockpit rather than the exterior shell');

  await page.evaluate(() => window.bayside.input({ steer: 0.8 }));
  await page.evaluate(() => window.bayside.advance(0.45));
  interaction = await page.evaluate(() => window.bayside.vehicleInteractionDiagnostics());
  assert.ok(Math.abs(interaction.debugSteerInput) > 0.1,
    'debug driving input should reach the vehicle controller');
  assert.ok(Math.abs(interaction.controllerSteerAngle) > 0.1,
    'vehicle controller should produce a non-zero steering angle');
  assert.ok(Math.abs(interaction.frontWheelSteer) > 0.1,
    'front wheels should receive the controller steering angle');
  await pumpFrames(2);
  interaction = await page.evaluate(() => window.bayside.vehicleInteractionDiagnostics());
  assert.ok(Math.abs(interaction.steeringWheelAngle) > 0.1,
    'steering wheel should rotate in the rendered frame after player steering');
  assert.ok(Math.abs(interaction.driverHandsSteer) > 0.05,
    'driver hands should follow the steering wheel');
  assert.ok(
    Math.abs(interaction.driverHandsSteer - interaction.steeringWheelAngle * 0.82) < 0.01,
    'driver hands should stay synchronized with the steering wheel pivot',
  );
  await page.evaluate(() => window.bayside.input(null));
  await capture('cybercab-first-person');
  await page.evaluate(() => window.bayside.setting({ camera: 1 }));

  // Start the dynamic vehicle on a clear, straight section of Marine Drive.
  // This separates the player-car physics from garage door/wall colliders.
  await page.evaluate(() => window.bayside.teleport(40, 1200, Math.PI / 2));
  for (let segment = 0; segment < 6; segment += 1) {
    await page.evaluate(() => window.bayside.input({ forward: 1 }));
    await page.evaluate(() => window.bayside.advance(0.5));
    const progress = await state();
    console.log('Cybercab road segment', segment + 1, {
      x: progress.x, z: progress.z, speed: progress.speed,
    });
  }
  await page.evaluate(() => window.bayside.input(null));
  const moving = await state();
  assert.ok(Math.abs(moving.speed) > 3, `Cybercab did not accelerate: ${moving.speed}`);
  await capture('cybercab-sport-driving');

  // Exercise the actual player autopilot over the Bayside-to-Vice Coast causeway.
  await page.evaluate(() => window.bayside.teleport(40, 1200, Math.PI / 2));
  const autopilotStarted = await page.evaluate(() => window.bayside.drive('vc_ocean_s'));
  assert.equal(autopilotStarted, true, 'autopilot should route from Bayside to Vice Coast');
  const routeStart = await page.evaluate(() => window.bayside.robotaxi());
  assert.ok(routeStart.auto?.length > 500, 'cross-city autopilot should create a substantial route');
  for (let segment = 0; segment < 8; segment += 1) {
    await page.evaluate(() => window.bayside.advance(0.5));
  }
  const routeProgress = await page.evaluate(() => window.bayside.robotaxi());
  assert.ok(routeProgress.auto, 'autopilot should remain engaged during the first route segment');
  assert.ok(routeProgress.auto.s > routeStart.auto.s + 1, 'autopilot route progress should advance');
  assert.ok(routeProgress.auto.error < 6, 'autopilot should remain close to the route corridor');
  await page.evaluate(() => window.bayside.cancelAutopilot());
  const routeCancelled = await page.evaluate(() => window.bayside.robotaxi());
  assert.equal(routeCancelled.auto, null, 'autopilot cancellation should release the route cleanly');

  const city = await page.evaluate(() => window.bayside.viceCityDiagnostics());
  assert.equal(city.sourceBuildingCount, 382);
  assert.ok(city.placedBuildingCount > city.sourceBuildingCount * 0.5,
    `Vice Coast should retain most source buildings: ${JSON.stringify(city)}`);
  assert.equal(city.placedBuildingCount, city.heroBuildingCount + city.blockBuildingCount);
  assert.ok(city.placedPalmCount > city.sourcePalmCount * 0.55,
    `most clear source palm placements should render: ${JSON.stringify(city)}`);
  assert.equal(
    city.placedPalmCount,
    Object.values(city.placedPalmSpecies).reduce((sum, count) => sum + count, 0),
    'rendered palm diagnostics should account for every recognised source species',
  );
  assert.ok(city.palmColliderCount > 0 && city.palmColliderCount < city.placedPalmCount,
    'palm collision sampling should stay bounded while all palms render');
  assert.ok(city.placedLampCount > city.sourceLampCount * 0.5,
    `most clear source street lamps should render: ${JSON.stringify(city)}`);
  assert.ok(city.lampColliderCount > 0 && city.lampColliderCount < city.placedLampCount,
    'lamp collision sampling should stay bounded while all lamps render');
  assert.ok(city.placedFurnitureCount > city.sourceFurnitureCount * 0.5,
    `source street furniture should populate sidewalks and plazas: ${JSON.stringify(city)}`);

  // Exercise the same Aurum GLB on the autonomous Robotaxi rendering path.
  await page.evaluate(() => window.bayside.walk(-40, 1203));
  await page.evaluate(() => window.bayside.advance(0.5));
  const ordered = await page.evaluate(() => window.bayside.order(null));
  assert.equal(ordered, true, 'Robotaxi order should succeed beside the Bayside road network');
  await page.evaluate(() => window.bayside.advance(4));
  await pollUntil(
    diagnostics,
    (vehicles) => vehicles.robotaxiActive,
    'active Robotaxi',
  );
  // The model root is toggled by the normal render interpolation path.
  // Invoke that same presentation method once so the smoke check does not
  // depend on requestAnimationFrame scheduling in the headless runner.
  await page.evaluate(() => window.bayside.renderRobotaxi());
  await capture('robotaxi-aurum');

  const finalDiagnostics = await diagnostics();
  assert.equal(finalDiagnostics.robotaxi.assetName, 'aurum_cab');
  assert.equal(finalDiagnostics.robotaxi.hasExternalModel, true);
  assert.equal(finalDiagnostics.robotaxi.visible, true);
  assert.equal(finalDiagnostics.robotaxi.wheelRigCount, 4);
  assert.equal(finalDiagnostics.robotaxi.animatedWheelRigVisible, true);
  assert.equal(finalDiagnostics.robotaxiActive, true);

  // Remove traffic for this deterministic fare-path test, then restore the
  // normal density once the trip and fare record have been verified.
  await page.evaluate(() => window.bayside.traffic('off'));

  // Complete a real passenger trip: pickup, board, local destination, fare,
  // history record, and exit back to walking mode.
  const tripStart = await page.evaluate(() => window.bayside.robotaxi());
  const moneyBeforeTrip = tripStart.money;
  const ridesBeforeTrip = tripStart.stats.rides;
  let pickupState = tripStart;
  for (let attempt = 0; attempt < 12 && pickupState.cab?.phase !== 'waiting'; attempt += 1) {
    await page.evaluate(() => window.bayside.advance(10));
    pickupState = await page.evaluate(() => window.bayside.robotaxi());
  }
  assert.equal(pickupState.cab?.phase, 'waiting',
    `Robotaxi should reach the passenger pickup: ${JSON.stringify(pickupState.cab)}`);

  await page.evaluate(() => {
    const cab = window.bayside.robotaxi().cab;
    window.bayside.walk(cab.x, cab.z);
  });
  await page.evaluate(() => window.bayside.key('KeyF'));
  const boarded = await page.evaluate(() => window.bayside.robotaxi());
  assert.equal(boarded.mode, 'ride', 'F should board the waiting Robotaxi');
  assert.equal(boarded.cab?.phase, 'aboard', 'boarding should change the cab phase to aboard');

  const destinationSet = await page.evaluate(() => window.bayside.setRobotaxiDestination('depot'));
  assert.equal(destinationSet, true, 'passenger should be able to set a nearby Bayside destination');
  const rideStarted = await page.evaluate(() => window.bayside.startRobotaxiRide());
  assert.equal(rideStarted, true, 'Robotaxi should depart for the selected destination');

  let arrived = await page.evaluate(() => window.bayside.robotaxi());
  for (let attempt = 0; attempt < 16 && arrived.cab?.phase !== 'arrived'; attempt += 1) {
    await page.evaluate(() => window.bayside.advance(8));
    arrived = await page.evaluate(() => window.bayside.robotaxi());
  }
  assert.equal(arrived.cab?.phase, 'arrived',
    `Robotaxi should reach the Courier depot: ${JSON.stringify(arrived.cab)}`);
  assert.equal(arrived.stats.rides, ridesBeforeTrip + 1, 'completed ride should increment ride statistics');
  assert.equal(arrived.history[0]?.kind, 'robotaxi', 'completed trip should be saved in ride history');
  assert.equal(arrived.history[0]?.to, 'Courier depot');
  assert.ok(arrived.history[0]?.money < 0, 'completed Robotaxi history should record the fare as a debit');

  await page.evaluate(() => window.bayside.leaveRobotaxi());
  const exited = await page.evaluate(() => window.bayside.robotaxi());
  assert.equal(exited.mode, 'foot', 'passenger should return to on-foot mode after exit');
  assert.equal(exited.cab?.phase, 'leaving', 'cab should begin its departure after passenger exit');
  await page.evaluate(() => window.bayside.traffic('normal'));

  const skyReadings = [];
  const skyMoments = [
    ['day', 12, 'midday'],
    ['sunset', 18, 'sunset'],
    ['night', 23, 'night'],
    ['sunrise', 5.8, 'sunrise'],
    ['morning', 9, 'morning'],
    ['afternoon', 15, 'afternoon'],
    ['blueHour', 19.1, 'blueHour'],
  ];
  for (const [label, hour, expectedPhase] of skyMoments) {
    await page.evaluate((value) => window.bayside.time(value), hour);
    // Invoke the same sky update method used by the renderer to make this
    // state check deterministic even on throttled background/headless tabs.
    await page.evaluate(() => window.bayside.renderSky());
    const sky = await page.evaluate(() => window.bayside.skyDiagnostics());
    const vice = await page.evaluate(() => window.bayside.viceCityDiagnostics());
    skyReadings.push({
      label,
      expectedPhase,
      ...sky,
      lampGlowMaterialCount: vice.lampGlowMaterialCount,
      lampGlowIntensity: vice.lampGlowIntensity,
    });
  }
  assert.ok(skyReadings[0].night < 0.05, 'midday should use the day sky profile');
  assert.ok(skyReadings[1].night > 0.1 && skyReadings[1].night < 0.95, 'sunset should blend day and night');
  assert.ok(skyReadings[2].night > 0.95, 'late night should use the night sky profile');
  assert.ok(skyReadings[0].lampGlowMaterialCount > 0, 'Vice Coast streetlamp GLB should expose cloned glow materials');
  assert.equal(skyReadings[0].lampGlowIntensity, 0, 'Vice Coast streetlamp bulbs should be dark at midday');
  assert.ok(skyReadings[1].lampGlowIntensity > 0, 'Vice Coast streetlamp bulbs should begin glowing at sunset');
  assert.ok(skyReadings[2].lampGlowIntensity > skyReadings[1].lampGlowIntensity,
    'Vice Coast streetlamp bulb glow should increase into the night');
  for (const reading of skyReadings) {
    assert.equal(reading.bloom.enabled, true, 'high-quality renderer should enable bloom');
    assert.ok(reading.bloom.threshold >= 2.3 && reading.bloom.threshold <= 4.5);
  }
  assert.ok(skyReadings[0].bloom.threshold > skyReadings[2].bloom.threshold);
  assert.ok(skyReadings[0].bloom.strength < skyReadings[2].bloom.strength);

  // Graphics Module 3: HDRI sky and atmosphere across all seven phases.
  for (const reading of skyReadings) {
    assert.equal(reading.phase, reading.expectedPhase,
      `${reading.label} should be reported as ${reading.expectedPhase} (got ${reading.phase})`);
    assert.equal(reading.quality, 'high');
    assert.equal(reading.cloudLayers, 3, 'high quality should draw cirrus, cumulus and storm cloud layers');
    assert.equal(reading.cloudOctaves, 4);
    assert.equal(reading.cirrusOctaves, 3);
    assert.equal(reading.stormOctaves, 2);
    assert.equal(reading.cloudSelfShadow, 1);
    assert.ok(reading.fogDensity > 0 && reading.fogDensity <= 0.001,
      `fog density should stay in the bounded haze range: ${reading.fogDensity}`);
    assert.ok(reading.fogColor.every(Number.isFinite) && reading.fogColor.some((c) => c > 0),
      'fog colour should follow the horizon radiance');
    assert.ok(reading.environmentIntensity > 0, 'PMREM environment light should be active in every phase');
    assert.ok(reading.environmentTargetWidth > 0 && reading.environmentRefreshes > 0,
      'PMREM environment lighting should have a live target');
    assert.ok(reading.hemiIntensity > 0, 'hemisphere sky fill should stay active in every phase');
  }
  assert.deepEqual(skyReadings.map((reading) => reading.phase),
    ['midday', 'sunset', 'night', 'sunrise', 'morning', 'afternoon', 'blueHour'],
    'all seven day phases should be reachable through the shared day-night clock');
  for (let i = 1; i < skyReadings.length; i += 1) {
    assert.ok(skyReadings[i].environmentRefreshes > skyReadings[i - 1].environmentRefreshes,
      `time change to ${skyReadings[i].phase} should refresh the PMREM environment`);
  }
  assert.ok(skyReadings[0].daylightIntensity > skyReadings[6].daylightIntensity,
    'daylight key light should be stronger at midday than at blue hour');
  assert.ok(skyReadings[0].sunElevation > 0.6, 'midday sun should stand high above the horizon');
  assert.ok(skyReadings[2].night > 0.95 && skyReadings[2].moonIntensity > 0.5,
    'night should hand the key light to the moon');
  assert.ok(skyReadings[4].daylightIntensity > 2.5 && skyReadings[5].daylightIntensity > 2.5,
    'morning and afternoon should keep strong daylight');
  // Rendering the same moment again must not waste a PMREM capture.
  const refreshesAtBlueHour = skyReadings[6].environmentRefreshes;
  await page.evaluate(() => window.bayside.renderSky());
  const repeatSky = await page.evaluate(() => window.bayside.skyDiagnostics());
  assert.equal(repeatSky.environmentRefreshes, refreshesAtBlueHour,
    'steady state should not refresh the environment map again');

  // Rain raises the wetness state, updates the rain particle system and then
  // lets the same road shader begin drying after the weather clears.
  await page.evaluate(() => window.bayside.time(12));
  await page.evaluate(() => window.bayside.renderSky());
  const clearNoonSky = await page.evaluate(() => window.bayside.skyDiagnostics());
  await page.evaluate(() => window.bayside.setting({ weather: 'rain' }));
  await page.evaluate(() => window.bayside.advance(6));
  await page.evaluate(() => window.bayside.syncWeatherView());
  const rainyWeather = await page.evaluate(() => window.bayside.weatherDiagnostics());
  assert.ok(rainyWeather.rain > 0.95, 'rain setting should reach full rainfall');
  assert.ok(rainyWeather.wet > 0.5, 'rain should wet the road surface state');
  assert.equal(rainyWeather.dropletsVisible, true, 'rain particles should become visible');
  assert.ok(rainyWeather.wetUniform > 0.5, 'wetness uniform should reach the road material shaders');
  assert.ok(rainyWeather.rainUniform > 0.95, 'rain intensity uniform should reach the particle shader');
  assert.ok(rainyWeather.reflectionWidth > 1 && rainyWeather.reflectionHeight > 1,
    'wet-road reflection target should be allocated at runtime');
  await page.evaluate(() => window.bayside.renderSky());
  const rainySky = await page.evaluate(() => window.bayside.skyDiagnostics());
  assert.ok(rainySky.phase === 'midday', 'rain test should run at midday');
  assert.ok(rainySky.overcast > 0.9, `rain should push the sky into full overcast: ${rainySky.overcast}`);
  assert.ok(rainySky.cloudCoverage > 0.85, 'overcast should close the cloud deck');
  assert.ok(rainySky.cloudThreshold < clearNoonSky.cloudThreshold, 'storm clouds should lower the cloud threshold');
  assert.ok(rainySky.fogDensity > clearNoonSky.fogDensity, 'rain should thicken aerial perspective');
  assert.ok(rainySky.fogDensity <= 0.001, 'rain fog density should stay bounded for depth');
  assert.ok(rainySky.daylightIntensity < clearNoonSky.daylightIntensity * 0.4,
    'rain clouds should dim the sun key light');
  assert.ok(rainySky.daylightIntensity > 0.5, 'overcast midday should keep some daylight');
  assert.ok(rainySky.hemiIntensity > clearNoonSky.hemiIntensity, 'overcast should raise the soft sky fill');
  assert.ok(rainySky.environmentIntensity < clearNoonSky.environmentIntensity,
    'rain should reduce environment light');

  await page.evaluate(() => window.bayside.setting({ weather: 'clear' }));
  await page.evaluate(() => window.bayside.advance(2));
  await page.waitForTimeout(250);
  const dryingWeather = await page.evaluate(() => window.bayside.weatherDiagnostics());
  assert.ok(dryingWeather.rain < rainyWeather.rain, 'rain intensity should decay after clearing weather');
  assert.ok(dryingWeather.wet < rainyWeather.wet, 'wet road state should begin drying after rain ends');
  await page.evaluate(() => window.bayside.renderSky());
  const dryingSky = await page.evaluate(() => window.bayside.skyDiagnostics());
  assert.ok(dryingSky.overcast < rainySky.overcast, 'clearing weather should open the cloud deck again');
  assert.ok(dryingSky.cloudCoverage < rainySky.cloudCoverage, 'cloud coverage should fall after rain');
  assert.ok(dryingSky.fogDensity < rainySky.fogDensity && dryingSky.fogDensity > clearNoonSky.fogDensity,
    'fog should thin as the weather clears');
  assert.ok(dryingSky.daylightIntensity > rainySky.daylightIntensity, 'daylight should return as clouds clear');

  // Module 13: every weather type renders in the real game without losing the frame,
  // and fog visibly thickens the scene fog. Restores clear weather afterwards.
  for (const type of ['partlyCloudy', 'overcast', 'lightRain', 'fog', 'clear']) {
    const sample = await page.evaluate((id) => {
      window.bayside.setWeather(id, { immediate: true });
      window.bayside.advance(0.5);
      window.bayside.renderSky();
      window.bayside.syncWeatherView();
      window.bayside.renderFrame();
      return { weather: window.bayside.weatherDiagnostics(), sky: window.bayside.skyDiagnostics() };
    }, type);
    assert.equal(sample.weather.type, type);
    assert.equal(sample.weather.dropletsVisible, type === 'lightRain', `rain particles during ${type}`);
    if (type === 'fog') assert.ok(sample.sky.fogDensity > 0.004, `fog density: ${sample.sky.fogDensity}`);
  }

  // Check real street-light influence in both cities using their existing lamp data.
  // Restore night after the rain (midday) sky check so lamps are expected to glow.
  await page.evaluate(() => window.bayside.time(23));
  await page.evaluate(() => window.bayside.walk(40, 1200));
  await page.evaluate(() => window.bayside.renderSky());
  const baysideLights = await page.evaluate(() => window.bayside.nightLightingDiagnostics().bayside);
  assert.equal(baysideLights.configuredLights, 10);
  assert.ok(baysideLights.availableLampPositions >= 10, 'Bayside must contain enough street lamps');
  assert.ok(baysideLights.activeLights > 0, 'nearby Bayside street lamps should be selected');
  assert.ok(baysideLights.nearestLampDistance < 60, 'a real Bayside street lamp should be near the player');
  assert.ok(baysideLights.totalIntensity > 0, 'Bayside street lights should emit at night');

  await page.evaluate(() => window.bayside.walk(2125, -100));
  await page.evaluate(() => window.bayside.renderSky());
  const nightLights = await page.evaluate(() => window.bayside.nightLightingDiagnostics().vice);
  assert.equal(nightLights.configuredLights, 12);
  assert.ok(nightLights.availableLampPositions >= 12, 'Vice Coast must contain enough street lamps');
  assert.ok(nightLights.activeLights > 0, 'nearby Vice Coast street lamps should be selected');
  assert.ok(nightLights.nearestLampDistance < 90, 'a real Vice Coast street lamp should be near the player');
  assert.ok(nightLights.totalIntensity > 0, 'Vice Coast street lights should emit at night');

  const marinaLights = await page.evaluate(() => window.bayside.nightLightingDiagnostics().marina);
  assert.equal(marinaLights.configuredLights, 6);
  assert.equal(marinaLights.activeLights, 6, 'all marina practical lights should be on at night');
  assert.ok(marinaLights.totalIntensity > 70, 'marina dock lights should illuminate the pier at night');
  await page.evaluate(() => window.bayside.updateMarina(0));
  const marinaBefore = await page.evaluate(() => window.bayside.marinaDiagnostics().boatPositions[0]);
  assert.equal((await page.evaluate(() => window.bayside.marinaDiagnostics().animatedBoats)), 6);
  await page.evaluate(() => window.bayside.updateMarina(2.4));
  const marinaAfter = await page.evaluate(() => window.bayside.marinaDiagnostics().boatPositions[0]);
  assert.notEqual(marinaBefore.y, marinaAfter.y, 'moored boats should respond to the ocean swell');
  assert.ok(Math.abs(marinaAfter.roll) <= 0.009 && Math.abs(marinaAfter.pitch) <= 0.006);

  // Purchase and drive the police interceptor, then test the real KeyJ siren toggle.
  await page.evaluate(() => window.bayside.funds(220000));
  await page.evaluate(() => window.bayside.openGarage());
  await page.waitForSelector('#garage:not([hidden])');
  // The fresh garage starts with two cars and three slots. Expand once via
  // the normal collection UI before purchasing the third Cybercab.
  const expandGarage = page.locator('#garage button[data-a="expand"]');
  await expandGarage.waitFor({ state: 'visible' });
  await expandGarage.evaluate((element) => element.click());
  await page.locator('#garage button[data-a="tab"][data-v="dealer"]').evaluate((element) => element.click());
  await pollUntil(
    () => page.evaluate(() => window.bayside.garageDiagnostics()),
    (garage) => garage.tab === 'dealer',
    'dealership tab after garage reopen',
    15000,
  );
  const garageAfterExpand = await page.evaluate(() => window.bayside.garageDiagnostics());
  assert.ok(garageAfterExpand.capacity > garageAfterExpand.ownedCars,
    `garage should have a free slot after expansion: ${JSON.stringify(garageAfterExpand)}`);
  await clickDealerRow('cybercab-police');
  await pollUntil(
    diagnostics,
    (vehicles) => vehicles.preview?.id === 'cybercab-police',
    'police dealer preview',
  );
  const policeBuy = page.locator('#garage button[data-a="buy"]');
  await policeBuy.waitFor({ state: 'visible' });
  assert.equal(await policeBuy.isEnabled(), true, 'Police interceptor should be affordable');
  await policeBuy.evaluate((element) => element.click());
  await page.locator('#garage button[data-a="drive"]').evaluate((element) => element.click());
  await pollUntil(
    diagnostics,
    (vehicles) => vehicles.player?.id === 'cybercab-police',
    'police player vehicle',
  );
  await page.evaluate(() => window.bayside.teleport(40, 1200, Math.PI / 2));
  await page.evaluate(() => window.bayside.key('KeyJ'));
  await page.evaluate(() => window.bayside.syncPoliceLights());
  let police = await diagnostics();
  assert.equal(police.policeSirenActive, true);
  assert.equal(police.player.id, 'cybercab-police');
  assert.equal(police.policeLightbar.available, true);
  assert.ok(police.policeLightbar.total > 5, 'active siren should energize at least one lightbar colour');
  await page.evaluate(() => window.bayside.key('KeyJ'));
  await page.evaluate(() => window.bayside.syncPoliceLights());
  police = await diagnostics();
  assert.equal(police.policeSirenActive, false);
  assert.ok(police.policeLightbar.total < 1, 'inactive siren should dim the lightbar');

  // Exercise Taxi Mode's automatic offer, pickup/boarding, passenger route,
  // safe-driving stars, fare credit, statistics and ride-history lifecycle.
  await page.evaluate(() => window.bayside.traffic('off'));
  await page.evaluate(() => window.bayside.teleport(40, 1200, Math.PI / 2));
  const taxiStatsBefore = await page.evaluate(() => window.bayside.robotaxi().stats);
  assert.equal(await page.evaluate(() => window.bayside.seedTaxiRandom()), true);
  await page.evaluate(() => window.bayside.taxi(true));
  await page.evaluate(() => window.bayside.advance(2.5));
  let taxiState = await page.evaluate(() => window.bayside.robotaxi());
  assert.ok(taxiState.job, 'Taxi Mode timer should automatically generate a ride request');
  assert.equal(taxiState.taxiOn, true);
  assert.equal(taxiState.job?.phase, 'pickup');
  assert.ok(taxiState.auto, 'Taxi Mode should dispatch the shared autopilot to pickup');

  const destinationAssigned = await page.evaluate(() => window.bayside.setTaxiTestDestination('depot'));
  assert.equal(destinationAssigned, true, 'Taxi Mode should resolve a valid destination route');
  taxiState = await page.evaluate(() => window.bayside.robotaxi());
  assert.ok(taxiState.job.metres > 80 && taxiState.job.metres < 1200,
    `test fare route should be long enough to exercise driving: ${JSON.stringify(taxiState.job)}`);
  assert.ok(taxiState.job.fare >= 200, 'Taxi Mode should calculate a positive fare from route distance');

  // Move the vehicle to the requested curb to exercise the real pickup state
  // transition and pedestrian boarding logic without a long empty approach.
  await page.evaluate(({ x, z, heading }) => window.bayside.teleport(x, z, heading), taxiState.job.person);
  await page.evaluate(() => window.bayside.advance(0.2));
  taxiState = await page.evaluate(() => window.bayside.robotaxi());
  assert.ok(
    ['boarding', 'ride'].includes(taxiState.job?.phase),
    `arrival at pickup should enter passenger boarding: ${JSON.stringify(taxiState.job)}`,
  );
  if (taxiState.job?.phase === 'boarding') {
    await page.evaluate(() => window.bayside.advance(1.5));
    taxiState = await page.evaluate(() => window.bayside.robotaxi());
  }
  assert.equal(taxiState.job?.phase, 'ride', 'passenger should board and begin the fare route');
  assert.ok(taxiState.auto, 'Taxi Mode should engage autopilot for the passenger destination');

  let taxiTrip = taxiState;
  for (let attempt = 0; attempt < 45 && taxiTrip.job?.phase === 'ride'; attempt += 1) {
    await page.evaluate(() => window.bayside.advance(1));
    taxiTrip = await page.evaluate(() => window.bayside.robotaxi());
  }
  assert.equal(taxiTrip.job?.phase, 'alighting',
    `Taxi Mode should arrive and start passenger alighting: ${JSON.stringify(taxiTrip.job)}`);
  assert.equal(taxiTrip.stats.fares, taxiStatsBefore.fares + 1, 'completed fare should increment Taxi Mode fare statistics');
  assert.ok(taxiTrip.stats.earned > taxiStatsBefore.earned, 'completed fare should increase earned income');
  assert.ok(taxiTrip.stats.stars > taxiStatsBefore.stars, 'completed fare should record a passenger rating');
  assert.equal(taxiTrip.history[0]?.kind, 'fare', 'completed Taxi Mode trip should be saved in ride history');
  assert.ok(taxiTrip.history[0]?.money > 0, 'Taxi Mode ride history should record fare income');
  assert.ok(taxiTrip.history[0]?.stars >= 1 && taxiTrip.history[0]?.stars <= 5,
    'Taxi Mode passenger rating should stay within the one-to-five star range');

  await page.evaluate(() => window.bayside.advance(5));
  taxiTrip = await page.evaluate(() => window.bayside.robotaxi());
  assert.equal(taxiTrip.job, null, 'passenger alighting should complete and clear the active job');
  assert.equal(taxiTrip.taxiOn, true, 'Taxi Mode should remain enabled for subsequent requests');
  await page.evaluate(() => window.bayside.taxi(false));
  assert.equal((await page.evaluate(() => window.bayside.robotaxi())).taxiOn, false,
    'Taxi Mode should switch off cleanly after a completed trip');

  // A fresh request that is still awaiting pickup must be discarded when the
  // player turns Taxi Mode off; it must not leave a fare-autopilot reservation.
  await page.evaluate(() => window.bayside.taxi(true));
  await page.evaluate(() => window.bayside.advance(2.5));
  const pendingTaxiRequest = await page.evaluate(() => window.bayside.robotaxi());
  assert.equal(pendingTaxiRequest.job?.phase, 'pickup');
  await page.evaluate(() => window.bayside.taxi(false));
  const taxiDisabled = await page.evaluate(() => window.bayside.robotaxi());
  assert.equal(taxiDisabled.taxiOn, false);
  assert.equal(taxiDisabled.job, null, 'disabling Taxi Mode should discard a pending request');
  assert.equal(taxiDisabled.own, null, 'disabling Taxi Mode should clear fare autopilot ownership');
  await page.evaluate(() => window.bayside.traffic('normal'));

  const roadInfrastructure = await page.evaluate(() => window.bayside.roadInfrastructureDiagnostics());
  assert.equal(roadInfrastructure.viceRoads, 145);
  assert.equal(roadInfrastructure.sidewalkRoads, 145);

  const trafficInfrastructure = await page.evaluate(() => window.bayside.trafficInfrastructureDiagnostics());
  assert.equal(trafficInfrastructure.viceSignalJunctions, 16);
  assert.equal(trafficInfrastructure.viceSignalHeads, 60);
  assert.equal(trafficInfrastructure.mappedSupplementalPoles, 4);
  assert.equal(trafficInfrastructure.viceCrosswalkApproaches, 60);
  assert.equal(trafficInfrastructure.viceCrosswalkStripes, 360);

  const interiorDiagnostics = await page.evaluate(() => window.bayside.interiorDiagnostics());
  const expectedVenueIds = [
    'hotel-lobby',
    'neon-club',
    'boutique-shop',
    'neon-flamingo-diner',
    'vice-garage',
    'coral-arcade',
  ];
  assert.equal(interiorDiagnostics.rooms.length, expectedVenueIds.length);
  assert.equal(interiorDiagnostics.entrances.length, expectedVenueIds.length);
  assert.deepEqual(
    interiorDiagnostics.rooms.map((room) => room.id).sort(),
    [...expectedVenueIds].sort(),
    'all six Module 9 venues should be available in the browser runtime',
  );
  for (const entrance of interiorDiagnostics.entrances) {
    await page.evaluate(({ x, z }) => window.bayside.walk(x, z), { x: entrance.x, z: entrance.z });
    await page.evaluate(() => window.bayside.key('KeyE'));
    let interior = await page.evaluate(() => window.bayside.interiorDiagnostics());
    assert.equal(interior.inside, entrance.id, `could not enter ${entrance.id}`);
    const room = interior.rooms.find((candidate) => candidate.id === entrance.id);
    assert.ok(room?.visible, `${entrance.id} room should become visible`);
    await page.evaluate(({ x, z }) => window.bayside.walk(x, z), room.exit);
    await page.evaluate(() => window.bayside.key('KeyE'));
    interior = await page.evaluate(() => window.bayside.interiorDiagnostics());
    assert.equal(interior.inside, null, `${entrance.id} should exit back outside`);
    assert.equal(interior.returnPose, null, 'interior return pose should be cleared on exit');
    const outside = await page.evaluate(() => window.bayside.state());
    assert.ok(Math.hypot(outside.foot[0] - entrance.x, outside.foot[2] - entrance.z) < 0.1);
  }

  // Graphics Module 3: quality tiers change cloud detail, shadows and PMREM cadence
  // through uniforms and presets only.
  await page.evaluate(() => window.bayside.time(12));
  await page.evaluate(() => window.bayside.renderSky());
  const qualitySky = {};
  const qualityShadows = {};
  const qualityAo = {};
  const qualityPbr = {};
  for (const tier of ['low', 'medium', 'high']) {
    await page.evaluate((value) => window.bayside.setting({ quality: value }), tier);
    await page.evaluate(() => window.bayside.renderSky());
    // Render one real frame per tier so the AO shader compiles and executes.
    await page.evaluate(() => window.bayside.renderFrame());
    qualitySky[tier] = await page.evaluate(() => window.bayside.skyDiagnostics());
    qualityShadows[tier] = await page.evaluate(() => window.bayside.shadowDiagnostics());
    qualityAo[tier] = await page.evaluate(() => window.bayside.aoDiagnostics());
    qualityPbr[tier] = await page.evaluate(() => window.bayside.pbrDiagnostics());
  }
  // Graphics Module 6: each quality tier swaps procedural PBR texture resolution,
  // anisotropy and memory for every registered material.
  assert.equal(qualityPbr.low.textureSize, 128);
  assert.equal(qualityPbr.low.anisotropy, 4);
  assert.equal(qualityPbr.medium.textureSize, 256);
  assert.equal(qualityPbr.medium.anisotropy, 8);
  assert.equal(qualityPbr.high.textureSize, 512);
  assert.equal(qualityPbr.high.anisotropy, 16);
  assert.ok(qualityPbr.low.textureBytes > 0);
  assert.ok(qualityPbr.low.textureBytes < qualityPbr.medium.textureBytes
    && qualityPbr.medium.textureBytes < qualityPbr.high.textureBytes,
    'PBR texture memory increases with quality');
  for (const tier of ['low', 'medium', 'high']) {
    assert.equal(qualityPbr[tier].module, 'PBR_MATERIALS');
    assert.equal(qualityPbr[tier].quality, tier);
    assert.ok(qualityPbr[tier].textureSets >= 10, `${tier} should reuse cached texture sets`);
    assert.ok(qualityPbr[tier].enhancedMaterials >= 20, `${tier} should keep enhanced materials registered`);
    assert.ok(qualityPbr[tier].createdMaterials > 0, `${tier} should keep library-owned materials registered`);
  }
  const surfaceHigh = await page.evaluate(() => window.bayside.surfaceMaterialDiagnostics());
  for (const name of ['road', 'asphalt', 'paver', 'concrete']) {
    assert.equal(surfaceHigh[name].roughnessSize, 512, `${name} roughness should be re-applied at 512px on high`);
    assert.equal(surfaceHigh[name].pbrQuality, 'high');
  }
  // Graphics Module 5: GTAO on every tier, always after the scene and before bloom/output.
  assert.equal(qualityAo.low.technique, 'GTAO');
  assert.equal(qualityAo.low.composer, true, 'low quality uses the post chain for AO');
  assert.equal(qualityAo.low.resolutionScale, 0.5, 'low AO renders at half resolution');
  assert.equal(qualityAo.low.samples, 8);
  assert.equal(qualityAo.low.directions, 2);
  assert.equal(qualityAo.low.steps, 4);
  assert.ok(Math.abs(qualityAo.low.radius - 0.55) < 1e-9);
  assert.equal(qualityAo.low.denoisePasses, 1);
  assert.deepEqual(qualityAo.low.passOrder, ['scene', 'ao', 'output']);
  assert.equal(qualityAo.medium.technique, 'GTAO');
  assert.equal(qualityAo.medium.composer, true);
  assert.equal(qualityAo.medium.resolutionScale, 0.75);
  assert.equal(qualityAo.medium.samples, 15);
  assert.equal(qualityAo.medium.directions, 3);
  assert.equal(qualityAo.medium.steps, 5);
  assert.ok(qualityAo.medium.radius > qualityAo.low.radius);
  assert.deepEqual(qualityAo.medium.passOrder, ['scene', 'godRays', 'ao', 'output']);
  assert.equal(qualityAo.high.technique, 'GTAO');
  assert.equal(qualityAo.high.composer, true);
  assert.equal(qualityAo.high.resolutionScale, 1);
  assert.equal(qualityAo.high.samples, 24);
  assert.equal(qualityAo.high.directions, 4);
  assert.equal(qualityAo.high.steps, 6);
  assert.equal(qualityAo.high.denoisePasses, 2);
  assert.deepEqual(qualityAo.high.passOrder, ['scene', 'godRays', 'ao', 'bloom', 'output'],
    'God rays must precede AO, and AO must run before bloom and output/tone mapping');
  assert.equal(qualityAo.high.aoWidth, qualityAo.high.fullWidth, 'high AO runs at full resolution');
  assert.ok(qualityAo.low.aoWidth < qualityAo.medium.aoWidth && qualityAo.medium.aoWidth < qualityAo.high.aoWidth,
    'AO resolution increases with quality');
  assert.ok(qualityAo.low.memoryBytes < qualityAo.medium.memoryBytes
    && qualityAo.medium.memoryBytes < qualityAo.high.memoryBytes, 'AO target memory scales with quality');
  for (const tier of ['low', 'medium', 'high']) {
    assert.equal(qualityAo[tier].enabled, true, `${tier} AO should be enabled`);
    assert.ok(qualityAo[tier].renders >= 1, `${tier} AO pass should execute on a rendered frame`);
    assert.equal(qualityAo[tier].depthSource, 'sceneDepthTexture');
    assert.equal(qualityAo[tier].normalSource, 'depthReconstruction');
    assert.equal(qualityAo[tier].targets, 2);
    assert.ok(qualityAo[tier].aoWidth >= 1 && qualityAo[tier].aoHeight >= 1);
    assert.ok(qualityAo[tier].intensity > 0 && qualityAo[tier].intensity <= 0.95,
      'AO stays subtle and does not darken the whole scene');
  }
  assert.ok(qualityAo.low.memoryBytes > 0);
  assert.equal(qualitySky.low.quality, 'low');
  assert.equal(qualitySky.low.cloudLayers, 2);
  assert.equal(qualitySky.low.cloudOctaves, 2);
  assert.equal(qualitySky.low.cirrusOctaves, 2);
  assert.equal(qualitySky.low.stormOctaves, 1);
  assert.equal(qualitySky.low.cloudSelfShadow, 0);
  assert.equal(qualitySky.low.shadowSize, 1024, 'low quality should keep a fast single-cascade shadow map');
  assert.equal(qualitySky.medium.quality, 'medium');
  assert.equal(qualitySky.medium.cloudLayers, 3);
  assert.equal(qualitySky.medium.cloudOctaves, 3);
  assert.equal(qualitySky.medium.cirrusOctaves, 2);
  assert.equal(qualitySky.medium.stormOctaves, 2);
  assert.equal(qualitySky.medium.cloudSelfShadow, 1);
  assert.equal(qualitySky.medium.shadowSize, 1280);
  assert.equal(qualitySky.high.quality, 'high');
  assert.equal(qualitySky.high.cloudLayers, 3);
  assert.equal(qualitySky.high.cloudOctaves, 4);
  assert.equal(qualitySky.high.cirrusOctaves, 3);
  assert.equal(qualitySky.high.stormOctaves, 2);
  assert.equal(qualitySky.high.cloudSelfShadow, 1);
  assert.equal(qualitySky.high.shadowSize, 1536);
  assert.equal(qualityShadows.low.cascadeCount, 1, 'low quality uses one cascade');
  assert.equal(qualityShadows.medium.cascadeCount, 2, 'medium quality uses two cascades');
  assert.equal(qualityShadows.high.cascadeCount, 3, 'high quality uses three cascades');
  assert.equal(qualityShadows.low.mapSize, 1024);
  assert.equal(qualityShadows.medium.mapSize, 1280);
  assert.equal(qualityShadows.high.mapSize, 1536);
  assert.equal(qualityShadows.low.shadowDistance, 65);
  assert.equal(qualityShadows.medium.shadowDistance, 115);
  assert.equal(qualityShadows.high.shadowDistance, 180);
  assert.equal(qualityShadows.low.updateIntervalFrames, 3);
  assert.equal(qualityShadows.medium.updateIntervalFrames, 2);
  assert.equal(qualityShadows.high.updateIntervalFrames, 1);
  assert.equal(qualityShadows.low.filter, 'basic');
  assert.equal(qualityShadows.high.filter, 'pcf');
  assert.equal(qualityShadows.low.rendererShadowMapType, 0, 'low quality uses the basic filter');
  assert.equal(qualityShadows.high.rendererShadowMapType, 1, 'high quality uses PCF filtering');
  assert.ok(qualityShadows.high.contact.vehicleInstances >= 2, 'player car and Robotaxi should carry contact shadows');
  assert.ok(qualityShadows.high.contact.groundInstances > 0, 'world objects should carry ground contact AO');
  assert.equal(qualityShadows.high.contact.groundBatches >= 2, true, 'Bayside and Vice Coast should each batch their contact AO');
  assert.equal(qualityShadows.high.lightSource, 'sun');

  // Night shadows follow the moon, never the sun.
  await page.evaluate(() => window.bayside.time(23));
  await page.evaluate(() => window.bayside.renderSky());
  await page.evaluate(() => window.bayside.renderSky());
  const nightShadows = await page.evaluate(() => ({
    shadows: window.bayside.shadowDiagnostics(),
    moon: window.bayside.skyDiagnostics().moonDirection,
    sun: window.bayside.skyDiagnostics().sunDirection,
  }));
  assert.equal(nightShadows.shadows.lightSource, 'moon', 'night shadows must follow the moon light');
  const nightDotSun = nightShadows.shadows.direction[0] * nightShadows.sun[0]
    + nightShadows.shadows.direction[1] * nightShadows.sun[1]
    + nightShadows.shadows.direction[2] * nightShadows.sun[2];
  const nightDotMoon = nightShadows.shadows.direction[0] * nightShadows.moon[0]
    + nightShadows.shadows.direction[1] * nightShadows.moon[1]
    + nightShadows.shadows.direction[2] * nightShadows.moon[2];
  assert.ok(nightDotMoon > 0.99, 'night shadow direction must match the moon direction');
  assert.ok(nightDotSun < -0.5, 'night shadow direction must not follow the sun');
  await page.evaluate(() => window.bayside.time(12));
  await page.evaluate(() => window.bayside.renderSky());
  await page.evaluate(() => window.bayside.setting({ quality: 'high' }));
  await page.evaluate(() => window.bayside.renderSky());
  assert.ok(qualitySky.low.environmentTargetWidth > 0 && qualitySky.high.environmentTargetWidth > 0,
    'every quality tier should keep a live PMREM target');
  assert.ok(qualitySky.medium.environmentRefreshes > qualitySky.low.environmentRefreshes,
    'switching quality should refresh the environment map');
  assert.ok(qualitySky.high.environmentRefreshes > qualitySky.medium.environmentRefreshes,
    'restoring high quality should refresh the environment map');
  assert.equal(qualitySky.high.bloom.enabled, true, 'high quality should restore bloom');

  console.log('Cybercab browser checks passed', {
    dealerModels: expected.map(([id]) => id),
    playerVehicle: finalDiagnostics.player,
    robotaxi: finalDiagnostics.robotaxi,
    speed: moving.speed,
    skyReadings,
    rainySky,
    dryingSky,
    qualitySky,
    qualityShadows,
    qualityAo,
    nightShadows,
    baysideLights,
    nightLights,
    policeSiren: police.policeSirenActive,
    policeLightbar: police.policeLightbar,
    interiors: interiorDiagnostics.rooms.map((room) => room.id),
    roadInfrastructure,
    trafficInfrastructure,
  });
};

module.exports.manualRaf = true;
