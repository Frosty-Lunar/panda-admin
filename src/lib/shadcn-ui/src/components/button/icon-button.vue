<script setup lang="ts">
import type { ButtonVariants } from '../../ui';
import type { PandaButtonProps } from './button';

import { computed, useSlots } from 'vue';

import { cn } from '@panda-core/shared/utils';

import { PandaTooltip } from '../tooltip';
import PandaButton from './button.vue';

interface Props extends PandaButtonProps {
  class?: any;
  disabled?: boolean;
  onClick?: ((e?: MouseEvent) => void)[] | ((e?: MouseEvent) => void);
  tooltip?: string;
  tooltipDelayDuration?: number;
  tooltipSide?: 'bottom' | 'left' | 'right' | 'top';
  variant?: ButtonVariants['variant'];
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  onClick: () => {},
  tooltipDelayDuration: 200,
  tooltipSide: 'bottom',
  variant: 'ghost',
});

const slots = useSlots();

const showTooltip = computed(() => !!slots.tooltip || !!props.tooltip);

function handleClick(e: MouseEvent) {
  if (Array.isArray(props.onClick)) {
    for (const fn of props.onClick) {
      fn?.(e);
    }
  } else {
    props.onClick?.(e);
  }
}
</script>

<template>
  <PandaButton
    v-if="!showTooltip"
    :class="cn('rounded-full', props.class)"
    :disabled="disabled"
    :variant="variant"
    size="icon"
    @click="handleClick"
  >
    <slot />
  </PandaButton>

  <PandaTooltip
    v-else
    :delay-duration="tooltipDelayDuration"
    :side="tooltipSide"
  >
    <template #trigger>
      <PandaButton
        :class="cn('rounded-full', props.class)"
        :disabled="disabled"
        :variant="variant"
        size="icon"
        @click="handleClick"
      >
        <slot />
      </PandaButton>
    </template>
    <slot v-if="slots.tooltip" name="tooltip" />
    <template v-else>
      {{ tooltip }}
    </template>
  </PandaTooltip>
</template>
