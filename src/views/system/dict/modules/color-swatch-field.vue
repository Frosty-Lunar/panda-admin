<script setup lang="ts">
import { Check } from '@panda-core/icons';
import {
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@panda-core/shadcn-ui';

/** 字典项颜色字段：色板 + hex 输入，值直接是 `#RRGGBB` 字符串 */
defineOptions({ name: 'ColorSwatchField', inheritAttrs: false });

const modelValue = defineModel<string>({ default: '' });

const SWATCHES = [
  '#1677FF',
  '#52C41A',
  '#FAAD14',
  '#FF4D4F',
  '#722ED1',
  '#13C2C2',
  '#EB2F96',
  '#FA8C16',
  '#5B8FF9',
  '#262626',
  '#8C8C8C',
  '#F5F5F5',
];
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button type="button" class="w-full justify-start gap-2 font-normal" variant="outline">
        <span
          class="size-4 shrink-0 rounded-sm border border-border"
          :style="{ background: modelValue || 'transparent' }"
        ></span>
        <span class="truncate font-mono text-xs">
          {{ modelValue || '选择颜色' }}
        </span>
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" class="w-56 p-3">
      <div class="grid grid-cols-6 gap-1.5">
        <button
          v-for="swatch in SWATCHES"
          :key="swatch"
          :aria-label="swatch"
          class="flex size-7 items-center justify-center rounded-md border border-border/60 transition-transform hover:scale-110"
          :style="{ background: swatch }"
          type="button"
          @click="modelValue = swatch"
        >
          <Check
            v-if="modelValue?.toUpperCase() === swatch"
            class="size-3.5 text-white drop-shadow"
          />
        </button>
      </div>
      <Input
        v-model="modelValue"
        class="mt-2 h-8 font-mono text-xs"
        placeholder="#1677FF"
      />
    </PopoverContent>
  </Popover>
</template>
