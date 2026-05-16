const http = require('http');
const fs = require('fs');
const path = require('path');

const root = __dirname;
const port = 3131;

const mimes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
};

http.createServer((req, res) => {
  let p = req.url.split('?')[0];
  try { p = decodeURIComponent(p); } catch(e) {}
  if (p === '/') p = '/index.html';
  const fp = path.join(root, p);
  if (!fp.startsWith(root)) { res.writeHead(403); res.end(); return; }
  const ext = path.extname(fp).toLowerCase();
  try {
    const data = fs.readFileSync(fp);
    res.writeHead(200, { 'Content-Type': mimes[ext] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*' });
    res.end(data);
  } catch(e) {
    res.writeHead(404); res.end('Not found: ' + p);
  }
}).listen(port, '127.0.0.1', () => {
  process.stdout.write('Server ready on ' + port + '\n');
});
