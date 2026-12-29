<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch, watchEffect } from 'vue';

import { $t } from '@panda/locales';

import { usePandaModal } from '@panda-core/popup-ui';
import { PandaButton } from '@panda-core/shadcn-ui';

import { VCropper } from '../../components/cropper';

defineOptions({
  name: 'AvatarCropper',
});

const emit = defineEmits<{
  change: [blob: Blob];
}>();

const open = defineModel<boolean>('open', { default: false });

const ACCEPTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const PREVIEW_SIZES = [
  { label: 'profile.avatarPreviewLarge', size: 96 },
  { label: 'profile.avatarPreviewMedium', size: 64 },
  { label: 'profile.avatarPreviewSmall', size: 40 },
] as const;

const cropperRef = ref<InstanceType<typeof VCropper> | null>(null);
const selectedImageUrl = ref('');
const previewImageUrl = ref('');
const isUploading = ref(false);
const isPreviewing = ref(false);
const isDragActive = ref(false);
const validationError = ref('');
const fileInputRef = ref<HTMLInputElement | null>(null);

let previewVersion = 0;

const [Modal, modalApi] = usePandaModal({
  onCancel() {
    closeDialog();
  },
  onConfirm() {
    handleCropConfirm();
  },
  onOpenChange(isOpen) {
    open.value = isOpen;
    if (!isOpen) {
      resetCropperState();
    }
  },
});

watch(open, (val) => {
  if (val) {
    modalApi.open();
  } else {
    modalApi.close();
  }
});

watchEffect(() => {
  modalApi.setState({
    showConfirmButton: !!selectedImageUrl.value,
  });
});

function revokeObjectUrl(url: string) {
  if (url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

function revokePreview() {
  if (previewImageUrl.value) {
    revokeObjectUrl(previewImageUrl.value);
    previewImageUrl.value = '';
  }
}

function resetCropperState() {
  if (selectedImageUrl.value) {
    revokeObjectUrl(selectedImageUrl.value);
    selectedImageUrl.value = '';
  }
  revokePreview();
  validationError.value = '';
  isDragActive.value = false;
  previewVersion += 1;
}

function closeDialog() {
  open.value = false;
  resetCropperState();
}

function handleUploadClick() {
  fileInputRef.value?.click();
}

function validateImageFile(file: File) {
  if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
    return $t('profile.avatarInvalidType');
  }
  if (file.size > MAX_FILE_SIZE) {
    return $t('profile.avatarInvalidSize');
  }
  return '';
}

function applyImageFile(file: File) {
  const error = validateImageFile(file);
  if (error) {
    validationError.value = error;
    return;
  }

  if (selectedImageUrl.value) {
    revokeObjectUrl(selectedImageUrl.value);
  }
  revokePreview();

  selectedImageUrl.value = URL.createObjectURL(file);
  validationError.value = '';
  void nextTick(updatePreview);
}

function handleFileSelect(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    applyImageFile(file);
  }
  input.value = '';
}

function handleDrop(event: DragEvent) {
  isDragActive.value = false;
  const file = event.dataTransfer?.files?.[0];
  if (file) {
    applyImageFile(file);
  }
}

async function updatePreview() {
  if (!cropperRef.value || !selectedImageUrl.value) return;

  const currentVersion = (previewVersion += 1);
  isPreviewing.value = true;

  try {
    const result = await cropperRef.value.getCropImage(
      'image/jpeg',
      0.92,
      'blob',
      200,
      200,
    );

    if (!(result instanceof Blob) || result.size === 0) return;
    if (currentVersion !== previewVersion) return;

    const nextPreviewUrl = URL.createObjectURL(result);
    revokePreview();
    previewImageUrl.value = nextPreviewUrl;
  } finally {
    if (currentVersion === previewVersion) {
      isPreviewing.value = false;
    }
  }
}

function handleCropperChange() {
  void updatePreview();
}

async function handleCropConfirm() {
  if (!cropperRef.value || !selectedImageUrl.value) return;

  isUploading.value = true;
  try {
    const result = await cropperRef.value.getCropImage(
      'image/jpeg',
      0.92,
      'blob',
      200,
      200,
    );

    if (!(result instanceof Blob) || result.size === 0) return;

    emit('change', result);
    closeDialog();
  } finally {
    isUploading.value = false;
  }
}

onBeforeUnmount(() => {
  resetCropperState();
});
</script>

