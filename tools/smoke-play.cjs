// Gameplay checks used by tools/smoke.cjs (SMOKE_SCRIPT=tools/smoke-play.cjs)
module.exports = async (page, out) => {
  const state = () => page.evaluate(() => window.bayside.state());
  const wait = (s) => page.evaluate((s) => window.bayside.advance(s), s);
  await page.evaluate(() => window.bayside.play());
  await wait(1);
  const start = await state();
  await page.evaluate(() => window.bayside.input({ forward: 1 }));
  await wait(4);
  const moving = await state();
  await page.evaluate(() => window.bayside.input(null));
  console.log('drive', { from: [start.x, start.z], to: [moving.x, moving.z], speed: moving.speed, gear: moving.gear });
  if (!(Math.abs(moving.speed) > 3)) throw new Error('car did not accelerate');
  await page.screenshot({ path: `${out}/drive.png` });
  await page.keyboard.press('KeyP');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/phone.png` });
  await page.keyboard.press('KeyP');
  await page.evaluate(() => window.bayside.walk(10, 10));
  await wait(1);
  console.log('foot', (await state()).foot, (await page.evaluate(() => window.bayside.sounds())).length, 'sounds');
  await page.screenshot({ path: `${out}/foot.png` });
};
