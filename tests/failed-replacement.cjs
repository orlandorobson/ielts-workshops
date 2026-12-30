const assert = require('node:assert/strict');
module.exports = async (page, player) => {
  const previous = await page.getAttribute(player, 'src');
  await page.evaluate(() => {
    window.MediaRecorder = class {
      start() {
        this.state = 'recording';
      }
      stop() {
        this.state = 'inactive';
        this.ondataavailable({ data: new Blob(['12345']) });
        queueMicrotask(() => this.onstop());
      }
    };
  });
  await page.click('#record');
  await page.click('#stop');
  await page.waitForFunction(() =>
    document.querySelector('#status').textContent.includes('Recording failed'),
  );
  assert.equal(await page.getAttribute(player, 'src'), previous);
  assert(await page.isVisible(player));
  assert(await page.isDisabled('#record'));
  assert(await page.isVisible('#mic-test'));
};
