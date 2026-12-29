const ALLOWED_TAGS = new Set([
  'A',
  'B',
  'BLOCKQUOTE',
  'BR',
  'CODE',
  'EM',
  'H1',
  'H2',
  'H3',
  'I',
  'LI',
  'OL',
  'P',
  'PRE',
  'SPAN',
  'STRONG',
  'U',
  'UL',
]);

const DROP_CONTENT_TAGS = new Set([
  'EMBED',
  'FORM',
  'IFRAME',
  'MATH',
  'NOSCRIPT',
  'OBJECT',
  'SCRIPT',
  'STYLE',
  'SVG',
  'TEMPLATE',
]);

function getSafeHref(href: string): string | undefined {
  const value = href.trim();
  if (
    !value ||
    value.includes('\\') ||
    containsControlCharacter(value) ||
    value.startsWith('//')
  ) {
    return;
  }
  if (value.startsWith('#') || value.startsWith('/')) return value;

  try {
    const url = new URL(value);
    if (
      ['http:', 'https:'].includes(url.protocol) &&
      url.hostname &&
      !url.username &&
      !url.password
    ) {
      return url.href;
    }
    return url.protocol === 'mailto:' ? url.href : undefined;
  } catch {
    // Ignore malformed absolute URLs.
  }

  return undefined;
}

function containsControlCharacter(value: string): boolean {
  return [...value].some((character) => {
    const codePoint = character.codePointAt(0);
    return codePoint !== undefined && (codePoint <= 31 || codePoint === 127);
  });
}

/** 清理通知富文本，仅保留展示所需标签和安全链接。 */
function sanitizeNotificationHtml(html: string): string {
  if (!html) return '';

  const template = document.createElement('template');
  template.innerHTML = html;
  const elements = [...template.content.querySelectorAll('*')];

  for (const element of elements) {
    if (DROP_CONTENT_TAGS.has(element.tagName)) {
      element.remove();
      continue;
    }
    if (!ALLOWED_TAGS.has(element.tagName)) {
      element.replaceWith(...element.childNodes);
      continue;
    }

    const sourceHref =
      element instanceof HTMLAnchorElement
        ? (element.getAttribute('href') ?? '')
        : '';
    for (const attribute of [...element.attributes]) {
      element.removeAttribute(attribute.name);
    }

    if (element instanceof HTMLAnchorElement) {
      const safeHref = getSafeHref(sourceHref);
      if (!safeHref) {
        element.replaceWith(...element.childNodes);
        continue;
      }
      element.setAttribute('href', safeHref);
      element.setAttribute('rel', 'noopener noreferrer');
      element.setAttribute('target', '_blank');
    }
  }

  return template.innerHTML;
}

/** 将通知 HTML 转为安全的单行文本摘要。 */
function notificationHtmlToText(html: string): string {
  if (!html) return '';
  const template = document.createElement('template');
  template.innerHTML = sanitizeNotificationHtml(html);
  return (template.content.textContent ?? '').replaceAll(/\s+/g, ' ').trim();
}

export { notificationHtmlToText, sanitizeNotificationHtml };
