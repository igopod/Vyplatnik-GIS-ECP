import type { BankContext } from '@/banks/types'
import { normalizeRegDate } from '@/shared/date'

/**
 * Имя файла реестра ВТБ: Z_<orgCode>_<ГГГГММДД>_<regNumber>_<additionalRegNumber>.txt
 */
export function buildFileName(ctx: BankContext): string {
  const str = (value: unknown): string => (typeof value === 'string' ? value : '')
  const orgCode = str(ctx.bank.orgCode)
  const regNumber = str(ctx.bank.regNumber)
  const additionalRegNumber = str(ctx.bank.additionalRegNumber)
  return `Z_${orgCode}_${normalizeRegDate(ctx.regDate)}_${regNumber}_${additionalRegNumber}.txt`
}
