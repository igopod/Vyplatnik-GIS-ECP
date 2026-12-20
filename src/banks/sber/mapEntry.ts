import type { BankSettings, PreparedEntry, RawEntry } from '@/shared/types'
import { formatPersonName, formatSnils } from '@/shared/format'
import { resolveSberCreditType } from './creditTypes'
import { normalizeDecimal } from './format'

/** Преобразование сырой записи в подготовленную для Сбербанка. */
export function mapSberEntry(
  raw: RawEntry,
  bankName: string,
  stringNumber: number,
  bank: BankSettings,
): PreparedEntry {
  return {
    stringNumber,
    name: formatPersonName(raw.surname, raw.name, raw.patronymic),
    snils: formatSnils(raw.snils),
    bank: bankName,
    accountType: 'Лицевой счет',
    accountNumber: raw.accountNumber ?? '',
    incomeCode: '2',
    creditType: resolveSberCreditType(bank.creditType),
    summ: normalizeDecimal(raw.summ),
    eventType: raw.eventTypeCode ?? '',
  }
}
