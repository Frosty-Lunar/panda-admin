import type { Dayjs } from 'dayjs';

import { formatRangePickerValue } from '#/utils/rangePickerProps';

/**
 * 列表页搜索表单 → 分页接口参数的公共转换。
 *
 * 各列表页原本都在自己的查询函数里手写这段逻辑，
 * 日期范围的拆分成对出现（13 个页面里 3 个重复实现），
 * 这里统一收口，避免字段名和格式各写各的。
 */

/** 日期范围字段的转换规则 */
export interface DateRangeField {
  /** 表单里的字段名，值通常是 [start, end] */
  field: string;
  /**
   * 转换方式：
   * - `split` 拆成两个字段（如 startCreateTime / endCreateTime）
   * - `array` 保留原字段名，格式化成字符串数组（如 createTime: string[]）
   * @default 'split'
   */
  mode?: 'array' | 'split';
  /** 拆分后写入的开始时间字段名，mode 为 split 时必填 */
  startKey?: string;
  /** 拆分后写入的结束时间字段名，mode 为 split 时必填 */
  endKey?: string;
  /** 输出格式，默认 YYYY-MM-DD HH:mm:ss */
  format?: string;
}

export interface BuildQueryParamsOptions {
  /** 当前页，从 1 开始 */
  currentPage: number;
  /** 每页条数 */
  pageSize: number;
  /** 搜索表单值 */
  formValues?: Record<string, any>;
  /** 需要转换的日期范围字段 */
  dateRanges?: DateRangeField[];
  /** 表单值里需要剔除的字段 */
  omit?: string[];
}

/** 表单里的空字符串在下发接口时视为「不限制」，统一转成 undefined */
function normalizeValue(value: unknown): unknown {
  if (value === '' || value === null) {
    return undefined;
  }
  return value;
}

/**
 * 把搜索表单值转换为分页接口参数：
 * - 补上 pageNo / pageSize
 * - 把日期范围数组拆成 start/end 两个字段，或格式化成字符串数组
 * - 空字符串转 undefined，避免后端把 '' 当成有效条件
 */
export function buildQueryParams({
  currentPage,
  formValues,
  dateRanges = [],
  omit = [],
  pageSize,
}: BuildQueryParamsOptions): Record<string, any> {
  const values: Record<string, any> = { ...(formValues ?? {}) };
  const params: Record<string, any> = {};

  for (const [key, value] of Object.entries(values)) {
    const normalized = normalizeValue(value);
    if (normalized !== undefined) {
      params[key] = normalized;
    }
  }

  for (const range of dateRanges) {
    const raw = values[range.field];
    const [start, end] = Array.isArray(raw) ? raw : [];
    const format = range.format ?? 'YYYY-MM-DD HH:mm:ss';

    const startValue = formatRangePickerValue(
      start as Dayjs | string | undefined,
      format,
    );
    const endValue = formatRangePickerValue(
      end as Dayjs | string | undefined,
      format,
    );

    if (range.mode === 'array') {
      // 接口直接接收字符串数组（如 createTime: string[]），保留原字段名
      if (startValue && endValue) {
        params[range.field] = [startValue, endValue];
      } else {
        delete params[range.field];
      }
      continue;
    }

    if (range.startKey && startValue) {
      params[range.startKey] = startValue;
    }
    if (range.endKey && endValue) {
      params[range.endKey] = endValue;
    }
    delete params[range.field];
  }

  for (const key of omit) {
    delete params[key];
  }

  return {
    ...params,
    pageNo: currentPage,
    pageSize,
  };
}
