<script setup lang="ts">
import type { Component } from 'vue';

import type { SupportedLanguagesType } from '@panda/locales';
import type { CustomPreferencesRecord } from '@panda/preferences';
import type {
  BreadcrumbStyleType,
  BuiltinThemeType,
  ContentCompactType,
  DensityType,
  LayoutHeaderMenuAlignType,
  LayoutHeaderModeType,
  LayoutType,
  NavigationStyleType,
  NavStyleType,
  PreferencesButtonPositionType,
  ThemeModeType,
} from '@panda/types';

import type { PreferenceSyncStatus } from './types';

import { computed, inject, ref } from 'vue';

import { Copy, Pin, PinOff, RotateCw } from '@panda/icons';
import { $t, loadLocaleMessages } from '@panda/locales';
import {
  clearCache,
  preferences,
  resetPreferences,
  updateCustomPreferences,
  usePreferences,
} from '@panda/preferences';

import { usePandaDrawer } from '@panda-core/popup-ui';
import { PandaButton, PandaIconButton } from '@panda-core/shadcn-ui';
import { globalShareState } from '@panda-core/shared/global-state';

import { useClipboard } from '@vueuse/core';

import {
  Animation,
  Breadcrumb,
  BuiltinTheme,
  ColorMode,
  Content,
  Copyright,
  Custom,
  Density,
  FontSize,
  Footer,
  General,
  GlobalShortcutKeys,
  Header,
  Layout,
  Navigation,
  NavStyle,
  PreferenceSection,
  PreferencesNavigation,
  PreferencesPanel,
  Radius,
  Sidebar,
  Tabbar,
  Theme,
  Widget,
} from './blocks';

const emit = defineEmits<{ clearPreferencesAndLogout: [] }>();
// Optional host integration: shared layouts never depend on an application's API.
const integration = inject<null | {
  component: Component;
  retry?: () => Promise<void>;
  reset: () => Promise<boolean>;
  syncStatus?: PreferenceSyncStatus;
}>('panda-preferences-integration', null);

const message = globalShareState.getMessage();

const appLocale = defineModel<SupportedLanguagesType | undefined>('appLocale', {
  default: undefined,
});
const appTimezone = defineModel<string | undefined>('appTimezone', {
  default: undefined,
});
const appDynamicTitle = defineModel<boolean>('appDynamicTitle');
const appLayout = defineModel<LayoutType | undefined>('appLayout', {
  default: undefined,
});
const appNavStyle = defineModel<NavStyleType | undefined>('appNavStyle', {
  default: undefined,
});
const appDensity = defineModel<DensityType | undefined>('appDensity', {
  default: undefined,
});
const appColorGrayMode = defineModel<boolean>('appColorGrayMode');
const appColorWeakMode = defineModel<boolean>('appColorWeakMode');
const appContentCompact = defineModel<ContentCompactType | undefined>(
  'appContentCompact',
  {
    default: undefined,
  },
);
const appWatermark = defineModel<boolean>('appWatermark');
const appWatermarkContent = defineModel<string | undefined>(
  'appWatermarkContent',
  {
    default: undefined,
  },
);
const appWatermarkMode = defineModel<string | undefined>('appWatermarkMode', {
  default: undefined,
});
const appWatermarkShowAccount = defineModel<boolean>('appWatermarkShowAccount');
const appWatermarkShowName = defineModel<boolean>('appWatermarkShowName');
const appWatermarkShowTime = defineModel<boolean>('appWatermarkShowTime');
const appWatermarkTimeFormat = defineModel<string | undefined>(
  'appWatermarkTimeFormat',
  { default: undefined },
);
const appEnableCheckUpdates = defineModel<boolean>('appEnableCheckUpdates');
const appEnableCopyPreferences = defineModel<boolean>(
  'appEnableCopyPreferences',
);
const appEnableStickyPreferencesNavigationBar = defineModel<boolean>(
  'appEnableStickyPreferencesNavigationBar',
);
const appPreferencesButtonPosition = defineModel<
  PreferencesButtonPositionType | undefined
