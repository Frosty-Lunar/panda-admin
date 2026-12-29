<script lang="ts" setup>
import type { ApiLogApi } from '#/api/monitor/api-log';

import { computed, reactive, ref, watch } from 'vue';

import { JsonViewer, usePandaDrawer } from '@panda/common-ui';

import { ChevronRight } from '@panda-core/icons';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  message,
  PandaDescriptions,
  PandaDescriptionsItem,
  Spinner,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

import { getApiLogDetail } from '#/api/monitor/api-log';
import {
  CRUD_FORM_DRAWER_WIDE_CLASS,
  StatusBadge,
} from '#/components/data-table';
import { $t } from '#/locales';
import { ensureDictsLoaded, getDictLabel, getDictTagProps } from '#/utils/dict';
import { toDictTone } from '#/utils/dict-tone';

import { API_LOG_DICT_TYPE } from '../data';

const loading = ref(false);
const logDetail = ref<ApiLogApi.ApiLogDetail | null>(null);

type BadgeTone =
  | 'danger'
  | 'default'
  | 'info'
  | 'muted'
  | 'success'
  | 'warning';

function dictTone(typeCode: string, value: unknown): BadgeTone {
  const tone = toDictTone(
    getDictTagProps(typeCode, (value ?? '') as number | string).color,
  );
  return tone === 'destructive' ? 'danger' : tone;
}

function formatDuration(ms?: number): string {
  if (ms === null || ms === undefined) return '-';
  if (ms < 1000) return `${ms}ms`;
  const seconds = Math.floor(ms / 1000);
  const millis = ms % 1000;
  return `${seconds}s ${millis}ms`;
}

function durationTone(ms?: number): BadgeTone {
  if (ms === null || ms === undefined) return 'muted';
  if (ms < 200) return 'success';
  if (ms < 1000) return 'warning';
  return 'danger';
}

function durationLabel(ms?: number): string {
  if (ms === null || ms === undefined) return '-';
  if (ms < 200) return $t('page.monitor.apiLog.durationFast');
  if (ms < 1000) return $t('page.monitor.apiLog.durationNormal');
  return $t('page.monitor.apiLog.durationSlow');
}

function parseJsonSafe(str?: string): null | Record<string, unknown> | string {
  if (!str?.trim()) return null;
  try {
    const parsed = JSON.parse(str);
    if (typeof parsed === 'object' && parsed !== null) {
      return Object.keys(parsed).length > 0 ? parsed : null;
    }
    return parsed;
  } catch {
    return str;
  }
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    message.success($t('page.monitor.apiLog.copySuccess'));
  } catch {
    message.error('Copy failed');
  }
}

const [Drawer, drawerApi] = usePandaDrawer<ApiLogApi.ApiLog>({
  footer: false,
  showConfirmButton: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const data = drawerApi.getData();
    if (!data?.id) return;
    loading.value = true;
    try {
      await ensureDictsLoaded([API_LOG_DICT_TYPE.STATUS]);
      logDetail.value = await getApiLogDetail(data.id);
    } finally {
      loading.value = false;
    }
  },
});

const requestMethodTone = computed<BadgeTone>(() => {
  const method = logDetail.value?.requestMethod;
  if (method === 'GET') return 'success';
  if (method === 'POST') return 'info';
  if (method === 'PUT') return 'warning';
  if (method === 'DELETE') return 'danger';
  if (method === 'PATCH') return 'info';
  return 'muted';
});

function successValue(success?: number) {
  return success === 1 ? '1' : '0';
}

const parsedData = computed(() => {
  const detail = logDetail.value;
  if (!detail) return null;
  return {
    requestParams: parseJsonSafe(detail.requestParams),
    requestBody: parseJsonSafe(detail.requestBody),
    requestHeaders: parseJsonSafe(detail.requestHeaders),
    responseBody: parseJsonSafe(detail.responseBody),
    responseHeaders: parseJsonSafe(detail.responseHeaders),
  };
});

/** 折叠区开合状态：失败时把错误区也展开，与原来 Collapse 的默认展开一致 */
const openSections = reactive({ error: false, request: true, response: true });

