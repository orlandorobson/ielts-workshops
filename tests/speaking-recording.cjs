const playwright = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  for (const engine of (process.env.BROWSERS || 'chromium,webkit,firefox').split(',')) {
    const browser = await playwright[engine].launch({
      timeout: 30000,
      executablePath: engine === 'firefox' ? process.env.FIREFOX_EXECUTABLE : undefined,
    });
    try {
      const page = await browser.newPage();
      await page.goto('http://127.0.0.1:8017/speaking/part-1/');
      const results = await page.evaluate(async () => {
        const { validate, capture } = await import('../recording.js');
        const fetchTone = async (ext) => (await fetch('/tests/fixtures/tone.' + ext)).blob();
        const web = await fetchTone('webm'),
          mp4 = await fetchTone('m4a');
        const results = {};
        for (const [key, blob] of Object.entries({
          web,
          mp4,
          empty: new Blob(),
          five: web.slice(0, 5),
          header: mp4.slice(0, 32),
          corrupt: new Blob([web.slice(0, 4), new Uint8Array(1024)]),
          short: web,
        })) {
          try {
            const answer = await validate(blob, key === 'short' ? 12 : 1);
            results[key] = answer.blob.type;
          } catch (e) {
            results[key] = 'rejected';
          }
        }
        const fixture = results.web !== 'rejected' ? web : mp4;
        const original = OfflineAudioContext.prototype.decodeAudioData;
        OfflineAudioContext.prototype.decodeAudioData = async () => {
          throw Error('test');
        };
        try {
          results.native = (await validate(fixture, 1)).duration;
        } catch (e) {
          results.native = e.message;
        }
        OfflineAudioContext.prototype.decodeAudioData = original;
        return results;
      });
      console.log(engine, browser.version(), results);
      for (const k of ['empty', 'five', 'header', 'corrupt', 'short'])
        assert.equal(results[k], 'rejected');
      assert(results.web === 'audio/webm' || results.mp4 === 'audio/mp4');
      assert(results.native > 0);
      if (engine === 'webkit') assert.equal(results.mp4, 'audio/mp4');
      if (engine !== 'chromium') continue;
      assert.equal(results.web, 'audio/webm');
      await page.evaluate(async () => {
        const { capture } = await import('../recording.js');
        const fixture = await (await fetch('/tests/fixtures/tone.webm')).blob();
        const check = (x) => {
          if (!x) throw Error('Capture assertion failed');
        };
        for (const mode of [
          'constructor',
          'normal',
          'ended',
          'mute',
          'timeout',
          'inactive',
          'error',
          'unexpected',
          'five',
          'zero',
        ]) {
          let stops = 0,
            done = 0,
            saving = 0,
            r;
          const track = Object.assign(new EventTarget(), {
            readyState: 'live',
            enabled: true,
            stop() {
              this.readyState = 'ended';
            },
          });
          const stream = { active: true, getAudioTracks: () => [track], getTracks: () => [track] };
          window.MediaRecorder = class {
            constructor() {
              if (mode === 'constructor') throw Error('constructor');
              r = this;
            }
            start(...args) {
              check(!args.length);
              this.state = 'recording';
              this.ondataavailable({ data: new Blob() });
            }
            stop() {
              stops++;
              this.state = 'inactive';
              this.ondataavailable({
                data: mode === 'five' ? fixture.slice(0, 5) : mode === 'zero' ? new Blob() : fixture,
              });
              if (mode !== 'timeout') queueMicrotask(() => this.onstop());
            }
          };
          const now = Date.now;
          let stop, resolve;
          const completed = new Promise((res) => (resolve = res));
          try {
            stop = capture(
              stream,
              'audio/webm',
              () => saving++,
              (result) => {
                done++;
                resolve(result);
              },
            );
          } catch (e) {
            check(e.message === 'constructor');
            continue;
          }
          check(mode !== 'constructor');
          Date.now = () => now() + 1000;
          if (['ended', 'mute'].includes(mode)) track.dispatchEvent(new Event(mode));
          if (mode === 'error') r.onerror({ error: Error() });
          if (mode === 'unexpected') r.onstop();
          if (mode === 'inactive') {
            r.state = 'inactive';
            queueMicrotask(() => r.onstop());
          }
          stop();
          stop();
          Date.now = now;
          const result = await completed;
          check(done === 1 && saving === 1 && stops <= 1 && track.readyState === 'ended');
          if (['five', 'zero'].includes(mode)) check(result.error);
          else if (mode === 'normal') check(!result.broken && result.blob.size === fixture.size);
          else check(result.broken);
        }
      });
      console.log('PASS capture failure paths');
    } finally {
      await browser.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
