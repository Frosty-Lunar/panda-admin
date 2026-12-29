<script setup lang="ts">
import type { Component } from 'vue';

import type { ThemeModeType } from '@panda/types';

import { watch } from 'vue';

import { MoonStar, Sun, SunMoon } from '@panda/icons';
import { $t } from '@panda/locales';
import { usePreferences } from '@panda/preferences';

import { ToggleGroup, ToggleGroupItem } from '@panda-core/shadcn-ui';

import SwitchItem from '../switch-item.vue';

defineOptions({
  name: 'PreferenceTheme',
});

const modelValue = defineModel<string>({ default: 'auto' });
const themeSemiDarkSidebar = defineModel<boolean>('themeSemiDarkSidebar');
const themeSemiDarkSidebarSub = defineModel<boolean>('themeSemiDarkSidebarSub');
const themeSemiDarkHeader = defineModel<boolean>('themeSemiDarkHeader');

const { layout } = usePreferences();

watch(
  () => themeSemiDarkSidebar.value,
  () => {
    if (!themeSemiDarkSidebar.value) {
      themeSemiDarkSidebarSub.value = themeSemiDarkSidebar.value;
    }
  },
);

const THEME_PRESET: Array<{ icon: Component; name: ThemeModeType }> = [
  {
    icon: Sun,
    name: 'light',
  },
  {
    icon: MoonStar,
    name: 'dark',
  },
  {
    icon: SunMoon,
    name: 'auto',
  },
];

function nameView(name: string) {
  switch (name) {
    case 'auto': {
      return $t('preferences.followSystem');
    }
    case 'dark': {
      return $t('preferences.theme.dark');
    }
    case 'light': {
      return $t('preferences.theme.light');
    }
  }
}
</script>

<template>
  <div class="flex w-full flex-wrap justify-between">
    <ToggleGroup
      v-model="modelValue"
      class="preference-theme-mode-grid"
      size="sm"
      type="single"
      variant="outline"
    >
      <ToggleGroupItem
        v-for="theme in THEME_PRESET"
        :key="theme.name"
        :value="theme.name"
        class="preference-theme-mode-option h-auto flex-col gap-1.5 rounded-md px-2 py-2.5 data-[state=on]:border-primary data-[state=on]:bg-primary/10 data-[state=on]:text-primary"
      >
        <component :is="theme.icon" class="size-4" />
        <span class="text-[11px] leading-4 text-muted-foreground">
          {{ nameView(theme.name) }}
        </span>
      </ToggleGroupItem>
    </ToggleGroup>

    <SwitchItem
      v-model="themeSemiDarkSidebar"
      :disabled="
        modelValue === 'dark' ||
        layout === 'header-nav' ||
        layout === 'full-content'
      "
      :tip="$t('preferences.theme.darkSidebarTip')"
      class="mt-6"
    >
      {{ $t('preferences.theme.darkSidebar') }}
    </SwitchItem>
    <SwitchItem
      v-model="themeSemiDarkSidebarSub"
      :disabled="
        modelValue === 'dark' ||
        (layout !== 'header-mixed-nav' && layout !== 'sidebar-mixed-nav') ||
        !themeSemiDarkSidebar
      "
      :tip="$t('preferences.theme.darkSidebarSubTip')"
    >
      {{ $t('preferences.theme.darkSidebarSub') }}
    </SwitchItem>
    <SwitchItem v-model="themeSemiDarkHeader" :disabled="modelValue === 'dark'">
      {{ $t('preferences.theme.darkHeader') }}
    </SwitchItem>
  </div>
</template>

<style scoped>
.preference-theme-mode-grid {
  display: grid !important;
  grid-template-columns: repeat(auto-fit, minmax(5.5rem, 1fr));
  gap: 0.5rem;
  align-items: stretch;
  inline-size: 100%;
}

.preference-theme-mode-option {
  inline-size: 100%;
  min-block-size: 3.5rem;
}
</style>
