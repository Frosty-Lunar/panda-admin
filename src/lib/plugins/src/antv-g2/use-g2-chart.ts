import type { Ref } from 'vue';

import type { G2Chart, G2ChartOptions } from './types';

import {
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  unref,
  watch,
} from 'vue';

import { usePreferences } from '@panda/preferences';

import { Chart } from '@antv/g2';
import {
  tryOnUnmounted,
  useDebounceFn,
  useResizeObserver,
  useWindowSize,
} from '@vueuse/core';

const RENDER_DELAY = 30;

function useG2Chart(chartRef: Ref<HTMLElement | undefined>) {
  let chartInstance: G2Chart | null = null;
  let cacheOptions: G2ChartOptions | null = null;
  let renderVersion = 0;

  const isActiveRef = ref(false);
  const { isDark } = usePreferences();
  const { height, width } = useWindowSize();

  const isElHidden = (el: HTMLElement | undefined): boolean => {
    return !el || el.offsetHeight === 0 || el.offsetWidth === 0;
  };

  function createChart(el: HTMLElement) {
    return new Chart({
      autoFit: true,
      container: el,
      theme: isDark.value ? 'classicDark' : 'classic',
    });
  }

  function destroyChart() {
    chartInstance?.destroy();
    chartInstance = null;
  }

  function ensureChart(el: HTMLElement): G2Chart {
    if (!chartInstance || chartInstance.getContainer() !== el) {
      destroyChart();
      chartInstance = createChart(el);
    }

    return chartInstance;
  }

  function renderCachedChart() {
    if (!cacheOptions) return;
    void renderG2Chart(cacheOptions);
  }

  const renderG2Chart = async (
    options: G2ChartOptions,
  ): Promise<G2Chart | null> => {
    cacheOptions = options;

    if (!unref(isActiveRef)) {
      return null;
    }

    const currentVersion = ++renderVersion;
    await nextTick();

    if (currentVersion !== renderVersion || isElHidden(chartRef.value)) {
      return null;
    }

    await new Promise((resolve) => window.setTimeout(resolve, RENDER_DELAY));

    const el = chartRef.value;
    if (currentVersion !== renderVersion || !el || isElHidden(el)) {
      return null;
    }

    const chart = ensureChart(el);
    chart.options(options);
    await chart.render();

    return chart;
  };

  function resize() {
    if (isElHidden(chartRef.value)) {
      return;
    }

    if (!chartInstance) {
      renderCachedChart();
      return;
    }

    void chartInstance.forceFit();
  }

  const resizeHandler = useDebounceFn(resize, 200);

  onMounted(() => {
    isActiveRef.value = true;
    renderCachedChart();
  });
  onActivated(() => {
    isActiveRef.value = true;
    renderCachedChart();
  });
  onDeactivated(() => (isActiveRef.value = false));
  onBeforeUnmount(() => (isActiveRef.value = false));

  watch([width, height], () => {
    resizeHandler();
  });

  watch(isDark, () => {
    if (!unref(isActiveRef)) return;
    destroyChart();
    renderCachedChart();
  });

  useResizeObserver(chartRef, resizeHandler);

  tryOnUnmounted(() => {
    destroyChart();
  });

  return {
    getChartInstance: () => chartInstance,
    isActive: isActiveRef,
    renderG2Chart,
    resize,
  };
}

export { useG2Chart };
