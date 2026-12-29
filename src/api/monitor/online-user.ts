import { requestClient } from '#/api/request';

export namespace OnlineUserApi {
  export interface OnlineUser {
    userId?: number | string;
    sessionId: string;
    deviceId?: string;
    lastSeenAt?: string;
    expiresAt?: string;
    refreshExpiresAt?: string;
    username?: string;
    realName?: string;
    loginIp?: string;
    loginLocation?: string;
    browser?: string;
    os?: string;
    loginTime?: string;
    duration?: number;
    durationFormatted?: string;
  }

  export interface QueryParams {
    pageNo: number;
    pageSize: number;
    username?: string;
    realName?: string;
    loginIp?: string;
  }

  export interface PageResult {
    records: OnlineUser[];
    total: number;
  }

  export interface Stats {
    onlineUserCount: number;
    onlineTerminalCount: number;
    sampledAt: string;
  }
}

const baseUrl = '/monitor/online-session';

export function pageOnlineUsers(params: OnlineUserApi.QueryParams) {
  return requestClient.get<OnlineUserApi.PageResult>(`${baseUrl}/page`, {
    params,
  });
}

export function getOnlineUserStats() {
  return requestClient.get<OnlineUserApi.Stats>(`${baseUrl}/statistics`);
}

export function forceLogoutOnlineUser(sessionId: string) {
  return requestClient.post<boolean>(`${baseUrl}/revoke`, { sessionId });
}

/** Revoke every session belonging to this account. */
export function forceLogoutAllOnlineUserSessions(userId: number | string) {
  return requestClient.post<boolean>(`${baseUrl}/revoke-all`, { userId });
}
