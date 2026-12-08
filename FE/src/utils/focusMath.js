import { addDaysYmd, formatYmd } from './deadlines.js';

export function remainingMs(endsAt, now = Date.now()) {
  if (!Number.isFinite(endsAt)) return 0;
  return Math.max(0, endsAt - now);
}

export function formatClock(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function shouldLogSprint(minutes) {
  return Number(minutes) >= 10;
}

export function computeFocusStats(log = [], now = new Date()) {
  const today = formatYmd(now);
  const yesterday = addDaysYmd(now, -1);

  const byDate = new Map();
  for (const entry of log) {
    if (!entry || typeof entry.d !== 'string') continue;
    const prev = byDate.get(entry.d) || { count: 0, minutes: 0 };
    byDate.set(entry.d, {
      count: prev.count + 1,
      minutes: prev.minutes + (Number(entry.m) || 0),
    });
  }

  let streak = 0;
  let cursor = byDate.has(today) ? today : byDate.has(yesterday) ? yesterday : null;
  if (cursor) {
    const start = new Date(`${cursor}T00:00:00`);
    while (byDate.has(formatYmd(start))) {
      streak += 1;
      start.setDate(start.getDate() - 1);
    }
  }

  const todayStats = byDate.get(today) || { count: 0, minutes: 0 };
  return {
    streak,
    today: todayStats.count,
    minutesToday: Math.round(todayStats.minutes),
  };
}
