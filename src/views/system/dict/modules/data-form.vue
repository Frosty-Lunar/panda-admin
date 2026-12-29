<script setup lang="ts">
import type { PandaFormSchema } from '#/adapter/form';
import type { SystemDictItemApi } from '#/api/system/dictItem';
import type { SystemDictTypeApi } from '#/api/system/dictType';

import { computed, ref } from 'vue';

import { usePandaDrawer } from '@panda/common-ui';

import { message } from '@panda-core/shadcn-ui';

import { usePandaForm } from '#/adapter/form';
import {
  createDictItem,
  getDictItem,
  updateDictItem,
} from '#/api/system/dictItem';
import { CRUD_FORM_DRAWER_CLASS } from '#/components/data-table';
import { $t } from '#/locales';
import { useDict } from '#/utils/dict';

import { getStatusOptions } from '../data';
import ColorSwatchField from './color-swatch-field.vue';

const props = defineProps<{
  currentType?: null | Pick<
    SystemDictTypeApi.DictType,
    'dictTypeId' | 'nameEn' | 'nameZhCn' | 'typeCode'
  >;
}>();

const emit = defineEmits<{ success: [] }>();

interface DictItemFormData {
  dictItemId?: SystemDictItemApi.Id;
}

const editingId = ref<SystemDictItemApi.Id>();
const tagTypeDict = useDict('system_dict_tag_type');

const getTitle = computed(() =>
  editingId.value === undefined
    ? $t('page.system.dict.addItem')
    : $t('page.system.dict.editItem'),
);

function buildFormSchema(): PandaFormSchema[] {
  return [
    {
      type: 'group',
      name: 'type',
      title: $t('page.system.dict.typeInfoGroup'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          component: 'PandaInput',
          componentProps: {
            disabled: true,
            modelValue: props.currentType?.nameZhCn,
          },
          fieldName: 'typeNameZhCn',
          label: $t('page.system.dict.typeNameZhCn'),
        },
        {
          component: 'PandaInput',
          componentProps: {
            disabled: true,
            modelValue: props.currentType?.typeCode,
          },
          fieldName: 'typeCode',
          label: $t('page.system.dict.typeCode'),
        },
      ],
    },
    {
      type: 'group',
      name: 'item',
      title: $t('page.system.dict.itemInfoGroup'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          component: 'PandaInput',
          componentProps: {
            placeholder: $t('page.system.dict.labelZhCnPlaceholder'),
          },
          fieldName: 'labelZhCn',
          label: $t('page.system.dict.labelZhCn'),
          rules: 'required',
        },
        {
          component: 'PandaInput',
          componentProps: {
            placeholder: $t('page.system.dict.labelEnPlaceholder'),
          },
          fieldName: 'labelEn',
          label: $t('page.system.dict.labelEn'),
          rules: 'required',
        },
        {
          component: 'PandaInput',
          componentProps: {
            placeholder: $t('page.system.dict.valuePlaceholder'),
          },
          fieldName: 'value',
          label: $t('page.system.dict.value'),
          rules: 'required',
        },
        {
          component: 'PandaInputNumber',
          componentProps: {
            min: 0,
            placeholder: $t('page.system.dict.sortPlaceholder'),
          },
          defaultValue: 0,
          fieldName: 'sort',
          label: $t('page.system.dict.sort'),
          rules: 'required',
        },
        {
          component: 'PandaSelect',
          componentProps: {
            options: getStatusOptions(),
          },
          defaultValue: 0,
          fieldName: 'status',
          label: $t('page.system.dict.status'),
          rules: 'required',
        },
        {
          component: 'PandaSelect',
          componentProps: () => ({
            options: tagTypeDict.options.value,
            placeholder: $t('page.system.dict.tagTypePlaceholder'),
          }),
          defaultValue: 'default',
          fieldName: 'tagType',
          label: $t('page.system.dict.tagType'),
        },
      ],
    },
    {
      type: 'group',
      name: 'display',
      title: $t('page.system.dict.displayGroup'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          // 颜色值用自带的色板 + hex 输入，不落原生取色器
          component: ColorSwatchField,
          fieldName: 'colorType',
          label: $t('page.system.dict.colorType'),
        },
        {
          component: 'PandaInput',
          componentProps: {
            placeholder: $t('page.system.dict.cssClassPlaceholder'),
          },
          fieldName: 'cssClass',
          label: $t('page.system.dict.cssClass'),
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

const [Drawer, drawerApi] = usePandaDrawer<DictItemFormData>({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;

    const values = await formApi.getValues<
      Record<string, unknown> & SystemDictItemApi.DictItem
    >();
    const {
      typeCode: _typeCode,
      typeNameZhCn: _typeNameZhCn,
      ...rest
    } = values;
    const payload = {
      ...rest,
      dictTypeId: props.currentType?.dictTypeId,
    } as SystemDictItemApi.UpsertPayload;

    drawerApi.lock();
    try {
      if (editingId.value === undefined) {
        await createDictItem(payload);
        message.success($t('page.system.dict.createItemSuccess'));
      } else {
        await updateDictItem(editingId.value, payload);
        message.success($t('page.system.dict.updateItemSuccess'));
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
    editingId.value = data?.dictItemId ?? undefined;
    formApi.setState({ schema: buildFormSchema() });

    await formApi.setValues({
      colorType: '',
      cssClass: '',
      labelEn: '',
      labelZhCn: '',
      remark: '',
      sort: 0,
      status: 0,
      tagType: 'default',
      value: '',
    });
    await formApi.clearValidation();

    await tagTypeDict.load();

    if (!data?.dictItemId) {
      return;
    }

    drawerApi.lock();
    try {
      const detail = await getDictItem(data.dictItemId);
      editingId.value = detail.dictItemId;
      await formApi.setValues({
        ...detail,
        tagType: detail.tagType || 'default',
      });
    } finally {
      drawerApi.unlock();
    }
  },
});

function open(id?: SystemDictItemApi.Id) {
  drawerApi.setData({ dictItemId: id }).open();
}

defineExpose({ open });
</script>

<template>
  <Drawer :title="getTitle" :class="CRUD_FORM_DRAWER_CLASS">
    <Form class="mx-4" />
  </Drawer>
</template>
