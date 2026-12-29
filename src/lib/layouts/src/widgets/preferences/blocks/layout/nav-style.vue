<script setup lang="ts">
import type { NavStyleType } from '@panda/types';

import { computed } from 'vue';

import { $t } from '@panda/locales';

import { ToggleGroup, ToggleGroupItem } from '@panda-core/shadcn-ui';

defineOptions({
  name: 'PreferenceNavStyle',
});

const modelValue = defineModel<NavStyleType | undefined>('navStyle', {
  default: 'classic',
});

const items = computed(() => [
  {
    description: $t('preferences.navStyle.classicTip'),
    label: $t('preferences.navStyle.classic'),
    value: 'classic',
  },
  {
    description: $t('preferences.navStyle.embeddedTip'),
    label: $t('preferences.navStyle.embedded'),
    value: 'embedded',
  },
  {
    description: $t('preferences.navStyle.floatingTip'),
    label: $t('preferences.navStyle.floating'),
    value: 'floating',
  },
]);
</script>

<template>
  <div class="flex w-full flex-col gap-2">
    <ToggleGroup
      v-model="modelValue"
      class="preference-nav-style-grid"
      size="sm"
      type="single"
      variant="outline"
    >
      <ToggleGroupItem
        v-for="item in items"
        :key="item.value"
        :value="item.value"
        class="preference-nav-style-option flex h-auto flex-col gap-0.5 py-1.5 whitespace-normal data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
      >
        <span class="text-xs whitespace-nowrap">{{ item.label }}</span>
      </ToggleGroupItem>
    </ToggleGroup>
    <div class="text-xs text-muted-foreground">
      {{ items.find((item) => item.value === modelValue)?.description }}
    </div>
  </div>
</template>

<style scoped>
.preference-nav-style-grid {
  display: grid !important;
  grid-template-columns: repeat(auto-fit, minmax(4.75rem, 1fr));
  gap: 0.375rem;
  align-items: stretch;
  inline-size: 100%;
}

.preference-nav-style-option {
  inline-size: 100%;
}

@container (max-width: 22rem) {
  .preference-nav-style-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
