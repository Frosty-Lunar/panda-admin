import { h } from 'vue';
import { toast } from 'vue-sonner';

import { LoaderCircle } from '@lucide/vue';

/**
 * antd `message` 的 shadcn 同名替代。
 *
 * 全仓 30 多处调用都是 `message.success(...)` / `message.error(...)` 这种写法，
 * 这里保持同一套方法名，内部转到 `vue-sonner` 的 `toast`，
 * 迁移时只需换 import 来源，调用侧一个字都不用改。
 *
 * `loading` 返回一个可关闭的 toast id，用于 `message.loading(...)` 之后再手动关掉。
 */
type MessageContent = string;

interface MessageOptions {
  /** 停留时长（**秒**，与 antd 一致），内部会转成 sonner 的毫秒 */
  duration?: number;
}

export interface MessageInstance {
  success: (content: MessageContent | Record<string, any>, options?: MessageOptions) => number | string;
  info: (content: MessageContent | Record<string, any>, options?: MessageOptions) => number | string;
  warning: (content: MessageContent | Record<string, any>, options?: MessageOptions) => number | string;
  error: (content: MessageContent | Record<string, any>, options?: MessageOptions) => number | string;
  loading: (content: MessageContent | Record<string, any>, options?: MessageOptions) => number | string;
  /** 关闭指定 toast，不传则全部关闭 */
  destroy: (id?: number | string) => void;
}

function normalize(content: MessageContent | Record<string, any>): string {
  return typeof content === 'string' ? content : String(content?.content ?? '');
}

/** antd 的 `duration` 是秒，sonner 要毫秒；`content` 等 antd 专用字段要剔除，不能混进 sonner 配置 */
function toToastOptions(options?: MessageOptions | Record<string, any>) {
  if (!options) {
    return undefined;
  }
  const { content: _content, duration, ...rest } = options as Record<string, any> & {
    content?: unknown;
  };
  return {
    ...rest,
    ...(typeof duration === 'number' ? { duration: duration * 1000 } : {}),
  };
}

/** 调用方可能传字符串，也可能传 antd 的 `{ content, duration }` 配置对象 */
function resolveArgs(content: MessageContent | Record<string, any>, options?: MessageOptions) {
  if (content && typeof content === 'object') {
    return { message: normalize(content), options: toToastOptions(content) };
  }
  return { message: normalize(content), options: toToastOptions(options) };
}

export const message: MessageInstance = {
  success(content, options) {
    const args = resolveArgs(content, options);
    return toast.success(args.message, args.options);
  },
  info(content, options) {
    const args = resolveArgs(content, options);
    return toast.info(args.message, args.options);
  },
  warning(content, options) {
    const args = resolveArgs(content, options);
    return toast.warning(args.message, args.options);
  },
  error(content, options) {
    const args = resolveArgs(content, options);
    return toast.error(args.message, args.options);
  },
  loading(content, options) {
    const args = resolveArgs(content, options);
    // 不能用 toast.loading：vue-sonner 把它当「进行中」的永久 toast，duration 一律无效。
    // 用普通 toast + 转圈图标，duration 就能按 antd 的语义生效。
    // 注意 args.options.duration 此时已经是毫秒，不能再换算。
    const duration = (args.options as undefined | { duration?: number })?.duration ?? 3000;
    return toast(args.message, {
      ...args.options,
      duration,
      icon: h(LoaderCircle, { class: 'size-4 animate-spin' }) as any,
    });
  },
  destroy(id) {
    if (id === undefined) {
      toast.dismiss();
      return;
    }
    toast.dismiss(id);
  },
};

/** antd `notification` 的命令式 API，同样转到 sonner */
export const notification = {
  success(content: MessageContent | Record<string, any>, options?: MessageOptions) {
    const args = resolveArgs(content, options);
    return toast.success(args.message, args.options);
  },
  info(content: MessageContent | Record<string, any>, options?: MessageOptions) {
    const args = resolveArgs(content, options);
    return toast.info(args.message, args.options);
  },
  warning(content: MessageContent | Record<string, any>, options?: MessageOptions) {
    const args = resolveArgs(content, options);
    return toast.warning(args.message, args.options);
  },
  error(content: MessageContent | Record<string, any>, options?: MessageOptions) {
    const args = resolveArgs(content, options);
    return toast.error(args.message, args.options);
  },
  destroy(id?: number | string) {
    message.destroy(id);
  },
};

export { toast };
