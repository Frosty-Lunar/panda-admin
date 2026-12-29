import type {
  ColumnFiltersState,
  ColumnOrderState,
  ColumnVisibilityState,
  RowData,
  RowSelectionState,
  SortingState,
  Updater,
} from '@tanstack/vue-table';

import type { AppColumnDef, AppTable } from './app-table';

import { computed, ref, watch } from 'vue';

import { useTable } from '@tanstack/vue-table';

import { appTableFeatures } from './app-table';

/**
 * 表格核心状态（只供组件库内部组合使用）。
 *
 * 分成三层，页面按需选入口：
 * - `useDataTableCore` —— 只管 TanStack 实例与本地状态，不碰接口
 * - `useDataTable`     —— 核心 + 本地数据 + 可选前端分页
 * - `useServerDataTable` —— 核心 + 服务端分页/筛选/取消过期请求
 */

export interface UseDataTableCoreOptions<TData extends RowData> {
  /** 数据；服务端分页时由 composable 内部维护 */
  data?:
    | import('vue').ComputedRef<TData[]>
    | import('vue').Ref<TData[]>
    | TData[];
  /** 列定义；用 `computed` 传入可使表头随语言切换 */
  columns:
    | AppColumnDef<TData>[]
    | import('vue').ComputedRef<AppColumnDef<TData>[]>;
  /** 行主键，默认读取 `id`；没有 id 的数据需要指定 */
  getRowId?: (row: TData) => string;
  /** 是否可多选；传函数时接收 TanStack 的 Row，用 row.original 取业务数据 */
  enableRowSelection?: ((row: { original: TData }) => boolean) | boolean;
  /** 初始分页 */
  initialPagination?: { pageIndex: number; pageSize: number };
  /** 初始排序 */
  initialSorting?: SortingState;
  /** 初始列宽可见性 */
  initialColumnVisibility?: ColumnVisibilityState;
  /** 初始列顺序 */
  initialColumnOrder?: ColumnOrderState;
  /** 初始列宽 */
  initialColumnSizing?: Record<string, number>;
  /** 是否显示序号列 */
  showIndex?: boolean;
  /** 服务端分页时的总页数 */
  pageCount?: import('vue').Ref<number>;
  /** 是否允许展开行 */
  enableExpanding?: boolean;
  /** 树形数据的子节点取法；不传时 TanStack 用默认的 `subRows` 字段 */
  getSubRows?: (row: TData) => TData[] | undefined;
  /** 手动分页模式：分页状态由调用方（服务端表格）接管，不在本地切页 */
  manualPagination?: boolean;
  /** 分页状态变化时的回调 */
  onPaginationChange?: (pagination: {
    pageIndex: number;
    pageSize: number;
  }) => void;
  /** 排序状态变化时的回调 */
  onSortingChange?: (sorting: SortingState) => void;
  /** 筛选状态变化时的回调 */
  onColumnFiltersChange?: (filters: ColumnFiltersState) => void;
  /** 全局关键字过滤变化时的回调 */
  onGlobalFilterChange?: (keyword: string) => void;
  /** 列顺序变化时的回调 */
  onColumnOrderChange?: (order: ColumnOrderState) => void;
  /** 列宽变化时的回调 */
  onColumnSizingChange?: (sizing: Record<string, number>) => void;
}

function resolveUpdater<T>(updater: Updater<T>, previous: T): T {
  return typeof updater === 'function'
    ? (updater as (old: T) => T)(previous)
    : updater;
}

