<script lang="ts" setup>
import type { SystemFileCenterApi } from '#/api/system/file-center';

import { computed, onMounted, ref } from 'vue';

import { useAccess } from '@panda/access';
import { Page } from '@panda/common-ui';
import { IconifyIcon } from '@panda/icons';

import { CloudUpload } from '@panda-core/icons';
import { Button, message } from '@panda-core/shadcn-ui';

import { uploadFileApi } from '#/api/system/file';
import { downloadFileCenterObject } from '#/api/system/file-center';
import { StatusBadge } from '#/components/data-table';
import { $t } from '#/locales';
import { SYSTEM_PERMISSION_CODES } from '#/views/system/shared/permission-codes';

import { useFileCenter } from './composables/use-file-center';
import FilePreviewDrawer from './modules/file-preview-drawer.vue';
import ObjectBrowser from './modules/object-browser.vue';
import StorageSidebar from './modules/storage-sidebar.vue';

defineOptions({ name: 'SystemFileCenter' });

const center = useFileCenter();
const { hasAccessByCodes } = useAccess();
const permissionCodes = SYSTEM_PERMISSION_CODES.fileCenter;
const uploading = ref(false);
const uploadInputRef = ref<HTMLInputElement | null>(null);
const uploadAccept =
  '.jpg,.jpeg,.png,.gif,.webp,.pdf,.txt,.doc,.docx,.xls,.xlsx';

const canPreview = computed(
  () =>
    hasAccessByCodes([permissionCodes.preview]) &&
    center.selectedStorage.value?.capabilities.preview === true,
);
const canDownload = computed(
  () =>
    hasAccessByCodes([permissionCodes.download]) &&
    center.selectedStorage.value?.capabilities.download === true,
);
const hasUploadPermission = computed(() =>
  hasAccessByCodes([permissionCodes.upload]),
);
const browseDisabledReason = computed(
  () => center.selectedStorage.value?.capabilities.disabledReason,
);

async function downloadObject(object: SystemFileCenterApi.ObjectItem) {
  const storageId = center.selectedStorageId.value;
  if (storageId === undefined || !canDownload.value) return;
  try {
    const blob = await downloadFileCenterObject({
      objectKey: object.key,
      storageConfigId: storageId,
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = object.name;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  } catch (error) {
    message.error(
      error instanceof Error
        ? error.message
        : $t('page.system.fileCenter.downloadFailed'),
    );
  }
}

async function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!hasUploadPermission.value || !center.activeStorage.value) {
    message.warning($t('page.system.fileCenter.noActiveStorage'));
    return;
  }

  uploading.value = true;
  try {
    const result = await uploadFileApi(file, 'default');
    message.success(
      `${$t('page.system.fileCenter.uploadSuccess')}：${result.storageConfigName}`,
    );
    if (
      String(center.selectedStorageId.value) === String(result.storageConfigId)
    ) {
      await center.refreshObjects();
    }
  } catch (error) {
    message.error(
      error instanceof Error
        ? error.message
        : $t('page.system.fileCenter.uploadFailed'),
    );
  } finally {
    uploading.value = false;
  }
}

/** 点「上传」时打开隐藏的文件选择框 */
function pickFile() {
  uploadInputRef.value?.click();
}

onMounted(() => void center.loadStorages());
</script>

