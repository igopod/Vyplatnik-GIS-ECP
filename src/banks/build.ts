import type { BankContext, BankModule } from './types'
import type { GeneratedRegistryFile, RegistryRow } from '@/shared/types'

/**
 * Собирает файл реестра: START-строка, строки записей и END-строка.
 * Банк может переопределить сборку через BankModule.buildRegistryFile.
 */
export function buildRegistryFile(
  bank: BankModule,
  rows: RegistryRow[],
  ctx: BankContext,
): GeneratedRegistryFile {
  if (bank.buildRegistryFile) {
    return bank.buildRegistryFile(rows, ctx)
  }

  const lines = [
    bank.buildStartString(ctx),
    ...rows.map((row) => bank.buildEntryString(row.raw, row.prepared, ctx)),
    bank.buildEndString(rows, ctx),
  ]

  return {
    filename: bank.buildFileName(ctx),
    content: lines.join('\n'),
  }
}
