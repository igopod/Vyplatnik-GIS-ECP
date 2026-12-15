import type { BikDirectory } from './types'

export const UNKNOWN_BANK_NAME = 'Неизвестно'

/**
 * Возвращает наименование банка по БИК из справочника.
 */
export function resolveBankName(
  directory: BikDirectory | undefined,
  bic: string | undefined,
): string {
  if (!bic) return UNKNOWN_BANK_NAME
  const entry = directory?.entries?.[bic]
  return entry?.name || UNKNOWN_BANK_NAME
}