<template>
  <Page
    auto-content-height
    content-class="lg:!h-[var(--panda-content-height)] lg:!overflow-hidden"
  >
    <input
      ref="uploadInputRef"
      :accept="uploadAccept"
      class="hidden"
      type="file"
      @change="handleFileChange"
    />

    <main class="file-center-page">
      <div
        class="file-center-workbench flex min-h-0 flex-col overflow-hidden rounded-md border border-border bg-background"
      >
        <header class="file-center-heading">
          <div class="flex min-w-0 items-start gap-3">
            <span class="file-center-heading-icon" aria-hidden="true">
              <IconifyIcon icon="lucide:folders" class="text-xl" />
            </span>
            <div class="min-w-0">
              <h1>{{ $t('page.system.fileCenter.title') }}</h1>
              <p>{{ $t('page.system.fileCenter.description') }}</p>
            </div>
          </div>
          <div class="file-center-heading-actions">
            <StatusBadge
              v-if="center.activeStorage.value"
              class="max-w-[22rem]"
              tone="info"
            >
              <span class="truncate">
                {{ $t('page.system.fileCenter.uploadTarget') }}：{{
                  center.activeStorage.value.name
                }}
              </span>
            </StatusBadge>
            <Button
              v-if="hasUploadPermission"
              size="sm"
              :disabled="!center.activeStorage.value || uploading"
              @click="pickFile"
            >
              <CloudUpload class="size-4" />
              {{ uploading ? '上传中…' : $t('page.system.fileCenter.upload') }}
            </Button>
          </div>
        </header>

        <div class="file-center-layout">
          <aside class="file-center-sidebar">
            <StorageSidebar
              :directories="center.directories.value"
              :file-type="center.fileType.value"
              :loading="center.storagesLoading.value"
              :objects="center.objects.value"
              :selected-storage-id="center.selectedStorageId.value"
              :storages="center.storages.value"
              @select="center.selectStorage"
              @type-change="center.selectFileType"
            />
            <div
              v-if="center.storageError.value"
              class="mt-3 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm"
              role="alert"
            >
              <p class="font-medium text-destructive">
                {{ $t('page.system.fileCenter.storageLoadFailed') }}
              </p>
              <p class="mt-0.5 text-xs text-muted-foreground">
                {{ center.storageError.value }}
              </p>
            </div>
          </aside>

          <section class="file-center-content">
            <template v-if="center.selectedStorage.value">
              <div
                v-if="!center.selectedStorage.value.capabilities.browse"
                class="mb-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm"
                role="alert"
              >
                <p class="font-medium text-amber-700 dark:text-amber-300">
                  {{ $t('page.system.fileCenter.browseUnavailable') }}
                </p>
                <p class="mt-0.5 text-xs text-muted-foreground">
                  {{
                    browseDisabledReason ||
                    $t('page.system.fileCenter.browseUnavailableDescription')
                  }}
                </p>
              </div>

              <ObjectBrowser
                v-else
                :breadcrumbs="center.breadcrumbs.value"
                :can-download="canDownload"
                :can-load-more="center.canLoadMore.value"
                :can-preview="canPreview"
                :directories="center.directories.value"
                :error="center.objectsError.value"
                :file-type="center.fileType.value"
                :loading="center.objectsLoading.value"
                :loading-more="center.loadingMore.value"
                :name-prefix="center.namePrefix.value"
                :objects="center.objects.value"
                :storage-id="center.selectedStorageId.value"
                @directory="center.openDirectory"
                @download="downloadObject"
                @load-more="center.loadMore"
                @preview="center.openPreview"
                @refresh="center.refreshObjects"
                @search="center.searchObjects"
              />
            </template>
            <div
              v-else-if="!center.storagesLoading.value"
              class="flex flex-1 flex-col items-center justify-center gap-2 py-20 text-sm text-muted-foreground"
            >
              <IconifyIcon icon="lucide:inbox" class="size-8 opacity-50" />
              {{ $t('page.system.fileCenter.noStorages') }}
            </div>
          </section>
        </div>
      </div>
    </main>

    <FilePreviewDrawer
      :can-download="canDownload"
      :object="center.selectedPreviewObject.value"
      :open="Boolean(center.selectedPreviewObject.value)"
      :storage-id="center.selectedStorageId.value"
      @close="center.closePreview"
    />
  </Page>
</template>

<style scoped>
.file-center-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 100%;
  min-height: 0;
  overflow-x: clip;
}

.file-center-workbench {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border-color: hsl(var(--border));
}

.file-center-heading {
  display: flex;
  flex: none;
  gap: 0.75rem;
  align-items: center;
  justify-content: space-between;
  min-height: 3.5rem;
  padding: 0.5rem 0.75rem;
  background: hsl(var(--muted) / 18%);
  border-bottom: 1px solid hsl(var(--border));
}

.file-center-heading-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 10%);
  border-radius: 0.625rem;
}

.file-center-heading h1 {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 650;
  color: hsl(var(--foreground));
  letter-spacing: -0.015em;
}

.file-center-heading p {
  margin: 0.2rem 0 0;
  font-size: 0.8125rem;
  color: hsl(var(--muted-foreground));
}

.file-center-heading-actions {
  display: flex;
  flex: none;
  gap: 0.5rem;
  align-items: center;
}

.file-center-layout {
  display: grid;
  flex: 1;
  grid-template-columns: 15.5rem minmax(0, 1fr);
  min-height: 0;
}

.file-center-sidebar {
  min-width: 0;
  min-height: 0;
  padding: 0.75rem;
  overflow-y: auto;
  background: hsl(var(--muted) / 12%);
  border-right: 1px solid hsl(var(--border));
}

.file-center-content {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 0.75rem;
  overflow: hidden;
}

@media (min-width: 1024px) {
  .file-center-page,
  .file-center-workbench {
    height: 100%;
  }
}

@media (max-width: 1023px) {
  .file-center-page,
  .file-center-workbench,
  .file-center-layout {
    height: auto;
  }

  .file-center-layout {
    flex: none;
    grid-template-columns: 1fr;
  }

  .file-center-sidebar {
    overflow: visible;
    border-right: 0;
    border-bottom: 1px solid hsl(var(--border));
  }

  .file-center-content {
    overflow: visible;
  }
}

@media (max-width: 639px) {
  .file-center-heading {
    flex-direction: column;
    align-items: flex-start;
  }

  .file-center-heading-actions {
    flex-wrap: wrap;
    align-items: stretch;
    width: 100%;
  }

  .file-center-content {
    padding: 0.75rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .file-center-page :deep(*) {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
