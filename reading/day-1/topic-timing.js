// Minutes by original activity number, grouped by topic.
// Practice activities use IELTS-style questions. The rest include guided reading or review.
export const activityMinutes = [
  1, 2, 3,              // Flexible Working
  5, 3,                 // Urban Trees
  2, 4, 3,              // Large Language Model
  6, 5, 3,              // Curitiba
  3, 6,                 // Mohammed from Sohar
  2, 8, 12, 4,          // Food
  3, 3, 5, 8, 5, 4, 6, 3, 2, // Bedouin Life
  4, 5, 4, 5, 5, 5, 6, // Electric Vehicles
  5, 6, 5, 4, 6, 5, 6, 2, // Digital Football
  7, 5, 2,              // Ferrari
  4, 7, 8, 7, 7,        // Amouage
];

export const practiceActivities = new Set([3, 5, 8, 10, 15, 21, 31, 33, 38, 40, 47, 48, 49]);

export function installTopicTimer(timers, save) {
  const timer = document.querySelector('.topic-timer');
  const display = timer.querySelector('.timer-time');
  const toggle = document.getElementById('timer-toggle');
  const reset = document.getElementById('timer-reset');
  let topic;

  function current() {
    return timers[topic.group];
  }

  function elapsed(record) {
    if (!record) return 0;
    return record.elapsed + (record.startedAt === null ? 0 : Math.max(0, Date.now() - record.startedAt));
  }

  function paint() {
    if (!topic) return;
    const remaining = topic.minutes * 60000 - elapsed(current());
    const extra = remaining < 0;
    const seconds = extra ? Math.floor(-remaining / 1000) : Math.ceil(remaining / 1000);
    const time = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
    display.textContent = extra ? `+${time}` : time;
    display.setAttribute('aria-label', extra ? 'Extra time' : 'Time remaining');
  }

  function updateControls() {
    const record = current();
    toggle.textContent = !record ? 'Start' : record.startedAt === null ? 'Resume' : 'Pause';
    reset.disabled = !record;
    paint();
  }

  toggle.addEventListener('click', () => {
    const record = current();
    timers[topic.group] = !record || record.startedAt === null
      ? {elapsed: elapsed(record), startedAt: Date.now()}
      : {elapsed: elapsed(record), startedAt: null};
    save();
    updateControls();
  });

  reset.addEventListener('click', () => {
    delete timers[topic.group];
    save();
    updateControls();
    toggle.focus();
  });

  // Use timestamps so a running timer stays accurate while away from a topic, across refreshes and during browser throttling.
  setInterval(paint, 250);
  return nextTopic => {
    topic = nextTopic;
    const record = current();
    if (record && (!Number.isFinite(record.elapsed) || record.elapsed < 0 ||
      (record.startedAt !== null && !Number.isFinite(record.startedAt)))) {
      delete timers[topic.group];
    }
    timer.hidden = false;
    updateControls();
  };
}
