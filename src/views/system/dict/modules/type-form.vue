<script setup lang="ts">
import type { PandaFormSchema } from '#/adapter/form';
import type { SystemDictTypeApi } from '#/api/system/dictType';

import { computed, ref } from 'vue';

import { usePandaDrawer } from '@panda/common-ui';

import { message } from '@panda-core/shadcn-ui';

import { usePandaForm } from '#/adapter/form';
import {
  createDictType,
  getDictType,
  updateDictType,
} from '#/api/system/dictType';
import { CRUD_FORM_DRAWER_CLASS } from '#/components/data-table';
import { $t } from '#/locales';

import { getStatusOptions } from '../data';

const emit = defineEmits<{ success: [] }>();

/** 抽屉数据：`dictTypeId` 有值即为编辑 */
interface DictTypeFormData {
  dictTypeId?: SystemDictTypeApi.Id;
}

const editingId = ref<SystemDictTypeApi.Id>();

const getTitle = computed(() =>
  editingId.value === undefined
    ? $t('page.system.dict.addType')
    : $t('page.system.dict.editType'),
);

function buildFormSchema(): PandaFormSchema[] {
  const isEdit = editingId.value !== undefined;
  return [
    {
      type: 'group',
      name: 'basic',
      title: $t('page.system.dict.typeInfoGroup'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          component: 'PandaInput',
          componentProps: {
            placeholder: $t('page.system.dict.typeNameZhCnPlaceholder'),
          },
          fieldName: 'nameZhCn',
          label: $t('page.system.dict.typeNameZhCn'),
          rules: 'required',
        },
        {
          component: 'PandaInput',
          componentProps: {
            placeholder: $t('page.system.dict.typeNameEnPlaceholder'),
          },
          fieldName: 'nameEn',
          label: $t('page.system.dict.typeNameEn'),
          rules: 'required',
        },
        {
          component: 'PandaInput',
          componentProps: {
            disabled: isEdit,
            placeholder: $t('page.system.dict.typeCodePlaceholder'),
          },
          fieldName: 'typeCode',
          label: $t('page.system.dict.typeCode'),
          rules: 'required',
        },
        {
          component: 'PandaSelect',
          componentProps: {
            options: getStatusOptions(),
          },
          fieldName: 'status',
          label: $t('page.system.dict.status'),
          rules: 'required',
        },
        {
          component: 'PandaInput',
          componentProps: {
            placeholder: $t('page.system.dict.remarkPlaceholder'),
          },
          fieldName: 'remark',
          formItemClass: 'col-span-full',
          label: $t('page.system.dict.remark'),
        },
      ],
    },
  ];
}

const [Form, formApi] = usePandaForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    labelWidth: 110,
  },
  layout: 'responsive',
  schema: buildFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
});

const [Drawer, drawerApi] = usePandaDrawer<DictTypeFormData>({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;

    const values = await formApi.getValues<SystemDictTypeApi.DictType>();
    drawerApi.lock();
    try {
      if (editingId.value === undefined) {
        await createDictType(values);
        message.success($t('page.system.dict.createTypeSuccess'));
      } else {
        await updateDictType(editingId.value, {
          ...values,
          dictTypeId: editingId.value,
        });
        message.success($t('page.system.dict.updateTypeSuccess'));
      }
      await drawerApi.close();
      emit('success');
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      editingId.value = undefined;
      return;
    }

    const data = drawerApi.getData();
    editingId.value = data?.dictTypeId ?? undefined;
    formApi.setState({ schema: buildFormSchema() });

    await formApi.setValues({
      nameEn: '',
      nameZhCn: '',
      remark: '',
      status: 0,
      typeCode: '',
    });
    await formApi.clearValidation();

    if (!data?.dictTypeId) {
      return;
    }

    drawerApi.lock();
    try {
      const detail = await getDictType(data.dictTypeId);
      editingId.value = detail.dictTypeId;
      await formApi.setValues({ ...detail });
    } finally {
      drawerApi.unlock();
    }
  },
});

/** 供父页面打开抽屉：传 id 为编辑，不传为新增 */
function open(id?: SystemDictTypeApi.Id) {
  drawerApi.setData({ dictTypeId: id }).open();
}

defineExpose({ open });
</script>

<template>
  <Drawer :title="getTitle" :class="CRUD_FORM_DRAWER_CLASS">
    <Form class="mx-4" />
  </Drawer>
</template>
