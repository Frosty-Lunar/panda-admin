<script setup lang="ts">
import type { DensityType } from '@panda/types';

import { computed } from 'vue';

import { $t } from '@panda/locales';

import { ToggleGroup, ToggleGroupItem } from '@panda-core/shadcn-ui';

defineOptions({
  name: 'PreferenceLayoutDensity',
});

interface DensityPreset {
  controlHeight: number;
  fontSize: number;
  label: string;
  value: DensityType;
}

const modelValue = defineModel<DensityType | undefined>({
  default: 'standard',
});

const PRESET = computed((): DensityPreset[] => [
  {
    controlHeight: 24,
    fontSize: 12,
    label: $t('preferences.density.ultraCompact'),
    value: 'ultra-compact',
  },
  {
    controlHeight: 26,
    fontSize: 13,
    label: $t('preferences.density.compact'),
    value: 'compact',
  },
  {
    controlHeight: 28,
    fontSize: 14,
    label: $t('preferences.density.standard'),
    value: 'standard',
  },
  {
    controlHeight: 32,
    fontSize: 15,
    label: $t('preferences.density.comfortable'),
    value: 'comfortable',
  },
  {
    controlHeight: 36,
    fontSize: 16,
    label: $t('preferences.density.loose'),
    value: 'loose',
  },
]);

const activeDensity = computed(() => modelValue.value ?? 'standard');

const activePreset = computed(() =>
  PRESET.value.find((item) => item.value === activeDensity.value),
);

function applyDensity(value: unknown) {
  if (typeof value !== 'string' || !value) {
    return;
  }
  modelValue.value = value as DensityType;
}
</script>

<template>
  <div class="flex w-full flex-col gap-3">
    <ToggleGroup
      :model-value="activeDensity"
      class="preference-density-grid"
      size="sm"
      type="single"
      variant="outline"
      @update:model-value="applyDensity"
    >
      <ToggleGroupItem
        v-for="preset in PRESET"
        :key="preset.value"
        :value="preset.value"
        class="preference-density-option flex h-auto flex-col gap-0.5 py-1.5 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
      >
        <span class="text-xs whitespace-nowrap">{{ preset.label }}</span>
        <span class="text-[10px] whitespace-nowrap opacity-70">
          {{ preset.controlHeight }}px · {{ preset.fontSize }}px
        </span>
      </ToggleGroupItem>
    </ToggleGroup>
    <div
      class="flex items-center justify-between gap-2 text-xs text-muted-foreground"
    >
      <span>{{ $t('preferences.density.tip') }}</span>
      <span v-if="activePreset" class="shrink-0 whitespace-nowrap">
        {{ activePreset.controlHeight }}px · {{ activePreset.fontSize }}px
      </span>
    </div>
  </div>
</template>

<style scoped>
.preference-density-grid {
  display: grid !important;
  grid-template-columns: repeat(auto-fit, minmax(5rem, 1fr));
  gap: 0.375rem;
  align-items: stretch;
  inline-size: 100%;
}

.preference-density-option {
  inline-size: 100%;
}

@container (max-width: 24rem) {
  .preference-density-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
