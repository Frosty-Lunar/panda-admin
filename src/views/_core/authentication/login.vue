<script lang="ts" setup>
import type { PandaFormSchema } from '#/adapter/form';

import { markRaw, onMounted, ref, watch } from 'vue';

import { SliderCaptcha } from '@panda/common-ui';
import { useI18n } from '@panda/locales';

import {
  CircleAlert,
  CircleHelp,
  LockKeyhole,
  ShieldCheck,
} from '@panda-core/icons';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Checkbox,
  Label,
  Spinner,
} from '@panda-core/shadcn-ui';

import { usePandaForm, z } from '#/adapter/form';
import { $t } from '#/locales';
import { useAuthStore } from '#/store';

defineOptions({ name: 'Login' });

const authStore = useAuthStore();
const REMEMBER_ME_KEY = `REMEMBER_ME_USERNAME_${location.hostname}`;
const savedUsername = localStorage.getItem(REMEMBER_ME_KEY) || '';
const rememberMe = ref(Boolean(savedUsername));
const { locale } = useI18n();

const getFormSchema = (): PandaFormSchema[] => [
  {
    component: 'PandaInput',
    componentProps: {
      autocomplete: 'username',
      autocapitalize: 'none',
      autocorrect: 'off',
      class: 'h-10',
      placeholder: $t('page.auth.accountPlaceholder'),
      spellcheck: false,
    },
    fieldName: 'username',
    label: $t('page.auth.accountLabel'),
    rules: z.string().min(1, { message: $t('page.auth.accountRequired') }),
  },
  {
    component: 'PandaInputPassword',
    componentProps: {
      autocomplete: 'current-password',
      class: 'h-10',
      placeholder: $t('page.auth.passwordPlaceholder'),
    },
    fieldName: 'password',
    label: $t('page.auth.passwordLabel'),
    rules: z.string().min(1, { message: $t('page.auth.passwordRequired') }),
  },
  {
    component: markRaw(SliderCaptcha),
    componentProps: {
      class: 'login-captcha',
      contentStyle: {
        fontSize: '14px',
        lineHeight: '20px',
      },
    },
    fieldName: 'captcha',
    label: $t('page.auth.securityVerification'),
    rules: z.boolean().refine((value) => value, {
      message: $t('page.auth.verificationRequired'),
    }),
  },
];

const [Form, formApi] = usePandaForm({
  commonConfig: {
    formItemClass: 'pb-3',
    hideRequiredMark: true,
  },
  compact: false,
  handleSubmit() {
    void handleSubmit();
  },
  layout: 'vertical',
  schema: getFormSchema(),
  showDefaultActions: false,
  submitOnEnter: true,
  wrapperClass: 'grid-cols-1 gap-0',
});

async function handleSubmit() {
  if (authStore.loginLoading) return;

  const { valid } = await formApi.validate();
  if (!valid) return;

  const values = await formApi.getValues();
  localStorage.setItem(
    REMEMBER_ME_KEY,
    rememberMe.value ? values.username : '',
  );
  await authStore.authLogin({
    password: values.password,
    username: values.username,
  });
}

async function resetCaptcha() {
  const captchaRef = await formApi.getFieldComponentRef<{
    resume: () => void;
  }>('captcha');
  captchaRef?.resume();
  await formApi.setFieldValue('captcha', false);
}

watch(
  () => authStore.loginError,
  (isError) => {
    if (isError) void resetCaptcha();
  },
);

watch(locale, () => formApi.updateSchema(getFormSchema()), { flush: 'post' });

onMounted(() => {
  if (savedUsername) {
    void formApi.setFieldValue('username', savedUsername);
  }
});
</script>

<template>
  <section class="w-full max-w-[380px]" aria-labelledby="login-title">
    <header class="mb-8">
      <h1
        id="login-title"
        class="text-2xl font-semibold tracking-tight text-foreground"
      >
        {{ $t('page.auth.loginTitle') }}
      </h1>
      <p class="mt-2 text-sm text-muted-foreground">
        {{ $t('page.auth.loginSubtitle') }}
      </p>
    </header>

    <Alert v-if="authStore.loginError" variant="destructive" class="mb-4">
      <CircleAlert />
      <AlertTitle>{{ $t('page.auth.errorTitle') }}</AlertTitle>
      <AlertDescription>
{{
        $t('page.auth.errorDescription')
      }}
</AlertDescription>
    </Alert>

    <Form />

    <div class="mt-2 flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Checkbox id="login-remember" v-model="rememberMe" />
          <Label
            for="login-remember"
            class="text-sm font-normal text-muted-foreground"
          >
            {{ $t('page.auth.rememberAccount') }}
          </Label>
        </div>
        <span
          class="login-help flex items-center gap-1 text-xs text-muted-foreground"
        >
          <CircleHelp class="size-3.5" />
          {{ $t('page.auth.needHelp') }}
        </span>
      </div>

      <Button
        :aria-busy="authStore.loginLoading"
        :disabled="authStore.loginLoading"
        class="w-full"
        size="lg"
        type="submit"
        @click="handleSubmit"
      >
        <Spinner v-if="authStore.loginLoading" />
        {{
          authStore.loginLoading
            ? $t('page.auth.signingIn')
            : $t('page.auth.submit')
        }}
      </Button>
    </div>

    <div class="mt-8 flex flex-col gap-2 text-xs text-muted-foreground">
      <div class="flex items-start gap-2">
        <ShieldCheck class="mt-0.5 size-3.5 shrink-0" />
        <span>{{ $t('page.auth.sessionSecurity') }}</span>
      </div>
      <div class="flex items-start gap-2">
        <LockKeyhole class="mt-0.5 size-3.5 shrink-0" />
        <span>{{ $t('page.auth.auditNotice') }}</span>
      </div>
    </div>
  </section>
</template>
