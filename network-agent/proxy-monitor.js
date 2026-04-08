const http = require('http');
const https = require('https');
const net = require('net');
const { URL } = require('url');

const PROXY_PORT = Number(process.env.PROXY_PORT || 8888);
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
const SESSION_ID = process.env.SESSION_ID || '';
const TOKEN = process.env.TOKEN || '';
const TARGET_USERNAME = process.env.TARGET_USERNAME || '';
const useManualSessionMode = Boolean(SESSION_ID && TOKEN);

const lastLoggedAt = new Map();
const NETWORK_LOG_DEDUPE_WINDOW_MS = 10000;

function normalizeHost(rawHost) {
  if (!rawHost) return '';
  return String(rawHost).toLowerCase().split(':')[0];
}

function nowIso() {
  return new Date().toISOString();
}

async function sendActivity(host, startTime, endTime) {
  if (!host) return;

  const websiteUrl = `https://${host}`;

  try {
    const endpoint = useManualSessionMode ? '/activity' : '/activity/network';
    const headers = {
      'Content-Type': 'application/json',
    };
    if (useManualSessionMode) {
      headers.Authorization = `Bearer ${TOKEN}`;
    }

    const payload = useManualSessionMode
      ? {
          sessionId: SESSION_ID,
          websiteUrl,
          startTime,
          endTime,
          timestamp: nowIso(),
          eventType: 'NETWORK_REQUEST',
          referrer: 'network-proxy',
        }
      : {
          websiteUrl,
          startTime,
          endTime,
          timestamp: nowIso(),
          referrer: 'network-proxy',
          username: TARGET_USERNAME || undefined,
        };

    const response = await fetch(`${BACKEND_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `[proxy] backend rejected ${host} (${response.status}) via ${endpoint}: ${errorText}`
      );
      return;
    }

    console.log(`[proxy] logged host ${host} via ${endpoint}`);
  } catch (error) {
    console.error(`Activity send failed for ${host}:`, error.message);
  }
}

async function recordHost(host) {
  const cleanHost = normalizeHost(host);
  if (!cleanHost) return;
  if (cleanHost === 'localhost' || cleanHost === '127.0.0.1') return;

  const current = new Date();
  const lastLoggedTime = lastLoggedAt.get(cleanHost);
  if (lastLoggedTime && current.getTime() - lastLoggedTime.getTime() <= NETWORK_LOG_DEDUPE_WINDOW_MS) {
    return;
  }

  const start = new Date(current.getTime() - 1500);

  await sendActivity(cleanHost, start.toISOString(), current.toISOString());
  lastLoggedAt.set(cleanHost, current);
}

const server = http.createServer((clientReq, clientRes) => {
  const targetUrl = (() => {
    try {
      return new URL(clientReq.url);
    } catch {
      return null;
    }
  })();

  const host = normalizeHost(targetUrl ? targetUrl.hostname : clientReq.headers.host);
  recordHost(host);

  const options = {
    protocol: targetUrl ? targetUrl.protocol : 'http:',
    hostname: targetUrl ? targetUrl.hostname : host,
    port: targetUrl && targetUrl.port ? targetUrl.port : 80,
    method: clientReq.method,
    path: targetUrl ? `${targetUrl.pathname}${targetUrl.search}` : clientReq.url,
    headers: clientReq.headers,
  };

  const proxy = (options.protocol === 'https:' ? https : http).request(options, (proxyRes) => {
    clientRes.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
    proxyRes.pipe(clientRes, { end: true });
  });

  proxy.on('error', () => {
    clientRes.writeHead(502, { 'Content-Type': 'text/plain' });
    clientRes.end('Proxy error');
  });

  clientReq.pipe(proxy, { end: true });
});

server.on('connect', (req, clientSocket, head) => {
  const [host, port] = String(req.url || '').split(':');
  const targetPort = Number(port || 443);
  const cleanHost = normalizeHost(host);
  recordHost(cleanHost);

  const serverSocket = net.connect(targetPort, cleanHost, () => {
    clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head && head.length) serverSocket.write(head);
    serverSocket.pipe(clientSocket);
    clientSocket.pipe(serverSocket);
  });

  serverSocket.on('error', () => {
    clientSocket.end('HTTP/1.1 502 Bad Gateway\r\n\r\n');
  });
});

server.listen(PROXY_PORT, () => {
  console.log(`Network monitor proxy running on port ${PROXY_PORT}`);
  console.log('Configure browser proxy to 127.0.0.1:' + PROXY_PORT);
  if (useManualSessionMode) {
    console.log('Proxy mode: manual session binding (SESSION_ID + TOKEN)');
  } else {
    console.log('Proxy mode: auto session binding (no SESSION_ID/TOKEN required)');
  }
});
