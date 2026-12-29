import type { NotificationApi } from '#/api/notification';

import dayjs from 'dayjs';

import { getDictLabel } from '#/composables/useDict';
import { NOTIFICATION_DICT_TYPE } from '#/constants/notification-dict';
import { $t } from '#/locales';

/**
 * 通知中心共享配置：投递渠道、优先级颜色与文案映射。
 * 集中维护，避免页面与子组件中各自重复。
 */

/** 列表项在原 VO 基础上携带纯文本预览与时间戳，避免列表渲染原始 HTML */
export interface NotificationListItem
  extends NotificationApi.NotificationItemVO {
  messagePreview: string;
  /** 原始时间戳（毫秒），用于相对时间计算 */
  timestamp: number;
}

/** 行强调色：紧急 / 默认（主色）/ 已读（中性） */
export type RowAccent = 'default' | 'read' | 'urgent';

/** 行强调色 -> spine 背景类（tailwind 显式枚举，避免被清除） */
export const ROW_SPINE_CLASS: Record<RowAccent, string> = {
  default: 'bg-primary',
  read: 'bg-border/70',
  urgent: 'bg-red-500',
};

/** 行强调色 -> 图标瓷片修饰类 */
export const ROW_TILE_CLASS: Record<RowAccent, string> = {
  default: 'nc-tile--primary',
  read: 'nc-tile--read',
  urgent: 'nc-tile--red',
};

// ==================== 投递渠道（展示位置） ====================

/**
 * 投递渠道的元数据与解析统一维护在 constants/notification-channel.ts，
 * 这里仅做再导出，避免页面与组件各自维护一套落点定义。
 */
export {
  DELIVERY_CHANNELS,
  getDeliveryMeta,
  parseDeliverChannels,
} from '#/constants/notification-channel';

export function getPriorityLabel(
  priority: NotificationApi.NotificationPriority,
): string {
  return getDictLabel(NOTIFICATION_DICT_TYPE.PRIORITY, priority);
}

// ==================== 展示格式化 ====================

/** 后端时间既可能是毫秒时间戳字符串，也可能是 ISO 串 */
function parseTime(value?: string): null | number {
  if (!value) return null;
  const asNumber = Number(value);
  const parsed = Number.isNaN(asNumber) ? dayjs(value) : dayjs(asNumber);
  return parsed.isValid() ? parsed.valueOf() : null;
}

export function formatDateTime(value?: string): string {
  const ts = parseTime(value);
  return ts === null ? (value ?? '') : dayjs(ts).format('YYYY-MM-DD HH:mm:ss');
}

/** 剥离富文本标签，得到列表用的纯文本预览 */
export function buildPreview(message?: string): string {
  if (!message) return '';
  return message
    .replaceAll(/<[^>]*>/g, '')
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll(/\s+/g, ' ')
    .trim();
}

/** VO -> 列表项：统一时间格式并预计算纯文本预览与时间戳 */
export function toListItem(
  item: NotificationApi.NotificationItemVO,
): NotificationListItem {
  return {
    ...item,
    date: formatDateTime(item.date),
    messagePreview: buildPreview(item.summary || item.message),
    readTime: formatDateTime(item.readTime),
    timestamp: parseTime(item.date) ?? 0,
  };
}

/** 相对时间：刚刚 / n 分钟前 / n 小时前 / 月-日 时:分 / 年-月-日 */
export function formatRelativeTime(value?: string): string {
  const ts = parseTime(value);
  if (ts === null) return value ?? '';
  const diffMin = Math.floor((Date.now() - ts) / 60_000);
  if (diffMin < 1) return $t('page.notification.relativeJustNow');
  if (diffMin < 60)
    return $t('page.notification.relativeMinutes', { n: diffMin });
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) {
    return $t('page.notification.relativeHours', { n: diffHour });
  }
  const target = dayjs(ts);
  return target.year() === dayjs().year()
    ? target.format('MM-DD HH:mm')
    : target.format('YYYY-MM-DD');
}
