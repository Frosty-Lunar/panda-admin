<script setup lang="ts">
import type { Component } from 'vue';

import {
  Languages,
  Palette,
  PanelLeft,
  PanelTop,
  Settings,
  SlidersHorizontal,
} from '@panda/icons';
import { $t } from '@panda/locales';

interface PreferenceNavigationItem {
  description?: string;
  label: string;
  value: string;
}

defineProps<{
  items: PreferenceNavigationItem[];
}>();

const modelValue = defineModel<string>({ required: true });

const sectionIcons: Record<string, Component> = {
  appearance: Palette,
  custom: Settings,
  general: Languages,
  layout: PanelLeft,
  more: SlidersHorizontal,
  tabbar: PanelTop,
};

function selectItem(value: string) {
  modelValue.value = value;
}
</script>

<template>
  <div class="preferences-navigation">
    <nav
      :aria-label="$t('preferences.title')"
      class="preferences-navigation__rail"
    >
      <button
        v-for="item in items"
        :key="item.value"
        :aria-current="modelValue === item.value ? 'page' : undefined"
        :class="{ 'is-active': modelValue === item.value }"
        :title="item.description"
        class="preferences-navigation__item"
        type="button"
        @click="selectItem(item.value)"
      >
        <span class="preferences-navigation__icon">
          <component
            :is="sectionIcons[item.value]"
            aria-hidden="true"
            class="size-4 shrink-0"
          />
        </span>
        <span class="preferences-navigation__label">{{ item.label }}</span>
      </button>
    </nav>
  </div>
</template>

<style scoped>
.preferences-navigation {
  min-width: 0;
}

.preferences-navigation__rail {
  display: grid;
  gap: 0.125rem;
  inline-size: 100%;
  padding: 0.375rem;
  background: color-mix(in srgb, hsl(var(--muted)) 58%, hsl(var(--background)));
  border: 1px solid hsl(var(--border) / 78%);
  border-radius: 0.75rem;
}

.preferences-navigation__item {
  position: relative;
  display: flex;
  gap: 0.5rem;
  align-items: center;
  min-inline-size: 0;
  min-block-size: 2.5rem;
  padding-inline: 0.5rem;
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1rem;
  color: hsl(var(--muted-foreground));
  text-align: start;
  white-space: normal;
  border: 1px solid transparent;
  border-radius: min(var(--radius), 0.5rem);
  transition:
    color 150ms ease,
    background-color 150ms ease,
    border-color 150ms ease;
}

.preferences-navigation__item:hover {
  color: hsl(var(--foreground));
  background: hsl(var(--background) / 72%);
}

.preferences-navigation__item.is-active {
  font-weight: 600;
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 9%);
  border-color: hsl(var(--primary) / 20%);
}

.preferences-navigation__item:focus-visible {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 1px;
}

.preferences-navigation__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  inline-size: 1.5rem;
  block-size: 1.5rem;
  color: color-mix(
    in srgb,
    hsl(var(--muted-foreground)) 82%,
    hsl(var(--foreground))
  );
  border-radius: min(var(--radius), 0.375rem);
  transition:
    color 150ms ease,
    background-color 150ms ease;
}

.preferences-navigation__item.is-active .preferences-navigation__icon {
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 15%);
}

.preferences-navigation__label {
  min-inline-size: 0;
  overflow-wrap: break-word;
}

@container (min-width: 48rem) {
  .preferences-navigation__rail {
    position: sticky;
    top: 0.25rem;
  }
}

@container (max-width: 47.999rem) {
  .preferences-navigation__rail {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.375rem;
    padding: 0;
    background: transparent;
    border-color: transparent;
  }

  .preferences-navigation__item:not(.is-active) {
    justify-content: flex-start;
    inline-size: 100%;
    min-block-size: 2.75rem;
    background: hsl(var(--background));
    border-color: hsl(var(--border));
  }

  .preferences-navigation__item.is-active {
    justify-content: flex-start;
    inline-size: 100%;
    min-block-size: 2.75rem;
    background: hsl(var(--primary) / 9%);
    border-color: hsl(var(--primary) / 20%);
  }
}
</style>
