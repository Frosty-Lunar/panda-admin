/**
 * 通用组件共同的使用的基础组件，原先放在 adapter/form 内部，限制了使用范围，这里提取出来，方便其他地方使用
 * 可用于 panda-form、panda-modal、panda-drawer 等组件使用。
 *
 * 组件库统一为 shadcn-vue（reka-ui + Tailwind），表单 schema 通过这里的映射解析。
 */

/* eslint-disable vue/one-component-per-file */

import type { Component } from 'vue';

import type {
  ApiComponentSharedProps,
  BaseFormComponentType,
  CollapsibleParamsProps,
  IconPickerProps,
} from '@panda/common-ui';

import type {
  PandaTreeSelectFieldNames,
  PandaTreeSelectNode,
} from '@panda-core/shadcn-ui';

import { computed, defineAsyncComponent, defineComponent, h, ref } from 'vue';

import {
  ApiComponent,
  globalShareState,
  IconPicker,
  PandaCollapsibleParams,
} from '@panda/common-ui';
import { $t } from '@panda/locales';

import {
  NumberFieldContent,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
  Checkbox as PandaCheckbox,
  DatePicker as PandaDatePicker,
  DateRangePicker as PandaDateRangePicker,
  Input as PandaInputField,
  PandaInputPassword,
  NumberField as PandaNumberField,
  RadioGroup as PandaRadioGroup,
  PandaSelect,
  Switch as PandaSwitch,
  Textarea as PandaTextarea,
  PandaTreeSelect,
  PandaUploadField,
  RadioGroupItem,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

import NotificationAttachmentsField from '#/views/system/notification/modules/notification-attachments.vue';
import NotificationEditorField from '#/views/system/notification/modules/notification-editor-field.vue';
import NotificationTargetRulesField from '#/views/system/notification/modules/notification-target-rules.vue';
import NotificationPriorityPicker from '#/views/system/notification/modules/priority-picker.vue';

import { createThemeAwareButton } from './theme-aware-button';

const Upload = defineAsyncComponent(() =>
  import('@panda-core/shadcn-ui').then(() => PandaUploadField),
);

/** 带默认占位文案的包装，保持与旧适配层相同的 name/inheritAttrs 行为 */
const withDefaultPlaceholder = (
  component: Component,
  type: 'input' | 'select',
  componentProps: Record<string, any> = {},
) => {
  return defineComponent({
    name: (component as any).name ?? 'PandaField',
    inheritAttrs: false,
    setup: (props: any, { attrs, expose, slots }: any) => {
      const placeholder =
        props?.placeholder ||
        attrs?.placeholder ||
        $t(`ui.placeholder.${type}`);
      const innerRef = ref();
      expose(
        new Proxy(
          {},
          {
            get: (_target, key) => innerRef.value?.[key],
            has: (_target, key) => key in (innerRef.value || {}),
          },
        ),
      );
      return () =>
        h(
          component,
          { ...componentProps, placeholder, ...props, ...attrs, ref: innerRef },
          slots,
        );
    },
  });
};

/**
 * 单选组：把 `options` 数组转成 RadioGroup + RadioGroupItem。
 *
 * DOM 上的 radio 只能是字符串，但调用方的取值判断依赖真实类型
 * （例如 `type === 1` 的数字比较）。回写时必须换回选项原本的类型，
 * 否则点过一次之后所有基于 `===` 的判断都会失效。
 */
const RadioGroupField = defineComponent({
  name: 'RadioGroup',
  inheritAttrs: false,
  props: {
    modelValue: { default: undefined, type: [Number, String] },
    options: { default: () => [], type: Array },
  },
  emits: ['update:modelValue'],
  setup(props, { attrs, emit }) {
    /** 字符串回写 → 选项里声明的原始值；找不到时保留原样。 */
    function toOptionValue(raw: unknown) {
      const options = props.options as Array<{ value: unknown }>;
      const matched = options.find(
        (option) => String(option.value) === String(raw),
      );
      return matched ? matched.value : raw;
    }

    return () =>
      h(
        PandaRadioGroup,
        {
          ...attrs,
          /* 元件默认是 grid；改成一行，省出表单的垂直空间 */
          class: cn(
            'flex flex-wrap items-center gap-3',
            typeof attrs.class === 'string' ? attrs.class : undefined,
          ),
          modelValue:
            props.modelValue === undefined
              ? undefined
              : String(props.modelValue),
          'onUpdate:modelValue': (value: unknown) =>
            emit('update:modelValue', toOptionValue(value)),
        },
        () =>
          (props.options as Array<{ label: string; value: unknown }>).map(
            (option) =>
              h(
                'label',
                {
                  class: 'flex items-center gap-2 text-sm',
                  key: String(option.value),
                },
                [
                  h(RadioGroupItem, { value: String(option.value) }),
                  h('span', option.label),
                ],
              ),
          ),
      );
  },
});

/** 多选组：用 Checkbox 平铺，值保持数组 */
const CheckboxGroupField = defineComponent({
  name: 'CheckboxGroup',
  inheritAttrs: false,
  props: {
    modelValue: { default: () => [], type: Array },
    options: { default: () => [], type: Array },
  },
  emits: ['update:modelValue'],
  setup(props, { attrs, emit }) {
    const selected = computed(() => (props.modelValue ?? []).map(String));

    function toggle(value: string, checked: boolean) {
      const next = new Set(selected.value);
      if (checked) next.add(value);
      else next.delete(value);

      // 回写时保留原值的类型（数字 / 字符串），避免表单提交的类型漂移
      const byString = new Map(
        (props.options as Array<{ value: any }>).map((option) => [
          String(option.value),
          option.value,
        ]),
      );
      emit(
        'update:modelValue',
        [...next].map((key) => byString.get(key) ?? key),
      );
    }

    return () =>
      h(
        'div',
        { ...attrs, class: 'flex flex-wrap gap-x-4 gap-y-2' },
        (props.options as Array<{ label: string; value: any }>).map((option) =>
          h(
            'label',
            {
              class: 'flex items-center gap-2 text-sm',
              key: String(option.value),
            },
            [
              h(PandaCheckbox, {
                checked: selected.value.includes(String(option.value)),
                'onUpdate:checked': (checked: boolean) =>
                  toggle(String(option.value), checked),
              }),
              h('span', option.label),
            ],
          ),
        ),
      );
  },
});

/** 数字输入：NumberField 包一层，对齐 antd `InputNumber` 的 modelValue 语义 */
const NumberField = defineComponent({
  name: 'InputNumber',
  inheritAttrs: false,
  props: {
    modelValue: { default: undefined, type: [Number, String] },
  },
  emits: ['update:modelValue'],
  setup(props, { attrs, emit }) {
    // antd 允许空串表示「未填」，NumberField 只接受 number / null / undefined
    const toNumber = (value: null | number | string | undefined) => {
      if (value === '' || value === null || value === undefined)
        return undefined;
      const parsed = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(parsed) ? parsed : undefined;
    };

    return () =>
      h(
        PandaNumberField,
        {
          ...attrs,
          modelValue: toNumber(props.modelValue),
          'onUpdate:modelValue': (value: any) =>
            emit('update:modelValue', value),
        } as any,
        () =>
          h(NumberFieldContent, null, () => [
            h(NumberFieldDecrement),
            h(NumberFieldInput),
            h(NumberFieldIncrement),
          ]),
      );
  },
});

/** 分割线 */
const Divider = defineComponent({
  name: 'PandaDivider',
  setup(_props, { attrs }) {
    return () =>
      h('div', {
        ...attrs,
        class: cn(
          'my-2 h-px w-full bg-border',
          attrs.class as string | undefined,
        ),
      });
  },
});

// 这里需要自行根据业务组件库进行适配，需要用到的组件都需要在这里类型说明
export type ComponentType =
  | 'ApiCascader'
  | 'ApiSelect'
  | 'ApiTreeSelect'
  | 'AutoComplete'
  | 'Cascader'
  | 'Checkbox'
  | 'CheckboxGroup'
  | 'CollapsibleParams'
  | 'DatePicker'
  | 'DefaultButton'
  | 'Divider'
  | 'IconPicker'
  | 'Input'
  | 'InputNumber'
  | 'InputPassword'
  | 'Mentions'
  | 'NotificationAttachments'
  | 'NotificationEditor'
  | 'NotificationPriorityPicker'
  | 'NotificationTargetRules'
  | 'PrimaryButton'
  | 'Radio'
  | 'RadioGroup'
  | 'RangePicker'
  | 'Rate'
  | 'Select'
  | 'Space'
  | 'Switch'
  | 'Textarea'
  | 'TimePicker'
  | 'TreeSelect'
  | 'Upload'
  | BaseFormComponentType;

/**
 * 与 {@link ComponentType} 中注册的组件名一一对应，便于 Schema 上 `component` + `componentProps` 联动提示
 */
export interface ComponentPropsMap {
  ApiCascader: ApiComponentSharedProps & {
    options?: any[];
    placeholder?: string;
    allowClear?: boolean;
  };
  ApiSelect: ApiComponentSharedProps & {
    options?: any[];
    labelField?: string;
    valueField?: string;
    allowClear?: boolean;
    placeholder?: string;
  };
  ApiTreeSelect: ApiComponentSharedProps & {
    options?: any[];
    fieldNames?: Record<string, string>;
    placeholder?: string;
    allowClear?: boolean;
  };
  AutoComplete: {
    modelValue?: string;
    placeholder?: string;
    options?: Array<{ label: string; value: string }>;
  };
  Cascader: {
    modelValue?: any;
    options?: any[];
    placeholder?: string;
    allowClear?: boolean;
  };
  Checkbox: { checked?: boolean; disabled?: boolean };
  CheckboxGroup: {
    modelValue?: any[];
    options?: Array<{ label: string; value: any }>;
  };
  CollapsibleParams: CollapsibleParamsProps;
  DatePicker: {
    allowClear?: boolean;
    disabled?: boolean;
    format?: string;
    locale?: string;
    placeholder?: string;
    showTime?: boolean;
    valueFormat?: string;
    valueType?: 'dayjs' | 'string';
  };
  DefaultButton: { label?: string; type?: string; onClick?: () => void };
  Divider: { class?: string };
  IconPicker: IconPickerProps;
  Input: {
    modelValue?: string;
    placeholder?: string;
    disabled?: boolean;
    type?: string;
    allowClear?: boolean;
  };
  InputNumber: {
    modelValue?: number | string;
    placeholder?: string;
    disabled?: boolean;
    min?: number;
    max?: number;
  };
  InputPassword: {
    modelValue?: string;
    placeholder?: string;
    disabled?: boolean;
  };
  Mentions: { modelValue?: string; placeholder?: string };
  NotificationAttachments: {
    modelValue?: Array<{ name: string; size?: number; url: string }>;
    placeholder?: string;
    uploadText?: string;
  };
  NotificationEditor: {
    allowImageUpload?: boolean;
    minHeight?: number;
    placeholder?: string;
  };
  NotificationPriorityPicker: { value?: string };
  NotificationTargetRules: {
    modelValue?: Array<{
      ids?: Array<number | string>;
      mode: 'EXCLUDE' | 'INCLUDE';
      targetType: 'ALL' | 'ROLE' | 'USER';
    }>;
  };
  PrimaryButton: { label?: string; type?: string; onClick?: () => void };
  Radio: { checked?: boolean; disabled?: boolean };
  RadioGroup: {
    modelValue?: number | string;
    options?: Array<{ label: string; value: any }>;
  };
  RangePicker: {
    allowClear?: boolean;
    disabled?: boolean;
    format?: string;
    locale?: string;
    numberOfMonths?: number;
    placeholder?: [string, string] | string;
    presets?: Array<{ label: string; value: () => [any, any] }>;
    showPresets?: boolean;
    showTime?: boolean;
    valueFormat?: string;
  };
  Rate: { modelValue?: number; count?: number };
  Select: {
    allowClear?: boolean;
    disabled?: boolean;
    options?: Array<{ label: string; value: number | string }>;
    placeholder?: string;
  };
  Space: { class?: string };
  Switch: { checked?: boolean; disabled?: boolean };
  Textarea: {
    modelValue?: string;
    placeholder?: string;
    disabled?: boolean;
    rows?: number;
  };
  TimePicker: {
    modelValue?: string;
    placeholder?: string;
    format?: string;
    valueFormat?: string;
  };
  TreeSelect: {
    modelValue?: any;
    treeData?: PandaTreeSelectNode[];
    options?: PandaTreeSelectNode[];
    fieldNames?: PandaTreeSelectFieldNames;
    placeholder?: string;
    allowClear?: boolean;
    disabled?: boolean;
  };
  Upload: {
    modelValue?: Array<{ name: string; size?: number; url: string }>;
    accept?: string;
    multiple?: boolean;
    maxSize?: number;
    placeholder?: string;
  };
  // 内置的 shadcn 组件
  PandaApiSelect: {
    api?: () => Promise<any[]>;
    labelField?: string;
    valueField?: string;
    numberValue?: boolean;
    allowClear?: boolean;
    disabled?: boolean;
    placeholder?: string;
  };
  PandaDatePicker: ComponentPropsMap['DatePicker'];
  PandaDateRangePicker: ComponentPropsMap['RangePicker'];
  PandaInput: ComponentPropsMap['Input'];
  PandaInputPassword: ComponentPropsMap['InputPassword'];
  PandaSelect: ComponentPropsMap['Select'];
}

async function initComponentAdapter() {
  const components: Partial<Record<ComponentType, Component>> = {
    ApiSelect: withDefaultPlaceholder(ApiComponent, 'select', {
      component: PandaSelect,
      modelPropName: 'modelValue',
      visibleEvent: 'onOpenChange',
    }),
    ApiCascader: withDefaultPlaceholder(ApiComponent, 'select', {
      component: PandaSelect,
      modelPropName: 'modelValue',
      visibleEvent: 'onOpenChange',
    }),
    ApiTreeSelect: withDefaultPlaceholder(ApiComponent, 'select', {
      component: PandaSelect,
      modelPropName: 'modelValue',
      visibleEvent: 'onOpenChange',
    }),
    AutoComplete: withDefaultPlaceholder(PandaInputField, 'input'),
    Cascader: withDefaultPlaceholder(PandaSelect, 'select'),
    Checkbox: PandaCheckbox,
    CheckboxGroup: CheckboxGroupField,
    DatePicker: PandaDatePicker,
    DefaultButton: createThemeAwareButton(
      defineAsyncComponent(() =>
        import('@panda-core/shadcn-ui').then((m) => m.Button),
      ),
      'default',
    ),
    Divider,
    IconPicker: withDefaultPlaceholder(IconPicker, 'select', {
      iconSlot: 'addonAfter',
      modelValueProp: 'value',
    }),
    Input: withDefaultPlaceholder(PandaInputField, 'input'),
    InputNumber: withDefaultPlaceholder(NumberField, 'input'),
    InputPassword: withDefaultPlaceholder(PandaInputPassword, 'input'),
    Mentions: withDefaultPlaceholder(PandaTextarea, 'input'),
    NotificationAttachments: NotificationAttachmentsField,
    NotificationEditor: withDefaultPlaceholder(
      NotificationEditorField,
      'input',
    ),
    NotificationPriorityPicker,
    NotificationTargetRules: NotificationTargetRulesField,
    PrimaryButton: createThemeAwareButton(
      defineAsyncComponent(() =>
        import('@panda-core/shadcn-ui').then((m) => m.Button),
      ),
      'primary',
    ),
    Radio: PandaCheckbox,
    RadioGroup: RadioGroupField,
    RangePicker: PandaDateRangePicker,
    Rate: NumberField,
    Select: withDefaultPlaceholder(PandaSelect, 'select'),
    Space: defineComponent({
      name: 'PandaSpace',
      setup(_props, { slots }) {
        return () =>
          h('div', { class: 'flex items-center gap-2' }, slots.default?.());
      },
    }),
    Switch: PandaSwitch,
    Textarea: withDefaultPlaceholder(PandaTextarea, 'input'),
    TimePicker: withDefaultPlaceholder(PandaInputField, 'input', {
      type: 'time',
    }),
    TreeSelect: PandaTreeSelect,
    Upload,
    CollapsibleParams: PandaCollapsibleParams,
  };

  globalShareState.setComponents(components as Record<string, Component>);
}

export { initComponentAdapter };
export { message } from '@panda-core/shadcn-ui';
