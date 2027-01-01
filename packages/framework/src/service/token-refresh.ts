import type { SystemTokenResult } from './api/system/auth.types'
import type { ApiResult } from './types'
import { appEnv } from '@panova/framework/config/env'
import { STORAGE_KEY } from '@panova/framework/constants'
import { getAuthDeviceId } from '@panova/framework/lib/auth-device'
import { authSessionStorage } from '@panova/framework/lib/auth-session-storage'
import { rememberedRefreshToken } from '@panova/framework/lib/remembered-session'
import i18n, { t } from '@panova/framework/locales'
import axios, { CanceledError, isCancel } from 'axios'
import { ensureCurrentAuthRequestRevision, peekAuthRequestRevision } from './auth-request-revision'
import {
  AUTH_TERMINAL_CODES,
  BizError,
  createBizError,
  isRetryableRequestError,
  PANDA_UNAUTHORIZED_CODE,
  toBizError,
} from './request-error'

// 登录凭证续期：并发刷新合并、跨标签页刷新锁，以及用“记住我”的刷新令牌恢复会话

/** 刷新请求不经过请求实例，单独设置超时，避免网络挂起时一直占着刷新锁 */
const REFRESH_TIMEOUT_MS = 15_000

/** 刷新登录凭证的接口路径，避免该接口返回 401 后再次触发自身 */
export const REFRESH_TOKEN_PATH = '/system/auth/refresh'

/** 同源标签页共用的刷新锁名称，按部署存储前缀隔离 */
const REFRESH_LOCK_NAME = `${STORAGE_KEY.TOKEN.name}:refresh`

/** 用记住的刷新令牌恢复会话前，等待已登录标签页回应握手的最长毫秒数 */
const PEER_SESSION_WAIT_MS = 300

interface RefreshTokenTask {
  revision: number
  promise: Promise<string>
}

// 同一上下文中的并发过期请求共用刷新任务，身份变化后不复用
let refreshTokenTask: Nullable<RefreshTokenTask> = null

// 由 auth store 注册回调，避免 token-refresh 与 auth store 循环依赖
type RefreshedCredentialsCallback = (accessToken: string, refreshToken: string) => void

let refreshedCredentialsCallback: Nullable<RefreshedCredentialsCallback> = null

/**
 * 注册凭证刷新后的状态回填
 * @param callback 刷新成功后更新登录凭证的回调
 */
export function registerRefreshedCredentialsCallback(callback: RefreshedCredentialsCallback) {
  refreshedCredentialsCallback = callback
}

/**
 * 用未配置鉴权拦截器的 Axios 调用刷新接口，避免刷新接口失败后再次触发自身
 *
 * @param refreshToken 提交的刷新令牌
 * @returns 校验后的新访问令牌和刷新令牌
 */
async function postRefreshRequest(refreshToken: string): Promise<SystemTokenResult> {
  const { data } = await axios.post<ApiResult<SystemTokenResult>>(
    REFRESH_TOKEN_PATH,
    {
      refreshToken,
      deviceId: getAuthDeviceId(),
    },
    {
      baseURL: appEnv.VITE_APP_BASE_API,
      timeout: REFRESH_TIMEOUT_MS,
      headers: { 'Accept-Language': i18n.global.locale.value },
    },
  )

  if (data?.code !== 0) {
    throw createBizError(data)
  }
  if (!data.data?.accessToken || !data.data.refreshToken) {
    throw new BizError(t('http.responseInvalid'), data.code)
  }
  return data.data
}

/**
 * 通过刷新接口获取新的 `access token`，并保存后端返回的两种登录凭证
 *
 * @param revision 刷新请求发起时的登录状态版本号
 * @param refreshToken 当前登录会话的刷新令牌
 * @returns 新的 access token
 */
async function postRefreshToken(revision: number, refreshToken: string): Promise<string> {
  // 1. 固定当前凭证，用未配置鉴权拦截器的 Axios 发送刷新请求
  const accessToken = authSessionStorage.get(STORAGE_KEY.TOKEN)

  let credentials: SystemTokenResult
  try {
    credentials = await postRefreshRequest(refreshToken)
    ensureCurrentAuthRequestRevision(revision)
  }
  catch (error) {
    if (isCancel(error) || revision !== peekAuthRequestRevision()) {
      throw new CanceledError()
    }

    const bizError = toBizError(error) ?? new BizError(t('http.networkError'), 0)

    // 网络中断、超时或服务器 5xx 时无法断定刷新令牌已失效，标为可重试，由调用方保留登录
    bizError.retryable = isRetryableRequestError(error)
    throw bizError
  }

  // 2. 确认当前凭证仍属于本次刷新，再成对更新并通知认证状态；已记住的会话同步更新 localStorage
  if (
    authSessionStorage.get(STORAGE_KEY.TOKEN) !== accessToken
    || authSessionStorage.get(STORAGE_KEY.REFRESH_TOKEN) !== refreshToken
  ) {
    throw new CanceledError()
  }
  rememberedRefreshToken.follow(refreshToken, credentials.refreshToken)
  authSessionStorage.set(STORAGE_KEY.TOKEN, credentials.accessToken)
  authSessionStorage.set(STORAGE_KEY.REFRESH_TOKEN, credentials.refreshToken)
  refreshedCredentialsCallback?.(credentials.accessToken, credentials.refreshToken)
  return credentials.accessToken
}

