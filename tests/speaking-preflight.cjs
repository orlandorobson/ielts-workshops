const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  });
  try {
    const p = await b.newPage({ permissions: ['microphone'] });
    await p.addInitScript(() => {
      const Recorder = MediaRecorder;
      window.choices = [];
      window.MediaRecorder = class extends Recorder {
        static isTypeSupported(t) {
          return (
            t !== 'audio/webm;codecs=opus' &&
            t !== 'audio/ogg;codecs=opus' &&
            Recorder.isTypeSupported(t)
          );
        }
        constructor(stream, opts) {
          choices.push(opts?.mimeType || 'default');
          if (choices.length === 1) throw Error('advertised but failed constructor');
          super(stream, opts);
          if (choices.length === 2 || choices.length === 4)
            this.addEventListener('dataavailable', (e) =>
              Object.defineProperty(e, 'data', {
                value: new Blob([choices.length === 2 ? '12345' : '']),
              }),
            );
        }
      };
      document.addEventListener(
        'play',
        (e) => {
          if (e.target.id === 'examiner') e.target.playbackRate = 16;
        },
        true,
      );
    });
    await p.goto('http://127.0.0.1:8017/speaking/part-2/?diagnostics');
    assert(await p.isDisabled('#mic-test'));
    await p.check('#consent');
    for (const text of ['Recording failed', 'Test failed']) {
      await p.click('#mic-test');
      await p.waitForFunction(
        (t) => document.querySelector('#mic-message').textContent.startsWith(t),
        text,
      );
      assert(await p.isDisabled('#start'));
    }
    await require('./microphone.cjs')(p);
    assert(await p.isDisabled('#start'));
    await p.fill('#student-id', 'Synthetic test');
    await p.click('#start');
    await p.waitForFunction(() => document.querySelector('#phase').textContent === 'Preparation');
    await p.evaluate(() => {
      const now = performance.now.bind(performance);
      performance.now = () => now() + 61000;
    });
    await p.click('#finish');
    await p.waitForSelector('#mic-test:visible');
    assert(await p.isVisible('#cue-card'));
    assert(await p.isHidden('#setup'));
    assert(await p.isDisabled('#start'));
    assert(await p.isEnabled('#mic-test'));
    assert(await p.isHidden('#download'));
    const choices = await p.evaluate(() => window.choices);
    assert.equal(choices.length, 4);
    assert.equal(choices[0], 'audio/webm');
    assert.notEqual(choices[1], choices[2]);
    assert.equal(choices[2], choices[3]);
    console.log(
      'PASS consent, unsupported type, constructor, five bytes, verified format reuse, Part 2 zero-byte recovery',
      choices,
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
