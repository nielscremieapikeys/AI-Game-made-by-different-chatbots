// Loading and gameplay smoke: node tools/smoke-loading.cjs (built dist + Playwright).
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', 'dist');
const types = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary',
  '.ogg': 'audio/ogg', '.jpg': 'image/jpeg', '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root) || !fs.existsSync(file)) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.listen(0, async () => {
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  const requests = [];
  page.on('pageerror', (error) => errors.push(error.stack || error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('response', (response) => response.status() >= 400 && errors.push(`${response.status()} ${response.url()}`));
  page.on('request', (request) => requests.push(request.url()));
  const delay = Number(process.env.LOADING_SMOKE_DELAY_MS ?? 1500);
  if (delay > 0) {
    await page.route('**/assets/bayside/models.bin', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, delay));
      await route.continue();
    });
  }

  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/?debug`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('#loading-screen')?.dataset.scene, null, {
      polling: 100, timeout: 30000,
    });
    const during = await page.evaluate(() => ({
      scene: document.querySelector('#loading-screen').dataset.scene,
      phase: document.querySelector('#loading-phase').textContent,
      percent: document.querySelector('#loading-percent').textContent,
      loadingHidden: document.querySelector('#loading-screen').hidden,
      cinematicHidden: document.querySelector('#cinematic').hidden,
    }));
    assert.ok(during.scene, 'a cinematic scene should be visible during loading');
    assert.equal(during.loadingHidden, false);
    assert.equal(during.cinematicHidden, false);
    assert.ok(requests.some((url) => url.includes('cinematicPlayer-')), 'the independent cinematic chunk should load');

    await page.waitForFunction(() => window.bayside, null, { polling: 100, timeout: 120000 });
    const after = await page.evaluate(() => ({
      loadingHidden: document.querySelector('#loading-screen').hidden,
      cinematicHidden: document.querySelector('#cinematic').hidden,
      playDisabled: document.querySelector('#title button').disabled,
    }));
    assert.equal(after.loadingHidden, true, 'loading overlay should close after Game.start');
    assert.equal(after.cinematicHidden, true, 'cinematic canvas should close after Game.start');
    assert.equal(after.playDisabled, false, 'start menu should be enabled');

    const assets = await page.evaluate(() => window.bayside.assetDiagnostics());
    assert.equal(assets.viceDataLoaded, true);
    assert.equal(assets.loadedViceModels.length, 13);

    // Logic checks use manual deterministic steps; rendering is not required for
    // these assertions and remains separately covered by the startup smoke.
    await page.evaluate(() => window.bayside.drawing(false));
    const state = () => page.evaluate(() => window.bayside.state());
    const wait = (seconds) => page.evaluate((value) => window.bayside.advance(value), seconds);
    await page.evaluate(() => window.bayside.play());
    await wait(1);
    const start = await state();
    await page.evaluate(() => window.bayside.input({ forward: 1 }));
    await wait(4);
    const moving = await state();
    await page.evaluate(() => window.bayside.input(null));
    assert.ok(Math.abs(moving.speed) > 3, 'car did not accelerate');
    assert.notDeepEqual([moving.x, moving.z], [start.x, start.z], 'car did not move');

    await page.evaluate(() => window.bayside.key('KeyP'));
    await wait(0.2);
    assert.equal(await page.evaluate(() => document.querySelector('#phone').hidden), false, 'phone did not open');
    await page.evaluate(() => window.bayside.key('KeyP'));
    await wait(0.2);
    assert.equal(await page.evaluate(() => document.querySelector('#phone').hidden), true, 'phone did not close');
    await page.evaluate(() => window.bayside.walk(10, 10));
    await wait(1);
    assert.equal((await state()).mode, 'foot');

    await page.evaluate(() => window.bayside.play());
    await page.evaluate(() => window.bayside.teleport(40, 1200, Math.PI / 2));
    assert.equal(await page.evaluate(() => window.bayside.drive('vc_ocean_s')), true, 'autopilot route should start');
    const routeStart = await page.evaluate(() => window.bayside.robotaxi());
    assert.ok(routeStart.auto?.length > 500, 'cross-city route should be substantial');
    for (let segment = 0; segment < 4; segment += 1) await wait(0.5);
    const routeProgress = await page.evaluate(() => window.bayside.robotaxi());
    assert.ok(routeProgress.auto?.s > routeStart.auto.s + 1, 'autopilot should advance along its route');
    await page.evaluate(() => window.bayside.cancelAutopilot());
    assert.equal((await page.evaluate(() => window.bayside.robotaxi())).auto, null);

    await page.evaluate(() => window.bayside.walk(-40, 1203));
    await wait(0.5);
    assert.equal(await page.evaluate(() => window.bayside.order(null)), true, 'Robotaxi order should succeed');
    await wait(4);
    assert.ok((await page.evaluate(() => window.bayside.robotaxi())).cab, 'Robotaxi should be dispatched');

    await page.evaluate(() => {
      window.bayside.time(23);
      window.bayside.renderSky();
    });
    assert.ok((await page.evaluate(() => window.bayside.skyDiagnostics())).night > 0.99, 'night should be active');
    await page.evaluate(() => {
      window.bayside.time(12);
      window.bayside.renderSky();
    });
    assert.ok((await page.evaluate(() => window.bayside.skyDiagnostics())).night < 0.01, 'day should be active');

    await page.evaluate(() => window.bayside.setting({ weather: 'rain' }));
    await wait(6);
    await page.evaluate(() => window.bayside.syncWeatherView());
    const rainy = await page.evaluate(() => window.bayside.weatherDiagnostics());
    assert.ok(rainy.rain > 0.95, 'rain should reach full intensity');
    assert.ok(rainy.wet > 0.5, 'rain should wet the road state');
    assert.equal(rainy.dropletsVisible, true, 'rain particles should be visible');
    await page.evaluate(() => window.bayside.setting({ weather: 'clear' }));
    await wait(2);
    assert.ok((await page.evaluate(() => window.bayside.weatherDiagnostics())).rain < rainy.rain, 'rain should decay after clearing');

    console.log(JSON.stringify({
      during,
      after,
      drive: { from: [start.x, start.z], to: [moving.x, moving.z], speed: moving.speed },
      routeMetres: routeStart.auto.length,
      rainy: { rain: rainy.rain, wet: rainy.wet },
      requests: requests.filter((url) => /cinematicPlayer-|Game-|rapier-|three\.module-/.test(url)),
    }, null, 2));
  } catch (error) {
    errors.push(error.stack || error.message);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(JSON.stringify({ ready: errors.length === 0, errors: errors.slice(0, 12) }, null, 2));
  process.exit(errors.length ? 1 : 0);
});
