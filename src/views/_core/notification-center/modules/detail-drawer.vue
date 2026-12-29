<script lang="ts" setup>
import type { NotificationListItem } from '../data';

import { computed } from 'vue';

import { IconifyIcon } from '@panda/icons';

import {
  Button,
  ScrollArea,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetTitle,
  VisuallyHidden,
} from '@panda-core/shadcn-ui';

import ChannelGlyph from '#/components/notification-channel/channel-glyph.vue';
import { $t } from '#/locales';
import { sanitizeNotificationHtml } from '#/utils/notification-content';
import { resolveNotificationLink } from '#/utils/notification-link';

import { formatDateTime, getPriorityLabel } from '../data';

interface Props {
  visible: boolean;
  detail: NotificationListItem | null;
}

interface Emits {
  (e: 'update:visible', value: boolean): void;
  (e: 'openLink', link: string): void;
  (e: 'acknowledge', item: NotificationListItem): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

/** 公告统一以主色为主视觉 */
const accentColor = 'hsl(var(--primary))';

const typeIcon = 'lucide:megaphone';

const sanitizedMessage = computed(() =>
  sanitizeNotificationHtml(props.detail?.message ?? ''),
);
const canOpenLink = computed(() =>
  Boolean(resolveNotificationLink(props.detail?.link)),
);

/** 阅读要求=2（必读并回执）且尚未回执 */
const needsReceipt = computed(
  () => props.detail?.readRequired === 2 && !props.detail?.receiptTime,
);

/** 与抽屉的 v-model 打通：关闭动画结束前保持内容可读，避免闪空 */
const open = computed({
  get: () => props.visible,
  set: (value: boolean) => emit('update:visible', value),
});

function handleClose() {
  open.value = false;
}

function handleOpenLink() {
  if (props.detail?.link) {
    emit('openLink', props.detail.link);
  }
}

function handleAcknowledge() {
  if (props.detail) {
    emit('acknowledge', props.detail);
  }
}

/** 抽屉 Header 背景：主色 7% 淡染 */
const headerStyle = computed(() => ({
  background: `color-mix(in srgb, ${accentColor} 7%, transparent)`,
}));
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent
      class="flex w-full flex-col gap-0 p-0 sm:max-w-[600px]"
      side="right"
    >
      <!-- 视觉上无标题栏，但 a11y 需要标题与描述 -->
      <VisuallyHidden as-child>
        <div>
          <SheetTitle>{{ detail?.title ?? $t('page.notification.detailContent') }}</SheetTitle>
          <SheetDescription>{{ $t('page.notification.detailContent') }}</SheetDescription>
        </div>
      </VisuallyHidden>

