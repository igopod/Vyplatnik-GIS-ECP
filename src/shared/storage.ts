import type { BankSettings, BikDirectory, GeneralSettings } from './types'
import { sessionGetValue, sessionSetValue, storageGetValue, storageSetValue } from './chrome'
import { todayISODate } from './date'

export const STORAGE_KEYS = {
  generalSettings: 'generalSettings',
  selectedBankId: 'selectedBankId',
  bikDirectory: 'bikDirectory',
  regDate: 'regDate',
} as const

const LEGACY_GENERAL_KEYS = ['orgName', 'orgCode', 'regNumber', 'additionalRegNumber'] as const

export const EMPTY_GENERAL_SETTINGS: GeneralSettings = {
  orgName: '',
  orgCode: '',
  regNumber: '',
  additionalRegNumber: '',
}

export function bankSettingsStorageKey(bankId: string): string {
  return `bankSettings.${bankId}`
}

// ---------- Общие настройки ----------

export async function getGeneralSettings(): Promise<GeneralSettings> {
  const stored = await storageGetValue<Partial<GeneralSettings>>(STORAGE_KEYS.generalSettings)
  return { ...EMPTY_GENERAL_SETTINGS, ...(stored ?? {}) }
}

export async function saveGeneralSettings(settings: GeneralSettings): Promise<void> {
  await storageSetValue(STORAGE_KEYS.generalSettings, settings)
}

export async function updateGeneralSettings(
  patch: Partial<GeneralSettings>,
): Promise<GeneralSettings> {
  const current = await getGeneralSettings()
  const next = { ...current, ...patch }
  await saveGeneralSettings(next)
  return next
}

// ---------- Настройки банков ----------

export async function getBankSettings(bankId: string): Promise<BankSettings> {
  const stored = await storageGetValue<BankSettings>(bankSettingsStorageKey(bankId))
  return stored ?? {}
}

export async function saveBankSettings(bankId: string, settings: BankSettings): Promise<void> {
  await storageSetValue(bankSettingsStorageKey(bankId), settings)
}

export async function updateBankSettings(
  bankId: string,
  patch: BankSettings,
): Promise<BankSettings> {
  const current = await getBankSettings(bankId)
  const next = { ...current, ...patch }
  await saveBankSettings(bankId, next)
  return next
}

// ---------- Выбранный банк ----------

export async function getSelectedBankId(): Promise<string | undefined> {
  return storageGetValue<string>(STORAGE_KEYS.selectedBankId)
}

export async function saveSelectedBankId(bankId: string): Promise<void> {
  await storageSetValue(STORAGE_KEYS.selectedBankId, bankId)
}

// ---------- Справочник БИК ----------

export async function getBikDirectory(): Promise<BikDirectory | undefined> {
  return storageGetValue<BikDirectory>(STORAGE_KEYS.bikDirectory)
}

export async function saveBikDirectory(directory: BikDirectory): Promise<void> {
  await storageSetValue(STORAGE_KEYS.bikDirectory, directory)
}

// ---------- Дата реестра (session storage) ----------

export async function getRegDate(): Promise<string> {
  const stored = await sessionGetValue<string>(STORAGE_KEYS.regDate)
  if (stored) return stored
  const today = todayISODate()
  await sessionSetValue(STORAGE_KEYS.regDate, today)
  return today
}

export async function saveRegDate(date: string): Promise<void> {
  await sessionSetValue(STORAGE_KEYS.regDate, date)
}

// ---------- Миграция старых настроек ----------

/**
 * Переносит старые плоские ключи (orgName, orgCode, regNumber, additionalRegNumber)
 * в объект generalSettings. Старые ключи удаляются.
 */
export async function migrateLegacySettings(): Promise<void> {
  const existing = await storageGetValue<GeneralSettings>(STORAGE_KEYS.generalSettings)
  if (existing) return

  const legacy = await chrome.storage.local.get([...LEGACY_GENERAL_KEYS])
  const hasLegacy = LEGACY_GENERAL_KEYS.some(
    (key) => typeof legacy[key] === 'string' && legacy[key] !== '',
  )
  if (!hasLegacy) return

  const migrated: GeneralSettings = {
    orgName: typeof legacy.orgName === 'string' ? legacy.orgName : '',
    orgCode: typeof legacy.orgCode === 'string' ? legacy.orgCode : '',
    regNumber: typeof legacy.regNumber === 'string' ? legacy.regNumber : '',
    additionalRegNumber:
      typeof legacy.additionalRegNumber === 'string' ? legacy.additionalRegNumber : '',
  }

  await saveGeneralSettings(migrated)
  await chrome.storage.local.remove([...LEGACY_GENERAL_KEYS])
}
