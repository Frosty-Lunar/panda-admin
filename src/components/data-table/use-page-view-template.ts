import type { RowData } from '@tanstack/vue-table';

import type { Ref } from 'vue';

import type { AppColumnVisibilityState, AppTable } from './app-table';

import type {
  TableViewColumnConfig,
  TableViewResetScope,
  TableViewTemplate,
} from '#/api/system/view-template';

import { nextTick, onScopeDispose, ref, watch } from 'vue';

import {
  getTableViewTemplate,
  resetTableViewTemplate,
  saveTableViewTemplate,
} from '#/api/system/view-template';

export interface UsePageViewTemplateOptions<TData extends RowData = any> {
  /** 为 false 时仅提供本地默认状态，不访问模板接口 */
  enabled?: boolean;
  pageKey: string;
  table: () => AppTable<TData>;
  queryFieldDefaults: Record<string, boolean>;
  queryMode: Ref<'advanced' | 'basic'>;
  columnConfig: Ref<Record<string, TableViewColumnConfig>>;
}

const RESERVED_COLUMNS = new Set(['actions', 'select']);
const SAVE_DELAY_MS = 500;

/**
 * 当前账号、当前页面的视图模板。
 *
 * 账号隔离由后端 `user_id + page_key` 主键保证。本组合负责把异步模板应用到
 * TanStack 表格，并把后续对查询区、列配置、顺序和宽度的修改合并保存。
 */
