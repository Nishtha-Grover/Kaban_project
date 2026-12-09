import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuickTask } from '../src/utils/parseQuickTask.js';

const fixedNow = new Date(2026, 11, 8, 10, 0, 0); // Tue Dec 8, 2026

test('parses priority, tags, category, date, and remaining title', () => {
  const parsed = parseQuickTask('Finish DSA lab tomorrow !high #arrays #trees @Assignment', {
    now: fixedNow,
  });
  assert.equal(parsed.title, 'Finish DSA lab');
  assert.equal(parsed.priority, 'high');
  assert.equal(parsed.dueDate, '2026-12-09');
  assert.deepEqual(parsed.tags, ['arrays', 'trees']);
  assert.equal(parsed.category, 'Assignment');
});

test('plain title without tokens stays intact and keeps C# intact', () => {
  const parsed = parseQuickTask('Review C# polymorphism notes', { now: fixedNow });
  assert.equal(parsed.title, 'Review C# polymorphism notes');
  assert.deepEqual(parsed.tags, []);
  assert.equal(parsed.priority, 'medium');
  assert.equal(parsed.dueDate, '');
});

test('three-letter weekday requires preposition, full weekday works standalone', () => {
  const noPrep = parseQuickTask('Sun exposure essay', { now: fixedNow });
  assert.equal(noPrep.dueDate, '');
  assert.equal(noPrep.title, 'Sun exposure essay');

  const withPrep = parseQuickTask('Lab viva by fri', { now: fixedNow });
  assert.equal(withPrep.dueDate, '2026-12-11');
  assert.equal(withPrep.title, 'Lab viva');

  const sameWeekday = parseQuickTask('Weekly review tuesday', { now: fixedNow });
  assert.equal(sameWeekday.dueDate, '2026-12-15'); // next week when today is Tuesday
});

test('rejects invalid calendar dates like 31 feb', () => {
  const parsed = parseQuickTask('Impossible deadline 31 feb', { now: fixedNow });
  assert.equal(parsed.dueDate, '');
  assert.equal(parsed.title, 'Impossible deadline 31 feb');
});

test('caps unique tags at 6', () => {
  const parsed = parseQuickTask('Study #t1 #t2 #t3 #t4 #t5 #t6 #t7 #T1', { now: fixedNow });
  assert.deepEqual(parsed.tags, ['t1', 't2', 't3', 't4', 't5', 't6']);
});

test('resolves after: fuzzy match and records unresolved prerequisites', () => {
  const tasks = {
    a1: { id: 'a1', title: 'Collect lab data' },
    a2: { id: 'a2', title: 'Read chapter 4' },
  };
  const ok = parseQuickTask('Write report after:"Collect data" in 3 days', {
    now: fixedNow,
    tasks,
  });
  assert.deepEqual(ok.dependsOn, ['a1']);
  assert.deepEqual(ok.unresolved, []);
  assert.equal(ok.dueDate, '2026-12-11');
  assert.equal(ok.title, 'Write report');

  const miss = parseQuickTask('Deploy app after:nonexistentxyz', { now: fixedNow, tasks });
  assert.deepEqual(miss.dependsOn, []);
  assert.deepEqual(miss.unresolved, ['nonexistentxyz']);
});
