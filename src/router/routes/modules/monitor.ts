import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:activity',
      order: 20,
      title: $t('page.monitor.title'),
    },
    name: 'Monitor',
    path: '/monitor',
    children: [
      {
        name: 'MonitorSystem',
        path: '/monitor/system',
        component: () => import('#/views/monitor/system/index.vue'),
        meta: {
          icon: 'lucide:server-cog',
          title: $t('page.monitor.system.title'),
        },
      },
      {
        name: 'MonitorApiLog',
        path: '/monitor/api-log',
        component: () => import('#/views/monitor/api-log/index.vue'),
        meta: {
          icon: 'lucide:api',
          title: $t('page.monitor.apiLog.title'),
        },
      },
      {
        name: 'MonitorOnlineUser',
        path: '/monitor/online-user',
        component: () => import('#/views/monitor/online-user/index.vue'),
        meta: {
          icon: 'lucide:users-round',
          title: $t('page.monitor.onlineUser.title'),
        },
      },
      {
        name: 'MonitorLoginLog',
        path: '/monitor/login-log',
        component: () => import('#/views/monitor/login-log/index.vue'),
        meta: {
          icon: 'lucide:log-in',
          title: $t('page.monitor.loginLog.title'),
        },
      },
      {
        name: 'MonitorCache',
        path: '/monitor/cache',
        component: () => import('#/views/monitor/cache/index.vue'),
        meta: {
          icon: 'lucide:database',
          title: $t('page.monitor.cache.title'),
        },
      },
    ],
  },
];

export default routes;
