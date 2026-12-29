import { initPreferences } from '@panda/preferences';
import '@panda/skins/styles/soft.css';
import { unmountGlobalLoading } from '@panda/utils';

import { initActiveSkin } from './active-skin';
import { overridesPreferences, preferencesExtension } from './preferences';

/**
 * 应用初始化完成之后再进行页面加载渲染
 */
async function initApplication() {
  const env = import.meta.env.PROD ? 'prod' : 'dev';
  const appVersion = import.meta.env.VITE_APP_VERSION;
  const namespace = `${import.meta.env.VITE_APP_NAMESPACE}-${appVersion}-${env}`;

  await initPreferences({
    namespace,
    overrides: overridesPreferences,
    extension: preferencesExtension,
  });

  // Factory skin or DEV session preview (chrome + data-skin + preference pins)
  initActiveSkin();

  const { bootstrap } = await import('./bootstrap');
  await bootstrap(namespace);

  // Authenticated cloud preferences may already be restored during bootstrap.

  unmountGlobalLoading();
}

void initApplication();
