// Headless smoke test: node tools/smoke.cjs [outDir]   (needs a built dist/ and playwright + Chromium)
const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..', 'dist');
const out = process.argv[2] || 'smoke-output';
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
server.listen(0, async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const script = process.env.SMOKE_SCRIPT ? require(path.resolve(process.env.SMOKE_SCRIPT)) : null;
  if (script?.manualRaf && process.env.SMOKE_NATIVE_RAF !== '1') {
    await page.addInitScript(() => {
      let nextId = 1;
      const callbacks = new Map();
      let timestamp = null;
      window.requestAnimationFrame = (callback) => {
        const id = nextId++;
        callbacks.set(id, callback);
        return id;
      };
      window.cancelAnimationFrame = (id) => callbacks.delete(id);
      window.__smokeFrame = () => {
        const pending = [...callbacks.values()];
        callbacks.clear();
        if (!pending.length) return false;
        timestamp = timestamp === null ? performance.now() : timestamp + 16;
        for (const callback of pending) callback(timestamp);
        return true;
      };
    });
  }
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.stack || e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.goto(`http://localhost:${server.address().port}/?debug`);
  let ready = true;
  await page.waitForFunction(() => window.bayside, null, { timeout: 120000, polling: 100 }).catch(() => (ready = false));
  if (process.env.CAPTURE_SMOKE_SCREENSHOTS === '1') await page.screenshot({ path: `${out}/title.png`, timeout: 90000 });
  if (ready && script) await script(page, out).catch((e) => errors.push('script: ' + e.stack));
  console.log(JSON.stringify({ ready, errors: errors.slice(0, 12) }, null, 1));
  await browser.close();
  server.close();
  process.exit(ready && !errors.length ? 0 : 1);
});
