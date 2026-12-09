import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFocusStats, formatClock, remainingMs, shouldLogSprint } from '../src/utils/focusMath.js';

test('computes remaining time and formats MM:SS cleanly', () => {
  assert.equal(remainingMs(10000, 3500), 6500);
  assert.equal(remainingMs(10000, 15000), 0);
  assert.equal(formatClock(25 * 60 * 1000), '25:00');
  assert.equal(formatClock(61001), '01:02');
});

test('logs sprints only when >= 10 minutes and calculates consecutive streak', () => {
  assert.equal(shouldLogSprint(9), false);
  assert.equal(shouldLogSprint(10), true);

  const now = new Date(2026, 11, 8, 18, 0, 0);
  const log = [
    { d: '2026-12-08', m: 25, t: 't1' },
    { d: '2026-12-08', m: 15, t: 't2' },
    { d: '2026-12-07', m: 25, t: 't1' },
    { d: '2026-12-06', m: 25, t: 't1' },
    { d: '2026-12-04', m: 25, t: 't1' }, // gap on Dec 5
  ];
  const stats = computeFocusStats(log, now);
  assert.equal(stats.streak, 3);
  assert.equal(stats.today, 2);
  assert.equal(stats.minutesToday, 40);
});
