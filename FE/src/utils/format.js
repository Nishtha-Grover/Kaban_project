const dayHeadingFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const timeOnlyFormatter = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric',
  minute: '2-digit',
});

const shortDateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
});

export function formatDayHeading(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return dayHeadingFormatter.format(date);
}

export function formatActivityTime(isoString, includeDate = false) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Time unavailable';
  if (!includeDate) return timeOnlyFormatter.format(date);
  return `${shortDateFormatter.format(date)}, ${timeOnlyFormatter.format(date)}`;
}

export function formatBytes(bytes) {
  const size = Number(bytes) || 0;
  return `${(size / 1024).toFixed(1)} KB`;
}
