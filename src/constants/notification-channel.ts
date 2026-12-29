import type { NotificationApi } from '#/api/notification';

import { $t } from '#/locales';

/**
 * 通知投递渠道（展示位置）元数据。
 *
 * 一条公告可同时占据多个投递面，因此这里维护的是一套「落点」定义：
 * 渠道码、图标、文案键与固定色。管理端表单、通知中心、横幅、登录弹窗
 * 共用同一份定义，保证任何地方看到的同一渠道都是同一种视觉身份。
 */

export interface DeliveryChannelMeta {
  code: NotificationApi.NotificationChannel;
  /** lucide 图标名 */
  icon: string;
  /** i18n 文案键 */
  labelKey: string;
  /** 渠道固定色：与主题变量解耦，保证在深色承载面上仍可辨识 */
  hex: string;
}

/** 声明顺序即醒目程度顺序：弹窗 > 公告栏（置顶/横幅留给用户端，管理端不再提供） */
export const DELIVERY_CHANNELS: DeliveryChannelMeta[] = [
  {
    code: 'POPUP',
    icon: 'lucide:app-window',
    labelKey: 'page.notification.channelPopup',
    hex: '#7A5AA8',
  },
  {
    code: 'BOARD',
    icon: 'lucide:layout-list',
    labelKey: 'page.notification.channelBoard',
    hex: '#3E6C8C',
  },
];

const DELIVERY_META = new Map(
  DELIVERY_CHANNELS.map((channel) => [channel.code, channel]),
);

function isChannelCode(
  value: string,
): value is NotificationApi.NotificationChannel {
  return DELIVERY_META.has(value as NotificationApi.NotificationChannel);
}

/**
 * 解析后端逗号分隔的渠道串为有序渠道码数组。
 * 空值或全非法时回落为仅公告栏，与后端 NotificationChannel.split 语义一致。
 */
export function parseDeliverChannels(
  stored?: string,
): NotificationApi.NotificationChannel[] {
  if (!stored) return ['BOARD'];
  const codes = new Set(
    stored
      .split(',')
      .map((item) => item.trim().toUpperCase())
      .filter((item) => isChannelCode(item)),
  );
  const ordered = DELIVERY_CHANNELS.map((channel) => channel.code).filter(
    (code) => codes.has(code),
  );
  return ordered.length > 0 ? ordered : ['BOARD'];
}

export function getDeliveryMeta(
  code: NotificationApi.NotificationChannel,
): DeliveryChannelMeta {
  const meta = DELIVERY_META.get(code);
  if (meta) {
    return meta;
  }
  // 兜底用字面量而非数组下标：渠道清单会随产品收敛，下标不可信
  return {
    code: 'BOARD',
    hex: '#3E6C8C',
    icon: 'lucide:layout-list',
    labelKey: 'page.notification.channelBoard',
  };
}

/** 管理端表单选项：公告栏恒选且不可取消，其余可多选 */
export function getDeliverChannelOptions() {
  return DELIVERY_CHANNELS.filter((channel) => channel.code !== 'BOARD').map(
    (channel) => ({
      label: $t(channel.labelKey),
      value: channel.code,
    }),
  );
}

/**
 * 把任一形态的渠道取值归一为逗号分隔串，供字形组件消费。
 * 管理端列表拿到的是数组，推送/列表面拿到的是原始串，这里统一收口。
 */
export function toChannelString(
  value?: NotificationApi.NotificationChannel[] | string,
): string {
  if (!value) return 'BOARD';
  return Array.isArray(value) ? value.join(',') : value;
}
