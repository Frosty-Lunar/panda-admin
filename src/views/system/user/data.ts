import type { PandaFormSchema } from '#/adapter/form';
import type { SystemUserApi } from '#/api/system/user';

import { z } from '#/adapter/form';
import { getAllSystemRole } from '#/api/system/role';
import { $t } from '#/locales';
import {
  dictValueParser,
  getDictLabel,
  getDictOptions,
  getDictTagProps,
} from '#/utils/dict';
import { getRangePickerDefaultProps } from '#/utils/rangePickerProps';

export const USER_DICT_TYPES = {
  COMMON_STATUS: 'common_status',
  SYSTEM_USER_SEX: 'system_user_sex',
} as const;

/** 用户新增/编辑表单 */
export function useFormSchema(): PandaFormSchema[] {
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
      name: 'account',
      title: $t('page.system.user.accountGroup'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'username',
          label: $t('page.system.user.username'),
          component: 'PandaInput',
          rules: 'required',
          componentProps: {
            placeholder: $t('page.system.user.usernamePlaceholder'),
          },
        },
        {
          fieldName: 'password',
          label: $t('page.system.user.initialPassword'),
          component: 'PandaInputPassword',
          componentProps: {
            placeholder: $t('page.system.user.initialPasswordPlaceholder'),
          },
          dependencies: {
            triggerFields: ['id'],
            rules(values) {
              if (values.id) return z.string().optional();
              return z
                .string()
                .min(1, {
                  message: $t('ui.formRules.required', [
                    $t('page.system.user.initialPassword'),
                  ]),
                })
                .min(8, { message: $t('page.system.user.passwordLength') });
            },
            show(values) {
              return !values.id;
            },
          },
        },
      ],
    },
    {
      type: 'group',
      name: 'profile',
      title: $t('page.system.user.profileGroup'),
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'realName',
          label: $t('page.system.user.realName'),
          component: 'PandaInput',
          rules: 'required',
          componentProps: {
            placeholder: $t('page.system.user.realNamePlaceholder'),
          },
        },
        {
          fieldName: 'sex',
          label: $t('page.system.user.sex'),
          component: 'PandaSelect',
          componentProps: () => ({
            options: getDictOptions(
              USER_DICT_TYPES.SYSTEM_USER_SEX,
              dictValueParser.number,
            ),
            placeholder: $t('page.system.user.sexPlaceholder'),
          }),
        },
        {
          fieldName: 'mobile',
          label: $t('page.system.user.mobile'),
          component: 'PandaInput',
          componentProps: {
            placeholder: $t('page.system.user.mobilePlaceholder'),
          },
        },
        {
          fieldName: 'email',
          label: $t('page.system.user.email'),
          component: 'PandaInput',
          componentProps: {
            placeholder: $t('page.system.user.emailPlaceholder'),
          },
        },
        {
          fieldName: 'remark',
          label: $t('page.system.user.remark'),
          component: 'Textarea',
          formItemClass: 'col-span-full',
          componentProps: {
            placeholder: $t('page.system.user.remarkPlaceholder'),
            rows: 3,
          },
        },
      ],
    },
  ];
}

/** 重置密码表单 */
export function useResetPasswordFormSchema(): PandaFormSchema[] {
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
      fieldName: 'newPassword',
      label: $t('page.system.user.newPassword'),
      component: 'PandaInputPassword',
      rules: z
        .string()
        .min(1, {
          message: $t('ui.formRules.required', [
            $t('page.system.user.newPassword'),
          ]),
        })
        .min(8, { message: $t('page.system.user.passwordLength') }),
      componentProps: {
        placeholder: $t('page.system.user.newPasswordPlaceholder'),
      },
    },
    {
      fieldName: 'confirmPassword',
      label: $t('page.system.user.confirmPassword'),
      component: 'PandaInputPassword',
      rules: z
        .string()
        .min(1, {
          message: $t('ui.formRules.required', [
            $t('page.system.user.confirmPassword'),
          ]),
        })
        .min(8, { message: $t('page.system.user.passwordLength') }),
      componentProps: {
        placeholder: $t('page.system.user.confirmPasswordPlaceholder'),
      },
      dependencies: {
        rules(values) {
          const { newPassword } = values;
          return z
            .string()
            .min(1, {
              message: $t('ui.formRules.required', [
                $t('page.system.user.confirmPassword'),
              ]),
            })
            .min(8, { message: $t('page.system.user.passwordLength') })
            .refine(
              (value) => value === newPassword,
              $t('page.system.user.passwordMismatch'),
            );
        },
        triggerFields: ['newPassword'],
      },
    },
  ];
}

/** 搜索表单 */
export function useGridFormSchema(): PandaFormSchema[] {
  return [
    {
      fieldName: 'username',
      label: $t('page.system.user.username'),
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.user.searchUsername'),
        allowClear: true,
      },
    },
    {
      fieldName: 'realName',
      label: $t('page.system.user.realName'),
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.user.realNamePlaceholder'),
        allowClear: true,
      },
    },
    {
      fieldName: 'mobile',
      label: $t('page.system.user.mobile'),
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.user.searchMobile'),
        allowClear: true,
      },
    },
    {
      fieldName: 'status',
      label: $t('page.system.user.status'),
      component: 'Select',
      componentProps: () => ({
        allowClear: true,
        options: getDictOptions(
          USER_DICT_TYPES.COMMON_STATUS,
          dictValueParser.number,
        ),
        placeholder: $t('page.system.user.status'),
      }),
    },
    {
      fieldName: 'createTime',
      label: $t('page.system.user.createTime'),
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
    {
      fieldName: 'roleId',
      label: $t('page.system.user.role'),
      component: 'ApiSelect',
      componentProps: {
        api: getAllSystemRole,
        labelField: 'name',
        valueField: 'id',
        placeholder: $t('page.system.user.rolePlaceholder'),
        allowClear: true,
      },
    },
  ];
}

export function getRoleSummary(
  roles: Array<Pick<SystemUserApi.UserRoleSummary, 'name'>>,
) {
  if (roles.length === 0) return $t('page.system.user.noRole');
  if (roles.length === 1)
    return roles[0]?.name ?? $t('page.system.user.noRole');
  return $t('page.system.user.roleSummary', {
    name: roles[0]?.name ?? '-',
    count: roles.length,
  });
}

export function getRoleStatusColor(status?: number) {
  return status === undefined
    ? 'default'
    : getDictTagProps('common_status', status).color;
}

export function getRoleStatusText(status?: number) {
  return status === undefined ? '-' : getDictLabel('common_status', status);
}

export function getRoleTypeText(type?: number) {
  return type === undefined ? '-' : getDictLabel('role_type', type);
}
