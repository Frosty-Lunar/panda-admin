import type { PandaFormSchema } from '#/adapter/form';
import type { SystemStorageConfigApi } from '#/api/system/ossConfig';

import { h } from 'vue';

import { z } from '#/adapter/form';
import { $t } from '#/locales';

export interface FormSchemaHandlers {
  /** 打开服务器目录浏览弹窗(本地存储根目录选择) */
  onBrowseLocalRoot?: () => void;
}

export const STORAGE_STATUS_OPTIONS = [
  { label: $t('page.system.ossConfig.enabled'), value: 0 },
  { label: $t('page.system.ossConfig.disabled'), value: 1 },
] satisfies Array<{
  label: string;
  value: SystemStorageConfigApi.StorageStatus;
}>;

export const STORAGE_HEALTH_STATUS_OPTIONS = [
  { label: $t('page.system.ossConfig.healthUnknown'), value: 0 },
  { label: $t('page.system.ossConfig.healthAvailable'), value: 1 },
  { label: $t('page.system.ossConfig.healthUnavailable'), value: 2 },
] satisfies Array<{
  label: string;
  value: SystemStorageConfigApi.HealthStatus;
}>;

export const STORAGE_TYPE_OPTIONS = [
  {
    label: $t('page.system.ossConfig.s3Compatible'),
    value: 'S3_COMPATIBLE',
  },
  {
    label: $t('page.system.ossConfig.localFilesystem'),
    value: 'LOCAL_FILESYSTEM',
  },
] satisfies Array<{
  label: string;
  value: SystemStorageConfigApi.StorageType;
}>;

export const S3_PATH_STYLE_OPTIONS = [
  { label: $t('page.system.ossConfig.pathStyleEnabled'), value: true },
  { label: $t('page.system.ossConfig.pathStyleDisabled'), value: false },
];

function isLocalFilesystem(values: Record<string, unknown>) {
  return values.storageType === 'LOCAL_FILESYSTEM';
}

function isS3Compatible(values: Record<string, unknown>) {
  return values.storageType === 'S3_COMPATIBLE';
}

export function createDefaultStorageConfigValues(): SystemStorageConfigApi.FormValues {
  return {
    name: '',
    storageType: 'S3_COMPATIBLE',
    endpoint: '',
    region: 'us-east-1',
    accessKeyId: '',
    accessKeySecret: '',
    bucketName: '',
    pathPrefix: '',
    publicBaseUrl: '',
    pathStyleAccessEnabled: false,
    localRootPath: '',
    status: 0,
    healthStatus: 0,
    remark: '',
  };
}

export function getStatusColor(status?: null | number) {
  return status === 0 ? 'success' : 'default';
}

export function getStatusText(status?: null | number) {
  return (
    STORAGE_STATUS_OPTIONS.find((item) => item.value === status)?.label ?? '-'
  );
}

export function getHealthStatusColor(healthStatus?: null | number) {
  if (healthStatus === 1) return 'success';
  if (healthStatus === 2) return 'error';
  return 'default';
}

export function getHealthStatusText(healthStatus?: null | number) {
  return (
    STORAGE_HEALTH_STATUS_OPTIONS.find((item) => item.value === healthStatus)
      ?.label ?? '-'
  );
}

export function getStorageTypeColor(
  storageType?: SystemStorageConfigApi.StorageType,
) {
  return storageType === 'LOCAL_FILESYSTEM' ? 'processing' : 'purple';
}

export function getStorageTypeText(
  storageType?: SystemStorageConfigApi.StorageType,
) {
  return (
    STORAGE_TYPE_OPTIONS.find((item) => item.value === storageType)?.label ??
    '-'
  );
}

