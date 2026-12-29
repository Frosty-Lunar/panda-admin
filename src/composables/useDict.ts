import type { SystemDictItemApi } from '#/api/system/dictItem';

import { computed, ref } from 'vue';

import { preferences } from '@panda/preferences';

import {
  getAllDictItems,
  getDictItemsByTypeCodes,
  getDictVersion,
} from '#/api/system/dictItem';

export type DictValue = boolean | number | string;
type DictValueParser<T extends DictValue = string> = (value: string) => T;
export type DictTagColor =
  | 'blue'
  | 'cyan'
  | 'default'
  | 'error'
  | 'geekblue'
  | 'gold'
  | 'green'
  | 'lime'
  | 'magenta'
  | 'orange'
  | 'pink'
  | 'processing'
  | 'purple'
  | 'red'
  | 'success'
  | 'volcano'
  | 'warning'
  | 'yellow';

export interface DictTagProps {
  color: DictTagColor;
  class?: string;
  className?: string;
}

export interface DictOption<T extends DictValue = DictValue> {
  label: string;
  value: T;
  colorType?: string;
  cssClass?: string;
  tagType?: string;
}

type DictItem = SystemDictItemApi.DictRenderItem;

type DictStore = Record<string, DictItem[]>;
type DictStorage = {
  data: DictStore;
  ts: number;
  /** 后端字典数据版本号；旧缓存可能没有 */
  version?: number;
};

const CACHE_KEY = 'PANDA:DICT_STORE:I18N';
const CACHE_TTL = 24 * 60 * 60 * 1000;

const dictStore = ref<DictStore>({});
const loadedAll = ref(false);
const loadingPromise = ref<null | Promise<void>>(null);
const typeLoadingPromises = new Map<string, Promise<void>>();
// 最近一次写入缓存的远端版本号，用于后续与远端版本比对
let storedVersion: number | undefined;
// refreshDicts 或跨 tab storage 事件会递增，用于丢弃此前已在途的旧响应
let loadBatchToken = 0;

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== CACHE_KEY) return;
    loadBatchToken += 1;
    loadedAll.value = false;
    dictStore.value = {};
  });
}

function hasLoadedDictItems(typeCode: string) {
  return Object.prototype.hasOwnProperty.call(dictStore.value, typeCode);
}

function normalizeDictStore(items: unknown) {
  assertValidDictItems(items);
  const nextStore: DictStore = {};
  for (const item of items) {
    const current = nextStore[item.typeCode] ?? [];
    current.push(item);
    nextStore[item.typeCode] = current;
  }
  for (const typeCode of Object.keys(nextStore)) {
    const typeItems = nextStore[typeCode] ?? [];
    nextStore[typeCode] = typeItems
      .filter((item) => item.status === 0)
      .toSorted((a, b) => a.sort - b.sort);
  }
  return nextStore;
}

function replaceDictStore(typeCodes: string[], items: unknown) {
  const nextStore = {
    ...dictStore.value,
  };
  const normalized = normalizeDictStore(items);
  for (const typeCode of new Set(typeCodes)) {
    nextStore[typeCode] = normalized[typeCode] ?? [];
  }
  dictStore.value = nextStore;
}

