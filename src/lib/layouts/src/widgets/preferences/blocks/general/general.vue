<script setup lang="ts">
import type { LanguageOption } from '@panda/constants';

import { computed, onMounted, onUnmounted, ref, unref } from 'vue';

import { onSupportLanguagesChange } from '@panda/constants';
import { $t } from '@panda/locales';
import { useTimezoneStore } from '@panda/stores';

import InputItem from '../input-item.vue';
import SelectItem from '../select-item.vue';
import SwitchItem from '../switch-item.vue';
import ToggleItem from '../toggle-item.vue';

defineOptions({
  name: 'PreferenceGeneralConfig',
});

const appLocale = defineModel<string | undefined>('appLocale', {
  default: undefined,
});
const appTimezone = defineModel<string | undefined>('appTimezone', {
  default: undefined,
});
const appDynamicTitle = defineModel<boolean>('appDynamicTitle');
const appWatermark = defineModel<boolean>('appWatermark');
const appWatermarkContent = defineModel<string | undefined>(
  'appWatermarkContent',
  {
    default: undefined,
  },
);
const appWatermarkMode = defineModel<string | undefined>('appWatermarkMode', {
  default: 'light',
});
const appWatermarkShowAccount = defineModel<boolean>('appWatermarkShowAccount');
const appWatermarkShowName = defineModel<boolean>('appWatermarkShowName');
const appWatermarkShowTime = defineModel<boolean>('appWatermarkShowTime');
const appWatermarkTimeFormat = defineModel<string | undefined>(
  'appWatermarkTimeFormat',
  { default: 'YYYY-MM-DD HH:mm:ss' },
);
const appEnableCheckUpdates = defineModel<boolean>('appEnableCheckUpdates');
const appEnableCopyPreferences = defineModel<boolean>(
  'appEnableCopyPreferences',
);

const watermarkModeItems = computed(() => [
  {
    label: $t('preferences.watermarkMode.light'),
    value: 'light',
  },
  {
    label: $t('preferences.watermarkMode.dark'),
    value: 'dark',
  },
]);

const watermarkTimeFormatItems = [
  { label: 'HH:mm', value: 'HH:mm' },
  { label: 'HH:mm:ss', value: 'HH:mm:ss' },
  { label: 'YYYY-MM-DD', value: 'YYYY-MM-DD' },
  { label: 'YYYY-MM-DD HH:mm', value: 'YYYY-MM-DD HH:mm' },
  { label: 'YYYY-MM-DD HH:mm:ss', value: 'YYYY-MM-DD HH:mm:ss' },
];
const timezoneStore = useTimezoneStore();

const languageList = ref<LanguageOption[]>([]);
const unsubscribe = onSupportLanguagesChange((langs) => {
  languageList.value = [...langs];
});
onUnmounted(unsubscribe);

const timezoneOptionsRef = ref<
  {
    label: string;
    value: string;
  }[]
>([]);

onMounted(async () => {
  timezoneOptionsRef.value = await timezoneStore.getTimezoneOptions();
  // 获取当前时区，例如：Asia/Shanghai
  const timezoneValue = unref(timezoneStore.timezone);
  if (timezoneValue) {
    appTimezone.value = timezoneValue;
  }
});
</script>

<template>
  <SelectItem v-model="appLocale" :items="languageList">
    {{ $t('preferences.language') }}
  </SelectItem>
  <SelectItem v-model="appTimezone" :items="timezoneOptionsRef">
    {{ $t('preferences.timezone') }}
  </SelectItem>
  <SwitchItem v-model="appDynamicTitle">
    {{ $t('preferences.dynamicTitle') }}
  </SwitchItem>
  <SwitchItem
    v-model="appWatermark"
    @update:model-value="
      (val) => {
        if (!val) appWatermarkContent = '';
      }
    "
  >
    {{ $t('preferences.watermark') }}
  </SwitchItem>
  <template v-if="appWatermark">
    <ToggleItem v-model="appWatermarkMode" :items="watermarkModeItems">
      {{ $t('preferences.watermarkMode.title') }}
    </ToggleItem>
    <SwitchItem v-model="appWatermarkShowName">
      {{ $t('preferences.watermarkShowName') }}
    </SwitchItem>
    <SwitchItem v-model="appWatermarkShowAccount">
      {{ $t('preferences.watermarkShowAccount') }}
    </SwitchItem>
    <SwitchItem v-model="appWatermarkShowTime">
      {{ $t('preferences.watermarkShowTime') }}
    </SwitchItem>
    <SelectItem
      v-if="appWatermarkShowTime"
      v-model="appWatermarkTimeFormat"
      :items="watermarkTimeFormatItems"
    >
      {{ $t('preferences.watermarkTimeFormat') }}
    </SelectItem>
    <InputItem
      v-model="appWatermarkContent"
      :placeholder="$t('preferences.watermarkContent')"
    >
      {{ $t('preferences.watermarkContent') }}
    </InputItem>
  </template>
  <SwitchItem v-model="appEnableCheckUpdates">
    {{ $t('preferences.checkUpdates') }}
  </SwitchItem>
  <SwitchItem v-model="appEnableCopyPreferences">
    {{ $t('preferences.enableCopyPreferences') }}
  </SwitchItem>
</template>
