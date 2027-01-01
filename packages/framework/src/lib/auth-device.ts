import { STORAGE_KEY } from '@panova/framework/constants/storage'
import { generateUuid } from '@panova/utils/crypto'
import { storage } from './storage'

let deviceId: string | undefined

/** 同一浏览器中的登录和刷新使用同一个随机标识，不采集设备特征。 */
export function getAuthDeviceId(): string {
  const stored = storage.local.get(STORAGE_KEY.AUTH_DEVICE_ID)

  if (typeof stored === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(stored)) {
    return stored
  }

  deviceId ??= generateUuid()
  storage.local.set(STORAGE_KEY.AUTH_DEVICE_ID, deviceId)
  return deviceId
}
