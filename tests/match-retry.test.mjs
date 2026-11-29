import test from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../app/api/match/route.js';

test('scheme matching recovers when the Rule Engine returns a temporary gateway error', async () => {
  const previousFetch = globalThis.fetch;
  const previousUrl = process.env.RULE_ENGINE_URL;
  process.env.RULE_ENGINE_URL = 'http://mock-engine.test/api/v1/match';
  let attempts = 0;
  let healthChecks = 0;
  globalThis.fetch = async url => {
    if (String(url) === 'http://mock-engine.test/health') {
      healthChecks++;
      return new Response('warming', { status: healthChecks === 1 ? 502 : 200 });
    }
    assert.equal(url, process.env.RULE_ENGINE_URL);
    attempts++;
    if (attempts === 1) return new Response('Waking up', { status: 503 });
    return Response.json({
      success: true, status: 'NEEDS_MORE_INFO', normalized_profile: {},
      missing_fields: ['activity'], clarification_questions: ['What business do you want to start?'],
      eligible_schemes: [], summary_text: '',
    });
  };
  try {
    const request = new Request('http://localhost/api/match', {
      method: 'POST', body: JSON.stringify({ profile: {}, channel: 'web' }),
    });
    const response = await POST(request);
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(result.status, 'NEEDS_MORE_INFO');
    assert.equal(attempts, 2);
    assert.equal(healthChecks, 2);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousUrl === undefined) delete process.env.RULE_ENGINE_URL;
    else process.env.RULE_ENGINE_URL = previousUrl;
  }
});
