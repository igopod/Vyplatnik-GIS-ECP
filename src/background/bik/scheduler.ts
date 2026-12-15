import type { BikDirectory } from '@/shared/types'
import { getBikDirectory } from '@/shared/storage'
import { fetchBikZip } from './fetcher'
import { extractXmlFromZip } from './unzip'
import { parseEd807 } from './parser'
import { saveParsedDirectory } from './store'

export const BIK_ALARM_NAME = 'bik-directory-refresh'

// Справочник обновляется раз в сутки
const REFRESH_PERIOD_MINUTES = 24 * 60
const STALE_AFTER_MS = 24 * 60 * 60 * 1000

export interface RefreshBikResult {
  count: number
  updatedAt: string
}

/** Скачивает, парсит и сохраняет свежий справочник БИК. */
export async function refreshBikDirectory(): Promise<RefreshBikResult> {
  const zipBuffer = await fetchBikZip()
  const xmlBytes = extractXmlFromZip(zipBuffer)
  const entries = parseEd807(xmlBytes)
  const directory = await saveParsedDirectory(entries)

  const count = Object.keys(entries).length
  console.info(`[bik] Справочник БИК обновлён: ${count} записей`)

  return { count, updatedAt: directory.updatedAt }
}

/** Создаёт ежедневный alarm, если его ещё нет. */
export async function ensureAlarm(): Promise<void> {
  const existing = await chrome.alarms.get(BIK_ALARM_NAME)
  if (existing) return

  await chrome.alarms.create(BIK_ALARM_NAME, { periodInMinutes: REFRESH_PERIOD_MINUTES })
}

function isStale(updatedAt: string): boolean {
  const time = Date.parse(updatedAt)
  if (Number.isNaN(time)) return true
  return Date.now() - time > STALE_AFTER_MS
}

/** Обновляет справочник, только если он отсутствует или устарел. */
export async function refreshIfStale(): Promise<void> {
  const directory: BikDirectory | undefined = await getBikDirectory()
  if (directory && !isStale(directory.updatedAt)) return
  await refreshBikDirectory()
}
