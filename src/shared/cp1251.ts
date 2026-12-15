// Кодировка windows-1251: Blob и TextEncoder умеют только UTF-8,
// поэтому кодируем вручную.

const CP1251_SPECIALS: Record<number, number> = {
  0x0401: 0xa8, // Ё
  0x0451: 0xb8, // ё
  0x2018: 0x91, // ‘
  0x2019: 0x92, // ’
  0x201c: 0x93, // “
  0x201d: 0x94, // ”
  0x2013: 0x96, // –
  0x2014: 0x97, // —
  0x00ab: 0xab, // «
  0x00bb: 0xbb, // »
  0x2116: 0xb9, // №
  0x2026: 0x85, // …
  0x00b7: 0xb7, // ·
  0x00a0: 0xa0, // неразрывный пробел
}

/**
 * Переводит строку в массив байтов windows-1251.
 */
export function encodeWindows1251(value: string): Uint8Array<ArrayBuffer> {
  const bytes: number[] = []

  for (const ch of String(value)) {
    const code = ch.codePointAt(0) ?? 0

    if (code < 0x80) {
      // латиница, цифры, знаки — как есть (ASCII)
      bytes.push(code)
    } else if (code >= 0x0410 && code <= 0x044f) {
      // А-Я, а-я — прямое соответствие Unicode 0x0410-0x044F -> байты 0xC0-0xFF
      bytes.push(code - 0x0410 + 0xc0)
    } else if (CP1251_SPECIALS[code] !== undefined) {
      bytes.push(CP1251_SPECIALS[code])
    } else {
      bytes.push(0x3f) // '?'
      console.warn(`Символ «${ch}» отсутствует в windows-1251 и заменён на ?`)
    }
  }

  return new Uint8Array(bytes)
}
