const assert = require('node:assert/strict');
const fs = require('node:fs');

module.exports = async (page, outDir) => {
  await page.waitForFunction(() => typeof window.bayside?.streetscapeDiagnostics === 'function', null, { timeout: 120000 });
  await page.evaluate(() => window.bayside.renderSky());
  const day = await page.evaluate(() => window.bayside.streetscapeDiagnostics());
  assert.equal(day.module, 'STREETSCAPE_MODULE_15');
  assert.ok(day.placements > 1000, `expected a populated streetscape: ${JSON.stringify(day.counts)}`);
  assert.ok(day.triangles > 0);
  assert.ok(day.drawCalls > 0 && day.drawCalls < 500, `unexpected streetscape draw calls: ${day.drawCalls}`);
  assert.equal(day.validation.ok, true, JSON.stringify(day.validation));
  for (const kind of ['manhole', 'drain', 'patch', 'laneDash', 'zebra', 'curb', 'bench', 'bin', 'busStop', 'bikeRack', 'utility', 'lamp', 'bollard', 'barrier']) {
    assert.ok(day.kinds[kind] > 0, `browser scene is missing ${kind}`);
  }
  assert.ok(day.collisionProxies >= 0);

  const infrastructure = await page.evaluate(() => window.bayside.roadInfrastructureDiagnostics());
  assert.equal(infrastructure.viceRoads, 145);
  assert.equal(infrastructure.sidewalkRoads, 145);
  const traffic = await page.evaluate(() => window.bayside.trafficInfrastructureDiagnostics());
  assert.equal(traffic.viceCrosswalkStripes, 360);
  const stops = await page.evaluate(() => window.bayside.cybercabStopDiagnostics());
  assert.equal(stops.count, 10);
  assert.ok(stops.stops.every((stop) => stop.laneAccess && stop.laneDistance <= 120));
  for (const stopId of ['stop_04', 'stop_neon_club_dropoff', 'stop_08']) {
    const route = await page.evaluate((id) => window.bayside.cybercabStopDiagnostics(id).route, stopId);
    assert.ok(route?.routeable && route.metres > 0,
      `representative Robotaxi route ${stopId} should be connected: ${JSON.stringify(route)}`);
  }
  const curbs = await page.evaluate(() => window.bayside.cybercabCurbDiagnostics());
  assert.equal(curbs.count, 12);
  assert.ok(curbs.zones.every((zone) => zone.laneAccess && zone.laneDistance <= 2));
  for (const zoneId of ['od_curb_neon_club_dropoff', 'od_curb_bayside_diner', 'ret_curb_nb_01', 'ret_curb_sb_01']) {
    const route = await page.evaluate((id) => window.bayside.cybercabCurbDiagnostics(id).route, zoneId);
    assert.ok(route?.routeable && route.metres > 0 && route.selectedZoneId === zoneId,
      `source curb route ${zoneId} should reach its dedicated zone: ${JSON.stringify(route)}`);
  }

  const capture = process.env.CAPTURE_STREETSCAPE_SCREENSHOT === '1';
  if (capture) {
    fs.mkdirSync(outDir, { recursive: true });
    const data = await page.evaluate(() => window.bayside.snapshot());
    fs.writeFileSync(`${outDir}/streetscape-day.png`, Buffer.from(data.split(',')[1], 'base64'));
  }

  await page.evaluate(() => window.bayside.time(22));
  await page.evaluate(() => window.bayside.renderSky());
  const night = await page.evaluate(() => window.bayside.streetscapeDiagnostics());
  assert.equal(night.night, 1);
  assert.equal(night.validation.ok, true);

  if (capture) {
    const data = await page.evaluate(() => window.bayside.snapshot());
    fs.writeFileSync(`${outDir}/streetscape-night.png`, Buffer.from(data.split(',')[1], 'base64'));
  }
  console.log(JSON.stringify({ streetscape: { placements: day.placements, drawCalls: day.drawCalls, triangles: day.triangles, visibleDetailChunks: day.visibleDetailChunks, collisionProxies: day.collisionProxies, night: night.night } }));
};
