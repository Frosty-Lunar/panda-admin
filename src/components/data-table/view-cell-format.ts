import type {
  TableColumnAlign,
  TableDateFormatCode,
  TableFieldType,
  TableNumberGrouping,
  TableViewColumnConfig,
} from '#/api/system/view-template';

/**
 * 日期 / 日期时间格式编码 → 实际展示形式。
 *
 * 编码与后端 `ViewDateFormat` 枚举一一对应；这里集中解析，避免各个表格
 * 各写一份格式化逻辑导致同一列在不同页面显示不一致。
 */
const DATE_FORMATTERS: Record<TableDateFormatCode, Intl.DateTimeFormatOptions> =
  {
    date: { dateStyle: 'medium' },
    dateCn: { dateStyle: 'long' },
    dateSlash: { dateStyle: 'short' },
    dateTime: { dateStyle: 'medium', timeStyle: 'medium' },
    dateTimeMinute: { dateStyle: 'medium', timeStyle: 'short' },
    time: { timeStyle: 'short' },
  };

/**
 * 非原始值不参与展示：对象直接 String() 会得到 "[object Object]"。
 * 与表格里的文本兜底保持一致，统一返回空串交给调用方处理。
 */
export function cellText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return `${value}`;
  }
  return '';
}

/** 按编码格式化日期；传入值无法解析时原样返回，避免把真实数据吞成 '-'。 */
export function formatByCode(
  value: unknown,
  code: TableDateFormatCode = 'date',
): string {
  const text = cellText(value);
  if (!text) return '-';
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return text;
  return new Intl.DateTimeFormat(
    undefined,
    DATE_FORMATTERS[code] ?? DATE_FORMATTERS.date,
  ).format(date);
}

/**
 * 千分位编码 → 区域与分组开关。
 *
 * 用固定 regionTag 而不是浏览器默认区域，保证同一份视图在所有人的
 * 机器上分组一致：逗号风格用 en-US，点号风格用 de-DE，空格风格用 fr-FR。
 */
const GROUPING_LOCALES: Record<TableNumberGrouping, string | undefined> = {
  auto: undefined,
  comma: 'en-US',
  dot: 'de-DE',
  none: undefined,
  space: 'fr-FR',
};

/**
 * 按列配置格式化数字。
 *
 * 处理顺序与用户在 Metabase 等工具里的直觉一致：
 * 先乘倍数做单位换算，再按小数位与千分位格式化，最后套前后缀。
 * 非数字值原样展示，前缀后缀只在确实有数值时添加，避免出现 "¥-"。
 */
export function formatNumber(
  value: unknown,
  config: Pick<
    TableViewColumnConfig,
    'decimals' | 'numberGrouping' | 'numberScale' | 'prefix' | 'suffix'
  > = {},
): string {
  const text = cellText(value);
  if (!text) return '-';
  const numeric = typeof value === 'number' ? value : Number(text);
  const isNumeric =
    typeof value === 'number' || /^-?\d+(\.\d+)?$/.test(text.trim());
  if (!isNumeric || Number.isNaN(numeric)) return text;

  const scaled =
    typeof config.numberScale === 'number' && config.numberScale > 0
      ? numeric * config.numberScale
      : numeric;

  const grouping = config.numberGrouping ?? 'none';
  const options: Intl.NumberFormatOptions = {
    ...(grouping === 'none' ? { useGrouping: false } : {}),
    ...(config.decimals === undefined
      ? {}
      : {
          maximumFractionDigits: config.decimals,
          minimumFractionDigits: config.decimals,
        }),
  };
  const formatted = new Intl.NumberFormat(
    GROUPING_LOCALES[grouping],
    options,
  ).format(scaled);

  return `${config.prefix ?? ''}${formatted}${config.suffix ?? ''}`;
}

/**
 * 给文本类 / 字典类展示值套用前后缀。
 *
 * 数字列的前后缀由 {@link formatNumber} 处理；这里只服务非数字列，
 * 空值（已渲染为 '-'）不加前后缀，避免出现 "¥-" 这类无意义组合。
 */
export function applyAffix(
  text: string,
  config: Pick<TableViewColumnConfig, 'prefix' | 'suffix'> = {},
): string {
  if (text === '-' || text === '') return text;
  return `${config.prefix ?? ''}${text}${config.suffix ?? ''}`;
}

/** 对齐编码 → Tailwind 类；未配置时按字段类型给默认对齐。 */
export function alignClass(
  align: TableColumnAlign | undefined,
  fieldType: TableFieldType | undefined,
): string {
  const resolved = align ?? (fieldType === 'number' ? 'right' : 'left');
  if (resolved === 'right') return 'text-right';
  if (resolved === 'center') return 'text-center';
  return 'text-left';
}
