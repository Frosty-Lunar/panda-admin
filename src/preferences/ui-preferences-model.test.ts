import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  captureChanges,
  emptyDocument,
  expandPreferences,
  normalizeDocument,
  sanitizeGroup,
} from './ui-preferences-model';
import schema from './ui-preferences-schema.json';

describe('uI preference contract', () => {
  it('keeps the backend contract identical', () => {
    const backend = JSON.parse(
      readFileSync(
        resolve(
          process.cwd(),
          '../panda-boot/panda-modules/panda-system-core/src/main/resources/preferences/ui-preferences-schema.json',
        ),
        'utf8',
      ),
    );
    expect(backend).toEqual(schema);
  });
  it('rejects runtime/security fields and invalid values', () => {
    expect(
      sanitizeGroup('layout', {
        'app.isMobile': true,
        'app.accessMode': 'frontend',
        'sidebar.width': 9999,
        __proto__: {},
        'app.layout': 'header-nav',
      }),
    ).toEqual({ 'app.layout': 'header-nav' });
    expect(
      sanitizeGroup('general', {
        'theme.mode': 'invalid',
        'theme.colorPrimary': 'url(https://example.com)',
      }),
    ).toEqual({});
  });
  it('merges app layout and general choices without dropping either', () => {
    expect(
      expandPreferences(
        { 'app.layout': 'header-nav' },
        { 'app.locale': 'en-US' },
      ),
    ).toEqual({ app: { layout: 'header-nav', locale: 'en-US' } });
  });
  it('falls back for removed skins and refuses future schemas', () => {
    expect(
      normalizeDocument({ ...emptyDocument(), skinId: 'removed' }).skinId,
    ).toBeNull();
    expect(() =>
      normalizeDocument({ ...emptyDocument(), schemaVersion: 2 }),
    ).toThrow();
  });
  it('does not persist responsive mobile sidebar changes', () => {
    const before = { layout: { 'sidebar.collapsed': false }, general: {} };
    const after = {
      layout: { 'sidebar.collapsed': true },
      general: { 'theme.mode': 'light' },
    };
    const result = captureChanges(emptyDocument(), before, after, true);
    expect(result.layout).toEqual({});
    expect(result.general).toEqual({ 'theme.mode': 'light' });
  });
});
