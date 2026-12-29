const STORAGE_KEY = 'panda-device-id';
const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

/**
 * 生成 32 位十六进制设备标识。
 * crypto.randomUUID 仅在安全上下文可用,内网 http 部署时退化为 Math.random 实现。
 */
function generateDeviceId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  let result = '';
  for (let i = 0; i < 32; i++) {
    result += Math.floor(Math.random() * 16).toString(16);
  }
  return result;
}

/**
 * 读取（或首次生成并持久化）当前浏览器的设备标识。
 * 后端以 (账号, deviceId) 为槽管理会话：同浏览器重登/刷新替换旧会话，
 * 不同浏览器/设备各自成槽并存。
 */
export function getDeviceId(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && DEVICE_ID_PATTERN.test(stored)) {
      return stored;
    }
    const generated = generateDeviceId();
    localStorage.setItem(STORAGE_KEY, generated);
    return generated;
  } catch {
    // localStorage 不可用（隐私模式等）时退化为会话内临时标识
    return generateDeviceId();
  }
}
