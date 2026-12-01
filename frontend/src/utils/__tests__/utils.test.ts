import { describe, it, expect, vi, afterEach } from 'vitest';
import { extractErrorMessage } from '../error';
import { getAccessibleImageUrl } from '../imageUrl';

describe('extractErrorMessage', () => {
  it('returns fallback when error is null or undefined', () => {
    expect(extractErrorMessage(null, 'Fallback')).toBe('Fallback');
    expect(extractErrorMessage(undefined)).toBe('An unexpected error occurred');
  });

  it('formats Spring Boot fieldErrors cleanly', () => {
    const err = {
      response: {
        data: {
          fieldErrors: {
            email: 'must be a well-formed email address',
            password: 'must not be blank',
          },
        },
      },
    };
    expect(extractErrorMessage(err)).toBe(
      'Email: must be a well-formed email address, Password: must not be blank'
    );
  });

  it('extracts API data.message', () => {
    const err = { response: { data: { message: 'Invalid credentials' } } };
    expect(extractErrorMessage(err)).toBe('Invalid credentials');
  });

  it('handles network error gracefully', () => {
    expect(extractErrorMessage({ code: 'ERR_NETWORK' })).toContain('Unable to connect to the server');
  });
});

describe('getAccessibleImageUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns empty string for empty input', () => {
    expect(getAccessibleImageUrl('')).toBe('');
    expect(getAccessibleImageUrl(undefined)).toBe('');
  });

  it('preserves full http/https/blob/data URLs', () => {
    expect(getAccessibleImageUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    expect(getAccessibleImageUrl('blob:http://localhost:5173/123')).toBe('blob:http://localhost:5173/123');
    expect(getAccessibleImageUrl('data:image/png;base64,abc')).toBe('data:image/png;base64,abc');
  });

  it('prefixes relative backend paths with server origin', () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8080/api');
    expect(getAccessibleImageUrl('/api/public/uploads/evidence/test.png')).toBe(
      'http://localhost:8080/api/public/uploads/evidence/test.png'
    );
    expect(getAccessibleImageUrl('api/public/uploads/evidence/test.png')).toBe(
      'http://localhost:8080/api/public/uploads/evidence/test.png'
    );
  });

  it('keeps relative /api paths when VITE_API_URL is /api', () => {
    vi.stubEnv('VITE_API_URL', '/api');
    expect(getAccessibleImageUrl('/api/public/uploads/evidence/test.png')).toBe(
      '/api/public/uploads/evidence/test.png'
    );
    expect(getAccessibleImageUrl('api/public/uploads/evidence/test.png')).toBe(
      '/api/public/uploads/evidence/test.png'
    );
  });
});
