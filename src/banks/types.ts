import type {
  BankSettings,
  GeneratedRegistryFile,
  GeneralSettings,
  PreparedEntry,
  RawEntry,
  RegistryRow,
} from '@/shared/types'

export type BankSettingFieldType = 'text' | 'number' | 'select' | 'checkbox'

export interface BankSettingOption {
  value: string
  label: string
}

/** Описание одного поля настроек банка (используется для генерации формы). */
export interface BankSettingField {
  key: string
  label: string
  type: BankSettingFieldType
  /** Подсказка браузеру о раскладке клавиатуры; 'numeric' дополнительно фильтрует ввод по цифрам. */
  inputMode?: 'numeric' | 'text'
  description?: string
  placeholder?: string
  maxLength?: number
  pattern?: string
  options?: BankSettingOption[]
  required?: boolean
  defaultValue?: string | boolean
}

/** Контекст генерации файла реестра. */
export interface BankContext {
  general: GeneralSettings
  regDate: string
  bank: BankSettings
}

/**
 * Модуль банка. Каждый банк описывает свой формат файла и собственные настройки.
 */
export interface BankModule {
  id: string
  displayName: string
  description?: string
  settings: BankSettingField[]
  defaultSettings: BankSettings
  buildFileName(ctx: BankContext): string
  buildStartString(ctx: BankContext): string
  buildEntryString(raw: RawEntry, prepared: PreparedEntry, ctx: BankContext): string
  buildEndString(rows: RegistryRow[], ctx: BankContext): string
  /** Необязательное преобразование сырой записи в подготовленную для конкретного банка. */
  mapEntry?(
    raw: RawEntry,
    bankName: string,
    stringNumber: number,
    bank: BankSettings,
  ): PreparedEntry
  /** Необязательная полная сборка файла (если стандартного формата недостаточно). */
  buildRegistryFile?(rows: RegistryRow[], ctx: BankContext): GeneratedRegistryFile
  /** Нужен ли реестру селектор «Код вида дохода» в списке записей (по умолчанию true). */
  usesIncomeCode?: boolean
  /**
   * Список видов зачислений для селектора «Вид зачисления» в карточке записи.
   * Если не задан, поле в карточке не выводится.
   */
  creditTypes?: BankSettingOption[]
}
