<script setup lang="ts">
import type { BuiltinThemePreset } from '@panda/preferences';
import type { BuiltinThemeType } from '@panda/types';

import { computed, watch } from 'vue';

import { UserRoundPen } from '@panda/icons';
import { $t } from '@panda/locales';
import { BUILT_IN_THEME_PRESETS } from '@panda/preferences';
import { convertToHsl, TinyColor } from '@panda/utils';

import {
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ToggleGroup,
  ToggleGroupItem,
} from '@panda-core/shadcn-ui';

import { useThrottleFn } from '@vueuse/core';

defineOptions({
  name: 'PreferenceBuiltinTheme',
});

const props = defineProps<{ isDark: boolean }>();

const modelValue = defineModel<BuiltinThemeType>({ default: 'default' });
const themeColorPrimary = defineModel<string | undefined>('themeColorPrimary', {
  default: undefined,
});

const updateThemeColorPrimary = useThrottleFn(
  (value: string) => {
    themeColorPrimary.value = value;
  },
  300,
  true,
  true,
);

const inputValue = computed(() => {
  return new TinyColor(themeColorPrimary.value || '').toHexString();
});

/** 自定义颜色里的一组常用色，代替原生取色器 */
const CUSTOM_COLORS = [
  '#155dfc',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#f59e0b',
  '#10b981',
  '#ef4444',
  '#64748b',
];

const builtinThemePresets = computed(() => {
  return [...BUILT_IN_THEME_PRESETS];
});

function typeView(name: BuiltinThemeType) {
  switch (name) {
    case 'classic-blue': {
      return $t('preferences.theme.builtin.classicBlue');
    }
    case 'custom': {
      return $t('preferences.theme.builtin.custom');
    }
    case 'deep-blue': {
      return $t('preferences.theme.builtin.deepBlue');
    }
    case 'deep-green': {
      return $t('preferences.theme.builtin.deepGreen');
    }
    case 'default': {
      return $t('preferences.theme.builtin.default');
    }
    case 'gray': {
      return $t('preferences.theme.builtin.gray');
    }
    case 'green': {
      return $t('preferences.theme.builtin.green');
    }
    case 'neutral': {
      return $t('preferences.theme.builtin.neutral');
    }
    case 'orange': {
      return $t('preferences.theme.builtin.orange');
    }
    case 'pink': {
      return $t('preferences.theme.builtin.pink');
    }
    case 'rose': {
      return $t('preferences.theme.builtin.rose');
    }
    case 'sky-blue': {
      return $t('preferences.theme.builtin.skyBlue');
    }
    case 'slate': {
      return $t('preferences.theme.builtin.slate');
    }
    case 'violet': {
      return $t('preferences.theme.builtin.violet');
    }
    case 'yellow': {
      return $t('preferences.theme.builtin.yellow');
    }
    case 'zinc': {
      return $t('preferences.theme.builtin.zinc');
    }
  }
}

function handleSelect(theme: BuiltinThemePreset) {
  modelValue.value = theme.type;
}

function applyColor(color: string) {
  updateThemeColorPrimary(convertToHsl(color));
  modelValue.value = 'custom';
}

function handleHexInput(value: number | string) {
  const color = String(value ?? '').trim();
  if (/^#([\da-f]{6}|[\da-f]{3})$/i.test(color)) {
    applyColor(color);
  }
}

watch(
  () => [modelValue.value, props.isDark] as [BuiltinThemeType, boolean],
  ([themeType, isDark]) => {
    const theme = builtinThemePresets.value.find(
      (item) => item.type === themeType,
    );
    if (theme) {
      const primaryColor = isDark
        ? theme.darkPrimaryColor || theme.primaryColor
        : theme.primaryColor;

      themeColorPrimary.value = primaryColor || theme.color;
    }
  },
);
</script>

<template>
  <ToggleGroup
    v-model="modelValue"
    class="preference-theme-grid"
    size="sm"
    type="single"
    variant="outline"
    @update:model-value="
      (value) => {
        const theme = builtinThemePresets.find((item) => item.type === value);
        if (theme) handleSelect(theme);
      }
    "
  >
    <ToggleGroupItem
      v-for="theme in builtinThemePresets"
      :key="theme.type"
      :value="theme.type"
      class="preference-theme-option h-auto flex-col gap-1 rounded-md p-2 data-[state=on]:border-primary data-[state=on]:bg-primary/10"
    >
      <template v-if="theme.type !== 'custom'">
        <span
          :style="{ backgroundColor: theme.color }"
          class="size-5 rounded-md"
        ></span>
      </template>

      <Popover v-else>
        <PopoverTrigger as-child>
          <span class="flex size-5 items-center justify-center rounded-sm">
            <UserRoundPen class="size-5 opacity-60 hover:opacity-100" />
          </span>
        </PopoverTrigger>
        <PopoverContent class="w-56 p-3" @click.stop>
          <div class="grid grid-cols-4 gap-2">
            <button
              v-for="color in CUSTOM_COLORS"
              :key="color"
              :style="{ backgroundColor: color }"
              class="size-7 rounded-md ring-offset-2 ring-offset-background hover:ring-2 hover:ring-ring"
              type="button"
              @click="applyColor(color)"
            ></button>
          </div>
          <div class="mt-3 flex items-center gap-2">
            <Input
              :model-value="inputValue"
              class="h-8 flex-1 font-mono text-xs"
              placeholder="#155dfc"
              @update:model-value="handleHexInput"
            />
          </div>
        </PopoverContent>
      </Popover>

      <span
        class="min-w-0 text-center text-xs leading-4 break-words text-muted-foreground"
      >
        {{ typeView(theme.type) }}
      </span>
    </ToggleGroupItem>
  </ToggleGroup>
</template>

<style scoped>
.preference-theme-grid {
  display: grid !important;
  grid-template-columns: repeat(auto-fit, minmax(5.25rem, 1fr));
  gap: 0.5rem;
  align-items: stretch;
  inline-size: 100%;
}

.preference-theme-option {
  inline-size: 100%;
}

@container (max-width: 26rem) {
  .preference-theme-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
