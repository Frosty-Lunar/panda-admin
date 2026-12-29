import type { PandaFormSchema } from '#/adapter/form';
import type { SystemNotificationApi } from '#/api/system/notification';

import { z } from '#/adapter/form';
import { getDeliverChannelOptions } from '#/constants/notification-channel';
import { NOTIFICATION_DICT_TYPE } from '#/constants/notification-dict';
import { $t } from '#/locales';
import { getDictLabel, getDictOptions, getDictTagProps } from '#/utils/dict';
import { getRangePickerDefaultProps } from '#/utils/rangePickerProps';

// ========== Dict Type Codes ==========

const DICT_TYPE = NOTIFICATION_DICT_TYPE;

export const NOTIFICATION_FORM_DICT_TYPES = [
  DICT_TYPE.CATEGORY,
  DICT_TYPE.PRIORITY,
  DICT_TYPE.STATUS,
  DICT_TYPE.TARGET_TYPE,
] as const;

// ========== Enum Options（转调字典） ==========

export function getCategoryOptions() {
  return getDictOptions(DICT_TYPE.CATEGORY);
}

export function getPriorityOptions() {
  return getDictOptions(DICT_TYPE.PRIORITY);
}

export function getTargetTypeOptions() {
  return getDictOptions(DICT_TYPE.TARGET_TYPE);
}

export function getStatusOptions() {
  // status 字典 value 在 DB 中存 varchar "1"/"2"，统一转为数字与表单默认值类型一致
  return getDictOptions<number>(DICT_TYPE.STATUS, Number);
}

// ========== Tag Color / Text Helpers（转调字典） ==========

export function getPriorityColor(priority?: string) {
  return priority
    ? getDictTagProps(DICT_TYPE.PRIORITY, priority).color
    : 'default';
}

export function getPriorityText(priority?: string) {
  return priority ? getDictLabel(DICT_TYPE.PRIORITY, priority) : '-';
}

export function getTargetTypeColor(targetType?: string) {
  return targetType
    ? getDictTagProps(DICT_TYPE.TARGET_TYPE, targetType).color
    : 'default';
}

export function getTargetTypeText(targetType?: string) {
  if (!targetType) {
    return '-';
  }
  const label = getDictLabel(DICT_TYPE.TARGET_TYPE, targetType);
  if (label && label !== targetType) {
    return label;
  }
  // 字典缓存尚未同步「规则」项时的兜底显示
  return targetType === 'RULES' ? '规则' : label;
}

export function getStatusColor(status?: number) {
  return status === undefined
    ? 'default'
    : getDictTagProps(DICT_TYPE.STATUS, status).color;
}

export function getStatusText(status?: number) {
  return status === undefined ? '-' : getDictLabel(DICT_TYPE.STATUS, status);
}

// ========== 列表安静化单元格 Helpers（图标/信号点替代 Tag） ==========

/** 优先级 -> 信号点颜色（紧急红、重要琥珀、普通无点） */
export function getPriorityDotColor(priority?: string) {
  if (priority === 'URGENT') return 'hsl(0deg 70% 52%)';
  if (priority === 'IMPORTANT') return 'hsl(35deg 92% 48%)';
  return undefined;
}

/** 状态 -> 状态点颜色（草稿灰、未发布蓝、已发布绿、已过期橙、已撤回红） */
export function getStatusDotColor(status?: number) {
  if (status === 1) return 'hsl(152deg 51% 42%)';
  if (status === 3) return 'hsl(217deg 91% 60%)';
  if (status === 4) return 'hsl(24deg 95% 53%)';
  if (status === 2) return 'hsl(359deg 62% 56%)';
  return 'hsl(0deg 0% 62%)';
}

// ========== Default Form Values ==========

export interface NotificationFormValues extends Omit<
  SystemNotificationApi.Notification,
  'deliverChannels' | 'remindChannels' | 'targetIds' | 'targetRules'
> {
  /** 展示渠道（表单内为数组，公告栏恒包含，提交时转成逗号分隔字符串） */
  deliverChannels?: SystemNotificationApi.NotificationChannel[];
  /** 发布提醒渠道（表单内为数组，提交时转成逗号分隔字符串） */
  remindChannels?: string[];
  targetRules?: SystemNotificationApi.NotificationTargetRule[];
}

export function createDefaultFormValues(): NotificationFormValues {
  return {
    id: undefined,
    title: '',
    category: undefined,
    summary: '',
    content: '',
    priority: 'NORMAL',
    link: '',
    publishTime: undefined,
    publishEndTime: undefined,
    targetRules: [{ mode: 'INCLUDE', targetType: 'ALL', ids: [] }],
    deliverChannels: ['BOARD'],
    readRequired: 0,
    remindChannels: ['INAPP'],
    attachments: [],
  };
}

// ========== Search Form Schema ==========

export function useGridFormSchema(): PandaFormSchema[] {
  return [
    {
      fieldName: 'title',
      label: $t('page.system.notification.title'),
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.notification.titlePlaceholder'),
        allowClear: true,
      },
    },
    {
      fieldName: 'category',
      label: $t('page.system.notification.category'),
      component: 'Select',
      componentProps: () => ({
        placeholder: $t('page.system.notification.categoryPlaceholder'),
        allowClear: true,
        options: getCategoryOptions(),
      }),
    },
    {
      fieldName: 'priority',
      label: $t('page.system.notification.priority'),
      component: 'Select',
      componentProps: () => ({
        placeholder: $t('page.system.notification.priorityPlaceholder'),
        allowClear: true,
        options: getPriorityOptions(),
      }),
    },
    {
      fieldName: 'targetType',
      label: $t('page.system.notification.targetType'),
      component: 'Select',
      componentProps: () => ({
        placeholder: $t('page.system.notification.targetTypePlaceholder'),
        allowClear: true,
        options: getTargetTypeOptions(),
      }),
    },
    {
      fieldName: 'status',
      label: $t('page.system.notification.status'),
      component: 'Select',
      componentProps: () => ({
        placeholder: $t('page.system.notification.statusPlaceholder'),
        allowClear: true,
        options: getStatusOptions(),
      }),
    },
    {
      fieldName: 'createTime',
      label: $t('page.system.notification.createTime'),
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
  ];
}

