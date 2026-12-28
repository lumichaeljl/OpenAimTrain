// `npm run web`: the trainer in a browser tab. Read-only, because any website could post to a local server.
import http from 'node:http';
import { serve } from './library.js';

http.createServer((req, res) => {
  let r = null;
  try { r = serve(new URL(req.url, 'http://x').pathname); } catch { /* malformed URL */ }
  res.writeHead(r ? 200 : 404, { 'content-type': r?.type ?? 'text/plain', 'cache-control': 'no-store' }).end(r?.body);
}).listen(5177, '127.0.0.1', () => console.log('http://localhost:5177'));
