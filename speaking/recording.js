// Only technical events are retained, in memory, when explicitly enabled.
const debug = new URLSearchParams(location.search).has('diagnostics'),
  events = [];
export function log(event, details = {}) {
  if (debug) events.push({ ms: Math.round(performance.now()), event, ...details });
}
const mp4 = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4'],
  web = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
const apple = /Apple/.test(navigator.vendor) || /iPhone|iPad/.test(navigator.userAgent);
const candidates = [...(apple ? [...mp4, ...web] : [...web, ...mp4]), ''].filter((type) => {
  let supported = true;
  try {
    supported = !type || !window.MediaRecorder?.isTypeSupported || MediaRecorder.isTypeSupported(type);
  } catch {
    supported = false;
  }
  log('candidate', { type, supported });
  return supported;
});
export function bounded(task, ms = 15000) {
  let timer;
  return Promise.race([
    task,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error('Operation timed out')), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}
function plausible(seconds, elapsed) {
  return (
    Number.isFinite(seconds) &&
    seconds >= 0.2 &&
    elapsed >= 0.2 &&
    Math.abs(seconds - elapsed) <= Math.max(0.35, elapsed * 0.18)
  );
}
async function playback(blob, elapsed) {
  const player = new Audio(),
    url = URL.createObjectURL(blob);
  try {
    player.muted = true;
    player.src = url;
    player.playbackRate = 4;
    const duration = await bounded(
      new Promise((resolve, reject) => {
        player.onerror = () => reject(Error('Audio playback failed'));
        player.onended = () => resolve(player.currentTime);
        player.play().catch(reject);
      }),
      10000 + elapsed * 1100,
    );
    log('native playback', { duration });
    return duration;
  } finally {
    player.pause();
    player.removeAttribute('src');
    URL.revokeObjectURL(url);
  }
}
export async function validate(raw, elapsed, declared = '', partial = false) {
  if (raw.size < 32) throw Error('Missing audio data');
  const bytes = new Uint8Array(await raw.arrayBuffer());
  const ascii = new TextDecoder('latin1').decode(bytes.subarray(0, 32));
  const format =
    ascii.slice(4, 8) === 'ftyp'
      ? 'mp4'
      : ascii.startsWith('OggS')
        ? 'ogg'
        : new DataView(bytes.buffer).getUint32(0) === 0x1a45dfa3
          ? 'webm'
          : null;
  if (!format) throw Error('Unknown audio container');
  // Require media payload, not just a file signature or an initialization segment.
  const contains = (pattern) =>
    bytes.some((b, i) => b === pattern[0] && pattern.every((v, j) => bytes[i + j] === v));
  if (format === 'webm' && !contains([0x1f, 0x43, 0xb6, 0x75])) throw Error('Missing WebM cluster');
  if (format === 'ogg' && !contains([79, 112, 117, 115, 72, 101, 97, 100]))
    throw Error('Missing Opus header');
  if (format === 'mp4') {
    const view = new DataView(bytes.buffer);
    let offset = 0,
      payload = false;
    while (offset < bytes.length) {
      if (offset + 8 > bytes.length) throw Error('Incomplete MP4 header');
      let length = view.getUint32(offset) || bytes.length - offset;
      const header = length === 1 ? 16 : 8;
      if (length === 1) length = Number(view.getBigUint64(offset + 8));
      if (length < header || offset + length > bytes.length) throw Error('Truncated MP4');
      if (view.getUint32(offset + 4) === 0x6d646174 && length > header) payload = true;
      offset += length;
    }
    if (!payload) throw Error('Missing MP4 media');
  }
  const mime = 'audio/' + format;
  const type = [raw.type, declared].find((t) => t?.split(';')[0].toLowerCase() === mime) || mime;
  const blob = new Blob([raw], { type });
  log('container', { type, bytes: blob.size, elapsed });
  let decoded, context;
  try {
    context = new OfflineAudioContext(1, 1, 44100);
    decoded = await bounded(context.decodeAudioData(bytes.buffer));
  } catch (e) {
    log('decoder error', { name: e.name });
  }
  if (decoded) {
    log('decoded', { duration: decoded.duration });
    if (
      !Array.from({ length: decoded.numberOfChannels }, (_, i) => i).some((i) =>
        decoded.getChannelData(i).some((x) => Math.abs(x) > 0.00003),
      )
    )
      throw Error('No microphone signal');
  }
  const duration =
    decoded?.duration ??
    (await playback(blob, elapsed).catch((e) => {
      log('native playback failed', { name: e.name });
      throw e;
    }));
  if (
    !plausible(duration, elapsed) &&
    !(partial && Number.isFinite(duration) && duration >= 0.2 && duration < elapsed)
  )
    throw Error('Audio duration does not match recording time');
  return { blob, duration };
}
export const extension = (b) =>
  b.type.includes('mp4') ? 'm4a' : b.type.includes('ogg') ? 'ogg' : 'webm';
export function nativeFile(id, blob, mp3) {
  const original = (mp3 ? 'originals/' : '') + id + '.' + extension(blob);
  const recording_reference = mp3 ? id + '.mp3' : original;
  return {
    files: [{ name: original, blob }, ...(mp3 ? [{ name: recording_reference, blob: mp3 }] : [])],
    metadata: {
      recording_reference,
      original_audio_file: original,
      original_audio_mime: blob.type,
      original_audio_bytes: blob.size,
      audio_mime: (mp3 || blob).type,
      audio_bytes: (mp3 || blob).size,
      conversion_status: mp3 ? 'mp3' : 'native',
    },
  };
}
export const fallback =
  'MP3 conversion was unavailable for some audio. Your original audio will be submitted for those answers.';
const close = (s) => s?.getTracks().forEach((t) => t.stop());
function check(stream) {
  const track = stream?.getAudioTracks()[0];
  log('track', { state: track?.readyState, muted: track?.muted, enabled: track?.enabled });
  if (
    !stream?.active ||
    track?.readyState !== 'live' ||
    track.muted ||
    !track.enabled ||
    document.hidden
  )
    throw Error('Microphone unavailable');
  return track;
}
async function acquire() {
  let expired = false;
  try {
    return await bounded(
      navigator.mediaDevices.getUserMedia({ audio: true }).then((s) => {
        if (expired) close(s);
        return s;
      }),
      30000,
    );
  } finally {
    expired = true;
  }
}
export function capture(stream, type, onSaving, done) {
  const track = check(stream),
    chunks = [];
  log('configuration', { requested: type || 'browser default' });
  let recorder;
  try {
    recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  } catch (e) {
    log('constructor error', { name: e.name });
    throw e;
  }
  let began = Date.now(),
    end,
    reason,
    timeout,
    settled = false,
    broken = false;
  let watchdog;
  const transition = (event) => log(event, { state: recorder.state, type: recorder.mimeType });
  function stop(why = 'manual') {
    if (settled || end !== undefined) return;
    if (
      why === 'interrupted' ||
      track.muted ||
      track.readyState !== 'live' ||
      !track.enabled ||
      document.hidden
    )
      broken = true;
    end = Date.now();
    reason = why;
    onSaving();
    transition('stop requested');
    timeout = setTimeout(() => {
      log('stop timeout');
      broken = true;
      finish();
    }, 6000);
    try {
      if (recorder.state === 'inactive') broken = true;
      else recorder.stop();
    } catch {
      broken = true;
      finish();
    }
  }
  function interrupt() {
    if (settled) return;
    broken = true;
    transition('interrupted');
    stop('interrupted');
  }
  const hidden = () => {
    if (document.hidden) interrupt();
  };
  async function finish() {
    if (settled) return;
    settled = true;
    clearTimeout(timeout);
    clearInterval(watchdog);
    if (end === undefined) {
      broken = true;
      end = Date.now();
      onSaving();
    }
    transition('finalise');
    const capturedAt = new Date().toISOString();
    document.removeEventListener('visibilitychange', hidden);
    window.removeEventListener('pagehide', interrupt);
    track.removeEventListener('ended', interrupt);
    track.removeEventListener('mute', interrupt);
    close(stream);
    const raw = new Blob(chunks, { type: chunks.find((c) => c.type)?.type || recorder.mimeType });
    log('final', { bytes: raw.size, count: chunks.length, broken });
    let result, error;
    try {
      result = await bounded(
        validate(raw, (end - began) / 1000, recorder.mimeType, broken),
        30000 + (end - began) * 1.2,
      );
    } catch (e) {
      error = e;
      log('invalid', {
        name: e.name,
        reason:
          e.message === 'No microphone signal'
            ? 'silent'
            : e.message === 'Audio duration does not match recording time'
              ? 'duration'
              : 'unusable',
      });
    }
    done({ ...result, error, broken, reason, capturedAt });
  }
  recorder.ondataavailable = (e) => {
    if (settled) return;
    log('chunk', { bytes: e.data.size, type: e.data.type });
    if (e.data.size) chunks.push(e.data);
  };
  recorder.onstop = finish;
  recorder.onerror = (e) => {
    log('recorder error', { name: e.error?.name });
    interrupt();
  };
  recorder.onpause = interrupt;
  recorder.onstart = () => transition('started');
  try {
    recorder.start();
  } catch (e) {
    log('start error', { name: e.name });
    throw e;
  }
  watchdog = setInterval(() => {
    if (
      end === undefined &&
      (recorder.state !== 'recording' || track.muted || track.readyState !== 'live' || !track.enabled)
    )
      interrupt();
  }, 500);
  began = Date.now();
  transition('start');
  if (debug) {
    const trace = (e) => log('track ' + e.type, { state: track.readyState, muted: track.muted });
    for (const type of ['mute', 'unmute', 'ended']) track.addEventListener(type, trace);
  }
  track.addEventListener('ended', interrupt);
  track.addEventListener('mute', interrupt);
  document.addEventListener('visibilitychange', hidden);
  window.addEventListener('pagehide', interrupt);
  return stop;
}

export function microphone(update, deferTest = () => false) {
  const $ = (id) => document.getElementById(id),
    panel = document.createElement('div'),
    backups = document.createElement('div');
  $('start').before(panel);
  $('status').after(backups);
  panel.innerHTML = `<p>Let’s check your microphone before you begin. Speak for five seconds, then listen back. This test stays on this page and is discarded after confirmation.</p>
 <button type="button" id="mic-test">Test microphone</button>
 <meter id="mic-level" hidden aria-label="Microphone input level" min="0" max="1"></meter>
 <audio id="mic-play" aria-label="Microphone test" controls hidden></audio>
 <button type="button" hidden id="mic-confirm">I heard my voice clearly</button>
 <p role="status" id="mic-message"></p>`;
  const button = $('mic-test'),
    player = $('mic-play'),
    confirm = $('mic-confirm'),
    message = $('mic-message'),
    consent = $('consent');
  let activeStop;
  let ready = false,
    index = 0,
    device,
    actual,
    busy = false,
    epoch = 0,
    cancel,
    automatic,
    meter;
  const supported = isSecureContext && navigator.mediaDevices?.getUserMedia && window.MediaRecorder;
  if (debug) {
    const link = document.createElement('button');
    link.textContent = 'Download local recording diagnostics';
    $('status').after(link);
    link.onclick = () => {
      const a = document.createElement('a');
      const versions = navigator.userAgent.match(
        /(?:Version|Safari|Chrome|Firefox|Edg|CriOS|FxiOS)\/[\d.]+|(?:OS|Mac OS X|Windows NT|Android) [\d_.]+/g,
      );
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ versions, events }, null, 2)]));
      a.download = 'microphone.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    };
  }
  function discard() {
    player.pause();
    if (player.src) URL.revokeObjectURL(player.src);
    player.hidden = confirm.hidden = true;
    player.removeAttribute('src');
    player.load();
  }
  function refresh() {
    button.disabled = !supported || !consent.checked || busy || !!activeStop;
    button.hidden = ready;
    if (!supported) message.textContent = 'Use HTTPS and a browser with microphone recording support.';
    update();
  }
  function reset(reason = '', rotate = false) {
    epoch++;
    ready = false;
    activeStop?.('interrupted');
    cancel?.('interrupted');
    discard();
    if (rotate) index = (index + 1) % candidates.length;
    if ($('setup').hidden) $('status').before(panel);
    else $('start').before(panel);
    panel.hidden = deferTest();
    message.textContent = reason;
    refresh();
  }
  function backup(id, blob, partial = false) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = id + (partial ? '-incomplete' : '') + '.' + extension(blob);
    a.textContent =
      'Download ' +
      id +
      (partial ? ' interrupted (incomplete)' : ' original') +
      ' · take ' +
      (backups.querySelectorAll('[data-answer="' + id + '"]').length + 1);
    a.dataset.answer = id;
    a.style.display = 'block';
    backups.append(a);
  }
  function clear() {
    for (const a of backups.children) URL.revokeObjectURL(a.href);
    backups.replaceChildren();
    reset();
  }
  consent.addEventListener('change', () => reset());
  navigator.mediaDevices?.addEventListener('devicechange', () => {
    log('device change');
    if (ready || busy || !player.hidden) reset('Audio devices changed. Test again.');
  });
  player.onended = () => {
    if (
      !player.hidden &&
      !player.muted &&
      player.volume > 0 &&
      player.played.length &&
      player.played.start(0) < 0.3 &&
      player.played.end(0) >= player.currentTime - 0.3
    )
      confirm.hidden = false;
    else message.textContent = 'Play the whole test with sound on, then confirm.';
  };
  player.onerror = () => {
    if (!player.hidden) reset('Playback failed. Test another format.', true);
  };
  confirm.onclick = () => {
    if (confirm.hidden || !consent.checked) return;
    discard();
    ready = true;
    log('preflight confirmed');
    message.textContent = 'Microphone ready.';
    panel.hidden = $('setup').hidden;
    refresh();
  };
  window.addEventListener('pagehide', () => {
    if (busy || !player.hidden) reset('Please repeat the microphone test.');
  });
  button.onclick = async () => {
    if (button.disabled || ready) return;
    if (!player.hidden) index = (index + 1) % candidates.length;
    discard();
    const token = ++epoch;
    busy = true;
    refresh();
    message.textContent = 'Requesting microphone…';
    let stream, context, levels;
    const level = $('mic-level');
    try {
      context = new AudioContext();
      context.resume().catch(() => {});
    } catch {}
    const cleanup = () => {
      clearInterval(levels);
      level.hidden = true;
      context?.close().catch(() => {});
      clearTimeout(automatic);
      clearInterval(meter);
      cancel = null;
      busy = false;
      refresh();
    };
    try {
      stream = await acquire();
      if (token !== epoch) {
        close(stream);
        cleanup();
        return;
      }
      const track = check(stream);
      device = track.getSettings().deviceId;
      if (context)
        try {
          const analyser = context.createAnalyser(),
            samples = new Float32Array(analyser.fftSize);
          context.createMediaStreamSource(stream).connect(analyser);
          level.hidden = false;
          levels = setInterval(() => {
            analyser.getFloatTimeDomainData(samples);
            level.value = Math.min(
              1,
              Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length) * 8,
            );
          }, 100);
        } catch {
          level.hidden = true;
        }
      const start = Date.now();
      cancel = capture(
        stream,
        candidates[index],
        () => {
          clearInterval(meter);
          message.textContent = 'Checking recording…';
        },
        (result) => {
          cleanup();
          if (token !== epoch) return;
          if (result.error || result.broken || result.duration < 3.5) {
            reset('Test failed. Check your microphone and try another format.', true);
            return;
          }
          log('preflight captured');
          actual = extension(result.blob);
          player.hidden = false;
          player.src = URL.createObjectURL(result.blob);
          message.textContent = 'Play the test to the end, then confirm. If unclear, test again.';
        },
      );
      message.textContent = 'Recording. Speak now…';
      meter = setInterval(() => {
        message.textContent =
          'Recording. Speak for ' +
          Math.max(1, 5 - Math.floor((Date.now() - start) / 1000)) +
          ' more seconds.';
      }, 1000);
      automatic = setTimeout(() => cancel?.(), 5000);
    } catch (e) {
      close(stream);
      cleanup();
      log('test error', { name: e.name });
      if (token === epoch)
        reset(
          stream
            ? 'Recording failed. Test another format.'
            : 'Permission denied or microphone unavailable. Allow microphone access and retry.',
          !!stream,
        );
    }
  };
  async function open() {
    if (!ready || !consent.checked) throw Error('Test your microphone first');
    log('answer microphone requested');
    const token = epoch,
      stream = await acquire().catch((e) => {
        log('microphone error', { name: e.name });
        throw e;
      });
    try {
      if (token !== epoch || check(stream).getSettings().deviceId !== device) {
        log('microphone changed');
        throw Error('Microphone changed');
      }
      log('answer microphone ready');
      return stream;
    } catch (e) {
      close(stream);
      throw e;
    }
  }
  function record(stream, id, saving, done) {
    if (!ready || !consent.checked || check(stream).getSettings().deviceId !== device)
      throw Error('Test your microphone again');
    const token = epoch;
    activeStop = capture(stream, candidates[index], saving, (r) => {
      activeStop = null;
      if (r.broken || r.error || token !== epoch || extension(r.blob) !== actual) {
        if (r.blob) backup(id, r.blob, true);
        const msg =
          (r.broken || token !== epoch
            ? 'Recording interrupted.'
            : 'Recording failed — please try again.') +
          ' Check the microphone and repeat the test. Earlier answers are safe.';
        reset(msg, true);
        done(null, msg);
        return;
      }
      backup(id, r.blob);
      done(r, 'Answer saved and validated.');
    });
    return activeStop;
  }
  queueMicrotask(refresh);
  return {
    get ready() {
      return ready;
    },
    open,
    record,
    reset,
    clear,
  };
}
