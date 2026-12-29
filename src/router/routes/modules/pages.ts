import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    name: 'Profile',
    path: '/profile',
    component: () => import('#/views/_core/profile/index.vue'),
    meta: {
      icon: 'lucide:user',
      hideInMenu: true,
      title: $t('page.auth.profile'),
    },
  },
  {
    name: 'NotificationCenter',
    path: '/notification-center',
    component: () => import('#/views/_core/notification-center/index.vue'),
    meta: {
      icon: 'lucide:bell',
      hideInMenu: true,
      title: $t('page.notification.title'),
    },
  },
];

export default routes;
