import type { SystemFileCenterApi } from '#/api/system/file-center';

import { computed, onUnmounted, ref } from 'vue';

import {
  listFileCenterObjects,
  listFileCenterStorages,
} from '#/api/system/file-center';

const DEFAULT_PAGE_SIZE = 100;

export type FileTypeFilter =
  | 'ALL'
  | 'AUDIO'
  | 'DIRECTORY'
  | 'DOCUMENT'
  | 'IMAGE'
  | 'OTHER'
  | 'SHEET'
  | 'SLIDE'
  | 'TEXT'
  | 'VIDEO';

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError';
}

export interface FileCenterBreadcrumb {
  label: string;
  prefix: string;
}

export function buildDirectoryBreadcrumbs(
  directory: string,
): FileCenterBreadcrumb[] {
  const breadcrumbs: FileCenterBreadcrumb[] = [{ label: '', prefix: '' }];
  const segments = directory.split('/').filter(Boolean);
  let prefix = '';
  for (const segment of segments) {
    prefix += `${segment}/`;
    breadcrumbs.push({ label: segment, prefix });
  }
  return breadcrumbs;
}

export function useFileCenter() {
  const storages = ref<SystemFileCenterApi.Storage[]>([]);
  const selectedStorageId = ref<SystemFileCenterApi.Id>();
  const directory = ref('');
  const fileType = ref<FileTypeFilter>('ALL');
  const namePrefix = ref('');
  const directories = ref<SystemFileCenterApi.Directory[]>([]);
  const objects = ref<SystemFileCenterApi.ObjectItem[]>([]);
  const continuationToken = ref<string>();
  const truncated = ref(false);
  const selectedPreviewObject = ref<null | SystemFileCenterApi.ObjectItem>(
    null,
  );
  const storagesLoading = ref(false);
  const objectsLoading = ref(false);
  const loadingMore = ref(false);
  const storageError = ref<null | string>(null);
  const objectsError = ref<null | string>(null);

  let disposed = false;
  let generation = 0;
  let storageGeneration = 0;
  let listController: AbortController | undefined;

  const selectedStorage = computed(() =>
    storages.value.find((storage) =>
      sameStorageId(storage.id, selectedStorageId.value),
    ),
  );
  const activeStorage = computed(() =>
    storages.value.find((storage) => storage.active),
  );
  const breadcrumbs = computed(() =>
    buildDirectoryBreadcrumbs(directory.value),
  );
  const canLoadMore = computed(() =>
    Boolean(truncated.value && continuationToken.value),
  );

  function cancelListRequest() {
    listController?.abort();
    listController = undefined;
  }

  function resetObjectState() {
    directories.value = [];
    objects.value = [];
    continuationToken.value = undefined;
    truncated.value = false;
    objectsError.value = null;
    objectsLoading.value = false;
    loadingMore.value = false;
  }

  async function fetchObjects(append = false) {
    const storageId = selectedStorageId.value;
    if (storageId === undefined) return;
    if (append && (!continuationToken.value || loadingMore.value)) return;

    cancelListRequest();
    const controller = new AbortController();
    listController = controller;
    const requestGeneration = generation;
    const requestDirectory = directory.value;
    const requestNamePrefix = namePrefix.value;
    const requestToken = append ? continuationToken.value : undefined;

    append ? (loadingMore.value = true) : (objectsLoading.value = true);
    objectsError.value = null;
    try {
      const response = await listFileCenterObjects(
        {
          continuationToken: requestToken,
          directory: requestDirectory,
          namePrefix: requestNamePrefix || undefined,
          storageConfigId: storageId,
          pageSize: DEFAULT_PAGE_SIZE,
        },
        { signal: controller.signal },
      );
      if (
        disposed ||
        controller.signal.aborted ||
        requestGeneration !== generation ||
        !sameStorageId(selectedStorageId.value, storageId) ||
        directory.value !== requestDirectory ||
        namePrefix.value !== requestNamePrefix
      ) {
        return;
      }

      directories.value = append
        ? [...directories.value, ...response.directories]
        : response.directories;
      objects.value = append
        ? [...objects.value, ...response.objects]
        : response.objects;
      continuationToken.value = response.nextContinuationToken || undefined;
      truncated.value = response.truncated;
    } catch (error) {
      if (!controller.signal.aborted && !isAbortError(error)) {
        objectsError.value = errorMessage(error);
      }
    } finally {
      if (requestGeneration === generation) {
        objectsLoading.value = false;
        loadingMore.value = false;
      }
      if (listController === controller) listController = undefined;
    }
  }

  async function loadStorages() {
    const requestGeneration = ++storageGeneration;
    storagesLoading.value = true;
    storageError.value = null;
    try {
      const response = await listFileCenterStorages();
      if (disposed || requestGeneration !== storageGeneration) return;
      storages.value = response;
      const activeBrowsable = response.find(
        (item) => item.active && item.capabilities.browse,
      );
      const firstBrowsable = response.find((item) => item.capabilities.browse);
      const first = activeBrowsable ?? firstBrowsable ?? response[0];
      if (first) await selectStorage(first.id);
    } catch (error) {
      if (requestGeneration === storageGeneration) {
        storageError.value = errorMessage(error);
      }
    } finally {
      if (requestGeneration === storageGeneration)
        storagesLoading.value = false;
    }
  }

  async function selectStorage(storageId: SystemFileCenterApi.Id) {
    generation++;
    cancelListRequest();
    selectedStorageId.value = storageId;
    directory.value = '';
    fileType.value = 'ALL';
    namePrefix.value = '';
    selectedPreviewObject.value = null;
    resetObjectState();
    const storage = storages.value.find((item) =>
      sameStorageId(item.id, storageId),
    );
    if (storage?.capabilities.browse !== false) await fetchObjects();
  }

  async function openDirectory(prefix: string) {
    generation++;
    cancelListRequest();
    directory.value = prefix;
    namePrefix.value = '';
    selectedPreviewObject.value = null;
    resetObjectState();
    await fetchObjects();
  }

  async function searchObjects(value: string) {
    generation++;
    cancelListRequest();
    namePrefix.value = value;
    selectedPreviewObject.value = null;
    resetObjectState();
    await fetchObjects();
  }

  function selectFileType(value: FileTypeFilter) {
    fileType.value = value;
  }

  async function refreshObjects() {
    generation++;
    cancelListRequest();
    resetObjectState();
    await fetchObjects();
  }

  function openPreview(object: SystemFileCenterApi.ObjectItem) {
    selectedPreviewObject.value = object;
  }

  function closePreview() {
    selectedPreviewObject.value = null;
  }

  function dispose() {
    disposed = true;
    generation++;
    storageGeneration++;
    cancelListRequest();
    selectedPreviewObject.value = null;
  }

  onUnmounted(dispose);

  return {
    breadcrumbs,
    activeStorage,
    canLoadMore,
    continuationToken,
    directories,
    directory,
    fileType,
    loadingMore,
    namePrefix,
    objects,
    objectsError,
    objectsLoading,
    selectedPreviewObject,
    selectedStorage,
    selectedStorageId,
    storageError,
    storages,
    storagesLoading,
    closePreview,
    dispose,
    loadMore: () => fetchObjects(true),
    loadStorages,
    openDirectory,
    openPreview,
    refreshObjects,
    searchObjects,
    selectFileType,
    selectStorage,
  };
}

function sameStorageId(
  left?: SystemFileCenterApi.Id,
  right?: SystemFileCenterApi.Id,
) {
  return (
    left !== undefined && right !== undefined && String(left) === String(right)
  );
}
