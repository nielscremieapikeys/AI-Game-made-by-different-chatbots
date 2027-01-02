#!/usr/bin/env node
// Real-GPU profiling harness for the BAYSIDE world renderer.
// Build first: npm run build
// Run on a machine with a hardware GPU: node tools/graphics-profile.cjs
// Options (env): URL=http://localhost:4173 (skip built-in static server), OUT=path.json,
//   W=1280 H=720 FRAMES=120 WARMUP=12 PRESETS=low,medium,high,ultra
//   SCENES=vice-day,vice-ocean,vice-night,vice-rain,bayside-street,bayside-park,bayside-hills
//   HEADED=1 launches a visible browser window (recommended for hardware GPU access).
// The harness reports the unmasked WebGL renderer. Results from SwiftShader, llvmpipe
// or another software renderer are marked hardware=false and are not GPU measurements.
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(process.cwd(), 'dist');
const width = Number(process.env.W || 1280);
const height = Number(process.env.H || 720);
const frames = Number(process.env.FRAMES || 120);
const warmup = Number(process.env.WARMUP || 12);
const presets = (process.env.PRESETS || 'low,medium,high,ultra').split(',').filter(Boolean);
const onlyScenes = (process.env.SCENES || '').split(',').filter(Boolean);
const headed = process.env.HEADED === '1';
const outFile = path.resolve(process.env.OUT || '.experiments/out/graphics/gpu-profile.json');

const SCENES = {
  'vice-day': { time: 13, weather: 'clear', pos: [2456, 150, Math.PI], cam: [2452, 9.0, 148, 2438, 7.5, 60] },
  'vice-ocean': { time: 13, weather: 'clear', pos: [2525, 150, 0], cam: [2505, 7.5, 150, 2600, 1.0, 190] },
  'vice-night': { time: 22, weather: 'clear', pos: [2456, 150, Math.PI], cam: [2452, 9.0, 148, 2438, 7.5, 60] },
  'vice-rain': { time: 14, weather: 'rain', pos: [2456, 150, Math.PI], cam: [2452, 9.0, 148, 2438, 7.5, 60] },
  'bayside-street': { time: 13, weather: 'clear', pos: [-40, 1200, Math.PI / 2], cam: [-40, 5.5, 1197, 20, 5.0, 1166] },
  'bayside-park': { time: 13, weather: 'clear', pos: [4, 1084, Math.PI], cam: [6, 10.5, 1094, 6, 4.0, 1060] },
  'bayside-hills': { time: 13, weather: 'clear', pos: [-520, -440, 0], cam: [-455, 150, -360, -560, 70, -500] },
};
const scenes = Object.keys(SCENES).filter((name) => !onlyScenes.length || onlyScenes.includes(name));

const types = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream',
};
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});

const stats = (values) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  const pick = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  return {
    frames: sorted.length,
    avgMs: +(sum / sorted.length).toFixed(2),
    medianMs: +pick(0.5).toFixed(2),
    p95Ms: +pick(0.95).toFixed(2),
    avgFps: +(1000 / (sum / sorted.length)).toFixed(2),
  };
};

