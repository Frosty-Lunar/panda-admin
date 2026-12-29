import type { DateValue } from 'reka-ui';

import { getLocalTimeZone, parseDate, today } from '@internationalized/date';
import dayjs from 'dayjs';

/** 表单里日期统一用字符串，这里是字符串与 reka DateValue 的唯一转换点 */
export const DATE_FORMAT = 'YYYY-MM-DD';
export const DATETIME_FORMAT = 'YYYY-MM-DD HH:mm:ss';

/**
 * 沿用 vben/antd 的取值口径：值可能是字符串、`Date`、dayjs 对象，
 * 或 reka 的 `DateValue`（CalendarDate 之类）。统一收敛成 `YYYY-MM-DD[ HH:mm:ss]`。
 */
export type DateLike =
  | Date
  | DateValue
  | dayjs.Dayjs
  | null
  | number
  | string
  | undefined;

function isDateValue(value: unknown): value is DateValue {
  return (
    !!value &&
    typeof value === 'object' &&
    typeof (value as DateValue).year === 'number' &&
    typeof (value as DateValue).month === 'number' &&
    typeof (value as DateValue).day === 'number' &&
    typeof (value as DateValue).toString === 'function'
  );
}

/**
 * 把各种日期输入收敛成字符串。
 * - `withTime` 为真时输出 `YYYY-MM-DD HH:mm:ss`，否则只保留日期部分
 * - `valueFormat` 可用于覆盖输出格式（例如后端只吃 `YYYY/MM/DD`）
 */
export function toDateString(
  value: DateLike,
  { withTime = false, valueFormat }: { valueFormat?: string; withTime?: boolean } = {},
): string | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  let parsed: dayjs.Dayjs | undefined;
  if (typeof value === 'string') {
    parsed = dayjs(value);
  } else if (typeof value === 'number') {
    parsed = dayjs(value);
  } else if (value instanceof Date) {
    parsed = dayjs(value);
  } else if (dayjs.isDayjs(value)) {
    parsed = value;
  } else if (isDateValue(value)) {
    // DateValue 的 toString 已经是 `YYYY-MM-DD`（日历日期）或不含时区的 ISO 串
    parsed = dayjs(value.toString().replace('T', ' '));
  }

  if (!parsed || !parsed.isValid()) {
    return undefined;
  }

  if (valueFormat) {
    return parsed.format(valueFormat);
  }
  return parsed.format(withTime ? DATETIME_FORMAT : DATE_FORMAT);
}

/** `2026-11-22 10:30:00` → DateValue（只取日期部分） */
export function toDateValue(value?: DateLike): DateValue | undefined {
  const text = toDateString(value);
  if (!text) {
    return undefined;
  }
  const day = text.split(' ')[0];
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return undefined;
  }
  try {
    return parseDate(day);
  } catch {
    return undefined;
  }
}

/** DateValue → `2026-11-22` */
export function fromDateValue(value?: DateValue | null): string | undefined {
  return value ? value.toString() : undefined;
}

/** 取字符串里的时间部分，缺省按给定默认值补 */
export function timeOf(value: string | undefined, fallback: string): string {
  const time = value?.split(' ')[1];
  return time && /^\d{2}:\d{2}(:\d{2})?$/.test(time)
    ? time.length === 5
      ? `${time}:00`
      : time
    : fallback;
}

/** 组合日期与时间 */
export function combine(date: string | undefined, time: string): string | undefined {
  return date ? `${date} ${time}` : undefined;
}

export function todayValue(): DateValue {
  return today(getLocalTimeZone());
}

/** 快捷范围的取值形态：沿用 vben 的 `() => [start, end]`，两端可以是字符串或 dayjs */
export type DatePresetValue = [DateLike, DateLike];

export interface DatePreset {
  label: string;
  value: () => DatePresetValue;
}

/**
 * 把 preset 返回的一对值收敛成 `[start, end]` 字符串。
 * 兼容 `getRangePickerDefaultProps()` 那种返回 `[Dayjs, Dayjs]` 的写法。
 */
export function resolvePresetRange(
  range: DatePresetValue,
  { valueFormat, withTime }: { valueFormat?: string; withTime?: boolean },
): { end?: string; start?: string } {
  return {
    end: toDateString(range[1], { withTime, valueFormat }),
    start: toDateString(range[0], { withTime, valueFormat }),
  };
}

/** 常用快捷范围：今天、近 7 天、近 30 天。日期在点击时才算，避免页面开久了「今天」变昨天 */
export function presetRanges(labels: { last30: string; last7: string; today: string }): DatePreset[] {
  const day = (offset: number) => dayjs().subtract(offset, 'day').format(DATE_FORMAT);
  return [
    { label: labels.today, value: () => [day(0), day(0)] },
    { label: labels.last7, value: () => [day(6), day(0)] },
    { label: labels.last30, value: () => [day(29), day(0)] },
  ];
}
