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

import parseDocument from '../api/parse-document.js';

// A tiny, in-memory text PDF, without a browser or any applicant data.
function pdfFixture(text) {
  const stream = 'BT /F1 12 Tf 20 50 Td (' + text + ') Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 100] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
  ];
  let pdf = '%PDF-1.4\n';
  let xref = 'xref\n0 6\n0000000000 65535 f \n';
  objects.forEach((body, i) => {
    xref += String(pdf.length).padStart(10, '0') + ' 00000 n \n';
    pdf += (i + 1) + ' 0 obj\n' + body + '\nendobj\n';
  });
  pdf += xref + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + pdf.length + '\n%%EOF';
  return Buffer.from(pdf).toString('base64');
}

test('both upload routes read text PDFs on Node without native canvas', async () => {
  const fileName = 'candidate.PDF';
  const fileBase64 = 'data:application/pdf;base64,' + pdfFixture('Java SQL React');
  for (const handler of [parseDocument, resume]) {
    const result = await run(handler, 'POST', { fileName, fileBase64 });
    assert.equal(result.code, 200);
    assert.deepEqual(result.data, { fileName, text: 'Java SQL React', wordCount: 3, truncated: false });
  }
});

test('a blank PDF cannot be sent for scoring', async () => {
  const result = await run(parseDocument, 'POST', { fileBase64: pdfFixture('') });
  assert.equal(result.code, 400);
  assert.match(result.data.error, /selectable text/);
});
