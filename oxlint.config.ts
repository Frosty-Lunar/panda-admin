import { defineConfig } from 'oxlint';

import {
  oxlintConfigs,
  oxlintEnv,
  oxlintGlobals,
  oxlintIgnorePatterns,
  tailwindcssSettings,
} from './build/lint/oxlint-config/src/index.ts';

export default defineConfig({
  extends: [...oxlintConfigs],
  ignorePatterns: [...oxlintIgnorePatterns],
  env: oxlintEnv,
  globals: oxlintGlobals,
  settings: tailwindcssSettings,
});
