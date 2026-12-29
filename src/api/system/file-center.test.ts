// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  downloadFileCenterObject,
  listFileCenterObjects,
  previewFileCenterObject,
} from './file-center';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));

vi.mock('#/api/request', () => ({ requestClient: { get, post } }));

describe('file center API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('passes the exact opaque key and storage boundary to preview', async () => {
    const key = String.raw`目录/../a b%?#\文档.pdf`;
    const blob = new Blob(['pdf'], { type: 'application/pdf' });
    post.mockResolvedValueOnce(blob);

    await expect(
      previewFileCenterObject({ objectKey: key, storageConfigId: 'oss-2' }),
    ).resolves.toBe(blob);

    expect(post).toHaveBeenCalledWith(
      '/file-center/objects/preview',
      { objectKey: key, storageConfigId: 'oss-2' },
      expect.objectContaining({
        responseReturn: 'body',
        responseType: 'blob',
      }),
    );
  });

  it('keeps the continuation token scoped in the list body', async () => {
    const response = {
      directories: [],
      directory: 'reports/',
      objects: [],
      root: '',
      storageId: 9,
      truncated: false,
    };
    vi.mocked(post).mockResolvedValueOnce(response);

    await listFileCenterObjects({
      continuationToken: 'opaque+/=',
      directory: 'reports/',
      namePrefix: '2026 ',
      storageConfigId: 9,
      pageSize: 100,
    });

    expect(post).toHaveBeenCalledWith(
      '/file-center/objects/list',
      {
        continuationToken: 'opaque+/=',
        directory: 'reports/',
        namePrefix: '2026 ',
        storageConfigId: 9,
        pageSize: 100,
      },
      { signal: undefined },
    );
  });

  it('decodes CommonResult errors returned by Blob endpoints', async () => {
    vi.mocked(post).mockResolvedValueOnce(
      new Blob([JSON.stringify({ code: 403, message: 'No download access' })], {
        type: 'application/json',
      }),
    );

    const request = downloadFileCenterObject({
      objectKey: 'private.txt',
      storageConfigId: 1,
    });

    await expect(request).rejects.toMatchObject({
      code: 403,
      message: 'No download access',
      name: 'FileCenterBinaryError',
    });
  });

  it('decodes CommonResult Blob errors rejected by the request client', async () => {
    vi.mocked(post).mockRejectedValueOnce({
      response: {
        data: new Blob(
          [JSON.stringify({ code: 404, message: 'Object not found' })],
          { type: 'application/json' },
        ),
      },
    });

    await expect(
      previewFileCenterObject({ objectKey: 'missing.txt', storageConfigId: 1 }),
    ).rejects.toMatchObject({
      code: 404,
      message: 'Object not found',
      name: 'FileCenterBinaryError',
    });
  });
});
