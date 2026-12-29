<script setup lang="ts">
import { computed, useId } from 'vue';

import { $t } from '@panda/locales';

import { ToggleGroup, ToggleGroupItem } from '@panda-core/shadcn-ui';

defineOptions({
  name: 'PreferenceThemeRadius',
});

const modelValue = defineModel<string | undefined>('themeRadius', {
  default: '0.25',
});

const labelId = useId();

const items = computed(() => [
  { label: $t('preferences.theme.radiusPreset.square'), value: '0' },
  { label: $t('preferences.theme.radiusPreset.soft'), value: '0.125' },
  { label: $t('preferences.theme.radiusPreset.balanced'), value: '0.25' },
  { label: $t('preferences.theme.radiusPreset.mellow'), value: '0.375' },
  { label: $t('preferences.theme.radiusPreset.modern'), value: '0.5' },
  { label: $t('preferences.theme.radiusPreset.round'), value: '0.75' },
]);
</script>

<template>
  <div class="preference-radius">
    <span :id="labelId" class="preference-radius__label">
      {{ $t('preferences.theme.radius') }}
    </span>

    <ToggleGroup
      v-model="modelValue"
      :aria-labelledby="labelId"
      class="preference-radius-grid"
      size="sm"
      type="single"
      variant="outline"
    >
      <template v-for="item in items" :key="item.value">
        <ToggleGroupItem :value="item.value" class="preference-radius-option">
          <span
            :style="{ borderRadius: `${item.value}rem` }"
            aria-hidden="true"
            class="preference-radius-option__preview"
          ></span>
          <span class="preference-radius-option__label">
            {{ item.label }}
          </span>
        </ToggleGroupItem>
      </template>
    </ToggleGroup>
  </div>
</template>

<style scoped>
.preference-radius {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-inline-size: 0;
  margin-block-end: 1.25rem;
}

.preference-radius__label {
  padding-inline: 0.125rem;
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1rem;
  color: hsl(var(--foreground));
}

.preference-radius-grid {
  display: grid !important;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.375rem;
  align-items: stretch;
  inline-size: 100%;
}

.preference-radius-option {
  display: flex;
  gap: 0.375rem;
  align-items: center;
  justify-content: center;
  inline-size: 100%;
  min-inline-size: 0;
  min-block-size: 2.75rem;
  padding: 0.375rem 0.5rem;
  font-size: 0.75rem;
  line-height: 1rem;
  color: hsl(var(--muted-foreground));
  white-space: nowrap;
  border-radius: min(var(--radius), 0.5rem);
}

.preference-radius-option__preview {
  flex: 0 0 auto;
  inline-size: 1.125rem;
  block-size: 1.125rem;
  background: color-mix(in srgb, currentcolor 10%, transparent);
  border: 2px solid currentcolor;
}

.preference-radius-option__label {
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 500;
}

.preference-radius-option:hover {
  color: hsl(var(--foreground));
  border-color: color-mix(in srgb, hsl(var(--primary)) 40%, hsl(var(--border)));
}

.preference-radius-option[data-state='on'] {
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 10%);
  border-color: hsl(var(--primary));
}

.preference-radius-option:focus-visible {
  outline: 2px solid hsl(var(--ring));
  outline-offset: 2px;
}

@container (max-width: 30rem) {
  .preference-radius-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
