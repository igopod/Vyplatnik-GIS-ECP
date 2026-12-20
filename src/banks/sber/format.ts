import type { BankContext } from '@/banks/types'
import type {
  GeneratedRegistryFile,
  PreparedEntry,
  RawEntry,
  RegistryRow,
} from '@/shared/types'
import { resolveSberCreditType } from './creditTypes'
import { buildFileName } from './filename'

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

/** Пролог XML-реестра Сбербанка: объявление и открывающий тег `<СчетаПК>`. */
function buildPrologue(ctx: BankContext): string {
  const orgName = ctx.general.orgName
  const regNumber = str(ctx.bank.regNumber)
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

  return ['<?xml version="1.0" encoding="windows-1251"?>', `<СчетаПК ${attrs}>`].join('\n')
}

/** START-часть XML-реестра Сбербанка: пролог, корневой тег и открытие секции зачисления. */
export function buildStartString(ctx: BankContext): string {
  return [buildPrologue(ctx), '<ЗачислениеЗарплаты>'].join('\n')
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

/** Контрольные суммы реестра: количество записей и сумма итого. */
function buildControlSums(rows: RegistryRow[]): string[] {
  let total = 0
  for (const { raw } of rows) {
    const value = Number.parseFloat(normalizeDecimal(raw.summ))
    if (!Number.isNaN(value)) {
      total += value
    }
  }

  return [
    '<КонтрольныеСуммы>',
    `<КоличествоЗаписей>${rows.length}</КоличествоЗаписей>`,
    `<СуммаИтого>${total.toFixed(2)}</СуммаИтого>`,
    '</КонтрольныеСуммы>',
  ]
}

/** Группа записей с одним кодом вида зачисления. */
interface CreditTypeGroup {
  creditType: string
  rows: RegistryRow[]
}

/** Группирует записи по коду вида зачисления (в порядке первого появления кода). */
function groupRowsByCreditType(rows: RegistryRow[], ctx: BankContext): CreditTypeGroup[] {
  const fallback = resolveSberCreditType(ctx.bank.creditType)
  const groups = new Map<string, RegistryRow[]>()

  for (const row of rows) {
    const creditType = row.prepared.creditType || fallback
    const group = groups.get(creditType)
    if (group) {
      group.push(row)
    } else {
      groups.set(creditType, [row])
    }
  }

  return [...groups].map(([creditType, groupRows]) => ({ creditType, rows: groupRows }))
}

/** END-часть XML-реестра Сбербанка: вид зачислений и контрольные суммы (одна секция). */
export function buildEndString(rows: RegistryRow[], ctx: BankContext): string {
  const creditType = resolveSberCreditType(rows[0]?.prepared.creditType || ctx.bank.creditType)

  return [
    '</ЗачислениеЗарплаты>',
    `<ВидЗачислений>${escapeXml(creditType)}</ВидЗачислений>`,
    ...buildControlSums(rows),
    '</СчетаПК>',
  ].join('\n')
}

/**
 * Полная сборка XML-реестра Сбербанка.
 * Записи группируются по виду зачисления: для каждого кода формируется своя
 * секция `<ЗачислениеЗарплаты>` со своим `<ВидЗачислений>`, контрольные суммы
 * считаются по всему реестру.
 */
export function buildSberRegistryFile(
  rows: RegistryRow[],
  ctx: BankContext,
): GeneratedRegistryFile {
  const lines: string[] = [buildPrologue(ctx)]

  for (const group of groupRowsByCreditType(rows, ctx)) {
    lines.push('<ЗачислениеЗарплаты>')
    for (const row of group.rows) {
      lines.push(buildEntryString(row.raw, row.prepared, ctx))
    }
    lines.push('</ЗачислениеЗарплаты>')
    lines.push(`<ВидЗачислений>${escapeXml(group.creditType)}</ВидЗачислений>`)
  }

  lines.push(...buildControlSums(rows))
  lines.push('</СчетаПК>')

  return {
    filename: buildFileName(ctx),
    content: lines.join('\n'),
  }
}