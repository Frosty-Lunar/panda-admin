import type { UserConfig } from 'vite';

import { join } from 'node:path';

import { getProjectRoot } from '../../node-utils/index.ts';

const ROOT = getProjectRoot();
const LIB = join(ROOT, 'src', 'lib');

function lib(path: string) {
  return join(LIB, path);
}

/**
 * 单应用化的别名表。
 *
 * `src/lib/*` 下的库目录由这组别名接管解析，源码统一以 `@panda/*`、
 * `@panda-core/*` 形式引用，不依赖任何 workspace 包。
 *
 * 顺序很重要：子路径必须排在包根别名之前，否则 vite 会把
 * `@panda/common-ui/es/tippy` 拼成 `common-ui/src/index.ts/es/tippy`。
 */
const alias = {
  // ---------- @panda-core 子路径 ----------
  '@panda-core/design/bem': lib('design/src/scss-bem/bem.scss'),
  '@panda-core/shared/cache': lib('shared/src/cache/index.ts'),
  '@panda-core/shared/color': lib('shared/src/color/index.ts'),
  '@panda-core/shared/constants': lib('shared/src/constants/index.ts'),
  '@panda-core/shared/global-state': lib('shared/src/global-state.ts'),
  '@panda-core/shared/store': lib('shared/src/store.ts'),
  '@panda-core/shared/utils': lib('shared/src/utils/index.ts'),
  '@panda-core/shadcn-ui/components': lib('shadcn-ui/src/components/index.ts'),
  '@panda-core/shadcn-ui/ui': lib('shadcn-ui/src/ui/index.ts'),

  // ---------- @panda-core 包根 ----------
  '@panda-core/composables': lib('composables/src/index.ts'),
  '@panda-core/design': lib('design/src/index.ts'),
  '@panda-core/form-ui': lib('form-ui/src/index.ts'),
  '@panda-core/icons': lib('icons/src/index.ts'),
  '@panda-core/layout-ui': lib('layout-ui/src/index.ts'),
  '@panda-core/menu-ui': lib('menu-ui/src/index.ts'),
  '@panda-core/popup-ui': lib('popup-ui/src/index.ts'),
  '@panda-core/preferences': lib('core-preferences/src/index.ts'),
  '@panda-core/shadcn-ui': lib('shadcn-ui/src/index.ts'),
  '@panda-core/tabs-ui': lib('tabs-ui/src/index.ts'),
  '@panda-core/typings': lib('typings/src/index.ts'),

  // ---------- @panda 子路径 ----------
  '@panda/common-ui/es/loading': lib(
    'common-ui/src/components/loading/index.ts',
  ),
  '@panda/common-ui/es/tippy': lib('common-ui/src/components/tippy/index.ts'),
  '@panda/plugins/antv-g2': lib('plugins/src/antv-g2/index.ts'),
  '@panda/plugins/motion': lib('plugins/src/motion/index.ts'),
  '@panda/plugins/tiptap': lib('plugins/src/tiptap/index.ts'),
  '@panda/plugins/vxe-table': lib('plugins/src/vxe-table/index.ts'),
  '@panda/skins/styles/soft.css': lib('skins/src/styles/soft.css'),
  '@panda/styles/global': lib('styles/src/global/index.scss'),
  '@panda/tailwind-config/theme': join(ROOT, 'build', 'tailwind', 'theme.css'),
  '@panda/types/global': lib('types/global.d.ts'),

  // ---------- @panda 包根 ----------
  '@panda/access': lib('access/src/index.ts'),
  '@panda/common-ui': lib('common-ui/src/index.ts'),
  '@panda/constants': lib('constants/src/index.ts'),
  '@panda/hooks': lib('hooks/src/index.ts'),
  '@panda/icons': lib('icons-app/src/index.ts'),
  '@panda/layouts': lib('layouts/src/index.ts'),
  '@panda/locales': lib('locales/src/index.ts'),
  '@panda/plugins': lib('plugins/src/index.ts'),
  '@panda/preferences': lib('preferences/src/index.ts'),
  '@panda/request': lib('request/src/index.ts'),
  '@panda/skins': lib('skins/src/index.ts'),
  '@panda/stores': lib('stores/src/index.ts'),
  '@panda/styles': lib('styles/src/index.ts'),
  '@panda/types': lib('types/src/index.ts'),
  '@panda/utils': lib('utils/src/index.ts'),
};

async function getCommonConfig(): Promise<UserConfig> {
  return {
    build: {
      chunkSizeWarningLimit: 2000,
      reportCompressedSize: false,
      sourcemap: false,
    },
    resolve: { alias },
  };
}

export { getCommonConfig, alias as pandaAlias };
