<script lang="ts" setup>
import type {
  MenuFormModalData,
  MenuFormValues,
  MenuTreeOption,
} from '../data';

import type { SystemMenuApi } from '#/api/system/menu';

import { computed, ref } from 'vue';

import { usePandaDrawer } from '@panda/common-ui';

import { message } from '@panda-core/shadcn-ui';

import { usePandaForm } from '#/adapter/form';
import {
  addSystemMenu,
  findSystemMenu,
  updateSystemMenu,
} from '#/api/system/menu';
import { CRUD_FORM_DRAWER_WIDE_CLASS } from '#/components/data-table';
import { $t } from '#/locales';
import { refreshAccessState } from '#/router/refresh-access';

import {
  createDefaultMenuFormValues,
  getMenuTypeText,
  MENU_TYPE_DIR,
  normalizeMenuPayload,
  useFormSchema,
} from '../data';

const emit = defineEmits<{ success: [] }>();

const pageOptions = Object.keys(import.meta.glob('../../../**/*.vue'))
  .map((path) => path.replace(/^\.\.\/\.\.\/\.\.\//, '').replace(/\.vue$/, ''))
  .filter(
    (path) =>
      path !== '_core/fallback/forbidden' &&
      path !== '_core/fallback/not-found',
  )
  .toSorted()
  .map((value) => ({ value }));

const currentType = ref<number>(MENU_TYPE_DIR);
const formData = ref<Partial<SystemMenuApi.SystemMenu>>();
const treeOptions = ref<MenuTreeOption[]>([]);

const getTitle = computed(() =>
  formData.value?.id
    ? $t('page.system.menu.editType', {
        type: getMenuTypeText(currentType.value),
      })
    : $t('page.system.menu.addType', {
        type: getMenuTypeText(currentType.value),
      }),
);

const [Form, formApi] = usePandaForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    labelWidth: 110,
  },
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
  layout: 'responsive',
  schema: useFormSchema({
    getPageOptions: () => pageOptions,
    getTreeOptions: () => treeOptions.value,
    onTypeChange: (type) => {
      currentType.value = type ?? MENU_TYPE_DIR;
    },
  }),
  showDefaultActions: false,
});

const [Drawer, drawerApi] = usePandaDrawer<MenuFormModalData>({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;

    const data = await formApi.getValues<MenuFormValues>();
    if (data.link && data.iframeSrc) {
      message.warning($t('page.system.menu.linkIframeConflict'));
      return;
    }

    drawerApi.lock();
    try {
      const payload = normalizeMenuPayload(data);
      if (payload.id) {
        await updateSystemMenu(
          payload as MenuFormValues & { id: SystemMenuApi.Id },
        );
      } else {
        const { id: _id, ...createPayload } = payload;
        await addSystemMenu(createPayload);
      }
      await refreshAccessState();
      await drawerApi.close();
      emit('success');
      message.success($t('page.system.menu.saveSuccess'));
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      currentType.value = MENU_TYPE_DIR;
      formData.value = undefined;
      treeOptions.value = [];
      return;
    }

    const data = drawerApi.getData();
    const defaultValues = createDefaultMenuFormValues(data);

    currentType.value = data?.type ?? MENU_TYPE_DIR;
    formData.value = data;
    treeOptions.value = data?.treeOptions ?? [];

    await formApi.setValues(defaultValues);
    await formApi.clearValidation();

    if (!data?.id) {
      return;
    }

    drawerApi.lock();
    try {
      const detail = await findSystemMenu(data.id);
      formData.value = detail;
      currentType.value = detail.type ?? currentType.value;
      await formApi.setValues({
        ...defaultValues,
        ...detail,
      });
    } finally {
      drawerApi.unlock();
    }
  },
});
</script>

<template>
  <Drawer :title="getTitle" :class="CRUD_FORM_DRAWER_WIDE_CLASS">
    <Form class="mx-4" />
  </Drawer>
</template>
