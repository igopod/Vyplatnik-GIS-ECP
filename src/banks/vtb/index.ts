import type { BankModule } from '@/banks/types'
import { vtbDefaultSettings, vtbSettingsSchema } from './settings'
import { buildFileName } from './filename'
import { buildEndString, buildEntryString, buildStartString } from './format'
import { mapVtbEntry } from './mapEntry'

/** Модуль банка ВТБ. */
export const vtbBank: BankModule = {
  id: 'vtb',
  displayName: 'ВТБ',
  description: 'Формат реестра ПАО «ВТБ»: файл Z_...txt в кодировке windows-1251.',
  settings: vtbSettingsSchema,
  defaultSettings: vtbDefaultSettings,
  buildFileName,
  buildStartString,
  buildEntryString,
  buildEndString,
  mapEntry: mapVtbEntry,
}