>('appPreferencesButtonPosition', { default: undefined });

const transitionProgress = defineModel<boolean>('transitionProgress');
const transitionName = defineModel<string | undefined>('transitionName', {
  default: undefined,
});
const transitionLoading = defineModel<boolean>('transitionLoading');
const transitionEnable = defineModel<boolean>('transitionEnable');

const themeColorPrimary = defineModel<string | undefined>('themeColorPrimary', {
  default: undefined,
});
const themeBuiltinType = defineModel<BuiltinThemeType | undefined>(
  'themeBuiltinType',
  {
    default: undefined,
  },
);
const themeMode = defineModel<ThemeModeType | undefined>('themeMode', {
  default: undefined,
});
const themeRadius = defineModel<string | undefined>('themeRadius', {
  default: undefined,
});
const themeFontSize = defineModel<number | undefined>('themeFontSize', {
  default: undefined,
});
const themeSemiDarkSidebar = defineModel<boolean>('themeSemiDarkSidebar');
const themeSemiDarkSidebarSub = defineModel<boolean>('themeSemiDarkSidebarSub');
const themeSemiDarkHeader = defineModel<boolean>('themeSemiDarkHeader');

const sidebarEnable = defineModel<boolean>('sidebarEnable');
const sidebarWidth = defineModel<number | undefined>('sidebarWidth', {
  default: undefined,
});
const sidebarDraggable = defineModel<boolean>('sidebarDraggable');
const sidebarCollapsed = defineModel<boolean>('sidebarCollapsed');
const sidebarCollapsedShowTitle = defineModel<boolean>(
  'sidebarCollapsedShowTitle',
);
const sidebarAutoActivateChild = defineModel<boolean>(
  'sidebarAutoActivateChild',
);
const sidebarExpandOnHover = defineModel<boolean>('sidebarExpandOnHover');
const headerEnable = defineModel<boolean>('headerEnable');
const headerFullWidth = defineModel<boolean>('headerFullWidth');
const headerMode = defineModel<LayoutHeaderModeType | undefined>('headerMode', {
  default: undefined,
});
const headerMenuAlign = defineModel<LayoutHeaderMenuAlignType | undefined>(
  'headerMenuAlign',
  { default: undefined },
);

const breadcrumbEnable = defineModel<boolean>('breadcrumbEnable');
const breadcrumbShowIcon = defineModel<boolean>('breadcrumbShowIcon');
const breadcrumbShowHome = defineModel<boolean>('breadcrumbShowHome');
const breadcrumbStyleType = defineModel<BreadcrumbStyleType | undefined>(
  'breadcrumbStyleType',
  { default: undefined },
);
const breadcrumbHideOnlyOne = defineModel<boolean>('breadcrumbHideOnlyOne');

const tabbarEnable = defineModel<boolean>('tabbarEnable');
const tabbarShowIcon = defineModel<boolean>('tabbarShowIcon');
const tabbarShowMore = defineModel<boolean>('tabbarShowMore');
const tabbarShowMaximize = defineModel<boolean>('tabbarShowMaximize');
const tabbarPersist = defineModel<boolean>('tabbarPersist');
const tabbarVisitHistory = defineModel<boolean>('tabbarVisitHistory');
const tabbarDraggable = defineModel<boolean>('tabbarDraggable');
const tabbarWheelable = defineModel<boolean>('tabbarWheelable');
const tabbarStyleType = defineModel<string | undefined>('tabbarStyleType', {
  default: undefined,
});
const tabbarGroupByModule = defineModel<boolean>('tabbarGroupByModule');
const tabbarQuickSwitch = defineModel<boolean>('tabbarQuickSwitch');
const tabbarMaxCount = defineModel<number | undefined>('tabbarMaxCount', {
  default: undefined,
});
const tabbarMiddleClickToClose = defineModel<boolean>(
  'tabbarMiddleClickToClose',
);

