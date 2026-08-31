// SAP S/4HANA OData V4 Simulation & Web App HTTP Server
// Runs on Node.js without any external npm package dependencies

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const SRC_DIR = path.join(__dirname, 'src');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.ts': 'application/typescript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // CORS Headers for SAP API simulation
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, OData-Version');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // --- SAP S/4HANA OData V4 Simulated REST Endpoints ---
  if (pathname.startsWith('/api/v4/')) {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('OData-Version', '4.0');

    if (pathname === '/api/v4/health') {
      res.writeHead(200);
      res.end(JSON.stringify({ status: 'HEALTHY', system: 'SAP S/4HANA OData V4 Gateway Mock', timestamp: new Date().toISOString() }));
      return;
    }

    if (pathname === '/api/v4/kpis') {
      res.writeHead(200);
      res.end(JSON.stringify({
        openExceptions: 24,
        highRiskCount: 6,
        financialExposure: 182450.00,
        slaBreaches: 4,
        avgResolutionDays: 3.2,
        resolvedThisMonth: 41,
        currency: 'GBP'
      }));
      return;
    }
  }

  // --- Static File Serving ---
  let filePath = '';
  if (pathname === '/' || pathname === '/index.html') {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  } else if (pathname.startsWith('/src/')) {
    filePath = path.join(__dirname, pathname);
  } else {
    filePath = path.join(PUBLIC_DIR, pathname);
  }

  // Safety check for directory traversal
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Access Denied');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Fallback to index.html for SPA routing
      const indexPath = path.join(PUBLIC_DIR, 'index.html');
      fs.readFile(indexPath, (readErr, content) => {
        if (readErr) {
          res.writeHead(404);
          res.end('Not Found');
        } else {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(content);
        }
      });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(500);
        res.end('Internal Server Error');
      } else {
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
      }
    });
  });
});

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 SAP P2P Supplier Invoice Exception Resolution Server`);
  console.log(`   Client: Harbour & Pine Retail (Company Code 1000)`);
  console.log(`   Running at: http://localhost:${PORT}`);
  console.log(`   SAP OData V4 Gateway: http://localhost:${PORT}/api/v4`);
  console.log(`=======================================================`);
});
