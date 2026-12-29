<script lang="ts" setup>
import { computed } from 'vue';

import { PandaTooltip } from '@panda-core/shadcn-ui';

import { skinChartColors } from '#/utils/skin-chart-colors';

const props = withDefaults(
  defineProps<{
    color?: string;
    errorMessage?: string;
    hasError?: boolean;
    mode?: 'dashboard' | 'number';
    numberLabel?: string;
    size?: number;
    subtitle?: string;
    title: string;
    /** 后端部分指标以字符串下发（如长整型），这里同时接受两种形态。 */
    value: number | string;
  }>(),
  {
    color: '',
    errorMessage: '',
    hasError: false,
    mode: 'dashboard',
    numberLabel: '',
    size: 110,
    subtitle: '',
  },
);

const chart = skinChartColors;

const statusColor = computed(() => {
  if (props.hasError) return chart.danger;
  return props.color || chart.secondary;
});

const numericValue = computed(() => {
  const parsed = Number(props.value);
  return Number.isFinite(parsed) ? parsed : 0;
});

const clamped = computed(() => Math.min(Math.max(numericValue.value, 0), 100));

const formatPercent = (percent?: number) => `${(percent ?? 0).toFixed(1)}%`;

const formatNumber = () =>
  props.numberLabel || numericValue.value.toLocaleString();

/** 仪表盘用 270° 弧，缺口留在正下方，和原 antd dashboard 的观感一致。 */
const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ARC_LENGTH = CIRCUMFERENCE * 0.75;
const trackDash = `${ARC_LENGTH} ${CIRCUMFERENCE}`;

const gaugeRatio = computed(() =>
  props.mode === 'number' ? 1 : clamped.value / 100,
);

const indicatorDash = computed(
  () => `${ARC_LENGTH * gaugeRatio.value} ${CIRCUMFERENCE}`,
);

const gaugeLabel = computed(() =>
  props.mode === 'number'
    ? formatNumber()
    : formatPercent(clamped.value),
);
</script>

<template>
  <PandaTooltip v-if="hasError" side="top">
    <template #trigger>
      <div
        class="flex flex-col items-center rounded-xl border border-border bg-card p-4 opacity-60"
      >
        <span class="mb-2 text-xs text-secondary-foreground">{{ title }}</span>
        <span class="text-xl text-muted-foreground">N/A</span>
      </div>
    </template>
    {{ errorMessage }}
  </PandaTooltip>

  <div
    v-else
    class="group flex flex-col items-center rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5"
  >
    <span class="mb-2 text-xs text-secondary-foreground">{{ title }}</span>
    <div
      class="relative"
      :style="{ height: `${size}px`, width: `${size}px` }"
    >
      <svg
        class="size-full rotate-[135deg]"
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <circle
          class="text-muted"
          cx="50"
          cy="50"
          fill="none"
          r="44"
          stroke="currentColor"
          :stroke-dasharray="trackDash"
          stroke-linecap="round"
          stroke-width="6"
        />
        <circle
          class="transition-[stroke-dasharray] duration-300"
          cx="50"
          cy="50"
          fill="none"
          r="44"
          :stroke="statusColor"
          :stroke-dasharray="indicatorDash"
          stroke-linecap="round"
          stroke-width="6"
        />
      </svg>
      <span
        class="absolute inset-0 flex items-center justify-center px-3 text-center text-sm leading-tight font-semibold text-foreground tabular-nums"
      >
        {{ gaugeLabel }}
      </span>
    </div>
    <span
      v-if="subtitle"
      class="mt-1 text-center text-xs text-secondary-foreground/70 transition-colors group-hover:text-secondary-foreground"
    >
      {{ subtitle }}
    </span>
  </div>
</template>
