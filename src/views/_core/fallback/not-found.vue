<script lang="ts" setup>
import { computed } from 'vue';

import { Fallback } from '@panda/common-ui';
import { preferences } from '@panda/preferences';
import { useAccessStore, useUserStore } from '@panda/stores';

import { findFirstMenuPath } from '#/router/resolve-home-path';

defineOptions({ name: 'Fallback404Demo' });

const userStore = useUserStore();
const accessStore = useAccessStore();

/** 返回首页：服务端 homePath → 菜单首叶 → 兜底，绝不写死 /dashboard */
const homePath = computed(
  () =>
    userStore.userInfo?.homePath ||
    findFirstMenuPath(accessStore.accessMenus) ||
    preferences.app.defaultHomePath,
);
</script>

<template>
  <Fallback status="404" :home-path="homePath" />
</template>
