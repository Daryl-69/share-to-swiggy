import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { extract, ReadError } from '../lib/extract.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; delete process.env.GEMINI_API_KEY; });

const reply = (obj, status = 200) => async (url, init) => {
  reply.last = { url, init, body: JSON.parse(init.body) };
  return new Response(JSON.stringify(obj), { status });
};
const answer = (found) => ({ status: 'completed', steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: JSON.stringify(found) }] }] });
const burger = { dish: 'Cheese burger', dish_search: 'cheese burger', cuisine: null, restaurant: 'Truffles', area: 'Koramangala', city: 'Bengaluru' };

test('sends the caption and screenshot to Gemini with the key, and returns the dishes it lists', async () => {
  process.env.GEMINI_API_KEY = 'k';
  globalThis.fetch = reply(answer({ foods: [burger], evidence: ['Caption: burger'] }));
  const r = await extract({ texts: ['Caption: burger'], images: [{ media_type: 'image/png', data: 'AAAA' }] });
  assert.deepEqual(r.foods, [burger]);
  const { url, init, body } = reply.last;
  assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/interactions');
  assert.equal(init.headers['x-goog-api-key'], 'k');
  assert.deepEqual(body.input[0], { type: 'image', data: 'AAAA', mime_type: 'image/png' });
  assert.equal(body.input.at(-1).type, 'text');
  assert.equal(body.response_format.mime_type, 'application/json');
});

test('packaged products to buy on Instamart come back apart from dishes', async () => {
  process.env.GEMINI_API_KEY = 'k';
  const cola = { name: 'Coca-Cola 750 ml', search: 'coca cola', size: '750 ml', quantity: 2 };
  globalThis.fetch = reply(answer({ foods: [], products: [cola], evidence: ['On screen: two Coca-Cola bottles'] }));
  const r = await extract({ texts: [], images: [{ media_type: 'image/jpeg', data: 'AAAA' }] });
  assert.deepEqual(r.products, [cola]);
  assert.ok(reply.last.body.response_format.schema.properties.products, 'Gemini is asked for products');
});

test('an answer that does not fit the shape is refused, not passed on', async () => {
  process.env.GEMINI_API_KEY = 'k';
  globalThis.fetch = reply(answer({ foods: [{ dish: 3 }] }));
  await assert.rejects(extract({ texts: ['x'], images: [] }), ReadError);
});

test('without a key it says how to get a free one', async () => {
  await assert.rejects(extract({ texts: ['x'], images: [] }), /GEMINI_API_KEY/);
});

test('when one key hits its limit it moves on to the next key', async () => {
  process.env.GEMINI_API_KEY = 'a, b';
  const used = [];
  globalThis.fetch = async (url, init) => {
    used.push(init.headers['x-goog-api-key']);
    return used.length === 1
      ? new Response('{}', { status: 429 })
      : new Response(JSON.stringify(answer({ foods: [burger], evidence: [] })));
  };
  const r = await extract({ texts: ['x'], images: [] });
  assert.deepEqual(r.foods, [burger]);
  assert.deepEqual(used, ['a', 'b']);
});

test('when Gemini is busy it tries again with the next key', async () => {
  process.env.GEMINI_API_KEY = 'a,b';
  let calls = 0;
  globalThis.fetch = async () => (++calls === 1
    ? new Response('{}', { status: 503 })
    : new Response(JSON.stringify(answer({ foods: [burger], evidence: [] }))));
  assert.deepEqual((await extract({ texts: ['x'], images: [] })).foods, [burger]);
});

test('a rate limit becomes a 429 the page can show', async () => {
  process.env.GEMINI_API_KEY = 'k';
  globalThis.fetch = reply({ error: { message: 'quota' } }, 429);
  await assert.rejects(extract({ texts: ['x'], images: [] }), (e) => e instanceof ReadError && e.status === 429);
});
