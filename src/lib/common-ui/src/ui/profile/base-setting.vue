<script setup lang="ts">
import type { Recordable } from '@panda/types';

import type { PandaFormSchema } from '@panda-core/form-ui';

import { computed, reactive } from 'vue';

import { $t } from '@panda/locales';

import { usePandaForm } from '@panda-core/form-ui';
import { PandaButton } from '@panda-core/shadcn-ui';

interface Props {
  formSchema?: PandaFormSchema[];
}

const props = withDefaults(defineProps<Props>(), {
  formSchema: () => [],
});

const emit = defineEmits<{
  submit: [Recordable<any>];
}>();

const [Form, formApi] = usePandaForm(
  reactive({
    commonConfig: {
      labelWidth: 96,
      // 所有表单项
      componentProps: {
        class: 'w-full',
      },
    },
    layout: 'responsive',
    schema: computed(() => props.formSchema),
    showDefaultActions: false,
  }),
);

async function handleSubmit() {
  const { valid } = await formApi.validate();
  const values = await formApi.getValues();
  if (valid) {
    emit('submit', values);
  }
}

defineExpose({
  getFormApi: () => formApi,
});
</script>
<template>
  <div
    class="mx-auto w-full max-w-3xl rounded-2xl border border-border/70 bg-background/80 p-5 shadow-sm sm:p-6"
    @keydown.enter.prevent="handleSubmit"
  >
    <Form />
    <div class="mt-6 flex justify-center border-t border-border/60 pt-5">
      <PandaButton type="submit" class="min-w-32" @click="handleSubmit">
        {{ $t('profile.updateBasicProfile') }}
      </PandaButton>
    </div>
  </div>
</template>
