# Implementation Plan

## [Overview]

Мигрировать расширение «Выплатник ГИС ЕЦП» с ванильного JS (Manifest V3) на стек **Chrome Extension (MV3) + React + TypeScript + Vite + shadcn/ui (Base UI) + Tailwind CSS**, менеджер пакетов — **npm** (Node v26.13.1, npm 11.20.0 уже установлены). Заменить получение названия банка по БИК с API `bik-info.ru` на периодическую загрузку справочника БИК ЦБР (`https://cbr.ru/s/newbik`, ZIP с `*_ED807_full.xml`) и кэширование в `chrome.storage.local`. Вынести настройки на отдельную страницу `options.html` (общие + индивидуальные на каждый банк). Код разбивается на модули; **каждый банк — отдельный модуль** (`src/banks/<bank>/`) с правилами формирования реестра и своей схемой настроек (сейчас только ВТБ). Весь UI — в popup; инжекция в страницу портала для чтения Redux сохраняется (`chrome.scripting.executeScript`, world: MAIN), content script не используется.

Инициализация UI: `npx shadcn@latest init --preset b5U1YHMyTi --template vite --pointer`.

## [Types]

Все типы — TypeScript (`src/shared/types.ts`, `src/banks/types.ts`):

- `RawEntry` — сырая строка CSV: `BIC, surname, name, patronymic, snils, accountNumber, summ, eventTypeCode` + индексная подпись `[key: string]: string | undefined`.
- `PreparedEntry` — запись для отображения: `stringNumber, name, snils, bank, accountType, accountNumber, incomeCode, summ, eventType`.
- `BikEntry` — `{ bic: string; name: string }`.
- `BikDirectory` — `{ updatedAt: string; entries: Record<string, BikEntry> }`.
- `GeneralSettings` — `{ orgName, orgCode, regNumber, additionalRegNumber }`.
- `BankContext` — `{ general: GeneralSettings; regDate: string; bank: Record<string, unknown> }`.
- `BankSettingField` — описание поля настройки банка: `key, label, type ('text'|'number'|'select'|'checkbox'), description?, placeholder?, maxLength?, pattern?, options?, required?, defaultValue?`.
- `GeneratedRegistryFile` — `{ filename: string; content: string }`.
- `BankModule` — интерфейс модуля банка: `id, displayName, settings, defaultSettings, buildFileName, buildStartString, buildEntryString, buildEndString, mapEntry?`.

## [Files]

### Новые — конфигурация/корень
- `package.json` — зависимости и скрипты (`dev`, `build`, `typecheck`).
- `vite.config.ts` — Vite + React + `@crxjs/vite-plugin`, alias `@ -> src`.
- `manifest.config.ts` — манифест MV3 (permissions: `storage`, `scripting`, `alarms`; host_permissions: `*://lk-new.sfr.gov.ru/*`, `https://cbr.ru/*`, `https://*.cbr.ru/*`; options_ui `options.html`; service_worker `src/background/index.ts`).
- `index.html` — popup; `options.html` — страница настроек.
- `public/icons/icon16.png|icon48.png|icon128.png` — перенос иконок.

### Новые — исходники
- `src/lib/utils.ts` — `cn()`; `src/styles/globals.css` — Tailwind; `src/components/ui/*` — shadcn-компоненты.
- `src/shared/types.ts`, `chrome.ts` (промис-обёртки), `storage.ts` (ключи, доступ, миграция), `csv.ts` (парсер), `cp1251.ts` (encode/decode), `bic.ts` (резолв банка), `portal.ts` (Redux + загрузка CSV), `download.ts` (скачивание).
- `src/background/index.ts`, `bik/fetcher.ts`, `bik/unzip.ts`, `bik/parser.ts`, `bik/store.ts`, `bik/scheduler.ts`.
- `src/banks/types.ts`, `registry.ts`, `vtb/index.ts`, `vtb/settings.ts`, `vtb/format.ts`, `vtb/filename.ts`, `vtb/mapEntry.ts`.
- `src/popup/main.tsx`, `App.tsx`, `components/{Header,BankSelector,EntryList,EntryItem,IncomeCodeSelect}.tsx`, `hooks/{useRegistry,useBankSelection,useDownload}.ts`.
- `src/options/main.tsx`, `App.tsx`, `components/{GeneralSettings,BankSettings}.tsx`, `hooks/useSettings.ts`.

### Удаляемые/заменяемые
- `background.js`, `popup.js`, `popup.html`, `options.js`, `options.css`, `style.css` — логика перенесена в React/TS-модули.

## [Functions]

