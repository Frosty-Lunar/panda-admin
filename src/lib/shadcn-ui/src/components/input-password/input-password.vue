<script setup lang="ts">
import { ref, useSlots } from 'vue';

import { Eye, EyeOff } from '@panda-core/icons';
import { cn } from '@panda-core/shared/utils';

import { Button, Input } from '../../ui';
import PasswordStrength from './password-strength.vue';

interface Props {
  class?: any;
  /**
   * 是否显示密码强度
   */
  passwordStrength?: boolean;
}

defineOptions({
  inheritAttrs: false,
});

const props = defineProps<Props>();

const modelValue = defineModel<string>();

const slots = useSlots();

const show = ref(false);
</script>

<template>
  <div class="relative w-full">
    <Input
      v-bind="$attrs"
      v-model="modelValue"
      :class="cn('pr-10', props.class)"
      :type="show ? 'text' : 'password'"
    />
    <template v-if="passwordStrength">
      <PasswordStrength :password="modelValue" />
      <p v-if="slots.strengthText" class="text-muted-foreground mt-1.5 text-xs">
        <slot name="strengthText" />
      </p>
    </template>
    <Button
      type="button"
      variant="ghost"
      size="icon"
      :aria-label="show ? 'Hide password' : 'Show password'"
      :aria-pressed="show"
      :class="{
        'top-3': !!passwordStrength,
        'top-1/2 -translate-y-1/2 items-center': !passwordStrength,
      }"
      class="text-foreground/60 hover:text-foreground absolute right-1 focus-visible:ring-primary/30"
      @click="show = !show"
    >
      <Eye v-if="show" />
      <EyeOff v-else />
    </Button>
  </div>
</template>
