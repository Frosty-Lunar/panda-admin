<script lang="ts" setup>
import type { SystemStorageConfigApi } from '#/api/system/ossConfig';

import { computed, ref } from 'vue';

import { usePandaDrawer, usePandaModal } from '@panda/common-ui';

import { message } from '@panda-core/shadcn-ui';

import { usePandaForm } from '#/adapter/form';
import {
  createStorageConfig,
  getStorageConfig,
  updateStorageConfig,
} from '#/api/system/ossConfig';
import { CRUD_FORM_DRAWER_CLASS } from '#/components/data-table';
import { $t } from '#/locales';

import { createDefaultStorageConfigValues, useFormSchema } from '../data';
import LocalDirBrowser from './local-dir-browser.vue';

const emit = defineEmits<{ success: [] }>();
const formData = ref<SystemStorageConfigApi.StorageConfig>();
const getTitle = computed(() =>
  formData.value?.id
    ? $t('page.system.ossConfig.edit')
    : $t('page.system.ossConfig.add'),
);

function buildPayload(
  values: SystemStorageConfigApi.FormValues,
  isEdit: boolean,
): SystemStorageConfigApi.SaveParams {
  const common = {
    name: values.name?.trim() ?? '',
    remark: values.remark?.trim() || undefined,
    status: values.status ?? 0,
  };

  if (values.storageType === 'LOCAL_FILESYSTEM') {
    const localRootPath = values.localRootPath?.trim();
    return {
      ...common,
      storageType: 'LOCAL_FILESYSTEM',
      ...(!isEdit || localRootPath
        ? { localRootPath: localRootPath ?? '' }
        : {}),
    };
  }

  const accessKeySecret = values.accessKeySecret?.trim();
  return {
    ...common,
    storageType: 'S3_COMPATIBLE',
    endpoint: values.endpoint?.trim() ?? '',
    region: values.region?.trim() ?? '',
    accessKeyId: values.accessKeyId?.trim() ?? '',
    bucketName: values.bucketName?.trim() ?? '',
    pathPrefix: values.pathPrefix?.trim() || undefined,
    publicBaseUrl: values.publicBaseUrl?.trim() || undefined,
    pathStyleAccessEnabled: values.pathStyleAccessEnabled ?? false,
    ...(!isEdit || accessKeySecret
      ? { accessKeySecret: accessKeySecret ?? '' }
      : {}),
  };
}

const [Form, formApi] = usePandaForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
  },
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
  layout: 'responsive',
  schema: useFormSchema({
    onBrowseLocalRoot: () => localDirBrowserModalApi.open(),
  }),
  showDefaultActions: false,
});

const [LocalDirBrowserModal, localDirBrowserModalApi] = usePandaModal({
  connectedComponent: LocalDirBrowser,
});

async function onLocalDirSelected(path: string) {
  await formApi.setFieldValue('localRootPath', path);
}

const [Drawer, drawerApi] = usePandaDrawer<
  Partial<SystemStorageConfigApi.StorageConfig>
>({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    drawerApi.lock();
    try {
      const values =
        (await formApi.getValues()) as SystemStorageConfigApi.FormValues;
      const isEdit = Boolean(formData.value?.id);
      const payload = buildPayload(values, isEdit);
      await (isEdit && formData.value?.id
        ? updateStorageConfig(formData.value.id, payload)
        : createStorageConfig(payload));
      await drawerApi.close();
      emit('success');
      message.success($t('page.system.ossConfig.saveSuccess'));
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = drawerApi.getData();
    await formApi.setValues(createDefaultStorageConfigValues());
    if (!data?.id) {
      formData.value = undefined;
      return;
    }
    drawerApi.lock();
    try {
      formData.value = await getStorageConfig(data.id);
      await formApi.setValues({
        ...formData.value,
        accessKeySecret: '',
        localRootPath: '',
      });
    } finally {
      drawerApi.unlock();
    }
  },
});
</script>

<template>
  <Drawer :title="getTitle" :class="CRUD_FORM_DRAWER_CLASS">
    <Form class="mx-4" />
    <LocalDirBrowserModal @select="onLocalDirSelected" />
  </Drawer>
</template>
