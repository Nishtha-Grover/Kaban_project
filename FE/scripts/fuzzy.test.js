import test from 'node:test';
import assert from 'node:assert/strict';
import { fuzzyMatch } from '../src/utils/fuzzy.js';

test('matches subsequences case-insensitively and scores consecutive prefix higher', () => {
  const exactPrefix = fuzzyMatch('dsa', 'DSA assignment');
  const scattered = fuzzyMatch('dsa', 'Data structure lab');
  assert.ok(exactPrefix && scattered);
  assert.ok(exactPrefix.score > scattered.score);
  assert.deepEqual(exactPrefix.indices, [0, 1, 2]);
});

test('returns null when characters are missing or out of order', () => {
  assert.equal(fuzzyMatch('xyz', 'Board task'), null);
  assert.equal(fuzzyMatch('ba', 'ab'), null);
});