const navigationStyleType = defineModel<NavigationStyleType | undefined>(
  'navigationStyleType',
  { default: undefined },
);
const navigationSplit = defineModel<boolean>('navigationSplit');
const navigationAccordion = defineModel<boolean>('navigationAccordion');

// const logoVisible = defineModel<boolean>('logoVisible');

const footerEnable = defineModel<boolean>('footerEnable');
const footerFixed = defineModel<boolean>('footerFixed');

const copyrightSettingShow = defineModel<boolean>('copyrightSettingShow');
const copyrightEnable = defineModel<boolean>('copyrightEnable');
const copyrightCompanyName = defineModel<string | undefined>(
  'copyrightCompanyName',
  {
    default: undefined,
  },
);
const copyrightCompanySiteLink = defineModel<string | undefined>(
  'copyrightCompanySiteLink',
  { default: undefined },
);
const copyrightDate = defineModel<string | undefined>('copyrightDate', {
  default: undefined,
});
const copyrightIcp = defineModel<string | undefined>('copyrightIcp', {
  default: undefined,
});
const copyrightIcpLink = defineModel<string | undefined>('copyrightIcpLink', {
  default: undefined,
});

const shortcutKeysEnable = defineModel<boolean>('shortcutKeysEnable');
const shortcutKeysGlobalSearch = defineModel<boolean>(
  'shortcutKeysGlobalSearch',
);
const shortcutKeysGlobalLogout = defineModel<boolean>(
  'shortcutKeysGlobalLogout',
);
const shortcutKeysGlobalEscape = defineModel<boolean>(
  'shortcutKeysGlobalEscape',
);

const shortcutKeysGlobalLockScreen = defineModel<boolean>(
  'shortcutKeysGlobalLockScreen',
);
const shortcutKeysGlobalPreferences = defineModel<boolean>(
  'shortcutKeysGlobalPreferences',
);

const widgetGlobalSearchButtonPosition = defineModel<string | undefined>(
  'widgetGlobalSearchButtonPosition',
  { default: undefined },
);
const widgetFullscreenButtonPosition = defineModel<string | undefined>(
  'widgetFullscreenButtonPosition',
  { default: undefined },
);
const widgetLanguageToggleButtonPosition = defineModel<string | undefined>(
  'widgetLanguageToggleButtonPosition',
  { default: undefined },
);
const widgetNotificationButtonPosition = defineModel<string | undefined>(
  'widgetNotificationButtonPosition',
  { default: undefined },
);
const widgetThemeToggleButtonPosition = defineModel<string | undefined>(
  'widgetThemeToggleButtonPosition',
  { default: undefined },
);
const widgetLockScreenButtonPosition = defineModel<string | undefined>(
  'widgetLockScreenButtonPosition',
  { default: undefined },
);
const widgetLogoutButtonPosition = defineModel<string | undefined>(
  'widgetLogoutButtonPosition',
  { default: undefined },
);
const widgetOrder = defineModel<string[]>('widgetOrder', { required: true });
const widgetRefreshButtonPosition = defineModel<string | undefined>(
  'widgetRefreshButtonPosition',
  { default: undefined },
);
const widgetTimezoneButtonPosition = defineModel<string | undefined>(
  'widgetTimezoneButtonPosition',
  { default: undefined },
);

const {
  customPreferences,
  diffCustomPreference,
  diffPreference,
  isDark,
  isFullContent,
  isHeaderNav,
  isHeaderSidebarNav,
  isMixedNav,
  preferencesExtension,
  isSideMixedNav,
  isSideMode,
  isSideNav,
} = usePreferences();
const { copy } = useClipboard({ legacy: true });

const [Drawer] = usePandaDrawer();

const activeTab = ref('appearance');

const customPreferencesTab = computed(() => {
  return preferencesExtension.value;
});

const customTabLabel = computed(() => {
  return customPreferencesTab.value?.tabLabel
    ? $t(customPreferencesTab.value.tabLabel)
    : '';
});

