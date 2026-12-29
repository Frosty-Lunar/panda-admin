import { describe, expect, it } from 'vitest';

import { resolveNotificationLink } from './notification-link';

describe('notification link resolver', () => {
  it('accepts internal absolute routes and HTTP(S) links', () => {
    expect(resolveNotificationLink(' /monitor/online-user?tab=all ')).toEqual({
      kind: 'internal',
      value: '/monitor/online-user?tab=all',
    });
    expect(resolveNotificationLink('https://example.com/docs')).toEqual({
      kind: 'external',
      value: 'https://example.com/docs',
    });
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html,boom',
    '//example.com',
    String.raw`/\\example.com`,
    'https://user:pass@example.com',
    'https://example.com\nnext',
  ])('rejects unsafe notification link %s', (link) => {
    expect(resolveNotificationLink(link)).toBeUndefined();
  });
});
