// @vitest-environment happy-dom

import { createApp, nextTick } from 'vue';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import Login from './login.vue';

const mocks = vi.hoisted(() => ({
  authLogin: vi.fn(),
  locale: undefined as any,
  formApi: {
    getFieldComponentRef: vi.fn(),
    getValues: vi.fn(),
    setFieldValue: vi.fn(),
    updateSchema: vi.fn(),
    validate: vi.fn(),
  },
  usePandaForm: vi.fn(),
  usePandaFormOptions: undefined as
    | undefined
    | {
        schema: Array<{
          component: unknown;
          componentProps?: Record<string, unknown>;
          fieldName: string;
          rules?: {
            safeParse: (value: unknown) => {
              error?: { issues: Array<{ message: string }> };
            };
          };
        }>;
        showDefaultActions: boolean;
        submitOnEnter: boolean;
      },
}));

vi.mock('@panda/common-ui', () => ({
  SliderCaptcha: {
    name: 'SliderCaptcha',
    render: () => null,
  },
}));

vi.mock('@panda-core/icons', () => ({
  CircleAlert: { name: 'CircleAlert', render: () => null },
  CircleHelp: { name: 'CircleHelp', render: () => null },
  LockKeyhole: { name: 'LockKeyhole', render: () => null },
  ShieldCheck: { name: 'ShieldCheck', render: () => null },
}));

vi.mock('@panda-core/shadcn-ui', async () => {
  const { defineComponent, h } = await import('vue');
  const passthrough = (name: string, tag = 'div') =>
    defineComponent({
      name,
      setup(_, { slots }) {
        return () => h(tag, slots.default?.());
      },
    });
  const MockCheckbox = defineComponent({
    name: 'MockCheckbox',
    props: { modelValue: { type: Boolean, default: false } },
    emits: ['update:modelValue'],
    setup(props, { emit }) {
      return () =>
        h('button', {
          'data-slot': 'checkbox',
          'data-state': props.modelValue ? 'checked' : 'unchecked',
          onClick: () => emit('update:modelValue', !props.modelValue),
        });
    },
  });
  const MockButton = defineComponent({
    name: 'MockButton',
    props: { disabled: Boolean, type: { type: String, default: 'button' } },
    emits: ['click'],
    setup(props, { emit, slots }) {
      return () =>
        h(
          'button',
          {
            disabled: props.disabled,
            type: props.type,
            onClick: (event: MouseEvent) => emit('click', event),
          },
          slots.default?.(),
        );
    },
  });
  return {
    Alert: passthrough('MockAlert'),
    AlertDescription: passthrough('MockAlertDescription'),
    AlertTitle: passthrough('MockAlertTitle'),
    Button: MockButton,
    Checkbox: MockCheckbox,
    Label: passthrough('MockLabel', 'label'),
    Spinner: passthrough('MockSpinner'),
  };
});

vi.mock('#/adapter/form', async () => {
  const { z } = await import('zod');

  return {
    usePandaForm: mocks.usePandaForm.mockImplementation(
      (options: {
        schema: Array<{ component: unknown; fieldName: string }>;
        showDefaultActions: boolean;
        submitOnEnter: boolean;
      }) => {
        mocks.usePandaFormOptions = options;
        return [
          {
            name: 'MockPandaForm',
            render: () => null,
          },
          mocks.formApi,
        ];
      },
    ),
    z,
  };
});

vi.mock('@panda/locales', async () => {
  const { ref } = await import('vue');
  mocks.locale = ref('zh-CN');

  return {
    useI18n: () => ({ locale: mocks.locale }),
  };
});

vi.mock('#/locales', () => ({
  $t: (key: string) => {
    const messages: Record<string, Record<string, string>> = {
      'en-US': {
        'page.auth.accountLabel': 'Account',
        'page.auth.accountPlaceholder': 'Enter your account',
        'page.auth.accountRequired': 'Enter your account',
        'page.auth.auditNotice':
          'This sign-in records device and secure session information',
        'page.auth.loginSubtitle':
          'Enter your account and password, then complete the security check',
        'page.auth.loginTitle': 'Welcome back',
        'page.auth.needHelp': 'Need access? Contact your administrator',
        'page.auth.passwordLabel': 'Password',
        'page.auth.passwordPlaceholder': 'Enter your password',
        'page.auth.passwordRequired': 'Enter your password',
        'page.auth.rememberAccount': 'Remember account',
        'page.auth.securityVerification': 'Security check',
        'page.auth.sessionSecurity':
          'After verification, your workspace opens according to role permissions',
        'page.auth.submit': 'Secure sign in',
        'page.auth.verificationRequired': 'Complete the security check',
      },
      'zh-CN': {
        'page.auth.accountLabel': '登录账号',
        'page.auth.accountPlaceholder': '请输入登录账号',
        'page.auth.accountRequired': '请输入登录账号',
        'page.auth.auditNotice': '本次登录记录设备与安全会话信息',
        'page.auth.loginSubtitle': '请输入您的账号、密码并完成安全验证',
        'page.auth.loginTitle': '欢迎回来',
        'page.auth.needHelp': '无法访问？请联系系统管理员',
        'page.auth.passwordLabel': '登录密码',
        'page.auth.passwordPlaceholder': '请输入登录密码',
        'page.auth.passwordRequired': '请输入登录密码',
        'page.auth.rememberAccount': '记住登录账号',
        'page.auth.securityVerification': '安全验证',
        'page.auth.sessionSecurity':
          '身份验证完成后，系统将根据角色权限开放对应工作区',
        'page.auth.submit': '安全登录',
        'page.auth.verificationRequired': '请完成安全验证',
      },
    };

    return messages[mocks.locale?.value]?.[key] ?? key;
  },
}));

