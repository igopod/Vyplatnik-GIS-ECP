import type { BikDirectory, BikEntry } from '@/shared/types'
import { saveBikDirectory } from '@/shared/storage'

/** Сохраняет разобранный справочник БИК в хранилище расширения. */
export async function saveParsedDirectory(
  entries: Record<string, BikEntry>,
): Promise<BikDirectory> {
  const directory: BikDirectory = {
    updatedAt: new Date().toISOString(),
    entries,
  }
  await saveBikDirectory(directory)
  return directory
}
