// Swiggy's MCP servers (Food and Dineout). OAuth state lives in a local JSON file.
// Any server you haven't connected yet answers with sample data instead.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { UnauthorizedError } from '@modelcontextprotocol/sdk/client/auth.js';
import { sampleSwiggy } from './sample.js';

const SERVERS = { food: 'https://mcp.swiggy.com/food', dineout: 'https://mcp.swiggy.com/dineout' }; // each needs its own sign-in
const ENDPOINTS = { ...SERVERS, im: 'https://mcp.swiggy.com/im' };
const SIGNIN = { im: 'food' }; // Instamart takes the Food sign-in's token (checked live)
// Never on Vercel: a public server must not act as the owner's Swiggy account, even if the token file slipped into the upload.
const STORE = process.env.SWIGGY_AUTH_FILE || (process.env.VERCEL ? null : fileURLToPath(new URL('../.swiggy-auth.json', import.meta.url)));

export class NeedsLogin extends Error {}

// What the page shows when Swiggy itself fails: its gateway's rate limit (429), or no answer at all.
export class SwiggyError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
// After a refusal (429), Swiggy is left alone for a while, as its docs ask: what Retry-After says, else 30 s,
// doubling while it keeps refusing, at most 10 minutes. Calls in that window fail at once without reaching Swiggy.
export function nextPause(prevMs, retryAfterSec) {
  if (retryAfterSec > 0) return retryAfterSec * 1000;
  return Math.min(Math.max(prevMs * 2, 30_000), 10 * 60_000);
}
let pause = { until: 0, ms: 0 };

export function swiggyError(e) {
  if (e?.code === 429) return new SwiggyError(429, 'Swiggy is busy right now. Try again in a minute.');
  return new SwiggyError(502, "Swiggy didn't answer. Check the internet connection and try again.");
}

