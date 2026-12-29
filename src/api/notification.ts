import { requestClient } from '#/api/request';

export namespace NotificationApi {
  export type Id = number;

  export type NotificationPriority = 'IMPORTANT' | 'NORMAL' | 'URGENT';

  /** 展示渠道：管理端只用公告栏与登录弹窗两个落点 */
  export type NotificationChannel = 'BOARD' | 'POPUP';

  export interface NotificationAttachment {
    name: string;
    size?: number;
    url: string;
  }

  export interface NotificationItemVO {
    id: Id;
    title: string;
    message: string;
    priority: NotificationPriority;
    link?: string;
    isRead: boolean;
    readTime?: string;
    /** 回执确认时间；null=未回执（阅读要求=2 时有效） */
    receiptTime?: string;
    date: string;
    /** 阅读要求：1=必读，2=必读并回执 */
    readRequired?: number;
    /** 展示渠道，逗号分隔（BOARD,PINNED…）；由前端拆分为数组消费 */
    deliverChannels?: string;
    /** 公告摘要；置顶区与横幅使用该字段而非全文 */
    summary?: string;
    /** 附件列表（登录弹窗公告携带） */
    attachmentList?: NotificationAttachment[];
  }

  export interface ListParams {
    onlyUnread?: boolean;
    limit?: number;
  }

  export interface PageParams {
    pageNo: number;
    pageSize: number;
    priority?: NotificationPriority;
    /** 已读状态：true=已读 false=未读 undefined=全部 */
    isRead?: boolean;
    /** 展示渠道筛选：按投递面收窄列表 */
    channel?: NotificationChannel;
  }

  export interface PageResult {
    records: NotificationItemVO[];
    total: number;
  }

  export interface UnreadCountResult {
    count: number;
  }

  export interface StatsResult {
    unreadCount: number;
  }
}

/**
 * System notification inbox; requestClient supplies the /system API prefix.
 */
const baseUrl = '/notification/my';

export function getMyNotifications(params?: NotificationApi.ListParams) {
  return requestClient.get<NotificationApi.NotificationItemVO[]>(
    `${baseUrl}/list`,
    { params },
  );
}

export function pageMyNotifications(params: NotificationApi.PageParams) {
  return requestClient.post<NotificationApi.PageResult>(
    `${baseUrl}/page`,
    params,
  );
}

export function getMyStats() {
  return requestClient.get<NotificationApi.StatsResult>(`${baseUrl}/stats`);
}

/** 登录弹窗公告：投递渠道含 POPUP 且当前用户未读 */
export function getMyPopupNotifications(params?: { limit?: number }) {
  return requestClient.get<NotificationApi.NotificationItemVO[]>(
    `${baseUrl}/popups`,
    { params },
  );
}

export function markAsRead(id: NotificationApi.Id) {
  return requestClient.post<boolean>(`${baseUrl}/${id}/read`);
}

/** 必读并回执（readRequired=2）的公告：写入已读时间与回执时间 */
export function acknowledgeReceipt(id: NotificationApi.Id) {
  return requestClient.post<boolean>(`${baseUrl}/${id}/receipt`);
}

export function markAllAsRead() {
  return requestClient.post<boolean>(`${baseUrl}/read-all`);
}

export function removeNotification(id: NotificationApi.Id) {
  return requestClient.post<boolean>(`${baseUrl}/${id}/remove`);
}

export function clearAllNotifications() {
  return requestClient.post<boolean>(`${baseUrl}/clear`);
}
