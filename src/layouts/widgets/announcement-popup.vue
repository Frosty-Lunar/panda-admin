<script lang="ts" setup>
import type { NotificationApi } from '#/api/notification';

import { computed, onMounted, ref, watch } from 'vue';

import { IconifyIcon } from '@panda/icons';
import { useAccessStore } from '@panda/stores';

import {
  acknowledgeReceipt,
  getMyPopupNotifications,
  markAsRead,
} from '#/api/notification';
import ChannelGlyph from '#/components/notification-channel/channel-glyph.vue';
import { $t } from '#/locales';
import { sanitizeNotificationHtml } from '#/utils/notification-content';

const accessStore = useAccessStore();

const queue = ref<NotificationApi.NotificationItemVO[]>([]);
const current = computed(() => queue.value[0]);
const visible = computed(() => queue.value.length > 0);

/** 阅读要求：0=无要求，1=必读，2=必读并回执 */
const readRequired = computed(() => current.value?.readRequired ?? 0);
/** 必读及以上不允许点击遮罩/关闭按钮跳过，必须确认 */
const mustConfirm = computed(() => readRequired.value >= 1);
/** 回执级需额外提示"已记录你的确认" */
const receiptRequired = computed(() => readRequired.value === 2);

const safeHtml = computed(() =>
  sanitizeNotificationHtml(current.value?.message ?? ''),
);
const attachments = computed(() => current.value?.attachmentList ?? []);
const queueHint = computed(() =>
  queue.value.length > 1 ? `${1}/${queue.value.length}` : '',
);

