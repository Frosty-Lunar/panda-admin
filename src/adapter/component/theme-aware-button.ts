import type { Component } from 'vue';

import { defineComponent, h } from 'vue';

/**
 * 表单里的默认按钮 / 主按钮。
 *
 * antd 时期这里要包一层 `ConfigProvider` 来补主题（命令式弹窗挂载在独立树里，拿不到应用级主题）。
 * shadcn 的主题由 CSS 变量驱动、跟随 `html` 上的类名，不存在这个问题，直接透传即可。
 */
function createThemeAwareButton(
  Button: Component,
  type: 'default' | 'primary',
) {
  const fallbackVariant = type === 'primary' ? 'default' : 'outline';
  return defineComponent({
    name: type === 'primary' ? 'PrimaryButton' : 'DefaultButton',
    inheritAttrs: false,
    setup(_props, { attrs, slots }) {
      return () =>
        h(
          Button,
          {
            ...attrs,
            // 业务侧显式传入的 variant 优先，没传才用按钮种类的默认值
            variant: (attrs.variant as string | undefined) ?? fallbackVariant,
          },
          slots,
        );
    },
  });
}

export { createThemeAwareButton };