export function usePageViewTemplate<TData extends RowData>(
  options: UsePageViewTemplateOptions<TData>,
) {
  const enabled = options.enabled !== false;
  const queryVisibility = ref<Record<string, boolean>>({
    ...options.queryFieldDefaults,
  });
  const loading = ref(true);
  const saving = ref(false);
  const error = ref<Error | null>(null);

  let hydrated = false;
  let lastSavedSignature = '';
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let saveInFlight: null | Promise<void> = null;
  let saveQueued = false;
  let disposed = false;
  const loadController = new AbortController();

  const queryFieldKeys = Object.keys(options.queryFieldDefaults);

  function tableColumnIds() {
    return options
      .table()
      .getAllLeafColumns()
      .map((column) => column.id)
      .filter((id) => !RESERVED_COLUMNS.has(id));
  }

  function defaultVisibility(): AppColumnVisibilityState {
    return Object.fromEntries(
      options
        .table()
        .getAllLeafColumns()
        .filter((column) => column.getCanHide())
        .map((column) => [
          column.id,
          column.columnDef.meta?.defaultVisible !== false,
        ]),
    );
  }

  function buildTemplate(): TableViewTemplate {
    const columns = Object.fromEntries(
      options
        .table()
        .getAllLeafColumns()
        .filter((column) => column.getCanHide())
        .map((column) => {
          const configured = options.columnConfig.value[column.id] ?? {};
          const config: TableViewColumnConfig = {
            visible: column.getIsVisible(),
            width: column.getSize(),
            ...(configured.displayName
              ? { displayName: configured.displayName }
              : {}),
            ...(configured.fieldType
              ? { fieldType: configured.fieldType }
              : {}),
            ...(configured.dictType ? { dictType: configured.dictType } : {}),
            // 格式字段必须一并落库，否则刷新后列的显示格式会悄悄回到默认值
            ...(configured.decimals === undefined
              ? {}
              : { decimals: configured.decimals }),
            ...(configured.dateFormat
              ? { dateFormat: configured.dateFormat }
              : {}),
            ...(configured.numberGrouping
              ? { numberGrouping: configured.numberGrouping }
              : {}),
            ...(configured.numberScale === undefined
              ? {}
              : { numberScale: configured.numberScale }),
            ...(configured.align ? { align: configured.align } : {}),
            ...(configured.prefix ? { prefix: configured.prefix } : {}),
            ...(configured.suffix ? { suffix: configured.suffix } : {}),
          };
          return [column.id, config];
        }),
    );
    return {
      schemaVersion: 1,
      queryMode: options.queryMode.value,
      queryFields: Object.fromEntries(
        queryFieldKeys.map((key) => [
          key,
          queryVisibility.value[key] !== false,
        ]),
      ),
      columns,
      order: tableColumnIds(),
    };
  }

  function fullColumnOrder(storedOrder: string[]) {
    const current = options
      .table()
      .getAllLeafColumns()
      .map((column) => column.id);
    const centerIds = current.filter((id) => !RESERVED_COLUMNS.has(id));
    const restored = [...new Set(storedOrder)].filter((id) =>
      centerIds.includes(id),
    );
    const missing = centerIds.filter((id) => !restored.includes(id));
    return [
      ...(current.includes('select') ? ['select'] : []),
      ...restored,
      ...missing,
      ...(current.includes('actions') ? ['actions'] : []),
    ];
  }

  async function applyTemplate(template: TableViewTemplate) {
    options.queryMode.value =
      template.queryMode === 'advanced' ? 'advanced' : 'basic';
    queryVisibility.value = {
      ...options.queryFieldDefaults,
      ...template.queryFields,
    };
    options.columnConfig.value = structuredClone(template.columns ?? {});
    await nextTick();

    const visible = { ...defaultVisibility() };
    for (const [columnId, config] of Object.entries(template.columns ?? {})) {
      if (typeof config.visible === 'boolean') {
        visible[columnId] = config.visible;
      }
    }
    options.table().setColumnVisibility(visible);
    options
      .table()
      .setColumnSizing(
        Object.fromEntries(
          Object.entries(template.columns ?? {}).flatMap(([columnId, config]) =>
            typeof config.width === 'number' ? [[columnId, config.width]] : [],
          ),
        ),
      );
    if (template.order?.length) {
      options.table().setColumnOrder(fullColumnOrder(template.order));
    } else {
      options.table().setColumnOrder([]);
    }
    await nextTick();
  }

  async function persistNow() {
    if (!enabled || !hydrated || disposed) return;
    if (saveInFlight) {
      saveQueued = true;
      await saveInFlight;
      return;
    }

    const task = (async () => {
      do {
        saveQueued = false;
        const template = buildTemplate();
        const signature = JSON.stringify(template);
        if (signature === lastSavedSignature) break;
        saving.value = true;
        try {
          await saveTableViewTemplate(options.pageKey, template);
          lastSavedSignature = signature;
          error.value = null;
        } catch (error_) {
          error.value =
            error_ instanceof Error ? error_ : new Error(String(error_));
          console.warn('[page-view-template] 保存失败', error_);
          break;
        } finally {
          saving.value = false;
        }
      } while (saveQueued);
    })();
    saveInFlight = task;
    try {
      await task;
    } finally {
      if (saveInFlight === task) saveInFlight = null;
    }
  }

  function scheduleSave() {
    if (!enabled || !hydrated || disposed) return;
    saveQueued = true;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = undefined;
      void persistNow();
    }, SAVE_DELAY_MS);
  }

  async function resetPageView(scope: TableViewResetScope = 'all') {
    if (!enabled || disposed) return;
    hydrated = false;
    saveQueued = false;
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = undefined;
    }
    if (saveInFlight) await saveInFlight;
    try {
      const template = await resetTableViewTemplate(options.pageKey, scope);
      await applyTemplate(template);
      lastSavedSignature = JSON.stringify(buildTemplate());
      error.value = null;
    } catch (error_) {
      error.value =
        error_ instanceof Error ? error_ : new Error(String(error_));
      console.warn('[page-view-template] 重置失败', error_);
    } finally {
      hydrated = true;
    }
  }

  async function loadPageView() {
    loading.value = true;
    try {
      const template = await getTableViewTemplate(
        options.pageKey,
        loadController.signal,
      );
      if (disposed) return;
      await applyTemplate(template);
      lastSavedSignature = JSON.stringify(buildTemplate());
      hydrated = true;
      error.value = null;
    } catch (error_) {
      if (loadController.signal.aborted) return;
      error.value =
        error_ instanceof Error ? error_ : new Error(String(error_));
      console.warn('[page-view-template] 加载失败', error_);
      hydrated = true;
    } finally {
      if (!disposed) loading.value = false;
    }
  }

  watch(queryVisibility, scheduleSave, { deep: true });
  watch(options.queryMode, scheduleSave);
  watch(options.columnConfig, scheduleSave, { deep: true });
  watch(
    () => {
      const table = options.table();
      return [
        table.atoms.columnVisibility.get(),
        table.atoms.columnOrder.get(),
        table.atoms.columnSizing.get(),
      ];
    },
    scheduleSave,
    { deep: true },
  );

  onScopeDispose(() => {
    disposed = true;
    loadController.abort();
    if (saveTimer) clearTimeout(saveTimer);
  });

  if (enabled) {
    void loadPageView();
  } else {
    loading.value = false;
  }

  return {
    error,
    loading,
    persistNow,
    queryVisibility,
    resetPageView,
    saving,
  };
}
