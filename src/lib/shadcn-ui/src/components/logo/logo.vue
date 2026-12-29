<script setup lang="ts">
import { computed, ref, watch } from 'vue';

interface Props {
  /**
   * @zh_CN 是否收起文本；布局状态，侧边栏收起时隐藏文字。
   */
  collapsed?: boolean;
  /**
   * @zh_CN Logo 图片适应方式
   */
  fit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';
  /**
   * @zh_CN logo高度， 只在 logoMode=full时生效
   */
  fullLogoHeight?: number | string;
  /**
   * @zh_CN Logo 跳转地址
   */
  href?: string;
  /**
   * @zh_CN logo 展示类型，icon 图标模式， full 铺满logo区域
   */
  logoMode?: 'full' | 'icon';
  /**
   * @zh_CN Logo 图片大小
   */
  logoSize?: number;
  /**
   * @zh_CN Logo 是否展示文本
   */
  showText?: boolean;
  /**
   * @zh_CN Logo 图标
   */
  src?: string;
  /**
   * @zh_CN 暗色主题 Logo 图标 (可选，若不设置则使用 src)
   */
  srcDark?: string;

  /**
   * @zh_CN Logo 文本
   */
  text: string;

  /**
   * @zh_CN Logo 主题
   */
  theme?: string;
}

defineOptions({
  name: 'PandaLogo',
});

const props = withDefaults(defineProps<Props>(), {
  collapsed: false,
  href: 'javascript:void 0',
  logoMode: 'icon',
  logoSize: 32,
  fullLogoHeight: 42,
  src: '',
  srcDark: '',
  theme: 'light',
  fit: 'cover',
  showText: true,
});

const imgBroken = ref(false);

/**
 * @zh_CN 根据主题选择合适的 logo 图标；暗色图加载失败时回退亮色图。
 */
const logoSrc = computed(() => {
  if (imgBroken.value) {
    // Prefer light asset as last resort (always present for brand)
    return props.src || props.srcDark || '';
  }
  if (props.theme === 'dark' && props.srcDark) {
    return props.srcDark;
  }
  return props.src;
});

watch(
  () => [props.theme, props.src, props.srcDark] as const,
  () => {
    imgBroken.value = false;
  },
);

function onLogoError() {
  // Dark SVG may fail decode; fall back to light logo instead of avatar initials.
  if (
    props.theme === 'dark' &&
    props.srcDark &&
    props.src &&
    props.srcDark !== props.src &&
    !imgBroken.value
  ) {
    imgBroken.value = true;
    return;
  }
  imgBroken.value = true;
}

/**
 * @zh_CN 是否铺满容器显示log
 */
const shouldUseFullLogo = computed(() => {
  return props.logoMode === 'full' && !props.collapsed;
});

/**
 * @zh_CN 根据配置展示 logo text
 */
const shouldShowText = computed(() => {
  return (
    props.showText &&
    !props.collapsed &&
    !shouldUseFullLogo.value &&
    !!props.text
  );
});

/**
 * @zh_CN full 模式下logo的样式
 */
const fullLogoStyle = computed(() => ({
  height:
    typeof props.fullLogoHeight === 'number'
      ? `${props.fullLogoHeight}px`
      : props.fullLogoHeight,
  objectFit: props.fit,
}));

const iconLogoStyle = computed(() => ({
  height: `${props.logoSize}px`,
  objectFit: props.fit,
  width: `${props.logoSize}px`,
}));
</script>

<template>
  <div :class="theme" class="flex h-full items-center text-lg">
    <a
      :class="[
        $attrs.class,
        shouldShowText
          ? 'gap-2 px-3 justify-start'
          : 'w-full p-0 justify-center',
      ]"
      :href="href"
      class="flex h-full items-center overflow-hidden text-lg leading-normal transition-all duration-500"
    >
      <img
        v-if="logoSrc && shouldUseFullLogo"
        :alt="text"
        :src="logoSrc"
        :style="fullLogoStyle"
        class="w-full"
        @error="onLogoError"
      />

      <img
        v-else-if="logoSrc"
        :alt="text"
        :src="logoSrc"
        :style="iconLogoStyle"
        class="relative shrink-0 rounded-none bg-transparent"
        @error="onLogoError"
      />
      <template v-if="shouldShowText">
        <slot name="text">
          <span class="text-foreground truncate font-semibold text-nowrap">
            {{ text }}
          </span>
        </slot>
      </template>
    </a>
  </div>
</template>
