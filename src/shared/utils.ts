import type { BikDirectory } from './types'

export function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function hasBikEntries(directory: BikDirectory | undefined): boolean {
  return Boolean(directory?.entries && Object.keys(directory.entries).length > 0)
}
