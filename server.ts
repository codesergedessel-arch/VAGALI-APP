import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  getSupabaseConfigStatus,
  getSupabaseLocals,
  requireSupabaseAuth,
} from './server/supabase.ts';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getAllowedOrigin(req: Request): string | null {
  const origin = req.get('origin');
  if (!origin) return null;

  const host = req.get('host');
  if (host) {
    const sameHttp = `http://${host}`;
    const sameHttps = `https://${host}`;
    if (origin === sameHttp || origin === sameHttps) {
      return origin;
    }
  }

  const configuredAppUrl = process.env.APP_URL;
  if (configuredAppUrl && configuredAppUrl.startsWith('http')) {
    try {
      const allowed = new URL(configuredAppUrl).origin;
      if (origin === allowed) {
        return origin;
      }
    } catch {
      // Ignore malformed APP_URL
    }
  }

  return null;
}

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const allowedOrigin = getAllowedOrigin(req);
    if (allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, apikey');
    }

    if (req.method === 'OPTIONS') {
      res.status(allowedOrigin ? 204 : 403).end();
      return;
    }

    next();
  });

  app.use('/api', express.json({ limit: '100kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'vagali-csd40-server',
      supabase: getSupabaseConfigStatus(),
    });
  });

  app.get('/api/auth/session', requireSupabaseAuth('user'), (req: Request, res: Response) => {
    const ctx = getSupabaseLocals(res);
    if (!ctx) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Missing authentication context.' });
      return;
    }

    res.json({
      authenticated: true,
      authMode: ctx.authMode,
      user: ctx.userClaims,
      expiresAt: typeof ctx.jwtClaims?.exp === 'number' ? ctx.jwtClaims.exp : null,
    });
  });

  app.get(
    '/api/auth/verify-client',
    requireSupabaseAuth(['user', 'publishable']),
    (_req: Request, res: Response) => {
      const ctx = getSupabaseLocals(res);
      if (!ctx) {
        res.status(401).json({ error: 'UNAUTHORIZED', message: 'Missing authentication context.' });
        return;
      }

      res.json({
        authenticated: true,
        authMode: ctx.authMode,
        keyName: ctx.authKeyName ?? null,
        user: ctx.userClaims,
      });
    },
  );

  app.post(
    '/api/supabase/admin/user-lookup',
    requireSupabaseAuth('secret'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const ctx = getSupabaseLocals(res);
        if (!ctx) {
          res.status(401).json({ error: 'UNAUTHORIZED', message: 'Missing admin context.' });
          return;
        }

        const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
        if (!UUID_REGEX.test(userId)) {
          res.status(400).json({
            error: 'INVALID_INPUT',
            message: 'A valid UUID userId is required.',
          });
          return;
        }

        const { data, error } = await ctx.supabaseAdmin.auth.admin.getUserById(userId);
        if (error) {
          res.status(404).json({
            error: 'USER_NOT_FOUND',
            message: 'Unable to retrieve user.',
          });
          return;
        }

        res.json({
          user: {
            id: data.user.id,
            email: data.user.email ?? null,
            createdAt: data.user.created_at,
            lastSignInAt: data.user.last_sign_in_at ?? null,
          },
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: 'API route not found.',
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexPath = path.join(distDir, 'index.html');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { index: false }));
    }
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[server] Unhandled error:', err instanceof Error ? err.message : 'Unknown error');
    if (res.headersSent) return;
    res.status(500).json({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred.',
    });
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`[server] Listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[server] Failed to start:', err instanceof Error ? err.message : err);
  process.exit(1);
});
