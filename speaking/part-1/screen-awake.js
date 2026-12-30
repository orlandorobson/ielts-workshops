// Practice remains usable even if power policy denies or revokes the screen lock.
// Never let a delayed request keep a hidden page or finished attempt awake.
export function screenAwake(anchor, log) {
  const panel = document.createElement('div');
  const status = document.createElement('small');
  const retry = document.createElement('button');
  panel.id = 'screen-awake';
  panel.style.gridColumn = '1';
  panel.hidden = true;
  status.setAttribute('role', 'status');
  retry.type = 'button';
  retry.className = 'secondary';
  retry.textContent = 'Retry screen protection';
  retry.hidden = true;
  panel.append(status, document.createTextNode(' '), retry);
  anchor.before(panel);

  let active = false,
    generation = 0,
    held,
    pending,
    retryTimer,
    suspended = false;
  const visible = () => active && !suspended && document.visibilityState === 'visible';

  function show(text, canRetry = false) {
    status.textContent = text;
    retry.hidden = !canRetry;
  }
  function warn(canRetry = true) {
    show('Screen may lock. Keep this page visible and your screen awake while speaking.', canRetry);
  }
  function release(lock) {
    if (lock && !lock.released) lock.release().catch((e) => log('wake release error', { name: e.name }));
  }
  function cancel() {
    generation++;
    clearTimeout(retryTimer);
    clearTimeout(pending?.timer);
    pending = undefined;
    const previous = held;
    held = undefined;
    release(previous);
  }

  async function request(reason, allowRecovery = true) {
    if (!visible() || pending || held) return;
    clearTimeout(retryTimer);
    if (!navigator.wakeLock?.request) {
      log('wake unsupported');
      warn(false);
      return;
    }
    const current = { id: ++generation };
    pending = current;
    log('wake requested', { reason });
    show('Requesting screen wake protection…');
    current.timer = setTimeout(() => {
      if (pending !== current) return;
      pending = undefined;
      log('wake timeout');
      warn();
    }, 5000);
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (pending !== current || !visible()) {
        release(lock);
        log('wake stale request released');
        return;
      }
      held = lock;
      function lost() {
        if (current.id !== generation || held !== lock) return;
        held = undefined;
        log('wake revoked', { visible: visible() });
        warn();
        // One automatic retry per loss. Avoid a loop if power policy keeps revoking.
        if (visible() && allowRecovery) {
          retryTimer = setTimeout(() => request('revoked', false), 750);
        }
      }
      if (lock.released) return lost();
      lock.addEventListener('release', lost, { once: true });
      log('wake acquired', { reason });
      show('Screen wake protection active');
    } catch (error) {
      if (pending !== current) return;
      log('wake denied', { name: error.name });
      warn();
    } finally {
      clearTimeout(current.timer);
      if (pending === current) pending = undefined;
    }
  }
  function sync() {
    if (!active) return;
    if (visible()) request('visible');
    else {
      log('wake suspended');
      cancel();
      warn();
    }
  }
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => {
    suspended = true;
    sync();
  });
  window.addEventListener('pageshow', () => {
    suspended = false;
    sync();
  });
  retry.onclick = () => request('retry');
  return {
    start() {
      if (active) return;
      active = true;
      panel.hidden = false;
      request('practice');
    },
    stop() {
      if (!active) return;
      active = false;
      panel.hidden = true;
      log('wake finished', { held: !!held });
      cancel();
    },
  };
}
