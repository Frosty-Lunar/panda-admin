import type { PandaFormSchema } from '#/adapter/form';

import { $t } from '#/locales';

export interface GroupOption {
  label: string;
  value: string;
}

export function useGridFormSchema(
  getGroupOptions: () => GroupOption[],
): PandaFormSchema[] {
  return [
    {
      fieldName: 'configGroup',
      label: $t('page.system.config.configGroup'),
      component: 'Select',
      componentProps: () => ({
        placeholder: $t('page.system.config.configGroupPlaceholder'),
        allowClear: true,
        showSearch: true,
        options: getGroupOptions(),
      }),
    },
    {
      fieldName: 'configKey',
      label: $t('page.system.config.configKey'),
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.config.configKeyPlaceholder'),
        allowClear: true,
      },
    },
    {
      fieldName: 'description',
      label: $t('page.system.config.description'),
      component: 'Input',
      componentProps: {
        placeholder: $t('page.system.config.descriptionPlaceholder'),
        allowClear: true,
      },
    },
  ];
}

export const configFormRules = {
  configKey: [
    { required: true, message: $t('page.system.config.configKeyRequired') },
  ],
};
