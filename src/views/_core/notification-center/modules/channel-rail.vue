<script lang="ts" setup>
import type { NotificationApi } from '#/api/notification';

import { computed } from 'vue';

import { IconifyIcon } from '@panda/icons';

import { $t } from '#/locales';

import { DELIVERY_CHANNELS, getDeliveryMeta } from '../data';

interface Props {
  activePriority?: 'all' | NotificationApi.NotificationPriority;
  /** 投递位置筛选；all 表示不限投递面 */
  activeDelivery?: 'all' | NotificationApi.NotificationChannel;
  disabled?: boolean;
  unreadCount: number;
}

interface Emits {
  (
    e: 'priorityChange',
    value: 'all' | NotificationApi.NotificationPriority,
  ): void;
  (
    e: 'deliveryChange',
    value: 'all' | NotificationApi.NotificationChannel,
  ): void;
  (e: 'markAllRead'): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

type PriorityFilter = 'all' | NotificationApi.NotificationPriority;

/** 投递位置竖排导航：图标守住渠道身份色，选中态用主色小脊线 */
const deliveryOptions = computed(() => [
  {
    icon: 'lucide:layers',
    label: $t('page.notification.deliveryAll'),
    value: 'all' as const,
    hex: undefined as string | undefined,
  },
  ...DELIVERY_CHANNELS.map((channel) => ({
    icon: channel.icon,
    label: $t(channel.labelKey),
    value: channel.code,
    hex: channel.hex as string | undefined,
  })),
]);

const priorityChips = computed(
  () =>
    [
      { label: $t('page.notification.channelAll'), value: 'all' },
      { label: $t('page.notification.priorityUrgent'), value: 'URGENT' },
      { label: $t('page.notification.priorityImportant'), value: 'IMPORTANT' },
      { label: $t('page.notification.priorityNormal'), value: 'NORMAL' },
    ] as Array<{ label: string; value: PriorityFilter }>,
);

const boardMeta = getDeliveryMeta('BOARD');
const popupMeta = getDeliveryMeta('POPUP');
</script>

<template>
  <nav :aria-label="$t('page.notification.title')" class="rail">
    <p class="rail-stat">
      {{ $t('page.notification.unreadTotal', { n: unreadCount }) }}
    </p>

    <!-- 投递位置：竖排导航，和收件卡同处一条桌面，不再是一块独立卡片 -->
    <div class="rail-section">
      <p class="rail-label">{{ $t('page.notification.railDelivery') }}</p>
      <ul class="rail-list">
        <li v-for="option in deliveryOptions" :key="option.value">
          <button
            class="rail-item"
            :class="{ 'rail-item--active': activeDelivery === option.value }"
            type="button"
            @click="emit('deliveryChange', option.value)"
          >
            <IconifyIcon
              :icon="option.icon"
              class="rail-item-icon"
              :style="
                activeDelivery === option.value && option.hex
                  ? { color: option.hex }
                  : undefined
              "
            />
            <span class="rail-item-label">{{ option.label }}</span>
            <IconifyIcon
              v-if="activeDelivery === option.value"
              class="rail-item-check"
              icon="lucide:check"
            />
          </button>
        </li>
      </ul>
    </div>

    <!-- 优先级：四个档位，胶囊横排 -->
    <div class="rail-section">
      <p class="rail-label">{{ $t('page.notification.railPriority') }}</p>
      <div class="rail-chips">
        <button
          v-for="chip in priorityChips"
          :key="chip.value"
          class="rail-chip"
          :class="{ 'rail-chip--active': activePriority === chip.value }"
          type="button"
          @click="emit('priorityChange', chip.value)"
        >
          {{ chip.label }}
        </button>
      </div>
    </div>

    <!-- 渠道小注：解释两个落点何时出现，锚在抽屉底部吸收剩余高度 -->
    <div class="rail-legend" role="note">
      <p class="rail-label">{{ $t('page.notification.railLegendTitle') }}</p>
      <div class="rail-legend-item">
        <span
          class="rail-legend-dot"
          :style="{ background: boardMeta.hex }"
        ></span>
        <p class="rail-legend-text">
          <span class="rail-legend-name">{{ $t(boardMeta.labelKey) }}</span>
          {{ $t('page.notification.railLegendBoard') }}
        </p>
      </div>
      <div class="rail-legend-item">
        <span
          class="rail-legend-dot"
          :style="{ background: popupMeta.hex }"
        ></span>
        <p class="rail-legend-text">
          <span class="rail-legend-name">{{ $t(popupMeta.labelKey) }}</span>
          {{ $t('page.notification.railLegendPopup') }}
        </p>
      </div>
    </div>

