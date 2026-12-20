// Работа с порядковым номером реестра.

/**
 * Возвращает следующий порядковый номер реестра.
 *
 * Ведущие нули сохраняются: '1' -> '2', '01' -> '02', '009' -> '010'.
 * Если значение не является целым неотрицательным числом, возвращает null
 * (такое значение не изменяется).
 */
export function nextRegistryNumber(value: string | undefined): string | null {
  const current = (value ?? '').trim()
  if (!/^\d+$/.test(current)) return null
  const next = String(Number(current) + 1)
  return next.padStart(current.length, '0')
}
