import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { filterContactInfo } from './src/lib/contactFilter.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'destina', serverTimeMs: Date.now() });
  });

  // Authoritative server time for the 96-hour encounter countdown
  app.get('/api/time', (_req, res) => {
    const now = Date.now();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ serverTimeMs: now, iso: new Date(now).toISOString() });
  });

  // Server-side contact info filtering (phone numbers, WhatsApp, emails, spelled-out numbers)
  app.post('/api/filter-contact', (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    if (!rawText || rawText.length > 2000) {
      res.status(400).json({ error: 'Texte invalide ou trop long.' });
      return;
    }
    const result = filterContactInfo(rawText);
    res.json(result);
  });

  // Mount Vite middleware in development, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    // Serve a clean no-WebSocket @vite/client stub since HMR is disabled in preview
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`DESTINA server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DESTINA server:', err);
  process.exit(1);
});
