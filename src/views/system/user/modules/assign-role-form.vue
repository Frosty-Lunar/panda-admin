<script lang="ts" setup>
import type { SystemRoleApi } from '#/api/system/role';
import type { SystemUserApi } from '#/api/system/user';

import { computed, ref } from 'vue';

import { usePandaDrawer } from '@panda/common-ui';
import { X } from '@panda/icons';

import {
  Avatar,
  AvatarFallback,
  Badge,
  Checkbox,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Input,
  message,
  Skeleton,
} from '@panda-core/shadcn-ui';

import {
  getAssignableRoles,
  getUserRoleList,
  updateUserRoles,
} from '#/api/system/user';
import {
  CRUD_FORM_DRAWER_COMPACT_CLASS,
  StatusBadge,
} from '#/components/data-table';
import { $t } from '#/locales';

import { getRoleStatusText, getRoleTypeText } from '../data';

const emit = defineEmits<{ success: [] }>();

const loadingRoles = ref(false);
const userData = computed(() => drawerApi.getData());
const roles = ref<SystemRoleApi.Role[]>([]);
const selectedRoleIds = ref<string[]>([]);
const search = ref('');

const selectedIdSet = computed(() => new Set(selectedRoleIds.value));

const selectedRoles = computed(() =>
  roles.value.filter((role) => selectedIdSet.value.has(String(role.id))),
);

const filteredRoles = computed(() => {
  const keyword = search.value.trim().toLowerCase();
  if (!keyword) return roles.value;
  return roles.value.filter((role) =>
    `${role.name} ${role.code}`.toLowerCase().includes(keyword),
  );
});

const userInitial = computed(() => {
  const name = userData.value?.realName || userData.value?.username || '?';
  return name.slice(0, 1).toUpperCase();
});

function isSelected(role: SystemRoleApi.Role) {
  return selectedIdSet.value.has(String(role.id));
}

function toggleRole(role: SystemRoleApi.Role) {
  const id = String(role.id);
  selectedRoleIds.value = isSelected(role)
    ? selectedRoleIds.value.filter((item) => item !== id)
    : [...selectedRoleIds.value, id];
}

function onSearchInput(value: number | string) {
  search.value = String(value ?? '');
}

const [Drawer, drawerApi] = usePandaDrawer<SystemUserApi.User>({
  async onConfirm() {
    drawerApi.lock();
    try {
      const data = drawerApi.getData();
      if (!data?.id) return;
      await updateUserRoles(data.id, selectedRoleIds.value);
      await drawerApi.close();
      emit('success');
      message.success($t('page.system.user.assignRoleSuccess'));
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const data = drawerApi.getData();
    if (!data?.id) return;
    loadingRoles.value = true;
    search.value = '';
    try {
      const [allRoles, userRoles] = await Promise.all([
        getAssignableRoles(),
        getUserRoleList(data.id),
      ]);
      roles.value = allRoles;
      const assignableRoleIds = new Set(
        allRoles.map((role) => String(role.id)),
      );
      selectedRoleIds.value = userRoles
        .map((role) => String(role.id))
        .filter((roleId) => assignableRoleIds.has(roleId));
    } finally {
      loadingRoles.value = false;
    }
  },
});
</script>

<template>
  <Drawer
    :title="$t('page.system.user.assignRole')"
    :class="CRUD_FORM_DRAWER_COMPACT_CLASS"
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
        <span class="shrink-0 text-xs tabular-nums text-muted-foreground">
          <b class="text-base font-semibold text-primary">{{
            selectedRoleIds.length
          }}</b>
          <span>/ {{ roles.length }}</span>
        </span>
      </div>

      <!-- 已选角色芯片带 -->
      <div
        class="flex flex-col gap-2 rounded-md border border-border/65 px-3 py-2.5"
      >
        <span class="text-xs text-muted-foreground">
          {{ $t('page.system.user.selectedRoles') }} ·
          {{ selectedRoleIds.length }}
        </span>
        <div v-if="selectedRoles.length > 0" class="flex flex-wrap gap-1.5">
          <Badge
            v-for="role in selectedRoles"
            :key="role.id"
            class="cursor-pointer gap-1 rounded-full border-primary/25 bg-primary/8 px-2 py-0.5 text-xs text-foreground hover:bg-primary/15"
            variant="outline"
            @click="toggleRole(role)"
          >
            <span>{{ role.name }}</span>
            <X class="size-3 text-primary opacity-60" />
          </Badge>
        </div>
        <span v-else class="text-xs text-muted-foreground/80">
          {{ $t('page.system.user.noRole') }}
        </span>
      </div>

      <!-- 角色清单 -->
      <div class="mt-1 flex items-center gap-3">
        <span class="shrink-0 text-xs tabular-nums text-muted-foreground">
          {{ $t('page.system.user.availableRoles') }} ·
          {{ filteredRoles.length }}
        </span>
        <Input
          :model-value="search"
          class="ml-auto h-8 flex-1"
          :placeholder="$t('page.system.user.roleSearchPlaceholder')"
          @update:model-value="onSearchInput"
        />
      </div>

      <div
        v-if="loadingRoles"
        class="flex flex-col gap-2 rounded-md border border-border/65 p-3"
        aria-busy="true"
      >
        <div v-for="i in 4" :key="i" class="flex items-center gap-2.5 py-1">
          <Skeleton class="size-4 shrink-0 rounded-full" />
          <Skeleton class="h-2.5" :style="{ width: `${56 - i * 8}%` }" />
        </div>
      </div>

      <ul
        v-else-if="filteredRoles.length > 0"
        class="max-h-[min(46vh,420px)] divide-y divide-border/45 overflow-y-auto rounded-md border border-border/65"
      >
        <li
          v-for="role in filteredRoles"
          :key="role.id"
          class="flex cursor-pointer items-center gap-2.5 px-3 py-2 transition-colors hover:bg-accent/70"
          :class="isSelected(role) && 'bg-primary/8 hover:bg-primary/12'"
          @click="toggleRole(role)"
        >
          <Checkbox
            :model-value="isSelected(role)"
            class="pointer-events-none shrink-0"
          />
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
