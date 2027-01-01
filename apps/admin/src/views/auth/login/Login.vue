<script setup lang="ts">
import type { LoginCredential } from '@panova/framework/stores/auth'
import { Logo } from '@panova/framework/components/logo'
import { useNavigation } from '@panova/framework/composables/useNavigation'
import { getNamespace } from '@panova/framework/router/namespaces'
import { buildPostLoginRedirect } from '@panova/framework/router/transform'
import { useAuthStore } from '@panova/framework/stores/auth'
import { toast } from '@panova/ui/lib/toast'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import LocaleSwitcher from './components/LocaleSwitcher.vue'
import LoginPasswordForm from './components/LoginPasswordForm.vue'
import ThemeToggle from './components/ThemeToggle.vue'
import { getLoginErrorMessage, parseLoginRedirect } from './shared'

const { t } = useI18n()
const { router, navigateTo } = useNavigation()
const auth = useAuthStore()
const submitting = ref(false)
const appVersion = __APP_VERSION__

async function submit(credential: LoginCredential) {
  if (submitting.value) return
  submitting.value = true
  try {
    await auth.login(credential)
    navigateTo(buildPostLoginRedirect({
      redirect: parseLoginRedirect(router.options.history.state),
      namespace: auth.activeNamespace ?? getNamespace('platform'),
    }))
  }
  catch (error) {
    toast.error(getLoginErrorMessage(error, t))
  }
  finally {
    submitting.value = false
  }
}
</script>

