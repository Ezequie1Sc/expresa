import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const origin = process.env.EXPRESA_TEST_ORIGIN || 'http://localhost:4200';
const captures = process.env.EXPRESA_CAPTURE_DIR;
if (captures) await mkdir(captures, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
});
const errors = [];
async function open(width, height, options = {}) {
  const p = await browser.newPage({ viewport: { width, height }, ...options });
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(origin);
  await p.locator('.hero').waitFor();
  return p;
}
async function shot(p, name) {
  if (captures)
    await p.screenshot({
      path: path.join(captures, name + '.jpg'),
      quality: 87,
    });
}
async function gotoY(p, y) {
  await p.evaluate((y) => scrollTo(0, y), y);
  await p.waitForFunction((y) => Math.abs(scrollY - y) < 2, y);
  await p.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
}
async function top(p, selector) {
  return p
    .locator(selector)
    .evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY));
}
async function settled(p) {
  await p.waitForFunction(() => !document.querySelector('.intro-active'));
}
try {
  for (const kind of ['skip', 'wheel', 'keyboard', 'touch']) {
    const p = await open(1100, 780, {
      hasTouch: kind === 'touch',
      isMobile: kind === 'touch',
    });
    const skip = p.getByRole('button', { name: 'Omitir apertura' });
    await skip.waitFor();
    if (kind === 'skip') await skip.click();
    if (kind === 'wheel') await p.mouse.wheel(0, 280);
    if (kind === 'keyboard') await p.keyboard.press('Escape');
    if (kind === 'touch') {
      const session = await p.context().newCDPSession(p);
      for (const [type, touchPoints] of [
        ['touchStart', [{ x: 180, y: 450 }]],
        ['touchMove', [{ x: 180, y: 320 }]],
        ['touchEnd', []],
      ])
        await session.send('Input.dispatchTouchEvent', { type, touchPoints });
    }
    await settled(p);
    assert.equal(
      await p
        .locator('.line > span')
        .first()
        .evaluate((e) => getComputedStyle(e).opacity),
      '1',
    );
    await p.reload();
    await p.locator('.hero').waitFor();
    assert.equal(await skip.isVisible(), false);
    await p.close();
  }
  for (const [width, height] of [
    [390, 844],
    [620, 740],
    [768, 1024],
    [900, 600],
    [1366, 768],
    [1920, 1080],
  ]) {
    const p = await open(width, height, {
      hasTouch: width < 850,
      isMobile: width < 850,
    });
    if (width === 1366) {
      await p.locator('.skip-intro').waitFor();
      await p.waitForTimeout(720);
      await shot(p, 'apertura-tipografia');
      await p.waitForTimeout(450);
      await shot(p, 'apertura-manos');
    }
    await settled(p);
    const boundary = await top(p, '#gestos');
    for (const fraction of [0.18, 0.39, 0.62, 0.83, 1, 0.71, 0.46]) {
      await gotoY(p, Math.round(boundary * fraction));
      const ok = await p.evaluate(() => {
        const stage = document.querySelector('.hand-stage');
        const title = document
          .querySelector('.gesture-head h2')
          .getBoundingClientRect();
        return (
          getComputedStyle(stage).overflowY === 'clip' &&
          stage.getBoundingClientRect().bottom <= title.top &&
          [...document.querySelectorAll('.traveler')].every((el) =>
            stage.contains(el),
          )
        );
      });
      assert(ok, 'La ilustración ha salido de su área de composición');
      if (fraction === 0.62 && [390, 1366].includes(width))
        await shot(p, 'transicion-' + width);
    }
    const stage = await top(p, '.horizontal');
    if (width >= 850) {
      for (const fraction of [0, 0.5, 1, 1.5, 2, 1.5, 0.5, 0]) {
        await gotoY(p, Math.round(stage + fraction * width));
        const result = await p.locator('.track').evaluate((e) => ({
          x: e.getBoundingClientRect().left,
          y: e.getBoundingClientRect().top,
        }));
        assert(
          Math.abs(result.x + fraction * width) < 3 && Math.abs(result.y) < 2,
          JSON.stringify(result),
        );
      }
    } else {
      assert(
        await p
          .locator('.voice')
          .evaluate(
            (e) =>
              e.getBoundingClientRect().top >
              e.previousElementSibling.getBoundingClientRect().top,
          ),
      );
    }
    await p.locator('.cta').scrollIntoViewIfNeeded();
    const before = await p.evaluate(() => scrollY);
    await p.locator('.cta').click();
    await p.waitForURL('**/app');
    await p.goBack();
    await p.locator('.hero').waitFor({ state: 'attached' });
    await p.waitForFunction((y) => Math.abs(scrollY - y) < 4, before, {
      timeout: 5000,
    });
    assert.equal(await p.locator('.skip-intro').isVisible(), false);
    await p.setViewportSize({ width: 740, height: 850 });
    await p.locator('.scroll-stage').waitFor({ state: 'detached' });
    await p.close();
    console.log(
      'PASS transición, modalidades, retorno y resize',
      width,
      height,
    );
  }
  const history = await open(1100, 780);
  await settled(history);
  const client = await history.context().newCDPSession(history);
  const { result } = await client.send('Runtime.evaluate', {
    expression: 'window',
  });
  const counts = async () => {
    const { listeners } = await client.send('DOMDebugger.getEventListeners', {
      objectId: result.objectId,
    });
    return ['wheel', 'touchmove', 'scroll', 'resize', 'keydown'].map(
      (type) => listeners.filter((item) => item.type === type).length,
    );
  };
  const returned = [];
  for (let visit = 0; visit < 3; visit++) {
    await history.locator('.enter').click();
    await history.waitForURL('**/app');
    await history.goBack();
    await history.locator('.hero').waitFor();
    await history.waitForTimeout(200);
    returned.push(await counts());
  }
  assert.deepEqual(returned[1], returned[0]);
  assert.deepEqual(returned[2], returned[0]);
  await history.close();
  const slow = await browser.newPage();
  await slow.route('**/art/hand-blue-sleeve.webp', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1600));
    await route.continue();
  });
  await slow.goto(origin, { waitUntil: 'domcontentloaded' });
  await slow.locator('.hero').waitFor();
  await slow.waitForFunction(
    () => !document.querySelector('.intro-active'),
    undefined,
    { timeout: 1500 },
  );
  await slow.waitForLoadState('load');
  await slow.close();
  const reduce = await open(1366, 768, { reducedMotion: 'reduce' });
  assert.equal(await reduce.locator('.scroll-stage,.intro-active').count(), 0);
  await reduce.close();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
