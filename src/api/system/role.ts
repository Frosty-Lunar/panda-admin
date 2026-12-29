import { requestClient } from '#/api/request';

export namespace SystemRoleApi {
  export interface Role {
    id?: number | string;
    name: string;
    code: string;
    sort?: number;
    status?: number;
    remark?: string;
    type?: number;
    createTime?: string;
  }

  export interface QueryParams {
    pageNo: number;
    pageSize: number;
    name?: string;
    code?: string;
    status?: number;
    createTime?: string[];
    startCreateTime?: string;
    endCreateTime?: string;
  }

  export interface PageResult {
    records: Role[];
    total: number;
  }
}

export function querySystemRole(data: SystemRoleApi.QueryParams) {
  return requestClient.post<SystemRoleApi.PageResult>(
    '/role/querySystemRole',
    data,
  );
}

export function findSystemRole(id: number | string) {
  return requestClient.get<SystemRoleApi.Role>(`/role/findSystemRole/${id}`);
}

export function addSystemRole(data: SystemRoleApi.Role) {
  return requestClient.post<boolean>('/role/addSystemRole', data);
}

export function updateSystemRole(
  data: SystemRoleApi.Role & { id: number | string },
) {
  return requestClient.put<boolean>('/role/updateSystemRole', data);
}

export function deleteSystemRole(id: number | string) {
  return requestClient.delete<boolean>(`/role/deleteSystemRole/${id}`);
}

export function batchDeleteSystemRole(ids: Array<number | string>) {
  return requestClient.delete<boolean>(`/role/batchDeleteSystemRole`, {
    data: { ids },
  });
}

export function getAllSystemRole() {
  return requestClient.get<SystemRoleApi.Role[]>('/role/getAllSystemRole');
}
