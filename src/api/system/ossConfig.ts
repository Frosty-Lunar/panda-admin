import { requestClient } from '#/api/request';

export namespace SystemStorageConfigApi {
  export type Id = number | string;
  export type StorageStatus = 0 | 1;
  export type HealthStatus = 0 | 1 | 2;
  export type StorageType = 'LOCAL_FILESYSTEM' | 'S3_COMPATIBLE';

  export interface StorageConfig {
    id?: Id;
    name?: string;
    storageType?: StorageType;
    endpoint?: null | string;
    region?: null | string;
    accessKeyId?: null | string;
    bucketName?: null | string;
    pathPrefix?: null | string;
    publicBaseUrl?: null | string;
    pathStyleAccessEnabled?: boolean | null;
    status?: StorageStatus;
    healthStatus?: HealthStatus;
    active?: boolean;
    localRootConfigured?: boolean;
    lastCheckTime?: null | string;
    lastSuccessTime?: null | string;
    lastFailureTime?: null | string;
    failureCount?: null | number;
    lastErrorMessage?: null | string;
    secretConfigured?: boolean;
    remark?: null | string;
    createTime?: string;
    updateTime?: string;
  }

  export interface FormValues extends StorageConfig {
    accessKeySecret?: string;
    localRootPath?: string;
  }

  export interface QueryParams {
    pageNo: number;
    pageSize: number;
    name?: string;
    status?: StorageStatus;
    healthStatus?: HealthStatus;
    storageType?: StorageType;
  }

  export interface PageResult {
    records: StorageConfig[];
    total: number;
  }

  interface BaseSaveParams {
    name: string;
    remark?: string;
    status: StorageStatus;
  }

  export interface S3CompatibleStorageConfigSaveParams extends BaseSaveParams {
    storageType: 'S3_COMPATIBLE';
    endpoint: string;
    region: string;
    accessKeyId: string;
    accessKeySecret?: string;
    bucketName: string;
    pathPrefix?: string;
    publicBaseUrl?: string;
    pathStyleAccessEnabled: boolean;
  }

  export interface LocalFilesystemStorageConfigSaveParams extends BaseSaveParams {
    storageType: 'LOCAL_FILESYSTEM';
    /** Write-only: management responses never return this physical path. */
    localRootPath?: string;
  }

  export type SaveParams =
    | LocalFilesystemStorageConfigSaveParams
    | S3CompatibleStorageConfigSaveParams;

  export interface HealthCheckResult {
    id?: Id;
    name?: string;
    success?: boolean;
    healthStatus?: HealthStatus;
    lastCheckTime?: string;
    lastErrorMessage?: string;
    message?: string;
  }

  export interface LocalDirEntry {
    name: string;
    path: string;
  }

  export interface LocalDirBrowse {
    path: null | string;
    parent: null | string;
    directories: LocalDirEntry[];
  }
}

const storageConfigBase = '/oss-config';

export function isLocalFilesystemStorage(
  config: Pick<SystemStorageConfigApi.StorageConfig, 'storageType'>,
) {
  return config.storageType === 'LOCAL_FILESYSTEM';
}

export function isS3CompatibleStorage(
  config: Pick<SystemStorageConfigApi.StorageConfig, 'storageType'>,
) {
  return config.storageType === 'S3_COMPATIBLE';
}

export function pageStorageConfigs(params: SystemStorageConfigApi.QueryParams) {
  return requestClient.post<SystemStorageConfigApi.PageResult>(
    `${storageConfigBase}/page`,
    params,
  );
}

export function getStorageConfig(id: SystemStorageConfigApi.Id) {
  return requestClient.get<SystemStorageConfigApi.StorageConfig>(
    `${storageConfigBase}/${id}`,
  );
}

export function createStorageConfig(data: SystemStorageConfigApi.SaveParams) {
  return requestClient.post<boolean>(storageConfigBase, data);
}

export function updateStorageConfig(
  id: SystemStorageConfigApi.Id,
  data: SystemStorageConfigApi.SaveParams,
) {
  return requestClient.put<boolean>(`${storageConfigBase}/${id}`, data);
}

export function deleteStorageConfig(id: SystemStorageConfigApi.Id) {
  return requestClient.delete<boolean>(`${storageConfigBase}/${id}`);
}

export function updateStorageConfigStatus(
  id: SystemStorageConfigApi.Id,
  status: SystemStorageConfigApi.StorageStatus,
) {
  return requestClient.put<boolean>(`${storageConfigBase}/${id}/status`, {
    status,
  });
}

export function activateStorageConfig(id: SystemStorageConfigApi.Id) {
  return requestClient.put<boolean>(`${storageConfigBase}/${id}/activate`);
}

/**
 * 浏览服务器目录(path 为空时列出根驱动器),用于本地存储根目录选择。
 */
export function listLocalDirs(path?: string) {
  return requestClient.get<SystemStorageConfigApi.LocalDirBrowse>(
    `${storageConfigBase}/local-dirs`,
    { params: path ? { path } : {} },
  );
}

export function checkStorageConfig(id: SystemStorageConfigApi.Id) {
  return requestClient.post<SystemStorageConfigApi.HealthCheckResult>(
    `${storageConfigBase}/${id}/check`,
  );
}

export function checkAllStorageConfigs() {
  return requestClient.post<SystemStorageConfigApi.HealthCheckResult[]>(
    `${storageConfigBase}/check-all`,
  );
}
