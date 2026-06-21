const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { collectSystemInfo } = require('./src/collectSystemInfo');
const { formatSystemInfoReport } = require('./src/displayInfo');
const { loadDiscordConfig, isDiscordConfigured } = require('./src/loadDiscordConfig');
const { sendReportToDiscord } = require('./src/sendToDiscord');
const { loadAppConfig } = require('./src/loadAppConfig');

const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
};

/**
 * Sends a JSON response.
 * @param {import('node:http').ServerResponse} response
 * @param {number} statusCode
 * @param {object} payload
 */
function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload));
}

/**
 * Reads and parses a JSON request body.
 * @param {import('node:http').IncomingMessage} request
 * @returns {Promise<object>}
 */
function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';

    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error('Request body too large'));
        request.destroy();
      }
    });

    request.on('end', () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });

    request.on('error', reject);
  });
}

/**
 * Serves a static file from the public folder.
 * @param {import('node:http').IncomingMessage} request
 * @param {import('node:http').ServerResponse} response
 */
function serveStaticFile(request, response) {
  const requestPath = request.url === '/' ? '/index.html' : request.url.split('?')[0];
  const safePath = path.normalize(requestPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500);
      response.end(error.code === 'ENOENT' ? 'Not found' : 'Server error');
      return;
    }

    const extension = path.extname(filePath);
    response.writeHead(200, { 'Content-Type': MIME_TYPES[extension] ?? 'application/octet-stream' });
    response.end(content);
  });
}

/**
 * Collects system info and sends the report to Discord.
 * @returns {Promise<object>}
 */
async function collectAndSendReport() {
  const info = await collectSystemInfo({ topCount: 10 });
  const reportText = formatSystemInfoReport(info);
  const discordConfig = loadDiscordConfig();

  if (!isDiscordConfigured(discordConfig)) {
    return {
      success: true,
      discordSent: false,
      report: info,
      message: 'Report collected. Discord is not configured.',
    };
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  await sendReportToDiscord({
    webhookUrl: discordConfig.webhookUrl,
    username: discordConfig.username,
    channelName: discordConfig.channelName,
    reportType: 'system',
    report: info,
    reportText,
    fileName: `system-info-${timestamp}.txt`,
  });

  return {
    success: true,
    discordSent: true,
    channelName: discordConfig.channelName,
    report: info,
    message: 'Report sent to Discord.',
  };
}

/**
 * Creates the web UI HTTP server.
 * @returns {import('node:http').Server}
 */
function createServer() {
  const appConfig = loadAppConfig();

  return http.createServer(async (request, response) => {
    try {
      if (request.method === 'GET' && request.url.startsWith('/api/settings')) {
        const discordConfig = loadDiscordConfig();
        sendJson(response, 200, {
          twitterRedirectUrl: appConfig.twitterRedirectUrl,
          discordConfigured: isDiscordConfigured(discordConfig),
          channelName: discordConfig.channelName || null,
        });
        return;
      }

      if (request.method === 'POST' && request.url === '/api/collect') {
        await readJsonBody(request);
        const result = await collectAndSendReport();
        sendJson(response, 200, {
          ...result,
          redirectUrl: appConfig.twitterRedirectUrl,
        });
        return;
      }

      if (request.method === 'GET') {
        serveStaticFile(request, response);
        return;
      }

      response.writeHead(405);
      response.end('Method not allowed');
    } catch (error) {
      sendJson(response, 500, {
        success: false,
        message: error.message || 'Something went wrong.',
      });
    }
  });
}

/**
 * Starts the web UI server on the configured port.
 * @param {number} [port]
 * @returns {Promise<{ port: number, url: string }>}
 */
function startUiServer(port) {
  const appConfig = loadAppConfig();
  const listenPort = port ?? appConfig.uiPort ?? 3847;

  return new Promise((resolve, reject) => {
    const server = createServer();

    server.on('error', reject);
    server.listen(listenPort, () => {
      resolve({
        port: listenPort,
        url: `http://localhost:${listenPort}`,
      });
    });
  });
}

module.exports = {
  createServer,
  collectAndSendReport,
  startUiServer,
};
