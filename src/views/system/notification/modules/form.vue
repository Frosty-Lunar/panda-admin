<script lang="ts" setup>
import type { NotificationFormValues } from '../data';

import type { SystemNotificationApi } from '#/api/system/notification';

import { computed, ref } from 'vue';

import { usePandaDrawer } from '@panda/common-ui';

import { Button, message } from '@panda-core/shadcn-ui';

import dayjs from 'dayjs';

import { usePandaForm } from '#/adapter/form';
import {
  addNotification,
  getNotification,
  updateNotification,
} from '#/api/system/notification';
import { CRUD_FORM_DRAWER_WIDE_CLASS } from '#/components/data-table';
import { $t } from '#/locales';

import { createDefaultFormValues, useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const formData = ref<SystemNotificationApi.Notification>();
const getTitle = computed(() =>
  formData.value?.id
    ? $t('page.system.notification.edit')
    : $t('page.system.notification.add'),
);
const isSettingInitialValues = ref(false);

const [Form, formApi] = usePandaForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
  },
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
  layout: 'responsive',
  schema: useFormSchema(),
  showDefaultActions: false,
});

/**
 * 表单只让管理员选择「额外落点」，公告栏是基础列表面的固定成员：
 * 无论勾选什么都不丢失公告栏，避免出现"无处投递"的通知。
 */
function resolveFormChannels(
  channels?: SystemNotificationApi.NotificationChannel[],
): SystemNotificationApi.NotificationChannel[] {
  const selected = new Set(channels);
  selected.add('BOARD');
  return [...selected];
}

function buildPayload(
  raw: NotificationFormValues,
  mode: 'draft' | 'publish',
): SystemNotificationApi.AddParams {
  const publishStart = raw.publishTime || undefined;
  const publishEnd = raw.publishEndTime || undefined;
  const remindChannels = raw.remindChannels ?? [];
  const payload: SystemNotificationApi.AddParams = {
    title: raw.title ?? '',
    content: raw.content ?? '',
    priority: raw.priority ?? 'NORMAL',
    category: raw.category || undefined,
    summary: raw.summary || undefined,
    targetRules: (raw.targetRules ?? []).map((rule) => ({
      ids: rule.targetType === 'ALL' ? [] : (rule.ids ?? []).map(Number),
      mode: rule.mode,
      targetType: rule.targetType,
    })),
    link: raw.link || undefined,
    deliverChannels: resolveFormChannels(raw.deliverChannels),
    readRequired: raw.readRequired ?? 0,
    // 空数组表示「不发送发布提醒」，由后端存为空串；不传则回落默认站内信
    remindChannels: remindChannels.join(','),
    attachments: raw.attachments?.length ? raw.attachments : [],
  };
  if (mode === 'draft') {
    payload.status = 0;
    payload.publishTime = publishStart;
    payload.publishEndTime = publishEnd;
  } else if (publishStart && new Date(publishStart).getTime() > Date.now()) {
    // 定时发布：草稿 → 未发布（到开始时间自动发布，到过期时间自动过期）
    payload.status = 3;
    payload.publishTime = publishStart;
    payload.publishEndTime = publishEnd;
  } else {
    payload.status = 1;
    payload.publishEndTime = publishEnd;
  }
  return payload;
}

async function handleSave(mode: 'draft' | 'publish') {
  const { valid } = await formApi.validate();
  if (!valid) return;
  const data = (await formApi.getValues()) as NotificationFormValues;
  drawerApi.lock();
  try {
    await (formData.value?.id
      ? updateNotification(formData.value.id, buildPayload(data, mode))
      : addNotification(buildPayload(data, mode)));
    await drawerApi.close();
    emit('success');
    message.success(
      mode === 'draft'
        ? $t('page.system.notification.saveDraftSuccess')
        : $t('page.system.notification.saveSuccess'),
    );
  } finally {
    drawerApi.unlock();
  }
}

const [Drawer, drawerApi] = usePandaDrawer<
  Partial<SystemNotificationApi.Notification>
>({
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = drawerApi.getData();
    isSettingInitialValues.value = true;
    await formApi.setValues(createDefaultFormValues());
    if (!data?.id) {
      formData.value = undefined;
      isSettingInitialValues.value = false;
      return;
    }
    drawerApi.lock();
    try {
      formData.value = await getNotification(data.id);
      const record = formData.value;
      const legacyType: 'ALL' | 'ROLE' | 'USER' =
        record.targetType === 'ROLE' || record.targetType === 'USER'
          ? record.targetType
          : 'ALL';
      const rules: SystemNotificationApi.NotificationTargetRule[] =
        record.targetRules && record.targetRules.length > 0
          ? record.targetRules
          : [
              {
                ids:
                  legacyType === 'ALL'
                    ? []
                    : (record.targetIds ?? []).map(Number),
                mode: 'INCLUDE',
                targetType: legacyType,
              },
            ];
      const formValues: Record<string, unknown> = { ...record };
      delete formValues.status;
      delete formValues.targetType;
      delete formValues.targetIds;
      delete formValues.targetRules;
      delete formValues.publishTime;
      delete formValues.publishEndTime;
      delete formValues.remindChannels;
      await formApi.setValues({
        ...formValues,
        deliverChannels: record.deliverChannels ?? ['BOARD'],
        readRequired: record.readRequired ?? 0,
        remindChannels:
          record.remindChannels === null || record.remindChannels === undefined
            ? ['INAPP']
            : record.remindChannels.split(',').filter(Boolean),
        attachments: record.attachments ?? [],
        targetRules: rules,
        publishTime: record.publishTime
          ? dayjs(record.publishTime).format('YYYY-MM-DD HH:mm:ss')
          : undefined,
        publishEndTime: record.publishEndTime
          ? dayjs(record.publishEndTime).format('YYYY-MM-DD HH:mm:ss')
          : undefined,
      });
    } finally {
      isSettingInitialValues.value = false;
      drawerApi.unlock();
    }
  },
});
</script>

<template>
  <Drawer :title="getTitle" :class="CRUD_FORM_DRAWER_WIDE_CLASS">
    <Form class="mx-4" />
    <template #footer>
      <div class="flex w-full justify-end gap-2 pb-1">
        <Button variant="outline" @click="drawerApi.close()">
          {{ $t('page.system.notification.cancel') }}
        </Button>
        <Button variant="outline" @click="handleSave('draft')">
          {{ $t('page.system.notification.saveDraft') }}
        </Button>
        <Button @click="handleSave('publish')">
          {{ $t('page.system.notification.saveAndPublish') }}
        </Button>
      </div>
    </template>
  </Drawer>
</template>
