import type { BankModule } from '@/banks/types'
import { sberDefaultSettings, sberSettingsSchema } from './settings'
import { buildFileName } from './filename'
import { buildEndString, buildEntryString, buildStartString } from './format'
import { mapSberEntry } from './mapEntry'

/** Модуль банка Сбербанк. */
export const sberBank: BankModule = {
  id: 'sber',
  displayName: 'Сбербанк',
  description: 'Электронный реестр на зачисление зарплаты: XML-файл в кодировке windows-1251.',
  settings: sberSettingsSchema,
  defaultSettings: sberDefaultSettings,
  buildFileName,
  buildStartString,
  buildEntryString,
  buildEndString,
  mapEntry: mapSberEntry,
  usesIncomeCode: false,
}