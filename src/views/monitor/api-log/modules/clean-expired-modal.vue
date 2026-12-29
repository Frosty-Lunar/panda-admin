<script lang="ts" setup>
import { computed, ref } from 'vue';

import { usePandaModal } from '@panda/common-ui';

import {
  Button,
  message,
  NumberField,
  NumberFieldContent,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
} from '@panda-core/shadcn-ui';

import dayjs from 'dayjs';

import { cleanExpiredApiLogs } from '#/api/monitor/api-log';
import { $t } from '#/locales';

const emit = defineEmits<{
  success: [];
}>();

const PRESETS = [7, 30, 90, 365];
const days = ref(30);
const loading = ref(false);

// 与后端一致:删除 create_time < 今天 - days 的 0 点 之前的记录
const cutoffText = computed(() =>
  dayjs().subtract(days.value, 'day').startOf('day').format('YYYY-MM-DD'),
);

const [Modal, modalApi] = usePandaModal();

/** 天数是整数：输入框允许手动输入，提交前统一取整并夹到合法区间 */
function normalizeDays(value: number): number {
  if (!Number.isFinite(value)) return 30;
  return Math.min(3650, Math.max(1, Math.floor(value)));
}

async function handleConfirm() {
  days.value = normalizeDays(days.value);
  loading.value = true;
  try {
    const count = await cleanExpiredApiLogs(days.value);
    message.success($t('page.monitor.apiLog.cleanExpiredSuccess', { count }));
    emit('success');
    modalApi.close();
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <Modal :title="$t('page.monitor.apiLog.cleanExpired')" class="w-[440px]">
    <div class="flex flex-col gap-4">
      <div>
        <p class="mb-2 text-sm text-secondary-foreground">
          {{ $t('page.monitor.apiLog.cleanExpiredDays') }}
        </p>
        <div class="flex items-center gap-2">
          <NumberField
            v-model="days"
            class="w-24"
            :format-options="{ useGrouping: false }"
            :max="3650"
            :min="1"
            :step="1"
          >
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput class="h-8 text-sm" />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>
          <span class="text-sm text-secondary-foreground">
            {{ $t('page.monitor.apiLog.cleanExpiredUnit') }}
          </span>
          <div class="ml-auto flex gap-1.5">
            <Button
              v-for="preset in PRESETS"
              :key="preset"
              size="sm"
              :variant="days === preset ? 'default' : 'outline'"
              @click="days = preset"
            >
              {{ preset }}
            </Button>
          </div>
        </div>
      </div>

      <div
        class="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm"
      >
        <p>
          {{
            $t('page.monitor.apiLog.cleanExpiredBoundary', {
              date: cutoffText,
            })
          }}
        </p>
        <p class="mt-1 text-xs text-muted-foreground">
          {{ $t('page.monitor.apiLog.cleanExpiredIrreversible') }}
        </p>
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <Button
          :disabled="loading"
          variant="outline"
          @click="() => modalApi.close()"
        >
          {{ $t('cancel') }}
        </Button>
        <Button
          :disabled="loading"
          variant="destructive"
          @click="handleConfirm"
        >
          {{ $t('page.monitor.apiLog.cleanExpired') }}
        </Button>
      </div>
    </template>
  </Modal>
</template>
