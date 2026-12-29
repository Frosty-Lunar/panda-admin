import { requestClient } from '#/api/request';

export type TableFieldType = 'date' | 'dict' | 'number' | 'status' | 'text';

/** 日期 / 日期时间的展示格式；取值与后端 ViewDateFormat 一致 */
export type TableDateFormatCode =
  | 'date'
  | 'dateCn'
  | 'dateSlash'
  | 'dateTime'
  | 'dateTimeMinute'
  | 'time';

/** 数字千分位分组方式；取值与后端 ViewNumberGrouping 一致 */
export type TableNumberGrouping = 'auto' | 'comma' | 'dot' | 'none' | 'space';

/** 单元格对齐方式；取值与后端 ViewColumnAlign 一致 */
export type TableColumnAlign = 'center' | 'left' | 'right';

export interface TableViewColumnConfig {
  visible?: boolean;
  displayName?: string;
  fieldType?: TableFieldType;
  dictType?: string;
  width?: number;
  /** 数字类型的展示小数位，0–6 */
  decimals?: number;
  /** 日期 / 日期时间的展示格式 */
  dateFormat?: TableDateFormatCode;
  /** 数字千分位分组方式 */
  numberGrouping?: TableNumberGrouping;
  /** 数字倍数，用于单位换算（如分转元传 100） */
  numberScale?: number;
  /** 单元格对齐 */
  align?: TableColumnAlign;
  /** 展示前缀，例如 "¥" */
  prefix?: string;
  /** 展示后缀，例如 "元" */
  suffix?: string;
}

export interface TableViewTemplate {
  schemaVersion: number;
  queryMode: 'advanced' | 'basic';
  queryFields: Record<string, boolean>;
  columns: Record<string, TableViewColumnConfig>;
  order: string[];
}

export type TableViewResetScope = 'all' | 'columns' | 'query';

/** 库表物理列信息，后端按 pageKey 映射到具体表 */
export interface TableColumnMeta {
  columnName: string;
  dataType: string;
  numericScale?: number;
  columnComment?: string;
  /** 后端按列类型推断的默认字段类型 */
  suggestedFieldType?: TableFieldType;
  /** 后端按列类型推断的默认日期格式 */
  suggestedDateFormat?: TableDateFormatCode;
}

const metaBase = '/view-columns';

/** 当前页面对应库表的列类型，用于给字段类型 / 格式提供默认值。 */
export function getViewColumnMeta(pageKey: string, signal?: AbortSignal) {
  return requestClient.get<TableColumnMeta[]>(`${metaBase}/${pageKey}`, {
    signal,
  });
}

const base = '/view-templates';

/** 当前登录账号在指定页面的视图模板。 */
export function getTableViewTemplate(pageKey: string, signal?: AbortSignal) {
  return requestClient.get<TableViewTemplate>(`${base}/${pageKey}`, { signal });
}

/** 保存当前登录账号在指定页面的视图模板。 */
export function saveTableViewTemplate(
  pageKey: string,
  template: TableViewTemplate,
  signal?: AbortSignal,
) {
  return requestClient.put<TableViewTemplate>(`${base}/${pageKey}`, template, {
    signal,
  });
}

/** 只重置指定的视图范围；`all` 删除当前账号在该页面的整份模板。 */
export function resetTableViewTemplate(
  pageKey: string,
  scope: TableViewResetScope,
) {
  return requestClient.delete<TableViewTemplate>(`${base}/${pageKey}`, {
    params: { scope },
  });
}
