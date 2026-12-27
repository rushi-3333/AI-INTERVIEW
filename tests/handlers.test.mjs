import test from 'node:test';
import assert from 'node:assert/strict';
import interview from '../api/interview.js';
import resume from '../api/parse-resume.js';

async function run(handler, method, body) {
  const res = {
    status(code) { this.code = code; return this; },
    json(data) { return { code: this.code, data }; },
  };
  return handler({ method, body }, res);
}

test('interview validates requests before contacting a provider', async () => {
  assert.equal((await run(interview, 'GET')).code, 405);
  for (const prompt of [undefined, '  ', 12]) {
    assert.equal((await run(interview, 'POST', {prompt})).code, 400);
  }
  assert.equal((await run(interview, 'POST', {prompt: 'x'.repeat(60001)})).code, 413);
});

test('resume requires a PDF upload', async () => {
  assert.equal((await run(resume, 'POST', {})).code, 400);
  assert.equal((await run(resume, 'POST', {fileName:'a.txt',fileBase64:'YQ=='})).code, 400);
});
