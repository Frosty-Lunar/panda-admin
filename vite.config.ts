import { fileURLToPath } from 'node:url';

import { defineConfig } from './build/vite/index.ts';

/**
 * 单一应用入口。
 *
 * 构建配置位于仓库内的 `build/vite`，直接相对导入，不依赖任何内部 workspace 包。
 */
export default defineConfig(async () => {
  return {
    application: {},
    vite: {
      optimizeDeps: {
        // 编辑器按需加载，预打包避免首次打开表单时 optimize 卡顿/重载
        include: ['@wangeditor/editor'],
      },
      resolve: {
        alias: {
          // emf-converter 在无 DOM 的 Node 分支里动态 import 这个原生模块，
          // 浏览器侧该分支不可达，但打包器仍会解析 .node 二进制而失败。
          '@napi-rs/canvas': fileURLToPath(
            new URL('src/shims/napi-rs-canvas.ts', import.meta.url),
          ),
        },
      },
      server: {
        proxy: {
          '/api': {
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/api/, ''),
            target: 'http://localhost:8888',
            ws: true,
          },
          '/ws': {
            changeOrigin: true,
            target: 'http://localhost:8888',
            ws: true,
          },
        },
      },
    },
  };
});
