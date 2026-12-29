import type {
  BaseFormComponentType,
  ExtendedFormApi,
  FormValues,
  PandaFormComponent,
  PandaFormProps,
} from './types';

import { defineComponent, h, isReactive, onBeforeUnmount, watch } from 'vue';

import { useSelector } from '@panda-core/shared/store';

import { FormApi } from './form-api';
import PandaUseForm from './panda-use-form.vue';

type UsePandaFormReturn<
  TValues extends FormValues,
  T extends BaseFormComponentType,
  P extends Record<string, any>,
  TSubmitValues extends FormValues = TValues,
> = readonly [
  PandaFormComponent<TValues, T, P, TSubmitValues>,
  ExtendedFormApi<TValues, T, P, TSubmitValues>,
];

export function usePandaForm<
  T extends BaseFormComponentType = BaseFormComponentType,
  P extends Record<string, any> = Record<string, never>,
>(options: PandaFormProps<T, P>): UsePandaFormReturn<FormValues, T, P>;

export function usePandaForm<
  TValues extends FormValues,
  T extends BaseFormComponentType = BaseFormComponentType,
  P extends Record<string, any> = Record<string, never>,
  TSubmitValues extends FormValues = TValues,
>(
  options: PandaFormProps<T, P, TValues, TSubmitValues>,
): UsePandaFormReturn<TValues, T, P, TSubmitValues>;

export function usePandaForm(
  options: PandaFormProps<any, any, any, any>,
): UsePandaFormReturn<any, any, any, any> {
  const IS_REACTIVE = isReactive(options);
  const api = new FormApi<any, any, any, any>(options);
  const extendedApi = api as ExtendedFormApi<any, any, any, any>;
  extendedApi.useStore = (selector: any) => {
    return useSelector(api.store, selector);
  };

  const Form = defineComponent(
    (props: PandaFormProps, { attrs, slots }) => {
      onBeforeUnmount(() => {
        api.unmount();
      });
      api.setState({ ...props, ...attrs });
      return () =>
        h(PandaUseForm, { ...props, ...attrs, formApi: extendedApi }, slots);
    },
    {
      name: 'PandaUseForm',
      inheritAttrs: false,
    },
  );
  // Add reactivity support
  if (IS_REACTIVE) {
    watch(
      () => options.schema,
      () => {
        api.setState({ schema: options.schema });
      },
      { immediate: true },
    );
  }

  return [Form, extendedApi] as unknown as UsePandaFormReturn<
    any,
    any,
    any,
    any
  >;
}
