<script lang="ts" setup>
import type { SystemConfigApi } from '#/api/system/config';

import { ref } from 'vue';

import { usePandaForm, z } from '#/adapter/form';
import {
  createConfig,
  getConfig,
  listConfigGroups,
  updateConfig,
} from '#/api/system/config';
import {
  CRUD_FORM_DRAWER_CLASS,
  useCrudDrawerForm,
} from '#/components/data-table';
import { $t } from '#/locales';

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = usePandaForm<
  SystemConfigApi.Config,
  SystemConfigApi.Config
>({
  commonConfig: {
    componentProps: { class: 'w-full' },
  },
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
  layout: 'responsive',
  schema: [
    {
      fieldName: 'configId',
      component: 'Input',
      dependencies: {
        triggerFields: ['configId'],
        show: () => false,
      },
    },
    {
      type: 'group',
      name: 'basic',
      title: $t('page.system.config.basicGroup'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'configGroup',
          label: $t('page.system.config.configGroup'),
          component: 'Input',
          // 分组允许自由输入，datalist 只提供已有分组的补全
          componentProps: {
            list: 'config-group-suggestions',
            placeholder: $t('page.system.config.configGroupPlaceholder'),
          },
        },
        {
          fieldName: 'configKey',
          label: $t('page.system.config.configKey'),
          component: 'Input',
          rules: z.string().min(1, {
            message: $t('page.system.config.configKeyRequired'),
          }),
          // 配置键是后端定位项，编辑时不允许修改
          dependencies: {
            triggerFields: ['configId'],
            disabled: (values) => values.configId !== undefined,
          },
          componentProps: {
            placeholder: $t('page.system.config.configKeyPlaceholder'),
          },
        },
        {
          fieldName: 'configValue',
          label: $t('page.system.config.configValue'),
          component: 'Input',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.config.configValuePlaceholder'),
          },
        },
        {
          fieldName: 'description',
          label: $t('page.system.config.description'),
          component: 'Textarea',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.config.descriptionPlaceholder'),
            rows: 3,
          },
        },
      ],
    },
  ],
  showDefaultActions: false,
});

/** 已有分组，作为分组输入框的补全建议 */
const groupSuggestions = ref<string[]>([]);

async function loadGroupSuggestions() {
  try {
    groupSuggestions.value = await listConfigGroups();
  } catch {
    // 建议列表加载失败时仍允许自由输入分组
  }
}

function createDefaultConfigValues(): SystemConfigApi.Config {
  return {
    configId: undefined,
    configGroup: 'default',
    configKey: '',
    configValue: '',
    description: '',
  };
}

const { Drawer, title: getTitle } = useCrudDrawerForm<
  SystemConfigApi.Config,
  SystemConfigApi.Config
>({
  drawerOptions: {
    cancelText: $t('page.system.config.cancel'),
    confirmText: $t('page.system.config.save'),
  },
  createDefaultValues: createDefaultConfigValues,
  formApi,
  isEdit: (data) => data.configId !== undefined,
  loadDetail: (data) => getConfig(data.configId as SystemConfigApi.Id),
  onOpen: () => {
    void loadGroupSuggestions();
  },
  submit: async (values, { data, isEdit }) => {
    await (isEdit && data?.configId !== undefined
      ? updateConfig(data.configId, values)
      : createConfig(values));
  },
  successMessage: ({ isEdit }) =>
    $t(
      isEdit
        ? 'page.system.config.updateSuccess'
        : 'page.system.config.createSuccess',
    ),
  title: (isEdit) =>
    $t(isEdit ? 'page.system.config.edit' : 'page.system.config.add'),
  onSuccess: () => emit('success'),
});
</script>

<template>
  <Drawer
    :cancel-text="$t('page.system.config.cancel')"
    :class="CRUD_FORM_DRAWER_CLASS"
    :confirm-text="$t('page.system.config.save')"
    :title="getTitle"
  >
    <Form class="mx-4" />

    <datalist id="config-group-suggestions">
      <option
        v-for="group in groupSuggestions"
        :key="group"
        :value="group"
      ></option>
    </datalist>
  </Drawer>
</template>
