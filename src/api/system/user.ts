import type { SystemRoleApi } from '#/api/system/role';

import { requestClient } from '#/api/request';

export namespace SystemUserApi {
  export type Id = number | string;

  export type AdvancedQueryConditionOperator =
    | 'between'
    | 'contains'
    | 'endsWith'
    | 'eq'
    | 'ge'
    | 'gt'
    | 'le'
    | 'lt'
    | 'ne'
    | 'startsWith';

  export interface AdvancedQueryCondition {
    field: string;
    operator: AdvancedQueryConditionOperator;
    value: string;
    valueTo?: string;
  }

  export interface AdvancedQueryGroup {
    match: 'all' | 'any';
    conditions: AdvancedQueryCondition[];
  }

  export interface AdvancedQuery {
    groups: AdvancedQueryGroup[];
  }

  export interface User {
    id?: Id;
    username?: string;
    realName?: string;
    email?: string;
    mobile?: string;
    sex?: number;
    avatar?: string;
    status?: number;
    loginIp?: string;
    loginTime?: string;
    remark?: string;
    createTime?: string;
  }

  export interface UserForm {
    username: string;
    realName: string;
    email?: string;
    mobile?: string;
    sex?: number;
    avatar?: string;
    remark?: string;
    password?: string;
  }

  export interface UserRoleSummary {
    id: SystemUserApi.Id;
    name: string;
    code: string;
    status?: number;
    type?: number;
  }

  export interface SimpleUser {
    id: Id;
    username: string;
    realName: string;
  }

  export interface SimpleUserListParams {
    keyword?: string;
    /** Server-side cap: 1-500, defaults to 100. */
    limit?: number;
  }

  export interface QueryParams {
    pageNo: number;
    pageSize: number;
    username?: string;
    mobile?: string;
    status?: number;
    createTime?: string[];
    roleId?: Id;
    realName?: string;
    advancedQuery?: AdvancedQuery;
  }

  export type ExportParams = Omit<QueryParams, 'pageNo' | 'pageSize'>;

  export interface PageResult {
    records: User[];
    total: number;
  }
}

const userBase = '/users';

const cleanCreateUserPayload = (data: SystemUserApi.UserForm) =>
  Object.fromEntries(
    Object.entries(data).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  ) as SystemUserApi.UserForm;

const cleanUpdateUserPayload = (data: SystemUserApi.UserForm) =>
  Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined),
  ) as SystemUserApi.UserForm;

export function pageUsers(params: SystemUserApi.QueryParams) {
  return requestClient.post<SystemUserApi.PageResult>(
    `${userBase}/page`,
    params,
  );
}

export function getUser(id: SystemUserApi.Id) {
  return requestClient.get<SystemUserApi.User>(`${userBase}/${id}`);
}

export function createUser(data: SystemUserApi.UserForm) {
  return requestClient.post<boolean>(userBase, cleanCreateUserPayload(data));
}

export function updateUser(id: SystemUserApi.Id, data: SystemUserApi.UserForm) {
  return requestClient.put<boolean>(
    `${userBase}/${id}`,
    cleanUpdateUserPayload(data),
  );
}

export function deleteUser(id: SystemUserApi.Id) {
  return requestClient.delete<boolean>(`${userBase}/${id}`);
}

export function deleteUsers(ids: SystemUserApi.Id[]) {
  return requestClient.delete<boolean>(`${userBase}/batch`, { data: { ids } });
}

export function exportUsers(params: SystemUserApi.ExportParams) {
  return requestClient.post<Blob>(`${userBase}/export`, params, {
    responseReturn: 'body',
    responseType: 'blob',
  });
}

export function getUserImportTemplate() {
  return requestClient.get<Blob>(`${userBase}/import-template`, {
    responseReturn: 'body',
    responseType: 'blob',
  });
}

export function importUsers(file: File, updateSupport = false) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('updateSupport', String(updateSupport));
  return requestClient.post<boolean>(`${userBase}/import`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

export function resetUserPassword(id: SystemUserApi.Id, password: string) {
  return requestClient.put<boolean>(`${userBase}/${id}/password`, { password });
}

export function updateUserStatus(id: SystemUserApi.Id, status: number) {
  return requestClient.put<boolean>(`${userBase}/${id}/status`, { status });
}

export function getUserRoleList(id: SystemUserApi.Id) {
  return requestClient.get<SystemUserApi.UserRoleSummary[]>(
    `${userBase}/${id}/roles`,
  );
}

export function getAssignableRoles() {
  return requestClient.get<SystemRoleApi.Role[]>(
    `${userBase}/assignable-roles`,
  );
}

export function updateUserRoles(
  id: SystemUserApi.Id,
  roleIds: Array<SystemUserApi.Id>,
) {
  return requestClient.put<boolean>(`${userBase}/${id}/roles`, { roleIds });
}

export function listSimpleUsers(
  params: SystemUserApi.SimpleUserListParams = {},
) {
  return requestClient.get<SystemUserApi.SimpleUser[]>(`${userBase}/simple`, {
    params,
  });
}
