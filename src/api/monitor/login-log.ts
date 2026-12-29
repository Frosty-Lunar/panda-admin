import { requestClient } from '#/api/request';

export namespace LoginLogApi {
  export type Id = number | string;

  export interface LoginLog {
    id?: Id;
    userId?: number;
    username?: string;
    realName?: string;
    loginIp?: string;
    loginLocation?: string;
    browser?: string;
    os?: string;
    loginType?: number;
    loginStatus?: number;
    loginMessage?: string;
    loginTime?: string;
    logoutTime?: string;
    duration?: number;
    durationFormatted?: string;
    online?: boolean;
  }

  export interface QueryParams {
    pageNo: number;
    pageSize: number;
    username?: string;
    realName?: string;
    loginIp?: string;
    loginStatus?: number;
    loginType?: number;
    loginStartTime?: string;
    loginEndTime?: string;
  }

  export interface PageResult {
    records: LoginLog[];
    total: number;
  }

  export interface ExportParams {
    username?: string;
    realName?: string;
    loginIp?: string;
    loginStatus?: number;
    loginType?: number;
    loginStartTime?: string;
    loginEndTime?: string;
  }
}

const baseUrl = '/monitor/login-log';

export function pageLoginLogs(params: LoginLogApi.QueryParams) {
  return requestClient.get<LoginLogApi.PageResult>(`${baseUrl}/page`, {
    params,
  });
}

export function getLoginLog(id: LoginLogApi.Id) {
  return requestClient.get<LoginLogApi.LoginLog>(`${baseUrl}/${id}`);
}

export function deleteLoginLog(id: LoginLogApi.Id) {
  return requestClient.delete<boolean>(`${baseUrl}/${id}`);
}

export function deleteLoginLogs(ids: LoginLogApi.Id[]) {
  return requestClient.delete<boolean>(`${baseUrl}/batch`, { data: { ids } });
}

export function exportLoginLogs(params: LoginLogApi.ExportParams) {
  return requestClient.get<Blob>(`${baseUrl}/export`, {
    params,
    responseType: 'blob',
    responseReturn: 'body',
  });
}
