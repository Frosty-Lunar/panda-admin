import type { FormLabelWidthContext, FormRenderProps } from '../types';

import { computed } from 'vue';

import { createContext } from '@panda-core/shadcn-ui';

export const [injectRenderFormProps, provideFormRenderProps] = createContext<
  FormLabelWidthContext & FormRenderProps
>('FormRenderProps');

export const useFormContext = () => {
  const formRenderProps = injectRenderFormProps();

  const isVertical = computed(() => formRenderProps.layout === 'vertical');
  const isResponsive = computed(() => formRenderProps.layout === 'responsive');

  const componentMap = computed(() => formRenderProps.componentMap);
  const componentBindEventMap = computed(
    () => formRenderProps.componentBindEventMap,
  );
  return {
    componentBindEventMap,
    componentMap,
    isResponsive,
    isVertical,
  };
};
