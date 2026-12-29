<script setup lang="ts">
import { usePandaModal } from '../../use-modal';

interface TypedModalData {
  id: number;
  mode: 'edit' | 'view';
}

const [, modalApi] = usePandaModal<TypedModalData | null>();

defineExpose({ modalApi });
</script>

<template>
  <div />
</template>
