// Общие типы данных расширения.

/**
 * Сырая строка реестра, полученная из CSV портала (windows-1251).
 * Ключи совпадают с заголовками CSV.
 */
export interface RawEntry {
  BIC?: string
  surname?: string
  name?: string
  patronymic?: string
  snils?: string
  accountNumber?: string
  summ?: string
  eventTypeCode?: string
  [key: string]: string | undefined
}

/** Подготовленная запись для отображения и выгрузки. */
export interface PreparedEntry {
  /** Порядковый номер записи (1-based), он же id строки в списке. */
  stringNumber: number
  name: string
  snils: string
  bank: string
  accountType: string
  accountNumber: string
  incomeCode: string
  /** Код вида зачисления (используется банками, у которых задан список `creditTypes`). */
  creditType: string
  summ: string
  eventType: string
}

/** Связка сырой и подготовленной записи (одна строка реестра). */
export interface RegistryRow {
  raw: RawEntry
  prepared: PreparedEntry
}

/** Запись справочника БИК (банк). */
export interface BikEntry {
  bic: string
  name: string
}

/** Справочник БИК, сохранённый в хранилище расширения. */
export interface BikDirectory {
  updatedAt: string
  entries: Record<string, BikEntry>
}

/** Общие настройки (общие для всех банков). */
export interface GeneralSettings {
  orgName: string
  regNumber: string
  additionalRegNumber: string
}

/** Значения настроек конкретного банка. */
export type BankSettings = Record<string, string | boolean>

/** Результат сборки файла реестра. */
export interface GeneratedRegistryFile {
  filename: string
  content: string
}

/** Сообщение от popup/options в service worker. */
export interface BackgroundMessage {
  type: 'REFRESH_BIK'
}

/** Ответ service worker на запрос обновления справочника БИК. */
export type RefreshBikResponse =
  | { ok: true; count: number; updatedAt: string }
  | { ok: false; error: string }
