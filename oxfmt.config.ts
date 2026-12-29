import { defineConfig } from 'oxfmt';

import { oxfmtConfig } from './build/lint/oxfmt-config/src/index.ts';

export default defineConfig({
  ...oxfmtConfig,
  ignorePatterns: [
    'dist',
    'node_modules',
    'coverage',
    'build/lint',
    'public',
    '*.svg',
    'pnpm-lock.yaml',
  ],
});
