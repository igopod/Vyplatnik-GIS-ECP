import type { BankModule } from './types'
import type { BankSettings } from '@/shared/types'
import { getBankSettings } from '@/shared/storage'
import { vtbBank } from './vtb'

/** Список поддерживаемых банков. */
export const banks: BankModule[] = [vtbBank]

/** Возвращает модуль банка по id (или первый доступный). */
export function getBankById(id: string | undefined): BankModule {
  return banks.find((bank) => bank.id === id) ?? banks[0]
}

/** Загружает настройки банка из хранилища с подстановкой значений по умолчанию. */
export async function loadBankSettings(bank: BankModule): Promise<BankSettings> {
  const stored = await getBankSettings(bank.id)
  return { ...bank.defaultSettings, ...stored }
}
