import type { SystemFileCenterApi } from '#/api/system/file-center';

import { describe, expect, it } from 'vitest';

import {
  classifyObjectPreview,
  normalizeObjectExtension,
  resolveBlobPreviewCategory,
} from './preview-classifier';

function object(
  name: string,
  previewCategory: SystemFileCenterApi.PreviewCategory,
  previewable = true,
): SystemFileCenterApi.ObjectItem {
  return {
    key: name,
    name,
    previewable,
    previewCategory,
    size: 12,
  };
}

describe('preview classifier', () => {
  it.each([
    ['photo.webp', 'IMAGE'],
    ['report.pdf', 'PDF'],
    ['notes.TXT', 'TEXT'],
    ['workbook.xlsx', 'SHEET'],
    ['slides.pptx', 'SLIDE'],
    ['voice.mp3', 'AUDIO'],
    ['movie.webm', 'VIDEO'],
    ['letter.docx', 'WORD'],
  ] as const)('classifies %s as %s', (name, expected) => {
    expect(classifyObjectPreview(object(name, expected))).toBe(expected);
  });

  it.each(['payload.html', 'vector.svg', 'macro.xlsm', 'script.js'])(
    'always degrades dangerous file %s',
    (name) => {
      expect(classifyObjectPreview(object(name, 'TEXT'))).toBe('UNSUPPORTED');
    },
  );

  it('honors a backend preview denial even for a known extension', () => {
    expect(classifyObjectPreview(object('large.pdf', 'PDF', false))).toBe(
      'UNSUPPORTED',
    );
  });

  it('normalizes only the filename extension and not the object key', () => {
    expect(
      normalizeObjectExtension({
        extension: undefined,
        name: String.raw`../目录/a b%?#\archive.JSON`,
      }),
    ).toBe('json');
  });

  it.each(['PDF', '.PDF'])(
    'normalizes an explicit %s extension',
    (extension) => {
      expect(normalizeObjectExtension({ extension, name: 'opaque-key' })).toBe(
        'pdf',
      );
    },
  );

  it('resolves an ambiguous OGG category from the authorized Blob MIME', () => {
    expect(
      resolveBlobPreviewCategory('AUDIO', new Blob([], { type: 'video/ogg' })),
    ).toBe('VIDEO');
    expect(
      resolveBlobPreviewCategory('VIDEO', new Blob([], { type: 'audio/ogg' })),
    ).toBe('AUDIO');
  });
});
