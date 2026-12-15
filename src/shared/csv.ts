import type { RawEntry } from './types'

/**
 * Парсит CSV портала: разделитель `;`, первая строка — заголовки.
 */
export function parseCsv(csv: string, delimiter = ';'): RawEntry[] {
  const normalized = csv.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const rows = normalized.split('\n')
  const headers = (rows[0] ?? '').split(delimiter)

  return rows
    .slice(1)
    .filter((row) => row.trim() !== '')
    .map((row) => {
      const values = row.split(delimiter)
      const entry: RawEntry = {}
      headers.forEach((header, index) => {
        entry[header] = values[index]
      })
      return entry
    })
}
