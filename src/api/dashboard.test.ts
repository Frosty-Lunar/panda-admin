import { describe, expect, it, vi } from 'vitest';

import { normalizeAnalysisData } from './dashboard';

vi.mock('#/api/request', () => ({
  requestClient: { get: vi.fn() },
}));

describe('normalizeAnalysisData', () => {
  it('converts backend Long strings and preserves the semantic analysis contract', () => {
    const data = normalizeAnalysisData({
      overview: {
        announcements: { totalValue: '4', value: '0' },
        logins: { totalValue: '85', value: '2' },
        user: { totalValue: '2', value: '0' },
        visits: { totalValue: '11917', value: '38' },
      },
      trends: {
        successData: ['0', '32', 6],
        failedData: ['0', '1'],
      },
      monthlyVisits: [
        { period: '2025-09', value: '0' },
        { period: '2025-10', value: 39 },
      ],
      browserDistribution: [
        { name: 'Chrome', value: '11901' },
        { name: 'Other', value: 17 },
      ],
      requestMethodDistribution: [
        { name: 'GET', value: '11654' },
        { name: 'POST', value: 264 },
      ],
      loginPlatformDistribution: [{ name: 'Windows', value: '83' }],
    });

    expect(data.overview.logins).toEqual({ totalValue: 85, value: 2 });
    expect(data.overview.announcements).toEqual({ totalValue: 4, value: 0 });
    expect(data.trends.successData).toEqual([0, 32, 6]);
    expect(data.monthlyVisits).toEqual([
      { period: '2025-09', value: 0 },
      { period: '2025-10', value: 39 },
    ]);
    expect(data.browserDistribution).toEqual([
      { name: 'Chrome', value: 11_901 },
      { name: 'Other', value: 17 },
    ]);
    expect(data.requestMethodDistribution).toEqual([
      { name: 'GET', value: 11_654 },
      { name: 'POST', value: 264 },
    ]);
    expect(data.loginPlatformDistribution).toEqual([
      { name: 'Windows', value: 83 },
    ]);
  });
});
