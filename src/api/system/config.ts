import { requestClient } from '#/api/request';

export namespace SystemConfigApi {
  export type Id = number | string;

  export interface Config {
    configId?: Id;
    configGroup?: string;
    configKey?: string;
    configValue?: string;
    description?: string;
    createTime?: string;
    updateTime?: string;
  }

  export interface QueryParams {
    pageNo: number;
    pageSize: number;
    configGroup?: string;
    configKey?: string;
    description?: string;
  }

  export interface ExportParams {
    configGroup?: string;
    configKey?: string;
    description?: string;
  }

  export interface PageResult {
    records: Config[];
    total: number;
  }
}

const configBase = '/config';

export function pageConfigs(params: SystemConfigApi.QueryParams) {
  return requestClient.post<SystemConfigApi.PageResult>(
    `${configBase}/page`,
    params,
  );
}

export function getConfig(id: SystemConfigApi.Id) {
  return requestClient.get<SystemConfigApi.Config>(`${configBase}/${id}`);
}

export function createConfig(data: SystemConfigApi.Config) {
  return requestClient.post<boolean>(configBase, data);
}

export function updateConfig(
  id: SystemConfigApi.Id,
  data: SystemConfigApi.Config,
) {
  return requestClient.put<boolean>(`${configBase}/${id}`, data);
}

export function deleteConfig(id: SystemConfigApi.Id) {
  return requestClient.delete<boolean>(`${configBase}/${id}`);
}

export function batchDeleteConfigs(ids: SystemConfigApi.Id[]) {
  return requestClient.delete<boolean>(`${configBase}/batch`, {
    data: { ids },
  });
}

export function exportConfigs(params: SystemConfigApi.ExportParams) {
  return requestClient.get<Blob>(`${configBase}/export`, {
    params,
    responseReturn: 'body',
    responseType: 'blob',
  });
}

export function listConfigGroups() {
  return requestClient.get<string[]>(`${configBase}/groups`);
}
