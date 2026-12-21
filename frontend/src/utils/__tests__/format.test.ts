import { describe, it, expect } from 'vitest';
import { getInitials, formatDate, formatDateTime } from '../format';

describe('format utilities', () => {
  it('computes initials for single, multi-word, and empty names', () => {
    expect(getInitials('Alice Smith')).toBe('AS');
    expect(getInitials('Bob')).toBe('BO');
    expect(getInitials('   ')).toBe('W');
    expect(getInitials('', 'U')).toBe('U');
  });

  it('handles missing or invalid dates gracefully', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate(undefined)).toBe('—');
    expect(formatDate('not-a-date')).toBe('—');
    expect(formatDate('2026-12-21T00:00:00Z')).not.toBe('—');

    expect(formatDateTime(null)).toBe('—');
    expect(formatDateTime('invalid')).toBe('—');
    expect(formatDateTime('2026-12-21T10:30:00Z')).not.toBe('—');
  });
});