vi.mock('#/store', () => ({
  useAuthStore: () => ({
    authLogin: mocks.authLogin,
    loginError: false,
    loginLoading: false,
  }),
}));

describe('login.vue', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.authLogin.mockReset();
    mocks.formApi.getValues.mockReset();
    mocks.formApi.setFieldValue.mockReset();
    mocks.formApi.updateSchema.mockReset();
    mocks.formApi.validate.mockReset();
    mocks.usePandaForm.mockClear();
    mocks.usePandaFormOptions = undefined;
  });

  it('uses the account, password, and verification form supported by the admin API', () => {
    const app = createApp(Login);
    app.mount(document.createElement('div'));

    const options = mocks.usePandaFormOptions;
    expect(options).toBeDefined();
    if (!options) {
      throw new Error('Expected login form options to be initialized');
    }
    const fields = options.schema.map(({ fieldName }) => fieldName);

    expect(fields).toEqual(['username', 'password', 'captcha']);
    expect(options.showDefaultActions).toBe(false);
    expect(options.submitOnEnter).toBe(true);

    expect(options.schema[0]?.componentProps).toMatchObject({
      placeholder: '请输入登录账号',
    });
    expect(options.schema[1]?.componentProps).toMatchObject({
      placeholder: '请输入登录密码',
    });
    expect(
      options.schema[0]?.rules?.safeParse('').error?.issues[0]?.message,
    ).toBe('请输入登录账号');
    expect(
      options.schema[1]?.rules?.safeParse('').error?.issues[0]?.message,
    ).toBe('请输入登录密码');
    expect(
      options.schema[2]?.rules?.safeParse(false).error?.issues[0]?.message,
    ).toBe('请完成安全验证');
    app.unmount();
  });

  it('submits valid credentials and keeps the account when requested', async () => {
    mocks.formApi.validate.mockResolvedValue({ valid: true });
    mocks.formApi.getValues.mockResolvedValue({
      captcha: true,
      password: 'secret',
      username: 'admin',
    });

    const container = document.createElement('div');
    const app = createApp(Login);
    app.mount(container);

    const rememberBox = container.querySelector<HTMLElement>(
      '[data-slot="checkbox"]',
    );
    expect(rememberBox).toBeDefined();
    if (!rememberBox) {
      throw new Error('Expected remember checkbox to be rendered');
    }
    // 勾选「记住账号」
    rememberBox.click();
    await nextTick();

    const submitButton = container.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    expect(submitButton).toBeDefined();
    if (!submitButton) {
      throw new Error('Expected submit button to be rendered');
    }
    submitButton.click();
    await nextTick();
    await Promise.resolve();

    expect(
      localStorage.getItem(`REMEMBER_ME_USERNAME_${location.hostname}`),
    ).toBe('admin');
    expect(mocks.authLogin).toHaveBeenCalledWith({
      password: 'secret',
      username: 'admin',
    });
    app.unmount();
  });

  it('updates localized labels and messages when the language changes', async () => {
    const app = createApp(Login);
    const container = document.createElement('div');
    app.mount(container);
    await nextTick();

    mocks.locale.value = 'en-US';
    await nextTick();
    await nextTick();

    expect(mocks.formApi.updateSchema).toHaveBeenLastCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          componentProps: expect.objectContaining({
            placeholder: 'Enter your account',
          }),
          fieldName: 'username',
          label: 'Account',
        }),
        expect.objectContaining({
          componentProps: expect.objectContaining({
            placeholder: 'Enter your password',
          }),
          fieldName: 'password',
          label: 'Password',
        }),
        expect.objectContaining({
          fieldName: 'captcha',
          label: 'Security check',
        }),
      ]),
    );
    expect(container.querySelector('#login-title')?.textContent).toBe(
      'Welcome back',
    );
    expect(
      container.querySelector('button[type="submit"]')?.textContent?.trim(),
    ).toBe('Secure sign in');
    expect(container.querySelector('.login-help')?.textContent?.trim()).toBe(
      'Need access? Contact your administrator',
    );
    expect(
      [...container.querySelectorAll('.text-muted-foreground span')].map(
        (element) => element.textContent?.trim(),
      ),
    ).toEqual([
      'After verification, your workspace opens according to role permissions',
      'This sign-in records device and secure session information',
    ]);
    app.unmount();
  });
});
