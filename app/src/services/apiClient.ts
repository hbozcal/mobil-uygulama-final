import { z } from 'zod';
import { ApiError, type AppErrorCode, NetworkError } from '../lib/errors';
import { getEffectiveApiBaseUrl } from './apiConfig';

export type ApiFetchOptions<S extends z.ZodTypeAny = z.ZodTypeAny> = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  /** JSON nesnesi veya FormData (multipart) */
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  /** Varsayılan: mutating isteklerde Bearer; GET’te hayır. */
  auth?: boolean;
  /** Yanıt Zod şeması — parse başarısızsa INVALID_RESPONSE */
  schema: S;
};

const DEFAULT_TIMEOUT_MS = 15_000;

const MUTATING = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

function wantsAuth(method: string, auth?: boolean): boolean {
  if (auth !== undefined) return auth;
  return MUTATING.has(method);
}

function statusToCode(status: number): AppErrorCode {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 408 || status === 429) return 'TIMEOUT';
  if (status >= 500) return 'SERVER';
  return 'SERVER';
}

function errorMessageFromBody(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'error' in data) {
    const err = (data as { error: unknown }).error;
    if (typeof err === 'string' && err.trim()) return err;
  }
  return fallback;
}

export async function buildAuthHeaders(): Promise<Record<string, string>> {
  const { ensureSessionToken } = await import('../lib/session');
  const session = await ensureSessionToken();
  if (!session.token) return {};
  return { Authorization: `Bearer ${session.token}` };
}

function parseJsonBody(text: string, resOk: boolean, status: number): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch (cause) {
    if (!resOk) {
      throw new ApiError(statusToCode(status), status, { raw: text }, cause, text || `HTTP ${status}`);
    }
    throw new ApiError('INVALID_RESPONSE', status, { raw: text }, cause, 'Geçersiz JSON yanıtı');
  }
}

function parseWithSchema<S extends z.ZodTypeAny>(
  schema: S,
  data: unknown,
  status: number,
): z.infer<S> {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new ApiError(
      'INVALID_RESPONSE',
      status,
      { issues: parsed.error.issues },
      parsed.error,
      'API yanıtı şemaya uymuyor',
    );
  }
  return parsed.data;
}

/**
 * Tek HTTP istemcisi: JSON veya FormData gövde, timeout, auth, Zod doğrulama.
 */
export async function apiFetch<S extends z.ZodTypeAny>(
  path: string,
  options: ApiFetchOptions<S>,
): Promise<z.infer<S>> {
  const base = getEffectiveApiBaseUrl();
  const url = path.startsWith('http') ? path : `${base}${path.startsWith('/') ? path : `/${path}`}`;
  const method = options.method ?? 'GET';
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const authHeaders = wantsAuth(method, options.auth) ? await buildAuthHeaders() : {};

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...authHeaders,
        ...options.headers,
      },
      body:
        options.body === undefined
          ? undefined
          : isForm
            ? (options.body as FormData)
            : JSON.stringify(options.body),
      signal: controller.signal,
    });

    const text = await res.text();
    const data = parseJsonBody(text, res.ok, res.status);

    if (!res.ok) {
      const msg = errorMessageFromBody(data, `HTTP ${res.status}`);
      throw new ApiError(statusToCode(res.status), res.status, data, undefined, msg);
    }

    return parseWithSchema(options.schema, data, res.status);
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e instanceof Error && e.name === 'AbortError') {
      throw new ApiError('TIMEOUT', undefined, undefined, e, 'İstek zaman aşımı');
    }
    if (e instanceof TypeError) {
      throw new NetworkError(e);
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/** @deprecated apiFetch({ body: form, schema }) kullan — geriye dönük sarmalayıcı */
export async function apiFetchForm<S extends z.ZodTypeAny>(
  path: string,
  form: FormData,
  options: { timeoutMs?: number; auth?: boolean; schema: S },
): Promise<z.infer<S>> {
  return apiFetch(path, {
    method: 'POST',
    body: form,
    timeoutMs: options.timeoutMs,
    auth: options.auth,
    schema: options.schema,
  });
}
