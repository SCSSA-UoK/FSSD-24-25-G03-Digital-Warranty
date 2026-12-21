import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { InternalAxiosRequestConfig } from 'axios';
import {
  buildCacheKey,
  clearApiCache,
  getCachedResponse,
  setCachedResponse,
  shouldCacheRequest,
} from '../cache';

function makeConfig(overrides: Partial<InternalAxiosRequestConfig> = {}): InternalAxiosRequestConfig {
  return {
    method: 'get',
    baseURL: 'http://localhost:8080/api',
    url: '/customer/warranties',
    headers: {} as InternalAxiosRequestConfig['headers'],
    ...overrides,
  };
}

function createMockStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
}

describe('on-device API cache', () => {
  beforeEach(() => {
    clearApiCache();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-09T10:00:00Z'));
  });

  afterEach(() => {
    clearApiCache();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('caches GET requests but skips mutations, no-cache headers, and excluded paths', () => {
    expect(shouldCacheRequest(makeConfig())).toBe(true);
    expect(shouldCacheRequest(makeConfig({ method: 'post' }))).toBe(false);
    expect(
      shouldCacheRequest(
        makeConfig({
          headers: { 'Cache-Control': 'no-cache' } as unknown as InternalAxiosRequestConfig['headers'],
        })
      )
    ).toBe(false);
    expect(shouldCacheRequest(makeConfig({ url: '/auth/me' }))).toBe(false);
    expect(shouldCacheRequest(makeConfig({ url: '/notifications/unread-count' }))).toBe(false);
    expect(shouldCacheRequest(makeConfig({ url: '/notifications?page=0&size=50' }))).toBe(false);
    expect(shouldCacheRequest(makeConfig({ url: '/claims/customer' }))).toBe(false);
  });

  it('stores and retrieves cached responses until TTL expires', () => {
    const key = buildCacheKey(makeConfig({ params: { page: 0, size: 20 } }));
    const payload = { content: [{ id: 'w-1' }] };

    setCachedResponse(key, payload, 5000);
    expect(getCachedResponse(key)).toEqual(payload);

    vi.advanceTimersByTime(5001);
    expect(getCachedResponse(key)).toBeNull();
  });

  it('keeps cache in memory only (not localStorage) and scopes keys by logged-in user', () => {
    const mockStorage = createMockStorage();
    vi.stubGlobal('window', { localStorage: mockStorage });

    mockStorage.setItem('user', JSON.stringify({ id: 'user-1' }));
    const user1Key = buildCacheKey(makeConfig());
    setCachedResponse(user1Key, { items: [1, 2] }, 60_000);

    // Ensure sensitive API data is not written to localStorage
    expect(mockStorage.length).toBe(1);

    mockStorage.setItem('user', JSON.stringify({ id: 'user-2' }));
    const user2Key = buildCacheKey(makeConfig());

    expect(user1Key).not.toBe(user2Key);
    expect(getCachedResponse(user2Key)).toBeNull();
    expect(getCachedResponse(user1Key)).toEqual({ items: [1, 2] });

    clearApiCache();
    expect(getCachedResponse(user1Key)).toBeNull();
  });
});