      <ScrollArea class="min-h-0 flex-1">
        <template v-if="detail">
          <!-- Header:类型 spine + 图标 + 标题 + 元信息行 -->
          <div class="relative px-6 py-5" :style="headerStyle">
            <div
              :style="{ backgroundColor: accentColor }"
              class="absolute inset-y-0 left-0 w-[3px]"
              aria-hidden="true"
            ></div>
            <div class="flex items-start gap-4">
              <div
                class="flex size-12 shrink-0 items-center justify-center rounded-xl"
                :style="{
                  backgroundColor: `color-mix(in srgb, ${accentColor} 13%, transparent)`,
                  color: accentColor,
                }"
              >
                <IconifyIcon :icon="typeIcon" class="text-2xl" />
              </div>
              <div class="min-w-0 flex-1">
                <h2
                  class="m-0 break-words text-xl leading-snug font-semibold text-foreground"
                >
                  {{ detail.title }}
                </h2>
                <div
                  class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"
                >
                  <span
                    class="flex items-center gap-1"
                    :class="
                      detail.priority === 'URGENT'
                        ? 'text-red-600 dark:text-red-400'
                        : detail.priority === 'IMPORTANT'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-muted-foreground'
                    "
                  >
                    <span
                      v-if="detail.priority !== 'NORMAL'"
                      class="inline-block size-1.5 rounded-full"
                      :class="
                        detail.priority === 'URGENT'
                          ? 'bg-red-500'
                          : 'bg-amber-500'
                      "
                    ></span>
                    {{ getPriorityLabel(detail.priority) }}
                  </span>
                  <span
                    v-if="!detail.isRead"
                    class="rounded-full bg-primary px-2 py-0.5 font-medium text-primary-foreground"
                  >
                    {{ $t('page.notification.readStatusUnread') }}
                  </span>
                </div>
                <div class="mt-2.5 flex items-center gap-2">
                  <span class="nc-drawer-channel-label">
                    {{ $t('page.notification.detailChannels') }}
                  </span>
                  <ChannelGlyph :channels="detail.deliverChannels" size="md" />
                </div>
              </div>
            </div>
          </div>

          <!-- 元信息:紧凑单行,mono 时间 -->
          <div class="border-t border-border/60 px-6 py-4 text-sm">
            <div class="flex items-center justify-between gap-3">
              <span class="text-muted-foreground">
                {{ $t('page.notification.detailCreatedAt') }}
              </span>
              <span class="font-mono text-xs tabular-nums text-foreground/80">
                {{ detail.date || '-' }}
              </span>
            </div>
            <div
              v-if="detail.isRead && detail.readTime"
              class="mt-1.5 flex items-center justify-between gap-3"
            >
              <span class="text-muted-foreground">
                {{ $t('page.notification.detailReadAt') }}
              </span>
              <span class="font-mono text-xs tabular-nums text-foreground/80">
                {{ detail.readTime }}
              </span>
            </div>
            <div
              v-if="detail.receiptTime"
              class="mt-1.5 flex items-center justify-between gap-3"
            >
              <span class="flex items-center gap-1 text-muted-foreground">
                <IconifyIcon
                  icon="lucide:check-circle-2"
                  class="text-xs text-emerald-500"
                />
                {{ $t('page.notification.receiptConfirmed') }}
              </span>
              <span class="font-mono text-xs tabular-nums text-foreground/80">
                {{ formatDateTime(detail.receiptTime) }}
              </span>
            </div>
          </div>

          <!-- 正文区:内容即主角,不再包边框盒子 -->
          <div class="border-t border-border/60 px-6 pt-4 pb-8">
            <div class="mb-3 text-xs tracking-wider text-muted-foreground/70">
              {{ $t('page.notification.detailContent') }}
            </div>
            <!-- admin 端通知内容由管理员维护、走后端富文本入口，视为可信源 -->
            <!-- 内容已通过 sanitizeNotificationHtml 白名单清洗。 -->
            <!-- eslint-disable-next-line vue/no-v-html -->
            <div class="nc-detail-content" v-html="sanitizedMessage"></div>

            <div v-if="detail.link" class="mt-4 flex items-center gap-2 text-xs">
              <IconifyIcon icon="lucide:link" class="text-muted-foreground" />
              <span class="truncate text-muted-foreground">
                {{ $t('page.notification.detailLink') }}: {{ detail.link }}
              </span>
            </div>
          </div>
        </template>
      </ScrollArea>

      <SheetFooter
        class="flex-row items-center justify-end gap-2 border-t border-border/60 p-4"
      >
        <Button variant="outline" @click="handleClose">
          {{ $t('page.notification.close') }}
        </Button>
        <Button
          v-if="canOpenLink"
          :variant="needsReceipt ? 'outline' : 'default'"
          @click="handleOpenLink"
        >
          <IconifyIcon icon="lucide:external-link" />
          {{ $t('page.notification.detailGoLink') }}
        </Button>
        <Button v-if="needsReceipt" @click="handleAcknowledge">
          <IconifyIcon icon="lucide:check-check" />
          {{ $t('page.notification.receiptConfirm') }}
        </Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>

<style scoped>
.nc-drawer-channel-label {
  font-size: 0.6875rem;
  font-weight: 600;
  color: hsl(var(--muted-foreground));
  text-transform: uppercase;
  letter-spacing: 0.14em;
}

.nc-detail-content {
  font-size: 15px;
  line-height: 1.8;
  color: hsl(var(--foreground));
  overflow-wrap: break-word;
}

.nc-detail-content :deep(p) {
  margin: 0 0 0.6em;
}

.nc-detail-content :deep(a) {
  color: var(--primary);
  text-decoration: underline;
}

.nc-detail-content :deep(h1),
.nc-detail-content :deep(h2),
.nc-detail-content :deep(h3) {
  margin: 0.8em 0 0.4em;
  font-weight: 600;
}

.nc-detail-content :deep(ul),
.nc-detail-content :deep(ol) {
  padding-left: 1.5em;
  margin: 0.5em 0;
}

.nc-detail-content :deep(img) {
  max-width: 100%;
  border-radius: 0.5rem;
}
</style>