export function useGridFormSchema(): PandaFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: $t('page.system.ossConfig.name'),
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.ossConfig.namePlaceholder'),
        allowClear: true,
      },
    },
    {
      fieldName: 'storageType',
      label: $t('page.system.ossConfig.storageType'),
      component: 'Select',
      componentProps: {
        placeholder: $t('page.system.ossConfig.storageTypePlaceholder'),
        allowClear: true,
        options: STORAGE_TYPE_OPTIONS,
      },
    },
    {
      fieldName: 'status',
      label: $t('page.system.ossConfig.status'),
      component: 'Select',
      componentProps: {
        placeholder: $t('page.system.ossConfig.statusPlaceholder'),
        allowClear: true,
        options: STORAGE_STATUS_OPTIONS,
      },
    },
    {
      fieldName: 'healthStatus',
      label: $t('page.system.ossConfig.healthStatus'),
      component: 'Select',
      componentProps: {
        placeholder: $t('page.system.ossConfig.healthStatusPlaceholder'),
        allowClear: true,
        options: STORAGE_HEALTH_STATUS_OPTIONS,
      },
    },
  ];
}

export function useFormSchema(
  handlers?: FormSchemaHandlers,
): PandaFormSchema[] {
  return [
    // ── 隐藏辅助字段 ──
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      component: 'Input',
      fieldName: 'active',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      component: 'Input',
      fieldName: 'localRootConfigured',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },

    {
      type: 'group',
      name: 'basic',
      title: $t('page.system.ossConfig.sectionBasic'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'name',
          label: $t('page.system.ossConfig.name'),
          component: 'Input',
          rules: 'required',
          componentProps: {
            placeholder: $t('page.system.ossConfig.namePlaceholder'),
            maxlength: 100,
          },
        },
        {
          fieldName: 'storageType',
          label: $t('page.system.ossConfig.storageType'),
          help: $t('page.system.ossConfig.storageTypeDescription'),
          component: 'Select',
          rules: 'selectRequired',
          dependencies: {
            triggerFields: ['id'],
            componentProps(values) {
              return {
                disabled: Boolean(values.id),
                options: STORAGE_TYPE_OPTIONS,
                placeholder: $t('page.system.ossConfig.storageTypePlaceholder'),
              };
            },
          },
        },
        {
          fieldName: 'status',
          label: $t('page.system.ossConfig.status'),
          component: 'RadioGroup',
          rules: 'selectRequired',
          dependencies: {
            triggerFields: ['active'],
            componentProps(values) {
              return {
                buttonStyle: 'solid',
                disabled: values.active === true,
                optionType: 'button',
                options: STORAGE_STATUS_OPTIONS,
              };
            },
          },
        },
      ],
    },

    // ── 连接配置（S3）：先地址，再桶，最后签名细节 ──
    {
      type: 'group',
      name: 'connection',
      title: $t('page.system.ossConfig.sectionConnection'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'endpoint',
          label: $t('page.system.ossConfig.endpoint'),
          help: $t('page.system.ossConfig.endpointDescription'),
          component: 'Input',
          rules: 'required',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.ossConfig.endpointPlaceholder'),
            maxlength: 255,
          },
          dependencies: {
            triggerFields: ['storageType'],
            if(values) {
              return isS3Compatible(values);
            },
          },
        },
        {
          fieldName: 'region',
          label: $t('page.system.ossConfig.region'),
          component: 'Input',
          rules: 'required',
          componentProps: {
            placeholder: $t('page.system.ossConfig.regionPlaceholder'),
            maxlength: 64,
          },
          dependencies: {
            triggerFields: ['storageType'],
            if(values) {
              return isS3Compatible(values);
            },
          },
        },
        {
          fieldName: 'bucketName',
          label: $t('page.system.ossConfig.bucketName'),
          component: 'Input',
          rules: 'required',
          componentProps: {
            placeholder: $t('page.system.ossConfig.bucketNamePlaceholder'),
            maxlength: 128,
          },
          dependencies: {
            triggerFields: ['storageType'],
            if(values) {
              return isS3Compatible(values);
            },
          },
        },
        {
          fieldName: 'pathPrefix',
          label: $t('page.system.ossConfig.pathPrefix'),
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.ossConfig.pathPrefixPlaceholder'),
            maxlength: 255,
          },
          dependencies: {
            triggerFields: ['storageType'],
            if(values) {
              return isS3Compatible(values);
            },
          },
        },
        {
          fieldName: 'pathStyleAccessEnabled',
          label: $t('page.system.ossConfig.pathStyleAccessEnabled'),
          help: $t('page.system.ossConfig.pathStyleAccessDescription'),
          component: 'RadioGroup',
          rules: 'selectRequired',
          componentProps: {
            buttonStyle: 'solid',
            optionType: 'button',
            options: S3_PATH_STYLE_OPTIONS,
          },
          dependencies: {
            triggerFields: ['storageType'],
            if(values) {
              return isS3Compatible(values);
            },
          },
        },
        {
          fieldName: 'publicBaseUrl',
          label: $t('page.system.ossConfig.publicBaseUrl'),
          component: 'Input',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.ossConfig.publicBaseUrlPlaceholder'),
            maxlength: 512,
          },
          dependencies: {
            triggerFields: ['storageType'],
            if(values) {
              return isS3Compatible(values);
            },
          },
        },
      ],
    },

    // ── 访问凭据（S3）：密钥成对填写 ──
    {
      type: 'group',
      name: 'credentials',
      title: $t('page.system.ossConfig.sectionCredentials'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'accessKeyId',
          label: $t('page.system.ossConfig.accessKeyId'),
          component: 'Input',
          rules: 'required',
          componentProps: {
            placeholder: $t('page.system.ossConfig.accessKeyIdPlaceholder'),
            maxlength: 255,
          },
          dependencies: {
            triggerFields: ['storageType'],
            if(values) {
              return isS3Compatible(values);
            },
          },
        },
        {
          fieldName: 'accessKeySecret',
          label: $t('page.system.ossConfig.accessKeySecret'),
          help: $t('page.system.ossConfig.accessKeySecretDescription'),
          component: 'InputPassword',
          componentProps: {
            placeholder: $t('page.system.ossConfig.accessKeySecretPlaceholder'),
            maxlength: 1024,
          },
          dependencies: {
            triggerFields: ['id', 'storageType'],
            if(values) {
              return isS3Compatible(values);
            },
            rules(values) {
              if (!isS3Compatible(values) || values.id)
                return z.string().optional();
              return z.string().min(1, {
                message: $t('page.system.ossConfig.accessKeySecretRequired'),
              });
            },
            componentProps(values) {
              return {
                maxlength: 1024,
                placeholder: values.id
                  ? $t('page.system.ossConfig.accessKeySecretEditPlaceholder')
                  : $t('page.system.ossConfig.accessKeySecretPlaceholder'),
              };
            },
          },
        },
      ],
    },

    // ── 本地存储：只有目录一项 ──
    {
      type: 'group',
      name: 'local',
      title: $t('page.system.ossConfig.sectionLocal'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1',
      children: [
        {
          fieldName: 'localRootPath',
          label: $t('page.system.ossConfig.localRootPath'),
          help: $t('page.system.ossConfig.localRootPathDescription'),
          component: 'Input',
          formItemClass: 'col-span-full',
          dependencies: {
            triggerFields: ['active', 'id', 'storageType'],
            if(values) {
              return isLocalFilesystem(values);
            },
            rules(values) {
              if (!isLocalFilesystem(values) || values.id) {
                return z.string().optional();
              }
              return z
                .string()
                .trim()
                .min(1, {
                  message: $t('page.system.ossConfig.localRootPathRequired'),
                });
            },
            componentProps(values) {
              return {
                autocomplete: 'off',
                disabled: values.active === true,
                maxlength: 1024,
                placeholder: values.id
                  ? $t('page.system.ossConfig.localRootPathEditPlaceholder')
                  : $t('page.system.ossConfig.localRootPathPlaceholder'),
                suffix: handlers?.onBrowseLocalRoot
                  ? h(
                      'span',
                      {
                        class: 'cursor-pointer pr-1 text-xs text-primary',
                        onClick: (event: Event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          handlers?.onBrowseLocalRoot?.();
                        },
                      },
                      $t('page.system.ossConfig.browse'),
                    )
                  : undefined,
              };
            },
          },
        },
      ],
    },

    // ── 备注 ──
    {
      type: 'group',
      name: 'notes',
      title: $t('page.system.ossConfig.remark'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1',
      children: [
        {
          fieldName: 'remark',
          label: $t('page.system.ossConfig.remark'),
          component: 'Textarea',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.ossConfig.remarkPlaceholder'),
            maxlength: 500,
            rows: 3,
            showCount: true,
          },
        },
      ],
    },
  ];
}
