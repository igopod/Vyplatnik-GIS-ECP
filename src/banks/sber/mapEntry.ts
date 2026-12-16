import type { PreparedEntry, RawEntry } from '@/shared/types'
import { formatPersonName, formatSnils } from '@/shared/format'
import { normalizeDecimal } from './format'

/** Преобразование сырой записи в подготовленную для Сбербанка. */
export function mapSberEntry(
  raw: RawEntry,
  bankName: string,
  stringNumber: number,
): PreparedEntry {
  return {
    stringNumber,
    name: formatPersonName(raw.surname, raw.name, raw.patronymic),
    snils: formatSnils(raw.snils),
    bank: bankName,
    accountType: 'Лицевой счет',
    accountNumber: raw.accountNumber ?? '',
    incomeCode: '2',
    summ: normalizeDecimal(raw.summ),
    eventType: raw.eventTypeCode ?? '',
  }
}