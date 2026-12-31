// Headless terrain / landscape verification: node tools/smoke-terrain.cjs [outDir]
// Needs a built dist/ and Playwright + Chromium. Renders single frames on demand
// (window.bayside.renderOnce) so software WebGL stays usable.
// Measures JS frame submission + SwiftShader raster time (gl.finish) and renderer.info
// totals per frame. These are software-WebGL estimates, not real-GPU frame times.
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', 'dist');
const out = process.argv[2] || 'out/terrain-preview';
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

    const renderFrame = async (name, setup, opts = {}) => {
      if (opts.viewport) await page.setViewportSize(opts.viewport);
      const meta = await page.evaluate(setup);
      if (opts.beforeFrame) Object.assign(meta, await opts.beforeFrame());
      // One untimed warm-up frame so first-use shader compilation / pipeline setup on
      // SwiftShader is reported separately from the steady single-frame cost.
      const warmMs = await page.evaluate(() => {
        const b = window.bayside;
        const gl = document.querySelector('#view').getContext('webgl2');
        b.autoReset(false);
        const t0 = performance.now();
        b.renderOnce();
        if (gl) gl.finish();
        const ms = performance.now() - t0;
        b.autoReset(true);
        return ms;
      });
      const frame = await page.evaluate(() => {
        const b = window.bayside;
        const gl = document.querySelector('#view').getContext('webgl2');
        b.autoReset(false);
        const t0 = performance.now();
        const water = b.renderOnce();
        if (gl) gl.finish();
        const frameMs = performance.now() - t0;
        const render = b.renderInfo();
        b.autoReset(true);
        const terrain = b.terrain();
        const glError = gl ? gl.getError() : -1;
        const canvas = document.querySelector('#view');
        return {
          water,
          render,
          terrain,
          frameMs,
          glError,
          canvas: { width: canvas.clientWidth, height: canvas.clientHeight, bufferWidth: canvas.width, bufferHeight: canvas.height },
        };
      });
      frame.warmMs = warmMs;
      await wait(180);
      await page.screenshot({ path: `${out}/${name}.png` });
      results.push({ name, ...frame, meta });
      const d = frame.terrain.detail;
      console.log(
        name,
        JSON.stringify({
          quality: frame.terrain.quality,
          frameMs: +frame.frameMs.toFixed(1),
          warmMs: +frame.warmMs.toFixed(1),
          calls: frame.render.calls,
          frameTris: frame.render.triangles,
          terrainTris: frame.terrain.triangles,
          near: frame.terrain.nearMeshes,
          mid: frame.terrain.midMeshes,
          colliders: frame.terrain.colliders,
          grassInstances: d ? d.smallInstances : 0,
          wet: +frame.terrain.material.wet.toFixed(2),
          teleportMs: meta && meta.teleportMs != null ? +meta.teleportMs.toFixed(1) : undefined,
          glError: frame.glError,
        }),
      );
      if (frame.glError !== 0) errors.push(`${name}: gl.getError()=${frame.glError}`);
      if (!frame.terrain || frame.terrain.triangles <= 0) errors.push(`${name}: terrain has no visible triangles`);
      return frame;
    };

    await renderFrame('01-day-coast', () => {
      const b = window.bayside;
      b.time(16.2);
      b.setting({ quality: 'high', weather: 'clear' });
      const t0 = performance.now();
      b.teleport(30, 1250, 0);
      const teleportMs = performance.now() - t0;
      b.advance(0.1);
      b.camera([90, 36, 1215, -45, 0, 1405]);
      return { teleportMs };
    });

    await renderFrame('02-hills-overlook', () => {
      const b = window.bayside;
      b.time(15.8);
      const t0 = performance.now();
      b.teleport(-500, -430, 0);
      const teleportMs = performance.now() - t0;
      b.advance(0.2);
      b.camera([-720, 68, -205, -525, 72, -410]);
      return { teleportMs, hillHeight: b.heightAt(-500, -430), carY: b.state().y };
    });

    await renderFrame('03-meadow-detail', () => {
      const b = window.bayside;
      b.time(15.5);
      const t0 = performance.now();
      b.teleport(-290, -160, 0.6);
      const teleportMs = performance.now() - t0;
      b.advance(0.2);
      b.camera([-305, 27.5, -200, -260, 15.5, -100]);
      return { teleportMs, height: b.heightAt(-290, -160) };
    });

    await renderFrame('04-rocky-coast', () => {
      const b = window.bayside;
      b.time(15.2);
      const t0 = performance.now();
      b.teleport(40, -1345, 0);
      const teleportMs = performance.now() - t0;
      b.advance(0.2);
      b.camera([170, 26, -1335, 0, 7, -1398]);
      return { teleportMs, cliffHeight: b.heightAt(40, -1345), shoreHeight: b.heightAt(10, -1392), seaHeight: b.heightAt(10, -1405) };
    });

    await renderFrame('05-shoreline-close', () => {
      const b = window.bayside;
      b.time(15.6);
      const t0 = performance.now();
      b.teleport(20, 1288, 0);
      const teleportMs = performance.now() - t0;
      b.advance(0.2);
      b.camera([36, 2.2, 1276, -25, 0.4, 1316]);
      return { teleportMs, waterlineHeight: b.heightAt(20, 1300), seaHeight: b.heightAt(20, 1312) };
    });

    await renderFrame('06-vice-beach', () => {
      const b = window.bayside;
      b.time(16.0);
      const t0 = performance.now();
      b.teleport(2530, 60, 0);
      const teleportMs = performance.now() - t0;
      b.advance(0.2);
      b.camera([2558, 7, -20, 2500, 2.5, 160]);
      return { teleportMs, beachHeight: b.heightAt(2530, 60), duneHeight: b.heightAt(2510, 80) };
    });

    await renderFrame('07-sunset-coast', () => {
      const b = window.bayside;
      b.time(17.55);
      const t0 = performance.now();
      b.teleport(150, 1250, 0);
      const teleportMs = performance.now() - t0;
      b.advance(0.1);
      b.camera([240, 9, 1279, -320, 4, 1390]);
      return { teleportMs };
    });

    await renderFrame('08-night-hills', () => {
      const b = window.bayside;
      b.time(21.5);
      const t0 = performance.now();
      b.teleport(-150, 950, 0.2);
      const teleportMs = performance.now() - t0;
      b.advance(0.2);
      b.camera([-340, 46, 870, -60, 10, 1140]);
      return { teleportMs };
    });

    await renderFrame('08b-night-coast', () => {
      const b = window.bayside;
      b.time(21.5);
      b.teleport(-140, 1200, Math.PI / 2);
      b.advance(0.1);
      b.camera([90, 36, 1215, -45, 0, 1405]);
      return {};
    });

    await renderFrame('09-low-quality', () => {
      const b = window.bayside;
      b.time(16.2);
      b.setting({ quality: 'low' });
      const t0 = performance.now();
      b.teleport(30, 1250, 0);
      const teleportMs = performance.now() - t0;
      b.advance(0.1);
      b.camera([90, 36, 1215, -45, 0, 1405]);
      return { teleportMs };
    });

    await renderFrame('10-medium-quality', () => {
      const b = window.bayside;
      b.setting({ quality: 'medium' });
      const t0 = performance.now();
      b.teleport(30, 1250, 0);
      const teleportMs = performance.now() - t0;
      b.advance(0.1);
      b.camera([90, 36, 1215, -45, 0, 1405]);
      return { teleportMs };
    });

    await renderFrame('11-high-restored', () => {
      const b = window.bayside;
      b.setting({ quality: 'high' });
      const t0 = performance.now();
      b.teleport(30, 1250, 0);
      const teleportMs = performance.now() - t0;
      b.advance(0.1);
      b.camera([90, 36, 1215, -45, 0, 1405]);
      return { teleportMs };
    });

    await renderFrame('12-gameplay-coast-drive', () => {
      const b = window.bayside;
      b.time(16.8);
      b.camera(null);
      b.teleport(-140, 1200, Math.PI / 2);
      b.input({ forward: 1 });
      b.advance(2.2);
      b.input(null);
      b.advance(0.05);
      const s = b.state();
      return { speedKmh: +(Math.abs(s.speed) * 3.6).toFixed(1), upright: +s.upright.toFixed(2), mode: s.mode, driveY: s.y };
    });

    await renderFrame('13-rain-wet-meadow', () => {
      const b = window.bayside;
      b.time(14.0);
      b.setting({ weather: 'rain', quality: 'high' });
      b.advance(8);
      const t0 = performance.now();
      b.teleport(-290, -160, 0.6);
      const teleportMs = performance.now() - t0;
      b.advance(0.2);
      b.camera([-305, 27.5, -200, -260, 15.5, -100]);
      return { teleportMs };
    });

    await renderFrame(
      '14-resize-880x495',
      () => {
        const b = window.bayside;
        b.setting({ weather: 'clear' });
        b.advance(5);
        b.teleport(-290, -160, 0.6);
        b.advance(0.1);
        b.camera([-305, 27.5, -200, -260, 15.5, -100]);
        return {};
      },
      { viewport: { width: 880, height: 495 } },
    );
    await page.setViewportSize({ width: 1152, height: 648 });

    const foot = await renderFrame(
      '15-on-foot-meadow',
      () => {
        const b = window.bayside;
        b.time(15.6);
        b.setting({ weather: 'clear', quality: 'high' });
        b.walk(-290, -160);
        b.advance(0.5);
        const start = b.state().foot;
        b.camera([-305, 27.5, -200, -260, 15.5, -100]);
        return { start };
      },
      {
        beforeFrame: async () => {
          await page.keyboard.down('KeyW');
          await page.evaluate(() => window.bayside.advance(1.2));
          await page.keyboard.up('KeyW');
          return await page.evaluate(() => {
            const b = window.bayside;
            const s = b.state();
            const f = s.foot;
            return {
              footEnd: f,
              footGround: f ? b.heightAt(f[0], f[2]) : null,
              footMode: s.mode,
              walkerY: f ? f[1] : null,
            };
          });
        },
      },
    );

    // ---------------- assertions ----------------
    const byName = Object.fromEntries(results.map((r) => [r.name, r]));
    const high = byName['01-day-coast'];
    const low = byName['09-low-quality'];
    const medium = byName['10-medium-quality'];
    const high2 = byName['11-high-restored'];
    if (!high || !high.water.reflection.active || !high.water.refraction.active) errors.push('high quality water passes were not active');
    if (!low || low.water.reflection.enabled || low.water.geometry.triangles >= high.water.geometry.triangles) errors.push('low quality water tier was not reduced');
    if (!medium || !medium.water.reflection.active || medium.water.geometry.triangles >= high.water.geometry.triangles) errors.push('medium water tier was not reduced');
    if (!low || !medium || !high) errors.push('quality scenarios missing');
    else {
      if (!(low.terrain.triangles < medium.terrain.triangles && medium.terrain.triangles < high.terrain.triangles)) {
        errors.push(`terrain LOD tiers not ordered: low=${low.terrain.triangles} medium=${medium.terrain.triangles} high=${high.terrain.triangles}`);
      }
      if (!(low.terrain.loadedCells < high.terrain.loadedCells || low.terrain.nearMeshes + low.terrain.midMeshes < high.terrain.nearMeshes + high.terrain.midMeshes)) {
        errors.push('low quality does not reduce the terrain LOD footprint');
      }
      if (!(low.render.triangles < medium.render.triangles && medium.render.triangles < high.render.triangles)) {
        errors.push(`frame triangle totals not ordered by tier: low=${low.render.triangles} medium=${medium.render.triangles} high=${high.render.triangles}`);
      }
      if (!high.terrain.colliders || high.terrain.colliders < 4) errors.push('high quality terrain has no near collision chunks');
      if (high.terrain.detail.largeMeshes <= 0 || high.terrain.detail.colliders < 20) errors.push('landscape detail was not instantiated');
      if (high2.terrain.quality !== 'high' || high2.terrain.nearMeshes < 1 || Math.abs(high2.terrain.triangles - high.terrain.triangles) > high.terrain.triangles * 0.06) errors.push('high quality did not restore');
    }
    const hills = byName['02-hills-overlook'];
    if (!hills || !(hills.meta.hillHeight > 70) || !(hills.meta.carY > 60)) errors.push(`hill terrain not elevated: ${JSON.stringify(hills && hills.meta)}`);
    const cliff = byName['04-rocky-coast'];
    if (!cliff || !(cliff.meta.cliffHeight > 5) || !(Math.abs(cliff.meta.shoreHeight) < 0.6) || !(cliff.meta.seaHeight < -0.1)) errors.push(`rocky coast profile invalid: ${JSON.stringify(cliff && cliff.meta)}`);
    const shore = byName['05-shoreline-close'];
    if (!shore || !(Math.abs(shore.meta.waterlineHeight) < 0.5) || !(shore.meta.seaHeight < -0.1)) errors.push(`shoreline elevation invalid: ${JSON.stringify(shore && shore.meta)}`);
    const meadow = byName['03-meadow-detail'];
    if (!meadow || !(meadow.terrain.detail.smallInstances > 300)) errors.push(`meadow grass density too low: ${meadow && meadow.terrain.detail.smallInstances}`);
    const rain = byName['13-rain-wet-meadow'];
    if (!rain || !(rain.terrain.material.wet > 0.6) || !(rain.terrain.material.rain > 0.6)) errors.push(`rain wetness not applied: ${JSON.stringify(rain && rain.terrain.material)}`);
    const drive = byName['12-gameplay-coast-drive'];
    if (!drive || !(drive.meta.speedKmh > 10) || !(drive.meta.upright > 0.7)) errors.push(`vehicle did not drive: ${JSON.stringify(drive && drive.meta)}`);
    const resize = byName['14-resize-880x495'];
    if (!resize || resize.meta === undefined || resize.canvas.width !== 880 || resize.canvas.height !== 495) {
      errors.push(`canvas did not resize: ${JSON.stringify(resize && resize.canvas)}`);
    }
    if (resize && resize.canvas.bufferWidth <= 0) errors.push('renderer buffer has zero width after resize');
    const footResult = byName['15-on-foot-meadow'];
    if (!footResult || footResult.meta.footMode !== 'foot' || !footResult.meta.footEnd) errors.push('on-foot mode did not start');
    else {
      const fx = footResult.meta.footEnd[0] - (footResult.meta.start ? footResult.meta.start[0] : 0);
      const fz = footResult.meta.footEnd[2] - (footResult.meta.start ? footResult.meta.start[2] : 0);
      const moved = Math.hypot(fx, fz);
      const groundDelta = Math.abs(footResult.meta.footEnd[1] - (footResult.meta.footGround ?? 0));
      footResult.meta.moved = +moved.toFixed(2);
      footResult.meta.groundDelta = +groundDelta.toFixed(2);
      if (!(moved > 0.5)) errors.push(`on-foot player did not move (${moved.toFixed(2)} m)`);
      if (!(groundDelta < 0.7)) errors.push(`on-foot player is not on the terrain collider (delta ${groundDelta.toFixed(2)} m)`);
      console.log('on-foot', JSON.stringify({ moved: footResult.meta.moved, groundDelta: footResult.meta.groundDelta, walkerY: footResult.meta.walkerY, ground: footResult.meta.footGround }));
    }
    // no runtime errors may hide in any scenario
    for (const r of results) {
      if (r.glError !== 0) errors.push(`${r.name}: gl.getError()=${r.glError}`);
    }

    const summary = results.map((r) => ({
      name: r.name,
      quality: r.terrain.quality,
      frameMs: +r.frameMs.toFixed(1),
      calls: r.render.calls,
      frameTriangles: r.render.triangles,
      terrainTriangles: r.terrain.triangles,
      terrainVertices: r.terrain.vertices,
      near: r.terrain.nearMeshes,
      mid: r.terrain.midMeshes,
      base: r.terrain.baseMeshes,
      colliders: r.terrain.colliders,
      terrainDetail: r.terrain.detail && {
        largeMeshes: r.terrain.detail.largeMeshes,
        largePlacements: r.terrain.detail.largePlacements,
        colliders: r.terrain.detail.colliders,
        smallChunks: r.terrain.detail.smallChunks,
        smallMeshes: r.terrain.detail.smallMeshes,
        smallVisibleMeshes: r.terrain.detail.smallVisibleMeshes,
        smallInstances: r.terrain.detail.smallInstances,
      },
      wet: +r.terrain.material.wet.toFixed(2),
      rain: +r.terrain.material.rain.toFixed(2),
      teleportMs: r.meta && r.meta.teleportMs != null ? +r.meta.teleportMs.toFixed(1) : null,
      glError: r.glError,
    }));
    fs.writeFileSync(`${out}/results.json`, JSON.stringify({ note: 'frameMs = JS present + gl.finish on SwiftShader (software WebGL), not real GPU time', summary, errors }, null, 1));
    console.log(JSON.stringify({ note: 'frameMs is software-WebGL (SwiftShader) with gl.finish, not GPU', shots: results.map((r) => r.name), errors: errors.slice(0, 25) }, null, 1));
  } catch (error) {
    errors.push(`script: ${error.stack || error.message}`);
    console.log(JSON.stringify({ shots: results.map((r) => r.name), errors: errors.slice(0, 25) }, null, 1));
  } finally {
    await browser.close().catch(() => {});
    server.close();
  }
  process.exit(errors.length ? 1 : 0);
});
