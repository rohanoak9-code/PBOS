// Expo SDK 56 serves the HTML shell before Metro's custom middleware.
// Apply SQLite isolation headers at the outer server, including to the shell.
const http = require('node:http');
const net = require('node:net');
const { spawn } = require('node:child_process');
const path = require('node:path');

const host = 'localhost';
const port = Number(process.env.PBOS_WEB_PORT || 4173);
const metroPort = Number(process.env.PBOS_METRO_PORT || 8181);
if (port === metroPort) throw new Error('Choose separate preview and Metro ports.');
let metro;
const server = http.createServer((req, res) => {
  const upstream = http.request({ hostname: host, port: metroPort, path: req.url, method: req.method, headers: req.headers }, (response) => {
    res.writeHead(response.statusCode, {
      ...response.headers,
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    });
    response.pipe(res);
  });
  upstream.on('error', () => {
    res.writeHead(503, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' });
    res.end('<meta http-equiv="refresh" content="2"><title>PBOS preview</title><p>Starting PBOS preview...</p>');
  });
  res.on('close', () => upstream.destroy());
  req.pipe(upstream);
});
server.on('upgrade', (req, socket, head) => {
  const upstream = net.connect(metroPort, host, () => {
    const headers = [];
    for (let i = 0; i < req.rawHeaders.length; i += 2) headers.push(req.rawHeaders[i] + ': ' + req.rawHeaders[i + 1]);
    upstream.write([req.method + ' ' + req.url + ' HTTP/1.1', ...headers, '', ''].join('\r\n'));
    if (head.length) upstream.write(head);
    socket.pipe(upstream).pipe(socket);
  });
  upstream.on('error', () => socket.destroy());
  socket.on('error', () => upstream.destroy());
  socket.on('close', () => upstream.destroy());
});
server.on('error', (error) => { console.error(error.message); process.exit(1); });
server.listen(port, host, () => {
  console.log('PBOS desktop + mobile preview: http://localhost:' + port);
  const cli = path.join(path.dirname(require.resolve('expo/package.json')), 'bin/cli');
  metro = spawn(process.execPath, [cli, 'start', '--localhost', '--port', String(metroPort)], {
    stdio: ['ignore', 'inherit', 'inherit']
  });
  metro.on('exit', code => process.exit(code || 0));
});
process.on('exit', () => metro?.kill());
process.on('SIGINT', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));
