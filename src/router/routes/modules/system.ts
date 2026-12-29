import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';
import { SYSTEM_PERMISSION_CODES } from '#/views/system/shared/permission-codes';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:settings',
      order: 10,
      title: $t('page.system.title'),
    },
    name: 'System',
    path: '/system',
    children: [
      {
        name: 'SystemUser',
        path: '/system/user',
        component: () => import('#/views/system/user/index.vue'),
        meta: {
          icon: 'lucide:users',
          title: $t('page.system.user.title'),
        },
      },
      {
        name: 'SystemRole',
        path: '/system/role',
        component: () => import('#/views/system/role/index.vue'),
        meta: {
          icon: 'lucide:shield',
          title: $t('page.system.role.title'),
          hideInMenu: true,
        },
      },
      {
        name: 'SystemMenu',
        path: '/system/menu',
        component: () => import('#/views/system/menu/index.vue'),
        meta: {
          icon: 'lucide:blocks',
          title: $t('page.system.menu.title'),
          hideInMenu: true,
        },
      },
      {
        name: 'SystemDict',
        path: '/system/dict',
        component: () => import('#/views/system/dict/index.vue'),
        meta: {
          icon: 'lucide:book-open',
          title: $t('page.system.dict.title'),
        },
      },
      {
        name: 'SystemJob',
        path: '/system/job',
        component: () => import('#/views/system/job/index.vue'),
        meta: {
          icon: 'lucide:timer',
          title: $t('page.system.job.title'),
        },
      },
      {
        name: 'SystemFileCenter',
        path: '/system/file-center',
        component: () => import('#/views/system/file-center/index.vue'),
        meta: {
          authority: [SYSTEM_PERMISSION_CODES.fileCenter.query],
          icon: 'lucide:folder-open',
          title: $t('page.system.fileCenter.title'),
        },
      },
      {
        name: 'SystemOssConfig',
        path: '/system/oss-config',
        component: () => import('#/views/system/oss-config/index.vue'),
        meta: {
          icon: 'lucide:cloud-cog',
          title: $t('page.system.ossConfig.title'),
        },
      },
    ],
  },
];

export default routes;
