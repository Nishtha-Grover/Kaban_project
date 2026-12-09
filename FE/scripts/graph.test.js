import test from 'node:test';
import assert from 'node:assert/strict';
import { computeLockStates, criticalPath, wouldCreateCycle } from '../src/utils/graph.js';

test('detects trivial and multi-hop cycles', () => {
  const tasks = {
    a: { id: 'a', title: 'A', status: 'todo', dependsOn: [] },
    b: { id: 'b', title: 'B', status: 'todo', dependsOn: ['a'] },
    c: { id: 'c', title: 'C', status: 'todo', dependsOn: ['b'] },
  };
  assert.deepEqual(wouldCreateCycle(tasks, 'a', 'a'), ['a', 'a']);
  assert.deepEqual(wouldCreateCycle(tasks, 'a', 'c'), ['c', 'b', 'a']);
  assert.equal(wouldCreateCycle(tasks, 'c', 'a'), null);
});

test('computes lock states accurately', () => {
  const tasks = {
    a: { id: 'a', title: 'A', status: 'done', dependsOn: [] },
    b: { id: 'b', title: 'B', status: 'todo', dependsOn: ['a'] },
    c: { id: 'c', title: 'C', status: 'todo', dependsOn: ['b'] },
  };
  const locks = computeLockStates(tasks);
  assert.equal(locks.b.locked, false);
  assert.equal(locks.c.locked, true);
  assert.deepEqual(locks.c.blockingDeps, ['B']);
});

test('computes longest unfinished chain on diamond graph', () => {
  const tasks = {
    s: { id: 's', title: 'Start', status: 'todo', dependsOn: [] },
    l1: { id: 'l1', title: 'Left 1', status: 'todo', dependsOn: ['s'] },
    l2: { id: 'l2', title: 'Left 2', status: 'todo', dependsOn: ['l1'] },
    r1: { id: 'r1', title: 'Right 1', status: 'todo', dependsOn: ['s'] },
    end: { id: 'end', title: 'End', status: 'todo', dependsOn: ['l2', 'r1'] },
    doneNode: { id: 'doneNode', title: 'Done', status: 'done', dependsOn: [] },
  };
  assert.deepEqual(criticalPath(tasks), ['s', 'l1', 'l2', 'end']);
});
