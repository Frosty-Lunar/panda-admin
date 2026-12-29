<script setup lang="ts">
import { usePandaDrawer } from '../../use-drawer';

interface TypedDrawerData {
  id: number;
  mode: 'edit' | 'view';
}

const [, drawerApi] = usePandaDrawer<TypedDrawerData | null>();

defineExpose({ drawerApi });
</script>

<template>
  <div />
</template>
