import type { SystemFileCenterApi } from '#/api/system/file-center';

const DANGEROUS_EXTENSIONS = new Set([
  'bat',
  'cmd',
  'com',
  'exe',
  'hta',
  'htm',
  'html',
  'js',
  'mjs',
  'msi',
  'ps1',
  'svg',
  'vbs',
  'xlsm',
]);

const CATEGORY_EXTENSIONS: Record<
  Exclude<SystemFileCenterApi.PreviewCategory, 'UNSUPPORTED'>,
  ReadonlySet<string>
> = {
  AUDIO: new Set(['m4a', 'mp3', 'ogg', 'wav']),
  IMAGE: new Set(['bmp', 'gif', 'jpeg', 'jpg', 'png', 'webp']),
  PDF: new Set(['pdf']),
  SHEET: new Set(['xls', 'xlsx']),
  SLIDE: new Set(['pptx']),
  TEXT: new Set([
    'conf',
    'css',
    'csv',
    'ini',
    'java',
    'json',
    'log',
    'md',
    'properties',
    'sql',
    'toml',
    'ts',
    'txt',
    'vue',
    'xml',
    'yaml',
    'yml',
  ]),
  VIDEO: new Set(['mp4', 'ogg', 'webm']),
  WORD: new Set(['docx']),
};

export function normalizeObjectExtension(
  object: Pick<SystemFileCenterApi.ObjectItem, 'extension' | 'name'>,
) {
  const supplied = object.extension?.trim().replace(/^\./, '').toLowerCase();
  if (supplied) return supplied;
  const filename = object.name.split('/').at(-1) ?? object.name;
  const dotIndex = filename.lastIndexOf('.');
  return dotIndex > 0 ? filename.slice(dotIndex + 1).toLowerCase() : '';
}

export function classifyObjectPreview(
  object: Pick<
    SystemFileCenterApi.ObjectItem,
    'extension' | 'name' | 'previewable' | 'previewCategory'
  >,
): SystemFileCenterApi.PreviewCategory {
  const extension = normalizeObjectExtension(object);
  if (DANGEROUS_EXTENSIONS.has(extension)) return 'UNSUPPORTED';
  if (!object.previewable || object.previewCategory === 'UNSUPPORTED') {
    return 'UNSUPPORTED';
  }

  const declared = object.previewCategory;
  if (CATEGORY_EXTENSIONS[declared]?.has(extension)) return declared;

  for (const [category, extensions] of Object.entries(CATEGORY_EXTENSIONS)) {
    if (extensions.has(extension)) {
      return category as Exclude<
        SystemFileCenterApi.PreviewCategory,
        'UNSUPPORTED'
      >;
    }
  }
  return 'UNSUPPORTED';
}

export function isOfficePreviewCategory(
  category: SystemFileCenterApi.PreviewCategory,
) {
  return ['PDF', 'SHEET', 'SLIDE', 'WORD'].includes(category);
}

export function resolveBlobPreviewCategory(
  category: SystemFileCenterApi.PreviewCategory,
  blob: Blob,
): SystemFileCenterApi.PreviewCategory {
  if (category !== 'AUDIO' && category !== 'VIDEO') return category;
  const mime = blob.type.toLowerCase();
  if (mime.startsWith('audio/')) return 'AUDIO';
  if (mime.startsWith('video/')) return 'VIDEO';
  return category;
}
