import type { FormValues } from '@panda/common-ui';

import type { DrawerApiOptions } from '@panda-core/popup-ui';
import type { MaybePromise } from '@panda-core/typings';

import { computed, ref } from 'vue';

import { usePandaDrawer } from '@panda/common-ui';

import { message } from '@panda-core/shadcn-ui';

/** 标准编辑抽屉宽度；同时覆盖 shadcn-vue 默认的 sm:max-w-sm 限制 */
export const CRUD_FORM_DRAWER_CLASS =
  'w-[min(720px,100vw)] sm:max-w-[min(720px,100vw)]!';

/** 包含编辑器、树选择等复杂控件时的宽版抽屉 */
export const CRUD_FORM_DRAWER_WIDE_CLASS =
  'w-[min(960px,100vw)] sm:max-w-[min(960px,100vw)]!';

/** 选择器、指派类轻量抽屉 */
export const CRUD_FORM_DRAWER_COMPACT_CLASS =
  'w-[min(560px,100vw)] sm:max-w-[min(560px,100vw)]!';

interface CrudFormApi<TSubmitValues extends FormValues> {
  clearValidation: () => Promise<void>;
  getValues: () => Promise<TSubmitValues>;
  setValues: (
    values: Partial<TSubmitValues>,
    filterFields?: boolean,
    shouldValidate?: boolean,
  ) => Promise<void>;
  validate: () => Promise<{ valid: boolean }>;
}

export interface CrudSubmitContext<TData> {
  /** 新增时为空；编辑时为详情接口返回的数据 */
  data?: TData;
  isEdit: boolean;
}

export interface UseCrudDrawerFormOptions<
  TData,
  TSubmitValues extends FormValues,
> {
  /** 表单打开时生成新增模式的默认值 */
  createDefaultValues?: () => MaybePromise<Partial<TSubmitValues>>;
  /** 提交项由入口数据决定；默认读取非空 `id` */
  isEdit?: (data: TData) => boolean;
  /** 编辑时按入口数据加载详情并回填表单 */
  loadDetail?: (data: TData) => Promise<TData>;
  /** 抽屉打开、默认值写入后执行；新增时 payload 为 undefined */
  onOpen?: (data: TData | undefined) => MaybePromise<void>;
  /** 表单校验、提交和关闭成功后的回调，例如 emit('success') */
  onSuccess?: () => MaybePromise<void>;
  /** 提交表单；新增和编辑共用，通过 context.isEdit 区分 */
  submit: (
    values: TSubmitValues,
    context: CrudSubmitContext<TData>,
  ) => MaybePromise<void>;
  /** 成功提示；返回 undefined 时不提示 */
  successMessage?: (context: CrudSubmitContext<TData>) => string | undefined;
  /** 抽屉标题 */
  title: (isEdit: boolean) => string;
  /** 透传给抽屉的其余配置 */
  drawerOptions?: Omit<
    DrawerApiOptions,
    'connectedComponent' | 'onConfirm' | 'onOpenChange'
  >;
  /** 表单实例 */
  formApi: CrudFormApi<TSubmitValues>;
  /** 编辑回填后清理默认值产生的校验状态 */
  clearValidationAfterFill?: boolean;
}

/**
 * 抽屉 CRUD 表单组合。
 *
 * 统一负责校验、锁定、取值、提交、关闭、成功事件、失败解锁，
 * 以及编辑时加载详情和回填。各页面只提供自己的 schema、详情接口、
 * 提交适配和成功文案，特殊业务逻辑仍放在 `submit` 中。
 */
export function useCrudDrawerForm<TData, TSubmitValues extends FormValues>(
  options: UseCrudDrawerFormOptions<TData, TSubmitValues>,
) {
  const formData = ref<TData>();
  const drawerData = ref<TData | undefined>();

  function isEditData(data: TData | undefined): data is TData {
    return Boolean(
      data &&
      (options.isEdit?.(data) ?? Boolean((data as { id?: unknown }).id)),
    );
  }

  function getDrawerData(): TData | undefined {
    return drawerApi.getData() as TData | undefined;
  }

  const [Drawer, drawerApi] = usePandaDrawer<TData>({
    ...options.drawerOptions,
    async onConfirm() {
      const { valid } = await options.formApi.validate();
      if (!valid) {
        return;
      }

      drawerApi.lock();
      try {
        const values = await options.formApi.getValues();
        const context: CrudSubmitContext<TData> = {
          data: formData.value,
          isEdit: isEdit.value,
        };
        await options.submit(values, context);
        await drawerApi.close();
        await options.onSuccess?.();
        const successText = options.successMessage?.(context);
        if (successText) {
          message.success(successText);
        }
      } finally {
        drawerApi.unlock();
      }
    },
    async onOpenChange(isOpen: boolean) {
      drawerData.value = isOpen ? getDrawerData() : undefined;
      if (!isOpen) {
        formData.value = undefined;
        return;
      }

      const defaultValues = await options.createDefaultValues?.();
      if (defaultValues) {
        await options.formApi.setValues(defaultValues);
        await options.formApi.clearValidation();
      }

      const payload = drawerData.value;
      await options.onOpen?.(payload);
      if (!isEditData(payload)) {
        formData.value = undefined;
        return;
      }

      drawerApi.lock();
      try {
        formData.value = options.loadDetail
          ? await options.loadDetail(payload)
          : payload;
        await options.formApi.setValues(
          formData.value as Partial<TSubmitValues>,
        );
        if (options.clearValidationAfterFill !== false) {
          await options.formApi.clearValidation();
        }
      } finally {
        drawerApi.unlock();
      }
    },
  });

  const isEdit = computed(() => isEditData(drawerData.value));
  const title = computed(() => options.title(isEdit.value));

  return {
    Drawer,
    drawerApi,
    formData,
    isEdit,
    title,
  };
}
