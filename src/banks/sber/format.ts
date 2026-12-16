import type { BankContext } from '@/banks/types'
import type { PreparedEntry, RawEntry, RegistryRow } from '@/shared/types'

/** Экранирование спецсимволов для XML. */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Приводит сумму к десятичному формату с точкой (запятая → точка, пробелы убираются). */
export function normalizeDecimal(value: string | undefined): string {
  return (value ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(',', '.')
}

function str(value: string | boolean | undefined): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** START-часть XML-реестра Сбербанка: пролог, корневой тег и открытие секции зачисления. */
export function buildStartString(ctx: BankContext): string {
  const { orgName, regNumber } = ctx.general
  const contractNumber = str(ctx.bank.contractNumber)
  const contractDate = str(ctx.bank.contractDate)
  const inn = str(ctx.bank.inn)
  const settlementAccount = str(ctx.bank.settlementAccount)
  const bik = str(ctx.bank.bik)

  const attrs = [
    `ДатаФормирования="${escapeXml(ctx.regDate)}"`,
    `НомерДоговора="${escapeXml(contractNumber)}"`,
    contractDate ? `ДатаДоговора="${escapeXml(contractDate)}"` : '',
    `НаименованиеОрганизации="${escapeXml(orgName ?? '')}"`,
    inn ? `ИНН="${escapeXml(inn)}"` : '',
    settlementAccount ? `РасчетныйСчетОрганизации="${escapeXml(settlementAccount)}"` : '',
    bik ? `БИК="${escapeXml(bik)}"` : '',
    `НомерРеестра="${escapeXml(regNumber ?? '')}"`,
    `ДатаРеестра="${escapeXml(ctx.regDate)}"`,
  ]
    .filter(Boolean)
    .join(' ')

  return [
    '<?xml version="1.0" encoding="windows-1251"?>',
    `<СчетаПК ${attrs}>`,
    '<ЗачислениеЗарплаты>',
  ].join('\n')
}

/** Строка записи (сотрудник) XML-реестра Сбербанка. */
export function buildEntryString(
  raw: RawEntry,
  prepared: PreparedEntry,
  ctx: BankContext,
): string {
  const branchCode = str(ctx.bank.branchCode)
  const subBranchCode = str(ctx.bank.subBranchCode)
  const currencyCode = str(ctx.bank.currencyCode) || '810'

  const parts = [
    `<Фамилия>${escapeXml(raw.surname ?? '')}</Фамилия>`,
    `<Имя>${escapeXml(raw.name ?? '')}</Имя>`,
    raw.patronymic ? `<Отчество>${escapeXml(raw.patronymic)}</Отчество>` : '',
    `<ОтделениеБанка>${escapeXml(branchCode)}</ОтделениеБанка>`,
    `<ФилиалОтделенияБанка>${escapeXml(subBranchCode)}</ФилиалОтделенияБанка>`,
    `<ЛицевойСчет>${escapeXml(raw.accountNumber ?? '')}</ЛицевойСчет>`,
    `<Сумма>${escapeXml(normalizeDecimal(raw.summ))}</Сумма>`,
    `<КодВалюты>${escapeXml(currencyCode)}</КодВалюты>`,
  ]
    .filter(Boolean)
    .join('')

  return `<Сотрудник Нпп="${prepared.stringNumber}">${parts}</Сотрудник>`
}

/** END-часть XML-реестра Сбербанка: вид зачислений и контрольные суммы. */
export function buildEndString(rows: RegistryRow[], ctx: BankContext): string {
  const creditType = str(ctx.bank.creditType) || '01'

  let total = 0
  for (const { raw } of rows) {
    const value = Number.parseFloat(normalizeDecimal(raw.summ))
    if (!Number.isNaN(value)) {
      total += value
    }
  }

  return [
    '</ЗачислениеЗарплаты>',
    `<ВидЗачислений>${escapeXml(creditType)}</ВидЗачислений>`,
    '<КонтрольныеСуммы>',
    `<КоличествоЗаписей>${rows.length}</КоличествоЗаписей>`,
    `<СуммаИтого>${total.toFixed(2)}</СуммаИтого>`,
    '</КонтрольныеСуммы>',
    '</СчетаПК>',
  ].join('\n')
}