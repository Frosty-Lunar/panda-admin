import { describe, expect, it } from 'vitest';

import { toFiniteNumber } from '../number';

describe('toFiniteNumber', () => {
  it('keeps finite numbers unchanged', () => {
    expect(toFiniteNumber(12.5)).toBe(12.5);
    expect(toFiniteNumber(0)).toBe(0);
  });

  it('converts numeric strings used by API statistics', () => {
    expect(toFiniteNumber('11917')).toBe(11_917);
    expect(toFiniteNumber(' 38.5 ')).toBe(38.5);
  });

  it('uses the fallback for empty, invalid, or non-finite values', () => {
    expect(toFiniteNumber('')).toBe(0);
    expect(toFiniteNumber('not-a-number', 7)).toBe(7);
    expect(toFiniteNumber(Number.NaN, 7)).toBe(7);
    expect(toFiniteNumber(Number.POSITIVE_INFINITY, 7)).toBe(7);
    expect(toFiniteNumber(null, 7)).toBe(7);
    expect(toFiniteNumber(true, 7)).toBe(7);
  });

  it('falls back to zero when the supplied fallback is not finite', () => {
    expect(toFiniteNumber('invalid', Number.NaN)).toBe(0);
  });
});
