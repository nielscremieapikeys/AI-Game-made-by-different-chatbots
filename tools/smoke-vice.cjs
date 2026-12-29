// Visits Vice Coast and drives across the causeway.
module.exports = async (page, out) => {
  const run = (fn, arg) => page.evaluate(fn, arg);
  const shot = async (name) => {
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}/${name}.png` });
  };
  await run(() => window.bayside.play());
  await run(() => window.bayside.teleport(1400, -103, Math.PI / 2));
  await run(() => window.bayside.advance(1));
  await run(() => window.bayside.input({ forward: 1 }));
  await run(() => window.bayside.advance(6));
  const s = await run(() => window.bayside.state());
  await run(() => window.bayside.input(null));
  console.log('causeway', { x: s.x.toFixed(0), y: s.y.toFixed(2), z: s.z.toFixed(1), upright: s.upright.toFixed(2), speed: s.speed.toFixed(1) });
  await shot('causeway');
  if (!(s.x > 1500 && s.y > 2 && s.upright > 0.9)) throw new Error('causeway drive failed');
  await run(() => window.bayside.teleport(2453, -60, 0));
  await run(() => window.bayside.advance(3));
  await shot('ocean-drive');
  await run(() => window.bayside.teleport(2128, 8, Math.PI / 2));
  await run(() => window.bayside.advance(3));
  await shot('downtown');
  await run(() => window.bayside.time(21.5));
  await run(() => window.bayside.advance(1));
  await shot('night');
  const ok = await run(() => window.bayside.drive('vc_alton'));
  await run(() => window.bayside.advance(20));
  console.log('autopilot', ok, await run(() => window.bayside.robotaxi().auto), await run(() => window.bayside.renderInfo()));
};
