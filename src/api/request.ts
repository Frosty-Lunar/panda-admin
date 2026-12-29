/**
 * 该文件可自行根据业务逻辑进行调整
 */
import type { RequestClientOptions } from '@panda/request';

import { useAppConfig } from '@panda/hooks';
import { preferences } from '@panda/preferences';
import {
  authenticateResponseInterceptor,
  defaultResponseInterceptor,
  errorMessageResponseInterceptor,
  RequestClient,
} from '@panda/request';
import { useAccessStore } from '@panda/stores';

import { message } from '@panda-core/shadcn-ui';

import { refreshTokenApi } from '#/api/core/auth';
import { useAuthStore } from '#/store';

const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);

/** System API base path */
const systemBaseURL = `${apiURL}/system`;

function createRequestClient(baseURL: string, options?: RequestClientOptions) {
  const client = new RequestClient({
    ...options,
    baseURL,
  });

  /**
   * 重新认证逻辑（防重入）
   */
  let isReAuthenticating = false;
  async function doReAuthenticate() {
    if (isReAuthenticating) return;
    isReAuthenticating = true;
    try {
      console.warn('Access token or refresh token is invalid or expired. ');
      const accessStore = useAccessStore();
      const authStore = useAuthStore();
      if (
        preferences.app.loginExpiredMode === 'modal' &&
        accessStore.isAccessChecked
      ) {
        accessStore.setLoginExpired(true);
      } else {
        await authStore.logout();
      }
    } finally {
      isReAuthenticating = false;
    }
  }

  /**
   * 双 token 刷新：用 refreshToken 换新 accessToken（后端轮换 refreshToken）。
   * 失败直接抛出，由拦截器落到 doReAuthenticate 重新登录。
   */
  async function doRefreshToken() {
    const refreshToken = useAccessStore().refreshToken;
    if (!refreshToken) {
      throw new Error('refresh token is missing');
    }
    try {
      return await rotateRefreshToken(refreshToken);
    } catch (error) {
      // 多标签页/并发刷新场景：另一个标签页可能已用旧 token 换出了新 token。
      // 重读持久化存储中的最新值重试一次，避免把活跃会话误判为过期强制登出。
      const latest = readPersistedRefreshToken();
      if (latest && latest !== refreshToken) {
        return await rotateRefreshToken(latest);
      }
      throw error;
    }
  }

  async function rotateRefreshToken(refreshToken: string) {
    const accessStore = useAccessStore();
    const result = await refreshTokenApi({ refreshToken });
    const newAccessToken = result?.accessToken;
    if (!newAccessToken) {
      throw new Error('refresh token response is invalid');
    }
    accessStore.setAccessToken(newAccessToken);
    if (result?.refreshToken) {
      accessStore.setRefreshToken(result.refreshToken);
    }
    return newAccessToken;
  }

  function readPersistedRefreshToken(): null | string {
    try {
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (!key || !key.endsWith('-core-access')) continue;
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as { refreshToken?: null | string };
        if (parsed?.refreshToken) return parsed.refreshToken;
      }
    } catch {
      // 存储不可读时保持原有行为：交给登录失效流程
    }
    return null;
  }

  function formatToken(token: null | string) {
    return token ? `Bearer ${token}` : null;
  }

  // 请求头处理
  client.addRequestInterceptor({
    fulfilled: async (config) => {
      const accessStore = useAccessStore();

      config.headers.Authorization = formatToken(accessStore.accessToken);
      config.headers['Accept-Language'] = preferences.app.locale;
      return config;
    },
  });

  // 处理返回的响应数据格式
  client.addResponseInterceptor(
    defaultResponseInterceptor({
      codeField: 'code',
      dataField: 'data',
      successCode: 0,
    }),
  );

  // token过期的处理
  client.addResponseInterceptor(
    authenticateResponseInterceptor({
      client,
      doReAuthenticate,
      doRefreshToken,
      enableRefreshToken: preferences.app.enableRefreshToken,
      formatToken,
    }),
  );

  // 通用的错误处理,如果没有进入上面的错误处理逻辑，就会进入这里
  client.addResponseInterceptor(
    errorMessageResponseInterceptor((msg: string, error) => {
      // 这里可以根据业务进行定制,你可以拿到 error 内的信息进行定制化处理，根据不同的 code 做不同的提示，而不是直接使用 message.error 提示 msg
      // 当前mock接口返回的错误字段是 error 或者 message
      const responseData = error?.response?.data ?? {};
      const errorMessage = responseData?.error ?? responseData?.message ?? '';
      // 如果没有错误信息，则会根据状态码进行提示
      void message.error(errorMessage || msg);
    }),
  );

  return client;
}

export const requestClient = createRequestClient(systemBaseURL, {
  responseReturn: 'data',
});
