import type { NextFunction, Request as ExpressRequest, RequestHandler, Response as ExpressResponse } from 'express';
import {
  createSupabaseContext,
  fromSupabaseUrl,
  type AuthConfig,
  type SupabaseContext,
} from '@supabase/server';
import { resolveEnv } from '@supabase/server/core';

export interface SupabaseConfigStatus {
  configured: boolean;
  hasUrl: boolean;
  hasPublishableKey: boolean;
  hasSecretKey: boolean;
  hasJwks: boolean;
}

export interface SupabaseLocals {
  supabase?: SupabaseContext;
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const { data: env, error } = resolveEnv();
  if (error || !env) {
    return {
      configured: false,
      hasUrl: false,
      hasPublishableKey: false,
      hasSecretKey: false,
      hasJwks: false,
    };
  }

  const hasUrl = Boolean(env.url);
  const hasPublishableKey = Object.keys(env.publishableKeys).length > 0;
  const hasSecretKey = Object.keys(env.secretKeys).length > 0;
  const hasJwks = env.jwks !== null;

  return {
    configured: hasUrl && (hasPublishableKey || hasSecretKey || hasJwks),
    hasUrl,
    hasPublishableKey,
    hasSecretKey,
    hasJwks,
  };
}

export function toWebRequest(req: ExpressRequest): Request {
  const host = req.get('host') ?? 'localhost:3000';
  const protocol = req.protocol || 'http';
  const url = new URL(req.originalUrl || req.url || '/', `${protocol}://${host}`).toString();

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') {
      headers.set(key, value);
    } else if (Array.isArray(value)) {
      for (const item of value) {
        headers.append(key, item);
      }
    }
  }

  return new Request(url, {
    method: req.method,
    headers,
  });
}

export function getSupabaseLocals(res: ExpressResponse): SupabaseContext | null {
  const locals = res.locals as SupabaseLocals;
  return locals.supabase ?? null;
}

export function requireSupabaseAuth(auth: AuthConfig): RequestHandler {
  return async (req: ExpressRequest, res: ExpressResponse, next: NextFunction): Promise<void> => {
    const { data: env, error: envError } = resolveEnv();
    if (envError || !env) {
      res.status(503).json({
        error: 'SUPABASE_NOT_CONFIGURED',
        message: 'Supabase server environment variables are not configured.',
      });
      return;
    }

    const webRequest = toWebRequest(req);
    const { data: ctx, error } = await createSupabaseContext(webRequest, {
      auth,
      issuer: fromSupabaseUrl(env.url),
      errors: { detailed: false },
    });

    if (error || !ctx) {
      const status = error?.status ?? 401;
      if (status >= 500) {
        res.status(503).json({
          error: 'SUPABASE_NOT_CONFIGURED',
          code: error?.code ?? 'SERVER_CONFIG_ERROR',
          message: 'Supabase authentication is not fully configured on the server.',
        });
        return;
      }

      res.status(status).json({
        error: error?.code ?? 'UNAUTHORIZED',
        message: error?.message ?? 'Unauthorized request.',
      });
      return;
    }

    (res.locals as SupabaseLocals).supabase = ctx;
    next();
  };
}