const customTabTitle = computed(() => {
  const title =
    customPreferencesTab.value?.title || customPreferencesTab.value?.tabLabel;
  return title ? $t(title) : '';
});

const mergedDiffPreference = computed(() => {
  const result: Record<string, unknown> = {};

  if (diffPreference.value) {
    Object.assign(result, diffPreference.value);
  }

  if (diffCustomPreference.value) {
    result.custom = diffCustomPreference.value;
  }

  return Object.keys(result).length > 0 ? result : undefined;
});

const showCustomTab = computed(() => {
  return (customPreferencesTab.value?.fields.length ?? 0) > 0;
});

const tabs = computed(() => {
  const items = [
    {
      description: $t('preferences.section.general.desc'),
      label: $t('preferences.section.general.title'),
      value: 'general',
    },
    {
      description: $t('preferences.section.appearance.desc'),
      label: $t('preferences.section.appearance.title'),
      value: 'appearance',
    },
    {
      description: $t('preferences.section.navigation.desc'),
      label: $t('preferences.section.navigation.title'),
      value: 'layout',
    },
    {
      description: $t('preferences.section.tabbar.desc'),
      label: $t('preferences.section.tabbar.title'),
      value: 'tabbar',
    },
    {
      description: $t('preferences.section.more.desc'),
      label: $t('preferences.section.more.title'),
      value: 'more',
    },
  ];

  if (showCustomTab.value) {
    items.push({
      description: customTabTitle.value,
      label: customTabLabel.value,
      value: 'custom',
    });
  }

  return items;
});

const syncStatusMeta = computed(() => {
  const status = integration?.syncStatus?.status ?? 'idle';
  const dirty = integration?.syncStatus?.dirty ?? false;
  const resolvedStatus = dirty && status === 'saved' ? 'pending' : status;
  const labels: Record<string, string> = {
    error: $t('preferences.sync.error'),
    idle: $t('preferences.sync.idle'),
    loading: $t('preferences.sync.loading'),
    pending: $t('preferences.sync.pending'),
    saved: $t('preferences.sync.saved'),
    saving: $t('preferences.sync.saving'),
  };
  return {
    canRetry: resolvedStatus === 'error',
    label: labels[resolvedStatus] ?? labels.idle,
    status: resolvedStatus,
  };
});

const showBreadcrumbConfig = computed(() => {
  return (
    !isFullContent.value &&
    !isMixedNav.value &&
    !isHeaderNav.value &&
    preferences.header.enable
  );
});

async function handleCopy() {
  await copy(JSON.stringify(mergedDiffPreference.value, null, 2));

  message.copyPreferencesSuccess?.(
    $t('preferences.copyPreferencesSuccessTitle'),
    $t('preferences.copyPreferencesSuccess'),
  );
}

async function handleClearCache() {
  if (integration && !(await integration.reset())) return;
  if (!integration) await resetPreferences();
  await clearCache();
  emit('clearPreferencesAndLogout');
}

async function handleReset() {
  if (integration) {
    await integration.reset();
    return;
  }
  if (!mergedDiffPreference.value) {
    return;
  }
  await resetPreferences();
  await loadLocaleMessages(preferences.app.locale);
}

async function handleRetrySync() {
  if (integration?.retry) {
    await integration.retry();
  }
}

function handleCustomPreferencesUpdate(updates: CustomPreferencesRecord) {
  updateCustomPreferences(updates);
}
</script>

