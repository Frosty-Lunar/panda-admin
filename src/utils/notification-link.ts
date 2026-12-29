export type NotificationLinkTarget =
  | { kind: 'external'; value: string }
  | { kind: 'internal'; value: string };

/**
 * Parses a notification link received from the server. Only absolute internal
 * routes and credential-free HTTP(S) URLs are allowed to trigger navigation.
 */
export function resolveNotificationLink(
  link: null | string | undefined,
): NotificationLinkTarget | undefined {
  const value = link?.trim();
  if (!value || containsControlCharacter(value)) return;

  if (value.startsWith('/')) {
    if (value.startsWith('//') || value.includes('\\')) return;
    return { kind: 'internal', value };
  }

  try {
    const url = new URL(value);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      !url.hostname ||
      url.username ||
      url.password
    ) {
      return;
    }
    return { kind: 'external', value: url.href };
  } catch {
    // Malformed URLs are intentionally ignored.
  }
}

function containsControlCharacter(value: string): boolean {
  return [...value].some((character) => {
    const codePoint = character.codePointAt(0);
    return codePoint !== undefined && (codePoint <= 31 || codePoint === 127);
  });
}
