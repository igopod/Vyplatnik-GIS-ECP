import type { BackgroundMessage, RefreshBikResponse } from '@/shared/types'
import {
  BIK_ALARM_NAME,
  ensureAlarm,
  refreshBikDirectory,
  refreshIfStale,
} from './bik/scheduler'

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

// Установка/обновление расширения: планируем ежедневное обновление справочника
// и сразу подтягиваем его.
chrome.runtime.onInstalled.addListener(() => {
  void ensureAlarm()
  void refreshBikDirectory().catch((error) => {
    console.error('[bik] Ошибка обновления при установке:', error)
  })
})

// Старт браузера: проверяем alarm и обновляем справочник, если он устарел.
chrome.runtime.onStartup.addListener(() => {
  void ensureAlarm()
  void refreshIfStale().catch((error) => {
    console.error('[bik] Ошибка обновления при старте:', error)
  })
})

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== BIK_ALARM_NAME) return

  void refreshBikDirectory().catch((error) => {
    console.error('[bik] Ошибка обновления по расписанию:', error)
  })
})

// Ручное обновление справочника БИК из popup/options.
chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
  const typed = message as Partial<BackgroundMessage> | undefined
  if (typed?.type !== 'REFRESH_BIK') return undefined

  refreshBikDirectory()
    .then((result) => {
      sendResponse({
        ok: true,
        count: result.count,
        updatedAt: result.updatedAt,
      } satisfies RefreshBikResponse)
    })
    .catch((error: unknown) => {
      sendResponse({
        ok: false,
        error: toErrorMessage(error),
      } satisfies RefreshBikResponse)
    })

  // Возвращаем true, чтобы держать канал открытым до асинхронного ответа.
  return true
})
