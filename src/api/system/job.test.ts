import { describe, expect, it, vi } from 'vitest';

import { cleanSystemJobLogs } from './job';

const { del } = vi.hoisted(() => ({ del: vi.fn() }));

vi.mock('#/api/request', () => ({
  requestClient: { delete: del },
}));

describe('cleanSystemJobLogs', () => {
  it('passes the required job ID as request parameters', () => {
    void cleanSystemJobLogs(1);

    expect(del).toHaveBeenCalledWith('/job/log/clean', {
      params: { jobId: 1 },
    });
  });
});
