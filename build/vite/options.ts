import type { Options as PwaPluginOptions } from 'vite-plugin-pwa';

const isDevelopment = process.env.NODE_ENV === 'development';

const getDefaultPwaOptions = (name: string): Partial<PwaPluginOptions> => ({
  manifest: {
    description: 'Panda Admin 后台管理系统',
    icons: [
      {
        sizes: '192x192',
        src: '/logo.svg',
        type: 'image/svg+xml',
      },
      {
        sizes: '512x512',
        src: '/logo.svg',
        type: 'image/svg+xml',
      },
    ],
    name: `${name}${isDevelopment ? ' dev' : ''}`,
    short_name: `${name}${isDevelopment ? ' dev' : ''}`,
  },
});

export { getDefaultPwaOptions };
