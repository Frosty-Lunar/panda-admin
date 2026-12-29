<script lang="ts" setup>
import type { SystemUserApi } from '#/api/system/user';

import { usePandaForm } from '#/adapter/form';
import { createUser, getUser, updateUser } from '#/api/system/user';
import {
  CRUD_FORM_DRAWER_CLASS,
  useCrudDrawerForm,
} from '#/components/data-table';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = usePandaForm<
  SystemUserApi.User,
  SystemUserApi.UserForm
>({
  commonConfig: {
    componentProps: { class: 'w-full' },
  },
  // 窄屏单列，宽屏双列
  wrapperClass: 'grid-cols-1 sm:grid-cols-2',
  layout: 'responsive',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const { Drawer, title: getTitle } = useCrudDrawerForm<
  SystemUserApi.User,
  SystemUserApi.UserForm
>({
  formApi,
  isEdit: (data) => Boolean(data.id),
  loadDetail: (data) => getUser(data.id as SystemUserApi.Id),
  submit: async (values, { data, isEdit }) => {
    await (isEdit && data?.id
      ? updateUser(data.id, values)
      : createUser(values));
  },
  successMessage: ({ isEdit }) =>
    $t(
      isEdit
        ? 'page.system.user.updateSuccess'
        : 'page.system.user.createSuccess',
    ),
  title: (isEdit) =>
    $t(isEdit ? 'page.system.user.edit' : 'page.system.user.add'),
  onSuccess: () => {
    emit('success');
  },
});
</script>

<template>
  <Drawer :title="getTitle" :class="CRUD_FORM_DRAWER_CLASS">
    <Form class="mx-4" />
  </Drawer>
</template>