function parseDictValue(value: string): DictValue {
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

const toDictValue = String;

function isSameDictValue(left: DictValue, right: string) {
  if (typeof left === 'string') return left === right;
  if (typeof left === 'boolean') {
    return (
      (right === 'true' || right === 'false') && left === (right === 'true')
    );
  }
  return /^-?\d+(\.\d+)?$/.test(right) && left === Number(right);
}

function parseBooleanDictValue(value: string) {
  // 兼容 system_yes_no 字典可能存在的 "true"/"false" 与 "1"/"0" 两套取值
  return value === 'true' || value === '1';
}

function toTagColor(colorType?: string): DictTagColor {
  if (!colorType) return 'default';
  if (colorType === 'info') return 'processing';
  if (colorType === 'danger') return 'error';
  return colorType as DictTagColor;
}

function getTypeItems(typeCode: string) {
  return dictStore.value[typeCode] ?? [];
}

function getItemLabel(item: DictItem) {
  return preferences.app.locale === 'en-US' ? item.labelEn : item.labelZhCn;
}

function isDictItem(value: unknown): value is DictItem {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;

  const item = value as Partial<DictItem>;
  return (
    (typeof item.dictItemId === 'number' ||
      typeof item.dictItemId === 'string') &&
    (typeof item.dictTypeId === 'number' ||
      typeof item.dictTypeId === 'string') &&
    typeof item.typeCode === 'string' &&
    item.typeCode.length > 0 &&
    typeof item.labelZhCn === 'string' &&
    typeof item.labelEn === 'string' &&
    typeof item.value === 'string' &&
    typeof item.status === 'number' &&
    Number.isFinite(item.status) &&
    typeof item.sort === 'number' &&
    Number.isFinite(item.sort)
  );
}

function assertValidDictItems(items: unknown): asserts items is DictItem[] {
  if (!Array.isArray(items) || !items.every((item) => isDictItem(item))) {
    throw new Error('字典接口返回了不完整或无效的数据');
  }
}

function isDictStorage(value: unknown): value is DictStorage {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;

  const storage = value as Partial<DictStorage>;
  if (
    !storage.data ||
    typeof storage.data !== 'object' ||
    Array.isArray(storage.data) ||
    typeof storage.ts !== 'number' ||
    !Number.isFinite(storage.ts) ||
    (storage.version !== undefined && typeof storage.version !== 'number')
  ) {
    return false;
  }

  return Object.entries(storage.data).every(
    ([typeCode, items]) =>
      typeof typeCode === 'string' &&
      typeCode.length > 0 &&
      Array.isArray(items) &&
      items.every((item) => isDictItem(item) && item.typeCode === typeCode),
  );
}

function clearCacheFromStorage() {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // localStorage 不可用时，交由后续接口请求加载数据
  }
}

function loadCacheFromStorage(): DictStorage | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const cache = JSON.parse(raw) as unknown;
    if (
      !isDictStorage(cache) ||
      cache.ts > Date.now() ||
      Date.now() - cache.ts > CACHE_TTL
    ) {
      clearCacheFromStorage();
      return null;
    }
    dictStore.value = cache.data;
    loadedAll.value = true;
    storedVersion = cache.version;
    return cache;
  } catch {
    clearCacheFromStorage();
    return null;
  }
}

function saveCacheToStorage(nextVersion?: number) {
  if (nextVersion !== undefined) {
    storedVersion = nextVersion;
  }
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        data: dictStore.value,
        ts: Date.now(),
        version: storedVersion,
      }),
    );
  } catch {
    // localStorage 满了或不可用，静默忽略
  }
}

export async function ensureAllDictsLoaded() {
  if (loadedAll.value) return;
  if (loadingPromise.value) {
    await loadingPromise.value;
    return;
  }

  const batch = loadBatchToken;

  loadingPromise.value = (async () => {
    const cache = loadCacheFromStorage();
    // 版本探测失败（后端未升级/网络异常）时退回 TTL 行为，不阻塞加载
    const remoteVersion = await getDictVersion().catch(() => undefined);
    if (batch !== loadBatchToken) return;
    if (
      cache &&
      remoteVersion !== undefined &&
      cache.version === remoteVersion
    ) {
      // 远端版本未变，缓存仍然新鲜，跳过全量拉取
      return;
    }
    if (cache && remoteVersion === undefined) {
      return;
    }
    const items = await getAllDictItems();
    if (batch !== loadBatchToken) return;
    dictStore.value = normalizeDictStore(items);
    loadedAll.value = true;
    saveCacheToStorage(remoteVersion);
  })().finally(() => {
    loadingPromise.value = null;
  });
  await loadingPromise.value;
}

