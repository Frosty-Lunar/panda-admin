import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getMyLoginLogsApi } from './auth';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('#/api/request', () => ({
  requestClient: { get },
}));

describe('getMyLoginLogsApi', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('normalizes a numeric-string total at the API boundary', async () => {
    const records = [{ browser: 'Chrome', id: '1' }];
    get.mockResolvedValue({ records, total: '91' });

    await expect(
      getMyLoginLogsApi({ pageNo: 2, pageSize: 5 }),
    ).resolves.toEqual({ records, total: 91 });
    expect(get).toHaveBeenCalledWith('/auth/login-logs', {
      params: { pageNo: 2, pageSize: 5 },
    });
  });

  it.each([
    [
      { records: undefined, total: undefined },
      { records: [], total: 0 },
    ],
    [
      { records: [], total: 'invalid' },
      { records: [], total: 0 },
    ],
    [
      { records: [], total: 8 },
      { records: [], total: 8 },
    ],
  ])('returns a safe page result for %o', async (wire, expected) => {
    get.mockResolvedValue(wire);

    await expect(
      getMyLoginLogsApi({ pageNo: 1, pageSize: 5 }),
    ).resolves.toEqual(expected);
  });
});
