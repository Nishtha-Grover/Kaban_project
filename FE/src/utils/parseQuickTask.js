import { addDaysYmd, formatYmd, validCalendarDate } from './deadlines.js';
import { fuzzyMatch } from './fuzzy.js';

const PRIORITY_MAP = {
  low: 'low',
  med: 'medium',
  medium: 'medium',
  high: 'high',
  urgent: 'urgent',
};

const WEEKDAY_MAP = {
  sunday: 0, sun: 0,
  monday: 1, mon: 1,
  tuesday: 2, tue: 2,
  wednesday: 3, wed: 3,
  thursday: 4, thu: 4,
  friday: 5, fri: 5,
  saturday: 6, sat: 6,
};

const MONTH_MAP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

const shortDateFmt = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

function formatDueChip(ymd, keyword = '') {
  const formatted = shortDateFmt.format(new Date(`${ymd}T00:00:00Z`));
  if (keyword === 'today' || keyword === 'tonight') return `Today · ${formatted}`;
  if (keyword === 'tomorrow' || keyword === 'tmrw') return `Tomorrow · ${formatted}`;
  return formatted;
}

function resolveMonthDay(dayNum, monthName, now) {
  const month = MONTH_MAP[monthName.toLowerCase()];
  if (!month) return null;
  let year = now.getFullYear();
  const build = (y) => `${y}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
  const candidate = build(year);
  if (!validCalendarDate(candidate)) return null;
  if (candidate < formatYmd(now)) {
    const nextYear = build(year + 1);
    return validCalendarDate(nextYear) ? nextYear : candidate;
  }
  return candidate;
}

function nextWeekdayYmd(targetDow, now) {
  const diff = (targetDow - now.getDay() + 7) % 7 || 7;
  return addDaysYmd(now, diff);
}

function parseFirstDateToken(text, now) {
  const candidates = [];

  const scan = (regex, resolver) => {
    for (const m of text.matchAll(regex)) {
      const idx = m.index;
      const prefixLen = m[1]?.length || 0;
      const start = idx + prefixLen;
      const raw = m[0].slice(prefixLen);
      const end = start + raw.length;
      const res = resolver(m);
      if (res) candidates.push({ start, end, raw, ...res });
    }
  };

  // 1. ISO date YYYY-MM-DD
  scan(/(^|\s)(\d{4}-\d{2}-\d{2})(?=\s|$)/gi, (m) => {
    const ymd = m[2];
    if (!validCalendarDate(ymd)) return null;
    return { dueDate: ymd, label: formatDueChip(ymd) };
  });

  // 2. Relative today / tonight / tomorrow / tmrw / next week
  scan(/(^|\s)(today|tonight|tomorrow|tmrw|next\s+week)(?=\s|$)/gi, (m) => {
    const kw = m[2].toLowerCase().replace(/\s+/g, ' ');
    const ymd =
      kw === 'today' || kw === 'tonight'
        ? formatYmd(now)
        : kw === 'next week'
          ? addDaysYmd(now, 7)
          : addDaysYmd(now, 1);
    return { dueDate: ymd, label: formatDueChip(ymd, kw) };
  });

  // 3. "in N days/weeks"
  scan(/(^|\s)(in\s+(\d+)\s+(day|days|week|weeks))(?=\s|$)/gi, (m) => {
    const n = Number(m[3]);
    if (!Number.isFinite(n) || n < 0 || n > 3650) return null;
    const mult = m[4].toLowerCase().startsWith('week') ? 7 : 1;
    const ymd = addDaysYmd(now, n * mult);
    return { dueDate: ymd, label: formatDueChip(ymd) };
  });

  // 4. Prefixed weekday (allows 3-letter abbrevs)
  scan(
    /(^|\s)((?:on|by|due|this|next)\s+(sun(?:day)?|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?))(?=\s|$)/gi,
    (m) => {
      const dow = WEEKDAY_MAP[m[3].toLowerCase()];
      if (dow === undefined) return null;
      const ymd = nextWeekdayYmd(dow, now);
      return { dueDate: ymd, label: formatDueChip(ymd) };
    }
  );

  // 5. Standalone full weekday names
  scan(/(^|\s)(sunday|monday|tuesday|wednesday|thursday|friday|saturday)(?=\s|$)/gi, (m) => {
    const dow = WEEKDAY_MAP[m[2].toLowerCase()];
    const ymd = nextWeekdayYmd(dow, now);
    return { dueDate: ymd, label: formatDueChip(ymd) };
  });

  // 6. "15 dec" or "dec 15"
  scan(
    /(^|\s)((\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?))(?=\s|$)/gi,
    (m) => {
      const ymd = resolveMonthDay(Number(m[3]), m[4], now);
      return ymd ? { dueDate: ymd, label: formatDueChip(ymd) } : null;
    }
  );
  scan(
    /(^|\s)((jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2}))(?=\s|$)/gi,
    (m) => {
      const ymd = resolveMonthDay(Number(m[4]), m[3], now);
      return ymd ? { dueDate: ymd, label: formatDueChip(ymd) } : null;
    }
  );

  if (!candidates.length) return null;
  candidates.sort((a, b) => a.start - b.start);
  return candidates[0];
}

export function parseQuickTask(text, { now = new Date(), tasks = {} } = {}) {
  const input = String(text || '');
  const consumed = [];
  const tokens = [];
  const taskValues = Object.values(tasks);

  const overlaps = (start, end) =>
    consumed.some((r) => !(end <= r.start || start >= r.end));

  // 1. Prerequisite tokens: after:"..." or after:word
  for (const m of input.matchAll(/(^|\s)after:(?:"([^"]+)"|([^\s]+))/gi)) {
    const start = m.index + m[1].length;
    const raw = m[0].slice(m[1].length);
    const end = start + raw.length;
    const query = (m[2] ?? m[3] ?? '').trim();
    consumed.push({ start, end });

    if (!query) continue;
    let best = null;
    for (const task of taskValues) {
      const match = fuzzyMatch(query, task.title);
      if (match && (!best || match.score > best.score)) {
        best = { task, score: match.score };
      }
    }
    if (best) {
      tokens.push({
        type: 'dep',
        raw,
        start,
        end,
        value: best.task.id,
        label: `after: ${best.task.title}`,
      });
    } else {
      tokens.push({
        type: 'unresolved',
        raw,
        start,
        end,
        value: query,
        label: `No task matches “${query}”`,
      });
    }
  }

  // 2. Category tokens: @"..." or @word
  for (const m of input.matchAll(/(^|\s)@(?:"([^"]+)"|([^\s]+))/g)) {
    const start = m.index + m[1].length;
    const raw = m[0].slice(m[1].length);
    const end = start + raw.length;
    if (overlaps(start, end)) continue;
    const cat = (m[2] ?? m[3] ?? '').trim().slice(0, 60);
    if (!cat) continue;
    consumed.push({ start, end });
    tokens.push({ type: 'category', raw, start, end, value: cat, label: `@${cat}` });
  }

  // 3. Priority tokens: !low !med !medium !high !urgent
  for (const m of input.matchAll(/(^|\s)!(low|med|medium|high|urgent)(?=\s|$)/gi)) {
    const start = m.index + m[1].length;
    const raw = m[0].slice(m[1].length);
    const end = start + raw.length;
    if (overlaps(start, end)) continue;
    const prio = PRIORITY_MAP[m[2].toLowerCase()];
    consumed.push({ start, end });
    tokens.push({
      type: 'priority',
      raw,
      start,
      end,
      value: prio,
      label: prio[0].toUpperCase() + prio.slice(1),
    });
  }

  // 4. Tag tokens: #word (boundary checked so C# is preserved in title)
  for (const m of input.matchAll(/(^|\s)#([A-Za-z0-9_-]{1,30})(?=\s|$)/g)) {
    const start = m.index + m[1].length;
    const raw = m[0].slice(m[1].length);
    const end = start + raw.length;
    if (overlaps(start, end)) continue;
    consumed.push({ start, end });
    tokens.push({
      type: 'tag',
      raw,
      start,
      end,
      value: m[2],
      label: `#${m[2]}`,
    });
  }

  // 5. First valid date phrase
  const dateToken = parseFirstDateToken(input, now);
  if (dateToken && !overlaps(dateToken.start, dateToken.end)) {
    consumed.push({ start: dateToken.start, end: dateToken.end });
    tokens.push({
      type: 'date',
      raw: dateToken.raw,
      start: dateToken.start,
      end: dateToken.end,
      value: dateToken.dueDate,
      label: dateToken.label,
    });
  }

  // Reconstruct title from unconsumed spans
  const sortedSpans = [...consumed].sort((a, b) => a.start - b.start);
  let cursor = 0;
  let titleParts = [];
  for (const span of sortedSpans) {
    if (span.start > cursor) titleParts.push(input.slice(cursor, span.start));
    cursor = Math.max(cursor, span.end);
  }
  if (cursor < input.length) titleParts.push(input.slice(cursor));
  const title = titleParts.join(' ').replace(/\s+/g, ' ').trim();

  // Extract aggregated fields
  let priority = 'medium';
  let category = 'General';
  let dueDate = '';
  const tags = [];
  const seenTags = new Set();
  const dependsOn = [];
  const seenDeps = new Set();
  const unresolved = [];

  for (const t of tokens.sort((a, b) => a.start - b.start)) {
    if (t.type === 'priority') priority = t.value;
    else if (t.type === 'category') category = t.value;
    else if (t.type === 'date') dueDate = t.value;
    else if (t.type === 'tag') {
      const lower = t.value.toLowerCase();
      if (!seenTags.has(lower) && tags.length < 6) {
        seenTags.add(lower);
        tags.push(t.value);
      }
    } else if (t.type === 'dep') {
      if (!seenDeps.has(t.value)) {
        seenDeps.add(t.value);
        dependsOn.push(t.value);
      }
    } else if (t.type === 'unresolved') {
      unresolved.push(t.value);
    }
  }

  return {
    title,
    priority,
    dueDate,
    tags,
    category,
    dependsOn,
    unresolved,
    tokens: tokens.sort((a, b) => a.start - b.start),
  };
}
