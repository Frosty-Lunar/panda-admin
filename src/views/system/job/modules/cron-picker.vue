<script lang="ts" setup>
import { computed, onUnmounted, ref, watch } from 'vue';

import {
  Button,
  Input,
  NumberField,
  NumberFieldContent,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
  PandaSelect,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ToggleGroup,
  ToggleGroupItem,
} from '@panda-core/shadcn-ui';

import { previewCron } from '#/api/system/job';
import { $t } from '#/locales';

type CronMode = 'daily' | 'hourly' | 'minute' | 'monthly' | 'weekly';

const props = defineProps<{
  value?: string;
}>();

const emit = defineEmits<{
  'update:value': [value: string];
}>();

const open = ref(false);
const mode = ref<CronMode>('daily');
const second = ref(0);
const minute = ref(0);
const hour = ref(2);
const dayOfMonth = ref(1);
const dayOfWeek = ref<number>(2);
const inputValue = ref('');

const previewLoading = ref(false);
const previewValid = ref(true);
const previewTimes = ref<string[]>([]);
let previewTimer: ReturnType<typeof setTimeout> | undefined;

const modeOptions = computed(() => [
  { label: $t('page.system.job.cronModeMinute'), value: 'minute' },
  { label: $t('page.system.job.cronModeHourly'), value: 'hourly' },
  { label: $t('page.system.job.cronModeDaily'), value: 'daily' },
  { label: $t('page.system.job.cronModeWeekly'), value: 'weekly' },
  { label: $t('page.system.job.cronModeMonthly'), value: 'monthly' },
]);

const weekOptions = computed(() => [
  { label: $t('page.system.job.weekSunday'), value: 1 },
  { label: $t('page.system.job.weekMonday'), value: 2 },
  { label: $t('page.system.job.weekTuesday'), value: 3 },
  { label: $t('page.system.job.weekWednesday'), value: 4 },
  { label: $t('page.system.job.weekThursday'), value: 5 },
  { label: $t('page.system.job.weekFriday'), value: 6 },
  { label: $t('page.system.job.weekSaturday'), value: 7 },
]);

const generatedExpression = computed(() => {
  const normalizedSecond = normalizeNumber(second.value, 0, 59);
  const normalizedMinute = normalizeNumber(minute.value, 0, 59);
  const normalizedHour = normalizeNumber(hour.value, 0, 23);
  const normalizedDayOfMonth = normalizeNumber(dayOfMonth.value, 1, 31);
  const normalizedDayOfWeek = normalizeNumber(dayOfWeek.value, 1, 7);
  const expressionMap: Record<CronMode, string> = {
    minute: `${normalizedSecond} 0/${Math.max(normalizedMinute, 1)} * * * ?`,
    hourly: `${normalizedSecond} ${normalizedMinute} 0/${Math.max(normalizedHour, 1)} * * ?`,
    daily: `${normalizedSecond} ${normalizedMinute} ${normalizedHour} * * ?`,
    weekly: `${normalizedSecond} ${normalizedMinute} ${normalizedHour} ? * ${normalizedDayOfWeek}`,
    monthly: `${normalizedSecond} ${normalizedMinute} ${normalizedHour} ${normalizedDayOfMonth} * ?`,
  };
  return expressionMap[mode.value];
});

watch(
  () => props.value,
  (value) => {
    inputValue.value = value ?? '';
    syncExpressionToPanel(value);
  },
  { immediate: true },
);

function normalizeNumber(
  value: null | number | undefined,
  min: number,
  max: number,
) {
  if (value === null || value === undefined || Number.isNaN(value)) return min;
  return Math.min(Math.max(value, min), max);
}

function updateInputValue(value: string) {
  inputValue.value = value;
  emit('update:value', value);
  syncExpressionToPanel(value);
}

function applyGeneratedExpression() {
  updateInputValue(generatedExpression.value);
  open.value = false;
}

function cancelPanel() {
  inputValue.value = props.value ?? '';
  open.value = false;
}

watch(
  [generatedExpression, open],
  ([expression, isOpen]) => {
    if (previewTimer) clearTimeout(previewTimer);
    if (!isOpen) return;
    previewTimer = setTimeout(async () => {
      previewLoading.value = true;
      try {
        const result = await previewCron(expression);
        previewValid.value = Boolean(result?.valid);
        previewTimes.value = result?.nextFireTimes ?? [];
      } catch {
        previewValid.value = false;
        previewTimes.value = [];
      } finally {
        previewLoading.value = false;
      }
    }, 300);
  },
  { immediate: true },
);

onUnmounted(() => {
  if (previewTimer) clearTimeout(previewTimer);
});

function syncExpressionToPanel(expression?: string) {
  const parts = expression?.trim().split(/\s+/) ?? [];
  if (parts.length !== 6) return;
  const [cronSecond, cronMinute, cronHour, cronDay, , cronWeek] = parts;
  const parsedSecond = Number(cronSecond);
  if (!Number.isNaN(parsedSecond))
    second.value = normalizeNumber(parsedSecond, 0, 59);

  if (cronMinute?.startsWith('0/')) {
    mode.value = 'minute';
    minute.value = normalizeNumber(Number(cronMinute.slice(2)), 1, 59);
    return;
  }

  const parsedMinute = Number(cronMinute);
  if (!Number.isNaN(parsedMinute))
    minute.value = normalizeNumber(parsedMinute, 0, 59);

  if (cronHour?.startsWith('0/')) {
    mode.value = 'hourly';
    hour.value = normalizeNumber(Number(cronHour.slice(2)), 1, 23);
    return;
  }

  const parsedHour = Number(cronHour);
  if (!Number.isNaN(parsedHour))
    hour.value = normalizeNumber(parsedHour, 0, 23);

  if (cronDay === '*' && cronWeek === '?') {
    mode.value = 'daily';
    return;
  }

  if (cronDay === '?' && cronWeek !== '?') {
    mode.value = 'weekly';
    dayOfWeek.value = normalizeNumber(Number(cronWeek), 1, 7);
    return;
  }

  const parsedDay = Number(cronDay);
  if (!Number.isNaN(parsedDay) && cronWeek === '?') {
    mode.value = 'monthly';
    dayOfMonth.value = normalizeNumber(parsedDay, 1, 31);
  }
}

