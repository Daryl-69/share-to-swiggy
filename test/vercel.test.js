import { test } from 'node:test';
import assert from 'node:assert/strict';

// On Vercel (VERCEL is set) the server is public: it must never act as the owner's Swiggy account,
// even if their token file slipped into the upload. Read-only: nothing here writes the token file.
process.env.VERCEL = '1';
delete process.env.SWIGGY_AUTH_FILE;
const swiggy = await import('../lib/swiggy.js');

test('on Vercel, the Swiggy token file next to the code is never used', () => {
  assert.equal(swiggy.connected('food'), false);
  assert.equal(swiggy.connected('dineout'), false);
});

test("Vercel's entry point is the whole app: one server for every path", async () => {
  const { default: server } = await import('../api/index.js');
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const base = `http://localhost:${server.address().port}`;
    const status = await (await fetch(`${base}/api/status`)).json();
    assert.deepEqual(status.swiggy, { food: false, dineout: false });
    assert.match(await (await fetch(`${base}/`)).text(), /Share to Swiggy/);
  } finally {
    server.close();
  }
});
