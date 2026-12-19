import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

const valid = {
  name: 'Test Person',
  email: 'test@example.com',
  company: '',
  projectType: 'commercial',
  date: '2028-02-29',
  message: 'A commercial shoot brief with dates and usage.',
  website: '',
};
const env = { FORM_ALLOWED_ORIGIN: 'https://portfolio.example' };
const request = (data = valid, origin = env.FORM_ALLOWED_ORIGIN) =>
  new Request('https://forms.example/contact', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(data),
  });

test('contact validation rejects invalid email, dates, categories, oversize messages and honeypots', async () => {
  const { contactSchema } = await import('../../src/lib/contact-schema.ts');
  assert.equal(contactSchema.safeParse(valid).success, true);
  for (const change of [
    { email: 'bad' },
    { date: '2027-02-29' },
    { projectType: 'unknown' },
    { message: 'x'.repeat(5001) },
    { website: 'bot.example' },
    { name: '' },
  ]) {
    assert.equal(
      contactSchema.safeParse({ ...valid, ...change }).success,
      false,
    );
  }
});

test('server rejects invalid, cross-origin, duplicate, oversized and unconfigured submissions', async () => {
  const { handleForm } = await import('../../src/lib/form-handler.ts');
  assert.equal(
    (await handleForm(request({ ...valid, email: 'bad' }), env)).status,
    422,
  );
  assert.equal(
    (await handleForm(request(valid, 'https://other.example'), env)).status,
    403,
  );
  assert.equal((await handleForm(request(), env)).status, 503);
  assert.equal(
    (await handleForm(request({ ...valid, message: 'x'.repeat(70000) }), env))
      .status,
    413,
  );
  const duplicate = request();
  const body = await duplicate.text();
  assert.equal(
    (
      await handleForm(
        new Request(duplicate.url, {
          method: 'POST',
          headers: duplicate.headers,
          body: body + '&email=other%40example.com',
        }),
        env,
      )
    ).status,
    400,
  );
});

test('server forwards valid data once and never reports upstream failure as success', async () => {
  const { handleForm } = await import('../../src/lib/form-handler.ts');
  let received = '';
  let status = 200;
  const upstream = createServer(async (req, res) => {
    for await (const chunk of req) received += chunk;
    res.writeHead(status).end();
  });
  await new Promise((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  try {
    const config = {
      ...env,
      FORM_UPSTREAM_URL: `http://127.0.0.1:${upstream.address().port}/`,
    };
    assert.equal((await handleForm(request(), config)).status, 200);
    assert.equal(
      new URLSearchParams(received).get('email'),
      'test@example.com',
    );
    status = 500;
    const failed = await handleForm(request(), config);
    assert.equal(failed.status, 502);
    assert.doesNotMatch(await failed.text(), /Enquiry sent/);
  } finally {
    upstream.closeAllConnections();
    await new Promise((resolve) => upstream.close(resolve));
  }
});

test('server accepts the full validated Unicode message length', async () => {
  const { handleForm } = await import('../../src/lib/form-handler.ts');
  const result = await handleForm(
    request({ ...valid, message: '漢'.repeat(5000) }),
    env,
  );
  assert.equal(result.status, 503);
});
