const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function validCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function formatYmd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysYmd(now, offsetDays) {
  const copy = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  return formatYmd(copy);
}

export function nextMondayYmd(now = new Date()) {
  const day = now.getDay(); // 0=Sun..6=Sat
  const daysToMonday = ((8 - day) % 7) || 7;
  return addDaysYmd(now, daysToMonday);
}

// Compare calendar dates, not elapsed hours (which vary across DST).
export function daysUntil(date, now = new Date()) {
  if (!validCalendarDate(date)) return null;
  const parsed = new Date(`${date}T00:00:00Z`);
  const today = new Date(0);
  today.setUTCFullYear(now.getFullYear(), now.getMonth(), now.getDate());
  today.setUTCHours(0, 0, 0, 0);
  return Math.round((parsed - today) / 86400000);
}

export function isOverdue(task, now = new Date()) {
  const days = daysUntil(task.dueDate, now);
  return task.status !== 'done' && days !== null && days < 0;
}

export function isDueSoon(task, now = new Date()) {
  const days = daysUntil(task.dueDate, now);
  return task.status !== 'done' && days !== null && days >= 0 && days <= 3;
}

export function deadlineLabel(task, now = new Date()) {
  const days = daysUntil(task.dueDate, now);
  if (days === null) return 'No due date';
  const formatted = dateFormatter.format(new Date(`${task.dueDate}T00:00:00Z`));
  if (task.status === 'done') return `Due ${formatted}`;
  if (days < 0) return `${Math.abs(days)} day${days === -1 ? '' : 's'} overdue`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due ${formatted}`;
}
