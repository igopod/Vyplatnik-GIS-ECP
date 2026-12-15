/** Официальный справочник БИК ЦБ РФ (ZIP с XML ED807). */
export const BIK_ZIP_URL = 'https://cbr.ru/s/newbik'

/** Скачивает ZIP-архив справочника БИК. */
export async function fetchBikZip(): Promise<ArrayBuffer> {
  const response = await fetch(BIK_ZIP_URL, { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`Не удалось скачать справочник БИК: HTTP ${response.status}`)
  }
  return response.arrayBuffer()
}
