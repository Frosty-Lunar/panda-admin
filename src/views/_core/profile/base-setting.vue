<script setup lang="ts">
import type { PandaFormSchema } from '#/adapter/form';

import { computed, onMounted, ref } from 'vue';

import { ProfileBaseSetting } from '@panda/common-ui';
import { useUserStore } from '@panda/stores';

import { Button, message } from '@panda-core/shadcn-ui';

import { z } from '#/adapter/form';
import { updateProfileApi } from '#/api/core/auth';
import { getUserInfoApi } from '#/api/core/user';
import { $t } from '#/locales';
import {
  dictValueParser,
  ensureDictsLoaded,
  getDictOptions,
} from '#/utils/dict';

const profileBaseSettingRef = ref();
const userStore = useUserStore();
const profileLoading = ref(true);
const profileError = ref(false);

const USER_SEX_DICT_TYPE = 'system_user_sex';

const formSchema = computed((): PandaFormSchema[] => {
  return [
    {
      fieldName: 'realName',
      component: 'Input',
      label: $t('profile.realName'),
      rules: 'required',
      componentProps: {
        placeholder: $t('profile.realNamePlaceholder'),
      },
    },
    {
      fieldName: 'email',
      component: 'Input',
      label: $t('profile.email'),
      rules: z
        .string()
        .min(1, { message: $t('profile.emailRequired') })
        .email({ message: $t('profile.emailInvalid') }),
      componentProps: {
        placeholder: $t('profile.emailPlaceholder'),
      },
    },
    {
      fieldName: 'mobile',
      component: 'Input',
      label: $t('profile.mobile'),
      rules: z
        .string()
        .min(1, { message: $t('profile.mobileRequired') })
        .regex(/^1[3-9]\d{9}$/, { message: $t('profile.mobileInvalid') }),
      componentProps: {
        placeholder: $t('profile.mobilePlaceholder'),
      },
    },
    {
      fieldName: 'sex',
      component: 'Select',
      componentProps() {
        return {
          options: getDictOptions(USER_SEX_DICT_TYPE, dictValueParser.number),
          placeholder: $t('profile.sexPlaceholder'),
        };
      },
      label: $t('profile.sex'),
    },
    {
      fieldName: 'contactAddress',
      component: 'Input',
      label: $t('profile.contactAddress'),
      rules: z.string().max(255, {
        message: $t('profile.contactAddressMax'),
      }),
      componentProps: {
        maxlength: 255,
        placeholder: $t('profile.contactAddressPlaceholder'),
      },
    },
    {
      fieldName: 'introduction',
      component: 'Textarea',
      label: $t('profile.introduction'),
      rules: z.string().max(500, {
        message: $t('profile.introductionMax'),
      }),
      componentProps: {
        autoSize: { minRows: 4, maxRows: 7 },
        maxlength: 500,
        placeholder: $t('profile.introductionPlaceholder'),
        showCount: true,
      },
    },
  ];
});

async function loadProfile() {
  profileLoading.value = true;
  profileError.value = false;
  try {
    await ensureDictsLoaded([USER_SEX_DICT_TYPE]);
    const data = await getUserInfoApi();
    profileBaseSettingRef.value?.getFormApi().setValues(data);
  } catch {
    profileError.value = true;
  } finally {
    profileLoading.value = false;
  }
}

onMounted(loadProfile);

async function handleSubmit(values: Record<string, unknown>) {
  await updateProfileApi({
    realName: values.realName as string,
    email: values.email as string,
    mobile: values.mobile as string,
    sex: values.sex as number,
    contactAddress: values.contactAddress as string,
    introduction: values.introduction as string,
  });
  message.success($t('profile.profileUpdateSuccess'));

  const newInfo = await getUserInfoApi();
  userStore.setUserInfo(newInfo);
}
</script>

<template>
  <div
    v-if="profileLoading"
    class="flex min-h-52 items-center justify-center text-sm text-muted-foreground"
  >
    {{ $t('profile.loadingProfile') }}
  </div>
  <div
    v-else-if="profileError"
    class="flex min-h-52 flex-col items-center justify-center gap-3 text-sm text-destructive"
    role="alert"
  >
    <span>{{ $t('profile.profileLoadError') }}</span>
    <Button class="min-h-11" @click="loadProfile">
      {{ $t('profile.retry') }}
    </Button>
  </div>
  <ProfileBaseSetting
    v-show="!profileLoading && !profileError"
    ref="profileBaseSettingRef"
    :form-schema="formSchema"
    @submit="handleSubmit"
  />
</template>