/**
 * 在同源标签页之间串行执行刷新；浏览器不支持 Web Locks 时退回本页内合并
 *
 * @param task 取得锁后执行的刷新流程
 * @returns 刷新流程的结果
 */
async function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator === 'undefined' || !('locks' in navigator)) {
    return task()
  }
  return await navigator.locks.request(REFRESH_LOCK_NAME, task)
}

/**
 * 同一会话的刷新令牌保持不变；等锁期间如果其他标签页已更新访问令牌，则直接复用
 *
 * @param revision 刷新请求发起时的登录状态版本号
 * @returns 新的 access token
 */
async function requestNewToken(revision: number): Promise<string> {
  ensureCurrentAuthRequestRevision(revision)

  const refreshToken = authSessionStorage.get(STORAGE_KEY.REFRESH_TOKEN)

  const accessToken = authSessionStorage.get(STORAGE_KEY.TOKEN)

  if (!refreshToken) {
    throw new BizError(t('auth.sessionExpired'), PANDA_UNAUTHORIZED_CODE)
  }

  return withRefreshLock(() => {
    ensureCurrentAuthRequestRevision(revision)

    const current = authSessionStorage.get(STORAGE_KEY.TOKEN)

    if (current && current !== accessToken && authSessionStorage.get(STORAGE_KEY.REFRESH_TOKEN) === refreshToken) {
      return Promise.resolve(current)
    }
    return postRefreshToken(revision, refreshToken)
  })
}

/**
 * 等待已登录标签页回应新标签页的握手；收到访问令牌时返回 true，超时返回 false
 *
 * @returns 期限内收到其他标签页的会话时为 true
 */
function waitForPeerSession(): Promise<boolean> {
  return new Promise<boolean>((complete) => {
    // 1. 回应已经到达时直接完成
    if (authSessionStorage.get(STORAGE_KEY.TOKEN)) {
      complete(true)
      return
    }

    // 2. 订阅认证存储变化并设置等待上限，任一条件满足即结束
    const timer = setTimeout(finish, PEER_SESSION_WAIT_MS, false)

    const unsubscribe = authSessionStorage.subscribe(() => {
      if (authSessionStorage.get(STORAGE_KEY.TOKEN)) {
        finish(true)
      }
    })

    /**
     * 结束等待并清理订阅和定时器
     * @param found 是否已收到其他标签页的会话
     */
    function finish(found: boolean) {
      clearTimeout(timer)
      unsubscribe()
      complete(found)
    }
  })
}

/**
 * 用持久化刷新令牌恢复会话，先等待其他标签页握手，再进入刷新锁
 * 失效时清除凭证，临时故障保留，身份变化后丢弃结果
 *
 * @returns 恢复成功时返回 true
 */
export async function restoreRememberedSession(): Promise<boolean> {
  // 1. 没有记住的刷新令牌，或当前标签页已有会话时不恢复
  if (!rememberedRefreshToken.get() || authSessionStorage.get(STORAGE_KEY.TOKEN)) {
    return false
  }

  // 2. 其他标签页回应了会话就直接使用，不再提交记住的刷新令牌
  if (await waitForPeerSession()) {
    return false
  }

  return withRefreshLock(async () => {
    // 3. 等锁期间其他标签页可能已同步会话或已退出，取得锁后重新确认，并使用最新保存的刷新令牌
    const remembered = rememberedRefreshToken.get()

    if (!remembered || authSessionStorage.get(STORAGE_KEY.TOKEN)) {
      return false
    }

    // 4. 换取新凭证；会话已失效或已被吊销，且记录仍是提交的令牌时才清除，其他标签页刚记住的新登录不受影响
    let credentials: SystemTokenResult
    try {
      credentials = await postRefreshRequest(remembered)
    }
    catch (error) {
      const bizError = toBizError(error)

      if (bizError && AUTH_TERMINAL_CODES.has(bizError.code) && rememberedRefreshToken.get() === remembered) {
        rememberedRefreshToken.clear()
      }
      return false
    }

    // 5. 等待期间记录被改写或清除，或当前标签页已换成其他会话时，放弃这次结果
    // 握手晚到并同步了同一会话时，可以继续写入本次取得的访问令牌
    const current = authSessionStorage.get(STORAGE_KEY.REFRESH_TOKEN)

    if (rememberedRefreshToken.get() !== remembered || (current && current !== remembered)) {
      return false
    }

    // 6. 先更新记录，再写入当前标签页并同步给其他标签页
    rememberedRefreshToken.follow(remembered, credentials.refreshToken)
    authSessionStorage.set(STORAGE_KEY.TOKEN, credentials.accessToken)
    authSessionStorage.set(STORAGE_KEY.REFRESH_TOKEN, credentials.refreshToken)
    refreshedCredentialsCallback?.(credentials.accessToken, credentials.refreshToken)
    return true
  })
}

/**
 * 获取新凭证；同一登录上下文中，并发过期请求共用一次刷新
 *
 * @param revision 请求发出时所属的登录状态版本号
 * @returns 新的 access token
 */
export function getRefreshedToken(revision: number): Promise<string> {
  ensureCurrentAuthRequestRevision(revision)
  if (refreshTokenTask?.revision === revision) {
    return refreshTokenTask.promise
  }

  const promise = requestNewToken(revision).finally(() => {
    if (refreshTokenTask?.promise === promise) {
      refreshTokenTask = null
    }
  })

  refreshTokenTask = { revision, promise }
  return promise
}
