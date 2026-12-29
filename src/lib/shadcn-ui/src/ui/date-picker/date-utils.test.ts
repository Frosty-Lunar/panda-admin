// @vitest-environment happy-dom

import { parseDate } from '@internationalized/date';
import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import {
  combine,
  fromDateValue,
  presetRanges,
  resolvePresetRange,
  timeOf,
  toDateString,
  toDateValue,
} from './date-utils';

describe('toDateString', () => {
  it('接受字符串、Date、dayjs 与 reka DateValue', () => {
    expect(toDateString('2026-11-22')).toBe('2026-11-22');
    expect(toDateString('2026-11-22 10:30:00')).toBe('2026-11-22');
    expect(toDateString(new Date(2026, 10, 22))).toBe('2026-11-22');
    expect(toDateString(dayjs('2026-11-22 10:30:00'))).toBe('2026-11-22');
    expect(toDateString(parseDate('2026-11-22'))).toBe('2026-11-22');
    expect(toDateString(dayjs('2026-11-22 10:30:00'), { withTime: true })).toBe(
      '2026-11-22 10:30:00',
    );
  });

  it('按 valueFormat 输出，兼容后端自定义格式', () => {
    expect(
      toDateString(dayjs('2026-11-22 10:30:00'), {
        valueFormat: 'YYYY/MM/DD',
      }),
    ).toBe('2026/11/22');
  });

  it('空值与非法值返回 undefined', () => {
    expect(toDateString(undefined)).toBeUndefined();
    expect(toDateString(null)).toBeUndefined();
    expect(toDateString('')).toBeUndefined();
    expect(toDateString('not-a-date')).toBeUndefined();
  });
});

describe('toDateValue', () => {
  it('带时间的值只取日期部分', () => {
    expect(toDateValue('2026-11-22 10:30:00')?.toString()).toBe('2026-11-22');
    expect(toDateValue(dayjs('2026-11-22 10:30:00'))?.toString()).toBe(
      '2026-11-22',
    );
  });

  it('兼容 ISO 的 T 分隔与带时区串（先经 dayjs 归一化）', () => {
    // reka 的 parseDate 只吃 YYYY-MM-DD，先归一化才能接住后端常见的 ISO 串
    expect(toDateValue('2026-11-22T10:30:00')?.toString()).toBe('2026-11-22');
    expect(toDateValue('2026-11-22T10:30:00+08:00')?.toString()).toBe(
      '2026-11-22',
    );
  });

  it('无法解析的串返回 undefined', () => {
    expect(toDateValue('not-a-date')).toBeUndefined();
    expect(toDateValue('')).toBeUndefined();
  });
});

describe('timeOf / combine / fromDateValue', () => {
  it('补全 HH:mm 到 HH:mm:ss', () => {
    expect(timeOf('2026-11-22 10:30', '00:00:00')).toBe('10:30:00');
    expect(timeOf('2026-11-22 10:30:15', '00:00:00')).toBe('10:30:15');
    expect(timeOf('2026-11-22', '23:59:59')).toBe('23:59:59');
  });

  it('combine 在缺日期时返回 undefined', () => {
    expect(combine('2026-11-22', '10:30:00')).toBe('2026-11-22 10:30:00');
    expect(combine(undefined, '10:30:00')).toBeUndefined();
  });

  it('fromDateValue 输出 YYYY-MM-DD', () => {
    expect(fromDateValue(parseDate('2026-11-22'))).toBe('2026-11-22');
    expect(fromDateValue(undefined)).toBeUndefined();
  });
});

describe('resolvePresetRange', () => {
  it('接受 getRangePickerDefaultProps 那种 [Dayjs, Dayjs] 形态', () => {
    const range: [dayjs.Dayjs, dayjs.Dayjs] = [
      dayjs('2026-11-22 00:00:00'),
      dayjs('2026-11-22 23:59:59'),
    ];
    expect(resolvePresetRange(range, { withTime: true })).toEqual({
      end: '2026-11-22 23:59:59',
      start: '2026-11-22 00:00:00',
    });
    expect(resolvePresetRange(range, { withTime: false })).toEqual({
      end: '2026-11-22',
      start: '2026-11-22',
    });
  });
});

describe('presetRanges', () => {
  it('快捷范围在点击时才求值，不会冻结成打开页面那天', () => {
    const [today, last7, last30] = presetRanges({
      last30: '近 30 天',
      last7: '近 7 天',
      today: '今天',
    });
    expect(today.label).toBe('今天');

    const [start, end] = today.value();
    expect(start).toBe(end);
    expect(start).toBe(dayjs().format('YYYY-MM-DD'));

    const [sevenStart] = last7.value();
    expect(sevenStart).toBe(dayjs().subtract(6, 'day').format('YYYY-MM-DD'));

    const [thirtyStart] = last30.value();
    expect(thirtyStart).toBe(dayjs().subtract(29, 'day').format('YYYY-MM-DD'));
  });
});
