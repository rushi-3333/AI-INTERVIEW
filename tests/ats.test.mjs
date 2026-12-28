import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeATS } from '../src/services/ats.js';
import handler from '../api/analyze-ats.js';

test('only concurrent identical reviews share a request, including on failure', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'Retry' }, {status: 503}));
  const a = analyzeATS('Sample', 'Java');
  const b = analyzeATS('Sample', 'Java');
  assert.equal(a, b);
  await assert.rejects(a, /Retry/);
  fetch.mock.mockImplementation(async () => Response.json({ analysis: { atsMatchScore: 74 } }));
  const c = analyzeATS('Sample', 'Java');
  const d = analyzeATS('Sample', 'Python');
  assert.notEqual(c, d);
  assert.equal((await c).atsMatchScore, 74);
  await d;
  assert.equal(fetch.mock.callCount(), 3);
});

test('the score API requests JSON and rejects invalid scores', async t => {
  const provider = process.env.LLM_PROVIDER;
  const key = process.env.GEMINI_API_KEY;
  t.after(() => {
    if (provider == null) delete process.env.LLM_PROVIDER;
    else process.env.LLM_PROVIDER = provider;
    if (key == null) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = key;
  });
  process.env.LLM_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'test-only';
  let score = 76;
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({
    candidates: [{content: {role: 'model', parts: [{text: JSON.stringify({atsMatchScore: score})}]}}],
  }));
  const request = {method:'POST',body:{resumeText:'Java', jobDescription:'Java'}};
  const response = {
    status(code) { this.code = code; return this; },
    json(data) { return {code:this.code, data}; },
  };
  assert.equal((await handler(request, response)).code, 200);
  assert.equal(JSON.parse(fetch.mock.calls[0].arguments[1].body).generationConfig.responseMimeType, 'application/json');
  score = 120;
  assert.equal((await handler(request, response)).code, 502);
});

test('ATS recovers from one temporary Gemini 503 without retrying a quota error', async t => {
  const oldProvider = process.env.LLM_PROVIDER;
  const oldKey = process.env.GEMINI_API_KEY;
  t.after(() => {
    if (oldProvider == null) delete process.env.LLM_PROVIDER;
    else process.env.LLM_PROVIDER = oldProvider;
    if (oldKey == null) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = oldKey;
  });
  process.env.LLM_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'test-only';
  const req = {method:'POST',body:{resumeText:'Java',jobDescription:'Java'}};
  const res = {status(code) {this.code = code; return this;}, json() {return this.code;}, setHeader() {}};
  const statuses = [503, 200, 429, 503, 503];
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    const status = statuses.shift();
    return status === 200
      ? Response.json({candidates: [{content: {role:'model', parts:[{text:'{"atsMatchScore":80}'}]}}]})
      : Response.json({error:{message:'Unavailable'}}, {status});
  });
  assert.equal(await handler(req, res), 200);
  assert.equal(fetch.mock.callCount(), 2);
  assert.equal(await handler(req, res), 429);
  assert.equal(fetch.mock.callCount(), 3);
  assert.equal(await handler(req, res), 503);
  assert.equal(fetch.mock.callCount(), 5);
});
