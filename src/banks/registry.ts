import type { BankModule } from './types'
import type { BankSettings } from '@/shared/types'
import { getBankSettings } from '@/shared/storage'
import { vtbBank } from './vtb'
import { sberBank } from './sber'

/** Список поддерживаемых банков. */
export const banks: BankModule[] = [vtbBank, sberBank]

/** Возвращает модуль банка по id (или первый доступный). */
export function getBankById(id: string | undefined): BankModule {
  return banks.find((bank) => bank.id === id) ?? banks[0]
}

/** Загружает настройки банка из хранилища с подстановкой значений по умолчанию. */
export async function loadBankSettings(bank: BankModule): Promise<BankSettings> {
  const stored = await getBankSettings(bank.id)
  return { ...bank.defaultSettings, ...stored }
}

/** Проверяет, что все обязательные поля настроек банка заполнены. */
export function isBankSettingsComplete(bank: BankModule, settings: BankSettings): boolean {
  return bank.settings
    .filter((field) => field.required)
    .every((field) => {
      const value = settings[field.key] ?? field.defaultValue
      return typeof value === 'boolean' || (typeof value === 'string' && value.trim() !== '')
    })
}
