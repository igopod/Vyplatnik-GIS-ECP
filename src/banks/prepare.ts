import type { BankContext, BankModule } from './types'
import type {
  BankSettings,
  BikDirectory,
  GeneralSettings,
  PreparedEntry,
  RawEntry,
  RegistryRow,
} from '@/shared/types'
import { formatPersonName, formatSnils } from '@/shared/format'
import { resolveBankName } from '@/shared/bic'

/** Общее преобразование сырой записи в подготовленную (если банк не переопределил). */
export function defaultMapEntry(
  raw: RawEntry,
  bankName: string,
  stringNumber: number,
): PreparedEntry {
  return {
    stringNumber,
    name: formatPersonName(raw.surname, raw.name, raw.patronymic),
    snils: formatSnils(raw.snils),
    bank: bankName,
    accountType: 'Счет',
    accountNumber: raw.accountNumber ?? '',
    incomeCode: '2',
    creditType: '',
    summ: raw.summ ?? '',
    eventType: raw.eventTypeCode ?? '',
  }
}

/** Готовит записи реестра: подставляет банк по БИК и применяет mapEntry банка. */
export function prepareEntries(
  rawEntries: RawEntry[],
  bank: BankModule,
  bankSettings: BankSettings,
  directory: BikDirectory | undefined,
): PreparedEntry[] {
  return rawEntries.map((raw, index) => {
    const stringNumber = index + 1
    const bankName = resolveBankName(directory, raw.BIC)

    if (bank.mapEntry) {
      return bank.mapEntry(raw, bankName, stringNumber, bankSettings)
    }
    return defaultMapEntry(raw, bankName, stringNumber)
  })
}

/** Собирает строки реестра: сырая запись + подготовленная запись. */
export function buildRegistryRows(
  preparedEntries: PreparedEntry[],
  rawEntries: RawEntry[],
): RegistryRow[] {
  return preparedEntries.map((prepared, index) => ({
    raw: rawEntries[index] ?? {},
    prepared,
  }))
}

/** Контекст для сборки файла выбранного банка. */
export function buildBankContext(
  general: GeneralSettings,
  regDate: string,
  bankSettings: BankSettings,
): BankContext {
  return { general, regDate, bank: bankSettings }
}

/** Отбирает отмеченные пользователем строки. */
export function selectRegistryRows(
  rows: RegistryRow[],
  selected: Record<number, boolean>,
): RegistryRow[] {
  return rows.filter((row) => selected[row.prepared.stringNumber])
}
