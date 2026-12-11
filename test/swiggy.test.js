import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unwrap, swiggyError, nextPause } from '../lib/swiggy.js';

const restaurants = [{ id: '12345', name: 'Truffles' }];

test('reads data from structuredContent', () => {
  const result = { content: [{ type: 'text', text: 'Found 1 restaurant' }], structuredContent: { success: true, data: { restaurants }, message: 'ok' } };
  assert.deepEqual(unwrap(result), { restaurants });
});

test('falls back to the JSON envelope in the text when structuredContent is missing', () => {
  const result = { content: [{ type: 'text', text: JSON.stringify({ success: true, data: { restaurants }, message: 'ok' }) }] };
  assert.deepEqual(unwrap(result), { restaurants });
});

test('throws the tool error text when isError is set', () => {
  const result = { isError: true, content: [{ type: 'text', text: 'Address not serviceable' }] };
  assert.throws(() => unwrap(result), /Address not serviceable/);
});

test("Swiggy's rate limit and network failures become plain messages the page can show", () => {
  const busy = swiggyError(Object.assign(new Error('Streamable HTTP error: Error POSTing to endpoint: '), { code: 429 }));
  assert.equal(busy.status, 429);
  assert.match(busy.message, /busy/);
  const down = swiggyError(new Error('Streamable HTTP error: Error POSTing to endpoint: '));
  assert.equal(down.status, 502);
  assert.match(down.message, /didn't answer/);
  assert.doesNotMatch(down.message, /Streamable|POSTing/);
});

test("after Swiggy refuses (429), it's left alone for a while: 30 s, doubling to at most 10 minutes, or what Retry-After says", () => {
  assert.equal(nextPause(0), 30_000);
  assert.equal(nextPause(30_000), 60_000);
  assert.equal(nextPause(8 * 60_000), 10 * 60_000);
  assert.equal(nextPause(60_000, 5), 5_000);
});

test('throws the envelope error message when success is false', () => {
  const result = { structuredContent: { success: false, error: { message: 'Restaurant closed' } } };
  assert.throws(() => unwrap(result), /Restaurant closed/);
});
