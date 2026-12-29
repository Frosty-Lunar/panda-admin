import type { App, Component, VNode } from 'vue';

import { createApp, defineComponent, h } from 'vue';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createThemeAwareButton } from '../theme-aware-button';

/**
 * 表单按钮适配层的契约：
 *
 * 这些按钮会被命令式弹窗（抽屉底部、确认框）直接挂载，不在应用主题树里，
 * shadcn 的主题全部走 `html` 上的 CSS 变量，所以适配层只负责把
 * `DefaultButton` / `PrimaryButton` 映射到对应的 `variant`，
 * 并原样透传业务侧传入的 attrs 与事件。
 */

/** 记录收到的 props 的最小按钮桩 */
const ProbeButton = defineComponent({
  name: 'ProbeButton',
  inheritAttrs: false,
  props: {
    variant: { type: String, default: undefined },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        'button',
        { ...attrs, 'data-variant': props.variant ?? '' },
        slots.default?.(),
      );
  },
});

let app: App | undefined;

function mountButton(
  component: Component,
  wrapper: (button: VNode) => VNode = (button) => button,
  buttonProps: Record<string, unknown> = {},
) {
  const onClick = vi.fn();
  const container = document.createElement('div');
  document.body.append(container);
  app = createApp(() =>
    wrapper(
      h(
        component,
        { ...buttonProps, 'data-probe': 'action', onClick },
        () => '确定',
      ),
    ),
  );
  app.mount(container);
  const button = container.querySelector('button');
  if (!button) {
    throw new Error('Expected the adapter to render a button');
  }
  return { button, onClick };
}

afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.innerHTML = '';
});

describe('admin adapter buttons', () => {
  it('maps the primary button to the default shadcn variant', () => {
    const { button } = mountButton(createThemeAwareButton(ProbeButton, 'primary'));
    expect(button.dataset.variant).toBe('default');
    expect(button.textContent).toBe('确定');
  });

  it('maps the default button to the outline variant', () => {
    const { button } = mountButton(createThemeAwareButton(ProbeButton, 'default'));
    expect(button.dataset.variant).toBe('outline');
  });

  it('letters the caller override the variant explicitly', () => {
    const { button } = mountButton(createThemeAwareButton(ProbeButton, 'primary'), undefined, {
      variant: 'destructive',
    });
    expect(button.dataset.variant).toBe('destructive');
  });

  it('forwards attrs and click handlers', () => {
    const { button, onClick } = mountButton(
      createThemeAwareButton(ProbeButton, 'default'),
      undefined,
      { disabled: true },
    );
    expect(button.disabled).toBe(true);
    expect(button.dataset.probe).toBe('action');

    button.removeAttribute('disabled');
    button.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('keeps a stable component name for each button kind', () => {
    expect(createThemeAwareButton(ProbeButton, 'primary').name).toBe(
      'PrimaryButton',
    );
    expect(createThemeAwareButton(ProbeButton, 'default').name).toBe(
      'DefaultButton',
    );
  });
});
