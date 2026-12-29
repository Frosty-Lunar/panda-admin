import { computed } from 'vue';

import { afterEach, describe, expect, it, vi } from 'vitest';

const { getAllDictItems, getDictItemsByTypeCodes, getDictVersion } = vi.hoisted(
  () => ({
    getAllDictItems: vi.fn(),
    getDictItemsByTypeCodes: vi.fn(),
    getDictVersion: vi.fn(),
  }),
);

vi.mock('#/api/system/dictItem', () => ({
  getAllDictItems,
  getDictItemsByTypeCodes,
  getDictVersion,
}));

const CACHE_KEY = 'PANDA:DICT_STORE:I18N';

function validItem(typeCode: string, value: string, labelZhCn: string) {
  return {
    dictItemId: 1,
    dictTypeId: 1,
    typeCode,
    labelZhCn,
    labelEn: labelZhCn,
    value,
    status: 0,
    sort: 1,
  };
}

function seedCache(data: Record<string, unknown[]>, version?: number) {
  localStorage.setItem(
    CACHE_KEY,
    JSON.stringify({ data, ts: Date.now(), version }),
  );
}

afterEach(() => {
  localStorage.clear();
  vi.resetModules();
  vi.clearAllMocks();
});

describe('reactive option source (form schema contract)', () => {
  // 表单 schema 的 componentProps 函数在 form-field 的 computed 内求值并读取字典
  // store——该测试锁定"computed 读取 → store 填充后自动重算"的响应式契约,
  // 这是搜索表单下拉在字典异步加载后自动出码值的机制基础。
  it('recomputes getDictOptions when the dict store fills in', async () => {
    getDictItemsByTypeCodes.mockResolvedValue([
      validItem('contract_type', '1', '成功'),
    ]);
    // vi.resetModules 后需重新加载模块以获得全新字典 store(模块加载边界测试)
    const { ensureDictsLoaded, getDictOptions } = await import('./useDict');

    const source = computed(() => getDictOptions('contract_type'));
    expect(source.value).toHaveLength(0);

    await ensureDictsLoaded(['contract_type']);

    expect(source.value).toEqual([
      expect.objectContaining({ label: '成功', value: '1' }),
    ]);
  });
});

describe('ensureDictsLoaded', () => {
  it('memoizes an empty dictionary type instead of refetching it on every consumer mount', async () => {
    getDictItemsByTypeCodes.mockResolvedValue([]);
    const { ensureDictsLoaded } = await import('./useDict');

    await ensureDictsLoaded(['empty_type']);
    await ensureDictsLoaded(['empty_type']);

    expect(getDictItemsByTypeCodes).toHaveBeenCalledTimes(1);
    expect(getDictItemsByTypeCodes).toHaveBeenCalledWith(['empty_type']);
  });

  it('clears an incomplete cache entry and reloads the requested dictionary data', async () => {
    localStorage.setItem(
      'PANDA:DICT_STORE:I18N',
      JSON.stringify({
        data: {
          system_user_sex: [
            {
              typeCode: 'system_user_sex',
              value: '1',
            },
          ],
        },
        ts: Date.now(),
      }),
    );
    getDictItemsByTypeCodes.mockResolvedValue([]);
    const { ensureDictsLoaded } = await import('./useDict');

    await ensureDictsLoaded(['system_user_sex']);

    expect(getAllDictItems).not.toHaveBeenCalled();
    expect(getDictItemsByTypeCodes).toHaveBeenCalledWith(['system_user_sex']);
    expect(localStorage.getItem('PANDA:DICT_STORE:I18N')).toBeNull();
  });

  it('rejects incomplete API data without treating the dictionary type as loaded', async () => {
    getDictItemsByTypeCodes.mockResolvedValueOnce([
      {
        typeCode: 'system_user_sex',
        value: '1',
      },
    ]);
    const { ensureDictsLoaded } = await import('./useDict');

    await expect(ensureDictsLoaded(['system_user_sex'])).rejects.toThrow(
      '字典接口返回了不完整或无效的数据',
    );

    getDictItemsByTypeCodes.mockResolvedValueOnce([]);
    await ensureDictsLoaded(['system_user_sex']);

    expect(getDictItemsByTypeCodes).toHaveBeenCalledTimes(2);
  });
});

describe('ensureAllDictsLoaded version check', () => {
  it('skips the full fetch when the cached version matches the remote version', async () => {
    seedCache(
      { system_user_sex: [validItem('system_user_sex', '1', '男')] },
      7,
    );
    getDictVersion.mockResolvedValue(7);
    const { ensureAllDictsLoaded, getDictOptions } = await import('./useDict');

    await ensureAllDictsLoaded();

    expect(getDictVersion).toHaveBeenCalledTimes(1);
    expect(getAllDictItems).not.toHaveBeenCalled();
    expect(getDictOptions('system_user_sex')).toHaveLength(1);
  });

  it('refetches everything and stores the new version when the remote version moved on', async () => {
    seedCache(
      { system_user_sex: [validItem('system_user_sex', '1', '男')] },
      6,
    );
    getDictVersion.mockResolvedValue(7);
    getAllDictItems.mockResolvedValue([
      validItem('system_user_sex', '2', '女'),
    ]);
    const { ensureAllDictsLoaded, getDictOptions } = await import('./useDict');

    await ensureAllDictsLoaded();

    expect(getAllDictItems).toHaveBeenCalledTimes(1);
    expect(getDictOptions('system_user_sex')[0]?.label).toBe('女');
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}');
    expect(cache.version).toBe(7);
  });

  it('falls back to the TTL behaviour when the version endpoint is unavailable', async () => {
    seedCache({ system_user_sex: [validItem('system_user_sex', '1', '男')] });
    getDictVersion.mockRejectedValue(new Error('backend not upgraded yet'));
    const { ensureAllDictsLoaded, getDictOptions } = await import('./useDict');

    await ensureAllDictsLoaded();

    expect(getAllDictItems).not.toHaveBeenCalled();
    expect(getDictOptions('system_user_sex')).toHaveLength(1);
  });

  it('refetches once for a legacy cache without a stored version', async () => {
    seedCache({ system_user_sex: [validItem('system_user_sex', '1', '男')] });
    getDictVersion.mockResolvedValue(7);
    getAllDictItems.mockResolvedValue([
      validItem('system_user_sex', '2', '女'),
    ]);
    const { ensureAllDictsLoaded } = await import('./useDict');

    await ensureAllDictsLoaded();

    expect(getAllDictItems).toHaveBeenCalledTimes(1);
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}');
    expect(cache.version).toBe(7);
  });
});

describe('stale in-flight responses', () => {
  it('discards a late per-type response when refreshDicts ran while it was pending', async () => {
    let resolveTypeFetch: (items: unknown[]) => void = () => {};
    getDictItemsByTypeCodes.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveTypeFetch = resolve;
        }),
    );
    getDictVersion.mockResolvedValue(2);
    const { ensureDictsLoaded, refreshDicts, getDictOptions } =
      await import('./useDict');

    const pending = ensureDictsLoaded(['system_user_sex']);

    getAllDictItems.mockResolvedValue([
      validItem('system_user_sex', '1', '男'),
    ]);
    await refreshDicts();

    resolveTypeFetch([validItem('system_user_sex', '3', '迟到数据')]);
    await pending;

    expect(getDictOptions('system_user_sex')[0]?.label).toBe('男');
  });
});
