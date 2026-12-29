<script lang="ts" setup>
import { computed, provide, toRef } from "vue"

import { FORM_FIELD_INJECTION_KEY } from "./injectionKeys"

/**
 * 轻量字段上下文。
 *
 * 本项目校验统一由 TanStack Form 承担，不需要 vee-validate 运行期依赖。
 * 该组件只负责把字段名与校验状态通过 provide 传给 FormItem / FormLabel /
 * FormControl / FormMessage，保持 shadcn-vue 原有使用方式。
 */
defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<{
  dirty?: boolean
  error?: unknown
  name?: string
  touched?: boolean
  valid?: boolean
}>(), {
  dirty: false,
  error: undefined,
  name: "",
  touched: false,
  valid: true,
})

const errorMessage = computed(() => {
  const { error } = props
  if (!error) return undefined
  return typeof error === "string" ? error : String(error)
})

provide(FORM_FIELD_INJECTION_KEY, {
  dirty: toRef(props, "dirty"),
  error: errorMessage,
  name: toRef(props, "name"),
  touched: toRef(props, "touched"),
  valid: toRef(props, "valid"),
})
</script>

<template>
  <slot />
</template>