    <div class="rail-foot">
      <button
        class="rail-mark-all"
        type="button"
        :disabled="disabled"
        @click="emit('markAllRead')"
      >
        {{ $t('page.notification.markAllRead') }}
      </button>
    </div>
  </nav>
</template>

<style scoped>
.rail {
  display: flex;
  flex-direction: column;
  gap: 1.125rem;
  height: 100%;
  padding: 0.875rem 0.625rem 0.75rem;
}

.rail-stat {
  padding: 0 0.375rem 0.75rem;
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: hsl(var(--foreground) / 82%);
  border-bottom: 1px solid hsl(var(--border) / 55%);
}

.rail-section {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.rail-label {
  padding: 0 0.375rem;
  margin: 0;
  font-size: 0.6875rem;
  color: hsl(var(--muted-foreground) / 85%);
  letter-spacing: 0.06em;
}

/* ── 投递位置：竖排导航行 ── */
.rail-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.rail-item {
  position: relative;
  display: flex;
  gap: 0.5rem;
  align-items: center;
  width: 100%;
  height: 1.75rem;
  padding: 0 0.5rem;
  font-size: 0.75rem;
  color: hsl(var(--muted-foreground));
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 5px;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.rail-item:hover {
  color: hsl(var(--foreground));
  background: hsl(var(--accent) / 55%);
}

.rail-item:focus-visible {
  outline: 2px solid hsl(var(--primary) / 50%);
  outline-offset: -2px;
}

.rail-item--active {
  font-weight: 500;
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 8%);
}

/* 选中脊线：与收件列表的 spine 同一语汇，只是更细 */
.rail-item--active::before {
  position: absolute;
  top: 0.375rem;
  bottom: 0.375rem;
  left: 0;
  width: 2px;
  content: '';
  background: hsl(var(--primary));
  border-radius: 999px;
}

.rail-item--active:hover {
  background: hsl(var(--primary) / 12%);
}

.rail-item-icon {
  flex: none;
  font-size: 0.8125rem;
}

.rail-item-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rail-item-check {
  flex: none;
  font-size: 0.75rem;
  color: hsl(var(--primary));
}

/* ── 优先级胶囊 ── */
.rail-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0 0.125rem;
}

.rail-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 1.5rem;
  padding: 0 0.5rem;
  font-size: 0.75rem;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  background: transparent;
  border: 1px solid hsl(var(--border) / 70%);
  border-radius: 999px;
  transition:
    color 0.15s ease,
    background-color 0.15s ease,
    border-color 0.15s ease;
}

.rail-chip:hover {
  color: hsl(var(--foreground));
  border-color: hsl(var(--primary) / 30%);
}

.rail-chip:focus-visible {
  outline: 2px solid hsl(var(--primary) / 50%);
  outline-offset: 1px;
}

.rail-chip--active {
  font-weight: 500;
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 10%);
  border-color: hsl(var(--primary) / 40%);
}

/* ── 渠道小注：锚在抽屉底部 ── */
.rail-legend {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.75rem 0.375rem 0;
  margin-top: auto;
  border-top: 1px solid hsl(var(--border) / 50%);
}

.rail-legend-item {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
}

.rail-legend-dot {
  flex: none;
  width: 5px;
  height: 5px;
  margin-top: 0.3125rem;
  border-radius: 999px;
}

.rail-legend-text {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.5;
  color: hsl(var(--muted-foreground) / 90%);
}

.rail-legend-name {
  margin-right: 0.25rem;
  font-weight: 500;
  color: hsl(var(--foreground) / 72%);
}

/* ── 批量操作：钉在栏底 ── */
.rail-foot {
  padding-top: 0.75rem;
  border-top: 1px solid hsl(var(--border) / 55%);
}

.rail-mark-all {
  width: 100%;
  height: 1.75rem;
  font-size: 0.75rem;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 5px;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.rail-mark-all:not(:disabled):hover {
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 8%);
}

.rail-mark-all:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.rail-mark-all:focus-visible {
  outline: 2px solid hsl(var(--primary) / 50%);
  outline-offset: 1px;
}

@media (prefers-reduced-motion: reduce) {
  .rail-item,
  .rail-chip,
  .rail-mark-all {
    transition: none;
  }
}
</style>
