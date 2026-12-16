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
 * Миграция настроек прошлых версий.
 *
 * - Плоские ключи 1.x (orgName, orgCode, regNumber, additionalRegNumber):
 *   orgName/regNumber/additionalRegNumber -> generalSettings,
 *   orgCode -> настройки банка ВТБ.
 * - v2.0.0: orgCode лежал в generalSettings — переносим его в настройки ВТБ
 *   и убираем из общих настроек.
 *
 * Старые плоские ключи после миграции удаляются.
 */
export async function migrateLegacySettings(): Promise<void> {
  const storedGeneral =
    (await storageGetValue<Record<string, unknown>>(STORAGE_KEYS.generalSettings)) ?? {}
  const legacy = await chrome.storage.local.get([...LEGACY_GENERAL_KEYS])

  const storedOrgCode = typeof storedGeneral.orgCode === 'string' ? storedGeneral.orgCode : ''
  const legacyOrgCode = typeof legacy.orgCode === 'string' ? legacy.orgCode : ''
  const orgCode = storedOrgCode || legacyOrgCode

  // orgCode — это настройка банка ВТБ, а не общая. Переносим, если в банке ещё пусто.
  if (orgCode) {
    const vtbSettings = await getBankSettings('vtb')
    if (typeof vtbSettings.orgCode !== 'string' || vtbSettings.orgCode === '') {
      await saveBankSettings('vtb', { ...vtbSettings, orgCode })
    }
  }

  const hasGeneral = Object.keys(storedGeneral).length > 0
  if (!hasGeneral) {
    // v1.x: общих настроек ещё нет — собираем из плоских ключей.
    const migrated: GeneralSettings = {
      orgName: typeof legacy.orgName === 'string' ? legacy.orgName : '',
      regNumber: typeof legacy.regNumber === 'string' ? legacy.regNumber : '',
      additionalRegNumber:
        typeof legacy.additionalRegNumber === 'string' ? legacy.additionalRegNumber : '',
    }
    if (migrated.orgName || migrated.regNumber || migrated.additionalRegNumber) {
      await saveGeneralSettings(migrated)
    }
  } else if (storedOrgCode) {
    // v2.0.0: убираем orgCode из общих настроек.
    const { orgCode: _removed, ...rest } = storedGeneral
    void _removed
    await saveGeneralSettings({
      orgName: typeof rest.orgName === 'string' ? rest.orgName : '',
      regNumber: typeof rest.regNumber === 'string' ? rest.regNumber : '',
      additionalRegNumber:
        typeof rest.additionalRegNumber === 'string' ? rest.additionalRegNumber : '',
    })
  }

  await chrome.storage.local.remove([...LEGACY_GENERAL_KEYS])
}
