import type { BikEntry } from '@/shared/types'

// ED807: <BICDirectoryEntry BIC="..."><ParticipantInfo NameP="...">...</ParticipantInfo>...</BICDirectoryEntry>
const BIC_DIRECTORY_ENTRY_RE =
  /<(?:[\w.-]+:)?BICDirectoryEntry\b[^>]*\bBIC="([^"]+)"[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?BICDirectoryEntry>/g
const PARTICIPANT_NAME_RE = /<(?:[\w.-]+:)?ParticipantInfo\b[^>]*?\bNameP="([^"]*)"/

/** Декодирует основные XML-сущности в значениях атрибутов. */
function decodeXmlEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

/**
 * Парсит XML ED807 (windows-1251) и возвращает справочник БИК: bic -> { bic, name }.
 */
export function parseEd807(xmlBytes: Uint8Array): Record<string, BikEntry> {
  const xml = new TextDecoder('windows-1251').decode(xmlBytes)
  const entries: Record<string, BikEntry> = {}

  BIC_DIRECTORY_ENTRY_RE.lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = BIC_DIRECTORY_ENTRY_RE.exec(xml)) !== null) {
    const bic = decodeXmlEntities(match[1]).trim()
    if (!bic) continue

    const participantMatch = PARTICIPANT_NAME_RE.exec(match[2])
    const name = participantMatch ? decodeXmlEntities(participantMatch[1]).trim() : ''

    entries[bic] = { bic, name: name || bic }
  }

  return entries
}
