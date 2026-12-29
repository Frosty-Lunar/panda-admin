import { requestClient } from '#/api/request';

export namespace SystemFileCenterApi {
  export type Id = number | string;
  export type PreviewCategory =
    | 'AUDIO'
    | 'IMAGE'
    | 'PDF'
    | 'SHEET'
    | 'SLIDE'
    | 'TEXT'
    | 'UNSUPPORTED'
    | 'VIDEO'
    | 'WORD';

  export interface StorageCapabilities {
    browse: boolean;
    disabledReason?: null | string;
    download: boolean;
    preview: boolean;
  }

  export interface Storage {
    active: boolean;
    bucketName?: null | string;
    capabilities: StorageCapabilities;
    endpointHost?: null | string;
    healthStatus?: null | number | string;
    id: Id;
    lastCheckTime?: null | string;
    name: string;
    pathPrefix?: null | string;
    status?: null | number | string;
    storageType: string;
  }

  export interface Directory {
    name: string;
    prefix: string;
  }

  export interface ObjectItem {
    etag?: null | string;
    extension?: null | string;
    key: string;
    lastModified?: null | string;
    name: string;
    previewable: boolean;
    previewCategory: PreviewCategory;
    previewDisabledReason?: null | string;
    size: number;
    storageClass?: null | string;
  }

  export interface ListObjectsParams {
    continuationToken?: string;
    directory: string;
    namePrefix?: string;
    storageConfigId: Id;
    pageSize?: number;
  }

  export interface ObjectList {
    directories: Directory[];
    directory: string;
    nextContinuationToken?: null | string;
    objects: ObjectItem[];
    root: string;
    storageId: Id;
    truncated: boolean;
  }

  export interface ObjectContentParams {
    objectKey: string;
    storageConfigId: Id;
  }

  export interface BinaryRequestOptions {
    signal?: AbortSignal;
  }
}

interface CommonResultError {
  code?: number | string;
  error?: string;
  message?: string;
}

export class FileCenterBinaryError extends Error {
  readonly code?: number | string;

  constructor(message: string, code?: number | string) {
    super(message);
    this.name = 'FileCenterBinaryError';
    this.code = code;
  }
}

const fileCenterBase = '/file-center';

function isJsonBlob(blob: Blob) {
  const contentType = blob.type.toLowerCase();
  return (
    contentType.includes('application/json') ||
    contentType.includes('application/problem+json')
  );
}

function responseBlobFromError(error: unknown) {
  if (typeof error !== 'object' || error === null || !('response' in error)) {
    return undefined;
  }
  const response = error.response;
  if (
    typeof response !== 'object' ||
    response === null ||
    !('data' in response)
  ) {
    return undefined;
  }
  return response.data instanceof Blob ? response.data : undefined;
}

export async function decodeFileCenterBinaryResponse(blob: Blob) {
  if (!isJsonBlob(blob)) return blob;

  let payload: CommonResultError | undefined;
  try {
    payload = JSON.parse(await blob.text()) as CommonResultError;
  } catch {
    throw new FileCenterBinaryError(
      'The server returned an invalid binary response.',
    );
  }

  throw new FileCenterBinaryError(
    payload.message || payload.error || 'The file request failed.',
    payload.code,
  );
}

async function requestObjectContent(
  path: 'download' | 'preview',
  data: SystemFileCenterApi.ObjectContentParams,
  options: SystemFileCenterApi.BinaryRequestOptions = {},
) {
  try {
    const blob = await requestClient.post<Blob>(
      `${fileCenterBase}/objects/${path}`,
      data,
      {
        responseReturn: 'body',
        responseType: 'blob',
        signal: options.signal,
      },
    );
    return decodeFileCenterBinaryResponse(blob);
  } catch (error) {
    const responseBlob = responseBlobFromError(error);
    if (responseBlob && isJsonBlob(responseBlob)) {
      return decodeFileCenterBinaryResponse(responseBlob);
    }
    throw error;
  }
}

export function listFileCenterStorages() {
  return requestClient.get<SystemFileCenterApi.Storage[]>(
    `${fileCenterBase}/storages`,
  );
}

export function listFileCenterObjects(
  data: SystemFileCenterApi.ListObjectsParams,
  options: SystemFileCenterApi.BinaryRequestOptions = {},
) {
  return requestClient.post<SystemFileCenterApi.ObjectList>(
    `${fileCenterBase}/objects/list`,
    data,
    { signal: options.signal },
  );
}

export function previewFileCenterObject(
  data: SystemFileCenterApi.ObjectContentParams,
  options?: SystemFileCenterApi.BinaryRequestOptions,
) {
  return requestObjectContent('preview', data, options);
}

export function downloadFileCenterObject(
  data: SystemFileCenterApi.ObjectContentParams,
  options?: SystemFileCenterApi.BinaryRequestOptions,
) {
  return requestObjectContent('download', data, options);
}
