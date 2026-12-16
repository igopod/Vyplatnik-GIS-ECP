import type { BankContext } from '@/banks/types'

function str(value: string | boolean | undefined): string {
  return typeof value === 'string' ? value.trim() : ''
}

/**
 * Имя файла реестра Сбербанка: TTTTNNNz.xml, где
 * TTTT — номер отделения банка (4 цифры),
 * NNN — номер электронного реестра (3 цифры, дополняется нулями слева),
 * z — признак реестра на зачисление.
 */
export function buildFileName(ctx: BankContext): string {
  const branch = str(ctx.bank.branchCode)
  const nnn = str(ctx.general.regNumber).padStart(3, '0')
  return `${branch}${nnn}z.xml`
}