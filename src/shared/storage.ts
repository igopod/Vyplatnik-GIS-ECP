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
 * Миграция настроек прошлых версий.
 *
 * - Плоские ключи 1.x (orgName, orgCode, regNumber, additionalRegNumber) и
 *   общие настройки 2.x:
 *   orgName -> generalSettings;
 *   orgCode, regNumber, additionalRegNumber -> настройки банка ВТБ;
 *   regNumber -> также в настройки Сбербанка (раньше он был общим).
 *
 * Старые плоские ключи и лишние поля общих настроек после миграции удаляются.
 */
export async function migrateLegacySettings(): Promise<void> {
  const storedGeneral =
    (await storageGetValue<Record<string, unknown>>(STORAGE_KEYS.generalSettings)) ?? {}
  const legacy = await chrome.storage.local.get([...LEGACY_GENERAL_KEYS])

  const pickString = (key: string): string => {
    const storedValue = storedGeneral[key]
    if (typeof storedValue === 'string' && storedValue !== '') return storedValue
    const legacyValue = legacy[key]
    return typeof legacyValue === 'string' ? legacyValue : ''
  }

  const orgCode = pickString('orgCode')
  const regNumber = pickString('regNumber')
  const additionalRegNumber = pickString('additionalRegNumber')

  // Реквизиты реестра ВТБ переносим в настройки банка, если там ещё пусто.
  const vtbPatch: BankSettings = {}
  if (orgCode) vtbPatch.orgCode = orgCode
  if (regNumber) vtbPatch.regNumber = regNumber
  if (additionalRegNumber) vtbPatch.additionalRegNumber = additionalRegNumber
  if (Object.keys(vtbPatch).length > 0) {
    const vtbSettings = await getBankSettings('vtb')
    const next: BankSettings = { ...vtbSettings }
    for (const [key, value] of Object.entries(vtbPatch)) {
      const current = vtbSettings[key]
      if (typeof current !== 'string' || current === '') {
        next[key] = value
      }
    }
    await saveBankSettings('vtb', next)
  }

  // Номер реестра Сбербанка раньше брался из общих настроек — сохраняем его.
  if (regNumber) {
    const sberSettings = await getBankSettings('sber')
    if (typeof sberSettings.regNumber !== 'string' || sberSettings.regNumber === '') {
      await saveBankSettings('sber', { ...sberSettings, regNumber })
    }
  }

  const storedOrgName = typeof storedGeneral.orgName === 'string' ? storedGeneral.orgName : ''
  const legacyOrgName = typeof legacy.orgName === 'string' ? legacy.orgName : ''
  const hasStaleGeneralKeys = Object.keys(storedGeneral).some((key) => key !== 'orgName')
  if (hasStaleGeneralKeys || (!storedOrgName && legacyOrgName)) {
    await saveGeneralSettings({ orgName: storedOrgName || legacyOrgName })
  }

  await chrome.storage.local.remove([...LEGACY_GENERAL_KEYS])
}
