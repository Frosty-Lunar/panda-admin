import { requestClient } from '#/api/request';

export namespace MenuApi {
  export interface SystemMenuTree {
    alwaysShow?: boolean;
    children?: SystemMenuTree[];
    component?: string;
    componentName?: string;
    icon?: string;
    keepAlive?: boolean;
    name: string;
    path: string;
    sort?: number;
    titleEn?: string;
    titleZhCn?: string;
    visible?: boolean;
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

export async function getAllMenusApi() {
  return requestClient.get<MenuApi.SystemMenuTree[]>('/menu/getSystemMenuTree');
}
