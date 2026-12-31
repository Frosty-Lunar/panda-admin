import type { FilterLayoutSpan, TableFilterFieldResult } from '@panova/framework/service/api'
import type { SelectOption } from '@panova/ui/components/ui-ext/select'

/** 基础筛选字段的响应式宽度，扣除间距后允许同行排列 */
const FILTER_FIELD_WIDTH_CLASS = {
  1: 'sm:max-w-[calc(100%/6_-_var(--spacing-tight))] lg:max-w-[calc(100%/12_-_var(--spacing-tight))]',
  2: 'sm:max-w-[calc(25%_-_var(--spacing-tight))] lg:max-w-[calc(100%/6_-_var(--spacing-tight))]',
  3: 'sm:max-w-[calc(100%/3_-_var(--spacing-tight))] lg:max-w-[calc(25%_-_var(--spacing-tight))]',
  4: 'sm:max-w-[calc(50%_-_var(--spacing-tight))] lg:max-w-[calc(100%/3_-_var(--spacing-tight))]',
} satisfies Record<FilterLayoutSpan, string>

/**
 * 判断数值是否为 1–4 的栅格跨列
 * @param value 待校验的跨列数
 */
export function isLayoutSpan(value: number): value is FilterLayoutSpan {
  return Number.isInteger(value) && value >= 1 && value <= 4
}

/**
 * 生成跨列档位下拉选项
 * @param min 允许的最小跨列档位
 * @param max 允许的最大跨列档位
 */
export function layoutSpanOptions(min: FilterLayoutSpan, max: FilterLayoutSpan): SelectOption[] {
  const options: SelectOption[] = []

  for (let value = min; value <= max; value += 1) {
    options.push({
      label: String(value),
      value,
    })
  }
  return options
}

/**
 * 按字段配置限制宽度，中屏逐档缩放
 * @param field 当前基础筛选字段的布局配置
 */
export function basicFilterFieldWidthClass(field: TableFilterFieldResult): string {
  const span = isLayoutSpan(field.basicBarWidth)
    ? field.basicBarWidth
    : 2

  const max = isLayoutSpan(field.basicBarMaxWidth)
    ? field.basicBarMaxWidth
    : span

  return FILTER_FIELD_WIDTH_CLASS[max < span
    ? max
    : span]
}
