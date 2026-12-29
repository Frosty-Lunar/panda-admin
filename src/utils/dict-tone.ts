/**
 * 字典里的 `colorType` 沿用 antd 的色名（success / processing / error / warning …）。
 * shadcn 的 `Badge` 只有语义 variant，这里做一次映射，避免各处重复写颜色。
 */
export type DictTone =
  | 'default'
  | 'destructive'
  | 'info'
  | 'muted'
  | 'success'
  | 'warning';

const TONE_BY_COLOR: Record<string, DictTone> = {
  blue: 'info',
  cyan: 'info',
  default: 'muted',
  error: 'destructive',
  geekblue: 'info',
  gold: 'warning',
  green: 'success',
  info: 'info',
  lime: 'success',
  magenta: 'destructive',
  orange: 'warning',
  processing: 'info',
  purple: 'info',
  red: 'destructive',
  success: 'success',
  volcano: 'destructive',
  warning: 'warning',
};

/** antd 色名 → shadcn 语义色 */
export function toDictTone(color?: string): DictTone {
  return TONE_BY_COLOR[color ?? ''] ?? 'muted';
}

/** 语义色 → Tailwind 类名（10% 底 + 同色系深字，和 StatusBadge 保持一致） */
export const TONE_CLASS: Record<DictTone, string> = {
  default: 'border-transparent bg-muted text-muted-foreground',
  destructive: 'border-transparent bg-red-600/10 text-red-700',
  info: 'border-transparent bg-blue-600/10 text-blue-700',
  muted: 'border-transparent bg-muted text-muted-foreground',
  success: 'border-transparent bg-emerald-600/10 text-emerald-700',
  warning: 'border-transparent bg-amber-600/10 text-amber-700',
};
