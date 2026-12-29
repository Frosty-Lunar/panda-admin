import type { SystemFileCenterApi } from '#/api/system/file-center';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as fileCenterApi from '#/api/system/file-center';

import { buildDirectoryBreadcrumbs, useFileCenter } from './use-file-center';

vi.mock('#/api/system/file-center', () => ({
  listFileCenterObjects: vi.fn(),
  listFileCenterStorages: vi.fn(),
}));

vi.mock('vue', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, onUnmounted: vi.fn() };
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolver) => {
    resolve = resolver;
  });
  return { promise, resolve };
}

function storage(
  id: number,
  name: string,
  active = false,
): SystemFileCenterApi.Storage {
  return {
    active,
    bucketName: `bucket-${id}`,
    capabilities: { browse: true, download: true, preview: true },
    id,
    name,
    storageType: 'S3_COMPATIBLE',
  };
}

function listing(
  storageId: number,
  names: string[],
  token?: string,
): SystemFileCenterApi.ObjectList {
  return {
    directories: [],
    directory: '',
    nextContinuationToken: token,
    objects: names.map((name) => ({
      key: name,
      name,
      previewable: true,
      previewCategory: 'TEXT',
      size: 1,
    })),
    root: '',
    storageId,
    truncated: Boolean(token),
  };
}

describe('useFileCenter', () => {
  beforeEach(() => vi.clearAllMocks());

  it('finishes storage loading after selecting the initial browsable storage', async () => {
    vi.mocked(fileCenterApi.listFileCenterStorages).mockResolvedValue([
      storage(1, 'one'),
    ]);
    vi.mocked(fileCenterApi.listFileCenterObjects).mockResolvedValue(
      listing(1, ['root.txt']),
    );
    const center = useFileCenter();

    await center.loadStorages();

    expect(center.storagesLoading.value).toBe(false);
    expect(center.selectedStorageId.value).toBe(1);
    expect(center.objects.value.map((item) => item.name)).toEqual(['root.txt']);
  });

  it('prefers the unique active storage while keeping other enabled storage browsable', async () => {
    vi.mocked(fileCenterApi.listFileCenterStorages).mockResolvedValue([
      storage(1, 'archive'),
      storage(2, 'uploads', true),
    ]);
    vi.mocked(fileCenterApi.listFileCenterObjects).mockResolvedValue(
      listing(2, ['active.txt']),
    );
    const center = useFileCenter();

    await center.loadStorages();

    expect(center.storages.value).toHaveLength(2);
    expect(center.activeStorage.value?.id).toBe(2);
    expect(center.selectedStorageId.value).toBe(2);
  });

  it('ignores a late response from the previously selected storage', async () => {
    const oldRequest = deferred<SystemFileCenterApi.ObjectList>();
    vi.mocked(fileCenterApi.listFileCenterObjects)
      .mockReturnValueOnce(oldRequest.promise)
      .mockResolvedValueOnce(listing(2, ['new.txt']));

    const center = useFileCenter();
    center.storages.value = [storage(1, 'old'), storage(2, 'new')];
    const switchingOld = center.selectStorage(1);
    const switchingNew = center.selectStorage(2);
    await switchingNew;
    oldRequest.resolve(listing(1, ['stale.txt']));
    await switchingOld;

    expect(center.selectedStorageId.value).toBe(2);
    expect(center.directory.value).toBe('');
    expect(center.namePrefix.value).toBe('');
    expect(center.objects.value.map((item) => item.name)).toEqual(['new.txt']);
  });

  it('resets directory, search, cursor, items and preview on storage switch', async () => {
    vi.mocked(fileCenterApi.listFileCenterObjects).mockResolvedValue(
      listing(2, []),
    );
    const center = useFileCenter();
    center.storages.value = [storage(1, 'one'), storage(2, 'two')];
    center.directory.value = 'nested/';
    center.namePrefix.value = 'report';
    center.continuationToken.value = 'token';
    center.objects.value = listing(1, ['old.txt']).objects;
    const [existingObject] = center.objects.value;
    if (!existingObject) {
      throw new Error('Expected a seeded object before switching storage');
    }
    center.openPreview(existingObject);

    await center.selectStorage(2);

    expect(center.directory.value).toBe('');
    expect(center.namePrefix.value).toBe('');
    expect(center.continuationToken.value).toBeUndefined();
    expect(center.selectedPreviewObject.value).toBeNull();
    expect(center.objects.value).toEqual([]);
  });

  it('appends continuation-token results without inventing a total', async () => {
    vi.mocked(fileCenterApi.listFileCenterObjects)
      .mockResolvedValueOnce(listing(1, ['one.txt'], 'next'))
      .mockResolvedValueOnce(listing(1, ['two.txt']));
    const center = useFileCenter();
    center.storages.value = [storage(1, 'one')];

    await center.selectStorage(1);
    await center.loadMore();

    expect(center.objects.value.map((item) => item.name)).toEqual([
      'one.txt',
      'two.txt',
    ]);
    expect(center.canLoadMore.value).toBe(false);
    expect(fileCenterApi.listFileCenterObjects).toHaveBeenLastCalledWith(
      expect.objectContaining({
        continuationToken: 'next',
        storageConfigId: 1,
      }),
      expect.any(Object),
    );
  });

  it('builds navigable breadcrumbs from slash-delimited prefixes', () => {
    expect(buildDirectoryBreadcrumbs('a/目录/')).toEqual([
      { label: '', prefix: '' },
      { label: 'a', prefix: 'a/' },
      { label: '目录', prefix: 'a/目录/' },
    ]);
  });
});
