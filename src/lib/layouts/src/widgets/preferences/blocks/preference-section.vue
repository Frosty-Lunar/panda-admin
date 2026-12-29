<script setup lang="ts">
/**
 * 偏好设置的一节：标题 + 一句说明 + 节内各行。
 * 对齐参考站（Panis）的分节写法，节与节之间用分隔线隔开。
 */
interface Props {
  /** 节标题 */
  title?: string;
  /** 节说明，一句话解释这一节管什么 */
  description?: string;
}

defineOptions({
  name: 'PreferenceSection',
});

withDefaults(defineProps<Props>(), {
  description: '',
  title: '',
});
</script>

<template>
  <section class="border-b border-border py-5 first:pt-1 last:border-b-0">
    <header v-if="title" class="mb-1 px-2">
      <h3 class="text-sm leading-6 font-semibold text-foreground">
        {{ title }}
      </h3>
      <p v-if="description" class="text-xs leading-5 text-muted-foreground">
        {{ description }}
      </p>
    </header>
    <div class="flex flex-col">
      <slot />
    </div>
  </section>
</template>
