import { requestClient } from '#/api/request';

export namespace SystemMenuApi {
  export type Id = number | string;

  export interface MenuQueryParams {
    name?: string;
    status?: number;
  }

  export interface SystemMenu {
    id?: Id;
    parentId?: Id;
    name?: string;
    titleZhCn?: string;
    titleEn?: string;
    permission?: string;
    type?: number;
    /** 菜单分组，字典 system_menu_group 的键值 */
    groupCode?: string;
    sort?: number;
    path?: string;
    icon?: string;
    component?: string;
    componentName?: string;
    status?: number;
    visible?: boolean;
    keepAlive?: boolean;
    alwaysShow?: boolean;
    redirect?: string;
    activePath?: string;
    hideBreadcrumb?: boolean;
    affix?: boolean;
    badge?: string;
    badgeType?: 'dot' | 'normal';
    link?: string;
    iframeSrc?: string;
    createTime?: string;
    updateTime?: string;
    children?: SystemMenu[];
  }

  export interface MenuPayload {
    id?: Id;
    parentId: Id;
    name: string;
    titleZhCn?: string;
    titleEn?: string;
    permission?: string;
    type: number;
    /** 菜单分组，字典 system_menu_group 的键值 */
    groupCode?: string;
    sort: number;
    path?: string;
    icon?: string;
    component?: string;
    componentName?: string;
    status: number;
    visible?: boolean;
    keepAlive?: boolean;
    alwaysShow?: boolean;
    redirect?: string;
    activePath?: string;
    hideBreadcrumb?: boolean;
    affix?: boolean;
    badge?: string;
    badgeType?: 'dot' | 'normal';
    link?: string;
    iframeSrc?: string;
  }
}

export function querySystemMenu(params: SystemMenuApi.MenuQueryParams = {}) {
  return requestClient.get<SystemMenuApi.SystemMenu[]>(
    '/menu/querySystemMenu',
    {
      params,
    },
  );
}

export function findSystemMenu(id: SystemMenuApi.Id) {
  return requestClient.get<SystemMenuApi.SystemMenu>(
    `/menu/findSystemMenu/${id}`,
  );
}

export function addSystemMenu(data: SystemMenuApi.MenuPayload) {
  return requestClient.post<boolean>('/menu/addSystemMenu', data);
}

export function updateSystemMenu(
  data: SystemMenuApi.MenuPayload & { id: SystemMenuApi.Id },
) {
  return requestClient.put<boolean>('/menu/updateSystemMenu', data);
}

export function deleteSystemMenu(id: SystemMenuApi.Id) {
  return requestClient.delete<boolean>(`/menu/deleteSystemMenu/${id}`);
}
