<script setup lang="ts">
import { $t } from '@panda/locales';

import { ToggleGroup, ToggleGroupItem } from '@panda-core/shadcn-ui';

import SwitchItem from '../switch-item.vue';

defineOptions({
  name: 'PreferenceAnimation',
});

const transitionProgress = defineModel<boolean>('transitionProgress', {
  // 默认值
  default: false,
});
const transitionName = defineModel<string | undefined>('transitionName', {
  default: undefined,
});
const transitionEnable = defineModel<boolean>('transitionEnable');
const transitionLoading = defineModel<boolean>('transitionLoading');

const transitionPreset = ['fade', 'fade-slide', 'fade-up', 'fade-down'];
</script>

<template>
  <SwitchItem v-model="transitionProgress">
    {{ $t('preferences.animation.progress') }}
  </SwitchItem>
  <SwitchItem v-model="transitionLoading">
    {{ $t('preferences.animation.loading') }}
  </SwitchItem>
  <SwitchItem v-model="transitionEnable">
    {{ $t('preferences.animation.transition') }}
  </SwitchItem>
  <ToggleGroup
    v-if="transitionEnable"
    v-model="transitionName"
    class="preference-animation-grid mt-3 mb-2 px-2"
    size="sm"
    type="single"
    variant="outline"
  >
    <ToggleGroupItem
      v-for="item in transitionPreset"
      :key="item"
      :value="item"
      class="preference-animation-option h-auto p-2 data-[state=on]:border-primary data-[state=on]:bg-primary/10"
    >
      <div
        :class="`${item}-slow`"
        class="h-10 w-full rounded-md bg-primary"
      ></div>
    </ToggleGroupItem>
  </ToggleGroup>
</template>

<style scoped>
.preference-animation-grid {
  display: grid !important;
  grid-template-columns: repeat(auto-fit, minmax(4.5rem, 1fr));
  gap: 0.75rem;
  align-items: stretch;
  inline-size: 100%;
}

.preference-animation-option {
  inline-size: 100%;
}

@container (max-width: 24rem) {
  .preference-animation-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
