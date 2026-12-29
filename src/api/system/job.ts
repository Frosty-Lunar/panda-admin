import { requestClient } from '#/api/request';

export namespace SystemJobApi {
  export type Id = number | string;

  export interface Job {
    id?: Id;
    jobName?: string;
    jobGroup?: string;
    handlerGroup?: string;
    handlerName?: string;
    handlerClassName?: string;
    handlerDescription?: string;
    jobParams?: string;
    cronExpression?: string;
    misfirePolicy?: number;
    concurrent?: number;
    status?: number;
    lastRunTime?: string;
    nextRunTime?: string;
    remark?: string;
    createTime?: string;
    updateTime?: string;
  }

  export interface Handler {
    handlerGroup: string;
    handlerName: string;
    handlerClassName: string;
    handlerDescription: string;
  }

  export interface QueryParams {
    pageNo: number;
    pageSize: number;
    jobName?: string;
    jobGroup?: string;
    handlerName?: string;
    status?: number;
  }

  export interface Log {
    id?: Id;
    jobId?: Id;
    jobName?: string;
    jobGroup?: string;
    handlerName?: string;
    jobParams?: string;
    status?: number;
    /** 触发类型：0=计划调度，1=手动立即执行 */
    triggerType?: number;
    startTime?: string;
    endTime?: string;
    durationMs?: number;
    errorMessage?: string;
    createTime?: string;
  }

  export interface LogQueryParams {
    pageNo: number;
    pageSize: number;
    jobId?: Id;
    jobName?: string;
    handlerName?: string;
    status?: number;
    triggerType?: number;
  }

  export interface CronPreview {
    valid: boolean;
    nextFireTimes: string[];
  }

  export interface PageResult<T> {
    records: T[];
    total: number;
  }
}

const jobBase = '/job';

export function pageSystemJobs(params: SystemJobApi.QueryParams) {
  return requestClient.post<SystemJobApi.PageResult<SystemJobApi.Job>>(
    `${jobBase}/page`,
    params,
  );
}

export function getSystemJob(id: SystemJobApi.Id) {
  return requestClient.get<SystemJobApi.Job>(`${jobBase}/${id}`);
}

export function createSystemJob(data: SystemJobApi.Job) {
  return requestClient.post<boolean>(jobBase, data);
}

export function updateSystemJob(id: SystemJobApi.Id, data: SystemJobApi.Job) {
  return requestClient.put<boolean>(`${jobBase}/${id}`, data);
}

export function deleteSystemJob(id: SystemJobApi.Id) {
  return requestClient.delete<boolean>(`${jobBase}/${id}`);
}

export function pauseSystemJob(id: SystemJobApi.Id) {
  return requestClient.post<boolean>(`${jobBase}/${id}/pause`);
}

export function resumeSystemJob(id: SystemJobApi.Id) {
  return requestClient.post<boolean>(`${jobBase}/${id}/resume`);
}

export function runSystemJob(id: SystemJobApi.Id) {
  return requestClient.post<boolean>(`${jobBase}/${id}/run`);
}

export function listSystemJobHandlers() {
  return requestClient.get<SystemJobApi.Handler[]>(`${jobBase}/handlers`);
}

/**
 * 预览 Cron 表达式的未来触发时间（服务端计算，不落库）。
 */
export function previewCron(cronExpression: string) {
  return requestClient.get<SystemJobApi.CronPreview>(
    `${jobBase}/cron/preview`,
    { params: { cronExpression } },
  );
}

export function pageSystemJobLogs(params: SystemJobApi.LogQueryParams) {
  return requestClient.post<SystemJobApi.PageResult<SystemJobApi.Log>>(
    `${jobBase}/log/page`,
    params,
  );
}

export function cleanSystemJobLogs(jobId: SystemJobApi.Id) {
  return requestClient.delete<boolean>(`${jobBase}/log/clean`, {
    params: { jobId },
  });
}
