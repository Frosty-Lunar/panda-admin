import type { SystemRoleApi } from '#/api/system/role';

import { requestClient } from '#/api/request';

export namespace SystemNotificationApi {
  export type Id = number | string;

  export type NotificationPriority = 'IMPORTANT' | 'NORMAL' | 'URGENT';
  export type NotificationTargetType = 'ALL' | 'ROLE' | 'USER';

  /** 展示渠道：管理端只用公告栏与登录弹窗两个落点（BOARD 恒包含） */
  export type NotificationChannel = 'BOARD' | 'POPUP';

  /** 发布范围规则段（对齐 Panis「添加规则」：一段段叠加，包含/排除） */
  export interface NotificationTargetRule {
    mode: 'EXCLUDE' | 'INCLUDE';
    targetType: 'ALL' | 'ROLE' | 'USER';
    ids?: number[];
  }

  export interface NotificationAttachment {
    name: string;
    size?: number;
    url: string;
  }

  export interface Notification {
    id?: Id;
    title?: string;
    /** 公告栏目（notification_category 字典值） */
    category?: string;
    /** 公告摘要（留空时后端从正文自动截取） */
    summary?: string;
    content?: string;
    priority?: NotificationPriority;
    targetType?: 'ALL' | 'ROLE' | 'RULES' | 'USER';
    targetIds?: Array<number | string>;
    /** 发布范围规则段（优先于 targetType/targetIds） */
    targetRules?: NotificationTargetRule[];
    link?: string;
    /** 状态：0=草稿，1=已发布，2=已撤回，3=未发布（定时等待），4=已过期 */
    status?: number;
    /** 展示渠道：一条公告可同时投递到多个位置；公告栏恒包含 */
    deliverChannels?: NotificationChannel[];
    /** 阅读要求：0=无要求，1=必读，2=必读并回执 */
    readRequired?: number;
    /** 发布提醒渠道：INAPP=站内信，EMAIL=邮件，SMS=短信；逗号分隔 */
    remindChannels?: string;
    /** 附件列表 */
    attachments?: NotificationAttachment[];
    /** 定时发布开始时间（yyyy-MM-dd HH:mm:ss） */
    publishTime?: string;
    /** 定时发布结束时间（yyyy-MM-dd HH:mm:ss）；到达后自动过期 */
    publishEndTime?: string;
    createTime?: string;
    updateTime?: string;
  }

  export interface AddParams {
    title: string;
    /** 公告栏目（notification_category 字典值） */
    category?: string;
    /** 公告摘要（留空时后端从正文自动截取） */
    summary?: string;
    content: string;
    priority: NotificationPriority;
    /** 旧参数（规则段优先）；传 targetRules 时可省略 */
    targetType?: NotificationTargetType;
    targetIds?: Array<number | string>;
    /** 发布范围规则段（一段段叠加，包含/排除） */
    targetRules?: NotificationTargetRule[];
    link?: string;
    /** 发布状态：0=草稿，1=立即发布，3=定时发布（未发布，到达开始时间自动发布） */
    status?: number;
    /** 定时发布开始时间（yyyy-MM-dd HH:mm:ss），status=3 时必填 */
    publishTime?: string;
    /** 定时发布结束时间（yyyy-MM-dd HH:mm:ss），status=3 时必填；到达后自动过期 */
    publishEndTime?: string;
    /** 展示渠道：多选投递面，公告栏恒包含 */
    deliverChannels?: NotificationChannel[];
    /** 阅读要求：0=无要求，1=必读，2=必读并回执 */
    readRequired?: number;
    /** 发布提醒渠道：INAPP=站内信，EMAIL=邮件，SMS=短信；逗号分隔 */
    remindChannels?: string;
    attachments?: NotificationAttachment[];
  }

  export interface UpdateParams extends Partial<AddParams> {
    status?: number;
  }

  export interface QueryParams {
    pageNo: number;
    pageSize: number;
    title?: string;
    category?: string;
    priority?: string;
    targetType?: string;
    status?: number;
    createTime?: string[];
    startCreateTime?: string;
    endCreateTime?: string;
  }

  export interface PageResult {
    records: Notification[];
    total: number;
  }

  /** 回执统计：audienceCount=应回执人数，receiptCount=已回执人数 */
  export interface ReceiptStats {
    notificationId: Id;
    readRequired?: number;
    audienceCount: number;
    receiptCount: number;
  }
}

const notificationBase = '/notification';

export function getNotificationPage(data: SystemNotificationApi.QueryParams) {
  return requestClient.post<SystemNotificationApi.PageResult>(
    `${notificationBase}/page`,
    data,
  );
}

export function getNotification(id: SystemNotificationApi.Id) {
  return requestClient.get<SystemNotificationApi.Notification>(
    `${notificationBase}/${id}`,
  );
}

export function addNotification(data: SystemNotificationApi.AddParams) {
  return requestClient.post<boolean>(notificationBase, data);
}

export function updateNotification(
  id: SystemNotificationApi.Id,
  data: SystemNotificationApi.UpdateParams,
) {
  return requestClient.put<boolean>(`${notificationBase}/${id}`, data);
}

export function updateNotificationStatus(
  id: SystemNotificationApi.Id,
  status: number,
) {
  return requestClient.put<boolean>(`${notificationBase}/${id}/status`, null, {
    params: { status },
  });
}

export function getNotificationTargetRoles() {
  return requestClient.get<SystemRoleApi.Role[]>(
    `${notificationBase}/target-roles`,
  );
}

/** 回执统计：应回执人数（按受众规则实时计算）与已回执人数 */
export function getNotificationReceiptStats(id: SystemNotificationApi.Id) {
  return requestClient.get<SystemNotificationApi.ReceiptStats>(
    `${notificationBase}/${id}/receipt-stats`,
  );
}

export function deleteNotification(id: SystemNotificationApi.Id) {
  return requestClient.delete<boolean>(`${notificationBase}/${id}`);
}
