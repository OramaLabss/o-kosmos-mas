import { describe, expect, it } from 'vitest';
import { sanitizeSafeImageUrl } from '../urlSafety';

describe('sanitizeSafeImageUrl', () => {
  it('allows https URLs, localhost/127.0.0.1 dev URLs, and safe relative paths', () => {
    expect(sanitizeSafeImageUrl('https://cdn.example.com/logo.png')).toBe(
      'https://cdn.example.com/logo.png',
    );
    expect(sanitizeSafeImageUrl('  https://cdn.example.com/a.png?v=1  ')).toBe(
      'https://cdn.example.com/a.png?v=1',
    );
    expect(sanitizeSafeImageUrl('/images/mythiko/owl.png')).toBe('/images/mythiko/owl.png');
    expect(sanitizeSafeImageUrl('http://localhost:5173/logo.png')).toBe(
      'http://localhost:5173/logo.png',
    );
    expect(sanitizeSafeImageUrl('http://127.0.0.1:8787/logo.png')).toBe(
      'http://127.0.0.1:8787/logo.png',
    );
  });

  it('rejects javascript:, data:, vbscript:, file:, ftp:, and untrusted http: protocols', () => {
    expect(sanitizeSafeImageUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeSafeImageUrl('JAVASCRIPT:alert(1)')).toBe('');
    expect(sanitizeSafeImageUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(sanitizeSafeImageUrl('data:image/svg+xml,<svg onload=alert(1)>')).toBe('');
    expect(sanitizeSafeImageUrl('vbscript:msgbox(1)')).toBe('');
    expect(sanitizeSafeImageUrl('file:///etc/passwd')).toBe('');
    expect(sanitizeSafeImageUrl('ftp://example.com/logo.png')).toBe('');
    expect(sanitizeSafeImageUrl('http://untrusted.example.com/logo.png')).toBe('');
  });

  it('rejects protocol-relative URLs, backslash bypasses, and embedded control characters', () => {
    expect(sanitizeSafeImageUrl('//evil.example.com/logo.png')).toBe('');
    expect(sanitizeSafeImageUrl('/\\evil.example.com/logo.png')).toBe('');
    expect(sanitizeSafeImageUrl('java\tscript:alert(1)')).toBe('');
    expect(sanitizeSafeImageUrl('https://cdn.example.com/logo.png\n')).toBe(
      'https://cdn.example.com/logo.png',
    );
    expect(sanitizeSafeImageUrl('https://cdn.example.com/\x00logo.png')).toBe('');
    expect(sanitizeSafeImageUrl('https://cdn.example.com/\x7flogo.png')).toBe('');
  });

  it('returns empty string for null, undefined, empty, whitespace, invalid, and non-string inputs', () => {
    expect(sanitizeSafeImageUrl(null)).toBe('');
    expect(sanitizeSafeImageUrl(undefined)).toBe('');
    expect(sanitizeSafeImageUrl('')).toBe('');
    expect(sanitizeSafeImageUrl('   \t  ')).toBe('');
    expect(sanitizeSafeImageUrl('not a url')).toBe('');
    expect(sanitizeSafeImageUrl(123 as unknown as string)).toBe('');
    expect(sanitizeSafeImageUrl({} as unknown as string)).toBe('');
  });
});
