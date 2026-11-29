const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const now = new Date('2026-11-29T10:00:00Z');
    await page.clock.install({ time: now });
    await page.clock.pauseAt(new Date(+now + 1000));
    await page.goto(process.env.READING_PREVIEW_URL || 'http://127.0.0.1:8001/reading/day-1/');
    const time = page.locator('.timer-time');
    const toggle = page.locator('#timer-toggle');
    const reset = page.locator('#timer-reset');
    const read = async expected => assert.equal(await time.textContent(), expected);
    const choose = group => page.locator('#reading-task').selectOption(group);

    await read('06:00');
    assert.equal(await toggle.textContent(), 'Start');
    await page.clock.runFor(3000);
    await read('06:00');
    await toggle.click();
    await page.clock.runFor(3000);
    await read('05:57');
    await page.locator('[data-workspace-pane=task]').click();
    await page.locator('[data-question="heading-flexible-0"] input').first().check();
    await page.locator('[data-workspace-pane=passage]').click();
    await read('05:57');
    await choose('2');
    await read('08:00');
    await page.clock.fastForward(3000);
    await choose('1');
    await read('05:54');

    await toggle.click();
    await page.reload();
    assert.equal(await toggle.textContent(), 'Resume');
    await page.clock.fastForward(4000);
    await read('05:54');
    await toggle.click();
    await page.reload();
    assert.equal(await toggle.textContent(), 'Pause');
    await page.clock.fastForward(354000);
    await read('00:00');
    await page.clock.runFor(3000);
    await read('+00:03');
    await page.reload();
    await read('+00:03');
    await page.locator('[data-workspace-pane=task]').click();
    const response = page.locator('[data-question="heading-flexible-0"]');
    assert(await response.locator('input').first().isChecked());
    await response.locator('[data-check]').click();
    assert(await response.locator('.feedback').isVisible());

    await toggle.click();
    await page.clock.runFor(3000);
    await read('+00:03');
    await reset.click();
    await page.reload();
    await read('06:00');
    assert.equal(await toggle.textContent(), 'Start');
    assert(await reset.isDisabled());
    await page.locator('[data-workspace-pane=task]').click();
    assert(await response.locator('.feedback').isVisible());
    console.log('PASS manual start, pause, resume, reset, overtime, topic and pane switching, refresh, and saved answers');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