watch(
  () => logDetail.value,
  (detail) => {
    openSections.request = true;
    openSections.response = true;
    openSections.error = detail?.success !== 1;
  },
);
</script>

<template>
  <Drawer
    :title="$t('page.monitor.apiLog.detailTitle')"
    :class="CRUD_FORM_DRAWER_WIDE_CLASS"
    :footer="false"
  >
    <div
      v-if="loading"
      class="flex items-center gap-2 text-sm text-muted-foreground"
    >
      <Spinner class="size-4" />
      加载中…
    </div>

    <div v-else class="space-y-4">
      <!-- 用户信息 -->
      <div>
        <div class="mb-2 text-sm font-medium text-foreground">
          {{ $t('page.monitor.apiLog.userInfoSection') }}
        </div>
        <PandaDescriptions
          :column="{ xs: 1, sm: 2, md: 3, lg: 4 }"
          bordered
          size="small"
        >
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.username')">
            {{ logDetail?.username || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.realName')">
            {{ logDetail?.realName || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.traceId')">
            <code
              class="cursor-pointer rounded bg-muted px-1.5 py-0.5 text-xs hover:bg-primary/20"
              @click="copyToClipboard(logDetail?.traceId || '')"
            >
              {{ logDetail?.traceId || '-' }}
            </code>
          </PandaDescriptionsItem>
          <PandaDescriptionsItem
            :label="$t('page.monitor.apiLog.responseStatus')"
          >
            <StatusBadge
              :tone="logDetail?.responseStatus === 200 ? 'success' : 'danger'"
            >
              {{ logDetail?.responseStatus || '-' }}
            </StatusBadge>
          </PandaDescriptionsItem>
        </PandaDescriptions>
      </div>

      <!-- 接口信息 -->
      <div>
        <div class="mb-2 text-sm font-medium text-foreground">
          {{ $t('page.monitor.apiLog.apiInfoSection') }}
        </div>
        <PandaDescriptions :column="{ xs: 1, sm: 2 }" bordered size="small">
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.apiName')">
            {{ logDetail?.apiName || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem
            :label="$t('page.monitor.apiLog.apiDescription')"
          >
            {{ logDetail?.apiDescription || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem
            :label="$t('page.monitor.apiLog.requestMethod')"
          >
            <StatusBadge :tone="requestMethodTone">
              {{ logDetail?.requestMethod || '-' }}
            </StatusBadge>
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.requestUrl')">
            <code class="break-all text-xs">{{
              logDetail?.requestUrl || '-'
            }}</code>
          </PandaDescriptionsItem>
        </PandaDescriptions>
      </div>

      <!-- 客户端信息 -->
      <div>
        <div class="mb-2 text-sm font-medium text-foreground">
          {{ $t('page.monitor.apiLog.clientInfoSection') }}
        </div>
        <PandaDescriptions
          :column="{ xs: 1, sm: 2, md: 3, lg: 4 }"
          bordered
          size="small"
        >
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.clientIp')">
            {{ logDetail?.clientIp || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.browser')">
            {{ logDetail?.browser || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.os')">
            {{ logDetail?.os || '-' }}
          </PandaDescriptionsItem>
        </PandaDescriptions>
      </div>

      <!-- 执行信息 -->
      <div>
        <div class="mb-2 text-sm font-medium text-foreground">
          {{ $t('page.monitor.apiLog.timeInfoSection') }}
        </div>
        <PandaDescriptions
          :column="{ xs: 1, sm: 2, md: 3, lg: 4 }"
          bordered
          size="small"
        >
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.startTime')">
            {{ logDetail?.startTime || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.endTime')">
            {{ logDetail?.endTime || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.duration')">
            <StatusBadge :tone="durationTone(logDetail?.duration)">
              {{ formatDuration(logDetail?.duration) }}
              <span class="ml-1 text-xs opacity-70">
                ({{ durationLabel(logDetail?.duration) }})
              </span>
            </StatusBadge>
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.apiLog.success')">
            <StatusBadge
              :tone="
                dictTone(
                  API_LOG_DICT_TYPE.STATUS,
                  successValue(logDetail?.success),
                )
              "
            >
              {{
                getDictLabel(
                  API_LOG_DICT_TYPE.STATUS,
                  successValue(logDetail?.success),
                )
              }}
            </StatusBadge>
          </PandaDescriptionsItem>
        </PandaDescriptions>
      </div>

      <!-- 请求/响应详情（可折叠） -->
      <div class="divide-y divide-border rounded-md border border-border">
        <!-- 请求信息 -->
        <Collapsible v-model:open="openSections.request">
          <CollapsibleTrigger
            class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-foreground hover:bg-muted/50"
          >
            <ChevronRight
              :class="
                cn(
                  'size-4 shrink-0 text-muted-foreground transition-transform',
                  openSections.request && 'rotate-90',
                )
              "
            />
            {{ $t('page.monitor.apiLog.requestInfoSection') }}
          </CollapsibleTrigger>
          <CollapsibleContent class="space-y-3 px-3 pb-3">
            <div v-if="parsedData?.requestParams">
              <div class="mb-1 text-xs font-medium text-secondary-foreground">
                {{ $t('page.monitor.apiLog.requestParams') }}
              </div>
              <JsonViewer
                :value="parsedData.requestParams"
                :expand-depth="2"
                copyable
                boxed
              />
            </div>
            <div v-if="parsedData?.requestBody">
              <div class="mb-1 text-xs font-medium text-secondary-foreground">
                {{ $t('page.monitor.apiLog.requestBody') }}
              </div>
              <JsonViewer
                :value="parsedData.requestBody"
                :expand-depth="2"
                copyable
                boxed
              />
            </div>
            <div v-if="parsedData?.requestHeaders">
              <div class="mb-1 text-xs font-medium text-secondary-foreground">
                {{ $t('page.monitor.apiLog.requestHeaders') }}
              </div>
              <JsonViewer
                :value="parsedData.requestHeaders"
                :expand-depth="1"
                copyable
                boxed
              />
            </div>
          </CollapsibleContent>
        </Collapsible>

        <!-- 响应信息 -->
        <Collapsible v-model:open="openSections.response">
          <CollapsibleTrigger
            class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-foreground hover:bg-muted/50"
          >
            <ChevronRight
              :class="
                cn(
                  'size-4 shrink-0 text-muted-foreground transition-transform',
                  openSections.response && 'rotate-90',
                )
              "
            />
            {{ $t('page.monitor.apiLog.responseInfoSection') }}
          </CollapsibleTrigger>
          <CollapsibleContent class="space-y-3 px-3 pb-3">
            <div v-if="parsedData?.responseBody">
              <div class="mb-1 text-xs font-medium text-secondary-foreground">
                {{ $t('page.monitor.apiLog.responseBody') }}
              </div>
              <JsonViewer
                :value="parsedData.responseBody"
                :expand-depth="2"
                copyable
                boxed
              />
            </div>
            <div v-if="parsedData?.responseHeaders">
              <div class="mb-1 text-xs font-medium text-secondary-foreground">
                {{ $t('page.monitor.apiLog.responseHeaders') }}
              </div>
              <JsonViewer
                :value="parsedData.responseHeaders"
                :expand-depth="1"
                copyable
                boxed
              />
            </div>
          </CollapsibleContent>
        </Collapsible>

        <!-- 错误信息（仅失败时显示） -->
        <Collapsible
          v-if="logDetail?.success !== 1"
          v-model:open="openSections.error"
        >
          <CollapsibleTrigger
            class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-foreground hover:bg-muted/50"
          >
            <ChevronRight
              :class="
                cn(
                  'size-4 shrink-0 text-muted-foreground transition-transform',
                  openSections.error && 'rotate-90',
                )
              "
            />
            {{ $t('page.monitor.apiLog.errorInfoSection') }}
          </CollapsibleTrigger>
          <CollapsibleContent class="space-y-3 px-3 pb-3">
            <div v-if="logDetail?.errorMessage">
              <div class="mb-1 text-xs font-medium text-secondary-foreground">
                {{ $t('page.monitor.apiLog.errorMessage') }}
              </div>
              <div
                class="rounded border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
              >
                {{ logDetail.errorMessage }}
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  </Drawer>
</template>
