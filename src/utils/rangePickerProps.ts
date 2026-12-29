import type { Dayjs } from 'dayjs';

import dayjs from 'dayjs';

import { $t } from '#/locales';

/**
 * 统一格式化 RangePicker 的值。
 * 由于 `valueFormat` 已设置，组件通常返回字符串；但回填历史数据时也可能是 dayjs 对象，
 * 这里同时兼容两种情况，避免调用方直接 `value.format()` 触发 TypeError。
 */
export function formatRangePickerValue(
  value?: Dayjs | string,
  format: string = 'YYYY-MM-DD HH:mm:ss',
): string | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  if (typeof value === 'string') {
    // 已按 valueFormat 输出的字符串：需要其他格式时借助 dayjs 重新解析，
    // 避免直接对字符串调用 `.format()` 报错，也避免时区偏移。
    return format === 'YYYY-MM-DD HH:mm:ss'
      ? value
      : dayjs(value).format(format);
  }
  return value.format(format);
}

export function getRangePickerDefaultProps() {
  return {
    format: 'YYYY-MM-DD HH:mm:ss',
    placeholder: [
      $t('page.system.user.dateStartPlaceholder'),
      $t('page.system.user.dateEndPlaceholder'),
    ],
    // antd-next 已弃用 ranges，改用 presets 数组（label + value 取值器）
    presets: [
      {
        label: $t('page.system.user.dateToday'),
        value: () =>
          [dayjs().startOf('day'), dayjs().endOf('day')] as [Dayjs, Dayjs],
      },
      {
        label: $t('page.system.user.dateYesterday'),
        value: () =>
          [
            dayjs().subtract(1, 'day').startOf('day'),
            dayjs().subtract(1, 'day').endOf('day'),
          ] as [Dayjs, Dayjs],
      },
      {
        label: $t('page.system.user.dateLast7Days'),
        value: () =>
          [dayjs().subtract(7, 'day').startOf('day'), dayjs().endOf('day')] as [
            Dayjs,
            Dayjs,
          ],
      },
      {
        label: $t('page.system.user.dateLast30Days'),
        value: () =>
          [
            dayjs().subtract(30, 'day').startOf('day'),
            dayjs().endOf('day'),
          ] as [Dayjs, Dayjs],
      },
      {
        label: $t('page.system.user.dateThisWeek'),
        value: () =>
          [dayjs().startOf('week'), dayjs().endOf('day')] as [Dayjs, Dayjs],
      },
      {
        label: $t('page.system.user.dateThisMonth'),
        value: () =>
          [dayjs().startOf('month'), dayjs().endOf('day')] as [Dayjs, Dayjs],
      },
      {
        label: $t('page.system.user.dateLastWeek'),
        value: () =>
          [
            dayjs().subtract(1, 'week').startOf('week'),
            dayjs().subtract(1, 'week').endOf('week'),
          ] as [Dayjs, Dayjs],
      },
    ],
    showTime: {
      defaultValue: [
        dayjs('00:00:00', 'HH:mm:ss'),
        dayjs('23:59:59', 'HH:mm:ss'),
      ],
      format: 'HH:mm:ss',
    },
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
  };
}

/**
 * 新版 shadcn `DateRangePicker` 的默认 props。
 *
 * 与 `getRangePickerDefaultProps()` 保持同一套语义（同样的快捷范围、`HH:mm:ss` 取值格式），
 * 但 `presets` 返回的是原样的 `[Dayjs, Dayjs]`，由组件自己按 `valueFormat` 收敛成字符串，
 * 所以两套 props 不能互相 spread。
 */
export function getDateRangePickerDefaultProps() {
  return {
    format: 'YYYY-MM-DD HH:mm:ss',
    placeholder: [
      $t('page.system.user.dateStartPlaceholder'),
      $t('page.system.user.dateEndPlaceholder'),
    ] as [string, string],
    presets: [
      {
        label: $t('page.system.user.dateToday'),
        value: () =>
          [dayjs().startOf('day'), dayjs().endOf('day')] as [Dayjs, Dayjs],
      },
      {
        label: $t('page.system.user.dateYesterday'),
        value: () =>
          [
            dayjs().subtract(1, 'day').startOf('day'),
            dayjs().subtract(1, 'day').endOf('day'),
          ] as [Dayjs, Dayjs],
      },
      {
        label: $t('page.system.user.dateLast7Days'),
        value: () =>
          [
            dayjs().subtract(7, 'day').startOf('day'),
            dayjs().endOf('day'),
          ] as [Dayjs, Dayjs],
      },
      {
        label: $t('page.system.user.dateLast30Days'),
        value: () =>
          [
            dayjs().subtract(30, 'day').startOf('day'),
            dayjs().endOf('day'),
          ] as [Dayjs, Dayjs],
      },
      {
        label: $t('page.system.user.dateThisWeek'),
        value: () =>
          [dayjs().startOf('week'), dayjs().endOf('day')] as [Dayjs, Dayjs],
      },
      {
        label: $t('page.system.user.dateThisMonth'),
        value: () =>
          [dayjs().startOf('month'), dayjs().endOf('day')] as [Dayjs, Dayjs],
      },
      {
        label: $t('page.system.user.dateLastWeek'),
        value: () =>
          [
            dayjs().subtract(1, 'week').startOf('week'),
            dayjs().subtract(1, 'week').endOf('week'),
          ] as [Dayjs, Dayjs],
      },
    ],
    showTime: true,
    valueFormat: 'YYYY-MM-DD HH:mm:ss',
  };
}
