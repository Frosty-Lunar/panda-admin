import type { PandaFormSchema } from '#/adapter/form';
import type { SystemRoleApi } from '#/api/system/role';

import { DICT_TYPE_CODES } from '#/constants/dict-types';
import { $t } from '#/locales';
import {
  dictValueParser,
  getDictLabel,
  getDictOptions,
  getDictTagProps,
} from '#/utils/dict';
import { getRangePickerDefaultProps } from '#/utils/rangePickerProps';

const DICT_TYPE = DICT_TYPE_CODES.role;

export const ROLE_DICT_TYPES = Object.values(DICT_TYPE);

export function createDefaultRoleFormValues(): SystemRoleApi.Role {
  return {
    id: undefined,
    name: '',
    code: '',
    sort: 0,
    status: 0,
    remark: '',
    type: 2,
  };
}

export function useFormSchema(): PandaFormSchema<SystemRoleApi.Role>[] {
  return [
    {
      component: 'PandaInput',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      type: 'group',
      name: 'basic',
      title: $t('page.system.role.basicGroup'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'name',
          label: $t('page.system.role.name'),
          component: 'PandaInput',
          rules: 'required',
          componentProps: {
            placeholder: $t('page.system.role.namePlaceholder'),
          },
        },
        {
          fieldName: 'code',
          label: $t('page.system.role.code'),
          component: 'PandaInput',
          rules: 'required',
          componentProps: {
            placeholder: $t('page.system.role.codePlaceholder'),
          },
        },
        {
          fieldName: 'sort',
          label: $t('page.system.role.sort'),
          component: 'InputNumber',
          rules: 'required',
          componentProps: {
            min: 0,
            precision: 0,
            class: 'w-full',
          },
        },
        {
          fieldName: 'status',
          label: $t('page.system.role.status'),
          component: 'RadioGroup',
          rules: 'selectRequired',
          componentProps() {
            return {
              buttonStyle: 'solid',
              optionType: 'button',
              options: getRoleStatusOptions(),
            };
          },
        },
      ],
    },
    {
      type: 'group',
      name: 'extra',
      title: $t('page.system.role.remarkGroup'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1',
      children: [
        {
          fieldName: 'remark',
          label: $t('page.system.role.remark'),
          component: 'PandaTextarea',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.role.remarkPlaceholder'),
            rows: 3,
          },
        },
      ],
    },
  ];
}

export function useGridFormSchema(): PandaFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: $t('page.system.role.name'),
      component: 'PandaInput',
      componentProps: {
        placeholder: $t('page.system.role.searchName'),
        allowClear: true,
      },
    },
    {
      fieldName: 'code',
      label: $t('page.system.role.code'),
      component: 'PandaInput',
      componentProps: {
        placeholder: $t('page.system.role.searchCode'),
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: $t('page.system.role.status'),
      component: 'PandaSelect',
      componentProps() {
        return {
          placeholder: $t('page.system.role.searchStatus'),
          allowClear: true,
          options: getRoleStatusOptions(),
        };
      },
    },
    {
      fieldName: 'createTime',
      label: $t('page.system.role.createTime'),
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
  ];
}

export function getRoleStatusOptions() {
  return getDictOptions(DICT_TYPE.STATUS, dictValueParser.number);
}

export function getRoleStatusColor(status?: number) {
  return status === undefined
    ? 'default'
    : getDictTagProps(DICT_TYPE.STATUS, status).color;
}

export function getRoleStatusText(status?: number) {
  return status === undefined ? '-' : getDictLabel(DICT_TYPE.STATUS, status);
}

export function getRoleTypeColor(type?: number) {
  return type === undefined
    ? 'default'
    : getDictTagProps(DICT_TYPE.ROLE_TYPE, type).color;
}

export function getRoleTypeText(type?: number) {
  return type === undefined ? '-' : getDictLabel(DICT_TYPE.ROLE_TYPE, type);
}
