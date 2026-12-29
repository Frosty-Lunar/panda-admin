<script lang="ts" setup>
import type { SystemRoleApi } from '#/api/system/role';

import { usePandaForm } from '#/adapter/form';
import {
  addSystemRole,
  findSystemRole,
  updateSystemRole,
} from '#/api/system/role';
import {
  CRUD_FORM_DRAWER_CLASS,
  useCrudDrawerForm,
} from '#/components/data-table';
import { $t } from '#/locales';

import { createDefaultRoleFormValues, useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = usePandaForm<SystemRoleApi.Role, SystemRoleApi.Role>({
  commonConfig: {
    componentProps: { class: 'w-full' },
    labelWidth: 100,
  },
  wrapperClass: 'grid-cols-1 sm:grid-cols-2',
  layout: 'responsive',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const { Drawer, title: getTitle } = useCrudDrawerForm<
  SystemRoleApi.Role,
  SystemRoleApi.Role
>({
  createDefaultValues: createDefaultRoleFormValues,
  formApi,
  isEdit: (data) => Boolean(data.id),
  loadDetail: (data) => findSystemRole(data.id as number | string),
  submit: async (values, { data, isEdit }) => {
    await (isEdit && data?.id
      ? updateSystemRole({ ...values, id: data.id })
      : addSystemRole(values));
  },
  successMessage: () => $t('page.system.role.saveSuccess'),
  title: (isEdit) =>
    $t(isEdit ? 'page.system.role.edit' : 'page.system.role.add'),
  onSuccess: () => emit('success'),
});
</script>

<template>
  <Drawer :title="getTitle" :class="CRUD_FORM_DRAWER_CLASS">
    <Form class="mx-4" />
  </Drawer>
</template>
