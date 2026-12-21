import axios, { AxiosResponse } from 'axios';
import {
  buildCacheKey,
  clearApiCache,
  clearInFlightRequest,
  getCachedResponse,
  getInFlightRequest,
  setCachedResponse,
  setInFlightRequest,
  shouldCacheRequest,
} from './cache';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const defaultAdapter = axios.getAdapter(axios.defaults.adapter);

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  adapter: async (config) => {
    if (!shouldCacheRequest(config)) {
      return defaultAdapter(config);
    }

    const cacheKey = buildCacheKey(config);
    const cached = getCachedResponse(cacheKey);
    if (cached !== null) {
      return {
        data: cached,
        status: 200,
        statusText: 'OK',
        headers: { 'x-cache': 'HIT' },
        config,
        request: {},
      } as AxiosResponse;
    }

    const existing = getInFlightRequest<AxiosResponse>(cacheKey);
    if (existing) {
      const sharedResponse = await existing;
      return { ...sharedResponse, config };
    }

    const requestPromise = defaultAdapter(config)
      .then((response) => {
        if (response.status >= 200 && response.status < 300) {
          setCachedResponse(cacheKey, response.data);
        }
        return response;
      })
      .finally(() => {
        clearInFlightRequest(cacheKey);
      });

    setInFlightRequest(cacheKey, requestPromise);
    return requestPromise;
  },
});

const PUBLIC_AUTH_PATHS = [
  '/public/',
  '/auth/login',
  '/auth/register',
  '/auth/verify-email',
  '/auth/forgot-password',
  '/auth/verify-reset-otp',
  '/auth/reset-password',
  '/auth/resend-otp',
  '/auth/reactivate',
];

function isPublicRequest(url?: string): boolean {
  if (!url) return false;
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

apiClient.interceptors.request.use(
  (config) => {
    if (!isPublicRequest(config.url)) {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => {
    const method = (response.config.method || 'get').toLowerCase();
    if (method !== 'get' && method !== 'head' && method !== 'options') {
      clearApiCache();
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      clearApiCache();
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('warrantrack:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export { clearApiCache };

