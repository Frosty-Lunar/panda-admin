import { describe, expect, it, vi } from 'vitest';

import { getDictItemsByTypeCodes } from './dictItem';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('#/api/request', () => ({
  requestClient: { get },
}));

describe('getDictItemsByTypeCodes', () => {
  it('passes dictionary codes as query parameters so reserved URL characters are encoded by the client', () => {
    void getDictItemsByTypeCodes(['system/a', 'name&value']);

    expect(get).toHaveBeenCalledWith('/dict-item/by-type-codes', {
      params: { codes: 'system/a,name&value' },
    });
  });
});
