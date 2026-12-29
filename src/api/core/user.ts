import type { UserInfo } from '@panda/types';

import { preferences } from '@panda/preferences';

import { requestClient } from '#/api/request';

export namespace UserApi {
  export interface UserInfoResponse {
    avatar: null | string;
    contactAddress: null | string;
    email: null | string;
    homePath?: null | string;
    id: number | string;
    mobile: null | string;
    introduction: null | string;
    permissions?: string[];
    realName: string;
    roles?: Iterable<string> | null;
    sex?: null | number;
    username: string;
  }
}

function normalizeUserInfo(data: UserApi.UserInfoResponse): UserInfo {
  // homePath 必须来自后端（system_menu）；勿用框架 /dashboard 覆盖库配置
  const homeFromServer = data.homePath?.trim();
  return {
    avatar: data.avatar || preferences.app.defaultAvatar,
    contactAddress: data.contactAddress || '',
    email: data.email || '',
    homePath:
      homeFromServer && homeFromServer !== '/dashboard'
        ? homeFromServer
        : preferences.app.defaultHomePath,
    mobile: data.mobile || '',
    introduction: data.introduction || '',
    permissions: data.permissions ?? [],
    realName: data.realName,
    remark: '',
    roles: data.roles ? [...data.roles] : [],
    sex: data.sex ?? undefined,
    userId: String(data.id),
    username: data.username,
  };
}

/**
 * 获取用户信息
 */
export async function getUserInfoApi() {
  const data = await requestClient.get<UserApi.UserInfoResponse>('/auth/info');
  return normalizeUserInfo(data);
}
