<script lang="ts" setup>
import type { PandaSelectValue } from '../select';

import { onMounted, ref, watch } from 'vue';

import { Spinner } from '../../ui';
import { PandaSelect } from '../select';

interface Props {
  /** 拉取选项的接口，返回原始记录数组 */
  api?: () => Promise<any[]>;
  /** 记录里作为显示文字的字段 */
  labelField?: string;
  /** 记录里作为值的字段 */
  valueField?: string;
  placeholder?: string;
  allowClear?: boolean;
  class?: any;
  disabled?: boolean;
  /** 值为数字时转换，默认按原始类型 */
  numberValue?: boolean;
  /** 是否在挂载时立即请求 */
  immediate?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  labelField: 'label',
  valueField: 'value',
  placeholder: '请选择',
  allowClear: false,
  disabled: false,
  numberValue: false,
  immediate: true,
});

const modelValue = defineModel<PandaSelectValue | undefined>();

const options = ref<Array<{ label: string; value: PandaSelectValue }>>([]);
const loading = ref(false);

async function load() {
  if (!props.api) {
    return;
  }
  loading.value = true;
  try {
    const records = (await props.api()) ?? [];
    options.value = records.map((record) => ({
      label: String(record?.[props.labelField] ?? ''),
      value: props.numberValue
        ? Number(record?.[props.valueField])
        : record?.[props.valueField],
    }));
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  if (props.immediate) {
    void load();
  }
});

watch(
  () => props.api,
  () => {
    if (props.immediate) {
      void load();
    }
  },
);

defineExpose({ load });
</script>

<template>
  <div class="relative w-full">
    <PandaSelect
      v-model="modelValue"
      :allow-clear="allowClear"
      :class="props.class"
      :disabled="disabled || loading"
      :options="options"
      :placeholder="loading ? '加载中…' : placeholder"
    />
    <Spinner
      v-if="loading"
      class="pointer-events-none absolute top-1/2 right-7 size-3.5 -translate-y-1/2 text-muted-foreground"
    />
  </div>
</template>
