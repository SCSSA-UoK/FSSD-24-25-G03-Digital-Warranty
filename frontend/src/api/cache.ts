import type { InternalAxiosRequestConfig } from 'axios';

const DEFAULT_TTL_MS = 300_000;
const MAX_ENTRIES = 50;

const NO_CACHE_PATHS = ['/auth/me', '/notifications', '/claims'];

interface CacheEntry<T = unknown> {
  data: T;
  expiresAt: number;
  storedAt: number;
}

const memoryCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors (e.g. private mode / restricted environments)
  }
  return null;
}

export function getUserCacheScope(): string {
  const storage = getStorage();
  if (!storage) return 'anon';
  try {
    const rawUser = storage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed?.id) return String(parsed.id);
    }
  } catch {
    // Ignore malformed user JSON
  }
  return storage.getItem('token') ? 'auth' : 'anon';
}

export function shouldCacheRequest(config: InternalAxiosRequestConfig): boolean {
  const method = (config.method || 'get').toLowerCase();
  if (method !== 'get') return false;

  const headers = config.headers;
  const cacheControl =
    typeof headers?.get === 'function'
      ? headers.get('Cache-Control')
      : (headers as Record<string, unknown> | undefined)?.['Cache-Control'];

  if (typeof cacheControl === 'string' && cacheControl.toLowerCase().includes('no-cache')) {
    return false;
  }

  const url = config.url || '';
  if (NO_CACHE_PATHS.some((path) => url.includes(path))) {
    return false;
  }

  return true;
}

export function buildCacheKey(config: InternalAxiosRequestConfig): string {
  const scope = getUserCacheScope();
  const base = config.baseURL || '';
  const url = config.url || '';
  const fullUrl = url.startsWith('http') ? url : `${base.replace(/\/$/, '')}/${url.replace(/^\//, '')}`;

  let paramString = '';
  if (config.params && typeof config.params === 'object') {
    const entries = Object.entries(config.params as Record<string, unknown>)
      .filter(([, v]) => v !== undefined && v !== null)
      .sort(([a], [b]) => a.localeCompare(b));
    if (entries.length > 0) {
      paramString = `?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString()}`;
    }
  }

  return `${scope}:GET:${fullUrl}${paramString}`;
}

export function getCachedResponse<T = unknown>(key: string): T | null {
  const now = Date.now();
  const memEntry = memoryCache.get(key);
  if (!memEntry) return null;

  if (memEntry.expiresAt > now) {
    return memEntry.data as T;
  }
  memoryCache.delete(key);
  return null;
}

function evictOldestIfNeeded(): void {
  if (memoryCache.size < MAX_ENTRIES) return;
  const oldestKey = memoryCache.keys().next().value;
  if (oldestKey !== undefined) {
    memoryCache.delete(oldestKey);
  }
}

export function setCachedResponse<T = unknown>(key: string, data: T, ttlMs = DEFAULT_TTL_MS): void {
  const now = Date.now();
  if (memoryCache.has(key)) {
    memoryCache.delete(key);
  } else {
    evictOldestIfNeeded();
  }
  memoryCache.set(key, {
    data,
    storedAt: now,
    expiresAt: now + ttlMs,
  });
}

export function getInFlightRequest<T = unknown>(key: string): Promise<T> | undefined {
  return inFlightRequests.get(key) as Promise<T> | undefined;
}

export function setInFlightRequest<T = unknown>(key: string, promise: Promise<T>): void {
  inFlightRequests.set(key, promise);
}

export function clearInFlightRequest(key: string): void {
  inFlightRequests.delete(key);
}

export function clearApiCache(): void {
  memoryCache.clear();
  inFlightRequests.clear();
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('warrantrack:refresh', clearApiCache);
  window.addEventListener('storage', (event: StorageEvent) => {
    if (event.key === null || event.key === 'token' || event.key === 'user') {
      clearApiCache();
    }
  });
}
