import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

/**
 * 解析项目根目录。
 *
 * 回归单应用结构后不再有 workspace 多包，项目根即含有 `pnpm-lock.yaml`
 * 的最近一层目录。
 */
function getProjectRoot(cwd: string = process.cwd()) {
  let currentDir = resolve(cwd);

  while (true) {
    if (existsSync(join(currentDir, 'pnpm-lock.yaml'))) {
      return currentDir;
    }

    const parentDir = dirname(currentDir);
    if (parentDir === currentDir) {
      return resolve(cwd);
    }

    currentDir = parentDir;
  }
}

export { getProjectRoot };
