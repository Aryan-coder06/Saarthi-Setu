import test from 'node:test';
import assert from 'node:assert/strict';
import { GET } from '../app/api/status/route.js';

test('status reports a warming Rule Engine without exposing an error page', async () => {
  const previousFetch = globalThis.fetch;
  const previousUrl = process.env.RULE_ENGINE_URL;
  process.env.RULE_ENGINE_URL = 'https://mock-engine.test/api/v1/match';
  globalThis.fetch = async url => {
    assert.equal(String(url), 'https://mock-engine.test/health');
    return new Response('waking', { status: 502 });
  };
  try {
    const response = await GET();
    assert.equal(response.status, 200);
    assert.equal((await response.json()).status, 'starting');
  } finally {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.RULE_ENGINE_URL;
    else process.env.RULE_ENGINE_URL = previousUrl;
  }
});

test('status reports a ready Rule Engine', async () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ status: 'healthy' });
  try {
    const response = await GET();
    assert.equal((await response.json()).status, 'ready');
  } finally {
    globalThis.fetch = previousFetch;
  }
});
