import type { PandaFormSchema } from '#/adapter/form';

import { $t } from '#/locales';
import {
  dictValueParser,
  getDictLabel,
  getDictOptions,
  getDictTagProps,
} from '#/utils/dict';

// ========== Grid Form Schemas ==========

export function useTypeGridFormSchema(): PandaFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: $t('page.system.dict.typeName'),
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.dict.typeNamePlaceholder'),
        allowClear: true,
      },
    },
    {
      fieldName: 'typeCode',
      label: $t('page.system.dict.typeCode'),
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.dict.typeCodePlaceholder'),
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: $t('page.system.dict.status'),
      component: 'Select',
      componentProps: () => ({
        placeholder: $t('page.system.dict.status'),
        allowClear: true,
        options: getStatusOptions(),
      }),
    },
  ];
}

export function useItemGridFormSchema(): PandaFormSchema[] {
  return [
    {
      fieldName: 'label',
      label: $t('page.system.dict.label'),
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.dict.labelPlaceholder'),
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: $t('page.system.dict.status'),
      component: 'Select',
      componentProps: () => ({
        placeholder: $t('page.system.dict.status'),
        allowClear: true,
        options: getStatusOptions(),
      }),
    },
  ];
}

// ========== Grid Columns ==========

// ========== Dict Options & Helpers ==========

export function getStatusOptions() {
  return getDictOptions('common_status', dictValueParser.number);
}

export const dictTypeFormRules = {
  nameZhCn: [
    { required: true, message: $t('page.system.dict.typeNameZhCnRequired') },
  ],
  nameEn: [
    { required: true, message: $t('page.system.dict.typeNameEnRequired') },
  ],
  typeCode: [
    { required: true, message: $t('page.system.dict.typeCodeRequired') },
  ],
  status: [{ required: true, message: $t('page.system.dict.statusRequired') }],
};

export const dictItemFormRules = {
  labelZhCn: [
    { required: true, message: $t('page.system.dict.labelZhCnRequired') },
  ],
  labelEn: [
    { required: true, message: $t('page.system.dict.labelEnRequired') },
  ],
  value: [{ required: true, message: $t('page.system.dict.valueRequired') }],
  sort: [{ required: true, message: $t('page.system.dict.sortRequired') }],
  status: [{ required: true, message: $t('page.system.dict.statusRequired') }],
};

export function getStatusText(status?: number) {
  return status === undefined ? '-' : getDictLabel('common_status', status);
}

export function getStatusColor(status?: number) {
  return status === undefined
    ? 'default'
    : getDictTagProps('common_status', status).color;
}

export function getTagTypeText(tagType?: string) {
  return tagType ? getDictLabel('system_dict_tag_type', tagType) : '-';
}

export function getTagTypeColor(tagType?: string) {
  return tagType
    ? getDictTagProps('system_dict_tag_type', tagType).color
    : 'default';
}

export function getColorTypeText(colorType?: string) {
  return colorType ?? '-';
}

export function getColorTypeColor(colorType?: string) {
  return colorType ?? 'default';
}
