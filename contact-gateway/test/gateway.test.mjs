import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../functions/[[path]].js';

const origin = 'https://blackraven.solutions';
const req = (url, init = {}) => new Request('https://kontakt-api.blackraven.solutions' + url, init);

test('passes readiness response and Origin through unchanged', async () => {
  const request = req('/ready', { headers: { Origin: origin } });
  const result = await onRequest({ request, env: { CONTACT_WORKER: {
    fetch: async received => {
      assert.equal(received, request);
      assert.equal(received.headers.get('Origin'), origin);
      return Response.json({ ready: false }, { status: 503, headers: { 'Access-Control-Allow-Origin': origin } });
    }
  } } });
  assert.equal(result.status, 503);
  assert.equal(result.headers.get('Access-Control-Allow-Origin'), origin);
  assert.deepEqual(await result.json(), { ready: false });
});

test('passes OPTIONS and POST body unchanged without a live mail service', async () => {
  let calls = 0;
  const env = { CONTACT_WORKER: { fetch: async received => {
    calls++;
    assert.equal(received.headers.get('Origin'), origin);
    if (received.method === 'OPTIONS') return new Response(null, { status: 204 });
    assert.deepEqual(await received.json(), { message: 'mock only' });
    return new Response(null, { status: 202 });
  } } };
  const headers = { Origin: origin, 'Content-Type': 'application/json' };
  const preflight = await onRequest({ env, request: req('/contact', { method: 'OPTIONS', headers }) });
  assert.equal(preflight.status, 204);
  const post = await onRequest({ env, request: req('/contact', { method: 'POST', headers, body: '{"message":"mock only"}' }) });
  assert.equal(post.status, 202);
  assert.equal(calls, 2);
});

test('rejects unknown paths and methods and fails closed on a missing or broken binding', async () => {
  const env = { CONTACT_WORKER: { fetch: async () => { throw Error('unavailable'); } } };
  assert.equal((await onRequest({ env, request: req('/other') })).status, 404);
  assert.equal((await onRequest({ env, request: req('/ready', { method: 'POST' }) })).status, 405);
  assert.equal((await onRequest({ env: {}, request: req('/ready') })).status, 503);
  assert.equal((await onRequest({ env, request: req('/ready') })).status, 502);
});
