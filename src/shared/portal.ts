import type { RawEntry } from './types'
import { parseCsv } from './csv'

// ---------- Параметры получения ссылки на реестр ----------

/** Вкладка портала, с которой работает расширение. */
export const PORTAL_HOST = 'lk-new.sfr.gov.ru'
/** API портала, отдающий сформированный реестр по uuid файла. */
export const REGISTRY_LOAD_URL = 'https://lk-new.sfr.gov.ru/da/api/sk/api/store/load?fileGuid='
/** Ключ datasource в Redux-хранилище портала, где лежит fileCsvUuid. */
export const REGISTRY_DATASOURCE_KEY = 'regpay-onmsz_pr_onmsz_card_paymentRegister'

// Как часто опрашиваем стейт страницы и сколько ждём ссылку
const REGISTRY_POLL_INTERVAL = 500
const REGISTRY_WAIT_TIMEOUT = 15000

type StoreLike = {
  getState?: () => {
    models?: {
      datasource?: Record<string, Array<{ fileCsvUuid?: string }>>
    }
  }
}

type ContextLike = {
  memoizedValue?: { store?: StoreLike }
  next?: ContextLike
}

type FiberLike = {
  memoizedProps?: { store?: StoreLike }
  dependencies?: { firstContext?: ContextLike }
  return?: FiberLike
}

// ---------- fileCsvUuid из Redux-хранилища страницы ----------

// ВАЖНО: функция выполняется в MAIN-мире страницы (world: 'MAIN').
// Только там доступны React-fiber и Redux-store портала: в изолированном мире
// расширения у DOM-узлов свои обёртки и __reactFiber$ не виден.
// Функция должна быть самодостаточной — она сериализуется и уходит в executeScript.
export function readFileCsvUuidFromStore(datasourceKey: string): string | null {
  const CACHE_KEY = '__gisecpReduxStores__'
  const RESCAN_INTERVAL = 5000

  type CachedStores = { stores: StoreLike[]; scannedAt: number }
  const pageWindow = window as unknown as Record<string, unknown>
  const cache =
    (pageWindow[CACHE_KEY] as CachedStores | undefined) ??
    (pageWindow[CACHE_KEY] = { stores: [], scannedAt: 0 } as CachedStores)

  const pickUuid = (): string | null => {
    for (const store of cache.stores) {
      try {
        const uuid = store.getState?.()?.models?.datasource?.[datasourceKey]?.[0]?.fileCsvUuid
        if (uuid !== undefined && uuid !== null && uuid !== '') return uuid
      } catch {
        // стор мог быть пересоздан при навигации — просто пропускаем его
      }
    }
    return null
  }

  // Быстрый путь: store уже найден ранее (кэш живёт в window страницы),
  // поэтому повторные опросы не перебирают весь DOM.
  const cachedUuid = pickUuid()
  if (cachedUuid) return cachedUuid

  const needScan = !cache.stores.length || Date.now() - cache.scannedAt > RESCAN_INTERVAL
  if (!needScan) return null

  // Полный обход React-дерева: ищем store в props и в контекстах fiber-узлов
  const found = new Set<StoreLike>()

  for (const el of document.querySelectorAll('*')) {
    const fiberKey = Object.keys(el).find((key) => key.startsWith('__reactFiber$'))
    if (!fiberKey) continue

    let fiber = (el as unknown as Record<string, unknown>)[fiberKey] as FiberLike | undefined

    while (fiber) {
      const props = fiber.memoizedProps
      if (props?.store?.getState) {
        found.add(props.store)
      }

      let context = fiber.dependencies?.firstContext
      while (context) {
        const value = context.memoizedValue
        if (value?.store?.getState) {
          found.add(value.store)
        }
        context = context.next
      }

      fiber = fiber.return
    }
  }

  cache.stores = [...found]
  cache.scannedAt = Date.now()

  if (!cache.stores.length) {
    console.warn('Redux Store не найден')
    return null
  }

  return pickUuid()
}