const text = (r) => (r?.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');

// structuredContent holds {success, data, message}; when it's missing, the text carries the same envelope.
export function unwrap(result) {
  if (result?.isError) throw new Error(text(result) || 'Swiggy returned an error');
  let env = result?.structuredContent;
  if (!env) {
    try { env = JSON.parse(text(result)); } catch { throw new Error('Swiggy returned no data'); }
  }
  if (env?.success === false) throw new Error(env.error?.message || env.message || 'Swiggy request failed');
  return env?.data ?? env;
}

// The file holds refresh tokens: it is git-ignored and must stay on this machine.
let store;
const load = () => (store ??= (() => { try { return STORE ? JSON.parse(readFileSync(STORE, 'utf8')) : {}; } catch { return {}; } })());
const save = (name, patch) => {
  const s = load();
  s[name] = { ...s[name], ...patch };
  if (STORE) writeFileSync(STORE, JSON.stringify(s, null, 2));
};

let redirectUrl = 'http://localhost:3000/auth/callback';
export const setRedirect = (url) => { redirectUrl = url; };

function provider(name) {
  const get = () => load()[name] ?? {};
  return {
    get redirectUrl() { return redirectUrl; },
    get clientMetadata() {
      return {
        client_name: 'Share to Swiggy (hackathon demo)', redirect_uris: [redirectUrl], scope: 'mcp:tools',
        grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none',
      };
    },
    state() { const state = randomUUID(); save(name, { state }); return state; },
    clientInformation: () => get().client,
    saveClientInformation: (client) => save(name, { client }),
    tokens: () => get().tokens,
    saveTokens: (tokens) => save(name, { tokens }),
    redirectToAuthorization: (url) => save(name, { authUrl: url.toString() }),
    saveCodeVerifier: (verifier) => save(name, { verifier }),
    codeVerifier: () => get().verifier,
    invalidateCredentials: (scope) => {
      const keys = { all: ['client', 'tokens', 'verifier'], client: ['client'], tokens: ['tokens'], verifier: ['verifier'] }[scope] ?? [];
      save(name, Object.fromEntries(keys.map((k) => [k, undefined])));
    },
  };
}

const clients = {};
const pending = {};

async function open(name) {
  const transport = new StreamableHTTPClientTransport(new URL(ENDPOINTS[name]), { authProvider: provider(SIGNIN[name] ?? name) });
  const client = new Client({ name: 'share-to-swiggy', version: '0.1.0' });
  try {
    await client.connect(transport);
    clients[name] = client;
    return { client };
  } catch (e) {
    if (e instanceof UnauthorizedError) return { transport };
    throw e;
  }
}

export const connected = (name) => !!load()[name]?.tokens;

// The Swiggy sign-in URL for the first server not connected yet, or null once both are.
export async function nextLogin() {
  for (const name of Object.keys(SERVERS)) {
    if (clients[name]) continue;
    const { client, transport } = await open(name);
    if (client) continue;
    pending[name] = transport;
    return load()[name].authUrl;
  }
  return null;
}

export async function finishLogin(state, code) {
  const name = Object.keys(pending).find((n) => state && load()[n]?.state === state);
  if (!name) throw new Error('That Swiggy sign-in has expired. Press Connect Swiggy again.');
  await pending[name].finishAuth(code);
  delete pending[name];
}

async function call(name, tool, args, retried = false) {
  if (Date.now() < pause.until) throw new SwiggyError(429, 'Swiggy is busy right now. Try again in a minute.');
  let client;
  try {
    client = clients[name] ?? (await open(name)).client;
    if (!client) throw new NeedsLogin('Your Swiggy sign-in has expired. Press Connect Swiggy again.');
    const result = unwrap(await client.callTool({ name: tool, arguments: args }));
    pause.ms = 0; // Swiggy answered: the next refusal starts from 30 s again
    return result;
  } catch (e) {
    if (e instanceof NeedsLogin) throw e;
    if (e instanceof UnauthorizedError) {
      delete clients[name];
      throw new NeedsLogin('Your Swiggy sign-in has expired. Press Connect Swiggy again.');
    }
    if (e?.code === undefined && !/Streamable HTTP|fetch failed|ECONN|ETIMEDOUT|socket/i.test(e?.message ?? '')) throw e; // a tool's own error
    console.warn(`Swiggy ${name}/${tool} failed:`, e.code ?? '', e.message);
    delete clients[name]; // a dropped session is reopened on the retry
    if (e.code === 429) { // no retry into a refusal: wait it out
      pause = { ms: nextPause(pause.ms), until: 0 };
      pause.until = Date.now() + pause.ms;
      throw swiggyError(e);
    }
    if (!retried) {
      await new Promise((r) => setTimeout(r, 300));
      return call(name, tool, args, true);
    }
    throw swiggyError(e);
  }
}

const at = (loc) => ({ latitude: loc.lat, longitude: loc.lng });
const live = {
  searchRestaurants: (query, loc) => call('food', 'search_restaurants', { query, ...at(loc) }),
  searchMenu: (query, loc, restaurantId) => call('food', 'search_menu', { query, ...at(loc), ...(restaurantId && { restaurantIdOfAddedItem: String(restaurantId) }) }),
  searchDineout: (query, loc) => call('dineout', 'search_restaurants_dineout', { query, ...at(loc) }),
  slots: (restaurantId, loc, date) => call('dineout', 'get_available_slots', { restaurantId, date, ...at(loc) }),
};

// Signed-in Instamart calls need a saved delivery address, not coordinates. With several saved addresses,
// Swiggy ranks them and the first is its suggestion.
let address = null;
const liveIm = {
  async address() {
    if (address && Date.now() - address.at < 6 * 3600_000) return address.id; // saves a second on every scan
    const first = (await call('im', 'get_addresses', {})).addresses?.[0];
    if (!first?.id) throw new Error('Add a delivery address in the Swiggy app first, then try again.');
    address = { id: first.id, at: Date.now() };
    return first.id;
  },
  search: (query, addressId) => call('im', 'search_products', { query, addressId }),
  getCart: () => call('im', 'get_cart', {}),
  updateCart: (items, addressId) => call('im', 'update_cart', { items, selectedAddressId: addressId }),
};

export function forRequest() {
  const food = connected('food');
  const dine = connected('dineout');
  return {
    sample: { food: !food, dineout: !dine, instamart: !food },
    im: food ? liveIm : sampleSwiggy.im,
    searchRestaurants: food ? live.searchRestaurants : sampleSwiggy.searchRestaurants,
    searchMenu: food ? live.searchMenu : sampleSwiggy.searchMenu,
    searchDineout: dine ? live.searchDineout : sampleSwiggy.searchDineout,
    slots: dine ? live.slots : sampleSwiggy.slots,
  };
}
