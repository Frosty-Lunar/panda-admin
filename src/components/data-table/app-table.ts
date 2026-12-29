import type {
  Cell,
  Column,
  ColumnDef,
  ColumnVisibilityState,
  Row,
  RowData,
  Table,
} from '@tanstack/vue-table';

import {
  columnFacetingFeature,
  columnFilteringFeature,
  columnOrderingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createExpandedRowModel,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_arrHas,
  filterFn_arrIncludes,
  filterFn_arrIncludesAll,
  filterFn_arrIncludesSome,
  filterFn_between,
  filterFn_betweenInclusive,
  filterFn_empty,
  filterFn_endsWith,
  filterFn_equals,
  filterFn_equalsString,
  filterFn_equalsStringSensitive,
  filterFn_greaterThan,
  filterFn_greaterThanOrEqualTo,
  filterFn_includesString,
  filterFn_includesStringSensitive,
  filterFn_inDateRange,
  filterFn_inNumberRange,
  filterFn_lessThan,
  filterFn_lessThanOrEqualTo,
  filterFn_notEmpty,
  filterFn_startsWith,
  filterFn_weakEquals,
  globalFilteringFeature,
  metaHelper,
  rowExpandingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_alphanumericCaseSensitive,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  sortFn_textCaseSensitive,
  tableFeatures,
} from '@tanstack/vue-table';

/** 应用内所有数据表共享的服务端能力。 */
export interface AppColumnMeta {
  /** 列的种类：操作列会自动固定到右侧 */
  kind?: 'actions' | 'default' | 'selection';
  /** 该列在列设置里的显示名，未填则用表头文字 */
  title?: string;
  /** 是否允许在列设置里隐藏，操作列与勾选列默认不可隐藏 */
  hideable?: boolean;
  /** 列设置恢复默认时是否显示，未填时显示 */
  defaultVisible?: boolean;
  /** 页面视图可调整的默认字段类型；日期精度由 dateFormat 决定 */
  fieldType?: 'date' | 'dict' | 'number' | 'status' | 'text';
  /** 列声明的默认日期格式，未在列设置里改过时按它展示 */
  dateFormat?: import('#/api/system/view-template').TableDateFormatCode;
  /** 页面视图可调整的默认字典类型 */
  dictType?: string;
}

/**
 * Table v9 要求显式注册功能。这里的集合覆盖了管理页现有的分页、排序、
 * 筛选、列显隐与顺序、树形展开以及页面视图模板能力。
 */
export const appTableFeatures = tableFeatures({
  columnFacetingFeature,
  columnFilteringFeature,
  columnOrderingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowExpandingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  columnMeta: metaHelper<AppColumnMeta>(),
  expandedRowModel: createExpandedRowModel(),
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  filteredRowModel: createFilteredRowModel(),
  filterFns: {
    arrHas: filterFn_arrHas,
    arrIncludes: filterFn_arrIncludes,
    arrIncludesAll: filterFn_arrIncludesAll,
    arrIncludesSome: filterFn_arrIncludesSome,
    between: filterFn_between,
    betweenInclusive: filterFn_betweenInclusive,
    empty: filterFn_empty,
    endsWith: filterFn_endsWith,
    equals: filterFn_equals,
    equalsString: filterFn_equalsString,
    equalsStringSensitive: filterFn_equalsStringSensitive,
    greaterThan: filterFn_greaterThan,
    greaterThanOrEqualTo: filterFn_greaterThanOrEqualTo,
    inDateRange: filterFn_inDateRange,
    inNumberRange: filterFn_inNumberRange,
    includesString: filterFn_includesString,
    includesStringSensitive: filterFn_includesStringSensitive,
    lessThan: filterFn_lessThan,
    lessThanOrEqualTo: filterFn_lessThanOrEqualTo,
    notEmpty: filterFn_notEmpty,
    startsWith: filterFn_startsWith,
    weakEquals: filterFn_weakEquals,
  },
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    alphanumericCaseSensitive: sortFn_alphanumericCaseSensitive,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
    textCaseSensitive: sortFn_textCaseSensitive,
  },
});

export type AppFeatures = typeof appTableFeatures;
export type AppColumnDef<TData extends RowData, TValue = unknown> = ColumnDef<
  AppFeatures,
  TData,
  TValue
>;
export type AppColumn<TData extends RowData, TValue = unknown> = Column<
  AppFeatures,
  TData,
  TValue
>;
export type AppTable<TData extends RowData> = Table<AppFeatures, TData>;
export type AppRow<TData extends RowData> = Row<AppFeatures, TData>;
export type AppCell<TData extends RowData, TValue = unknown> = Cell<
  AppFeatures,
  TData,
  TValue
>;
export type AppColumnVisibilityState = ColumnVisibilityState;
