<script setup lang="ts">
import type { Component } from 'vue';

import { computed } from 'vue';

import { $t } from '@panda/locales';

import { ToggleGroup, ToggleGroupItem } from '@panda-core/shadcn-ui';

import { ContentCompact, ContentWide } from '../../icons';

defineOptions({
  name: 'PreferenceLayoutContent',
});

const modelValue = defineModel<string>({ default: 'wide' });

const components: Record<string, Component> = {
  compact: ContentCompact,
  wide: ContentWide,
};

const PRESET = computed(() => [
  {
    name: $t('preferences.wide'),
    type: 'wide',
  },
  {
    name: $t('preferences.compact'),
    type: 'compact',
  },
]);
</script>

<template>
  <ToggleGroup
    v-model="modelValue"
    class="preference-content-grid"
    size="sm"
    type="single"
    variant="outline"
  >
    <ToggleGroupItem
      v-for="theme in PRESET"
      :key="theme.type"
      :value="theme.type"
      class="preference-content-option h-auto flex-col gap-1 rounded-md p-2 data-[state=on]:border-primary data-[state=on]:bg-primary/10"
    >
      <div class="flex-center w-full">
        <component :is="components[theme.type]" />
      </div>
      <span class="text-center text-xs text-muted-foreground">
        {{ theme.name }}
      </span>
    </ToggleGroupItem>
  </ToggleGroup>
</template>

<style scoped>
.preference-content-grid {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
  align-items: stretch;
  inline-size: 100%;
}

.preference-content-option {
  inline-size: 100%;
}
</style>
