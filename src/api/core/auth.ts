import type { LoginLogApi } from '../monitor/login-log';

import { requestClient } from '#/api/request';
import { getDeviceId } from '#/utils/device-id';

export namespace AuthApi {
  /** 登录接口参数 */
  export interface LoginParams {
    deviceId?: string;
    password?: string;
    username?: string;
  }

  /** 登录接口返回值 */
  export interface LoginResult {
    accessToken: string;
    expiresTime?: null | number;
    /** 刷新令牌：accessToken 过期后换取新登录态（双 token 模式） */
    refreshToken?: null | string;
  }

  /** 刷新登录态参数 */
  export interface RefreshParams {
    deviceId?: string;
    refreshToken: string;
  }

  /** 更新个人信息参数 */
  export interface UpdateProfileParams {
    realName?: string;
    email?: string;
    mobile?: string;
    avatar?: string;
    sex?: number;
    contactAddress?: string;
    introduction?: string;
  }

  export interface LoginLogPageParams {
    pageNo: number;
    pageSize: number;
  }

  export interface LoginLogPageWireResult {
    records?: LoginLogApi.LoginLog[];
    total?: number | string;
  }

  /** 修改密码参数 */
  export interface UpdatePasswordParams {
    oldPassword: string;
    newPassword: string;
    confirmPassword: string;
  }
}

/**
 * 管理员登录
 */
export async function loginApi(data: AuthApi.LoginParams) {
  return requestClient.post<AuthApi.LoginResult>(
    '/auth/login',
    { ...data, deviceId: getDeviceId() },
    {
      withCredentials: true,
    },
  );
}

/**
 * 用 refreshToken 换取新的 accessToken + refreshToken（双 token 模式）。
 * 供 api/request.ts 的 doRefreshToken 使用；失败静默（由拦截器落到重新登录）。
 */
export async function refreshTokenApi(data: AuthApi.RefreshParams) {
  return requestClient.post<AuthApi.LoginResult>(
    '/auth/refresh',
    { ...data, deviceId: getDeviceId() },
    {
      skipErrorHandler: true,
    },
  );
}

/**
 * 退出登录
 */
export async function logoutApi() {
  return requestClient.post('/auth/logout', undefined, {
    skipErrorHandler: true,
    withCredentials: true,
  });
}

/**
 * 获取用户权限码
 */
export async function getAccessCodesApi() {
  return requestClient.get<string[]>('/auth/codes');
}

/**
 * 更新个人信息
 */
export async function updateProfileApi(data: AuthApi.UpdateProfileParams) {
  return requestClient.put('/auth/profile', data);
}

/**
 * 修改密码
 */
export async function updatePasswordApi(data: AuthApi.UpdatePasswordParams) {
  return requestClient.put('/auth/password', data);
}

/** 获取当前管理员自己的登录历史（只读） */
export async function getMyLoginLogsApi(params: AuthApi.LoginLogPageParams) {
  const result = await requestClient.get<AuthApi.LoginLogPageWireResult>(
    '/auth/login-logs',
    { params },
  );
  const total = Number(result?.total ?? 0);

  return {
    records: result?.records ?? [],
    total: Number.isFinite(total) ? total : 0,
  } satisfies LoginLogApi.PageResult;
}
