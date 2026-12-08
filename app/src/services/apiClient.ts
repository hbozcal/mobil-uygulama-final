import { getEffectiveApiBaseUrl } from './apiConfig';

export type ApiFetchOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  /** Varsayılan: mutating isteklerde Bearer gönder; GET’te hayır. */
  auth?: boolean;
};

const DEFAULT_TIMEOUT_MS = 12_000;

const MUTATING = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

function wantsAuth(method: string, auth?: boolean): boolean {
  if (auth !== undefined) return auth;
  return MUTATING.has(method);
}

export async function buildAuthHeaders(): Promise<Record<string, string>> {
  const { ensureSessionToken } = await import('../lib/session');
  const session = await ensureSessionToken();
  if (!session.token) return {};
  return { Authorization: `Bearer ${session.token}` };
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const base = getEffectiveApiBaseUrl();
  const url = path.startsWith('http') ? path : `${base}${path.startsWith('/') ? path : `/${path}`}`;
  const method = options.method ?? 'GET';
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const authHeaders = wantsAuth(method, options.auth)
    ? await buildAuthHeaders()
    : {};

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...authHeaders,
        ...options.headers,
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const text = await res.text();
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        if (!res.ok) {
          throw new Error(text || `HTTP ${res.status}`);
        }
        throw new Error('Geçersiz JSON yanıtı');
      }
    }

    if (!res.ok) {
      const msg =
        data &&
        typeof data === 'object' &&
        'error' in data &&
        typeof (data as { error: unknown }).error === 'string'
          ? (data as { error: string }).error
          : `HTTP ${res.status}`;
      throw new Error(msg);
    }

    return data as T;
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw new Error('İstek zaman aşımı');
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/** multipart/form-data — Content-Type fetch tarafından boundary ile set edilir. */
export async function apiFetchForm<T>(
  path: string,
  form: FormData,
  options: { timeoutMs?: number; auth?: boolean } = {},
): Promise<T> {
  const base = getEffectiveApiBaseUrl();
  const url = path.startsWith('http') ? path : `${base}${path.startsWith('/') ? path : `/${path}`}`;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const auth = options.auth !== false;
  const authHeaders = auth ? await buildAuthHeaders() : {};

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        ...authHeaders,
      },
      body: form,
      signal: controller.signal,
    });

    const text = await res.text();
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        if (!res.ok) {
          throw new Error(text || `HTTP ${res.status}`);
        }
        throw new Error('Geçersiz JSON yanıtı');
      }
    }

    if (!res.ok) {
      const msg =
        data &&
        typeof data === 'object' &&
        'error' in data &&
        typeof (data as { error: unknown }).error === 'string'
          ? (data as { error: string }).error
          : `HTTP ${res.status}`;
      throw new Error(msg);
    }

    return data as T;
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw new Error('İstek zaman aşımı');
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}