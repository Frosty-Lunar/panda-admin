import { describe, expect, it } from 'vitest';

import {
  notificationHtmlToText,
  sanitizeNotificationHtml,
} from './notification-content';

describe('notification content utilities', () => {
  it('removes executable content and unsafe attributes', () => {
    const html = sanitizeNotificationHtml(
      '<p onclick="alert(1)">hello<script>alert(1)</script>' +
        '<img src=x onerror="alert(2)"><a href="javascript:alert(3)">bad</a></p>',
    );

    expect(html).toBe('<p>hellobad</p>');
  });

  it('keeps safe rich text links with protective attributes', () => {
    const html = sanitizeNotificationHtml(
      '<p><strong>notice</strong> <a href="https://example.com/path">open</a></p>',
    );

    expect(html).toContain('<strong>notice</strong>');
    expect(html).toContain('href="https://example.com/path"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
  });

  it.each([
    '//example.com',
    String.raw`/\example.com`,
    'https://user:password@example.com',
    'https://example.com\nnext',
  ])('removes unsafe link target %s', (href) => {
    expect(
      sanitizeNotificationHtml(`<p><a href="${href}">unsafe</a></p>`),
    ).toBe('<p>unsafe</p>');
  });

  it('builds a decoded one-line text preview', () => {
    expect(notificationHtmlToText('<p>Hello&nbsp;<b>world</b></p>')).toBe(
      'Hello world',
    );
  });
});
