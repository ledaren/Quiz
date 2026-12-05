// Throwaway spike: serves index.html on http://127.0.0.1:8888 (also for /callback).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const html = new URL('./index.html', import.meta.url);
createServer(async (req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(await readFile(html));
}).listen(8888, '127.0.0.1', () => console.log('Spike: http://127.0.0.1:8888'));
