import { describe, expect, it } from 'vitest';

import {
  alignClass,
  applyAffix,
  formatByCode,
  formatNumber,
} from './view-cell-format';

describe('formatNumber', () => {
  it('keeps the plain value when nothing is configured', () => {
    expect(formatNumber(1234.5)).toBe('1234.5');
    expect(formatNumber(0)).toBe('0');
  });

  it('rounds to the configured decimals and pads zeros', () => {
    expect(formatNumber(1.005, { decimals: 2 })).toBe('1.01');
    expect(formatNumber(2, { decimals: 2 })).toBe('2.00');
    expect(formatNumber(2.6, { decimals: 0 })).toBe('3');
  });

  it('groups digits per the configured style', () => {
    expect(formatNumber(1_234_567.89, { numberGrouping: 'comma' })).toBe(
      '1,234,567.89',
    );
    expect(formatNumber(1_234_567.89, { numberGrouping: 'dot' })).toBe(
      '1.234.567,89',
    );
    expect(formatNumber(1_234_567.89, { numberGrouping: 'none' })).toBe(
      '1234567.89',
    );
  });

  it('scales before formatting', () => {
    expect(formatNumber(1234, { numberScale: 100, decimals: 2 })).toBe(
      '123400.00',
    );
  });

  it('wraps the value with prefix and suffix', () => {
    expect(
      formatNumber(12.5, {
        decimals: 2,
        numberGrouping: 'comma',
        numberScale: 100,
        prefix: '¥',
        suffix: '元',
      }),
    ).toBe('¥1,250.00元');
  });

  it('never decorates a missing or non-numeric value', () => {
    expect(formatNumber(undefined, { prefix: '¥', suffix: '元' })).toBe('-');
    expect(formatNumber(null, { prefix: '¥' })).toBe('-');
    expect(formatNumber('', { suffix: '元' })).toBe('-');
    expect(formatNumber('N/A', { prefix: '¥' })).toBe('N/A');
  });

  it('accepts numeric strings coming from the API', () => {
    expect(
      formatNumber('1234.5', { decimals: 1, numberGrouping: 'comma' }),
    ).toBe('1,234.5');
  });
});

describe('applyAffix', () => {
  it('wraps plain text values', () => {
    expect(applyAffix('超级管理员', { prefix: '[', suffix: ']' })).toBe(
      '[超级管理员]',
    );
    expect(applyAffix('管理员')).toBe('管理员');
  });

  it('leaves the empty placeholder undecorated', () => {
    expect(applyAffix('-', { prefix: '¥' })).toBe('-');
    expect(applyAffix('', { suffix: '元' })).toBe('');
  });
});

describe('formatByCode', () => {
  const value = '2026-03-04T15:30:45';

  it('formats dates without time for date codes', () => {
    expect(formatByCode(value, 'date')).not.toContain(':');
    expect(formatByCode(value, 'dateSlash')).not.toContain(':');
  });

  it('formats time precision per code', () => {
    expect(formatByCode(value, 'dateTime')).toMatch(/\d{1,2}:\d{2}:\d{2}/);
    expect(formatByCode(value, 'time')).not.toContain('2026');
  });

  it('falls back to the raw value when unparsable', () => {
    expect(formatByCode('not-a-date', 'date')).toBe('not-a-date');
    expect(formatByCode('', 'date')).toBe('-');
  });
});

describe('alignClass', () => {
  it('right-aligns numbers by default and everything else left', () => {
    expect(alignClass(undefined, 'number')).toBe('text-right');
    expect(alignClass(undefined, 'text')).toBe('text-left');
  });

  it('honours the explicit align', () => {
    expect(alignClass('center', 'number')).toBe('text-center');
    expect(alignClass('left', 'number')).toBe('text-left');
  });
});
