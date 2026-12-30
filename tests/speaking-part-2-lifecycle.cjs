const assert = require('node:assert/strict'),
  pw = require('playwright'),
  fs = require('node:fs');
const engine = process.env.ENGINE || 'chromium';
(async () => {
  const browser = await pw[engine].launch();
  try {
    const p = await browser.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.calls = [];
      window.contexts = [];
      document.addEventListener(
        'play',
        (e) => {
          if (e.target.id === 'examiner') e.target.playbackRate = 4;
        },
        true,
      );
      navigator.mediaDevices.getUserMedia = async () => {
        const player = document.querySelector('#examiner');
        const call = {
          phase: document.querySelector('#phase').textContent,
          ended: player.ended,
          src: player.src,
        };
        calls.push(call);
        if (window.denyOnce) {
          window.denyOnce = false;
          throw new DOMException('Simulated permission failure', 'NotAllowedError');
        }
        const context = new AudioContext(),
          osc = context.createOscillator(),
          dest = context.createMediaStreamDestination();
        contexts.push(context);
        osc.connect(dest);
        osc.start();
        context.resume().catch(() => {});
        call.track = dest.stream.getAudioTracks()[0];
        // Separate synthetic Web Audio sources represent repeat access to one microphone.
        call.track.getSettings = () => ({ deviceId: 'synthetic-mic' });
        return dest.stream;
      };
    });
    await p.goto('http://127.0.0.1:8017/speaking/part-2/?diagnostics');
    await p.fill('#student-id', 'Synthetic test');
    await p.check('#consent');
    await require('./microphone.cjs')(p);
    await p.click('#start');
    await p.waitForFunction(() => document.querySelector('#phase').textContent === 'Preparation', null, {
      timeout: 70000,
    });
    const card = await p.innerText('#cue-card');
    await p.waitForTimeout(10500);
    assert.deepEqual(await p.evaluate(() => calls.map((c) => c.track.readyState)), ['ended']);
    await p.evaluate(() => {
      calls[0].track.dispatchEvent(new Event('mute'));
      navigator.mediaDevices.dispatchEvent(new Event('devicechange'));
    });
    assert.equal(await p.innerText('#phase'), 'Preparation');
    assert(await p.isHidden('#mic-test'));
    assert.equal(await p.innerText('#cue-card'), card);
    if (!process.env.REAL_TIMERS)
      await p.evaluate(() => {
        const now = performance.now.bind(performance);
        performance.now = () => now() + 61000;
      });
    await p.waitForSelector('#mic-test:visible', { timeout: 70000 });
    assert.equal(await p.innerText('#phase'), 'Preparation complete');
    assert.equal(await p.evaluate(() => calls.length), 1);
    await p.click('#mic-test');
    await p.waitForSelector('#mic-play:visible');
    await p.locator('#mic-play').evaluate((a) => {
      a.playbackRate = 4;
      return a.play();
    });
    await p.click('#mic-confirm');
    await p.evaluate(() => (window.denyOnce = true));
    await p.click('#retry-recording');
    await p.waitForSelector('#retry-recording:visible');
    assert.equal(await p.innerText('#cue-card'), card);
    await p.click('#retry-recording');
    await p.waitForSelector('#finish:visible');
    assert(
      await p.evaluate(
        () =>
          calls.length === 4 &&
          calls.slice(2).every((c) => c.ended && c.src.endsWith('SPEAK-START.mp3')),
      ),
    );
    await p.waitForTimeout(1600);
    await p.click('#finish');
    await p.waitForSelector('#download:visible');
    const download = p.waitForEvent('download');
    await p.getByText('Download local recording diagnostics').click();
    const { events } = JSON.parse(fs.readFileSync(await (await download).path(), 'utf8'));
    const names = events.map((e) => e.event);
    for (const type of [
      'device change',
      'preparation_started',
      'preparation_ended',
      'answer acquisition failed',
      'answer microphone ready',
      'speaking_started',
      'capture_ended',
    ])
      assert.equal(names.filter((n) => n === type).length, 1, type);
    assert(names.indexOf('preparation_ended') < names.indexOf('answer microphone requested'));
    assert.deepEqual(errors, []);
    console.log(
      'PASS',
      engine,
      'closed during preparation, device change, recheck, denied request, retained card, retry, valid recording, ZIP, diagnostics',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