function formatSize(size?: number) {
  if (!size || size <= 0) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(date?: string) {
  return date?.slice(0, 16) ?? '';
}

async function fetchPopups() {
  if (!accessStore.accessToken) return;
  try {
    const items = await getMyPopupNotifications({ limit: 5 });
    queue.value = items ?? [];
  } catch {
    // 弹窗拉取失败不打扰用户，等下次登录或刷新再试
  }
}

async function acknowledge() {
  const item = current.value;
  queue.value = queue.value.slice(1);
  if (!item) return;
  try {
    // 必读并回执（readRequired=2）必须写入回执时间，供管理端统计「应回执 / 已回执」
    await (item.readRequired === 2
      ? acknowledgeReceipt(item.id)
      : markAsRead(item.id));
  } catch {
    // 状态写入失败不影响关闭，服务端未读计数自愈
  }
}

function handleMaskClick() {
  if (mustConfirm.value) return;
  void acknowledge();
}

function handleClose() {
  if (mustConfirm.value) return;
  void acknowledge();
}

watch(
  () => accessStore.accessToken,
  () => {
    if (accessStore.accessToken) {
      void fetchPopups();
    } else {
      queue.value = [];
    }
  },
);

onMounted(() => {
  void fetchPopups();
});
</script>

<template>
  <Teleport to="body">
    <Transition name="announcement-popup">
      <div
        v-if="visible"
        class="fixed inset-0 z-[2200] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
        @click.self="handleMaskClick"
      >
        <div class="nc-circular" role="dialog" aria-modal="true">
          <!-- 红头线：公文纸的红头，与置顶带、顶部横幅共用同一语汇 -->
          <div class="nc-circular-rule" aria-hidden="true"></div>

          <button
            v-if="!mustConfirm"
            class="nc-circular-close"
            type="button"
            :aria-label="$t('page.notification.close')"
            @click="handleClose"
          >
            <IconifyIcon class="size-4" icon="lucide:x" />
          </button>

          <!-- 报头：渠道 + 时间 + 队列位置 -->
          <header class="nc-circular-head">
            <div class="nc-circular-meta">
              <ChannelGlyph :channels="current?.deliverChannels" size="sm" />
              <span class="nc-circular-dot" aria-hidden="true"></span>
              <span class="nc-circular-date">{{
                formatDate(current?.date)
              }}</span>
              <span v-if="queueHint" class="nc-circular-queue">
                {{ queueHint }}
              </span>
            </div>

            <!-- 全站唯一的衬线标题：公文质感的克制尝试，只出现在这里 -->
            <h3 class="nc-circular-title">{{ current?.title }}</h3>
          </header>

          <!-- 正文：内容由管理员维护、走后端富文本入口，并已通过 sanitizeNotificationHtml 白名单清洗 -->
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div
            class="announcement-popup-content nc-circular-body"
            v-html="safeHtml"
          ></div>

          <div v-if="attachments.length" class="nc-circular-attachments">
            <p class="nc-circular-attach-label">
              {{ $t('page.system.notification.popupAttachments') }}
            </p>
            <a
              v-for="attachment in attachments"
              :key="attachment.url"
              class="nc-circular-attach"
              :href="attachment.url"
              rel="noopener noreferrer"
              target="_blank"
            >
              <IconifyIcon
                class="size-3.5 shrink-0 text-muted-foreground"
                icon="lucide:paperclip"
              />
              <span class="min-w-0 flex-1 truncate">{{ attachment.name }}</span>
              <span v-if="attachment.size" class="nc-circular-attach-size">
                {{ formatSize(attachment.size) }}
              </span>
              <IconifyIcon
                class="size-3.5 shrink-0 text-muted-foreground"
                icon="lucide:download"
              />
            </a>
          </div>

          <footer class="nc-circular-foot">
            <button
              class="nc-circular-confirm"
              type="button"
              @click="acknowledge"
            >
              {{ $t('page.system.notification.popupConfirm') }}
            </button>
            <p v-if="receiptRequired" class="nc-circular-hint">
              {{ $t('page.system.notification.readReceiptHint') }}
            </p>
            <p v-else-if="mustConfirm" class="nc-circular-hint">
              {{ $t('page.system.notification.readMustHint') }}
            </p>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* 公文卡：小圆角、细边框、左侧红头竖边——比通用弹窗更"像一份文件" */
.nc-circular {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 35rem;
  max-height: min(86vh, 44rem);
  overflow: hidden;
  background: hsl(var(--background));
  border: 1px solid hsl(var(--border) / 70%);
  border-radius: 6px;
  box-shadow:
    0 24px 60px -24px rgb(0 0 0 / 45%),
    0 2px 0 rgb(255 255 255 / 60%) inset;
}

.nc-circular-rule {
  height: 3px;
  background: #a3221c;
}

.nc-circular-close {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 4px;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.nc-circular-close:hover {
  color: hsl(var(--foreground));
  background: hsl(var(--accent));
}

.nc-circular-close:focus-visible {
  outline: 2px solid hsl(var(--primary) / 55%);
  outline-offset: 1px;
}

.nc-circular-head {
  flex: none;
  padding: 1.125rem 1.5rem 0.875rem;
}

.nc-circular-meta {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  padding-right: 1.75rem;
}

.nc-circular-dot {
  width: 3px;
  height: 3px;
  background: hsl(var(--border));
  border-radius: 999px;
}

.nc-circular-date {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  color: hsl(var(--muted-foreground));
}

.nc-circular-queue {
  margin-left: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  color: hsl(var(--muted-foreground) / 80%);
}

/* 衬线标题：宋体栈，字号克制，行高放松，模拟纸质公告的排印 */
.nc-circular-title {
  margin: 0.5rem 0 0;
  font-family:
    'Songti SC', STSong, 'Source Han Serif SC', 'Noto Serif SC', SimSun, serif;
  font-size: 1.375rem;
  font-weight: 600;
  line-height: 1.5;
  color: hsl(var(--foreground));
  letter-spacing: 0.01em;
  text-wrap: balance;
  overflow-wrap: break-word;
}

.nc-circular-body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 0.875rem 1.5rem 1.125rem;
  margin: 0;
  overflow-y: auto;
  font-size: 0.875rem;
  line-height: 1.85;
  color: hsl(var(--foreground) / 88%);
  border-top: 1px solid hsl(var(--border) / 60%);
}

.nc-circular-attachments {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 0.375rem;
  padding: 0.5rem 1.5rem 0.75rem;
  border-top: 1px dashed hsl(var(--border) / 80%);
}

.nc-circular-attach-label {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  color: hsl(var(--muted-foreground));
  text-transform: uppercase;
  letter-spacing: 0.12em;
}

.nc-circular-attach {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  padding: 0.375rem 0.5rem;
  font-size: 0.8125rem;
  color: hsl(var(--foreground) / 85%);
  text-decoration: none;
  background: hsl(var(--accent) / 45%);
  border: 1px solid hsl(var(--border) / 60%);
  border-radius: 4px;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.nc-circular-attach:hover {
  background: hsl(var(--accent) / 80%);
  border-color: hsl(var(--primary) / 35%);
}

.nc-circular-attach-size {
  flex: none;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.6875rem;
  color: hsl(var(--muted-foreground));
}

.nc-circular-foot {
  flex: none;
  padding: 0.875rem 1.5rem 1.125rem;
  border-top: 1px solid hsl(var(--border) / 60%);
}

.nc-circular-confirm {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 2.25rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: hsl(var(--primary-foreground));
  cursor: pointer;
  background: hsl(var(--primary));
  border: 0;
  border-radius: 4px;
  transition: opacity 0.15s ease;
}

.nc-circular-confirm:hover {
  opacity: 0.9;
}

.nc-circular-confirm:focus-visible {
  outline: 2px solid hsl(var(--primary) / 55%);
  outline-offset: 2px;
}

.nc-circular-hint {
  margin: 0.5rem 0 0;
  font-size: 0.6875rem;
  color: hsl(var(--muted-foreground));
  text-align: center;
}

.announcement-popup-enter-active,
.announcement-popup-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.announcement-popup-enter-from,
.announcement-popup-leave-to {
  opacity: 0;
  transform: scale(0.985) translateY(6px);
}

.announcement-popup-content :deep(p) {
  margin: 0.35rem 0;
}

.announcement-popup-content :deep(a) {
  color: hsl(var(--primary));
  text-decoration: underline;
}

.announcement-popup-content :deep(img) {
  max-width: 100%;
  border-radius: 4px;
}

@media (prefers-reduced-motion: reduce) {
  .announcement-popup-enter-active,
  .announcement-popup-leave-active {
    transition: none;
  }
}
</style>