/** Возвращает fileCsvUuid из стейта вкладки (или null, если его ещё нет). */
export async function readFileCsvUuid(tabId: number): Promise<string | null> {
  try {
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: readFileCsvUuidFromStore,
      args: [REGISTRY_DATASOURCE_KEY],
    })

    const result = injection?.result
    return typeof result === 'string' && result.length > 0 ? result : null
  } catch (err) {
    console.warn('Не удалось прочитать fileCsvUuid со страницы:', err)
    return null
  }
}

function buildRegistryUrl(fileUuid: string): string {
  return REGISTRY_LOAD_URL + encodeURIComponent(fileUuid)
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Ждём появления fileCsvUuid в стейте страницы (портал формирует файл не сразу)
async function waitForRegistryUuid(
  tabId: number,
  timeout = REGISTRY_WAIT_TIMEOUT,
): Promise<string> {
  const deadline = Date.now() + timeout

  do {
    const fileUuid = await readFileCsvUuid(tabId)
    if (fileUuid) return fileUuid
    await sleep(REGISTRY_POLL_INTERVAL)
  } while (Date.now() < deadline)

  throw new Error('Ссылка на реестр не получена вовремя')
}

// ВАЖНО: функция выполняется в MAIN-мире страницы портала (world: 'MAIN').
// fetch идёт из origin страницы (lk-new.sfr.gov.ru), поэтому уходит с сессионными
// cookie портала: запрос same-origin и не упирается в редирект на ЕСИА и CORS.
// Функция должна быть самодостаточной — она сериализуется и уходит в executeScript.
export function fetchCsvInPage(url: string): Promise<string> {
  return fetch(url, { credentials: 'include' }).then(async (response) => {
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    const buffer = await response.arrayBuffer()
    return new TextDecoder('windows-1251').decode(buffer)
  })
}

// Функция выполняется в ISOLATED-мире расширения на странице портала.
export function clickCsvDownloadButton(): void {
  const buttons = document.querySelectorAll<HTMLElement>('button, [role="button"]')
  for (const button of buttons) {
    const text = (button.textContent || '').trim()
    if (text.includes('Скачать реестр в CSV')) {
      button.click()
      return
    }
  }
  throw new Error('Кнопка «Скачать реестр в CSV» не найдена на странице')
}

/**
 * Полный цикл получения реестра с активной вкладки портала.
 * Если реестр ещё не сформирован — нажимает кнопку формирования и ждёт fileCsvUuid.
 */
export async function loadPortalRegistry(): Promise<RawEntry[]> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
  const tab = tabs[0]

  if (!tab?.id || !tab.url || !tab.url.includes(PORTAL_HOST)) {
    throw new Error('Откройте вкладку с lk-new.sfr.gov.ru и повторите')
  }

  const tabId = tab.id

  // Ссылку берём только из Redux-стейта страницы: fileCsvUuid лежит
  // в models.datasource.<ключ реестра>[0].
  let fileUuid = await readFileCsvUuid(tabId)

  if (!fileUuid) {
    // Реестр ещё не сформирован — просим портал сформировать его
    // и ждём, пока fileCsvUuid появится в стейте.
    await chrome.scripting.executeScript({
      target: { tabId },
      func: clickCsvDownloadButton,
    })

    fileUuid = await waitForRegistryUuid(tabId)
  }

  const url = buildRegistryUrl(fileUuid)

  // Качаем CSV из контекста страницы портала (world: MAIN), а не из попапа:
  // так запрос уходит с сессионными cookie портала и не редиректит на ЕСИА.
  const [csvInjection] = await chrome.scripting.executeScript({
    target: { tabId },
    world: 'MAIN',
    func: fetchCsvInPage,
    args: [url],
  })

  const csv = csvInjection?.result
  if (typeof csv !== 'string' || csv.length === 0) {
    throw new Error('Не удалось получить содержимое CSV')
  }

  return parseCsv(csv)
}
