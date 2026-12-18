import { describe, expect, it } from 'vitest';
import { sanitizeSafeImageUrl } from '../urlSafety';

describe('sanitizeSafeImageUrl', () => {
  it('allows https URLs, localhost dev URLs, and safe relative paths', () => {
    expect(sanitizeSafeImageUrl('https://cdn.example.com/logo.png')).toBe(
      'https://cdn.example.com/logo.png',
    );
    expect(sanitizeSafeImageUrl('/images/mythiko/owl.png')).toBe('/images/mythiko/owl.png');
    expect(sanitizeSafeImageUrl('http://localhost:5173/logo.png')).toBe(
      'http://localhost:5173/logo.png',
    );
  });

  it('rejects unsafe protocols, protocol-relative URLs, and invalid strings', () => {
    expect(sanitizeSafeImageUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeSafeImageUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(sanitizeSafeImageUrl('http://untrusted.example.com/logo.png')).toBe('');
    expect(sanitizeSafeImageUrl('//evil.example.com/logo.png')).toBe('');
    expect(sanitizeSafeImageUrl(null)).toBe('');
    expect(sanitizeSafeImageUrl('   ')).toBe('');
  });
});
