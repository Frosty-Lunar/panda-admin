<script lang="ts" setup>
import { CircleX } from '@panda-core/icons';

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../ui';

/** 下拉选项值：字典里的性别/状态等是数字，用户名等是字符串 */
export type PandaSelectValue = number | string;

interface Props {
  allowClear?: boolean;
  class?: any;
  /** 点击清空后写回的值；查询筛选可传空字符串表示不过滤 */
  clearValue?: PandaSelectValue;
  options?: Array<{ label: string; value: PandaSelectValue }>;
  placeholder?: string;
  disabled?: boolean;
  /** 透传给 SelectTrigger 的尺寸，按组件既定高度切换而非手写 h-* */
  size?: 'default' | 'sm';
}

const props = withDefaults(defineProps<Props>(), {
  allowClear: false,
  disabled: false,
  placeholder: '请选择',
});

const modelValue = defineModel<PandaSelectValue | undefined>();

function handleClear() {
  modelValue.value = props.clearValue;
}

function handleClearPointerDown(event: PointerEvent) {
  event.stopPropagation();
}
</script>
<template>
  <Select v-model="modelValue" :disabled="disabled">
    <SelectTrigger
      :class="props.class"
      class="flex w-full items-center"
      :size="props.size"
    >
      <SelectValue class="flex-auto text-left" :placeholder="placeholder" />
      <span
        @pointerdown="handleClearPointerDown"
        @click.stop.prevent="handleClear"
        v-if="allowClear && modelValue !== undefined && modelValue !== null"
        data-clear-button
        class="mr-1 inline-flex size-4 cursor-pointer items-center justify-center opacity-50 hover:opacity-100"
        role="button"
        :aria-label="`清空${placeholder ? `：${placeholder}` : ''}`"
        tabindex="0"
        @keydown.enter.prevent="handleClear"
        @keydown.space.prevent="handleClear"
      >
        <CircleX class="size-4" />
      </span>
    </SelectTrigger>
    <SelectContent>
      <SelectGroup>
        <template v-for="item in options" :key="String(item.value)">
          <SelectItem :value="item.value"> {{ item.label }} </SelectItem>
        </template>
      </SelectGroup>
    </SelectContent>
  </Select>
</template>

<style lang="scss" scoped>
button[role='combobox'][data-placeholder] {
  color: hsl(var(--muted-foreground));
}

button {
  --ring: var(--primary);
}
</style>
