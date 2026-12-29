import type { DefineConfig, PandaViteConfig } from '../typing.ts';

import { defineApplicationConfig } from './application.ts';

export * from './application.ts';

/**
 * 单应用仓库只有一种构建目标，不再区分 application / library。
 */
function defineConfig(userConfigPromise?: DefineConfig): PandaViteConfig {
  return defineApplicationConfig(userConfigPromise);
}

export { defineConfig };
