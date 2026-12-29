<script setup lang="ts">
import type { PandaFormSchema } from '#/adapter/form';

import { computed } from 'vue';

import { ProfilePasswordSetting, z } from '@panda/common-ui';

import { message } from '@panda-core/shadcn-ui';

import { updatePasswordApi } from '#/api/core/auth';
import { $t } from '#/locales';
import { useAuthStore } from '#/store/auth';

const formSchema = computed((): PandaFormSchema[] => {
  return [
    {
      fieldName: 'oldPassword',
      label: $t('profile.oldPassword'),
      component: 'PandaInputPassword',
      rules: z.string().min(1, { message: $t('profile.oldPasswordRequired') }),
      componentProps: {
        placeholder: $t('profile.oldPasswordPlaceholder'),
      },
    },
    {
      fieldName: 'newPassword',
      label: $t('profile.newPassword'),
      component: 'PandaInputPassword',
      rules: z
        .string()
        .min(1, { message: $t('profile.newPasswordRequired') })
        .min(6, { message: $t('profile.newPasswordMin') })
        .max(20, { message: $t('profile.newPasswordMax') }),
      componentProps: {
        passwordStrength: true,
        placeholder: $t('profile.newPasswordPlaceholder'),
      },
    },
    {
      fieldName: 'confirmPassword',
      label: $t('profile.confirmPassword'),
      component: 'PandaInputPassword',
      rules: z
        .string()
        .min(1, { message: $t('profile.confirmPasswordRequired') }),
      componentProps: {
        passwordStrength: true,
        placeholder: $t('profile.confirmPasswordPlaceholder'),
      },
      dependencies: {
        rules(values) {
          const { newPassword } = values;
          return z
            .string({ error: $t('profile.confirmPasswordRequired') })
            .min(1, { message: $t('profile.confirmPasswordRequired') })
            .refine((value) => value === newPassword, {
              message: $t('profile.passwordMismatch'),
            });
        },
        triggerFields: ['newPassword'],
      },
    },
  ];
});

async function handleSubmit(values: Record<string, unknown>) {
  await updatePasswordApi({
    oldPassword: values.oldPassword as string,
    newPassword: values.newPassword as string,
    confirmPassword: values.confirmPassword as string,
  });
  message.success($t('profile.passwordUpdateSuccess'));
  await useAuthStore().logout(false);
}
</script>

<template>
  <ProfilePasswordSetting :form-schema="formSchema" @submit="handleSubmit" />
</template>
