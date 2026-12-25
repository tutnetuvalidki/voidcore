import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  inspectUploadMetadata,
  evaluateSlidingWindowRateLimit,
} from './src/utils/voidcoreLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// In-memory sliding window map for login/auth rate limiting
const authAttempts = new Map<string, number[]>();
const AUTH_MAX_ATTEMPTS = 8;
const AUTH_WINDOW_MS = 5 * 60 * 1000;

const inspectSchema = z.object({
  fileName: z.string().min(1).max(180),
  mimeType: z.string().min(1).max(120),
  sizeBytes: z.number().int().positive(),
  sha256: z.string().length(64),
});

const rateSchema = z.object({
  identifier: z.string().min(1).max(200),
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'voidcore-api' });
});

app.get('/api/config/status', (_req, res) => {
  const paymentsConfigured = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.trim().length > 0);
  const scannerConfigured = Boolean(process.env.CLAMAV_HOST && process.env.CLAMAV_HOST.trim().length > 0);
  res.json({
    payments: {
      configured: paymentsConfigured,
      mode: paymentsConfigured ? 'live_gateway' : 'test_unconfigured',
      platformFeePercent: 8,
    },
    antivirus: {
      configured: scannerConfigured,
      mode: scannerConfigured ? 'clamav_connected' : 'manual_review_required',
    },
  });
});

app.post('/api/files/inspect', (req, res) => {
  const parsed = inspectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid file inspection payload.' });
    return;
  }
  const verdict = inspectUploadMetadata(parsed.data);
  const scannerConfigured = Boolean(process.env.CLAMAV_HOST && process.env.CLAMAV_HOST.trim().length > 0);
  res.json({
    ...verdict,
    antivirusEngine: scannerConfigured ? 'clamav_queued' : 'manual_review_only',
    publicDownloadAllowed: false,
  });
});

app.post('/api/auth/rate-check', (req, res) => {
  const parsed = rateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid rate-check request.' });
    return;
  }
  const ip = req.ip || 'unknown';
  const key = `${ip}:${parsed.data.identifier.toLowerCase()}`;
  const current = authAttempts.get(key) || [];
  const { result, updatedTimestamps } = evaluateSlidingWindowRateLimit(
    current,
    Date.now(),
    AUTH_MAX_ATTEMPTS,
    AUTH_WINDOW_MS
  );
  authAttempts.set(key, updatedTimestamps);
  if (!result.allowed) {
    res.status(429).json(result);
    return;
  }
  res.json(result);
});

app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Sitemap: /sitemap.xml',
    ].join('\n')
  );
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
  const urls = [
    '/',
    '/#marketplace',
    '/#community',
    '/#articles',
    '/#developers',
    '/#terms',
    '/#privacy',
    '/#refund',
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: {
          server: httpServer,
        },
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use('/src/assets', express.static(path.resolve(distDir, 'src/assets')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`VOIDCORE server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