(async () => {
  let browser;
  try {
    if (!process.env.URL && !fs.existsSync(path.join(root, 'index.html'))) {
      throw new Error('dist/index.html not found. Run "npm run build" first.');
    }
    if (!process.env.URL) await new Promise((resolve) => server.listen(0, resolve));
    const base = process.env.URL || `http://localhost:${server.address().port}`;
    browser = await chromium.launch({
      headless: !headed,
      args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'],
    });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(`${base}/?debug&gpuprofile`);
    await page.waitForFunction(() => window.bayside && window.__bsRenderer, null, { timeout: 180000 });
    const environment = await page.evaluate(() => {
      document.getElementById('loading-screen')?.remove();
      document.getElementById('cinematic')?.remove();
      const title = document.getElementById('title');
      if (title) title.hidden = true;
      const ui = document.getElementById('ui');
      if (ui) ui.style.display = 'none';
      window.bayside.play();
      const r = window.__bsRenderer;
      const gl = r.gl.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const dbg = gl.getExtension('EXT_disjoint_timer_query_webgl2') || gl.getExtension('EXT_disjoint_timer_query');
      return {
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
        version: gl.getParameter(gl.VERSION),
        timerQuery: !!dbg,
        parallelCompile: !!gl.getExtension('KHR_parallel_shader_compile'),
        devicePixelRatio: window.devicePixelRatio,
        userAgent: navigator.userAgent,
      };
    });
    environment.hardware = !/SwiftShader|llvmpipe|Software|Basic Render|Subzero/i.test(environment.renderer || '');

    const results = [];
    for (const sceneName of scenes) {
      const scene = SCENES[sceneName];
      for (const preset of presets) {
        const run = await page.evaluate(
          async ({ scene, preset, frames, warmup }) => {
            const b = window.bayside;
            b.setting({ quality: preset });
            b.setting({ weather: scene.weather });
            b.time(scene.time);
            b.teleport(scene.pos[0], scene.pos[1], scene.pos[2]);
            b.camera(scene.cam);
            // Let the weather system reach a stable wet state (or dry out after rain).
            b.advance(scene.weather === 'rain' ? 9 : 32);
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const deltas = await new Promise((resolve) => {
              const samples = [];
              let last = 0;
              let skip = warmup;
              const tick = (ts) => {
                if (last) {
                  if (skip > 0) skip--;
                  else samples.push(ts - last);
                }
                last = ts;
                if (samples.length >= frames) resolve(samples);
                else requestAnimationFrame(tick);
              };
              requestAnimationFrame(tick);
            });
            const r = window.__bsRenderer;
            const info = r.gl.info;
            // Count every draw in one complete frame (shadows, reflection, GTAO, bloom, output).
            info.autoReset = false;
            info.reset();
            await new Promise((resolve) => requestAnimationFrame(resolve));
            const counts = {
              calls: info.render.calls,
              triangles: info.render.triangles,
              programs: info.programs?.length ?? 0,
              geometries: info.memory.geometries,
              textures: info.memory.textures,
            };
            info.autoReset = true;
            info.reset();
            return {
              deltas,
              counts,
              quality: r.quality,
              preset: r.preset,
              passes: r.composer?.passes?.map((p) => p.constructor?.name || 'unknown') || [],
              ao: (() => { try { return r.aoDiagnostics().technique; } catch { return null; } })(),
            };
          },
          { scene, preset, frames, warmup },
        );
        const row = {
          scene: sceneName,
          preset,
          quality: run.quality,
          shadowSize: run.preset?.shadowSize ?? null,
          reflectionScale: run.preset?.reflectionScale ?? null,
          passes: run.passes.length,
          ao: run.ao,
          programs: run.counts.programs,
          geometries: run.counts.geometries,
          textures: run.counts.textures,
          calls: run.counts.calls,
          triangles: run.counts.triangles,
          frame: stats(run.deltas),
        };
        results.push(row);
        const f = row.frame;
        console.log(
          `${sceneName.padEnd(15)} ${preset.padEnd(6)} ${String(f.avgMs).padStart(8)} ms avg  ${String(f.p95Ms).padStart(8)} ms p95  ${String(f.avgFps).padStart(6)} fps  ` +
            `calls=${row.calls} tris=${row.triangles} programs=${row.programs} passes=${row.passes}`,
        );
      }
    }
    const report = { date: new Date().toISOString(), viewport: { width, height }, frames, warmup, environment, results, errors: errors.slice(0, 8) };
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
    console.log(`renderer: ${environment.renderer}`);
    console.log(`hardware GPU: ${environment.hardware}  timerQuery: ${environment.timerQuery}`);
    if (!environment.hardware) {
      console.log('WARNING: software renderer detected. These frame times are NOT hardware GPU measurements.');
    }
    console.log(`saved ${outFile}`);
    process.exitCode = errors.length ? 1 : 0;
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})();
