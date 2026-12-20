import type { BankSettings, PreparedEntry, RawEntry } from '@/shared/types'
import { formatPersonName, formatSnils } from '@/shared/format'

/** Преобразование сырой записи в подготовленную для ВТБ. */
export function mapVtbEntry(
  raw: RawEntry,
  bankName: string,
  stringNumber: number,
  bank: BankSettings,
): PreparedEntry {
  const incomeCode =
    typeof bank.defaultIncomeCode === 'string' && bank.defaultIncomeCode
      ? bank.defaultIncomeCode
      : '2'
  const accountType =
    typeof bank.accountType === 'string' && bank.accountType ? bank.accountType : 'Счет'

  return {
    stringNumber,
    name: formatPersonName(raw.surname, raw.name, raw.patronymic),
    snils: formatSnils(raw.snils),
    bank: bankName,
    accountType,
    accountNumber: raw.accountNumber ?? '',
    incomeCode,
    creditType: '',
    summ: raw.summ ?? '',
    eventType: raw.eventTypeCode ?? '',
  }
}
