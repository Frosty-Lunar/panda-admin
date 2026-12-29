<script lang="ts" setup>
import { computed } from 'vue';

import { IconifyIcon } from '@panda/icons';

import {
  getDeliveryMeta,
  parseDeliverChannels,
} from '#/constants/notification-channel';
import { $t } from '#/locales';

interface Props {
  /** 逗号分隔渠道串，如 "BOARD,POPUP" */
  channels?: string;
  /** 只渲染图标，不显示文字标签 */
  iconOnly?: boolean;
  /** 字形尺寸 */
  size?: 'md' | 'sm';
}

const props = withDefaults(defineProps<Props>(), {
  channels: 'BOARD',
  iconOnly: false,
  size: 'sm',
});

const parsed = computed(() => parseDeliverChannels(props.channels));
</script>

<template>
  <span class="nc-glyphs" :class="`nc-glyphs--${size}`">
    <span
      v-for="code in parsed"
      :key="code"
      class="nc-glyph"
      :style="{ '--nc-glyph-color': getDeliveryMeta(code).hex }"
      :title="iconOnly ? $t(getDeliveryMeta(code).labelKey) : undefined"
    >
      <IconifyIcon :icon="getDeliveryMeta(code).icon" class="nc-glyph-icon" />
      <span v-if="!iconOnly" class="nc-glyph-label">
        {{ $t(getDeliveryMeta(code).labelKey) }}
      </span>
    </span>
  </span>
</template>

<style scoped>
.nc-glyphs {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.3125rem;
  align-items: center;
}

/* 字形：1px 描边的微型「落点」，颜色即渠道身份 */
.nc-glyph {
  display: inline-flex;
  gap: 0.25rem;
  align-items: center;
  height: 1.125rem;
  padding: 0 0.3125rem;
  font-size: 0.6875rem;
  font-weight: 500;
  line-height: 1;
  color: var(--nc-glyph-color);
  letter-spacing: 0.02em;
  background: color-mix(in srgb, var(--nc-glyph-color) 9%, transparent);
  border: 1px solid color-mix(in srgb, var(--nc-glyph-color) 30%, transparent);
  border-radius: 3px;
}

.nc-glyphs--md .nc-glyph {
  height: 1.375rem;
  padding: 0 0.4375rem;
  font-size: 0.75rem;
}

.nc-glyph-icon {
  flex: none;
  font-size: 0.725rem;
}

.nc-glyphs--md .nc-glyph-icon {
  font-size: 0.8125rem;
}

.nc-glyph-label {
  white-space: nowrap;
}
</style>
