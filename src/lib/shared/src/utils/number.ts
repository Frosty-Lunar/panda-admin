/**
 * 将未知输入转换为有限数值。
 *
 * 适用于 API 将统计数字序列化为字符串的场景。空字符串、非数字、
 * Infinity、NaN 以及非 number/string 类型均返回 fallback。
 */
export function toFiniteNumber(value: unknown, fallback: number = 0): number {
  const safeFallback = Number.isFinite(fallback) ? fallback : 0;

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : safeFallback;
  }

  if (typeof value !== 'string' || value.trim() === '') {
    return safeFallback;
  }

  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : safeFallback;
}
