import { contactSchema, validEndpoint } from './contact-schema.ts';

type FormEnvironment = {
  FORM_UPSTREAM_URL?: string;
  FORM_ALLOWED_ORIGIN?: string;
};
const respond = (status: number, title: string, message: string) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head><body><main><h1>${title}</h1><p>${message}</p><p>Use your browser’s Back button to return to the form.</p></main></body></html>`,
    {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy':
          "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
        'Referrer-Policy': 'no-referrer',
      },
    },
  );

export async function handleForm(
  request: Request,
  env: FormEnvironment,
): Promise<Response> {
  if (request.method !== 'POST')
    return respond(
      405,
      'Method not allowed',
      'Submit an enquiry using the booking form.',
    );
  if (!env.FORM_ALLOWED_ORIGIN)
    return respond(
      503,
      'Booking unavailable',
      'The booking service is not configured.',
    );
  if (request.headers.get('origin') !== env.FORM_ALLOWED_ORIGIN)
    return respond(
      403,
      'Request refused',
      'Return to the portfolio and submit the form there.',
    );
  if (
    request.headers.get('content-type')?.split(';')[0] !==
    'application/x-www-form-urlencoded'
  )
    return respond(
      415,
      'Unsupported form',
      'Submit an enquiry using the booking form.',
    );
  const reader = request.body?.getReader();
  if (!reader)
    return respond(400, 'Empty enquiry', 'Complete the booking form.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 65536) {
        await reader.cancel();
        return respond(
          413,
          'Enquiry too long',
          'Shorten your message and try again.',
        );
      }
      chunks.push(value);
    }
  } catch {
    return respond(
      400,
      'Unreadable enquiry',
      'Return to the form and try again.',
    );
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const fields = new URLSearchParams(new TextDecoder().decode(bytes));
  if (new Set(fields.keys()).size !== [...fields.keys()].length)
    return respond(400, 'Invalid enquiry', 'Submit each field once.');
  const parsed = contactSchema.safeParse(Object.fromEntries(fields));
  if (!parsed.success)
    return respond(
      422,
      'Check your enquiry',
      'Check your name, email, project type, date and message, then try again.',
    );
  if (!env.FORM_UPSTREAM_URL || !validEndpoint(env.FORM_UPSTREAM_URL))
    return respond(
      503,
      'Booking unavailable',
      'The booking service is not configured.',
    );
  try {
    const response = await fetch(env.FORM_UPSTREAM_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(parsed.data),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok)
      return respond(
        502,
        'Enquiry not sent',
        'The booking service could not accept your enquiry. Try again later.',
      );
    return respond(
      200,
      'Enquiry sent',
      'Your booking enquiry has been submitted.',
    );
  } catch {
    return respond(
      502,
      'Enquiry not sent',
      'The booking service is unavailable. Try again later.',
    );
  }
}
