import type { InjectionKey, Ref } from 'vue';

export interface DataTableFilterContext {
  queryVisibility: Ref<Record<string, boolean>>;
}

export const DATA_TABLE_FILTER_CONTEXT: InjectionKey<DataTableFilterContext> =
  Symbol('DataTableFilterContext');
