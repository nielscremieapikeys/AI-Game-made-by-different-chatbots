// Headless water verification: node tools/smoke-water.cjs [outDir]
// Needs a built dist/ and Playwright + Chromium. Renders single frames on demand
// (window.bayside.renderOnce) so software WebGL stays usable.
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', 'dist');
const out = process.argv[2] || 'out/smoke-water';
const types = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.ogg': 'audio/ogg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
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

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

server.listen(0, async () => {
  fs.mkdirSync(out, { recursive: true });
  const errors = [];
  const results = [];
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
    page.setDefaultTimeout(240000);
    page.on('pageerror', (e) => errors.push(e.stack || e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    await page.goto(`http://localhost:${server.address().port}/?debug`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.bayside, null, { timeout: 180000 });
    await page.evaluate(() => {
      window.bayside.drawing(false);
      window.bayside.play();
    });

    const renderFrame = async (name, setup) => {
      await page.evaluate(setup);
      // One synchronous frame; present() runs weather, sky, ocean passes and the main render.
      // autoReset(false) accumulates every pass of that frame in renderer.info.
      const frame = await page.evaluate(() => {
        const b = window.bayside;
        b.autoReset(false);
        const info = b.renderOnce();
        const render = b.renderInfo();
        b.autoReset(true);
        return { info, render };
      });
      const { info, render } = frame;
      await wait(250);
      const glError = await page.evaluate(() => {
        const gl = document.querySelector('#view').getContext('webgl2');
        return gl ? gl.getError() : -1;
      });
      await page.screenshot({ path: `${out}/${name}.png` });
      results.push({ name, water: info, glError, render });
      console.log(name, JSON.stringify({ quality: info.quality, waveScale: +info.waveScale.toFixed(2), reflection: info.reflection.active, refraction: info.refraction.active, foam: info.activeFoamSources, tris: info.geometry.triangles, glError, frameCalls: render.calls, frameTris: render.triangles }));
      if (glError !== 0) errors.push(`${name}: gl.getError()=${glError}`);
    };

    await renderFrame('01-day-overview', () => {
      const b = window.bayside;
      b.time(16.2);
      b.setting({ quality: 'high', weather: 'clear' });
      b.teleport(30, 1250, 0);
      b.advance(0.1);
      b.camera([90, 36, 1215, -45, 0, 1405]);
    });

    await renderFrame('02-pier-shore', () => {
      const b = window.bayside;
      b.time(15.4);
      b.teleport(-198, 1266, 0);
      b.advance(0.1);
      b.camera([-238, 7.5, 1316, -200, 0.4, 1364]);
    });

    await renderFrame('03-sunset-reflection', () => {
      const b = window.bayside;
      b.time(17.55);
      b.teleport(150, 1250, 0);
      b.advance(0.1);
      b.camera([240, 9, 1279, -320, 4, 1390]);
    });

    await renderFrame('04-night-vice', () => {
      const b = window.bayside;
      b.time(21.5);
      b.teleport(2453, -60, 0);
      b.advance(0.2);
      b.camera([2632, 8, 4, 2500, 7, 22]);
    });

    await renderFrame('05-rain-storm', () => {
      const b = window.bayside;
      b.time(13.2);
      b.setting({ weather: 'rain' });
      b.advance(8);
      b.teleport(10, 1250, 0);
      b.advance(0.1);
      b.camera([-5, 9, 1259, 35, 0, 1365]);
    });

    await renderFrame('06-low-quality', () => {
      const b = window.bayside;
      b.setting({ weather: 'clear', quality: 'low' });
      b.advance(12);
      b.time(16.2);
      b.camera([90, 36, 1215, -45, 0, 1405]);
    });

    await renderFrame('07-medium-quality', () => {
      const b = window.bayside;
      b.setting({ quality: 'medium' });
      b.camera([90, 36, 1215, -45, 0, 1405]);
    });

    await renderFrame('08-high-quality-restored', () => {
      const b = window.bayside;
      b.setting({ quality: 'high' });
      b.time(16.4);
      b.camera([-126, 18, 1318, -200, 0, 1368]);
    });

    await renderFrame('09-gameplay-chase', () => {
      const b = window.bayside;
      b.setting({ quality: 'high', weather: 'clear' });
      b.time(16.8);
      b.camera(null);
      b.teleport(-140, 1200, Math.PI / 2);
      b.input({ forward: 1 });
      b.advance(2.2);
      b.input(null);
      b.advance(0.05);
    });
    const driveState = await page.evaluate(() => window.bayside.state());
    console.log('gameplay-drive', JSON.stringify({ speedKmh: +(Math.abs(driveState.speed) * 3.6).toFixed(1), upright: +driveState.upright.toFixed(2), mode: driveState.mode }));
    if (!(Math.abs(driveState.speed) > 3)) errors.push('vehicle did not accelerate in the ocean gameplay check');

    const low = results.find((r) => r.name === '06-low-quality');
    const high = results.find((r) => r.name === '01-day-overview');
    if (!high || !high.water.reflection.active || !high.water.refraction.active) errors.push('high quality passes were not active');
    if (!low || low.water.reflection.enabled || low.water.triangles >= high.water.triangles) errors.push('low quality tier was not reduced');
    const medium = results.find((r) => r.name === '07-medium-quality');
    if (!medium || !medium.water.reflection.active || medium.water.geometry.triangles >= high.water.geometry.triangles) errors.push('medium quality tier was not reduced');
  } catch (error) {
    errors.push(`script: ${error.stack || error.message}`);
  } finally {
    await browser.close().catch(() => {});
    server.close();
  }
  console.log(JSON.stringify({ shots: results.map((r) => r.name), errors: errors.slice(0, 20) }, null, 1));
  process.exit(errors.length ? 1 : 0);
});
