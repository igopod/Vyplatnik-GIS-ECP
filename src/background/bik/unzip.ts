import { unzipSync } from 'fflate'

/**
 * Достаёт XML-файл (ED807) из ZIP-архива справочника БИК.
 */
export function extractXmlFromZip(buffer: ArrayBuffer): Uint8Array {
  const files = unzipSync(new Uint8Array(buffer))
  const found = Object.entries(files).find(([name]) => name.toLowerCase().endsWith('.xml'))

  if (!found) {
    throw new Error('В архиве справочника БИК не найден XML-файл')
  }

  return found[1]
}
