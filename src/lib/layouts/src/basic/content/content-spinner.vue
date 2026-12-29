<script lang="ts" setup>
import { PandaSpinner } from '@panda-core/shadcn-ui';

import { useContentSpinner } from './use-content-spinner';

defineOptions({ name: 'LayoutContentSpinner' });

const { spinning } = useContentSpinner();
</script>
<template>
  <PandaSpinner :spinning="spinning" />
</template>