export async function ensureDictsLoaded(typeCodes: string[]) {
  const batch = loadBatchToken;
  const normalizedTypeCodes = [...new Set(typeCodes)];
  if (!loadedAll.value && Object.keys(dictStore.value).length === 0) {
    loadCacheFromStorage();
  }

  const missingCodes = normalizedTypeCodes.filter(
    (typeCode) => !hasLoadedDictItems(typeCode),
  );
  if (missingCodes.length === 0) return;

  const requestCodes = missingCodes.filter(
    (typeCode) => !typeLoadingPromises.has(typeCode),
  );
  if (requestCodes.length > 0) {
    const request = getDictItemsByTypeCodes(requestCodes)
      .then((items) => {
        // refreshDicts/跨 tab 变更已让本次响应过期，迟到的旧数据不再写入
        if (batch !== loadBatchToken) return;
        replaceDictStore(requestCodes, items);
        if (loadedAll.value) saveCacheToStorage();
      })
      .finally(() => {
        requestCodes.forEach((typeCode) =>
          typeLoadingPromises.delete(typeCode),
        );
      });
    requestCodes.forEach((typeCode) =>
      typeLoadingPromises.set(typeCode, request),
    );
  }

  await Promise.all(
    missingCodes
      .map((typeCode) => typeLoadingPromises.get(typeCode))
      .filter((request): request is Promise<void> => request !== undefined),
  );
}

export async function refreshDicts(typeCodes?: string[]) {
  loadBatchToken += 1;
  const batch = loadBatchToken;
  localStorage.removeItem(CACHE_KEY);
  loadedAll.value = false;
  if (!typeCodes || typeCodes.length === 0) {
    const remoteVersion = await getDictVersion().catch(() => undefined);
    const items = await getAllDictItems();
    if (batch !== loadBatchToken) return;
    dictStore.value = normalizeDictStore(items);
    loadedAll.value = true;
    saveCacheToStorage(remoteVersion);
    return;
  }
  const normalizedTypeCodes = [...new Set(typeCodes)];
  const items = await getDictItemsByTypeCodes(normalizedTypeCodes);
  if (batch !== loadBatchToken) return;
  replaceDictStore(normalizedTypeCodes, items);
  saveCacheToStorage();
}

export function getDictOptions<T extends DictValue = string>(
  typeCode: string,
  parser?: DictValueParser<T>,
): DictOption<T>[] {
  return getTypeItems(typeCode).map((item) => ({
    label: getItemLabel(item),
    value: parser ? parser(item.value) : (item.value as T),
    colorType: item.colorType,
    cssClass: item.cssClass,
    tagType: item.tagType,
  }));
}

export function getDictItem(typeCode: string, value: DictValue) {
  return getTypeItems(typeCode).find((item) =>
    isSameDictValue(value, item.value),
  );
}

const missingDictWarnings = new Set<string>();

export function getDictLabel(typeCode: string, value: DictValue) {
  const item = getDictItem(typeCode, value);
  if (!item) {
    // 该字典类型尚未加载时，渲染阶段的首次访问属于正常时序，不应误报。
    // 只有类型已加载、但码值确实缺失时才提示（避免拼写错误被静默回退掩盖）。
    if (import.meta.env.DEV && hasLoadedDictItems(typeCode)) {
      const key = `${typeCode}:${String(value)}`;
      if (!missingDictWarnings.has(key)) {
        missingDictWarnings.add(key);
        console.warn(`[dict] 未配置的字典码值: ${typeCode} = ${String(value)}`);
      }
    }
    return toDictValue(value);
  }
  return getItemLabel(item);
}

export function getDictTagProps(
  typeCode: string,
  value: DictValue,
): DictTagProps {
  const item = getDictItem(typeCode, value);
  return {
    color: toTagColor(item?.colorType),
    class: item?.cssClass,
    className: item?.cssClass,
  };
}

export function useDict<T extends DictValue = string>(
  typeCode: string,
  parser?: DictValueParser<T>,
) {
  const items = computed(() => getTypeItems(typeCode));
  const options = computed(() => getDictOptions(typeCode, parser));

  return {
    items,
    options,
    load: () => ensureDictsLoaded([typeCode]),
    refresh: () => refreshDicts([typeCode]),
    getItem: (value: DictValue) => getDictItem(typeCode, value),
    getLabel: (value: DictValue) => getDictLabel(typeCode, value),
    getTagProps: (value: DictValue) => getDictTagProps(typeCode, value),
  };
}

export const dictValueParser = {
  boolean: parseBooleanDictValue,
  number: Number,
  smart: parseDictValue,
} as const;
