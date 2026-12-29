<script setup lang="ts">
import { computed } from 'vue';

interface ChoiceItem {
  description?: string;
  label: string;
  value: string;
}

const props = withDefaults(
  defineProps<{
    columns?: 'auto' | 'three' | 'two';
    disabled?: boolean;
    items: ChoiceItem[];
  }>(),
  {
    columns: 'three',
    disabled: false,
  },
);

const modelValue = defineModel<string | undefined>({ default: undefined });

const activeItem = computed(() =>
  props.items.find((item) => item.value === modelValue.value),
);
</script>

<template>
  <div class="preference-choice" :class="{ 'is-disabled': disabled }">
    <div
      :class="`preference-choice__options preference-choice__options--${columns}`"
      role="radiogroup"
    >
      <button
        v-for="item in items"
        :key="item.value"
        :aria-checked="modelValue === item.value"
        :class="{ 'is-active': modelValue === item.value }"
        :disabled="disabled"
        class="preference-choice__option"
        role="radio"
        type="button"
        @click="modelValue = item.value"
      >
        <slot :active="modelValue === item.value" :item="item" name="option">
          <span class="preference-choice__label">{{ item.label }}</span>
          <span v-if="item.description" class="preference-choice__description">
            {{ item.description }}
          </span>
        </slot>
      </button>
    </div>
    <p v-if="activeItem?.description" class="preference-choice__hint">
      {{ activeItem.description }}
    </p>
  </div>
</template>

<style scoped>
.preference-choice {
  min-width: 0;
}

.preference-choice.is-disabled {
  opacity: 0.5;
}

.preference-choice__options {
  display: grid;
  gap: 0.5rem;
  width: 100%;
}

.preference-choice__options--auto {
  grid-template-columns: repeat(auto-fit, minmax(5.75rem, 1fr));
}

.preference-choice__options--two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.preference-choice__options--three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.preference-choice__option {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-block-size: 2.75rem;
  padding: 0.5rem 0.75rem;
  color: hsl(var(--muted-foreground));
  background: hsl(var(--background));
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius);
  transition:
    border-color 150ms ease,
    background-color 150ms ease,
    color 150ms ease;
}

.preference-choice__option:hover {
  color: hsl(var(--foreground));
  border-color: color-mix(in srgb, hsl(var(--primary)) 45%, hsl(var(--border)));
}

.preference-choice__option.is-active {
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 10%);
  border-color: hsl(var(--primary));
}

.preference-choice__label {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
}

.preference-choice__description {
  font-size: 0.6875rem;
  color: hsl(var(--muted-foreground));
}

.preference-choice__hint {
  margin-block-start: 0.5rem;
  font-size: 0.75rem;
  line-height: 1.25rem;
  color: hsl(var(--muted-foreground));
}

@media (max-width: 30rem) {
  .preference-choice__options--two,
  .preference-choice__options--three {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