<template>
  <!-- 登录页：大屏左边品牌展示区，右边登录表单区；窄屏只留右边 -->
  <div class="relative isolate flex min-h-dvh overflow-hidden bg-background text-foreground lg:bg-muted/20">
    <!-- 移动端保留品牌区的网格和层叠平面，避免窄屏背景过于空白 -->
    <div aria-hidden="true" class="login-mobile-atmosphere pointer-events-none absolute inset-x-0 top-0 h-72 lg:hidden">
      <div class="login-mobile-grid absolute inset-0" />
      <div class="login-brand-plane login-mobile-plane absolute top-[-46%] right-[-16%] h-72 w-104 -rotate-12 rounded-4xl border opacity-70" />
      <div class="login-brand-plane absolute top-[-12%] left-[-24%] h-44 w-72 rotate-[9deg] rounded-4xl border opacity-30" />
    </div>
    <span
      aria-hidden="true"
      class="pointer-events-none absolute right-tight bottom-loose z-0 font-mono text-[min(22vw,6rem)] leading-none font-black opacity-[0.05] select-none lg:hidden"
    >
      SIGN IN
    </span>

    <!-- 左侧品牌区：宣传标语和卖点，仅大屏显示 -->
    <div class="relative isolate m-base hidden w-[52%] flex-col overflow-hidden rounded-4xl surface-raised lg:flex">
      <div aria-hidden="true" class="login-brand-fade pointer-events-none absolute inset-0 z-1 rounded-[inherit]" />
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] mask-[linear-gradient(120deg,transparent_0%,black_8%,black_88%,transparent_100%)] bg-size-[30px_30px] opacity-8"
      />
      <div aria-hidden="true" class="login-brand-plane login-brand-plane-a pointer-events-none absolute top-[2%] right-[-18%] h-112 w-136 rotate-[-10deg] rounded-4xl border opacity-[0.92]" />
      <div aria-hidden="true" class="login-brand-plane pointer-events-none absolute right-[16%] bottom-[-12%] h-72 w-104 rotate-[8deg] rounded-4xl border opacity-[0.48]" />
      <span
        aria-hidden="true"
        class="pointer-events-none absolute right-tight bottom-loose z-0 font-mono text-[min(17vw,13rem)] leading-none font-black opacity-[0.05] select-none"
      >
        SIGN IN
      </span>

      <div class="relative z-10 col flex-1 justify-center gap-12 p-16">
        <div class="col max-w-3xl gap-loose">
          <div class="col gap-base">
            <p class="font-mono text-base text-muted-foreground uppercase">
              {{ t('auth.enterpriseWorkspace') }}
            </p>
            <h2 class="max-w-3xl text-5xl leading-[1.12] font-semibold tracking-normal">
              {{ t('auth.heroTitle') }}
            </h2>
          </div>
          <p class="max-w-xl text-base leading-relaxed text-muted-foreground">
            {{ t('auth.heroSubtitle') }}
          </p>
        </div>

        <div class="grid max-w-2xl grid-cols-6 gap-base">
          <div class="login-access-tile col-span-6 min-h-30 gap-base">
            <div class="col gap-tight">
              <span class="text-title leading-6">{{ t('auth.unifiedEntry') }}</span>
              <p class="max-w-2xl text-description-muted leading-6">
                {{ t('auth.unifiedEntryDesc') }}
              </p>
            </div>
            <p class="font-mono text-caption-muted tracking-wider uppercase">
              {{ t('auth.unifiedEntryHighlights') }}
            </p>
          </div>
          <div class="login-access-tile col-span-3 min-h-28 gap-base">
            <div class="col gap-tight">
              <span class="text-title-compact leading-5">{{ t('auth.accessBoundary') }}</span>
              <p class="text-caption-muted leading-6">
                {{ t('auth.accessBoundaryDesc') }}
              </p>
            </div>
            <p class="font-mono text-caption-muted tracking-wider uppercase">
              {{ t('auth.accessBoundaryHighlights') }}
            </p>
          </div>
          <div class="login-access-tile col-span-3 min-h-28 gap-base">
            <div class="col gap-tight">
              <span class="text-title-compact leading-5">{{ t('auth.operationContext') }}</span>
              <p class="text-caption-muted leading-6">
                {{ t('auth.operationContextDesc') }}
              </p>
            </div>
            <p class="font-mono text-caption-muted tracking-wider uppercase">
              {{ t('auth.operationContextHighlights') }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- 右侧表单区：顶部主题/语言开关，中间品牌与登录表单，底部版权版本号 -->
    <div class="relative z-10 col min-w-0 flex-1">
      <!-- 顶部条：主题和语言切换 -->
      <div class="row px-shell py-loose">
        <div class="ml-auto row gap-1">
          <ThemeToggle />
          <LocaleSwitcher />
        </div>
      </div>

      <!-- 中间：欢迎语加登录表单，垂直居中 -->
      <div class="row-center flex-1 px-shell py-loose">
        <div class="w-full max-w-108">
          <div class="col w-full gap-shell">
            <div class="col gap-loose">
              <Logo variant="duotone" class="login-form-logo size-12" />
              <div class="col gap-tight">
                <h1 class="text-title-page leading-tight tracking-normal">{{ t('auth.welcome') }}</h1>
                <p class="text-description-muted">{{ t('auth.subtitle') }}</p>
              </div>
            </div>
            <div class="col">
              <LoginPasswordForm :loading="submitting" :on-submit="submit" />
            </div>
          </div>
        </div>
      </div>

      <!-- 底部：版权和版本号 -->
      <div class="row-center flex-wrap gap-x-tight gap-y-1 px-shell py-loose text-caption-muted">
        <span class="whitespace-pre-line">Panova Admin</span>
        <span class="opacity-40">·</span>
        <span
          class="rounded-sm bg-muted/60 px-1.5 py-0.5 font-mono text-caption-muted leading-none"
          :title="`${t('auth.appVersionLabel')} ${appVersion}`"
        >
          v{{ appVersion }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 仅图形轻浮，不改变标题和表单的布局位置 */
.login-form-logo {
  animation: login-logo-float 2s ease-in-out infinite;
}

@keyframes login-logo-float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-2px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .login-form-logo {
    animation: none;
  }
}

.login-brand-fade {
  background:
    linear-gradient(
      to right,
      var(--card) 0%,
      color-mix(in oklab, var(--card) 58%, transparent) 4%,
      transparent 10%,
      transparent 90%,
      color-mix(in oklab, var(--card) 58%, transparent) 96%,
      var(--card) 100%
    ),
    linear-gradient(
      to bottom,
      var(--card) 0%,
      color-mix(in oklab, var(--card) 58%, transparent) 4%,
      transparent 10%,
      transparent 90%,
      color-mix(in oklab, var(--card) 58%, transparent) 96%,
      var(--card) 100%
    );
}

.login-mobile-atmosphere {
  background: linear-gradient(
    to bottom,
    color-mix(in oklab, var(--card) 66%, transparent),
    color-mix(in oklab, var(--muted) 14%, transparent) 72%,
    transparent
  );
  /* 状态栏只能着一种纯色，顶部一段淡出网格和色块，与状态栏衔接 */
  mask-image: linear-gradient(transparent 1rem, black 5rem);
}

.login-mobile-grid {
  background-image:
    linear-gradient(to right, currentColor 1px, transparent 1px),
    linear-gradient(to bottom, currentColor 1px, transparent 1px);
  background-size: 30px 30px;
  mask-image: linear-gradient(135deg, black 0%, black 56%, transparent 92%);
  opacity: 0.06;
}

.login-brand-plane {
  border-color: color-mix(in oklab, var(--border) 75%, transparent);
  background: linear-gradient(
    145deg,
    color-mix(in oklab, var(--background) 92%, transparent),
    color-mix(in oklab, var(--muted) 72%, transparent)
  );
  box-shadow: 0 24px 80px color-mix(in oklab, var(--foreground) 8%, transparent);
}

:not(.dark) .login-brand-plane-a {
  background: linear-gradient(
    145deg,
    color-mix(in oklab, var(--foreground) 8%, var(--card)) 0%,
    color-mix(in oklab, var(--foreground) 2%, var(--card)) 55%,
    var(--card) 100%
  );
}

.login-access-tile {
  display: flex;
  flex-direction: column;
  padding: calc(var(--spacing) * 4);
  border: 1px solid color-mix(in oklab, var(--border) 78%, transparent);
  border-radius: calc(var(--radius-lg) + var(--spacing));
  background-color: color-mix(in oklab, var(--background) 72%, transparent);
  backdrop-filter: blur(18px);
}
</style>