export function useDataTableCore<TData extends RowData>(
  options: UseDataTableCoreOptions<TData>,
) {
  const {
    enableExpanding = false,
    enableRowSelection = true,
    getRowId,
    initialColumnOrder = [],
    initialColumnSizing = {},
    initialColumnVisibility = {},
    initialPagination = { pageIndex: 0, pageSize: 20 },
    initialSorting = [],
    pageCount,
  } = options;
  /** TanStack 的列定义是响应式的，语言切换后表头随之更新 */
  const columns = computed(() => {
    const raw = options.columns;
    return 'value' in raw ? raw.value : raw;
  });

  /** 数据同样支持 ref / computed；未传时为空数组 */
  const data = computed<TData[]>(() => {
    const raw = options.data;
    if (!raw) {
      return [];
    }
    return ('value' in raw ? raw.value : raw) ?? [];
  });

  const sorting = ref<SortingState>(initialSorting);
  const columnFilters = ref<ColumnFiltersState>([]);
  const rowSelection = ref<RowSelectionState>({});
  const columnVisibility = ref<ColumnVisibilityState>(initialColumnVisibility);
  const columnOrder = ref<ColumnOrderState>([...initialColumnOrder]);
  const columnSizing = ref<Record<string, number>>({ ...initialColumnSizing });
  const expanded = ref({});
  const pagination = ref({ ...initialPagination });
  /** 关键字：本地模式下过滤已加载的数据 */
  const globalFilter = ref('');

  const table = useTable({
    features: appTableFeatures,
    get columns() {
      return columns.value;
    },
    get data() {
      return data.value;
    },
    getRowId: getRowId
      ? (originalRow: TData) => getRowId(originalRow)
      : undefined,
    // 关键字搜索跨所有可见列做不区分大小写的包含匹配
    globalFilterFn: (row, _columnId, filterValue) => {
      const keyword = String(filterValue ?? '')
        .trim()
        .toLowerCase();
      if (!keyword) {
        return true;
      }
      return row
        .getVisibleCells()
        .some((cell) =>
          (cell.getValue<string>() ?? '').toLowerCase().includes(keyword),
        );
    },
    enableExpanding,
    getSubRows: options.getSubRows as any,
    enableRowSelection: enableRowSelection as
      | ((row: any) => boolean)
      | boolean
      | undefined,
    manualPagination: options.manualPagination ?? false,
    onColumnFiltersChange: (updater) => {
      columnFilters.value = resolveUpdater(updater, columnFilters.value);
      options.onColumnFiltersChange?.(columnFilters.value);
    },
    onColumnVisibilityChange: (updater) => {
      columnVisibility.value = resolveUpdater(updater, columnVisibility.value);
    },
    onColumnOrderChange: (updater) => {
      columnOrder.value = resolveUpdater(updater, columnOrder.value);
      options.onColumnOrderChange?.(columnOrder.value);
    },
    onColumnSizingChange: (updater) => {
      columnSizing.value = resolveUpdater(updater, columnSizing.value);
      options.onColumnSizingChange?.(columnSizing.value);
    },
    onExpandedChange: (updater) => {
      expanded.value = resolveUpdater(updater, expanded.value);
    },
    onGlobalFilterChange: (updater) => {
      globalFilter.value = String(
        resolveUpdater(updater, globalFilter.value) ?? '',
      );
      options.onGlobalFilterChange?.(globalFilter.value);
    },
    onPaginationChange: (updater) => {
      pagination.value = resolveUpdater(updater, pagination.value);
      options.onPaginationChange?.(pagination.value);
    },
    onRowSelectionChange: (updater) => {
      rowSelection.value = resolveUpdater(updater, rowSelection.value);
    },
    onSortingChange: (updater) => {
      sorting.value = resolveUpdater(updater, sorting.value);
      options.onSortingChange?.(sorting.value);
    },
    get pageCount() {
      return pageCount?.value;
    },
    state: {
      get columnFilters() {
        return columnFilters.value;
      },
      get columnVisibility() {
        return columnVisibility.value;
      },
      get columnOrder() {
        return columnOrder.value;
      },
      get columnSizing() {
        return columnSizing.value;
      },
      get expanded() {
        return expanded.value;
      },
      get globalFilter() {
        return globalFilter.value;
      },
      get pagination() {
        return pagination.value;
      },
      get rowSelection() {
        return rowSelection.value;
      },
      get sorting() {
        return sorting.value;
      },
    },
  }) as AppTable<TData>;

  /** 已勾选的行数据 */
  const selectedRows = computed(() =>
    table.getSelectedRowModel().rows.map((row) => row.original),
  );

  /** 已勾选行的主键 */
  const selectedIds = computed(() =>
    table.getSelectedRowModel().rows.map((row) => row.id),
  );

  /** 清空勾选 */
  function clearSelection() {
    rowSelection.value = {};
  }

  /** 清空排序、筛选、勾选与分页 */
  function resetState() {
    sorting.value = [];
    columnFilters.value = [];
    rowSelection.value = {};
    globalFilter.value = '';
    pagination.value = { ...initialPagination };
  }

  /** 回到第一页 */
  function goFirstPage() {
    pagination.value = { ...pagination.value, pageIndex: 0 };
  }

  return {
    clearSelection,
    columnOrder,
    columnSizing,
    columnVisibility,
    goFirstPage,
    resetState,
    selectedIds,
    selectedRows,
    table,
  };
}

/** 监听列可见性变化并保存，供列设置复用 */
export function usePersistColumnVisibility(
  table: AppTable<any>,
  storageKey: string,
) {
  const read = (): ColumnVisibilityState => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  watch(
    () => table.atoms.columnVisibility.get(),
    (value) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(value));
      } catch {
        // 隐私模式下 localStorage 不可用，忽略即可
      }
    },
    { deep: true },
  );

  return { read };
}
