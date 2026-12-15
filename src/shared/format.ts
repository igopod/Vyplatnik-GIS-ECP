// Форматирование общих полей записи.

/** Форматирует СНИЛС: XXX-XXX-XXX XX. */
export function formatSnils(snils: string | undefined): string {
  const value = snils ?? ''
  return `${value.substring(0, 3)}-${value.substring(3, 6)}-${value.substring(6, 9)} ${value.substring(9)}`
}

/** Склеивает ФИО, пропуская пустые части. */
export function formatPersonName(
  surname?: string,
  name?: string,
  patronymic?: string,
): string {
  return [surname, name, patronymic].filter((part) => Boolean(part)).join(' ')
}
