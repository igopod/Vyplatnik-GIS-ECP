import { defineManifest } from '@crxjs/vite-plugin'

export default defineManifest({
  manifest_version: 3,
  name: 'Выплатник ГИС ЕЦП',
  version: '2.0.1',
  description: 'Формирование выплатных реестров из реестра выплат ГИС ЕЦП',
  icons: {
    16: 'icons/icon16.png',
    48: 'icons/icon48.png',
    128: 'icons/icon128.png',
  },
  action: {
    default_popup: 'index.html',
    default_title: 'Выплатник ГИС ЕЦП',
    default_icon: {
      16: 'icons/icon16.png',
      48: 'icons/icon48.png',
      128: 'icons/icon128.png',
    },
  },
  background: {
    service_worker: 'src/background/index.ts',
    type: 'module',
  },
  options_ui: {
    page: 'options.html',
    open_in_tab: true,
  },
  permissions: ['storage', 'scripting', 'alarms'],
  host_permissions: [
    '*://lk-new.sfr.gov.ru/*',
    'https://cbr.ru/*',
    'https://*.cbr.ru/*',
  ],
})
