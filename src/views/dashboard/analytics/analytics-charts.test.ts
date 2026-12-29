import type { Component } from 'vue';

import { createApp, nextTick } from 'vue';

import { afterEach, describe, expect, it, vi } from 'vitest';

import AnalyticsBrowserDistribution from './analytics-browser-distribution.vue';
import AnalyticsLoginPlatformDistribution from './analytics-login-platform-distribution.vue';
import AnalyticsRequestMethodDistribution from './analytics-request-method-distribution.vue';
import AnalyticsTrends from './analytics-trends.vue';
import AnalyticsVisits from './analytics-visits.vue';

const chartMocks = vi.hoisted(() => ({
  renderG2Chart: vi.fn(),
}));

vi.mock('@panda/plugins/antv-g2', () => ({
  useG2Chart: () => ({ renderG2Chart: chartMocks.renderG2Chart }),
}));

vi.mock('@vueuse/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@vueuse/core')>();
  const { ref } = await import('vue');

  return {
    ...actual,
    useElementVisibility: () => ref(true),
  };
});

vi.mock('#/locales', () => ({
  $t: (key: string, params?: { month?: number }) =>
    params?.month === undefined ? key : `${key}:${params.month}`,
}));

// factorySkin only needed for dashboard palette resolution
vi.mock('#/preferences', () => ({
  factorySkin: { id: 'enterprise' },
}));

interface ChartRow {
  category?: string;
  metric?: string;
  value?: number;
}

interface ChartSpec {
  children?: Array<{ type?: string }>;
  coordinate?: { type?: string };
  data?: unknown;
  theme?: unknown;
  transform?: Array<{ type?: string }>;
  type?: string;
}

interface ChartFixture {
  component: Component;
  emptyProps: Record<string, unknown>;
  name: string;
}

function getRows(spec: ChartSpec): ChartRow[] {
  expect(Array.isArray(spec.data)).toBe(true);
  return spec.data as ChartRow[];
}

async function renderChart(
  component: Component,
  props: Record<string, unknown>,
): Promise<ChartSpec> {
  const host = document.createElement('div');
  document.body.append(host);
  const app = createApp(component, props);

  app.mount(host);
  await nextTick();

  const [options] = chartMocks.renderG2Chart.mock.calls.at(-1) ?? [];
  app.unmount();
  host.remove();

  if (!options) {
    throw new Error('Expected the chart component to render one G2 spec');
  }

  return options as ChartSpec;
}

afterEach(() => {
  chartMocks.renderG2Chart.mockClear();
});

describe('dashboard analytics G2 specifications', () => {
  it('keeps the trend chart limited to successful and failed request series', async () => {
    const spec = await renderChart(AnalyticsTrends, {
      data: { failedData: [2], successData: [8, 13] },
    });
    const rows = getRows(spec);

    expect(spec.type).toBe('line');
    expect(spec.children).toBeUndefined();
    // Theme is supplied by useG2Chart so tooltip switches between classic/classicDark.
    expect(spec.theme).toBeUndefined();
    expect(rows.map((row) => row.category)).toEqual([
      'page.dashboard.analytics.successRequests',
      'page.dashboard.analytics.successRequests',
      'page.dashboard.analytics.failedRequests',
    ]);
    expect(rows.map((row) => row.value)).toEqual([8, 13, 2]);
  });

  it('keeps the visits chart as one interval series without derived rows', async () => {
    const spec = await renderChart(AnalyticsVisits, {
      data: [
        { period: '2025-09', value: 5 },
        { period: '2025-10', value: 9 },
      ],
    });
    const rows = getRows(spec);

    expect(spec.type).toBe('interval');
    expect(spec.children).toBeUndefined();
    expect(rows).toEqual([
      { period: '2025-09', value: 5 },
      { period: '2025-10', value: 9 },
    ]);
  });

  it('renders the real browser distribution as a single polar radar series', async () => {
    const spec = await renderChart(AnalyticsBrowserDistribution, {
      data: [
        { name: 'Chrome', value: 9 },
        { name: 'Firefox', value: 7 },
      ],
    });
    const rows = getRows(spec);

    expect(spec.type).toBe('view');
    expect(spec.coordinate?.type).toBe('polar');
    expect(spec.children?.map(({ type }) => type)).toEqual([
      'area',
      'line',
      'point',
    ]);
    expect(
      (spec as { axis?: { y?: { title?: unknown } } }).axis?.y?.title,
    ).toBe(false);
    expect(rows).toEqual([
      { metric: 'Chrome', value: 9 },
      { metric: 'Firefox', value: 7 },
    ]);
  });

  it.each([
    {
      component: AnalyticsRequestMethodDistribution,
      data: [{ name: 'GET', value: 6 }],
      name: 'source',
    },
    {
      component: AnalyticsLoginPlatformDistribution,
      data: [{ name: 'Admin', value: 6 }],
      name: 'login system',
    },
  ])(
    'renders the $name distribution as a theta interval',
    async ({ component, data }) => {
      const spec = await renderChart(component, { data });

      expect(spec.type).toBe('interval');
      expect(spec.coordinate?.type).toBe('theta');
      expect(spec.transform).toEqual([{ type: 'stackY' }]);
    },
  );

  it.each<ChartFixture>([
    {
      component: AnalyticsTrends,
      emptyProps: { data: { failedData: [], successData: [] } },
      name: 'trends',
    },
    {
      component: AnalyticsVisits,
      emptyProps: { data: [] },
      name: 'visits',
    },
    {
      component: AnalyticsBrowserDistribution,
      emptyProps: { data: [] },
      name: 'browser distribution',
    },
    {
      component: AnalyticsRequestMethodDistribution,
      emptyProps: { data: [] },
      name: 'source',
    },
    {
      component: AnalyticsLoginPlatformDistribution,
      emptyProps: { data: [] },
      name: 'login system',
    },
  ])(
    'renders an empty $name dataset without fabricated rows',
    async ({ component, emptyProps }) => {
      const spec = await renderChart(component, emptyProps);

      expect(getRows(spec)).toEqual([]);
    },
  );
});
