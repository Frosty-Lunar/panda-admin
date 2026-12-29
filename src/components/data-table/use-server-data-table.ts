import type {
  ColumnOrderState,
  ColumnVisibilityState,
  RowData,
  SortingState,
} from '@tanstack/vue-table';

import type { UseDataTableCoreOptions } from './use-data-table-core';

import { computed, ref, shallowRef, watch } from 'vue';

import { useDataTableCore } from './use-data-table-core';

/** 分页接口的返回结构（与后端 PageResult 对齐） */
export interface PageResult<T> {
  /** 当前页的行 */
  records: T[];
  /** 总条数 */
  total: number;
}

/** 传给分页接口的请求上下文 */
export interface FetchRequestContext {
  /** 条件变化或离开页面时用于取消过期请求 */
  signal: AbortSignal;
}

/** 分页查询函数：接收完整请求参数，返回分页结果 */
export type FetchPage<T, P> = (
  params: P,
  context: FetchRequestContext,
) => Promise<PageResult<T>>;

/** 分页参数的公共部分 */
export interface BasePageParams {
  pageNo: number;
  pageSize: number;
}

export interface UseServerDataTableOptions<T extends RowData, P> extends Omit<
  UseDataTableCoreOptions<T>,
  'columns'
> {
  /** 列定义 */
  columns: UseDataTableCoreOptions<T>['columns'];
  /** 生成搜索条件的默认值，每次 reset 时重新生成 */
  defaultSearchParams?: () => Record<string, any>;
  /** 首次查询的搜索条件（例如从其他页面带过来的追踪标识） */
  initialSearchParams?: Record<string, any>;
  /** 是否在挂载时立即查询，默认 true */
  immediate?: boolean;
  /** 为 false 时自动与手动查询都不发送请求 */
  enabled?: boolean;
  /** 分页查询函数 */
  fetchPage: FetchPage<T, P>;
  /** 每页条数 */
  pageSize?: number;
  /** 排序模式：server 时把排序条件发给后端 */
  sortingMode?: 'client' | 'server';
  /** 列可见性实际变化时同步到外部偏好存储 */
  onColumnVisibilityChange?: (visibility: ColumnVisibilityState) => void;
  /** 列顺序实际变化时同步到页面视图模板 */
  onColumnOrderChange?: (order: ColumnOrderState) => void;
  /** 列宽实际变化时同步到页面视图模板 */
  onColumnSizingChange?: (sizing: Record<string, number>) => void;
}

/**
 * 服务端分页表格。
 *
 * 相比 `useDataTableCore`，它额外负责：
 * - 草稿与生效条件分离（`searchParams` 改了不发请求，`updateSearchParams` 才生效）
 * - 过期请求取消（`AbortController`）
 * - 分页、刷新、重置
 */