- `shared/chrome.ts`: `storageGet`, `storageSet`, `sessionGet`, `sessionSet`, `queryActiveTab`.
- `shared/storage.ts`: `getGeneralSettings/saveGeneralSettings`, `getBankSettings/saveBankSettings`, `getSelectedBankId/saveSelectedBankId`, `getBikDirectory`, `getRegDate/saveRegDate`, `migrateLegacySettings`.
- `shared/csv.ts`: `parseCsv(text, delimiter=';'): RawEntry[]`.
- `shared/cp1251.ts`: `encodeWindows1251(str): Uint8Array`, `decodeWindows1251(bytes): string`.
- `shared/bic.ts`: `getBankNameByBic(bic): Promise<string>` (из кэша, fallback «Неизвестно»).
- `shared/portal.ts`: `readFileCsvUuidFromStore` (serialized, MAIN world), `readFileCsvUuid(tabId)`, `waitForRegistryUuid(tabId)`, `collectFileURL` (serialized), `loadCsvFromUrl(url)`, `loadRegistryCsv()`.
- `shared/download.ts`: `downloadTextFile(filename, content)`.
- `background/bik/*`: `fetchBikZip()`, `extractXmlFromZip(buffer)`, `parseEd807(xml)`, `saveBikDirectory(entries)`, `refreshBikDirectory()`, `scheduleBikRefresh()`.
- `background/index.ts`: обработчики `onInstalled`, `onStartup`, `onAlarm`, `onMessage({type:'REFRESH_BIK'})`.
- `banks/vtb/*`: `buildFileName(ctx)`, `buildStartString(ctx)`, `buildEntryString(raw, prepared, ctx)`, `buildEndString(rows, ctx)`, `mapEntry(raw, bankName, index)`.
- `banks/registry.ts`: `banks: BankModule[]`, `getBankById(id)`.
- Popup hooks: `useRegistry`, `useBankSelection`, `useDownload`.

## [Classes]

ООП-классов нет. React-компоненты: `App` (popup), `App` (options), `EntryItem`, `BankSettings` (schema-driven форма по `bank.settings`).

## [Dependencies]

- Рантайм: `react`, `react-dom`, `@base-ui/react`.
- Сборка/типы: `vite`, `@vitejs/plugin-react`, `typescript`, `@crxjs/vite-plugin`, `@types/chrome`, `@types/node`, `@types/react`, `@types/react-dom`.
- Стили: `tailwindcss`, `@tailwindcss/vite` (ставит пресет shadcn).
- shadcn: `shadcn`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`.
- Утилиты: `fflate` (распаковка ZIP).
- Установка: `npm install <pkg>`. Компоненты: `npx shadcn@latest add button card input label select checkbox badge separator scroll-area tooltip`.

## [Testing]

- `npm run typecheck` (`tsc --noEmit`) — на каждом шаге.
- `npm run build` — сборка в `dist/` через CRXJS.
- Ручная проверка: загрузить `dist/` в `chrome://extensions` (режим разработчика), открыть портал `lk-new.sfr.gov.ru`, сформировать реестр, открыть popup (записи + банк из локального справочника), скачать файл (windows-1251, формат ВТБ), проверить options (общие + ВТБ настройки), проверить `bikDirectory.updatedAt` в service worker.
- Опционально `vitest`: `parseEd807`, `parseCsv`, `encodeWindows1251`, формат строк ВТБ.

## [Implementation Order]

1. Скаффолд: `npx shadcn@latest init --preset b5U1YHMyTi --template vite --pointer` (Base UI + Tailwind + Vite + React + TS).
2. Подключить CRXJS: `@crxjs/vite-plugin`, `manifest.config.ts`, `vite.config.ts`, `index.html` (popup), `options.html`, иконки в `public/icons/`.
3. Shared-база: `types.ts`, `chrome.ts`, `cp1251.ts`, `csv.ts`, `download.ts`.
4. Хранилище: `storage.ts` (ключи, доступ, `migrateLegacySettings`).
5. Справочник БИК (background): `fetcher.ts`, `unzip.ts`, `parser.ts`, `store.ts`, `scheduler.ts`, `background/index.ts`.
6. Резолв банка: `shared/bic.ts`.
7. Портал: `shared/portal.ts`.
8. Банковские модули: `banks/types.ts`, `banks/vtb/*`, `banks/registry.ts`.
9. UI popup: `main.tsx`, `App.tsx`, компоненты, хуки, shadcn-компоненты.
10. UI options: `main.tsx`, `App.tsx`, `GeneralSettings`, `BankSettings`, `useSettings`.
11. Сборка и проверка: `npm run typecheck`, `npm run build`, ручное тестирование.


