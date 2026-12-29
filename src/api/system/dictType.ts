import { requestClient } from '#/api/request';

export namespace SystemDictTypeApi {
  export type Id = number | string;

  export interface DictType {
    dictTypeId?: Id;
    nameZhCn?: string;
    nameEn?: string;
    typeCode?: string;
    status?: number;
    remark?: string;
    createTime?: string;
    updateTime?: string;
  }

  export interface QueryParams {
    pageNo: number;
    pageSize: number;
    name?: string;
    typeCode?: string;
    status?: number;
  }

  export interface PageResult {
    records: DictType[];
    total: number;
  }

  export interface DictTypeOption {
    dictTypeId: Id;
    nameZhCn: string;
    nameEn: string;
    typeCode: string;
    status?: number;
  }
}

const dictTypeBase = '/dict-type';

export function pageDictTypes(params: SystemDictTypeApi.QueryParams) {
  return requestClient.post<SystemDictTypeApi.PageResult>(
    `${dictTypeBase}/page`,
    params,
  );
}

export function getDictType(id: SystemDictTypeApi.Id) {
  return requestClient.get<SystemDictTypeApi.DictType>(`${dictTypeBase}/${id}`);
}

export function createDictType(data: SystemDictTypeApi.DictType) {
  return requestClient.post<boolean>(dictTypeBase, data);
}

export function updateDictType(
  id: SystemDictTypeApi.Id,
  data: SystemDictTypeApi.DictType,
) {
  return requestClient.put<boolean>(`${dictTypeBase}/${id}`, data);
}

export function deleteDictType(id: SystemDictTypeApi.Id) {
  return requestClient.delete<boolean>(`${dictTypeBase}/${id}`);
}

export function batchDeleteDictType(ids: SystemDictTypeApi.Id[]) {
  return requestClient.delete<boolean>(`${dictTypeBase}/batch`, {
    data: { ids },
  });
}

export function listDictTypes() {
  return requestClient.get<SystemDictTypeApi.DictTypeOption[]>(
    `${dictTypeBase}/all`,
  );
}