export function useServerDataTable<T extends RowData, P = Record<string, any>>(
  options: UseServerDataTableOptions<T, P>,
) {
  const {
    enabled = true,
    fetchPage,
    immediate = true,
    initialSearchParams,
    pageSize = 20,
    sortingMode = 'client',
  } = options;

  const defaultSearchParams = options.defaultSearchParams ?? (() => ({}));

  /** 用户正在编辑的搜索条件草稿，修改后不会发送请求 */
  const searchParams = shallowRef<Record<string, any>>({
    ...defaultSearchParams(),
    ...initialSearchParams,
  });

  /** 已生效的搜索条件 */
  const appliedSearchParams = shallowRef<Record<string, any>>({
    ...searchParams.value,
  });

  const data = shallowRef<T[]>([]);
  const total = ref(0);
  const loading = ref(false);
  const error = shallowRef<Error | null>(null);

  /** 当前每页条数，随分页状态更新，用于计算总页数 */
  const currentPageSize = ref(pageSize);

  /** 服务端分页的总页数，供 TanStack 计算下一页/末页是否可用 */
  const pageCount = computed(() =>
    Math.max(1, Math.ceil(total.value / currentPageSize.value)),
  );

  /**
   * 未显式传入列可见性时，从列定义里的 defaultVisible 生成初始值。
   * 必须在 useDataTableCore 创建前处理，避免首屏先渲染次要列再隐藏。
   */
  const initialColumnVisibility = computed<ColumnVisibilityState>(() => {
    if (options.initialColumnVisibility) {
      return options.initialColumnVisibility;
    }
    const rawColumns = options.columns;
    const columns = 'value' in rawColumns ? rawColumns.value : rawColumns;
    return Object.fromEntries(
      columns
        .filter((column) => column.enableHiding !== false && column.id)
        .map((column) => [
          column.id as string,
          column.meta?.defaultVisible !== false,
        ]),
    );
  });

  const core = useDataTableCore<T>({
    ...options,
    data,
    initialColumnVisibility: initialColumnVisibility.value,
    // 分页与排序交给后端：本地不再切页，变化后由下面的回调重新查询
    manualPagination: true,
    initialPagination: { pageIndex: 0, pageSize },
    pageCount,
    onPaginationChange: (pagination) => {
      currentPageSize.value = pagination.pageSize;
      void refresh();
    },
    onSortingChange: () => {
      if (sortingMode === 'server') {
        void refresh();
      }
    },
  });
  const { clearSelection, resetState, table } = core;

  watch(
    () => table.atoms.columnVisibility.get(),
    (visibility) => options.onColumnVisibilityChange?.(visibility),
    { deep: true },
  );
  watch(
    () => table.atoms.columnOrder.get(),
    (order) => options.onColumnOrderChange?.(order),
    { deep: true },
  );
  watch(
    () => table.atoms.columnSizing.get(),
    (sizing) => options.onColumnSizingChange?.(sizing),
    { deep: true },
  );

  /** 每条查询一个控制器，后发请求会让先前的作废 */
  let controller: AbortController | null = null;

  function buildParams(): P {
    const state = table.store.state;
    const params: Record<string, any> = {
      ...appliedSearchParams.value,
      pageNo: state.pagination.pageIndex + 1,
      pageSize: state.pagination.pageSize,
    };

    if (sortingMode === 'server') {
      params.sorting = state.sorting.map((item: SortingState[number]) => ({
        field: item.id,
        order: item.desc ? 'desc' : 'asc',
      }));
    }

    return params as P;
  }

  /** 按已生效的条件查询当前页 */
  async function refresh() {
    if (!enabled) {
      return;
    }

    controller?.abort();
    const current = new AbortController();
    controller = current;

    loading.value = true;
    error.value = null;
    try {
      const result = await fetchPage(buildParams(), {
        signal: current.signal,
      });
      // 期间又发起了新的查询时丢弃本次结果
      if (current.signal.aborted) {
        return;
      }
      data.value = result.records ?? [];
      total.value = result.total ?? 0;
    } catch (error_) {
      if (current.signal.aborted) {
        return;
      }
      error.value = error_ as Error;
      data.value = [];
      total.value = 0;
    } finally {
      if (!current.signal.aborted) {
        loading.value = false;
      }
    }
  }

  /** 提交搜索草稿：回到第一页并查询 */
  async function updateSearchParams(patch: Record<string, any> = {}) {
    appliedSearchParams.value = { ...searchParams.value, ...patch };
    searchParams.value = { ...appliedSearchParams.value };
    table.setPageIndex(0);
    await refresh();
  }

  /** 清空筛选、排序、勾选与分页，恢复默认条件后查询 */
  async function reset(options: { refetch?: boolean } = {}) {
    resetState();
    clearSelection();
    searchParams.value = defaultSearchParams();
    appliedSearchParams.value = { ...searchParams.value };
    if (options.refetch !== false) {
      await refresh();
    }
  }

  /** 当前已生效的完整请求参数，导出等场景复用它而不是另拼 */
  function getAppliedRequestParams(): P {
    return buildParams();
  }

  if (immediate) {
    void refresh();
  }

  return {
    data,
    error,
    getAppliedRequestParams,
    loading,
    refresh,
    reset,
    searchParams,
    total,
    updateSearchParams,
    ...core,
  };
}

export type UseServerDataTableReturn<T extends RowData> = ReturnType<
  typeof useServerDataTable<T>
>;
