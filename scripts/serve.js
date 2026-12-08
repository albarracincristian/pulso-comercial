import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = { '/': 'index.html', '/index.html': 'index.html', '/style.css': 'style.css',
  '/app.js': 'app.js', '/metrics.js': 'metrics.js', '/data.js': 'data.js', '/chart.js': 'chart.js' };
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript' };
const port = Number(process.env.PORT || 4173);
createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (!Object.hasOwn(files, path)) { res.writeHead(404).end(); return; }
    const name = files[path];
    const data = await readFile(new URL('../docs/' + name, import.meta.url));
    res.writeHead(200, { 'Content-Type': types[name.split('.').pop()] + '; charset=utf-8' });
    res.end(data);
  } catch { res.writeHead(500).end(); }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
