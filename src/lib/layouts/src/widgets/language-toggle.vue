<script setup lang="ts">
import type { LanguageOption } from '@panda/constants';
import type { SupportedLanguagesType } from '@panda/locales';

import { onUnmounted, ref } from 'vue';

import { onSupportLanguagesChange } from '@panda/constants';
import { Languages } from '@panda/icons';
import { $t, loadLocaleMessages } from '@panda/locales';
import { preferences, updatePreferences } from '@panda/preferences';

import { PandaDropdownRadioMenu, PandaIconButton } from '@panda-core/shadcn-ui';

defineOptions({
  name: 'LanguageToggle',
});

const languageList = ref<LanguageOption[]>([]);
const unsubscribe = onSupportLanguagesChange((langs) => {
  languageList.value = [...langs];
});
onUnmounted(unsubscribe);

async function handleUpdate(value: string | undefined) {
  if (!value) return;
  const locale = value as SupportedLanguagesType;
  updatePreferences({
    app: {
      locale,
    },
  });
  await loadLocaleMessages(locale);
}
</script>

<template>
  <div>
    <PandaDropdownRadioMenu
      :menus="languageList"
      :model-value="preferences.app.locale"
      @update:model-value="handleUpdate"
    >
      <PandaIconButton
        :aria-label="$t('preferences.widget.languageToggle')"
        class="hover:animate-[shrink_0.3s_ease-in-out]"
      >
        <Languages class="size-4 text-foreground" />
      </PandaIconButton>
    </PandaDropdownRadioMenu>
  </div>
</template>
