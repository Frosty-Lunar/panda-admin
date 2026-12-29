import type { Preferences } from '@panda/preferences';

import schema from './ui-preferences-schema.json';

export interface UiPreferenceDocument {
  schemaVersion: number;
  skinId: null | string;
  layout: Record<string, unknown>;
  general: Record<string, unknown>;
}
export type PreferenceScope = 'all' | 'general' | 'layout' | 'skin';
export const emptyDocument = (): UiPreferenceDocument => ({
  schemaVersion: 1,
  skinId: null,
  layout: {},
  general: {},
});
export const skinIds = schema.skinIds;

function valid(rule: unknown, value: unknown): boolean {
  if (Array.isArray(rule)) {
    return typeof rule[0] === 'number'
      ? typeof value === 'number' &&
          Number.isInteger(value) &&
          value >= rule[0] &&
          value <= rule[1]
      : rule.includes(value);
  }
  if (rule === 'boolean') return typeof value === 'boolean';
  if (rule === 'widget-order')
    return (
      Array.isArray(value) &&
      value.length <= 10 &&
      new Set(value).size === value.length &&
      value.every((v) =>
        [
          'fullscreen',
          'globalSearch',
          'languageToggle',
          'lockScreenBtn',
          'logoutBtn',
          'notification',
          'preferences',
          'refresh',
          'themeToggle',
          'timezone',
        ].includes(v),
      )
    );
  if (typeof value !== 'string' || value.length > 100) return false;
  switch (rule) {
    case 'color': {
      return (
        /^#[\da-f]{3,8}$/i.test(value) ||
        /^(?:hsl|rgb)a?\([0-9.,% /+-]+\)$/i.test(value)
      );
    }
    case 'radius': {
      return /^(?:0(?:\.[0-9]{1,3})?|1(?:\.0{1,3})?)$/.test(value);
    }
    case 'theme-name': {
      return /^[a-z][a-z0-9-]{0,39}$/.test(value);
    }
    case 'text': {
      return true;
    }
    case 'timezone': {
      try {
        new Intl.DateTimeFormat('en', { timeZone: value });
        return true;
      } catch {
        return false;
      }
    }
    default: {
      return false;
    }
  }
}

export function sanitizeGroup(
  group: 'general' | 'layout',
  input: unknown,
): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  return Object.fromEntries(
    Object.entries(schema[group]).flatMap(([path, rule]) => {
      const value = (input as Record<string, unknown>)[path];
      return valid(rule, value)
        ? [[path, Array.isArray(value) ? [...value] : value]]
        : [];
    }),
  );
}

export function normalizeDocument(
  input: UiPreferenceDocument,
): UiPreferenceDocument {
  if (input.schemaVersion !== 1)
    throw new Error('Unsupported preference version');
  return {
    schemaVersion: 1,
    skinId:
      input.skinId && skinIds.includes(input.skinId) ? input.skinId : null,
    layout: sanitizeGroup('layout', input.layout),
    general: sanitizeGroup('general', input.general),
  };
}

export function snapshotPreferences(source: Preferences) {
  const collect = (group: 'general' | 'layout') =>
    sanitizeGroup(
      group,
      Object.fromEntries(
        Object.keys(schema[group]).map((path) => {
          const [section, key] = path.split('.') as [keyof Preferences, string];
          return [
            path,
            (source[section] as unknown as Record<string, unknown>)[key],
          ];
        }),
      ),
    );
  return { layout: collect('layout'), general: collect('general') };
}

export function expandPreferences(
  layout: Record<string, unknown>,
  general: Record<string, unknown>,
) {
  const result: Record<string, Record<string, unknown>> = {};
  for (const [path, value] of Object.entries({
    ...sanitizeGroup('layout', layout),
    ...sanitizeGroup('general', general),
  })) {
    const [section, key] = path.split('.') as [string, string];
    (result[section] ??= {})[key] = value;
  }
  return result;
}

/** Capture only changed user choices; defaults remain upgradeable. */
export function captureChanges(
  document: UiPreferenceDocument,
  before: ReturnType<typeof snapshotPreferences>,
  after: ReturnType<typeof snapshotPreferences>,
  mobile: boolean,
) {
  const next = structuredClone(document);
  for (const group of ['layout', 'general'] as const) {
    for (const [key, value] of Object.entries(after[group])) {
      if (mobile && (key.startsWith('sidebar.') || key === 'app.layout'))
        continue;
      if (JSON.stringify(value) !== JSON.stringify(before[group][key]))
        next[group][key] = value;
    }
  }
  return next;
}
