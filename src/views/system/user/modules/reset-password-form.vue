<script lang="ts" setup>
import type { SystemUserApi } from '#/api/system/user';

import { usePandaModal } from '@panda/common-ui';

import { message } from '@panda-core/shadcn-ui';

import { usePandaForm } from '#/adapter/form';
import { resetUserPassword } from '#/api/system/user';
import { $t } from '#/locales';

import { useResetPasswordFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = usePandaForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    formItemClass: 'col-span-full',
    labelWidth: 100,
  },
  layout: 'responsive',
  schema: useResetPasswordFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = usePandaModal<SystemUserApi.User>({
  centered: true,
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    const data = await formApi.getValues();
    try {
      await resetUserPassword(data.id, data.newPassword);
      await modalApi.close();
      emit('success');
      message.success($t('page.system.user.resetPasswordSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const data = modalApi.getData();
    if (!data?.id) return;
    await formApi.setValues(data);
  },
});
</script>

<template>
  <Modal :title="$t('page.system.user.resetPassword')">
    <Form class="mx-4" />
  </Modal>
</template>
