<script setup lang="ts">
import type { ProfileTab, Props } from './types';

import { computed, ref } from 'vue';

import { $t } from '@panda/locales';

import { preferences } from '@panda-core/preferences';
import {
  Card,
  PandaAvatar,
  PandaIcon,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@panda-core/shadcn-ui';

import { Page } from '../../components';
import AvatarCropper from './avatar-cropper.vue';

defineOptions({ name: 'ProfileUI' });

const props = withDefaults(defineProps<Props>(), {
  title: 'Profile',
  tabs: () => [],
});

const emit = defineEmits<{ avatarChange: [blob: Blob] }>();
const tabsValue = defineModel<string>('modelValue');
const avatarCropperOpen = ref(false);

const roleSummary = computed(() => {
  const roles = props.userInfo?.roles ?? [];
  if (roles.length === 0) return '-';
  if (roles.length === 1) return roles[0] ?? '-';
  return $t('profile.roleSummary', { count: roles.length });
});

const profileDetails = computed(() => [
  {
    icon: 'lucide:mail',
    label: $t('profile.email'),
    value: props.userInfo?.email || '-',
  },
  {
    icon: 'lucide:phone',
    label: $t('profile.mobile'),
    value: props.userInfo?.mobile || '-',
  },
  {
    icon: 'lucide:map-pin',
    label: $t('profile.contactAddress'),
    value: props.userInfo?.contactAddress || '-',
  },
  {
    icon: 'lucide:badge-check',
    label: $t('profile.role'),
    value: roleSummary.value,
  },
  {
    icon: 'lucide:fingerprint',
    label: $t('profile.accountId'),
    value: props.userInfo?.userId || '-',
  },
]);

function getTabIcon(tab?: ProfileTab) {
  if (tab?.icon) return tab.icon;
  return tab?.value === 'password'
    ? 'lucide:shield-check'
    : 'lucide:user-round';
}
</script>

<template>
  <Page
    auto-content-height
    content-class="!h-auto !overflow-visible lg:!h-[var(--panda-content-height)] lg:!overflow-hidden"
  >
    <AvatarCropper
      v-model:open="avatarCropperOpen"
      @change="emit('avatarChange', $event)"
    />
    <div
      class="profile-surface mx-auto w-full max-w-[1480px] p-3 sm:p-4 lg:h-full lg:p-6"
    >
      <div
        class="profile-grid grid min-w-0 gap-5 lg:grid-cols-[320px_minmax(0,1fr)]"
      >
        <aside class="profile-sidebar flex min-w-0 flex-col gap-5">
          <Card
            class="profile-identity-card min-w-0 gap-0 overflow-hidden border-border/70 bg-background py-0 shadow-sm"
          >
            <div
              class="profile-cover relative h-32 shrink-0 border-b border-border/50"
            >
              <div
                class="absolute -right-10 -top-16 size-48 rounded-full bg-primary/20 blur-3xl"
              ></div>
              <div
                class="absolute bottom-3 left-5 text-xs font-semibold uppercase tracking-[0.2em] text-primary/80"
              >
                {{ $t('profile.accountBadge') }}
              </div>
              <button
                type="button"
                class="group absolute -bottom-12 left-5 z-10 flex size-24 cursor-pointer items-center justify-center rounded-full border-4 border-background bg-muted shadow-lg outline-none transition-colors duration-200 hover:border-primary/30 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                :aria-label="$t('profile.changeAvatar')"
                @click="avatarCropperOpen = true"
              >
                <PandaAvatar
                  :src="props.userInfo?.avatar ?? preferences.app.defaultAvatar"
                  class="size-20 rounded-full"
                />
                <span
                  class="absolute flex size-20 items-center justify-center rounded-full bg-foreground/60 text-xs font-medium text-background opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {{ $t('profile.changeAvatar') }}
                </span>
              </button>
            </div>
            <div class="profile-identity-body px-5 pb-5 pt-16">
              <div class="min-w-0">
                <h1 class="truncate text-xl font-semibold text-foreground">
                  {{
                    props.userInfo?.realName || props.userInfo?.username || '-'
                  }}
                </h1>
                <p class="mt-1 truncate text-sm text-muted-foreground">
                  @{{ props.userInfo?.username || '-' }}
                </p>
                <p
                  class="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted-foreground"
                >
                  {{
                    props.userInfo?.introduction ||
                    $t('profile.introductionEmpty')
                  }}
                </p>
              </div>

              <dl class="mt-5 space-y-1 border-t border-border/70 pt-4">
                <div
                  v-for="item in profileDetails"
                  :key="item.label"
                  class="grid min-w-0 grid-cols-[24px_76px_minmax(0,1fr)] items-start gap-2 rounded-lg px-1 py-2"
                >
                  <PandaIcon
                    :icon="item.icon"
                    class="mt-0.5 size-4 text-primary"
                  />
                  <dt class="text-xs text-muted-foreground">
                    {{ item.label }}
                  </dt>
                  <dd
                    class="break-words text-right text-sm font-medium text-foreground"
                  >
                    {{ item.value }}
                  </dd>
                </div>
              </dl>
            </div>
          </Card>

          <Card
            v-if="props.tabs.length"
            class="profile-navigation-card min-w-0 shrink-0 gap-0 border-border/70 bg-background p-2 shadow-sm"
          >
            <Tabs
              v-model="tabsValue"
              orientation="vertical"
              class="hidden lg:block"
            >
              <TabsList
                class="grid h-auto w-full grid-cols-1 gap-1 bg-transparent p-0"
              >
                <TabsTrigger
                  v-for="tab in props.tabs"
                  :key="tab.value"
                  :value="tab.value"
                  class="min-h-11 justify-start gap-3 rounded-xl px-4"
                >
                  <PandaIcon :icon="getTabIcon(tab)" class="size-4" />
                  {{ tab.label }}
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Tabs
              v-model="tabsValue"
              orientation="horizontal"
              class="lg:hidden"
            >
              <TabsList
                class="flex h-auto w-full justify-start gap-1 overflow-x-auto bg-transparent p-0 pb-1"
              >
                <TabsTrigger
                  v-for="tab in props.tabs"
                  :key="tab.value"
                  :value="tab.value"
                  class="min-h-11 shrink-0 gap-2 rounded-xl px-4"
                >
                  <PandaIcon :icon="getTabIcon(tab)" class="size-4" />
                  {{ tab.label }}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </Card>
        </aside>

        <div class="profile-content min-w-0">
          <slot name="content" />
        </div>
      </div>
    </div>
  </Page>
</template>

<style scoped>
.profile-surface {
  background: radial-gradient(
    circle at 8% 0%,
    hsl(var(--primary) / 9%),
    transparent 28%
  );
}

.profile-cover {
  background: linear-gradient(
    135deg,
    hsl(var(--primary) / 24%),
    hsl(var(--muted) / 72%) 55%,
    hsl(var(--background))
  );
}

@media (min-width: 1024px) {
  .profile-grid {
    height: 100%;
    min-height: 0;
    max-height: 800px;
  }

  .profile-sidebar,
  .profile-content {
    height: 100%;
    min-height: 0;
  }

  .profile-identity-card {
    display: flex;
    flex: 1 1 0%;
    flex-direction: column;
    min-height: 0;
  }

  .profile-identity-body {
    flex: 1 1 0%;
    min-height: 0;
    overflow-y: auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .profile-surface *,
  .profile-surface *::before,
  .profile-surface *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
