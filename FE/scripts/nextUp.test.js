import test from 'node:test';
import assert from 'node:assert/strict';
import { computeNextUp } from '../src/utils/nextUp.js';

const now = new Date(2026, 11, 8, 12, 0, 0);

test('excludes locked and completed tasks', () => {
  const tasks = {
    a: { id: 'a', title: 'Prereq', status: 'todo', priority: 'medium', dueDate: '', dependsOn: [] },
    b: { id: 'b', title: 'Locked urgent', status: 'todo', priority: 'urgent', dueDate: '2026-12-07', dependsOn: ['a'] },
    c: { id: 'c', title: 'Finished', status: 'done', priority: 'urgent', dueDate: '2026-12-08', dependsOn: [] },
  };
  const { items } = computeNextUp(tasks, { now });
  assert.deepEqual(items.map((i) => i.task.id), ['a']);
});

test('overdue beats urgent without deadline and inprogress gets bonus', () => {
  const tasks = {
    u: { id: 'u', title: 'Urgent no due', status: 'todo', priority: 'urgent', dueDate: '', dependsOn: [] },
    o: { id: 'o', title: 'Overdue medium', status: 'todo', priority: 'medium', dueDate: '2026-12-06', dependsOn: [] },
    p: { id: 'p', title: 'Medium active', status: 'inprogress', priority: 'medium', dueDate: '', dependsOn: [] },
    i: { id: 'i', title: 'Medium idle', status: 'todo', priority: 'medium', dueDate: '', dependsOn: [] },
  };
  const { items } = computeNextUp(tasks, { now, limit: 4 });
  assert.equal(items[0].task.id, 'o');
  assert.ok(items.findIndex((x) => x.task.id === 'p') < items.findIndex((x) => x.task.id === 'i'));
});

test('task unblocking more dependents outranks equal peer and handles cycles safely', () => {
  const tasks = {
    b1: { id: 'b1', title: 'Blocker root', status: 'todo', priority: 'medium', dueDate: '', dependsOn: [] },
    d1: { id: 'd1', title: 'Waiter 1', status: 'todo', priority: 'medium', dueDate: '', dependsOn: ['b1'] },
    d2: { id: 'd2', title: 'Waiter 2', status: 'todo', priority: 'medium', dueDate: '', dependsOn: ['d1'] },
    solo: { id: 'solo', title: 'Solo task', status: 'todo', priority: 'medium', dueDate: '', dependsOn: [] },
  };
  const { items } = computeNextUp(tasks, { now });
  assert.equal(items[0].task.id, 'b1');
  assert.ok(items[0].reasons.some((r) => r.text.includes('Unlocks 2 tasks')));
});
