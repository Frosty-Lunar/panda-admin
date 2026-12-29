import { describe, expect, it, vi } from 'vitest';

import { cleanExpiredApiLogs } from './api-log';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('#/api/request', () => ({
  requestClient: { post },
}));

describe('cleanExpiredApiLogs', () => {
  it('passes retention days through request parameters', () => {
    cleanExpiredApiLogs(3650);

    expect(post).toHaveBeenCalledWith(
      '/monitor/api-log/cleanExpired',
      undefined,
      {
        params: { days: 3650 },
      },
    );
  });

  it('uses the documented 30-day default', () => {
    cleanExpiredApiLogs();

    expect(post).toHaveBeenCalledWith(
      '/monitor/api-log/cleanExpired',
      undefined,
      {
        params: { days: 30 },
      },
    );
  });
});
