# Speaking recording acceptance

**Production gate closed.** No physical device is marked passed. Require physical iPhone and iPad Safari passes and explicit owner approval before rollout. Playwright WebKit does not replace Safari testing.

## Private HTTPS preview

Use the accompanying **Speaking-preview.zip** only for QA. It contains the three practice routes and assets, with uploads disabled, a restrictive connection policy and an optional forced conversion failure. The rest of the portal is absent. Never promote this ZIP to production.

1. Extract into an empty folder on a private test machine. Use a trusted HTTPS server confined to your test network. Serve only this folder, never the Git checkout. Use a certificate trusted by each device for the exact test hostname. Keep certificate keys outside that folder. Do not use a public tunnel or bypass certificate warnings.
2. If an approved test server is unavailable, the following Python 3 command serves the extracted folder on a private interface. Replace the example LAN address and certificate paths with your own. Run it only on a trusted network and stop it with Control-C after testing.

```sh
python3 - <<'PY'
import http.server, ssl
server = http.server.ThreadingHTTPServer(('192.168.1.20', 8443), http.server.SimpleHTTPRequestHandler)
tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
tls.load_cert_chain('/path/outside/preview/fullchain.pem', '/path/outside/preview/key.pem')
server.socket = tls.wrap_socket(server.socket, server_side=True)
server.serve_forever()
PY
```

3. Open https://preview.example.test:8443/speaking/part-1/?diagnostics using your certificate hostname. Repeat with part-2 and part-3. Check the private-test warning and microphone control. Do not submit. Use a made-up name, a synthetic number such as +1 202 555 0147 and non-private speech.
4. Select **Download local recording diagnostics** after each test and before leaving. Record actual OS and browser versions separately. The log is in memory only. Compare selected configuration, actual container, chunk bytes, decoded or playback duration and stop events. For forced native fallback repeat with **?diagnostics&native**. This switch exists only in the preview copy.

## Device register

| Device | OS and browser version | Result |
| --- | --- | --- |
| Physical iPhone Safari | | Not run |
| Physical iPad Safari | | Not run |
| Owner’s iPad Pro Safari | | Not run |
| macOS Safari | | Not run |
| Android Chrome | | Not run |
| Desktop Chrome or Edge | | Not run |
| Firefox | | Not run |

## Repeat on each device

- [ ] Deny permission first. Confirm Start stays locked. Restore access and retry. Consent to recording, speak for the full five seconds, listen to clear speech and confirm. Check both contact fields are required. Upload consent stays separate.
- [ ] Part 1. Listen to prompts, answer two questions, play back, replace one answer and finish early. Confirm the correct saved count and missing-question labels. Try a quiet answer with pauses. A silent or invalid test must never enable practice.
- [ ] Part 2. Hear the entire introduction, use a stopwatch for the full 60-second preparation and wait for the speaking prompt. Speak for two minutes, continue another 10 seconds and press Finish. Verify beginning and ending words, no forced stop and approximately 130 seconds of actual audio. Confirm the card matches the ZIP.
- [ ] Part 3. Stop one answer manually. Let another stop at 90 seconds. Package a partial set and verify only the selected set and questions appear.
- [ ] Download native files before packaging. Extract the ZIP and play each file in an independent compatible player. Compare beginning, middle, end, measured duration, bytes and extension with attempt.json. Verify question text, name and normalized phone. Confirm the test recording is absent.
- [ ] Repeat with forced conversion failure in all parts. Check native primary files, fallback text and ZIP downloads. In normal mode check MP3 plus originals when conversion succeeds.
- [ ] Separately try screen lock, app switch, a call and microphone disconnect during replacement. Check the old answer still plays and can be downloaded. No interrupted take should be counted or included. Check any recoverable partial is marked incomplete. Retest and record again without reloading.
- [ ] Disconnect during Part 2 preparation. Confirm a usable retry and that no invalid answer is saved. Double-tap Stop, change input and repeat the test. Preview uploads must remain blocked.

Copy one row per case. Mark failures and unperformed steps explicitly.

| Device / OS / browser | Case | Requested and actual MIME | Bytes | Stopwatch / file seconds | Playback | Pass / fail / not run | Notes |
| --- | --- | --- | ---: | --- | --- | --- | --- |
| | | | | | | Not run | |

Stop rollout on lost audio, clipping of words, unexplained duration differences, false saved states or failed recovery. Keep synthetic diagnostics for review. Delete local test files after review.

## Second repair — Part 2 iPad Pro retest

Use the new private HTTPS link with diagnostics enabled. The earlier ZIP and first QR code are for the previous build. For this local server, browser policy blocks outgoing connections and form submissions. Do not submit or enter real contact information.

1. Use the built-in speakers and microphone. Note the actual iPadOS version, Safari version and volume. Repeat the five-second microphone check and confirm the entire playback.
2. Tap Start practice. Note any sudden volume change during the introduction. After the third prompt, check that the countdown continues past 00:50 and reaches zero. The app should have no open microphone stream during the prompts or preparation.
3. Wait for the speaking prompt to end AND the screen to show “Recording your answer”. If Safari requires permission or a tap, follow the message on the same card. If the input changed, repeat the short check below the card and tap Start recording now. The full preparation should not repeat.
4. Speak for 2 minutes 10 seconds. Finish manually. Check both ends of the recording, duration, download and ZIP. Save diagnostics before navigating away, including on failure. A failed answer must preserve the card and allow another attempt.
5. Record the exact screen text, time remaining and audio route if anything unexpected happens. Stop on a certificate warning. Remove temporary test profiles from Settings after testing.

For automated checks, serve the checkout at 127.0.0.1:8017. Run node tests/speaking-part-2-lifecycle.cjs and repeat with ENGINE=webkit. The test waits past the reported ten-second reset, simulates an input change and denial, then checks recovery, packaging and diagnostic events. Set REAL_TIMERS=1 for a full minute. These tests use generated input and cannot establish actual iPad speaker volume or microphone quality.

## Screen wake protection · all three parts

Use the latest private diagnostic URL. In Safari, keep the app visible with the normal automatic lock setting, no external power or display changes during the test, and no real student data. Check the status when practice begins. “Screen wake protection active” means the browser granted a request. A warning means the device can still lock. Retry if offered. If protection remains unavailable, keep the display awake manually and record that result separately.

- Part 2 on the iPhone first. Use the built-in microphone. Let the minute of preparation run without touching the screen. Record for 2:10, leaving the screen untouched beyond the earlier 27-second interruption. Check the timer, both ends of the playback, ZIP and MP3. Download diagnostics before leaving. Look for wake requested, acquired, revoked or denied, suspended and finished events. Record Low Power Mode, device, OS and exact status.
- In Part 1, verify protection through examiner prompts, recording and question changes. Check release on entering results and renewed protection on returning to questions.
- In Part 3, verify protection while listening, through a manual answer and a 90-second answer. Check release when preparing a ZIP or leaving the set. Verify a new question or recording requests protection again.
- Separately interrupt a disposable answer with manual lock or app switching. Screen wake protection cannot prevent either. Check for an interruption message, recovery of usable partial audio, no completed replacement and a renewed wake request when visible. Stop on any unexpected test failure and save the log.
