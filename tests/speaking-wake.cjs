const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage();
      await page.goto('http://127.0.0.1:8017/speaking/part-1/');
      // Use a separate anchor to exercise failure paths independent of exam routing.
      const outcome = await page.evaluate(async () => {
        const { screenAwake } = await import('./screen-awake.js');
        const events = [],
          anchor = document.createElement('div');
        document.body.append(anchor);
        const controller = screenAwake(anchor, (event, data) => events.push([event, data]));
        const panel = anchor.previousElementSibling,
          button = panel.querySelector('button');
        const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
        function check(condition, message) {
          if (!condition) throw Error(message + JSON.stringify(events));
        }
        controller.start();
        await wait(500);
        const native = events.slice();
        controller.stop();
        function setAPI(value) {
          Object.defineProperty(navigator, 'wakeLock', { configurable: true, value });
        }
        setAPI(undefined);
        controller.start();
        check(panel.textContent.includes('may lock') && button.hidden, 'unsupported');
        controller.stop();
        let mode = 'deny',
          count = 0,
          resolvePending,
          lock;
        function grant() {
          const sentinel = new EventTarget();
          sentinel.released = false;
          sentinel.release = async () => {
            sentinel.released = true;
            sentinel.dispatchEvent(new Event('release'));
          };
          return sentinel;
        }
        setAPI({
          request: async (type) => {
            check(type === 'screen', 'wrong type');
            count++;
            if (mode === 'deny') throw new DOMException('test', 'NotAllowedError');
            if (mode === 'pending') return new Promise((resolve) => (resolvePending = resolve));
            return (lock = grant());
          },
        });
        controller.start();
        await wait();
        check(!button.hidden && panel.textContent.includes('may lock'), 'denied');
        mode = 'ok';
        button.click();
        await wait();
        controller.start();
        check(count === 2 && panel.textContent.includes('active'), 'retry or duplicate');
        await lock.release();
        await wait(950);
        check(count === 3 && !lock.released, 'revocation recovery');
        await lock.release();
        await wait(950);
        check(count === 3 && !button.hidden, 'bounded recovery');
        button.click();
        await wait();
        const visible = (state) => {
          Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
          document.dispatchEvent(new Event('visibilitychange'));
        };
        visible('hidden');
        check(lock.released, 'hidden release');
        visible('visible');
        await wait();
        check(count === 5 && !lock.released, 'visible recovery');
        dispatchEvent(new Event('pagehide'));
        check(lock.released, 'navigation release');
        dispatchEvent(new Event('pageshow'));
        await wait();
        check(count === 6 && !lock.released, 'back navigation');
        controller.stop();
        check(lock.released && panel.hidden, 'finish');
        mode = 'pending';
        controller.start();
        controller.stop();
        mode = 'ok';
        controller.start();
        await wait();
        const stale = grant();
        resolvePending(stale);
        await wait();
        check(stale.released && !lock.released, 'stale lock');
        controller.stop();
        mode = 'pending';
        controller.start();
        await wait(5150);
        check(!button.hidden && panel.textContent.includes('may lock'), 'timeout');
        const late = grant();
        resolvePending(late);
        await wait();
        check(late.released, 'late grant');
        controller.stop();
        return native;
      });
      console.log(engine.name(), 'native', outcome);
      assert(outcome.length);
      console.log(
        'PASS simulated grant, denial, unsupported API, retry, revocation, visibility, teardown, stale grants and timeout',
      );
    } finally {
      await browser.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
