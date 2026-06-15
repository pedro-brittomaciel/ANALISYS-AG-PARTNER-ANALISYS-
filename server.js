// server.js — Node.js nativo (sem Express), pronto pra Vercel
const http = require('http');
const fs = require('fs');
const path = require('path');

// ──────────────────────────────────────────────────────────────────────────────
// 1. Configuração dos Dashboards
//    Adicione novas rotas inserindo uma linha: '/cidade': 'cidade'
// ──────────────────────────────────────────────────────────────────────────────
const DASHBOARDS = {
  '/campinas': 'campinas',
  '/curitiba': 'curitiba',
  '/maceio': 'maceio',
};

// ──────────────────────────────────────────────────────────────────────────────
// 2. Segurança — arquivos bloqueados (nunca podem ser servidos estaticamente)
// ──────────────────────────────────────────────────────────────────────────────
const BLOCKED_FILES = new Set([
  'package.json',
  'package-lock.json',
  'vercel.json',
  'server.js',
  '.gitignore',
  '.env',
  'readme.md',
]);

// ──────────────────────────────────────────────────────────────────────────────
// 3. Helpers
// ──────────────────────────────────────────────────────────────────────────────
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function formatLabel(route) {
  const name = route.replace(/^\//, '');
  return 'AG ' + name.charAt(0).toUpperCase() + name.slice(1);
}

function renderIndex() {
  const cards = Object.keys(DASHBOARDS)
    .map(
      (route) => `
      <a class="card" href="${route}">
        <h2>${formatLabel(route)}</h2>
        <span class="arrow">→</span>
      </a>`
    )
    .join('');

  return `<!doctype html>
<html lang="pt-br">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Dashboards AG</title>
  <style>
    *{box-sizing:border-box}
    body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;
         background:#0f172a;color:#e2e8f0;min-height:100vh;display:flex;
         align-items:center;justify-content:center;padding:24px}
    .wrap{max-width:960px;width:100%}
    h1{font-size:32px;margin:0 0 8px;font-weight:700}
    p.sub{color:#94a3b8;margin:0 0 32px}
    .grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
    .card{display:flex;align-items:center;justify-content:space-between;
          padding:20px 24px;background:#1e293b;border:1px solid #334155;
          border-radius:12px;text-decoration:none;color:inherit;
          transition:transform .15s ease,border-color .15s ease,background .15s ease}
    .card:hover{transform:translateY(-2px);border-color:#3b82f6;background:#243047}
    .card h2{margin:0;font-size:18px;font-weight:600}
    .arrow{font-size:20px;color:#3b82f6}
  </style>
</head>
<body>
  <div class="wrap">
    <h1>Dashboards AG</h1>
    <p class="sub">Selecione um dashboard abaixo.</p>
    <div class="grid">${cards}</div>
  </div>
</body>
</html>`;
}

function serveFile(filePath, res) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

// ──────────────────────────────────────────────────────────────────────────────
// 4. Servidor
// ──────────────────────────────────────────────────────────────────────────────
const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);

  // Index
  if (url === '/' || url === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(renderIndex());
  }

  // Rotas de dashboard (ex.: /campinas → campinas/index.html)
  const dashKey = url.replace(/\/$/, '');
  if (DASHBOARDS[dashKey]) {
    return serveFile(path.join(__dirname, DASHBOARDS[dashKey], 'index.html'), res);
  }

  // Bloqueio de arquivos sensíveis (após dashboards, antes do estático)
  const base = path.basename(url).toLowerCase();
  if (BLOCKED_FILES.has(base)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Forbidden');
  }

  // Arquivos estáticos (resolvidos com segurança dentro do __dirname)
  const safePath = path.normalize(path.join(__dirname, url));
  if (!safePath.startsWith(__dirname)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Forbidden');
  }
  serveFile(safePath, res);
});

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
}

module.exports = server;

