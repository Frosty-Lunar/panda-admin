<script lang="ts" setup>
import type { SystemJobApi } from '#/api/system/job';

import { computed, ref } from 'vue';

import { usePandaDrawer } from '@panda/common-ui';

import {
  Button,
  Input,
  message,
  PandaCollapsible,
} from '@panda-core/shadcn-ui';

import { usePandaForm, z } from '#/adapter/form';
import {
  createSystemJob,
  getSystemJob,
  updateSystemJob,
} from '#/api/system/job';
import { CRUD_FORM_DRAWER_CLASS } from '#/components/data-table';
import { $t } from '#/locales';

import { createDefaultJobValues, useFormSchema } from '../data';
import CronPicker from './cron-picker.vue';

interface JobParamItem {
  key: string;
  value: string;
}

const emit = defineEmits<{ success: [] }>();
const formData = ref<SystemJobApi.Job>();
const jobParamItems = ref<JobParamItem[]>([]);
const jobParamsOpen = ref(true);
const getTitle = computed(() =>
  formData.value?.id ? $t('page.system.job.edit') : $t('page.system.job.add'),
);

function createDefaultJobParamItems() {
  return [{ key: 'retainDays', value: '30' }];
}

function parseJobParams(jobParams?: string) {
  if (!jobParams) return createDefaultJobParamItems();
  try {
    const params = JSON.parse(jobParams) as Record<string, unknown>;
    const items = Object.entries(params).map(([key, value]) => ({
      key,
      value: String(value ?? ''),
    }));
    return items.length > 0 ? items : createDefaultJobParamItems();
  } catch {
    return createDefaultJobParamItems();
  }
}

function buildJobParams() {
  const params: Record<string, string> = {};
  for (const item of jobParamItems.value) {
    const key = item.key.trim();
    if (key) params[key] = item.value;
  }
  return Object.keys(params).length > 0 ? JSON.stringify(params) : undefined;
}

function addJobParam() {
  jobParamItems.value.push({ key: '', value: '' });
}

function removeJobParam(index: number) {
  jobParamItems.value = jobParamItems.value.filter(
    (_, itemIndex) => itemIndex !== index,
  );
  if (jobParamItems.value.length === 0) addJobParam();
}

/** cron 面板写在表单里，写回的值同时参与表单校验 */
const formSchema = [
  ...useFormSchema(),
  {
    fieldName: 'cronExpression',
    label: $t('page.system.job.cronExpression'),
    component: 'Input',
    rules: z
      .string()
      .trim()
      .min(1, {
        message: $t('page.system.job.cronExpressionRequired'),
      }),
  },
];

const [Form, formApi] = usePandaForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
  },
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
  layout: 'responsive',
  schema: formSchema,
  showDefaultActions: false,
});

const [Drawer, drawerApi] = usePandaDrawer<Partial<SystemJobApi.Job>>({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;

    drawerApi.lock();
    const data = (await formApi.getValues()) as SystemJobApi.Job;
    const payload: SystemJobApi.Job = {
      ...data,
      cronExpression: data.cronExpression?.trim(),
      jobParams: buildJobParams(),
    };
    try {
      await (formData.value?.id
        ? updateSystemJob(formData.value.id, payload)
        : createSystemJob(payload));
      await drawerApi.close();
      emit('success');
      message.success($t('page.system.job.saveSuccess'));
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = drawerApi.getData();
    const defaultValues = createDefaultJobValues();
    jobParamItems.value = parseJobParams(defaultValues.jobParams);
    await formApi.setValues(defaultValues);
    await formApi.clearValidation();
    if (!data?.id) {
      formData.value = undefined;
      return;
    }
    drawerApi.lock();
    try {
      formData.value = await getSystemJob(data.id);
      jobParamItems.value = parseJobParams(formData.value.jobParams);
      await formApi.setValues(formData.value);
    } finally {
      drawerApi.unlock();
    }
  },
});
</script>

<template>
  <Drawer :class="CRUD_FORM_DRAWER_CLASS" :title="getTitle">
    <Form class="mx-4">
      <!-- cron 面板需要自定义控件，用字段插槽替换普通输入框 -->
      <template #cronExpression="{ componentField }">
        <CronPicker
          :value="componentField.modelValue as string"
          @update:value="componentField['onUpdate:modelValue']"
        />
      </template>
    </Form>

    <div class="mx-4">
      <PandaCollapsible v-model:open="jobParamsOpen" :show-trigger="false">
        <template #label>
          <div class="mb-2 flex min-h-7 items-center gap-2">
            <button
              class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-sm text-left outline-none select-none focus-visible:ring-2 focus-visible:ring-ring"
              type="button"
              :aria-expanded="jobParamsOpen"
              @click="jobParamsOpen = !jobParamsOpen"
            >
              <span
                class="h-3.5 w-[3px] flex-none rounded-full bg-primary"
              ></span>
              <span class="text-sm font-medium leading-6">
                {{ $t('page.system.job.jobParams') }}
              </span>
              <span
                class="i-lucide-chevrons-down ml-auto size-4 flex-none text-muted-foreground transition-transform"
                :class="{ 'rotate-180': jobParamsOpen }"
              ></span>
            </button>
            <Button
              class="h-8 shrink-0 px-2.5 text-xs"
              size="sm"
              type="button"
              variant="outline"
              @click="addJobParam"
            >
              {{ $t('page.system.job.addJobParam') }}
            </Button>
          </div>
        </template>
        <template #collapsibleContent>
          <div class="flex flex-col gap-2 pt-1">
            <div
              v-for="(item, index) in jobParamItems"
              :key="index"
              class="@container/job-param grid grid-cols-1 gap-2 @md/job-param:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
            >
              <Input
                v-model="item.key"
                class="w-full"
                :placeholder="$t('page.system.job.jobParamKey')"
              />
              <Input
                v-model="item.value"
                class="w-full"
                :placeholder="$t('page.system.job.jobParamValue')"
              />
              <Button
                class="text-destructive"
                size="sm"
                type="button"
                variant="ghost"
                @click="removeJobParam(index)"
              >
                {{ $t('page.system.job.removeJobParam') }}
              </Button>
            </div>
          </div>
        </template>
      </PandaCollapsible>
    </div>
  </Drawer>
</template>
