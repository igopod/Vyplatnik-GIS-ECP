import type { BackgroundMessage, RefreshBikResponse } from './types'

/** Просит service worker обновить справочник БИК из ЦБ РФ. */
export async function refreshBikDirectoryInBackground(): Promise<RefreshBikResponse> {
  const response = (await chrome.runtime.sendMessage({
    type: 'REFRESH_BIK',
  } satisfies BackgroundMessage)) as RefreshBikResponse | undefined

  if (!response) {
    return { ok: false, error: 'Фоновый скрипт не ответил' }
  }
  return response
}
