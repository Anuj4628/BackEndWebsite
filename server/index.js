import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure .env variables are loaded when running Express standalone without Vite
try {
  const envPath = path.resolve(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx > 0) {
        const key = trimmed.slice(0, eqIdx).trim();
        let val = trimmed.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (process.env[key] === undefined) {
          process.env[key] = val;
        }
      }
    }
  }
} catch {}

import { initDatabase } from './db/init.js';
import { authenticateToken } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import customerRoutes from './routes/customer.js';
import adminRoutes from './routes/admin.js';
import publicRoutes from './routes/public.js';

const ABORT_ERROR_CODES = new Set([
  'ECONNABORTED',
  'ECONNRESET',
  'ERR_STREAM_PREMATURE_CLOSE',
  'EPIPE',
]);

export function isClientAbortError(err, req = null) {
  if (req && (req.isClientAborted || req.aborted)) return true;
  let current = err;
  for (let depth = 0; depth < 5 && current != null; depth++) {
    if (typeof current !== 'object') break;
    const msg = typeof current.message === 'string' ? current.message.trim().toLowerCase() : '';
    if (
      current.type === 'request.aborted' ||
      current.name === 'AbortError' ||
      (typeof current.code === 'string' && ABORT_ERROR_CODES.has(current.code)) ||
      msg === 'aborted' ||
      msg === 'request aborted' ||
      msg === 'the operation was aborted' ||
      msg === 'socket hang up'
    ) {
      return true;
    }
    current = current.cause;
  }
  return false;
}

const app = express();
const PORT = process.env.PORT || 5001;

// Trust proxy for rate limiting behind reverse proxies / Vite
app.set('trust proxy', 1);

// Track early client disconnects safely across incoming streams & responses
app.use((req, res, next) => {
  req.isClientAborted = false;
  req.on('aborted', () => {
    req.isClientAborted = true;
  });
  res.on('close', () => {
    if (!res.writableEnded) {
      req.isClientAborted = true;
    }
  });
  next();
});

// Security headers for Express responses
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Configure CORS with explicit origin allowlist
const ALLOWED_ORIGINS = new Set(
  [
    process.env.APP_URL,
    process.env.BASE_URL,
    process.env.SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : null,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    'https://back-end-website.vercel.app',
    'https://trishul-website.vercel.app',
    'https://www.trishulmetal.com',
    'https://trishulmetal.com',
  ]
    .filter(Boolean)
    .map((u) => u.replace(/\/+$/, '').toLowerCase())
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / server-to-server requests (no Origin header)
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '').toLowerCase();
      if (ALLOWED_ORIGINS.has(normalized)) {
        return callback(null, true);
      }
      if (
        process.env.NODE_ENV !== 'production' &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

// Parsers scoped to /api so TanStack Start /_serverFn and SSR request streams remain untouched
app.use('/api', cookieParser());
app.use('/api', express.json({ limit: '35mb' }));
app.use('/api', express.urlencoded({ limit: '35mb', extended: true }));

// Serve static assets (certificates, resources, images) from public folder
const publicPath = path.resolve(__dirname, '../public');
app.use(express.static(publicPath));
app.use('/certificates', express.static(path.join(publicPath, 'certificates')));
app.use('/resources', express.static(path.join(publicPath, 'resources')));

// Rate limiting on sensitive auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 100 : 10000,
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  keyGenerator: (req) => {
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || req.socket?.remoteAddress || '127.0.0.1';
  },
  skip: (req) => process.env.NODE_ENV !== 'production' || req.ip === '127.0.0.1' || req.ip === '::1',
  message: { error: 'Too many requests from this IP, please try again after 15 minutes.' },
});

// Authentication session attacher
app.use('/api', authenticateToken);

// Mount API routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const { getActiveEngine, get } = await import('./db/connection.js');
    const userCount = await get('SELECT count(*) as count FROM users WHERE deleted_at IS NULL');
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      engine: getActiveEngine(),
      usersCount: userCount ? userCount.count : 0,
    });
  } catch (err) {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      error: err.message,
    });
  }
});

// Global error handler
app.use((err, req, res, next) => {
  const socketClosed = Boolean(res.headersSent || res.writableEnded || res.destroyed);

  if (isClientAbortError(err, req)) {
    const targetUrl = req.originalUrl || req.url || '/';
    const reason = err?.message || 'client disconnected';
    console.warn(`[API Aborted] ${req.method} ${targetUrl} — ${reason}`);
    if (!socketClosed && !res.destroyed) {
      try {
        res.status(499).end();
      } catch {}
    }
    return;
  }

  if (err?.type === 'entity.too.large' || err?.status === 413) {
    console.warn(`[Request Rejected 413] ${req.method} ${req.originalUrl || req.url}: payload too large`);
    if (!socketClosed) {
      return res.status(413).json({ error: 'Request payload exceeds the 35 MB limit.' });
    }
    return;
  }

  if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err?.status === 400)) {
    console.warn(`[Request Rejected 400] ${req.method} ${req.originalUrl || req.url}: malformed JSON`);
    if (!socketClosed) {
      return res.status(400).json({ error: 'Malformed JSON request body.' });
    }
    return;
  }

  if (typeof err?.status === 'number' && err.status >= 400 && err.status < 500) {
    console.warn(`[Request Error ${err.status}] ${req.method} ${req.originalUrl || req.url}: ${err.message}`);
    if (!socketClosed) {
      return res.status(err.status).json({ error: err.message || 'Invalid request.' });
    }
    return;
  }

  console.error(`[Unhandled Server Error] ${req.method} ${req.originalUrl || req.url}:`, err);
  if (!socketClosed) {
    res.status(500).json({
      error: 'Internal server error occurred.',
    });
  }
});

async function startServer() {
  try {
    await initDatabase();
    app.listen(PORT, '127.0.0.1', () => {
      console.log(`[Trishul Backend] Server running on http://127.0.0.1:${PORT}`);
    });
  } catch (err) {
    console.error('[Trishul Backend] Startup failure:', err);
    process.exit(1);
  }
}

// Start if executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  startServer();
}

export default app;