<template>
  <Modal
    :title="$t('profile.avatarDialogTitle')"
    class="w-[860px]"
    :confirm-loading="isUploading"
  >
    <input
      ref="fileInputRef"
      type="file"
      accept="image/png,image/jpeg,image/webp"
      class="hidden"
      @change="handleFileSelect"
    />

    <div class="space-y-4">
      <div
        class="overflow-hidden rounded-2xl border border-border/60 bg-[radial-gradient(circle_at_12%_0%,hsl(var(--primary)/0.18),transparent_34%),linear-gradient(135deg,hsl(var(--background)),hsl(var(--muted)/0.42))] p-4"
      >
        <div class="flex flex-col gap-1">
          <div class="text-base font-semibold text-foreground">
            {{ $t('profile.avatarDialogTitle') }}
          </div>
          <div class="text-sm text-muted-foreground">
            {{ $t('profile.avatarDialogDescription') }}
          </div>
        </div>
      </div>

      <div
        v-if="!selectedImageUrl"
        class="group relative flex min-h-72 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed p-8 text-center transition-all"
        :class="
          isDragActive
            ? 'border-primary bg-primary/10 shadow-[0_18px_50px_-32px_hsl(var(--primary)/0.80)]'
            : 'border-border/70 bg-muted/20 hover:border-primary/40 hover:bg-primary/5'
        "
        @click="handleUploadClick"
        @dragenter.prevent="isDragActive = true"
        @dragover.prevent="isDragActive = true"
        @dragleave.prevent="isDragActive = false"
        @drop.prevent="handleDrop"
      >
        <div
          class="mb-5 flex size-20 items-center justify-center rounded-full bg-background shadow-[inset_0_1px_0_hsl(var(--background)),0_20px_44px_-28px_hsl(var(--primary)/0.70)] transition-transform group-hover:scale-105"
        >
          <svg
            class="size-9 text-primary"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
        <div class="text-lg font-semibold text-foreground">
          {{ $t('profile.avatarDropTitle') }}
        </div>
        <div class="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          {{ $t('profile.avatarDropDescription') }}
        </div>
        <PandaButton
          class="mt-6"
          variant="outline"
          @click.stop="handleUploadClick"
        >
          {{ $t('profile.avatarSelectImage') }}
        </PandaButton>
        <div v-if="validationError" class="mt-4 text-sm text-destructive">
          {{ validationError }}
        </div>
      </div>

      <div v-else class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_230px]">
        <div
          class="overflow-hidden rounded-2xl border border-border/70 bg-background/80"
        >
          <div
            class="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3"
          >
            <div>
              <div class="font-medium text-foreground">
                {{ $t('profile.avatarCropTitle') }}
              </div>
              <div class="mt-1 text-xs text-muted-foreground">
                {{ $t('profile.avatarCropDescription') }}
              </div>
            </div>
            <PandaButton size="sm" variant="outline" @click="handleUploadClick">
              {{ $t('profile.avatarReselect') }}
            </PandaButton>
          </div>
          <div class="flex justify-center bg-muted/20 p-4">
            <VCropper
              ref="cropperRef"
              :img="selectedImageUrl"
              aspect-ratio="1:1"
              :width="430"
              :height="340"
              @change="handleCropperChange"
            />
          </div>
        </div>

        <div
          class="flex flex-col rounded-2xl border border-border/70 bg-[linear-gradient(180deg,hsl(var(--background)),hsl(var(--muted)/0.24))] p-4"
        >
          <div>
            <div class="font-medium text-foreground">
              {{ $t('profile.avatarPreview') }}
            </div>
            <div class="mt-1 text-xs leading-5 text-muted-foreground">
              {{ $t('profile.avatarPreviewDescription') }}
            </div>
          </div>

          <div
            class="mt-5 flex flex-1 flex-col items-center justify-center gap-5"
          >
            <div
              v-for="item in PREVIEW_SIZES"
              :key="item.size"
              class="flex w-full items-center justify-between gap-4 rounded-xl border border-border/60 bg-background/70 px-3 py-3"
            >
              <div class="text-xs text-muted-foreground">
                {{ $t(item.label) }}
              </div>
              <div
                class="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-xs text-muted-foreground ring-4 ring-background"
                :style="{ width: `${item.size}px`, height: `${item.size}px` }"
              >
                <img
                  v-if="previewImageUrl"
                  :src="previewImageUrl"
                  class="size-full object-cover"
                  alt="avatar preview"
                />
                <span v-else>{{ $t('profile.avatarPreviewEmpty') }}</span>
              </div>
            </div>
          </div>

          <PandaButton
            class="mt-5 w-full"
            variant="outline"
            :disabled="isPreviewing"
            @click="updatePreview"
          >
            {{
              isPreviewing
                ? $t('profile.avatarGeneratingPreview')
                : $t('profile.avatarRefreshPreview')
            }}
          </PandaButton>
        </div>
      </div>
    </div>

    <template #prepend-footer>
      <PandaButton
        v-if="selectedImageUrl"
        variant="outline"
        @click="handleUploadClick"
      >
        {{ $t('profile.avatarReselect') }}
      </PandaButton>
    </template>
  </Modal>
</template>
