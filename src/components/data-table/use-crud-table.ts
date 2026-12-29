import type { RowData } from '@tanstack/vue-table';

import type {
  BasePageParams,
  FetchRequestContext,
  PageResult,
  UseServerDataTableOptions,
} from './use-server-data-table';

import type { ConfirmOptions } from '#/composables/use-confirm';

import { computed, reactive, shallowRef } from 'vue';

import { message } from '@panda-core/shadcn-ui';

import { confirm } from '#/composables/use-confirm';

import { useServerDataTable } from './use-server-data-table';

type CrudRowId = number | string;

/** 服务端 CRUD 查询函数收到的完整上下文 */
export interface CrudFetchParams<
  TFilter extends Record<string, any>,
> extends BasePageParams {
  /** 当前页面上的业务筛选条件 */
  filter: TFilter;
}

interface CrudDeleteOneOptions<T extends RowData> {
  /** 二次确认文案；返回 undefined 时直接执行 */
  confirm?: (row: T) => ConfirmOptions | undefined;
  /** 删除单个记录 */
  remove: (row: T) => Promise<unknown>;
  /** 删除成功后的提示 */
  successMessage: (row: T) => string;
}

interface CrudDeleteManyOptions<TId extends CrudRowId> {
  /** 二次确认文案；返回 undefined 时直接执行 */
  confirm?: () => ConfirmOptions | undefined;
  /** 没有勾选记录时的提示 */
  emptyWarning?: () => string;
  /** 批量删除 */
  removeMany: (ids: TId[]) => Promise<unknown>;
  /** 批量删除成功后的提示 */
  successMessage: () => string;
}

export interface UseCrudTableOptions<
  T extends RowData,
  TFilter extends Record<string, any>,
  TId extends CrudRowId,
> extends Omit<
  UseServerDataTableOptions<T, CrudFetchParams<TFilter>>,
  'defaultSearchParams' | 'fetchPage' | 'initialSearchParams'
> {
  /** 每次重置时重新生成筛选条件，避免复用上一次的对象引用 */
  createDefaultFilter: () => TFilter;
  /** 单条删除配置 */
  deleteOne?: CrudDeleteOneOptions<T>;
  /** 批量删除配置 */
  deleteMany?: CrudDeleteManyOptions<TId>;
  /**
   * 查询当前页。筛选条件由 hook 统一维护，分页参数由服务端表格维护。
   */
  fetchPage: (
    params: CrudFetchParams<TFilter>,
    context: FetchRequestContext,
  ) => Promise<PageResult<T>>;
  /**
   * 从业务行中取可提交给删除接口的主键。
   * TanStack 的行 ID 统一是字符串，业务接口可能要求数字，因此从 row 取值。
   */
  getSelectionId: (row: T) => TId;
  /**
   * 从 TanStack 的原始勾选行中筛出允许操作的行。
   * 例如用户页可在这一层排除 SuperAdmin。
   */
  filterSelectedRows?: (rows: T[]) => T[];
}

/**
 * 页面级 CRUD 组合。
 *
 * 它在 `useServerDataTable` 之上统一查询/重置、刷新后清空勾选、
 * 单删与批删的确认、提示和刷新流程。业务权限码、受保护行、
 * 行操作展示以及额外的导入导出仍由页面负责。
 */
export function useCrudTable<
  T extends RowData,
  TFilter extends Record<string, any>,
  TId extends CrudRowId,
>(options: UseCrudTableOptions<T, TFilter, TId>) {
  const {
    createDefaultFilter,
    deleteMany,
    deleteOne,
    fetchPage,
    filterSelectedRows,
    getSelectionId,
    ...tableOptions
  } = options;

  const filter = reactive(createDefaultFilter()) as TFilter;
  /** 最近一次点击「搜索」时生效的筛选条件，分页和刷新只读取这一份 */
  const appliedFilter = shallowRef<TFilter>({ ...filter }) as {
    value: TFilter;
  };

  const tableState = useServerDataTable<T, CrudFetchParams<TFilter>>({
    ...tableOptions,
    fetchPage: ({ pageNo, pageSize }, context) =>
      fetchPage(
        {
          filter: { ...appliedFilter.value },
          pageNo,
          pageSize,
        },
        context,
      ),
  });

  const { clearSelection, selectedRows } = tableState;

  /** TanStack 中允许参与业务操作的勾选行 */
  const checkedRows = computed(() => {
    const rows = selectedRows.value;
    return filterSelectedRows ? filterSelectedRows(rows) : rows;
  });

  /** 以业务主键表达的勾选结果，可直接交给批量接口 */
  const checkedIds = computed(() =>
    checkedRows.value.map((row) => getSelectionId(row)),
  );

  /** 提交搜索条件；筛选草稿由页面上的 `filter` 维护 */
  async function handleSearch() {
    appliedFilter.value = { ...filter };
    await tableState.updateSearchParams({});
  }

  /** 清空业务筛选并恢复首页、排序和勾选状态 */
  async function handleReset() {
    Object.assign(filter, createDefaultFilter());
    appliedFilter.value = { ...filter };
    await tableState.reset();
  }

  /** 新增、编辑、导入等操作完成后统一刷新并清掉过期勾选 */
  async function refreshAfterChange() {
    clearSelection();
    await tableState.refresh();
  }

  async function handleDeleteOne(row: T) {
    if (!deleteOne) {
      return false;
    }

    const confirmOptions = deleteOne.confirm?.(row);
    if (confirmOptions && !(await confirm(confirmOptions))) {
      return false;
    }

    await deleteOne.remove(row);
    message.success(deleteOne.successMessage(row));
    await refreshAfterChange();
    return true;
  }

  async function handleDeleteMany() {
    if (!deleteMany) {
      return false;
    }

    if (checkedIds.value.length === 0) {
      const warning = deleteMany.emptyWarning?.();
      if (warning) {
        message.warning(warning);
      }
      return false;
    }

    const confirmOptions = deleteMany.confirm?.();
    if (confirmOptions && !(await confirm(confirmOptions))) {
      return false;
    }

    const ids = [...checkedIds.value];
    await deleteMany.removeMany(ids);
    message.success(deleteMany.successMessage());
    await refreshAfterChange();
    return true;
  }

  return {
    ...tableState,
    checkedIds,
    checkedRows,
    filter,
    handleDeleteMany,
    handleDeleteOne,
    handleReset,
    handleSearch,
    refreshAfterChange,
  };
}

export type UseCrudTableReturn<
  T extends RowData,
  TFilter extends Record<string, any>,
  TId extends CrudRowId,
> = ReturnType<typeof useCrudTable<T, TFilter, TId>>;
