import { describe, expect, it } from 'vitest';
import { fail, succeed } from './result';

describe('Result helpers', () => {
  it('wraps a value in a successful result', () => {
    expect(succeed(42)).toEqual({ ok: true, value: 42 });
  });

  it('wraps an error in a failed result', () => {
    expect(fail('broken')).toEqual({ ok: false, error: 'broken' });
  });
});
