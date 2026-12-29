<script setup lang="ts">
import type { CustomRenderType } from '../types';

import { useForwardExpose } from '@panda-core/composables';
import {
  FormLabel,
  PandaHelpTooltip,
  PandaRenderContent,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

interface Props {
  class?: string;
  colon?: boolean;
  help?: CustomRenderType;
  label?: CustomRenderType;
  required?: boolean;
}

const props = defineProps<Props>();

const { forwardRef } = useForwardExpose();
</script>

<template>
  <FormLabel :ref="forwardRef" :class="cn('flex items-center', props.class)">
    <span v-if="required" class="mr-0.5 text-destructive">*</span>
    <slot />
    <PandaHelpTooltip v-if="help" trigger-class="size-3.5 ml-1">
      <PandaRenderContent :content="help" />
    </PandaHelpTooltip>
    <slot name="extra" />
    <span v-if="colon && label" class="ml-0.5">:</span>
  </FormLabel>
</template>