<template>
  <div>
    <Drawer
      :title="$t('preferences.title')"
      :description="$t('preferences.subtitle')"
      class="preferences-drawer border-0! sm:w-[min(58rem,calc(100dvw-2rem))]! sm:max-w-none!"
    >
      <template #extra>
        <div class="flex min-w-0 items-center gap-1">
          <button
            :class="[
              `is-${syncStatusMeta.status}`,
              { 'can-retry': syncStatusMeta.canRetry },
            ]"
            :disabled="!syncStatusMeta.canRetry"
            :title="
              syncStatusMeta.canRetry
                ? $t('preferences.sync.retryTip')
                : syncStatusMeta.label
            "
            class="preferences-sync-status"
            type="button"
            @click="handleRetrySync"
          >
            <span class="preferences-sync-status__dot"></span>
            <span class="hidden truncate sm:inline">
              {{ syncStatusMeta.label }}
            </span>
          </button>
          <PandaIconButton
            :disabled="!mergedDiffPreference"
            :tooltip="$t('preferences.resetTip')"
            class="relative"
            @click="handleReset"
          >
            <span
              v-if="mergedDiffPreference"
              class="absolute top-0.5 right-0.5 size-2 rounded-sm bg-primary"
            ></span>
            <RotateCw class="size-4" />
          </PandaIconButton>
          <PandaIconButton
            :tooltip="
              appEnableStickyPreferencesNavigationBar
                ? $t('preferences.disableStickyPreferencesNavigationBar')
                : $t('preferences.enableStickyPreferencesNavigationBar')
            "
            class="relative"
            @click="
              () =>
                (appEnableStickyPreferencesNavigationBar =
                  !appEnableStickyPreferencesNavigationBar)
            "
          >
            <PinOff
              v-if="appEnableStickyPreferencesNavigationBar"
              class="size-4"
            />
            <Pin v-else class="size-4" />
          </PandaIconButton>
        </div>
      </template>

      <div class="preferences-shell @container">
        <component :is="integration.component" v-if="integration" />
        <div class="preferences-body">
          <PreferencesNavigation
            v-model="activeTab"
            :items="tabs"
            :class="{
              'preferences-navigation-sticky':
                appEnableStickyPreferencesNavigationBar,
            }"
          />
          <div class="preferences-content @container">
            <!-- 显示时区 + 界面语言 -->
            <PreferencesPanel :active="activeTab === 'general'" value="general">
              <PreferenceSection
                :description="$t('preferences.section.general.desc')"
                :title="$t('preferences.section.general.title')"
              >
                <General
                  v-model:app-dynamic-title="appDynamicTitle"
                  v-model:app-enable-check-updates="appEnableCheckUpdates"
                  v-model:app-enable-copy-preferences="appEnableCopyPreferences"
                  v-model:app-locale="appLocale"
                  v-model:app-timezone="appTimezone"
                  v-model:app-watermark="appWatermark"
                  v-model:app-watermark-content="appWatermarkContent"
                  v-model:app-watermark-mode="appWatermarkMode"
                  v-model:app-watermark-show-account="appWatermarkShowAccount"
                  v-model:app-watermark-show-name="appWatermarkShowName"
                  v-model:app-watermark-show-time="appWatermarkShowTime"
                  v-model:app-watermark-time-format="appWatermarkTimeFormat"
                />
              </PreferenceSection>
            </PreferencesPanel>

            <!-- 外观主题 -->
            <PreferencesPanel
              :active="activeTab === 'appearance'"
              value="appearance"
            >
              <PreferenceSection
                :description="$t('preferences.section.appearance.desc')"
                :title="$t('preferences.section.appearance.title')"
              >
                <Theme
                  v-model="themeMode"
                  v-model:theme-semi-dark-header="themeSemiDarkHeader"
                  v-model:theme-semi-dark-sidebar="themeSemiDarkSidebar"
                  v-model:theme-semi-dark-sidebar-sub="themeSemiDarkSidebarSub"
                />
              </PreferenceSection>

              <PreferenceSection
                :description="$t('preferences.section.scheme.desc')"
                :title="$t('preferences.section.scheme.title')"
              >
                <BuiltinTheme
                  v-model="themeBuiltinType"
                  v-model:theme-color-primary="themeColorPrimary"
                  :is-dark="isDark"
                />
              </PreferenceSection>

              <PreferenceSection
                :description="$t('preferences.section.shape.desc')"
                :title="$t('preferences.section.shape.title')"
              >
                <Radius v-model="themeRadius" />
                <FontSize v-model="themeFontSize" />
              </PreferenceSection>

              <PreferenceSection
                :description="$t('preferences.other')"
                :title="$t('preferences.section.accessibility.title')"
              >
                <ColorMode
                  v-model:app-color-gray-mode="appColorGrayMode"
                  v-model:app-color-weak-mode="appColorWeakMode"
                />
              </PreferenceSection>

              <PreferenceSection :title="$t('preferences.animation.title')">
                <Animation
                  v-model:transition-enable="transitionEnable"
                  v-model:transition-loading="transitionLoading"
                  v-model:transition-name="transitionName"
                  v-model:transition-progress="transitionProgress"
                />
              </PreferenceSection>
            </PreferencesPanel>

            <!-- 导航设置 + 界面布局 -->
            <PreferencesPanel :active="activeTab === 'layout'" value="layout">
              <PreferenceSection
                :description="$t('preferences.section.navigation.desc')"
                :title="$t('preferences.section.navigation.title')"
              >
                <Layout v-model="appLayout" />
                <NavStyle v-model:nav-style="appNavStyle" />
                <Header
                  v-model:header-enable="headerEnable"
                  v-model:header-full-width="headerFullWidth"
                  v-model:header-menu-align="headerMenuAlign"
                  v-model:header-mode="headerMode"
                  :current-layout="appLayout"
                  :disabled="isFullContent"
                />
                <Navigation
                  v-model:navigation-accordion="navigationAccordion"
                  v-model:navigation-split="navigationSplit"
                  v-model:navigation-style-type="navigationStyleType"
                  :disabled="isFullContent"
                  :disabled-navigation-split="!isMixedNav"
                />
              </PreferenceSection>

              <PreferenceSection
                :description="$t('preferences.section.sidebar.desc')"
                :title="$t('preferences.section.sidebar.title')"
              >
                <Sidebar
                  v-model:sidebar-auto-activate-child="sidebarAutoActivateChild"
                  v-model:sidebar-collapsed="sidebarCollapsed"
                  v-model:sidebar-collapsed-show-title="
                    sidebarCollapsedShowTitle
                  "
                  v-model:sidebar-draggable="sidebarDraggable"
                  v-model:sidebar-enable="sidebarEnable"
                  v-model:sidebar-expand-on-hover="sidebarExpandOnHover"
                  v-model:sidebar-width="sidebarWidth"
                  :current-layout="appLayout"
                  :disabled="!isSideMode"
                />
              </PreferenceSection>

              <PreferenceSection
                :description="$t('preferences.section.density.desc')"
                :title="$t('preferences.section.density.title')"
              >
                <Density v-model="appDensity" />
              </PreferenceSection>

              <PreferenceSection
                :description="$t('preferences.content')"
                :title="$t('preferences.section.content.title')"
              >
                <Content v-model="appContentCompact" />
              </PreferenceSection>

              <PreferenceSection :title="$t('preferences.breadcrumb.title')">
                <Breadcrumb
                  v-model:breadcrumb-enable="breadcrumbEnable"
                  v-model:breadcrumb-hide-only-one="breadcrumbHideOnlyOne"
                  v-model:breadcrumb-show-home="breadcrumbShowHome"
                  v-model:breadcrumb-show-icon="breadcrumbShowIcon"
                  v-model:breadcrumb-style-type="breadcrumbStyleType"
                  :disabled="
                    !showBreadcrumbConfig ||
                    !(isSideNav || isSideMixedNav || isHeaderSidebarNav)
                  "
                />
              </PreferenceSection>
            </PreferencesPanel>

            <!-- 顶栏功能 -->
            <PreferencesPanel :active="activeTab === 'tabbar'" value="tabbar">
              <PreferenceSection
                :description="$t('preferences.section.tabbar.desc')"
                :title="$t('preferences.section.tabbar.title')"
              >
                <Tabbar
                  v-model:tabbar-draggable="tabbarDraggable"
                  v-model:tabbar-enable="tabbarEnable"
                  v-model:tabbar-group-by-module="tabbarGroupByModule"
                  v-model:tabbar-persist="tabbarPersist"
                  v-model:tabbar-quick-switch="tabbarQuickSwitch"
                  v-model:tabbar-visit-history="tabbarVisitHistory"
                  v-model:tabbar-show-icon="tabbarShowIcon"
                  v-model:tabbar-show-maximize="tabbarShowMaximize"
                  v-model:tabbar-show-more="tabbarShowMore"
                  v-model:tabbar-style-type="tabbarStyleType"
                  v-model:tabbar-wheelable="tabbarWheelable"
                  v-model:tabbar-max-count="tabbarMaxCount"
                  v-model:tabbar-middle-click-to-close="
                    tabbarMiddleClickToClose
                  "
                />
              </PreferenceSection>

              <PreferenceSection
                :description="$t('preferences.section.widget.desc')"
                :title="$t('preferences.section.widget.title')"
              >
                <Widget
                  v-model:app-preferences-button-position="
                    appPreferencesButtonPosition
                  "
                  v-model:widget-fullscreen-button-position="
                    widgetFullscreenButtonPosition
                  "
                  v-model:widget-global-search-button-position="
                    widgetGlobalSearchButtonPosition
                  "
                  v-model:widget-language-toggle-button-position="
                    widgetLanguageToggleButtonPosition
                  "
                  v-model:widget-lock-screen-button-position="
                    widgetLockScreenButtonPosition
                  "
                  v-model:widget-logout-button-position="
                    widgetLogoutButtonPosition
                  "
                  v-model:widget-order="widgetOrder"
                  v-model:widget-notification-button-position="
                    widgetNotificationButtonPosition
                  "
                  v-model:widget-refresh-button-position="
                    widgetRefreshButtonPosition
                  "
                  v-model:widget-theme-toggle-button-position="
                    widgetThemeToggleButtonPosition
                  "
                  v-model:widget-timezone-button-position="
                    widgetTimezoneButtonPosition
                  "
                />
              </PreferenceSection>
            </PreferencesPanel>

            <!-- 更多：快捷键 / 页脚版权 / 皮肤 -->
            <PreferencesPanel :active="activeTab === 'more'" value="more">
              <PreferenceSection
                :description="$t('preferences.section.footer.desc')"
                :title="$t('preferences.section.footer.title')"
              >
                <Footer
                  v-model:footer-enable="footerEnable"
                  v-model:footer-fixed="footerFixed"
                />
                <Copyright
                  v-if="copyrightSettingShow"
                  v-model:copyright-company-name="copyrightCompanyName"
                  v-model:copyright-company-site-link="copyrightCompanySiteLink"
                  v-model:copyright-date="copyrightDate"
                  v-model:copyright-enable="copyrightEnable"
                  v-model:copyright-icp="copyrightIcp"
                  v-model:copyright-icp-link="copyrightIcpLink"
                />
              </PreferenceSection>

              <PreferenceSection :title="$t('preferences.shortcutKeys.global')">
                <GlobalShortcutKeys
                  v-model:shortcut-keys-enable="shortcutKeysEnable"
                  v-model:shortcut-keys-global-search="shortcutKeysGlobalSearch"
                  v-model:shortcut-keys-lock-screen="
                    shortcutKeysGlobalLockScreen
                  "
                  v-model:shortcut-keys-logout="shortcutKeysGlobalLogout"
                  v-model:shortcut-keys-escape="shortcutKeysGlobalEscape"
                  v-model:shortcut-keys-global-preferences="
                    shortcutKeysGlobalPreferences
                  "
                />
              </PreferenceSection>
            </PreferencesPanel>

            <PreferencesPanel :active="activeTab === 'custom'" value="custom">
              <PreferenceSection :title="customTabTitle">
                <Custom
                  :fields="customPreferencesTab?.fields || []"
                  :values="customPreferences"
                  @update="handleCustomPreferencesUpdate"
                />
              </PreferenceSection>
            </PreferencesPanel>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="preferences-footer-actions">
          <PandaButton
            v-if="appEnableCopyPreferences"
            :disabled="!mergedDiffPreference"
            class="preferences-footer-button"
            size="sm"
            variant="default"
            @click="handleCopy"
          >
            <Copy class="size-3" />
            {{ $t('preferences.copyPreferences') }}
          </PandaButton>
          <PandaButton
            :disabled="!mergedDiffPreference"
            class="preferences-footer-button"
            size="sm"
            variant="ghost"
            @click="handleClearCache"
          >
            {{ $t('preferences.clearAndLogout') }}
          </PandaButton>
        </div>
      </template>
    </Drawer>
  </div>
