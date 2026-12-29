<script lang="ts" setup>
import type { NotificationListItem, RowAccent } from '../data';

import { computed } from 'vue';

import { IconifyIcon } from '@panda/icons';

import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@panda-core/shadcn-ui';

import ChannelGlyph from '#/components/notification-channel/channel-glyph.vue';
import { $t } from '#/locales';

import {
  formatRelativeTime,
  getPriorityLabel,
  parseDeliverChannels,
  ROW_SPINE_CLASS,
  ROW_TILE_CLASS,
} from '../data';

interface Props {
  item: NotificationListItem;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  markRead: [item: NotificationListItem];
  remove: [item: NotificationListItem];
  view: [item: NotificationListItem];
}>();

/** 行强调色：紧急 > 已读 > 默认 */
const accent = computed<RowAccent>(() => {
  if (props.item.priority === 'URGENT' && !props.item.isRead) return 'urgent';
  if (props.item.isRead) return 'read';
  return 'default';
});

const spineClass = computed(() => {
  const base = 'nc-spine absolute top-3 bottom-3 left-1.5 w-[3px] rounded-full';
  const urgentPulse = accent.value === 'urgent' ? 'nc-spine-urgent' : '';
  return `${base} ${ROW_SPINE_CLASS[accent.value]} ${urgentPulse}`;
});

const tileClass = computed(() => `nc-tile ${ROW_TILE_CLASS[accent.value]}`);

/** 图标随强调语义切换：紧急告警，其余公告喇叭 */
const tileIcon = computed(() => {
  if (accent.value === 'urgent') return 'lucide:alert-triangle';
  return 'lucide:megaphone';
});

/** 紧急恒显红点,重要仅未读显示,普通不出点 */
const showPriorityDot = computed(
  () =>
    props.item.priority === 'URGENT' ||
    (props.item.priority === 'IMPORTANT' && !props.item.isRead),
);

/** 阅读要求=2（必读并回执）且尚未回执：行内提示，进入详情后确认 */
const needsReceipt = computed(
  () => props.item.readRequired === 2 && !props.item.receiptTime,
);

const titleClass = computed(() =>
  props.item.isRead
    ? 'truncate text-sm font-normal text-foreground/70'
    : 'truncate text-sm font-semibold text-foreground',
);

const timeText = computed(() => formatRelativeTime(props.item.date));

/** 单渠道（仅公告栏）时不必再画字形，只标注"多投递"的情况 */
const showChannels = computed(
  () => parseDeliverChannels(props.item.deliverChannels).length > 1,
);
</script>

<template>
  <div
    class="nc-row group relative flex cursor-pointer items-start py-3 pr-2 pl-5 transition-colors"
    :class="item.isRead ? '' : 'nc-row--unread'"
    @click="emit('view', item)"
  >
    <!-- 主色 spine:信号的颜色编码,紧急未读带一次脉冲 -->
    <div :class="spineClass" aria-hidden="true"></div>

    <!-- 图标瓷片：置顶用图钉，紧急用告警，其余用公告喇叭 -->
    <div :class="tileClass">
      <IconifyIcon :icon="tileIcon" class="nc-tile-icon" />
    </div>

    <!-- 主体 -->
    <div class="ml-3 min-w-0 flex-1">
      <div class="flex items-baseline gap-2">
        <span :class="titleClass" :title="item.title">
          {{ item.title }}
        </span>
        <span
          v-if="showPriorityDot"
          class="flex shrink-0 items-center gap-1 text-xs"
          :class="
            item.priority === 'URGENT'
              ? 'text-red-600 dark:text-red-400'
              : 'text-amber-600 dark:text-amber-400'
          "
        >
          <span
            class="inline-block size-1.5 rounded-full"
            :class="item.priority === 'URGENT' ? 'bg-red-500' : 'bg-amber-500'"
          ></span>
          {{ getPriorityLabel(item.priority) }}
        </span>
        <span
          v-if="needsReceipt"
          class="shrink-0 rounded border border-amber-500/30 bg-amber-500/10 px-1 py-px text-[10px] font-medium text-amber-700 dark:text-amber-400"
        >
          {{ $t('page.notification.receiptRequired') }}
        </span>
      </div>

      <p
        v-if="item.messagePreview"
        class="mt-1 line-clamp-1 text-xs leading-relaxed text-muted-foreground"
      >
        {{ item.messagePreview }}
      </p>

      <div v-if="showChannels" class="mt-1.5">
        <ChannelGlyph :channels="item.deliverChannels" />
      </div>
    </div>

    <!-- 时间列 -->
    <div class="ml-3 shrink-0 pt-0.5 text-right">
      <div
        class="font-mono text-xs tabular-nums"
        :class="item.isRead ? 'text-muted-foreground/60' : 'text-foreground/70'"
      >
        {{ timeText }}
      </div>
    </div>

    <!-- 操作：触屏（<md）常显，桌面 hover 渐显。查看由点击整行承担，只留两个动作 -->
    <div
      class="ml-2 flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity duration-150 focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100"
      @click.stop
    >
      <TooltipProvider :delay-duration="200">
        <Tooltip v-if="!item.isRead">
          <TooltipTrigger as-child>
            <Button
              :aria-label="$t('page.notification.markRead')"
              class="text-muted-foreground hover:text-foreground"
              size="icon-xs"
              variant="ghost"
              @click="emit('markRead', item)"
            >
              <IconifyIcon icon="lucide:check-check" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{{ $t('page.notification.markRead') }}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger as-child>
            <Button
              :aria-label="$t('page.notification.delete')"
              class="text-muted-foreground hover:text-destructive"
              size="icon-xs"
              variant="ghost"
              @click="emit('remove', item)"
            >
              <IconifyIcon icon="lucide:trash-2" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{{ $t('page.notification.delete') }}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  </div>
</template>

<style scoped>
.nc-row:hover {
  background: hsl(var(--accent) / 45%);
}

.nc-row--unread {
  background: hsl(var(--primary) / 4%);
}

.nc-row--unread:hover {
  background: hsl(var(--primary) / 7%);
}

.nc-row:focus-within {
  background: hsl(var(--accent) / 45%);
}

/* 图标瓷片：语义色 10% 底 + 同色图标 */
.nc-tile {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  margin-top: 0.125rem;
  border-radius: calc(var(--radius, 0.375rem) + 2px);
}

.nc-tile-icon {
  font-size: 1rem;
}

.nc-tile--primary {
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 10%);
}

.nc-tile--red {
  color: hsl(0deg 70% 52%);
  background: hsl(0deg 70% 52% / 10%);
}

.nc-tile--read {
  color: hsl(var(--muted-foreground) / 60%);
  background: hsl(var(--accent) / 70%);
}

/* 紧急未读 spine:两次短脉冲后静止,尊重 reduced-motion */
@keyframes nc-urgent-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.35;
  }
}

.nc-spine-urgent {
  animation: nc-urgent-pulse 1.1s ease-in-out 2;
}

@media (prefers-reduced-motion: reduce) {
  .nc-spine-urgent {
    animation: none;
  }

  .nc-row {
    transition: none;
  }
}
</style>
