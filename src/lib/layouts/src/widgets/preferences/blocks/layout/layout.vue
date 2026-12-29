<script setup lang="ts">
import type { Component } from 'vue';

import type { LayoutType } from '@panda/types';

import { computed } from 'vue';

import { CircleHelp } from '@panda/icons';
import { $t } from '@panda/locales';

import {
  PandaTooltip,
  ToggleGroup,
  ToggleGroupItem,
} from '@panda-core/shadcn-ui';

import {
  FullContent,
  HeaderMixedNav,
  HeaderNav,
  HeaderSidebarNav,
  MixedNav,
  SidebarMixedNav,
  SidebarNav,
} from '../../icons';

interface PresetItem {
  name: string;
  tip: string;
  type: LayoutType;
}

defineOptions({
  name: 'PreferenceLayout',
});

const modelValue = defineModel<LayoutType>({ default: 'sidebar-nav' });

const components: Record<LayoutType, Component> = {
  'full-content': FullContent,
  'header-nav': HeaderNav,
  'mixed-nav': MixedNav,
  'sidebar-mixed-nav': SidebarMixedNav,
  'sidebar-nav': SidebarNav,
  'header-mixed-nav': HeaderMixedNav,
  'header-sidebar-nav': HeaderSidebarNav,
};

const PRESET = computed((): PresetItem[] => [
  {
    name: $t('preferences.vertical'),
    tip: $t('preferences.verticalTip'),
    type: 'sidebar-nav',
  },
  {
    name: $t('preferences.twoColumn'),
    tip: $t('preferences.twoColumnTip'),
    type: 'sidebar-mixed-nav',
  },
  {
    name: $t('preferences.horizontal'),
    tip: $t('preferences.horizontalTip'),
    type: 'header-nav',
  },
  {
    name: $t('preferences.headerSidebarNav'),
    tip: $t('preferences.headerSidebarNavTip'),
    type: 'header-sidebar-nav',
  },
  {
    name: $t('preferences.mixedMenu'),
    tip: $t('preferences.mixedMenuTip'),
    type: 'mixed-nav',
  },
  {
    name: $t('preferences.headerTwoColumn'),
    tip: $t('preferences.headerTwoColumnTip'),
    type: 'header-mixed-nav',
  },
  {
    name: $t('preferences.fullContent'),
    tip: $t('preferences.fullContentTip'),
    type: 'full-content',
  },
]);
</script>

<template>
  <ToggleGroup
    v-model="modelValue"
    class="preference-layout-grid"
    size="sm"
    type="single"
    variant="outline"
  >
    <ToggleGroupItem
      v-for="theme in PRESET"
      :key="theme.type"
      :value="theme.type"
      class="preference-layout-option h-auto flex-col gap-1 rounded-md p-2 data-[state=on]:border-primary data-[state=on]:bg-primary/10"
    >
      <div class="flex-center w-full">
        <component :is="components[theme.type]" />
      </div>
      <span
        class="flex-center min-w-0 text-center text-xs leading-4 text-muted-foreground hover:text-foreground"
      >
        <span class="min-w-0 break-words">{{ theme.name }}</span>
        <PandaTooltip v-if="theme.tip" side="bottom">
          <template #trigger>
            <CircleHelp class="ml-1 size-3 cursor-help" />
          </template>
          {{ theme.tip }}
        </PandaTooltip>
      </span>
    </ToggleGroupItem>
  </ToggleGroup>
</template>

<style scoped>
.preference-layout-grid {
  display: grid !important;
  grid-template-columns: repeat(auto-fit, minmax(5.75rem, 1fr));
  gap: 0.5rem;
  align-items: stretch;
  inline-size: 100%;
}

.preference-layout-option {
  inline-size: 100%;
}

@container (max-width: 28rem) {
  .preference-layout-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
