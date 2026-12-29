/** 文件中心共用的小格式化工具 */

/** 字节数转可读大小：B / KB / MB / GB；兼容后端把 Long 序列化成字符串的情况 */
export function formatBytes(bytes: number | string) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value < 0) return '-';
  if (value < 1024) return `${value} B`;
  if (value < 1_048_576) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1_073_741_824) return `${(value / 1_048_576).toFixed(1)} MB`;
  return `${(value / 1_073_741_824).toFixed(2)} GB`;
}
