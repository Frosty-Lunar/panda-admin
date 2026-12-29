import type { Linter } from 'eslint';

import { interopDefault } from '../util.ts';

export async function pnpm(): Promise<Linter.Config[]> {
  const [pluginPnpm, parserPnpm] = await Promise.all([
    interopDefault(import('eslint-plugin-pnpm')),
    interopDefault(import('yaml-eslint-parser')),
  ] as const);

  return [
    /**
     * 单应用仓库不再使用 pnpm catalog / workspace 协议：
     * 依赖版本全部写成字面量、没有 catalog 表可供校验，
     * `json-enforce-catalog` 一类规则在该形态下恒为误报，直接关闭。
     */
    {
      files: ['package.json', '**/package.json'],
      language: 'jsonc/x',
      plugins: {
        pnpm: pluginPnpm,
      },
      rules: {
        'pnpm/json-enforce-catalog': 'off',
        'pnpm/json-prefer-workspace-settings': 'off',
        'pnpm/json-valid-catalog': 'off',
      },
    },
    {
      files: ['pnpm-workspace.yaml'],
      languageOptions: {
        parser: parserPnpm,
      },
      plugins: {
        pnpm: pluginPnpm,
      },
      rules: {
        'pnpm/yaml-no-duplicate-catalog-item': 'off',
        'pnpm/yaml-no-unused-catalog-item': 'off',
      },
    },
  ];
}
