import type { Router } from 'vue-router';

import { describe, expect, it } from 'vitest';

import { resolvePostAccessPath } from './resolve-home-path';

function routerWithPaths(paths: string[]): Router {
  return {
    resolve(path: string) {
      return {
        matched: paths.includes(path)
          ? [{ name: path }]
          : [{ name: 'FallbackNotFound' }],
      };
    },
  } as unknown as Router;
}

describe('resolvePostAccessPath', () => {
  it('keeps a first direct request once its backend route has been registered', () => {
    const result = resolvePostAccessPath(
      routerWithPaths(['/analytics/analytics', '/monitor/system']),
      '/monitor/system',
      '/analytics/analytics',
      [
        {
          name: 'AnalyticsRoot',
          path: '/analytics',
          children: [{ name: 'Analytics', path: '/analytics/analytics' }],
        },
      ],
      '/analytics',
    );

    expect(result).toBe('/monitor/system');
  });

  it('falls back to the configured home candidate when the requested path is still absent', () => {
    const result = resolvePostAccessPath(
      routerWithPaths(['/analytics/analytics']),
      '/monitor/system',
      '/analytics/analytics',
      [
        {
          name: 'AnalyticsRoot',
          path: '/analytics',
          children: [{ name: 'Analytics', path: '/analytics/analytics' }],
        },
      ],
      '/analytics',
    );

    expect(result).toBe('/analytics/analytics');
  });
});
