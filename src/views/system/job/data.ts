import type { PandaFormSchema } from '#/adapter/form';
import type { SystemJobApi } from '#/api/system/job';

import { listSystemJobHandlers } from '#/api/system/job';
import { $t } from '#/locales';

export const JOB_STATUS_OPTIONS = [
  { label: $t('page.system.job.enabled'), value: 0 },
  { label: $t('page.system.job.disabled'), value: 1 },
];

export const JOB_CONCURRENT_OPTIONS = [
  { label: $t('page.system.job.concurrentNo'), value: 0 },
  { label: $t('page.system.job.concurrentYes'), value: 1 },
];

export const JOB_MISFIRE_OPTIONS = [
  { label: $t('page.system.job.misfireFireAndProceed'), value: 1 },
  { label: $t('page.system.job.misfireIgnore'), value: 2 },
  { label: $t('page.system.job.misfireDoNothing'), value: 3 },
];

export const JOB_LOG_STATUS_OPTIONS = [
  { label: $t('page.system.job.success'), value: 0 },
  { label: $t('page.system.job.failed'), value: 1 },
];

export const JOB_TRIGGER_TYPE_OPTIONS = [
  { label: $t('page.system.job.triggerScheduled'), value: 0 },
  { label: $t('page.system.job.triggerManual'), value: 1 },
];

export function getTriggerTypeText(triggerType?: number) {
  return (
    JOB_TRIGGER_TYPE_OPTIONS.find((item) => item.value === triggerType)
      ?.label ?? '-'
  );
}

export function createDefaultJobValues(): SystemJobApi.Job {
  return {
    jobName: '',
    jobGroup: 'SYSTEM',
    handlerName: undefined,
    jobParams: '{"retainDays":30}',
    cronExpression: '0 0 2 * * ?',
    misfirePolicy: 3,
    concurrent: 0,
    status: 0,
    remark: '',
  };
}

export function getStatusColor(status?: number) {
  return status === 0 ? 'success' : 'default';
}

export function getStatusText(status?: number) {
  return JOB_STATUS_OPTIONS.find((item) => item.value === status)?.label ?? '-';
}

export function getConcurrentText(concurrent?: number) {
  return (
    JOB_CONCURRENT_OPTIONS.find((item) => item.value === concurrent)?.label ??
    '-'
  );
}

export function getLogStatusColor(status?: number) {
  return status === 0 ? 'success' : 'error';
}

export function getLogStatusText(status?: number) {
  return (
    JOB_LOG_STATUS_OPTIONS.find((item) => item.value === status)?.label ?? '-'
  );
}

export async function listSystemJobHandlerOptions() {
  const handlers = await listSystemJobHandlers();
  return handlers.map((item) => ({
    ...item,
    optionLabel: item.handlerClassName,
  }));
}

export function useGridFormSchema(): PandaFormSchema[] {
  return [
    {
      fieldName: 'jobName',
      label: $t('page.system.job.jobName'),
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.job.jobNamePlaceholder'),
        allowClear: true,
      },
    },
    {
      fieldName: 'handlerName',
      label: $t('page.system.job.handlerName'),
      component: 'ApiSelect',
      componentProps: {
        api: listSystemJobHandlerOptions,
        labelField: 'optionLabel',
        valueField: 'handlerName',
        placeholder: $t('page.system.job.handlerNamePlaceholder'),
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: $t('page.system.job.status'),
      component: 'Select',
      componentProps: {
        placeholder: $t('page.system.job.statusPlaceholder'),
        allowClear: true,
        options: JOB_STATUS_OPTIONS,
      },
    },
  ];
}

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
    {
      type: 'group',
      name: 'basic',
      title: $t('page.system.job.basicGroup'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'jobName',
          label: $t('page.system.job.jobName'),
          component: 'Input',
          rules: 'required',
          componentProps: {
            placeholder: $t('page.system.job.jobNamePlaceholder'),
            maxlength: 100,
          },
        },
        {
          fieldName: 'jobGroup',
          label: $t('page.system.job.jobGroup'),
          component: 'Input',
          rules: 'required',
          componentProps: {
            placeholder: $t('page.system.job.jobGroupPlaceholder'),
            maxlength: 100,
          },
        },
        {
          fieldName: 'handlerName',
          label: $t('page.system.job.handlerName'),
          component: 'ApiSelect',
          rules: 'selectRequired',
          componentProps: {
            api: listSystemJobHandlerOptions,
            labelField: 'optionLabel',
            valueField: 'handlerName',
            placeholder: $t('page.system.job.handlerNamePlaceholder'),
          },
        },
        {
          fieldName: 'misfirePolicy',
          label: $t('page.system.job.misfirePolicy'),
          component: 'Select',
          rules: 'selectRequired',
          componentProps: {
            options: JOB_MISFIRE_OPTIONS,
            placeholder: $t('page.system.job.misfirePolicyPlaceholder'),
          },
        },
      ],
    },
    {
      type: 'group',
      name: 'execution',
      title: $t('page.system.job.executionGroup'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'concurrent',
          label: $t('page.system.job.concurrent'),
          component: 'RadioGroup',
          rules: 'selectRequired',
          componentProps: {
            options: JOB_CONCURRENT_OPTIONS,
          },
        },
        {
          fieldName: 'status',
          label: $t('page.system.job.status'),
          component: 'RadioGroup',
          rules: 'selectRequired',
          componentProps: {
            options: JOB_STATUS_OPTIONS,
          },
        },
        {
          fieldName: 'remark',
          label: $t('page.system.job.remark'),
          component: 'Textarea',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.job.remarkPlaceholder'),
            maxlength: 500,
            rows: 3,
            showCount: true,
          },
        },
      ],
    },
  ];
}
