const assert = require('node:assert/strict');
module.exports = async (page) => {
  await page.fill('#whatsapp-number', '+٩٦٨۹۱۲۳۴۵۶۷');
  assert(await page.isDisabled('#start'));
  await page.click('#mic-test');
  await page.waitForSelector('#mic-play:visible', { timeout: 14000 });
  assert(await page.isDisabled('#start'));
  await page.locator('#mic-play').evaluate((a) => {
    a.playbackRate = 4;
    return a.play();
  });
  await page.click('#mic-confirm', { timeout: 8000 });
};
