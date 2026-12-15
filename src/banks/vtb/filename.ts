import type { BankContext } from '@/banks/types'
import { normalizeRegDate } from '@/shared/date'

/**
 * Имя файла реестра ВТБ: Z_<orgCode>_<ГГГГММДД>_<regNumber>_<additionalRegNumber>.txt
 */
export function buildFileName(ctx: BankContext): string {
  const { orgCode, regNumber, additionalRegNumber } = ctx.general
  return `Z_${orgCode}_${normalizeRegDate(ctx.regDate)}_${regNumber}_${additionalRegNumber}.txt`
}
