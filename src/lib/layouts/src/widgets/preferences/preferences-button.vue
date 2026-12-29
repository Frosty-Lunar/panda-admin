<script lang="ts" setup>
import { ref } from 'vue';

import { Settings } from '@panda/icons';
import { $t } from '@panda/locales';

import { PandaIconButton } from '@panda-core/shadcn-ui';

import Preferences from './preferences.vue';

const emit = defineEmits<{ clearPreferencesAndLogout: [] }>();

function clearPreferencesAndLogout() {
  emit('clearPreferencesAndLogout');
}

const preferencesRef = ref<InstanceType<typeof Preferences> | null>(null);
</script>

<template>
  <Preferences
    ref="preferencesRef"
    @clear-preferences-and-logout="clearPreferencesAndLogout"
  >
    <PandaIconButton
      :aria-label="$t('preferences.title')"
      class="hover:animate-[shrink_0.3s_ease-in-out]"
      @click="preferencesRef?.open()"
    >
      <Settings class="size-4 text-foreground" />
    </PandaIconButton>
  </Preferences>
</template>
