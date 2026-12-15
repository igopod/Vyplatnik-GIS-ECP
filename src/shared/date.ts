// Работа с датой реестра.

/** Приводит дату к формату ГГГГММДД (убирает дефисы). */
export function normalizeRegDate(date: string | undefined): string {
  if (!date) return ''
  return String(date).replaceAll('-', '')
}

/** Текущая дата в формате YYYY-MM-DD (для input type="date"). */
export function todayISODate(): string {
  const today = new Date()
  const yyyy = today.getFullYear()
  const mm = String(today.getMonth() + 1).padStart(2, '0')
  const dd = String(today.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}