</template>

<style scoped>
.preferences-shell {
  min-width: 0;
  container-type: inline-size;
}

:global(.preferences-drawer [data-slot='sheet-header']) {
  gap: 0.25rem;
  padding-inline: 1rem;
}

:global(.preferences-drawer [data-slot='sheet-title']) {
  white-space: nowrap;
}

:global(.preferences-drawer [data-slot='sheet-header'] > :first-child) {
  min-width: 0;
}

:global(.preferences-drawer [data-slot='sheet-header'] > :last-child) {
  flex: 0 0 auto;
}

@media (max-width: 47.999rem) {
  :global(.preferences-drawer [data-slot='sheet-description']) {
    display: none;
  }

  :global(.preferences-drawer [data-slot='sheet-footer']) {
    align-items: stretch;
  }
}

.preferences-footer-actions {
  display: flex;
  gap: 0.5rem;
  width: 100%;
}

.preferences-footer-button {
  flex: 1 1 0;
  min-width: 0;
}

@media (max-width: 47.999rem) {
  .preferences-footer-actions {
    flex-direction: column;
  }
}

.preferences-body {
  display: grid;
  gap: 0.75rem;
  min-width: 0;
  padding-block-end: 0.25rem;
}

.preferences-content {
  min-width: 0;
  container-type: inline-size;
}

