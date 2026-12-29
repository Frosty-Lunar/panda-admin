import { requestClient } from '#/api/request';

export namespace SystemPermissionApi {
  export interface AssignRoleMenuReq {
    roleId: number | string;
    menuIds: Array<number | string>;
  }
}

export function queryRoleMenus(roleId: number | string) {
  return requestClient.get<Array<number | string>>(
    '/permission/queryRoleMenus',
    {
      params: { roleId },
    },
  );
}

export function assignRoleMenu(data: SystemPermissionApi.AssignRoleMenuReq) {
  return requestClient.post<boolean>('/permission/assignRoleMenu', data);
}
