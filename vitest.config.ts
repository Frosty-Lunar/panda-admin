import Vue from '@vitejs/plugin-vue';
import VueJsx from '@vitejs/plugin-vue-jsx';
import { configDefaults, defineConfig } from 'vitest/config';

import { pandaAlias } from './build/vite/config/common.ts';

export default defineConfig({
  plugins: [Vue(), VueJsx()],
  resolve: {
    // 与 vite.config.ts 共用同一份别名表，避免测试与运行时分叉。
    alias: pandaAlias,
  },
  test: {
    environment: 'happy-dom',
    environmentOptions: {
      happyDOM: {
        settings: {
          handleDisabledFileLoadingAsSuccess: true,
        },
      },
    },
    exclude: [
      ...configDefaults.exclude,
      '**/dist/**',
      '**/node_modules/**',
      '**/{stylelint,eslint,oxfmt,oxlint}.config.*',
    ],
  },
});
