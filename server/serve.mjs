import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { handleForm } from '../src/lib/form-handler.ts';

const server = createServer(async (incoming, outgoing) => {
  if (incoming.url !== '/contact') {
    outgoing.writeHead(404).end();
    return;
  }
  try {
    const headers = new Headers();
    for (const [name, value] of Object.entries(incoming.headers)) {
      if (value)
        headers.set(name, Array.isArray(value) ? value.join(', ') : value);
    }
    const request = new Request('http://localhost/contact', {
      method: incoming.method,
      headers,
      ...(incoming.method !== 'GET' && incoming.method !== 'HEAD'
        ? { body: Readable.toWeb(incoming), duplex: 'half' }
        : {}),
    });
    const result = await handleForm(request, process.env);
    outgoing.writeHead(result.status, Object.fromEntries(result.headers));
    outgoing.end(Buffer.from(await result.arrayBuffer()));
  } catch {
    outgoing
      .writeHead(500, { 'Cache-Control': 'no-store' })
      .end('Enquiry not sent. Please try again later.');
  }
});
server.requestTimeout = 15000;
server.listen(Number(process.env.PORT || 8787), '127.0.0.1');
