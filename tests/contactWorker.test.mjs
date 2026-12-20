import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/contact.ts';

// The mail service is a stand-in: nothing is ever sent from here
const run = async ({ fields = { name: 'Ann', email: 'ann@example.com', message: 'Hi' }, origin = 'https://example.com', method = 'POST', upstream = () => new Response('{}'), env = {}, headers = {}, body } = {}) => {
  const sent = [], real = globalThis.fetch, log = console.error;
  globalThis.fetch = async (url, o) => { sent.push({ url, ...o, body: JSON.parse(o.body) }); return upstream(o); };
  console.error = () => {};
  try {
    const form = new FormData(); for (const [k, v] of Object.entries(fields)) form.set(k, v);
    const req = new Request('https://example.com/api/contact', { method, headers: { ...(origin ? { Origin: origin } : {}), ...headers }, ...(method === 'POST' ? { body: body ?? form } : {}) });
    const res = await worker.fetch(req, { RESEND_KEY: 'k', ...env });
    return { res, sent, data: res.status === 204 ? null : await res.json() };
  } finally { globalThis.fetch = real; console.error = log; }
};

test('a good message goes out once', async () => {
  const { res, sent, data } = await run();
  assert.equal(res.status, 200); assert.deepEqual(data, { success: true }); assert.equal(sent.length, 1);
  assert.equal(sent[0].body.reply_to, 'ann@example.com');
});

test('bad input never reaches the mail service', async () => {
  for (const fields of [{}, { name: ' ', email: 'a@b.co', message: 'x' }, { name: 'A', email: 'nope', message: 'x' }, { name: 'A', email: 'a@b.co', message: '   ' }, { name: 'A', email: 'a@b.co\nBcc: x@y.z', message: 'x' }]) {
    const { res, sent } = await run({ fields }); assert.equal(res.status, 400, JSON.stringify(fields)); assert.equal(sent.length, 0);
  }
  assert.equal((await run({ body: 'not a form', headers: { 'Content-Type': 'multipart/form-data' } })).res.status, 400);
});

test('markup is escaped, the subject stays on one line, long fields are cut', async () => {
  const { sent } = await run({ fields: { name: 'A\r\nBcc: x', email: 'a@b.co', message: `<script>1</script>\n${'x'.repeat(5000)}` } });
  assert.equal(sent[0].body.subject, '[website] from A Bcc: x');
  assert.ok(!sent[0].body.html.includes('<script>') && sent[0].body.html.length < 2500);
});

test('other sites, other methods, too much, too often', async () => {
  for (const origin of ['https://evil.example', 'https://example.com.evil.example', 'https://x.pages.dev.evil.example', 'http://localhost.evil.example']) assert.equal((await run({ origin })).res.status, 403, origin);
  assert.equal((await run({ method: 'GET' })).res.status, 405);
  assert.equal((await run({ method: 'OPTIONS' })).res.status, 204);
  assert.equal((await run({ headers: { 'Content-Length': '9999999' } })).res.status, 413);
  const { res, sent } = await run({ env: { RATE: { limit: async () => ({ success: false }) } } });
  assert.equal(res.status, 429); assert.equal(res.headers.get('Retry-After'), '60'); assert.equal(sent.length, 0);
});

test('trouble at the mail service is a plain failure, without its details', async () => {
  for (const upstream of [() => new Response('key sk_live_1 is wrong', { status: 401 }), () => { throw new Error('timeout'); }]) {
    const { res, data } = await run({ upstream }); assert.equal(res.status, 502); assert.equal(data.success, false); assert.ok(!JSON.stringify(data).includes('sk_live'));
  }
});
