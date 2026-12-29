<script lang="ts" setup>
import type { SystemUserApi } from '#/api/system/user';

import { computed, ref } from 'vue';

import { usePandaDrawer } from '@panda/common-ui';

import {
  Avatar,
  AvatarFallback,
  Badge,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Input,
  Skeleton,
} from '@panda-core/shadcn-ui';

import { getUserRoleList } from '#/api/system/user';
import {
  CRUD_FORM_DRAWER_COMPACT_CLASS,
  StatusBadge,
} from '#/components/data-table';
import { $t } from '#/locales';

import { getRoleStatusText, getRoleTypeText } from '../data';

const loading = ref(false);
const roles = ref<SystemUserApi.UserRoleSummary[]>([]);
const keyword = ref('');

const userData = computed(() => drawerApi.getData());

const filteredRoles = computed(() => {
  const search = keyword.value.trim().toLowerCase();
  if (!search) return roles.value;
  return roles.value.filter((role) =>
    `${role.name} ${role.code}`.toLowerCase().includes(search),
  );
});

const userInitial = computed(() => {
  const name = userData.value?.realName || userData.value?.username || '?';
  return name.slice(0, 1).toUpperCase();
});

function onSearchInput(value: number | string) {
  keyword.value = String(value ?? '');
}

const [Drawer, drawerApi] = usePandaDrawer<SystemUserApi.User>({
  footer: false,
  showConfirmButton: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const data = drawerApi.getData();
    if (!data?.id) return;
    loading.value = true;
    keyword.value = '';
    try {
      roles.value = await getUserRoleList(data.id);
    } finally {
      loading.value = false;
    }
  },
});
</script>

<template>
  <Drawer
    :title="$t('page.system.user.viewRoles')"
    :class="CRUD_FORM_DRAWER_COMPACT_CLASS"
    :footer="false"
  >
    <div class="flex flex-col gap-3 pb-1">
      <!-- 用户身份带 -->
      <div
        class="flex items-center gap-2.5 rounded-md border border-border/65 bg-accent/55 px-3 py-2.5"
      >
        <Avatar class="size-8 shrink-0">
          <AvatarFallback
            class="bg-primary/12 text-sm font-semibold text-primary"
          >
            {{ userInitial }}
          </AvatarFallback>
        </Avatar>
        <div class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span class="truncate text-sm font-semibold text-foreground">
            {{ userData?.realName || userData?.username || '-' }}
          </span>
          <span class="truncate text-xs text-muted-foreground">
            {{ userData?.username }}
            <template v-if="userData?.mobile">
              · {{ userData.mobile }}</template>
          </span>
        </div>
        <span class="shrink-0 text-xs text-muted-foreground">
          {{
            $t('page.system.user.viewRolesCount', {
              count: filteredRoles.length,
            })
          }}
        </span>
      </div>

      <!-- 列表头 -->
      <div class="flex items-center gap-3">
        <Input
          :model-value="keyword"
          class="h-8 flex-1"
          :placeholder="$t('page.system.user.roleSearchPlaceholder')"
          @update:model-value="onSearchInput"
        />
      </div>

      <div
        v-if="loading"
        class="flex flex-col gap-2 rounded-md border border-border/65 p-3"
        aria-busy="true"
      >
        <div v-for="i in 3" :key="i" class="flex items-center py-1">
          <Skeleton class="h-2.5" :style="{ width: `${54 - i * 8}%` }" />
        </div>
      </div>

      <ul
        v-else-if="filteredRoles.length > 0"
        class="max-h-[min(46vh,420px)] divide-y divide-border/45 overflow-y-auto rounded-md border border-border/65"
      >
        <li
          v-for="role in filteredRoles"
          :key="role.id"
          class="flex items-center gap-2.5 px-3 py-2"
        >
          <span
            class="max-w-36 truncate text-[13px] font-medium text-foreground"
          >
            {{ role.name }}
          </span>
          <span
            class="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground"
          >
            {{ role.code }}
          </span>
          <Badge
            class="shrink-0 rounded-[calc(var(--radius)-2px)] border-border/50 bg-accent/80 px-1.5 text-[11px] font-normal text-muted-foreground"
            variant="outline"
          >
            {{ getRoleTypeText(role.type) }}
          </Badge>
          <StatusBadge
            class="shrink-0 text-[11px]"
            :tone="role.status === 0 ? 'success' : 'danger'"
          >
            {{ getRoleStatusText(role.status) }}
          </StatusBadge>
        </li>
      </ul>

      <Empty
        v-else
        class="min-h-32 flex-none rounded-md border border-border/65 py-8"
      >
        <EmptyHeader>
          <EmptyTitle class="text-sm">
            {{ $t('page.system.user.emptyRoleList') }}
          </EmptyTitle>
        </EmptyHeader>
      </Empty>
    </div>
  </Drawer>
</template>
