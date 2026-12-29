import { requestClient } from '#/api/request';

export namespace ApiLogApi {
  export type Id = number | string;

  export interface ApiLog {
    id?: Id;
    traceId?: string;
    userId?: number;
    username?: string;
    realName?: string;
    apiName?: string;
    apiDescription?: string;
    requestMethod?: string;
    requestUrl?: string;
    clientIp?: string;
    browser?: string;
    os?: string;
    startTime?: string;
    endTime?: string;
    duration?: number;
    success?: number;
    errorMessage?: string;
    responseStatus?: number;
  }

  export interface ApiLogDetail extends ApiLog {
    requestParams?: string;
    requestBody?: string;
    requestHeaders?: string;
    responseBody?: string;
    responseHeaders?: string;
    userAgent?: string;
  }

  export interface QueryParams {
    pageNo: number;
    pageSize: number;
    traceId?: string;
    userId?: number;
    username?: string;
    apiName?: string;
    requestMethod?: string;
    requestUrl?: string;
    clientIp?: string;
    success?: boolean;
    startTimeBegin?: string;
    startTimeEnd?: string;
    durationMin?: number;
    durationMax?: number;
  }

  export interface PageResult {
    records: ApiLog[];
    total: number;
  }

  export interface ExportParams {
    traceId?: string;
    username?: string;
    apiName?: string;
    requestMethod?: string;
    requestUrl?: string;
    clientIp?: string;
    success?: boolean;
    startTimeBegin?: string;
    startTimeEnd?: string;
    durationMin?: number;
    durationMax?: number;
  }

  export interface Stats {
    totalCount: number;
    successCount: number;
    failCount: number;
    avgDuration: number;
    todayCount: number;
    todaySuccessRate: number;
  }
}

const baseUrl = '/monitor/api-log';

export function pageApiLogs(params: ApiLogApi.QueryParams) {
  return requestClient.get<ApiLogApi.PageResult>(`${baseUrl}/page`, { params });
}

export function getApiLogDetail(id: ApiLogApi.Id) {
  return requestClient.get<ApiLogApi.ApiLogDetail>(`${baseUrl}/detail/${id}`);
}

export function deleteApiLog(id: ApiLogApi.Id) {
  return requestClient.delete<boolean>(`${baseUrl}/delete/${id}`);
}

export function deleteApiLogs(ids: ApiLogApi.Id[]) {
  return requestClient.delete<boolean>(`${baseUrl}/deleteBatch`, {
    data: { ids },
  });
}

export function clearApiLogs() {
  return requestClient.delete<boolean>(`${baseUrl}/clear`);
}

export function cleanExpiredApiLogs(days: number = 30) {
  return requestClient.post<number>(`${baseUrl}/cleanExpired`, undefined, {
    params: { days },
  });
}

export function exportApiLogs(params: ApiLogApi.ExportParams) {
  return requestClient.get<Blob>(`${baseUrl}/export`, {
    params,
    responseType: 'blob',
    responseReturn: 'body',
  });
}

export function getApiLogStats() {
  return requestClient.get<ApiLogApi.Stats>(`${baseUrl}/stats`);
}
