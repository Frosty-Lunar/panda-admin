import { requestClient } from '#/api/request';

export namespace SystemDictItemApi {
  export type Id = number | string;

  export interface DictRenderItem {
    dictItemId: Id;
    dictTypeId: Id;
    typeCode: string;
    typeName?: string;
    typeStatus?: number;
    labelZhCn: string;
    labelEn: string;
    value: string;
    tagType?: string;
    colorType?: string;
    cssClass?: string;
    status: number;
    sort: number;
    remark?: string;
  }

  export type DictItem = DictRenderItem;

  export interface QueryParams {
    pageNo: number;
    pageSize: number;
    dictTypeId?: Id;
    label?: string;
    status?: number;
  }

  export interface PageResult {
    records: DictItem[];
    total: number;
  }

  export interface UpsertPayload {
    dictTypeId: Id;
    labelZhCn: string;
    labelEn: string;
    value: string;
    sort: number;
    status: number;
    tagType?: string;
    colorType?: string;
    cssClass?: string;
    remark?: string;
  }

  export interface BatchQueryParams {
    codes: string[];
  }
}

const dictItemBase = '/dict-item';

export function getAllDictItems() {
  return requestClient.get<SystemDictItemApi.DictRenderItem[]>(
    `${dictItemBase}/all`,
  );
}

/**
 * 后端字典数据版本号，用于校验本地缓存是否仍然新鲜。
 */
export function getDictVersion() {
  return requestClient.get<number>(`${dictItemBase}/version`);
}

export function getDictItemsByTypeCodes(codes: string[]) {
  return requestClient.get<SystemDictItemApi.DictRenderItem[]>(
    `${dictItemBase}/by-type-codes`,
    { params: { codes: codes.join(',') } },
  );
}

export function pageDictItems(params: SystemDictItemApi.QueryParams) {
  return requestClient.post<SystemDictItemApi.PageResult>(
    `${dictItemBase}/page`,
    params,
  );
}

export function getDictItem(id: SystemDictItemApi.Id) {
  return requestClient.get<SystemDictItemApi.DictItem>(`${dictItemBase}/${id}`);
}

export function createDictItem(data: SystemDictItemApi.UpsertPayload) {
  return requestClient.post<boolean>(dictItemBase, data);
}

export function updateDictItem(
  id: SystemDictItemApi.Id,
  data: SystemDictItemApi.UpsertPayload,
) {
  return requestClient.put<boolean>(`${dictItemBase}/${id}`, data);
}

export function deleteDictItem(id: SystemDictItemApi.Id) {
  return requestClient.delete<boolean>(`${dictItemBase}/${id}`);
}

export function batchDeleteDictItem(ids: SystemDictItemApi.Id[]) {
  return requestClient.delete<boolean>(`${dictItemBase}/batch`, {
    data: { ids },
  });
}

export function refreshDictItemCache() {
  return requestClient.post<boolean>(`${dictItemBase}/refresh-cache`);
}
