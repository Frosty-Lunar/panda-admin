<script lang="ts" setup>
import { computed } from 'vue';

import { IconifyIcon } from '@panda/icons';
import { LanguageToggle, PreferencesButton, ThemeToggle } from '@panda/layouts';
import { preferences, usePreferences } from '@panda/preferences';

import { $t } from '#/locales';

defineOptions({ name: 'AuthLayout' });

const { isDark } = usePreferences();

const appName = computed(() => preferences.app.name);
const logo = computed(() =>
  isDark.value
    ? preferences.logo.sourceDark || preferences.logo.source
    : preferences.logo.source || preferences.logo.sourceDark,
);
const appVersion = import.meta.env.VITE_APP_VERSION;
const copyright = computed(() => preferences.copyright);

const accessSteps = computed(() => [
  {
    detail: $t('page.auth.permissionCapabilityMeta'),
    icon: 'lucide:fingerprint',
    title: $t('page.auth.identityVerification'),
  },
  {
    detail: $t('page.auth.dataCapabilityMeta'),
    icon: 'lucide:shield-check',
    title: $t('page.auth.permissionResolution'),
  },
  {
    detail: $t('page.auth.auditCapabilityMeta'),
    icon: 'lucide:scroll-text',
    title: $t('page.auth.auditTrail'),
  },
]);
</script>

<template>
  <div class="auth-shell">
    <div class="auth-frame">
      <aside class="auth-story">
        <div aria-hidden="true" class="auth-story-grid"></div>
        <span aria-hidden="true" class="auth-story-circle"></span>

        <div class="auth-story-inner">
          <header class="auth-brand">
            <img
              v-if="preferences.logo.enable && logo"
              :alt="appName"
              :src="logo"
              class="auth-brand-logo"
            />
            <div class="auth-brand-copy">
              <strong>{{ appName }}</strong>
              <span>{{ $t('page.auth.brandSubtitle') }}</span>
            </div>
          </header>

          <div class="auth-intro">
            <p class="auth-kicker">{{ $t('page.auth.kicker') }}</p>
            <h1>{{ $t('page.auth.headline') }}</h1>
            <p class="auth-description">{{ $t('page.auth.description') }}</p>
          </div>

          <div class="auth-access">
            <div class="auth-access-heading">
              <span>{{ $t('page.auth.accessFlow') }}</span>
              <i aria-hidden="true"></i>
            </div>
            <ol class="auth-access-steps">
              <li v-for="step in accessSteps" :key="step.title">
                <span class="auth-step-icon">
                  <IconifyIcon :icon="step.icon" />
                </span>
                <span class="auth-step-copy">
                  <strong>{{ step.title }}</strong>
                  <small>{{ step.detail }}</small>
                </span>
              </li>
            </ol>
          </div>

          <footer class="auth-story-footer">
            <span>{{ $t('page.auth.authorizedOnly') }}</span>
            <span v-if="appVersion">v{{ appVersion }}</span>
          </footer>
        </div>

        <span aria-hidden="true" class="auth-watermark">PANDA</span>
      </aside>

      <main class="auth-panel">
        <header class="auth-topbar">
          <div class="auth-mobile-brand">
            <img
              v-if="preferences.logo.enable && logo"
              :alt="appName"
              :src="logo"
            />
            <div>
              <strong>{{ appName }}</strong>
              <span>{{ $t('page.auth.brandSubtitle') }}</span>
            </div>
          </div>

          <span class="auth-environment">
            <i aria-hidden="true"></i>
            {{ $t('page.auth.environment') }}
          </span>

          <div
            :aria-label="$t('preferences.title')"
            class="auth-toolbar"
            role="group"
          >
            <LanguageToggle v-if="preferences.widget.languageToggle" />
            <ThemeToggle v-if="preferences.widget.themeToggle" />
            <PreferencesButton v-if="preferences.app.enablePreferences" />
          </div>
        </header>

        <div class="auth-panel-body">
          <div class="auth-route">
            <RouterView v-slot="{ Component, route }">
              <Transition appear mode="out-in" name="auth-fade">
                <KeepAlive :include="['Login']">
                  <component :is="Component" :key="route.fullPath" />
                </KeepAlive>
              </Transition>
            </RouterView>
          </div>
        </div>

        <footer class="auth-legal">
          <span v-if="copyright.enable">
            Copyright © {{ copyright.date }} {{ copyright.companyName }}
          </span>
          <i v-if="copyright.enable && copyright.icp"></i>
          <a
            v-if="copyright.enable && copyright.icp"
            :href="copyright.icpLink || 'https://beian.miit.gov.cn/'"
            rel="noopener noreferrer"
            target="_blank"
          >
            {{ copyright.icp }}
          </a>
        </footer>
      </main>
    </div>
  </div>