// ========== Add/Edit Form Schema ==========

export function useFormSchema(): PandaFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    // 阅读与发布设置置顶：阅读要求、展示方式、发布提醒、定时发布（开始/过期时间）、跳转链接
    {
      type: 'group',
      name: 'readingPublishSettings',
      title: $t('page.system.notification.readingPublishSettings'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'readRequired',
          label: $t('page.system.notification.readRequirement'),
          component: 'Select',
          defaultValue: 0,
          rules: 'selectRequired',
          componentProps: {
            options: [
              {
                label: $t('page.system.notification.readRequirementNone'),
                value: 0,
              },
              {
                label: $t('page.system.notification.readRequirementMust'),
                value: 1,
              },
              {
                label: $t('page.system.notification.readRequirementReceipt'),
                value: 2,
              },
            ],
          },
        },
        {
          fieldName: 'deliverChannels',
          label: $t('page.system.notification.displayMode'),
          component: 'CheckboxGroup',
          defaultValue: ['BOARD'],
          formItemClass: 'col-span-full',
          help: $t('page.system.notification.displayModeHint'),
          componentProps: {
            options: getDeliverChannelOptions(),
          },
        },
        {
          fieldName: 'remindChannels',
          label: $t('page.system.notification.publishReminder'),
          component: 'CheckboxGroup',
          defaultValue: ['INAPP'],
          formItemClass: 'col-span-full',
          // 可选渠道与后端已注册的投递器保持一致：只有真正能投递的渠道才允许勾选
          componentProps: {
            options: [
              {
                label: $t('page.system.notification.remindInapp'),
                value: 'INAPP',
              },
            ],
          },
        },
        {
          fieldName: 'publishTime',
          label: $t('page.system.notification.publishTime'),
          component: 'DatePicker',
          componentProps: {
            allowClear: true,
            class: 'w-full',
            showTime: true,
            format: 'YYYY-MM-DD HH:mm:ss',
            valueFormat: 'YYYY-MM-DD HH:mm:ss',
            placeholder: $t('page.system.notification.publishStartPlaceholder'),
          },
        },
        {
          fieldName: 'publishEndTime',
          label: $t('page.system.notification.publishEndTime'),
          component: 'DatePicker',
          componentProps: {
            allowClear: true,
            class: 'w-full',
            showTime: true,
            format: 'YYYY-MM-DD HH:mm:ss',
            valueFormat: 'YYYY-MM-DD HH:mm:ss',
            placeholder: $t(
              'page.system.notification.publishEndTimePlaceholder',
            ),
          },
        },
        {
          fieldName: 'link',
          label: $t('page.system.notification.link'),
          component: 'Input',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.notification.linkPlaceholder'),
            allowClear: true,
          },
        },
      ],
    },
    // 公告内容：标题、栏目、紧急程度、摘要、正文、附件
    {
      type: 'group',
      name: 'announcementContent',
      title: $t('page.system.notification.announcementContent'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'title',
          label: $t('page.system.notification.title'),
          component: 'Input',
          rules: 'required',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.notification.titlePlaceholder'),
            maxlength: 100,
          },
        },
        {
          fieldName: 'category',
          label: $t('page.system.notification.category'),
          component: 'Select',
          componentProps: () => ({
            placeholder: $t('page.system.notification.categoryPlaceholder'),
            allowClear: true,
            options: getCategoryOptions(),
          }),
        },
        {
          fieldName: 'priority',
          label: $t('page.system.notification.priority'),
          component: 'Select',
          rules: 'selectRequired',
          componentProps: () => ({
            placeholder: $t('page.system.notification.priorityPlaceholder'),
            options: getPriorityOptions(),
          }),
        },
        {
          fieldName: 'summary',
          label: $t('page.system.notification.summary'),
          component: 'Textarea',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.notification.summaryPlaceholder'),
            rows: 3,
            maxlength: 500,
            showCount: true,
          },
        },
        {
          fieldName: 'content',
          label: $t('page.system.notification.contentBody'),
          component: 'NotificationEditor',
          rules: 'required',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.notification.contentPlaceholder'),
            minHeight: 340,
          },
        },
        {
          fieldName: 'attachments',
          label: $t('page.system.notification.attachments'),
          component: 'NotificationAttachments',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.notification.attachmentsPlaceholder'),
            uploadText: $t('page.system.notification.attachmentsUpload'),
          },
        },
      ],
    },
    // 发布范围：规则段（包含/排除，一段段叠加）
    {
      type: 'group',
      name: 'targetScope',
      title: $t('page.system.notification.targetType'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'targetRules',
          component: 'NotificationTargetRules',
          formItemClass: 'col-span-full',
          hideLabel: true,
          defaultValue: [{ ids: [], mode: 'INCLUDE', targetType: 'ALL' }],
          rules: z
            .array(
              z.object({
                ids: z.array(z.union([z.number(), z.string()])).optional(),
                mode: z.string(),
                targetType: z.string(),
              }),
            )
            .min(1, '至少添加一条发布范围规则')
            .refine(
              (list) =>
                list.every(
                  (rule) =>
                    rule.targetType === 'ALL' || (rule.ids?.length ?? 0) > 0,
                ),
              '存在未选择对象的规则段',
            ),
        },
      ],
    },
  ];
}

// ========== Grid Columns ==========
