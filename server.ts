import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STARTER_CATEGORIES } from './server/seedCategories';
import { PartyStore } from './server/partyStore';
import { attachWebSocketServer } from './server/wsServer';
import { normalizePartyCode, isValidPartyCode } from './src/logic/lobby';
import { SlidingWindowRateLimiter } from './src/logic/rateLimiter';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);

function getRequestIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
}

async function main() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers (iframe-friendly for preview/hosting — intentionally no X-Frame-Options)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    next();
  });

  // Strict JSON body size limit to mitigate payload DoS attacks
  app.use(express.json({ limit: '16kb' }));

  // Malformed JSON error handler (never leaks stack traces)
  app.use((err: Error & { status?: number }, _req: Request, res: Response, next: NextFunction) => {
    if (err && err.status === 400) {
      res.status(400).json({ ok: false, message: 'Malformed request body.' });
      return;
    }
    if (err && err.status === 413) {
      res.status(413).json({ ok: false, message: 'Request payload too large.' });
      return;
    }
    next(err);
  });

  const apiLimiter = new SlidingWindowRateLimiter(120, 60_000);
  const partyLookupLimiter = new SlidingWindowRateLimiter(30, 60_000);
  setInterval(() => {
    apiLimiter.prune();
    partyLookupLimiter.prune();
  }, 60_000).unref();

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const ip = getRequestIp(req);
    if (!apiLimiter.allow(ip)) {
      res.setHeader('Retry-After', '30');
      res.status(429).json({ ok: false, message: 'Too many requests. Please slow down.' });
      return;
    }
    next();
  });

  const store = new PartyStore(STARTER_CATEGORIES);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'RareBird', activeParties: store.getPartyCount() });
  });

  app.get('/api/categories', (_req, res) => {
    res.json({ categories: store.getCategories() });
  });

  app.get('/api/parties/:code', (req, res) => {
    const ip = getRequestIp(req);
    if (!partyLookupLimiter.allow(ip)) {
      res.setHeader('Retry-After', '30');
      res.status(429).json({ ok: false, message: 'Too many code lookups. Please wait.' });
      return;
    }
    const code = normalizePartyCode(req.params.code);
    if (!isValidPartyCode(code)) {
      res.status(400).json({ ok: false, message: 'Invalid party code.' });
      return;
    }
    const snapshot = store.getPartySnapshot(code);
    if (!snapshot || snapshot.mode === 'solo') {
      res.status(404).json({ ok: false, message: 'Party not found.' });
      return;
    }
    res.json({
      ok: true,
      code: snapshot.code,
      playerCount: snapshot.players.length,
      phase: snapshot.phase,
      teamsEnabled: snapshot.settings.teamsEnabled,
    });
  });

  const httpServer = http.createServer(app);
  // Slowloris / connection exhaustion protections
  httpServer.keepAliveTimeout = 65_000;
  httpServer.headersTimeout = 66_000;
  httpServer.requestTimeout = 30_000;

  attachWebSocketServer(httpServer, store);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(
      __dirname,
      fs.existsSync(path.resolve(__dirname, 'index.html')) ? '.' : 'dist'
    );
    app.use(express.static(distDir, { dotfiles: 'ignore' }));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  // Catch-all error handler (never leaks internals)
  app.use((_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ ok: false, message: 'Internal server error.' });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`RareBird server listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start RareBird server:', err);
  process.exit(1);
});
