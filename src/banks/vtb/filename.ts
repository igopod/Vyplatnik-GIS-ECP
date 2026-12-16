import type { BankContext } from '@/banks/types'
import { normalizeRegDate } from '@/shared/date'

/**
 * Имя файла реестра ВТБ: Z_<orgCode>_<ГГГГММДД>_<regNumber>_<additionalRegNumber>.txt
 */
export function buildFileName(ctx: BankContext): string {
  const { regNumber, additionalRegNumber } = ctx.general
  const orgCode = typeof ctx.bank.orgCode === 'string' ? ctx.bank.orgCode : ''
  return `Z_${orgCode}_${normalizeRegDate(ctx.regDate)}_${regNumber}_${additionalRegNumber}.txt`
}