</template>

<style scoped>
.auth-shell {
  --auth-gutter: clamp(10px, 1.5vw, 24px);

  display: grid;
  min-height: 100dvh;
  padding: var(--auth-gutter);
  color: hsl(var(--foreground));
  background:
    linear-gradient(90deg, hsl(var(--border) / 18%) 1px, transparent 1px),
    linear-gradient(hsl(var(--border) / 18%) 1px, transparent 1px),
    hsl(var(--muted) / 30%);
  background-size: 48px 48px;
}

.auth-frame {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(420px, 0.92fr);
  width: min(1480px, 100%);
  height: calc(100dvh - (2 * var(--auth-gutter)));
  min-height: min(640px, calc(100dvh - (2 * var(--auth-gutter))));
  margin: auto;
  overflow: hidden;
  background: hsl(var(--background));
  border: 1px solid hsl(var(--border) / 82%);
  border-radius: 18px;
  box-shadow:
    0 26px 70px hsl(220deg 30% 10% / 8%),
    0 2px 8px hsl(220deg 30% 10% / 4%);
}

.auth-story {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background:
    radial-gradient(
      circle at 79% 17%,
      hsl(var(--primary) / 7%),
      transparent 29%
    ),
    linear-gradient(140deg, hsl(var(--background)), hsl(var(--muted) / 34%));
  border-right: 1px solid hsl(var(--border) / 60%);
}

.auth-story-grid {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, hsl(var(--border) / 20%) 1px, transparent 1px),
    linear-gradient(hsl(var(--border) / 20%) 1px, transparent 1px);
  background-size: 44px 44px;
  opacity: 0.65;
  mask-image: linear-gradient(145deg, #000 0%, #000 57%, transparent 92%);
}

.auth-story-circle {
  position: absolute;
  top: 13%;
  right: -13%;
  width: min(62%, 520px);
  aspect-ratio: 1;
  background: hsl(var(--background) / 56%);
  border: 1px solid hsl(var(--border) / 62%);
  border-radius: 50%;
  box-shadow:
    inset 0 1px 0 hsl(var(--background) / 72%),
    0 36px 90px hsl(var(--primary) / 5%);
}

.auth-story::after {
  position: absolute;
  inset: 0;
  pointer-events: none;
  content: '';
  background: linear-gradient(
    180deg,
    hsl(var(--background) / 14%),
    transparent 22%,
    transparent 78%,
    hsl(var(--background) / 68%)
  );
}

.auth-story-inner {
  position: relative;
  z-index: 2;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: clamp(26px, 3vw, 44px);
}

.auth-brand {
  display: flex;
  flex: none;
  gap: 12px;
  align-items: center;
  min-width: 0;
}

.auth-brand-logo {
  width: clamp(38px, 3vw, 46px);
  height: clamp(38px, 3vw, 46px);
  object-fit: contain;
}

.auth-brand-copy,
.auth-mobile-brand > div {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}

.auth-brand-copy strong,
.auth-mobile-brand strong {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: clamp(16px, 1.3vw, 18px);
  font-weight: 720;
  color: hsl(var(--foreground));
  letter-spacing: -0.025em;
  white-space: nowrap;
}

.auth-brand-copy span,
.auth-mobile-brand span {
  margin-top: 3px;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 10px;
  color: hsl(var(--muted-foreground));
  white-space: nowrap;
}

