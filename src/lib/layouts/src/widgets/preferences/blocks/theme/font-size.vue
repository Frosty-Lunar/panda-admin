<script setup lang="ts">
import { useId, watch } from 'vue';

import { $t } from '@panda/locales';

import {
  NumberField,
  NumberFieldContent,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
} from '@panda-core/shadcn-ui';

defineOptions({
  name: 'PreferenceFontSize',
});

const modelValue = defineModel<number>({
  default: 16,
});

const min = 12;
const max = 24;
const step = 1;
const inputId = useId();
const tipId = useId();

// 限制输入值在 min 和 max 之间
watch(
  modelValue,
  (newValue) => {
    if (newValue < min) {
      modelValue.value = min;
    } else if (newValue > max) {
      modelValue.value = max;
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="preference-font-size">
    <div class="preference-font-size__control">
      <div class="preference-font-size__identity">
        <span
          :style="{ fontSize: `${modelValue}px` }"
          aria-hidden="true"
          class="preference-font-size__preview"
        >
          Aa
        </span>
        <label :for="inputId" class="preference-font-size__label">
          {{ $t('preferences.theme.fontSize') }}
        </label>
      </div>

      <div class="preference-font-size__stepper">
        <NumberField
          v-model="modelValue"
          :max="max"
          :min="min"
          :step="step"
          class="preference-font-size__number-field"
        >
          <NumberFieldContent>
            <NumberFieldDecrement />
            <NumberFieldInput
              :aria-describedby="tipId"
              :id="inputId"
              class="preference-font-size__input"
            />
            <NumberFieldIncrement />
          </NumberFieldContent>
        </NumberField>
        <span aria-hidden="true" class="preference-font-size__unit">px</span>
      </div>
    </div>

    <p :id="tipId" class="preference-font-size__tip">
      {{ $t('preferences.theme.fontSizeTip') }}
    </p>
  </div>
</template>

<style scoped>
.preference-font-size {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-inline-size: 0;
}

.preference-font-size__control {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.75rem;
  align-items: center;
  min-inline-size: 0;
}

.preference-font-size__identity {
  display: flex;
  gap: 0.625rem;
  align-items: center;
  min-inline-size: 0;
}

.preference-font-size__preview {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  inline-size: 2.25rem;
  block-size: 2.25rem;
  font-weight: 600;
  line-height: 1;
  color: hsl(var(--foreground));
  background: hsl(var(--muted));
  border: 1px solid var(--border);
  border-radius: min(var(--radius), 0.5rem);
}

.preference-font-size__label {
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1rem;
  color: hsl(var(--foreground));
}

.preference-font-size__stepper {
  display: flex;
  gap: 0.375rem;
  align-items: center;
}

.preference-font-size__number-field {
  gap: 0;
  inline-size: 7rem;
}

.preference-font-size__input {
  block-size: 2.25rem;
}

.preference-font-size__unit {
  font-size: 0.75rem;
  line-height: 1rem;
  color: hsl(var(--muted-foreground));
}

.preference-font-size__tip {
  padding-inline: 0.125rem;
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.25rem;
  color: hsl(var(--muted-foreground));
  text-wrap: pretty;
}

@container (max-width: 22rem) {
  .preference-font-size__control {
    grid-template-columns: minmax(0, 1fr);
  }

  .preference-font-size__stepper {
    justify-self: start;
  }
}

@media (pointer: coarse) {
  .preference-font-size__input {
    block-size: 2.75rem;
  }
}
</style>
