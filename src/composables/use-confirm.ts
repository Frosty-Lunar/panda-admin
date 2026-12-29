import type { Component } from 'vue';

import { createVNode, defineComponent, h, ref, render } from 'vue';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
} from '@panda-core/shadcn-ui';

export interface ConfirmOptions {
  title?: string;
  description?: string;
  okText?: string;
  cancelText?: string;
  /** 危险操作时确认按钮用红色 */
  danger?: boolean;
}

/**
 * 用 AlertDialog 实现 `await confirm({...})` 形式的确认框。
 *
 * antd 的 `modal.confirm` 是命令式 API，页面里到处 `await` 它；
 * 这里在 body 上临时挂一个 AlertDialog，返回 Promise<boolean>，
 * 调用侧写法保持不变，同时统一成 shadcn 组件。
 */
export function confirm(options: ConfirmOptions = {}): Promise<boolean> {
  const {
    title = '确认操作',
    description = '',
    okText = '确认',
    cancelText = '取消',
    danger = false,
  } = options;

  return new Promise((resolve) => {
    const open = ref(true);
    let settled = false;

    const container = document.createElement('div');
    document.body.append(container);

    function finish(result: boolean) {
      if (settled) return;
      settled = true;
      open.value = false;
      // 等关闭动画结束后再卸载，避免弹层闪一下
      setTimeout(() => {
        render(null, container);
        container.remove();
        resolve(result);
      }, 180);
    }

    const Confirmer: Component = defineComponent({
      name: 'PandaConfirmDialog',
      setup() {
        return () =>
          h(
            AlertDialog,
            {
              open: open.value,
              'onUpdate:open': (value: boolean) => {
                if (!value) finish(false);
              },
            },
            () =>
              h(AlertDialogContent, {}, () => [
                h(AlertDialogHeader, {}, () => [
                  h(AlertDialogTitle, {}, () => title),
                  description
                    ? h(AlertDialogDescription, {}, () => description)
                    : null,
                ]),
                h(AlertDialogFooter, {}, () => [
                  // 用普通 Button 而不是 AlertDialogCancel/Action：
                  // 那两个内部是 reka 的 DialogClose，点击会先触发 onOpenChange(false)，
                  // 把确认框当成「取消」关掉，`confirm()` 就永远等不到 true。
                  h(
                    Button,
                    { variant: 'outline', onClick: () => finish(false) },
                    () => cancelText,
                  ),
                  h(
                    Button,
                    {
                      class: danger
                        ? 'bg-destructive text-white hover:bg-destructive/90'
                        : undefined,
                      onClick: () => finish(true),
                      variant: danger ? undefined : 'default',
                    },
                    () => okText,
                  ),
                ]),
              ]),
          );
      },
    });

    render(createVNode(Confirmer), container);
  });
}
