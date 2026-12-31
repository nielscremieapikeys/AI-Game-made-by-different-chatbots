// Headless Module 12 road & infrastructure verification: node tools/smoke-roads.cjs [outDir]
// Needs a built dist/ and Playwright + Chromium. Renders single frames on demand
// (window.bayside.renderOnce). frameMs is SwiftShader (software WebGL) + gl.finish, not GPU.
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', 'dist');
const out = process.argv[2] || 'out/roads-preview';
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
        const roads = b.roads();
        const terrain = b.terrain();
        const glError = gl ? gl.getError() : -1;
        const canvas = document.querySelector('#view');
        return {
          water,
          render,
          roads,
          terrain,
          frameMs,
          glError,
          canvas: { width: canvas.clientWidth, height: canvas.clientHeight, bufferWidth: canvas.width, bufferHeight: canvas.height },
        };
      });
      frame.warmMs = warmMs;
      await wait(160);
      await page.screenshot({ path: `${out}/${name}.png` });
      results.push({ name, ...frame, meta: meta || {} });
      const r = frame.roads;
      console.log(
        name,
        JSON.stringify({
          quality: r.quality,
          frameMs: +frame.frameMs.toFixed(1),
          calls: frame.render.calls,
          frameTris: frame.render.triangles,
          roadTris: Math.round(r.triangles),
          roadMeshes: r.meshes,
          roadColliders: r.colliders,
          wet: +r.wet.toFixed(2),
          rain: +r.rain.toFixed(2),
          visibleProps: r.visibleProps,
          glError: frame.glError,
        }),
      );
      if (frame.glError !== 0) errors.push(`${name}: gl.getError()=${frame.glError}`);
      if (!r || r.triangles <= 0 || r.meshes <= 0) errors.push(`${name}: road system rendered nothing`);
      return frame;
    };

    await renderFrame('01-day-downtown-street', () => {
      const b = window.bayside;
      b.time(16.2);
      b.setting({ quality: 'high', weather: 'clear' });
      const t0 = performance.now();
      b.teleport(-160, 1080, Math.PI / 2);
      const teleportMs = performance.now() - t0;
      b.advance(0.1);
      b.camera([-205, 5.5, 1077.5, 60, 3.0, 1082]);
      return { teleportMs, roadState: b.surfaceAt(-160, 1080) };
    });

    await renderFrame('02-intersection-signal', () => {
      const b = window.bayside;
      b.time(16.1);
      b.teleport(-165, 1080, Math.PI / 2);
      b.advance(0.1);
      b.camera([-136, 21, 1112, -80, 3.0, 1070]);
      return {};
    });

    await renderFrame('03-roundabout', () => {
      const b = window.bayside;
      b.time(16.0);
      b.teleport(-160, 960, Math.PI / 2);
      b.advance(0.1);
      b.camera([-80, 46, 1036, -80, 3.0, 960]);
      return {};
    });

    await renderFrame('04-sidewalk-bus-stop', () => {
      const b = window.bayside;
      b.time(15.7);
      b.teleport(-282, 1200, Math.PI / 2);
      b.advance(0.1);
      b.camera([-350, 5.7, 1197.8, -322, 3.7, 1192.4]);
      return {};
    });

    await renderFrame('05-vice-ocean-drive', () => {
      const b = window.bayside;
      b.time(16.3);
      b.teleport(2450, -150, 0);
      b.advance(0.1);
      b.camera([2448, 6.4, -104, 2447, 3.2, -172]);
      return { roadState: b.surfaceAt(2450, -150) };
    });

    await renderFrame('06-highway-ring', () => {
      const b = window.bayside;
      b.time(15.9);
      const pts = b.road('ring_b');
      const p = pts[Math.floor(pts.length * 0.45)];
      const h = Math.atan2(p[3], p[4]);
      const t0 = performance.now();
      b.teleport(p[0], p[1], h);
      const teleportMs = performance.now() - t0;
      b.advance(0.1);
      b.camera([p[0] - p[3] * 20, p[2] + 7.5, p[1] - p[4] * 20, p[0] + p[3] * 30, p[2] + 2.0, p[1] + p[4] * 30]);
      return { teleportMs, roadState: b.surfaceAt(p[0], p[1]) };
    });

    await renderFrame('07-causeway-bridge', () => {
      const b = window.bayside;
      b.time(15.8);
      const pts = b.road('causeway');
      const p = pts[Math.floor(pts.length * 0.5)];
      const h = Math.atan2(p[3], p[4]);
      const t0 = performance.now();
      b.teleport(p[0], p[1], h);
      const teleportMs = performance.now() - t0;
      b.advance(0.1);
      b.camera([p[0] + 12, 6.6, p[1] + 64, p[0], 5.4, p[1]]);
      return { teleportMs, deckHeight: b.heightAt(p[0], p[1]), roadState: b.surfaceAt(p[0], p[1]) };
    });

    await renderFrame('08-bridge-deck-view', () => {
      const b = window.bayside;
      b.time(15.8);
      const pts = b.road('causeway');
      const p = pts[Math.floor(pts.length * 0.45)];
      const h = Math.atan2(p[3], p[4]);
      b.teleport(p[0], p[1], h);
      b.advance(0.1);
      b.camera([p[0] - p[3] * 16, p[2] + 5.2, p[1] - p[4] * 16, p[0] + p[3] * 40, p[2] + 1.0, p[1] + p[4] * 40]);
      return {};
    });

    await renderFrame('09-sunset-street', () => {
      const b = window.bayside;
      b.time(17.55);
      b.teleport(-160, 1080, Math.PI / 2);
      b.advance(0.1);
      b.camera([-205, 5.5, 1077.5, 60, 3.0, 1082]);
      return {};
    });

    await renderFrame('10-night-street', () => {
      const b = window.bayside;
      b.time(21.5);
      b.setting({ weather: 'clear', quality: 'high' });
      b.teleport(-160, 1080, Math.PI / 2);
      b.advance(0.1);
      b.camera([-205, 5.5, 1077.5, 60, 3.0, 1082]);
      return {};
    });

    await renderFrame('11-night-highway', () => {
      const b = window.bayside;
      b.time(21.5);
      const pts = b.road('ring_b');
      const p = pts[Math.floor(pts.length * 0.45)];
      const h = Math.atan2(p[3], p[4]);
      b.teleport(p[0], p[1], h);
      b.advance(0.1);
      b.camera([p[0] - p[3] * 20, p[2] + 7.5, p[1] - p[4] * 20, p[0] + p[3] * 30, p[2] + 2.0, p[1] + p[4] * 30]);
      return {};
    });

    await renderFrame('12-rain-wet-road', () => {
      const b = window.bayside;
      b.time(16.0);
      b.setting({ weather: 'rain', quality: 'high' });
      b.advance(8);
      b.teleport(-160, 1080, Math.PI / 2);
      b.advance(0.1);
      b.camera([-205, 5.5, 1077.5, 60, 3.0, 1082]);
      return {};
    });

    await renderFrame('13-low-quality', () => {
      const b = window.bayside;
      b.setting({ weather: 'clear', quality: 'low' });
      b.advance(5);
      b.time(16.2);
      b.teleport(-160, 1080, Math.PI / 2);
      b.advance(0.1);
      b.camera([-205, 5.5, 1077.5, 60, 3.0, 1082]);
      return {};
    });

    await renderFrame('14-medium-quality', () => {
      const b = window.bayside;
      b.setting({ quality: 'medium' });
      b.teleport(-160, 1080, Math.PI / 2);
      b.advance(0.1);
      b.camera([-205, 5.5, 1077.5, 60, 3.0, 1082]);
      return {};
    });

    await renderFrame('15-high-restored', () => {
      const b = window.bayside;
      b.setting({ quality: 'high' });
      b.teleport(-160, 1080, Math.PI / 2);
      b.advance(0.1);
      b.camera([-205, 5.5, 1077.5, 60, 3.0, 1082]);
      return {};
    });

    await renderFrame('16-gameplay-road-drive', () => {
      const b = window.bayside;
      b.time(16.8);
      b.camera(null);
      b.teleport(-272, 1200, Math.PI / 2);
      b.input({ forward: 1 });
      b.advance(1.4);
      const s1 = b.state();
      b.advance(2.4);
      const s2 = b.state();
      b.input(null);
      b.advance(0.05);
      const end = b.state();
      return {
        speedKmh: +(Math.abs(end.speed) * 3.6).toFixed(1),
        startX: -272,
        midX: +s1.x.toFixed(1),
        midY: +s1.y.toFixed(2),
        midGround: +b.heightAt(s1.x, s1.z).toFixed(2),
        endX: +s2.x.toFixed(1),
        endY: +s2.y.toFixed(2),
        endGround: +b.heightAt(s2.x, s2.z).toFixed(2),
        upright: +end.upright.toFixed(2),
        mode: end.mode,
      };
    });

    await renderFrame('17-road-collision-rest', () => {
      const b = window.bayside;
      b.camera(null);
      b.setting({ quality: 'high', weather: 'clear' });
      b.teleport(-160, 1080, 0);
      b.advance(1.2);
      const s = b.state();
      return {
        carY: +s.y.toFixed(3),
        ground: +b.heightAt(s.x, s.z).toFixed(3),
        deltaY: +(s.y - b.heightAt(s.x, s.z)).toFixed(3),
        upright: +s.upright.toFixed(2),
        speed: +Math.abs(s.speed).toFixed(2),
        surface: b.surfaceAt(s.x, s.z),
      };
    });

    await renderFrame(
      '18-on-foot-sidewalk',
      () => {
        const b = window.bayside;
        b.time(15.6);
        b.walk(-300, 1192.3);
        b.advance(0.4);
        const start = b.state().foot;
        b.camera([-304, 5.0, 1186.8, -297, 3.9, 1199]);
        return { start };
      },
      {
        beforeFrame: async () => {
          await page.keyboard.down('KeyW');
          await page.evaluate(() => window.bayside.advance(1.0));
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

    await renderFrame(
      '19-resize-880x495',
      () => {
        const b = window.bayside;
        b.walk(-290, 1192.3);
        const t0 = performance.now();
        b.teleport(-160, 1080, Math.PI / 2);
        const teleportMs = performance.now() - t0;
        b.advance(0.1);
        b.camera([-205, 5.5, 1077.5, 60, 3.0, 1082]);
        return { teleportMs };
      },
      { viewport: { width: 880, height: 495 } },
    );
    await page.setViewportSize({ width: 1152, height: 648 });

    // ---------------- assertions ----------------
    const byName = Object.fromEntries(results.map((r) => [r.name, r]));
    const base = byName['01-day-downtown-street'];
    if (!base) errors.push('base road scenario missing');
    else {
      const r = base.roads;
      if (!(r.triangles > 100000)) errors.push(`road geometry too small: ${r.triangles} tris`);
      if (!(r.meshes >= 30 && r.meshes <= 400)) errors.push(`road mesh/chunk count out of range: ${r.meshes}`);
      if (!(r.colliders >= 10 && r.colliders <= 600)) errors.push(`road collider count out of range: ${r.colliders}`);
      if (!(r.stats.crosswalks >= 80 && r.stats.stopBars >= 40 && r.stats.arrows >= 8)) errors.push(`junction markings missing: ${JSON.stringify(r.stats)}`);
      if (!(r.stats.parkingTicks >= 200 && r.stats.bikeLanes >= 10 && r.stats.guardrailPosts >= 500)) errors.push(`street markings missing: ${JSON.stringify(r.stats)}`);
      if (!(r.stats.manholes >= 100)) errors.push('manholes missing');
      if (!(r.props.lamps >= 80 && r.props.busStops >= 6 && r.props.meters >= 40 && r.props.benches >= 20 && r.props.hydrants >= 10 && r.props.boxes >= 4)) {
        errors.push(`street furniture missing: ${JSON.stringify(r.props)}`);
      }
      if (!r.bridge || !(r.bridge.peak > 5)) errors.push('causeway bridge metadata missing');
      if (!(r.textureBytes > 500000 && r.textureBytes < 40000000)) errors.push(`road texture memory unexpected: ${r.textureBytes}`);
      if (!base.meta || base.meta.roadState !== 'asphalt') errors.push(`car is not on asphalt: ${JSON.stringify(base.meta)}`);
      if (base.water.reflection.enabled !== true) errors.push('Module 10 water inactive on high');
      if (!base.terrain || base.terrain.triangles <= 0) errors.push('Module 11 terrain not rendered');
    }

    const vice = byName['05-vice-ocean-drive'];
    if (!vice || vice.meta.roadState !== 'asphalt') errors.push(`Vice Ocean Drive is not asphalt: ${vice && vice.meta.roadState}`);
    const hw = byName['06-highway-ring'];
    if (!hw || hw.meta.roadState !== 'asphalt') errors.push(`Ring road is not asphalt: ${hw && hw.meta.roadState}`);
    const bridge = byName['07-causeway-bridge'];
    if (!bridge || !(bridge.meta.deckHeight > 4.5) || bridge.meta.roadState !== 'asphalt') {
      errors.push(`bridge deck not elevated/asphalt: ${JSON.stringify(bridge && bridge.meta)}`);
    }
    const low = byName['13-low-quality'];
    const medium = byName['14-medium-quality'];
    const high2 = byName['15-high-restored'];
    if (!low || !medium || !high2) errors.push('quality scenarios missing');
    else {
      if (low.roads.visibleProps !== false) errors.push('low quality still shows small street furniture');
      if (medium.roads.visibleProps !== true || high2.roads.visibleProps !== true) errors.push('medium/high quality did not restore street furniture');
      if (high2.roads.quality !== 'high') errors.push(`high quality not restored: ${high2.roads.quality}`);
      if (!(low.render.triangles < medium.render.triangles && medium.render.triangles <= high2.render.triangles * 1.15)) {
        errors.push(`frame triangle totals not ordered: low=${low.render.triangles} medium=${medium.render.triangles} high=${high2.render.triangles}`);
      }
      if (!(low.roads.triangles === high2.roads.triangles)) errors.push('road base geometry changed across quality (expected same chunks)');
    }
    const night = byName['10-night-street'];
    if (!night || !(night.roads.night > 0.6)) errors.push(`night flag not applied to roads: ${night && night.roads.night}`);
    const rain = byName['12-rain-wet-road'];
    if (!rain || !(rain.roads.wet > 0.6) || !(rain.roads.rain > 0.6)) errors.push(`wet road state not applied: ${JSON.stringify(rain && { wet: rain.roads.wet, rain: rain.roads.rain })}`);
    const drive = byName['16-gameplay-road-drive'];
    if (!drive || !(drive.meta.speedKmh > 30) || !(drive.meta.upright > 0.8) || !(drive.meta.midX > -270) || !(drive.meta.endX > -235)) {
      errors.push(`vehicle did not drive across the junction cleanly: ${JSON.stringify(drive && drive.meta)}`);
    } else if (!(Math.abs(drive.meta.endY - drive.meta.endGround) < 1.2)) {
      errors.push(`vehicle height left the road surface: ${JSON.stringify(drive.meta)}`);
    }
    const collision = byName['17-road-collision-rest'];
    if (!collision || collision.meta.surface !== 'asphalt' || !(collision.meta.upright > 0.85) || !(collision.meta.deltaY > 0 && collision.meta.deltaY < 1.2) || !(collision.meta.speed < 1.5)) {
      errors.push(`car does not rest correctly on the road collider: ${JSON.stringify(collision && collision.meta)}`);
    }
    const footResult = byName['18-on-foot-sidewalk'];
    if (!footResult || footResult.meta.footMode !== 'foot' || !footResult.meta.footEnd) errors.push('on-foot sidewalk scenario failed');
    else {
      const dx = footResult.meta.footEnd[0] - (footResult.meta.start ? footResult.meta.start[0] : 0);
      const dz = footResult.meta.footEnd[2] - (footResult.meta.start ? footResult.meta.start[2] : 0);
      const moved = Math.hypot(dx, dz);
      const groundDelta = Math.abs(footResult.meta.footEnd[1] - (footResult.meta.footGround ?? 0));
      footResult.meta.moved = +moved.toFixed(2);
      footResult.meta.groundDelta = +groundDelta.toFixed(2);
      if (!(moved > 0.5)) errors.push(`pedestrian did not move on the sidewalk (${moved.toFixed(2)} m)`);
      if (!(groundDelta < 0.7)) errors.push(`pedestrian is not on the sidewalk collider (delta ${groundDelta.toFixed(2)} m)`);
      console.log('on-foot', JSON.stringify({ moved: footResult.meta.moved, groundDelta: footResult.meta.groundDelta, walkerY: footResult.meta.walkerY, ground: footResult.meta.footGround }));
    }
    const resize = byName['19-resize-880x495'];
    if (!resize || resize.canvas.width !== 880 || resize.canvas.height !== 495) errors.push(`canvas did not resize: ${JSON.stringify(resize && resize.canvas)}`);
    if (resize && resize.canvas.bufferWidth <= 0) errors.push('renderer buffer has zero width after resize');
    for (const r of results) if (r.glError !== 0) errors.push(`${r.name}: gl.getError()=${r.glError}`);

    const summary = results.map((r) => ({
      name: r.name,
      quality: r.roads.quality,
      frameMs: +r.frameMs.toFixed(1),
      calls: r.render.calls,
      frameTriangles: r.render.triangles,
      roadTriangles: Math.round(r.roads.triangles),
      roadMeshes: r.roads.meshes,
      roadColliders: r.roads.colliders,
      wet: +r.roads.wet.toFixed(2),
      rain: +r.roads.rain.toFixed(2),
      night: +r.roads.night.toFixed(2),
      visibleProps: r.roads.visibleProps,
      terrainTriangles: r.terrain.triangles,
      glError: r.glError,
      meta: r.meta,
    }));
    fs.writeFileSync(
      `${out}/results.json`,
      JSON.stringify({ note: 'frameMs = JS present + gl.finish on SwiftShader (software WebGL), not real GPU time', roads: base && base.roads, summary, errors }, null, 1),
    );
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
