import type { BankContext } from '@/banks/types'
import type { PreparedEntry, RawEntry, RegistryRow } from '@/shared/types'
import { normalizeRegDate } from '@/shared/date'

/** START-строка реестра ВТБ. */
export function buildStartString(ctx: BankContext): string {
  const regNumber = typeof ctx.bank.regNumber === 'string' ? ctx.bank.regNumber : ''
  return `START;${normalizeRegDate(ctx.regDate)};${regNumber};CREDIT;${ctx.general.orgName}`
}

/** Строка записи реестра ВТБ. */
export function buildEntryString(raw: RawEntry, prepared: PreparedEntry): string {
  return `${raw.accountNumber ?? ''};${raw.summ ?? ''};${prepared.name};${prepared.snils};${prepared.incomeCode};;1`
}

/** END-строка реестра ВТБ: количество записей и сумма. */
export function buildEndString(rows: RegistryRow[]): string {
  let sum = 0
  for (const { raw } of rows) {
    const value = Number.parseFloat(raw.summ ?? '')
    if (!Number.isNaN(value)) {
      sum += value
    }
  }
  return `END;${rows.length};${sum.toFixed(2)};RUR`
}
