import { describe, expect, it } from 'vitest';
import { resolveAuthDomain } from '../../src/infrastructure/firebase';

const CONFIGURED = 'wayze-e29f8.firebaseapp.com';

describe('resolveAuthDomain', () => {
  it("signs in through the app's own domain on Firebase Hosting", () => {
    expect(resolveAuthDomain(CONFIGURED, 'wayze-e29f8.web.app')).toBe('wayze-e29f8.web.app');
    expect(resolveAuthDomain(CONFIGURED, 'wayze-e29f8.firebaseapp.com')).toBe(
      'wayze-e29f8.firebaseapp.com',
    );
  });

  it('keeps the configured domain anywhere else', () => {
    expect(resolveAuthDomain(CONFIGURED, 'localhost:5173')).toBe(CONFIGURED);
    expect(resolveAuthDomain(CONFIGURED, 'web.app.example.com')).toBe(CONFIGURED);
  });
});
