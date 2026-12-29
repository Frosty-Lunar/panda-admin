import { requestClient } from '#/api/request';

export namespace FileApi {
  /** 文件上传结果 */
  export interface UploadResult {
    contentType: string;
    fileName: string;
    fileSize: number;
    objectKey: string;
    storageConfigId: number | string;
    storageConfigName: string;
    storageType: string;
    uploadTime: number;
    url: string;
  }
}

/**
 * 上传文件
 */
export async function uploadFileApi(file: File, directory: string = 'avatar') {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('directory', directory);
  return requestClient.post<FileApi.UploadResult>('/file/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}
