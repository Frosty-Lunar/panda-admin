import type {
  PandaFormProps as FormProps,
  PandaFormSchema as FormSchema,
  FormValues,
} from '@panda/common-ui';

import type { ComponentPropsMap, ComponentType } from './component';

import { setupPandaForm, usePandaForm as useForm, z } from '@panda/common-ui';
import { $t } from '@panda/locales';

async function initSetupPandaForm() {
  setupPandaForm<ComponentType>({
    config: {
      // shadcn-vue 组件统一使用 v-model:modelValue（antd 的 value 协议已废弃）
      baseModelPropName: 'modelValue',

      // 只有非标准协议的组件才需要单独声明
      modelPropNameMap: {
        Checkbox: 'checked',
        Radio: 'checked',
        Switch: 'checked',
        Upload: 'fileList',
      },
    },
    rules: {
      // 输入项目必填国际化适配
      required: (value, _params, ctx) => {
        if (value === undefined || value === null || value.length === 0) {
          return $t('ui.formRules.required', [ctx.label]);
        }
        return true;
      },
      // 选择项目必填国际化适配
      selectRequired: (value, _params, ctx) => {
        if (value === undefined || value === null) {
          return $t('ui.formRules.selectRequired', [ctx.label]);
        }
        return true;
      },
    },
  });
}
function usePandaForm<
  TFormValues extends FormValues = FormValues,
  TSubmitValues extends FormValues = TFormValues,
>(
  options: FormProps<
    ComponentType,
    ComponentPropsMap,
    TFormValues,
    TSubmitValues
  >,
) {
  return useForm<TFormValues, ComponentType, ComponentPropsMap, TSubmitValues>(
    options,
  );
}

export { initSetupPandaForm, usePandaForm, z };

export type PandaFormSchema<TValues extends FormValues = FormValues> =
  FormSchema<ComponentType, ComponentPropsMap, TValues>;
export type PandaFormProps<
  TFormValues extends FormValues = FormValues,
  TSubmitValues extends FormValues = TFormValues,
> = FormProps<ComponentType, ComponentPropsMap, TFormValues, TSubmitValues>;