function onModeChange(value: unknown) {
  if (!value) return;
  mode.value = value as CronMode;
}

function onInputModelValue(value: number | string) {
  updateInputValue(String(value ?? ''));
}
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <Input
        :maxlength="120"
        :model-value="inputValue"
        :placeholder="$t('page.system.job.cronExpressionPlaceholder')"
        @update:model-value="onInputModelValue"
      />
    </PopoverTrigger>

    <PopoverContent
      align="start"
      class="w-[min(640px,calc(100vw-48px))] space-y-4"
    >
      <div class="flex items-center justify-between gap-3">
        <span class="text-sm font-medium">
          {{ $t('page.system.job.cronPanel') }}
        </span>
        <span class="text-xs text-muted-foreground">
          {{ $t('page.system.job.cronPanelTip') }}
        </span>
      </div>

      <ToggleGroup
        :model-value="mode"
        class="w-full flex-wrap justify-start"
        type="single"
        variant="outline"
        @update:model-value="onModeChange"
      >
        <ToggleGroupItem
          v-for="option in modeOptions"
          :key="option.value"
          class="h-8 px-2.5 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
          :value="option.value"
        >
          {{ option.label }}
        </ToggleGroupItem>
      </ToggleGroup>

      <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div>
          <div class="mb-1 text-xs text-muted-foreground">
            {{ $t('page.system.job.cronSecond') }}
          </div>
          <NumberField
            v-model="second"
            :max="59"
            :min="0"
            class="w-full"
          >
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>
        </div>
        <div v-if="mode !== 'minute'">
          <div class="mb-1 text-xs text-muted-foreground">
            {{ $t('page.system.job.cronMinute') }}
          </div>
          <NumberField
            v-model="minute"
            :max="59"
            :min="0"
            class="w-full"
          >
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>
        </div>
        <div v-if="mode === 'minute'">
          <div class="mb-1 text-xs text-muted-foreground">
            {{ $t('page.system.job.cronMinuteInterval') }}
          </div>
          <NumberField
            v-model="minute"
            :max="59"
            :min="1"
            class="w-full"
          >
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>
        </div>
        <div v-if="mode === 'hourly'">
          <div class="mb-1 text-xs text-muted-foreground">
            {{ $t('page.system.job.cronHourInterval') }}
          </div>
          <NumberField
            v-model="hour"
            :max="23"
            :min="1"
            class="w-full"
          >
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>
        </div>
        <div v-if="['daily', 'weekly', 'monthly'].includes(mode)">
          <div class="mb-1 text-xs text-muted-foreground">
            {{ $t('page.system.job.cronHour') }}
          </div>
          <NumberField
            v-model="hour"
            :max="23"
            :min="0"
            class="w-full"
          >
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>
        </div>
        <div v-if="mode === 'weekly'">
          <div class="mb-1 text-xs text-muted-foreground">
            {{ $t('page.system.job.cronWeek') }}
          </div>
          <PandaSelect
            v-model="dayOfWeek"
            class="w-full"
            :options="weekOptions"
          />
        </div>
        <div v-if="mode === 'monthly'">
          <div class="mb-1 text-xs text-muted-foreground">
            {{ $t('page.system.job.cronDay') }}
          </div>
          <NumberField
            v-model="dayOfMonth"
            :max="31"
            :min="1"
            class="w-full"
          >
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>
        </div>
      </div>

      <div class="flex items-center justify-between gap-3 rounded bg-muted p-3">
        <span class="font-mono text-sm">{{ generatedExpression }}</span>
        <div class="flex gap-2">
          <Button size="sm" type="button" variant="outline" @click="cancelPanel">
            {{ $t('page.system.job.cancelCronExpression') }}
          </Button>
          <Button size="sm" type="button" @click="applyGeneratedExpression">
            {{ $t('page.system.job.applyCronExpression') }}
          </Button>
        </div>
      </div>

      <div class="rounded bg-muted p-3">
        <div class="mb-2 text-xs text-muted-foreground">
          {{ $t('page.system.job.cronPreviewTitle') }}
        </div>
        <div
          v-if="previewLoading && previewTimes.length === 0"
          class="text-xs text-muted-foreground"
        >
          {{ $t('page.system.job.cronPreviewLoading') }}
        </div>
        <div v-else-if="!previewValid" class="text-xs text-destructive">
          {{ $t('page.system.job.cronInvalid') }}
        </div>
        <ol
          v-else-if="previewTimes.length > 0"
          class="list-inside list-decimal space-y-1 font-mono text-xs"
        >
          <li v-for="time in previewTimes" :key="time">{{ time }}</li>
        </ol>
      </div>
    </PopoverContent>
  </Popover>
</template>