.auth-intro {
  width: min(100%, 620px);
  margin-top: clamp(48px, 10vh, 96px);
}

.auth-kicker {
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 10px;
  font-weight: 700;
  color: hsl(var(--muted-foreground));
  letter-spacing: 0.12em;
}

.auth-kicker::before {
  width: 26px;
  height: 1px;
  content: '';
  background: hsl(var(--primary));
}

.auth-intro h1 {
  max-width: 590px;
  margin-top: clamp(15px, 2.2vh, 24px);
  font-size: clamp(38px, 3.8vw, 58px);
  font-weight: 760;
  line-height: 1.06;
  color: hsl(var(--foreground));
  letter-spacing: -0.04em;
  text-wrap: balance;
}

.auth-description {
  max-width: 520px;
  margin-top: 18px;
  font-size: clamp(12px, 0.95vw, 14px);
  line-height: 1.75;
  color: hsl(var(--muted-foreground));
  text-wrap: pretty;
}

.auth-access {
  width: min(100%, 570px);
  margin-top: auto;
  margin-bottom: clamp(20px, 3.5vh, 34px);
}

.auth-access-heading {
  display: flex;
  gap: 12px;
  align-items: center;
  font-size: 10px;
  font-weight: 680;
  color: hsl(var(--muted-foreground));
  letter-spacing: 0.09em;
}

.auth-access-heading i {
  flex: 1;
  height: 1px;
  background: hsl(var(--border) / 78%);
}

.auth-access-steps {
  position: relative;
  display: grid;
  gap: 1px;
  margin-top: 10px;
  overflow: hidden;
  background: hsl(var(--border) / 58%);
  border: 1px solid hsl(var(--border) / 62%);
  border-radius: 12px;
}

.auth-access-steps li {
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr);
  gap: 12px;
  align-items: center;
  min-width: 0;
  padding: 12px 14px;
  background: hsl(var(--background) / 82%);
  backdrop-filter: blur(8px);
}

.auth-step-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 8%);
  border-radius: 8px;
}

.auth-step-icon :deep(svg) {
  width: 15px;
  height: 15px;
}

.auth-step-copy {
  display: flex;
  gap: 10px;
  align-items: baseline;
  min-width: 0;
}

.auth-step-copy strong {
  flex: none;
  font-size: 12.5px;
  font-weight: 680;
  color: hsl(var(--foreground));
}

.auth-step-copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 10.5px;
  color: hsl(var(--muted-foreground));
  white-space: nowrap;
}

.auth-story-footer {
  display: flex;
  flex: none;
  justify-content: space-between;
  padding-top: 16px;
  font-size: 10px;
  color: hsl(var(--muted-foreground));
  letter-spacing: 0.04em;
  border-top: 1px solid hsl(var(--border) / 68%);
}

.auth-watermark {
  position: absolute;
  right: -0.03em;
  bottom: -0.14em;
  z-index: 1;
  font-size: clamp(100px, 10vw, 176px);
  font-weight: 840;
  line-height: 1;
  color: hsl(var(--foreground));
  letter-spacing: 0.06em;
  pointer-events: none;
  user-select: none;
  opacity: 0.026;
}

.auth-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: clamp(18px, 2vw, 28px) clamp(28px, 2.7vw, 46px) 18px;
  background:
    radial-gradient(
      circle at 100% 0%,
      hsl(var(--primary) / 3%),
      transparent 32%
    ),
    hsl(var(--background));
}

.auth-topbar {
  display: flex;
  flex: none;
  gap: 18px;
  align-items: center;
  min-height: 38px;
}

.auth-mobile-brand {
  display: none;
  gap: 10px;
  align-items: center;
  min-width: 0;
}

.auth-mobile-brand img {
  width: 36px;
  height: 36px;
  object-fit: contain;
}

.auth-environment {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  margin-left: auto;
  font-size: 9px;
  font-weight: 700;
  color: hsl(var(--muted-foreground));
  letter-spacing: 0.14em;
  white-space: nowrap;
}

