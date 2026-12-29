import type { SkinPack } from '../types';

/**
 * Default factory skin — close to stock Panda enterprise admin.
 * Keep as fallback when VITE_APP_SKIN is missing or unknown.
 */
const enterpriseSkin: SkinPack = {
  id: 'enterprise',
  label: 'Enterprise',
  source: 'builtin',
  forceLight: false,
  description: '冷色企业后台：侧栏导航、中等圆角、紧凑适中',
  preferences: {
    app: {
      compact: false,
      contentCompact: 'wide',
      layout: 'sidebar-nav',
      navStyle: 'floating',
    },
    navigation: {
      styleType: 'rounded',
    },
    sidebar: {
      width: 272,
    },
    tabbar: {
      enable: true,
      height: 40,
      styleType: 'chrome',
    },
    theme: {
      builtinType: 'classic-blue',
      colorDestructive: 'hsl(348 100% 61%)',
      colorPrimary: 'hsl(221 97% 54%)',
      colorSuccess: 'hsl(144 57% 58%)',
      colorWarning: 'hsl(42 84% 61%)',
      mode: 'dark',
      radius: '0.5',
      semiDarkHeader: false,
      semiDarkSidebar: false,
      semiDarkSidebarSub: false,
    },
  },
  antd: {
    token: {
      // keep shadow subtle for enterprise
    },
    components: {
      Button: {
        primaryShadow: 'none',
        defaultShadow: 'none',
        dangerShadow: 'none',
      },
    },
  },
  // omit dashboard → resolveSkinDashboard uses DEFAULT_DASHBOARD (cold SaaS)
};

export { enterpriseSkin };