.preferences-navigation-sticky {
  position: sticky;
  top: -0.75rem;
  z-index: 20;
  background: hsl(var(--background));
}

.preferences-sync-status {
  display: inline-flex;
  gap: 0.375rem;
  align-items: center;
  min-width: 0;
  min-block-size: 1.75rem;
  padding-inline: 0.625rem;
  font-size: 0.6875rem;
  line-height: 1;
  color: hsl(var(--muted-foreground));
  border-radius: 9999px;
}

.preferences-sync-status__dot {
  flex: 0 0 auto;
  inline-size: 0.375rem;
  block-size: 0.375rem;
  background: currentcolor;
  border-radius: 9999px;
}

.preferences-sync-status.is-saved {
  color: hsl(var(--success));
}

.preferences-sync-status.is-error {
  color: hsl(var(--destructive));
}

.preferences-sync-status.is-loading,
.preferences-sync-status.is-pending,
.preferences-sync-status.is-saving {
  color: hsl(var(--primary));
}

.preferences-sync-status.can-retry {
  cursor: pointer;
}

.preferences-sync-status.can-retry:hover {
  background: hsl(var(--destructive) / 10%);
}

.preferences-sync-status:focus-visible {
  outline: 2px solid hsl(var(--ring));
  outline-offset: 2px;
}

@container (min-width: 48rem) {
  .preferences-body {
    grid-template-columns: 10.5rem minmax(0, 1fr);
    align-items: start;
  }

  .preferences-navigation-sticky {
    top: -0.75rem;
    max-block-size: calc(100dvh - 9rem);
    overflow-y: auto;
  }
}

@container (max-width: 47.999rem) {
  .preferences-navigation-sticky {
    position: static;
    top: -0.75rem;
    z-index: auto;
    padding-inline: 0.25rem;
    margin-inline: -0.25rem;
  }
}
</style>