.auth-environment i {
  width: 5px;
  height: 5px;
  background: hsl(var(--primary));
  border-radius: 50%;
  box-shadow: 0 0 0 4px hsl(var(--primary) / 8%);
}

.auth-toolbar {
  display: flex;
  flex: none;
  gap: 2px;
  align-items: center;
  padding: 2px;
  background: hsl(var(--muted) / 28%);
  border: 1px solid hsl(var(--border) / 60%);
  border-radius: 9px;
}

.auth-toolbar :deep(button),
.auth-toolbar :deep([role='button']) {
  min-width: 38px;
  min-height: 38px;
  border-radius: 7px;
}

.auth-panel-body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-gutter: stable;
}

.auth-route {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: min-content;
  padding: 12px 0;
}

.auth-legal {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: center;
  min-height: 16px;
  font-size: 10.5px;
  line-height: 1.5;
  color: hsl(var(--muted-foreground));
  text-align: center;
}

.auth-legal i {
  width: 1px;
  height: 11px;
  background: hsl(var(--border));
}

.auth-legal a {
  color: inherit;
  text-decoration: none;
}

.auth-legal a:hover {
  color: hsl(var(--primary));
}

.auth-fade-enter-active,
.auth-fade-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.auth-fade-enter-from,
.auth-fade-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (max-width: 1100px) {
  .auth-frame {
    grid-template-columns: minmax(0, 1fr) minmax(400px, 0.94fr);
  }

  .auth-story-inner {
    padding: 26px;
  }

  .auth-intro {
    margin-top: 42px;
  }

  .auth-intro h1 {
    font-size: clamp(32px, 4vw, 42px);
  }

  .auth-step-copy {
    display: grid;
    gap: 3px;
    align-items: center;
  }
}

@media (max-width: 960px) {
  .auth-shell {
    display: block;
    padding: 0;
    background: hsl(var(--background));
  }

  .auth-frame {
    display: block;
    width: min(760px, 100%);
    height: auto;
    min-height: 100dvh;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .auth-story {
    display: none;
  }

  .auth-panel {
    min-height: 100dvh;
    padding: 18px clamp(20px, 5vw, 40px) 16px;
    background:
      radial-gradient(
        circle at 50% -10%,
        hsl(var(--primary) / 7%),
        transparent 34%
      ),
      hsl(var(--background));
  }

  .auth-mobile-brand {
    display: flex;
  }

  .auth-environment {
    display: none;
  }

  .auth-toolbar {
    margin-left: auto;
  }

  .auth-panel-body {
    overflow-y: auto;
  }

  .auth-route {
    padding: clamp(24px, 5vh, 44px) 0 24px;
  }
}

@media (max-width: 480px) {
  .auth-panel {
    padding-inline: 18px;
  }

  .auth-panel-body {
    overflow: visible;
  }

  .auth-route {
    align-items: flex-start;
    padding: 24px 0 20px;
  }

  .auth-toolbar {
    gap: 0;
  }

  .auth-mobile-brand span {
    display: none;
  }

  .auth-legal {
    font-size: 10px;
  }
}

@media (min-width: 961px) and (max-height: 760px) {
  .auth-story-inner {
    padding-block: 22px;
  }

  .auth-intro {
    margin-top: 20px;
  }

  .auth-intro h1 {
    font-size: clamp(28px, 2.8vw, 40px);
  }

  .auth-description {
    margin-top: 8px;
    line-height: 1.55;
  }

  .auth-access {
    margin-bottom: 14px;
  }

  .auth-access-steps li {
    padding-block: 8px;
  }

  .auth-route {
    padding-block: 6px;
  }
}

@media (max-height: 620px) {
  .auth-panel-body {
    overflow-y: hidden;
    scrollbar-gutter: auto;
  }

  .auth-story-footer,
  .auth-access,
  .auth-watermark {
    display: none;
  }

  .auth-intro {
    margin-top: auto;
    margin-bottom: auto;
  }

  .auth-route {
    align-items: flex-start;
    padding-block: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-story-circle {
    transform: none;
  }

  .auth-fade-enter-active,
  .auth-fade-leave-active {
    transition: none;
  }
}
</style>
